"use client";

import { useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  updateDoc,
  writeBatch,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase-client";
import {
  ArtistCacheItem,
  ComicCacheItem,
  ComicStatus,
  ResearchIssue,
  UserArtist,
  UserComic,
} from "@/types";
import { calculateComicPricing, normalizeKey, normalizeName } from "@/lib/utils";

export function useCCXPData(userId: string | null) {
  const [artists, setArtists] = useState<UserArtist[]>([]);
  const [comics, setComics] = useState<UserComic[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!userId) {
      setArtists([]);
      setComics([]);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);

    const artistsQuery = query(
      collection(db, "users", userId, "artists"),
      orderBy("addedAt", "desc")
    );
    const comicsQuery = query(
      collection(db, "users", userId, "comics"),
      orderBy("addedAt", "desc")
    );

    const unsubArtists = onSnapshot(artistsQuery, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as UserArtist));
      setArtists(list);
      setLoadingData(false);
    });

    const unsubComics = onSnapshot(comicsQuery, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as UserComic));
      setComics(list);
      setLoadingData(false);
    });

    return () => {
      unsubArtists();
      unsubComics();
    };
  }, [userId]);

  const syncComicPricesInCascade = async (updatedArtists: UserArtist[]) => {
    if (!userId || comics.length === 0) return;

    const batch = writeBatch(db);
    let hasChanges = false;

    for (const comic of comics) {
      const { finalPrice } = calculateComicPricing(comic, updatedArtists);
      if (comic.calculatedPrice !== finalPrice) {
        const ref = doc(db, "users", userId, "comics", comic.id);
        batch.update(ref, { calculatedPrice: finalPrice });
        hasChanges = true;
      }
    }

    if (hasChanges) {
      await batch.commit();
    }
  };

  const addArtist = async (artist: ArtistCacheItem, initialPrice = 0) => {
    if (!userId) return;
    const exists = artists.find((a) => a.id === artist.id);
    if (exists) return;

    const newArtist: UserArtist = {
      ...artist,
      autographPrice: initialPrice,
      addedAt: Date.now(),
    };

    await setDoc(doc(db, "users", userId, "artists", artist.id), newArtist);
    await syncComicPricesInCascade([newArtist, ...artists]);
  };

  const updateArtistPrice = async (artistId: string, newPrice: number) => {
    if (!userId) return;
    const safePrice = isNaN(newPrice) || newPrice < 0 ? 0 : newPrice;

    await updateDoc(doc(db, "users", userId, "artists", artistId), {
      autographPrice: safePrice,
    });

    const updatedList = artists.map((a) =>
      a.id === artistId ? { ...a, autographPrice: safePrice } : a
    );
    await syncComicPricesInCascade(updatedList);
  };

  const removeArtist = async (artistId: string) => {
    if (!userId) return;
    await deleteDoc(doc(db, "users", userId, "artists", artistId));
    const remaining = artists.filter((a) => a.id !== artistId);
    await syncComicPricesInCascade(remaining);
  };

  const addComic = async (comic: ComicCacheItem, customArtistsList?: UserArtist[]) => {
    if (!userId) return;
    const activeArtists = customArtistsList || artists;
    const { finalPrice } = calculateComicPricing(
      { creators: comic.creators, comboPromoPrice: null },
      activeArtists
    );

    const newComic: UserComic = {
      ...comic,
      status: "Pendente",
      comboPromoPrice: null,
      calculatedPrice: finalPrice,
      addedAt: Date.now(),
    };

    await setDoc(doc(db, "users", userId, "comics", comic.id), newComic);
  };

  const toggleComicStatus = async (comicId: string, currentStatus: ComicStatus) => {
    if (!userId) return;
    const nextStatus: ComicStatus =
      currentStatus === "Pendente" ? "Autografado" : "Pendente";
    await updateDoc(doc(db, "users", userId, "comics", comicId), {
      status: nextStatus,
    });
  };

  const updateComicPromoPrice = async (comicId: string, promoPrice: number | null) => {
    if (!userId) return;
    const target = comics.find((c) => c.id === comicId);
    if (!target) return;

    const { finalPrice } = calculateComicPricing(
      { creators: target.creators, comboPromoPrice: promoPrice },
      artists
    );

    await updateDoc(doc(db, "users", userId, "comics", comicId), {
      comboPromoPrice: promoPrice,
      calculatedPrice: finalPrice,
    });
  };

  const removeComic = async (comicId: string) => {
    if (!userId) return;
    await deleteDoc(doc(db, "users", userId, "comics", comicId));
  };

  const addDiscoveredIssue = async (issue: ResearchIssue, artistName: string) => {
    if (!userId) return;

    let updatedArtists = [...artists];
    const cleanArtistName = artistName.trim();

    if (cleanArtistName) {
      const alreadyExists = artists.some(
        (a) => normalizeName(a.name) === normalizeName(cleanArtistName)
      );

      if (!alreadyExists) {
        const artistId = normalizeKey(cleanArtistName);
        const newArtist: UserArtist = {
          id: artistId,
          name: cleanArtistName,
          mainRole: issue.role || "Quadrinista",
          notableWorks: [issue.seriesTitle],
          ccxpStatus: "Adicionado via Pesquisa Inteligente",
          autographPrice: 0,
          updatedAt: Date.now(),
          addedAt: Date.now(),
        };
        await setDoc(doc(db, "users", userId, "artists", artistId), newArtist);
        updatedArtists = [newArtist, ...artists];
      }
    }

    const comicId = `res-${normalizeKey(`${issue.seriesTitle}-${issue.issueNumber}`)}`;
    const comicItem: ComicCacheItem = {
      id: comicId,
      title: issue.seriesTitle,
      issueNumber: issue.issueNumber,
      releaseYear: issue.releaseYear,
      coverUrl: issue.coverUrl || "",
      creators: cleanArtistName
        ? [{ name: cleanArtistName, role: issue.role || "Criador" }]
        : [],
      isKeyIssue: issue.isKeyIssue,
      keyReason: issue.keyReason,
      updatedAt: Date.now(),
    };

    await addComic(comicItem, updatedArtists);
  };

  return {
    artists,
    comics,
    loadingData,
    addArtist,
    updateArtistPrice,
    removeArtist,
    addComic,
    toggleComicStatus,
    updateComicPromoPrice,
    removeComic,
    addDiscoveredIssue,
  };
}
