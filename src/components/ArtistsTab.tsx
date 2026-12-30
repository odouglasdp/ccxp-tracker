"use client";

import { useState } from "react";
import { ArtistCacheItem, UserArtist } from "@/types";
import { Search, Plus, Trash2, Loader2, BadgeCheck } from "lucide-react";

interface ArtistsTabProps {
  artists: UserArtist[];
  onAddArtist: (artist: ArtistCacheItem) => Promise<void>;
  onUpdatePrice: (artistId: string, price: number) => Promise<void>;
  onRemoveArtist: (artistId: string) => Promise<void>;
}

export function ArtistsTab({
  artists,
  onAddArtist,
  onUpdatePrice,
  onRemoveArtist,
}: ArtistsTabProps) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<ArtistCacheItem | null>(null);
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/search-artist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro na busca.");
      setResult(data.artist);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4"
      >
        <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
          Pesquisar Convidado CCXP (Roteirista, Desenhista, Capista)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex: Brian Michael Bendis, Ivan Reis, Jim Lee..."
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

        {result && (
          <div className="mt-4 rounded-xl border border-cyan-500/40 bg-zinc-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-black text-white">{result.name}</h3>
                <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-xs font-bold text-cyan-300">
                  {result.mainRole}
                </span>
              </div>
              <p className="mt-1 text-xs text-emerald-400 flex items-center gap-1">
                <BadgeCheck className="h-3.5 w-3.5" />
                {result.ccxpStatus}
              </p>
              {result.notableWorks.length > 0 && (
                <p className="mt-1.5 text-xs text-zinc-400">
                  <strong>Principais obras:</strong> {result.notableWorks.join(", ")}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={async () => {
                await onAddArtist(result);
                setResult(null);
                setQuery("");
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black uppercase text-zinc-950 hover:bg-emerald-400 cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              Adicionar à Lista
            </button>
          </div>
        )}
      </form>

      <div>
        <h2 className="mb-3 text-sm font-black uppercase tracking-wider text-zinc-400">
          Minha Lista de Artistas ({artists.length})
        </h2>

        {artists.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
            Nenhum artista cadastrado ainda. Pesquise acima para montar sua tabela de preços da CCXP.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {artists.map((artist) => (
              <div
                key={artist.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-black text-white">{artist.name}</h3>
                    <p className="text-xs text-cyan-400 font-semibold">
                      {artist.mainRole}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">{artist.ccxpStatus}</p>
                  </div>

                  <button
                    onClick={() => onRemoveArtist(artist.id)}
                    title="Remover artista"
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/15 hover:text-red-400 transition cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-zinc-800 pt-3">
                  <label className="text-xs font-bold text-zinc-300">
                    Valor do Autógrafo (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    defaultValue={artist.autographPrice}
                    onBlur={(e) =>
                      onUpdatePrice(artist.id, parseFloat(e.target.value) || 0)
                    }
                    className="w-28 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-right text-sm font-black text-yellow-400 focus:border-yellow-400 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
