"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import { ComicStatus, TabKey } from "@/types";
import { useCCXPData } from "@/hooks/useCCXPData";
import { LoginScreen } from "@/components/LoginScreen";
import { Header } from "@/components/Header";
import { BudgetDashboard } from "@/components/BudgetDashboard";
import { ArtistsTab } from "@/components/ArtistsTab";
import { ComicsTab } from "@/components/ComicsTab";
import { ResearchTab } from "@/components/ResearchTab";
import { Loader2 } from "lucide-react";

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("comics");
  const [statusFilter, setStatusFilter] = useState<"Todos" | ComicStatus>("Todos");
  const [artistFilter, setArtistFilter] = useState<string>("Todos");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const {
    artists,
    comics,
    addArtist,
    updateArtistPrice,
    removeArtist,
    addComic,
    toggleComicStatus,
    updateComicPromoPrice,
    removeComic,
    addDiscoveredIssue,
  } = useCCXPData(user?.uid || null);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <Loader2 className="h-8 w-8 animate-spin text-yellow-400" />
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-zinc-950 pb-16">
      <Header user={user} activeTab={activeTab} setActiveTab={setActiveTab} />

      <BudgetDashboard
        comics={comics}
        artists={artists}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        artistFilter={artistFilter}
        setArtistFilter={setArtistFilter}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {activeTab === "artists" && (
          <ArtistsTab
            artists={artists}
            onAddArtist={addArtist}
            onUpdatePrice={updateArtistPrice}
            onRemoveArtist={removeArtist}
          />
        )}

        {activeTab === "comics" && (
          <ComicsTab
            comics={comics}
            artists={artists}
            statusFilter={statusFilter}
            artistFilter={artistFilter}
            onAddComic={addComic}
            onToggleStatus={toggleComicStatus}
            onUpdatePromoPrice={updateComicPromoPrice}
            onRemoveComic={removeComic}
          />
        )}

        {activeTab === "research" && (
          <ResearchTab onAddDiscoveredIssue={addDiscoveredIssue} />
        )}
      </main>
    </div>
  );
}
