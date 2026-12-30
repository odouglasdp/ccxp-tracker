"use client";

import { useState } from "react";
import { ResearchCacheItem, ResearchIssue } from "@/types";
import { Sparkles, Loader2, Plus, Star, Check, X } from "lucide-react";

interface ResearchTabProps {
  onAddDiscoveredIssue: (issue: ResearchIssue, artistName: string) => Promise<void>;
}

export function ResearchTab({ onAddDiscoveredIssue }: ResearchTabProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResearchCacheItem | null>(null);
  const [addedKeys, setAddedKeys] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");

  const handleResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/research-credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro na pesquisa inteligente.");
      setResult(data.result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleResearch}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4"
      >
        <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
          Pesquisa Inteligente (Artista + Personagem/Franquia)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex: O artista Tom Taylor já trabalhou com as Tartarugas Ninja?"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-yellow-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-black text-zinc-950 hover:bg-yellow-300 disabled:opacity-60 cursor-pointer shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>Pesquisar</span>
          </button>
        </div>

        {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
      </form>

      {result && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <div className="flex items-center gap-3">
              {result.workedTogether ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-sm font-black text-zinc-950">
                  <Check className="h-4 w-4 stroke-[3]" />
                  SIM
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg bg-red-500 px-3 py-1 text-sm font-black text-white">
                  <X className="h-4 w-4 stroke-[3]" />
                  NÃO
                </span>
              )}
              {result.artistName && (
                <span className="text-sm font-bold text-cyan-400">
                  {result.artistName}
                </span>
              )}
            </div>
            <p className="mt-3 text-sm leading-relaxed text-zinc-200">
              {result.summary}
            </p>
          </div>

          {result.issues.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {result.issues.map((issue, idx) => {
                const key = `${issue.seriesTitle}-${issue.issueNumber}-${idx}`;
                const isAdded = addedKeys[key];

                return (
                  <div
                    key={key}
                    className="flex gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4"
                  >
                    {issue.coverUrl ? (
                      <img
                        src={issue.coverUrl}
                        alt={issue.seriesTitle}
                        className="h-28 w-20 rounded-lg object-cover border border-zinc-700 shrink-0"
                      />
                    ) : (
                      <div className="flex h-28 w-20 items-center justify-center rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-600 shrink-0">
                        HQ
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="font-black text-sm text-white">
                            {issue.seriesTitle} #{issue.issueNumber}
                          </h4>
                          <span className="text-xs text-zinc-400">
                            ({issue.releaseYear})
                          </span>
                        </div>

                        <p className="mt-1 text-xs font-semibold text-cyan-400">
                          Função: {issue.role}
                        </p>

                        {issue.isKeyIssue && (
                          <div className="mt-1.5">
                            <span className="inline-flex items-center gap-1 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-zinc-950">
                              <Star className="h-3 w-3 fill-zinc-950" />
                              KEY ISSUE
                            </span>
                            {issue.keyReason && (
                              <p className="mt-1 text-xs text-amber-300">
                                {issue.keyReason}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        disabled={isAdded}
                        onClick={async () => {
                          await onAddDiscoveredIssue(issue, result.artistName);
                          setAddedKeys((prev) => ({ ...prev, [key]: true }));
                        }}
                        className={`mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition cursor-pointer ${
                          isAdded
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                            : "bg-yellow-400 text-zinc-950 hover:bg-yellow-300"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Adicionada à lista da CCXP
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Adicionar à minha lista da CCXP
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
