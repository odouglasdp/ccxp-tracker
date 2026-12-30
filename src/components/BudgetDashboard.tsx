"use client";

import { ComicStatus, UserArtist, UserComic } from "@/types";
import { calculateComicPricing, formatBRL } from "@/lib/utils";
import { BookOpen, PenTool, Wallet, Filter } from "lucide-react";

interface BudgetDashboardProps {
  comics: UserComic[];
  artists: UserArtist[];
  statusFilter: "Todos" | ComicStatus;
  setStatusFilter: (status: "Todos" | ComicStatus) => void;
  artistFilter: string;
  setArtistFilter: (artistId: string) => void;
}

export function BudgetDashboard({
  comics,
  artists,
  statusFilter,
  setStatusFilter,
  artistFilter,
  setArtistFilter,
}: BudgetDashboardProps) {
  const filteredComics = comics.filter((comic) => {
    const matchesStatus =
      statusFilter === "Todos" ? true : comic.status === statusFilter;
    if (!matchesStatus) return false;

    if (artistFilter === "Todos") return true;
    const { matchedArtists } = calculateComicPricing(comic, artists);
    return matchedArtists.some((a) => a.id === artistFilter);
  });

  const totalComics = filteredComics.length;

  let totalAutographs = 0;
  let totalCost = 0;

  for (const comic of filteredComics) {
    const { matchedArtists, finalPrice } = calculateComicPricing(comic, artists);
    totalAutographs += matchedArtists.length;
    totalCost += finalPrice;
  }

  return (
    <section className="mx-auto max-w-6xl px-4 pt-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-400">
            <span>Total de HQs</span>
            <BookOpen className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-white">{totalComics}</p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-400">
            <span>Total de Autógrafos</span>
            <PenTool className="h-4 w-4 text-fuchsia-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-white">{totalAutographs}</p>
        </div>

        <div className="rounded-2xl border-2 border-yellow-400/40 bg-yellow-400/10 p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-yellow-300">
            <span>Custo Total Estimado</span>
            <Wallet className="h-4 w-4 text-yellow-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-yellow-400">
            {formatBRL(totalCost)}
          </p>
        </div>
      </div>

      {/* Filtros Rápidos */}
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-zinc-400 mr-1">
          <Filter className="h-3.5 w-3.5" />
          <span>Filtros:</span>
        </div>

        <div className="flex items-center gap-1">
          {(["Todos", "Pendente", "Autografado"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                statusFilter === status
                  ? "bg-cyan-400 text-zinc-950"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              {status === "Pendente"
                ? "Pendentes"
                : status === "Autografado"
                ? "Autografados"
                : "Todos"}
            </button>
          ))}
        </div>

        <select
          value={artistFilter}
          onChange={(e) => setArtistFilter(e.target.value)}
          className="ml-auto rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 focus:border-yellow-400 focus:outline-none"
        >
          <option value="Todos">Todos os Artistas</option>
          {artists.map((artist) => (
            <option key={artist.id} value={artist.id}>
              {artist.name}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}
