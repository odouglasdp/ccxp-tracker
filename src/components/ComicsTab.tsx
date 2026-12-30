"use client";

import { useState } from "react";
import { ComicCacheItem, ComicStatus, UserArtist, UserComic } from "@/types";
import { calculateComicPricing, formatBRL } from "@/lib/utils";
import {
  Search,
  Plus,
  Trash2,
  Loader2,
  Flame,
  Star,
  CheckCircle2,
  Clock,
} from "lucide-react";

interface ComicsTabProps {
  comics: UserComic[];
  artists: UserArtist[];
  statusFilter: "Todos" | ComicStatus;
  artistFilter: string;
  onAddComic: (comic: ComicCacheItem) => Promise<void>;
  onToggleStatus: (comicId: string, current: ComicStatus) => Promise<void>;
  onUpdatePromoPrice: (comicId: string, promo: number | null) => Promise<void>;
  onRemoveComic: (comicId: string) => Promise<void>;
}

export function ComicsTab({
  comics,
  artists,
  statusFilter,
  artistFilter,
  onAddComic,
  onToggleStatus,
  onUpdatePromoPrice,
  onRemoveComic,
}: ComicsTabProps) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<ComicCacheItem[]>([]);
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setError("");
    setResults([]);

    try {
      const res = await fetch("/api/search-comic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao buscar HQs.");
      setResults(data.results || []);
      if ((data.results || []).length === 0) {
        setError("Nenhuma edição encontrada. Tente o título em inglês + número.");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  const visibleComics = comics.filter((comic) => {
    if (statusFilter !== "Todos" && comic.status !== statusFilter) return false;
    if (artistFilter !== "Todos") {
      const { matchedArtists } = calculateComicPricing(comic, artists);
      if (!matchedArtists.some((a) => a.id === artistFilter)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4"
      >
        <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
          Buscar HQ por Título e Edição
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex: Daredevil #1, TMNT: The Last Ronin #1, Amazing Spider-Man #300"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-black text-zinc-950 hover:bg-yellow-300 disabled:opacity-60 cursor-pointer shrink-0"
          >
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Buscar</span>
          </button>
        </div>

        {error && <p className="mt-3 text-xs text-red-400">{error}</p>}

        {results.length > 0 && (
          <div className="mt-4 space-y-3">
            {results.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3"
              >
                {item.coverUrl ? (
                  <img
                    src={item.coverUrl}
                    alt={item.title}
                    className="h-24 w-16 rounded-lg object-cover border border-zinc-800 shrink-0"
                  />
                ) : (
                  <div className="flex h-24 w-16 items-center justify-center rounded-lg bg-zinc-900 text-[10px] text-zinc-500 shrink-0">
                    Sem capa
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black text-white truncate">
                      {item.title} #{item.issueNumber} ({item.releaseYear})
                    </h3>
                    {item.isKeyIssue && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-zinc-950">
                        <Star className="h-3 w-3 fill-zinc-950" />
                        KEY ISSUE
                      </span>
                    )}
                  </div>

                  {item.isKeyIssue && item.keyReason && (
                    <p className="mt-1 text-xs text-amber-300">{item.keyReason}</p>
                  )}

                  <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                    <strong>Criadores:</strong>{" "}
                    {item.creators.map((c) => c.name).join(", ") || "Não listado"}
                  </p>

                  <button
                    type="button"
                    onClick={async () => {
                      await onAddComic(item);
                      setResults([]);
                      setQuery("");
                    }}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-black text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar às Minhas HQs
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </form>

      <div>
        <h2 className="mb-3 text-sm font-black uppercase tracking-wider text-zinc-400">
          Minhas HQs para Autografar ({visibleComics.length})
        </h2>

        {visibleComics.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
            Nenhuma HQ encontrada para os filtros selecionados.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visibleComics.map((comic) => {
              const { matchedArtists, isCombo, sumPrice, finalPrice } =
                calculateComicPricing(comic, artists);

              return (
                <div
                  key={comic.id}
                  className={`rounded-2xl border p-4 transition ${
                    isCombo
                      ? "border-fuchsia-500/60 bg-gradient-to-br from-fuchsia-950/30 via-zinc-900 to-zinc-900"
                      : "border-zinc-800 bg-zinc-900/90"
                  }`}
                >
                  <div className="flex gap-4">
                    {comic.coverUrl ? (
                      <img
                        src={comic.coverUrl}
                        alt={comic.title}
                        className="h-32 w-22 rounded-xl object-cover border border-zinc-700 shrink-0"
                      />
                    ) : (
                      <div className="flex h-32 w-22 items-center justify-center rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-600 shrink-0">
                        HQ
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-black text-white leading-snug">
                          {comic.title} #{comic.issueNumber}
                          <span className="ml-1.5 text-xs font-normal text-zinc-400">
                            ({comic.releaseYear})
                          </span>
                        </h3>
                        <button
                          onClick={() => onRemoveComic(comic.id)}
                          title="Remover HQ"
                          className="text-zinc-500 hover:text-red-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {isCombo && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-fuchsia-500 px-2 py-0.5 text-[11px] font-black uppercase text-white shadow-sm shadow-fuchsia-500/40">
                            <Flame className="h-3 w-3" />
                            COMBO ({matchedArtists.length} artistas)
                          </span>
                        )}
                        {comic.isKeyIssue && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[11px] font-black uppercase text-zinc-950">
                            <Star className="h-3 w-3 fill-zinc-950" />
                            KEY ISSUE
                          </span>
                        )}
                      </div>

                      {comic.isKeyIssue && comic.keyReason && (
                        <p className="mt-1.5 text-xs text-amber-300">
                          {comic.keyReason}
                        </p>
                      )}

                      <div className="mt-2 text-xs text-zinc-300">
                        <span className="font-bold text-zinc-400">
                          Artistas na sua lista:{" "}
                        </span>
                        {matchedArtists.length > 0 ? (
                          <span className="text-cyan-300 font-semibold">
                            {matchedArtists.map((a) => a.name).join(" + ")}
                          </span>
                        ) : (
                          <span className="text-zinc-500">
                            Nenhum criador desta edição está em Meus Artistas
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-3">
                    <div className="flex flex-col">
                      <span className="text-[11px] uppercase font-bold text-zinc-400">
                        Custo da HQ
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-black text-yellow-400">
                          {formatBRL(finalPrice)}
                        </span>
                        {comic.comboPromoPrice !== null && sumPrice !== finalPrice && (
                          <span className="text-xs text-zinc-500 line-through">
                            {formatBRL(sumPrice)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex flex-col">
                        <label className="text-[10px] font-bold uppercase text-zinc-400">
                          Promo Combo (R$)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="5"
                          placeholder="Auto"
                          defaultValue={comic.comboPromoPrice ?? ""}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            onUpdatePromoPrice(
                              comic.id,
                              val === "" ? null : parseFloat(val) || 0
                            );
                          }}
                          className="w-24 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-bold text-white focus:border-fuchsia-400 focus:outline-none"
                        />
                      </div>

                      <button
                        onClick={() => onToggleStatus(comic.id, comic.status)}
                        className={`mt-3 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition cursor-pointer ${
                          comic.status === "Autografado"
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                            : "bg-zinc-800 text-zinc-300 border border-zinc-700 hover:border-yellow-400"
                        }`}
                      >
                        {comic.status === "Autografado" ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" />
                        )}
                        {comic.status}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
