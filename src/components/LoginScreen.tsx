"use client";

import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase-client";
import { Sparkles, BookOpen, Calculator, ShieldCheck } from "lucide-react";
import { useState } from "react";

export function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError("");
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
      setError("Não foi possível concluir o login com o Google. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-yellow-500/15 via-zinc-950 to-zinc-950">
      <div className="w-full max-w-md rounded-2xl border-2 border-zinc-800 bg-zinc-900/90 p-8 shadow-2xl backdrop-blur">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-yellow-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-zinc-950">
            <Sparkles className="h-3.5 w-3.5" />
            Artists&apos; Valley Planner
          </span>
          <h1 className="text-3xl font-black tracking-tight text-white">
            CCXP Autograph <span className="text-yellow-400">Tracker</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Organize sua lista de HQs, detecte combos de criadores e controle seu orçamento na fila da convenção.
          </p>
        </div>

        <div className="mb-8 space-y-3 text-sm text-zinc-300">
          <div className="flex items-center gap-3 rounded-xl bg-zinc-950/70 p-3 border border-zinc-800">
            <BookOpen className="h-5 w-5 text-cyan-400 shrink-0" />
            <span>Identificação automática de <strong>Key Issues</strong> e <strong>COMBOS</strong>.</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-zinc-950/70 p-3 border border-zinc-800">
            <Calculator className="h-5 w-5 text-yellow-400 shrink-0" />
            <span>Orçamento em tempo real sincronizado na nuvem.</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-zinc-950/70 p-3 border border-zinc-800">
            <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
            <span>Sua lista privada vinculada à sua conta Google.</span>
          </div>
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-red-500/15 p-3 text-xs text-red-400 border border-red-500/30">
            {error}
          </p>
        )}

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="flex w-full items-center justify-center gap-3 rounded-xl bg-yellow-400 px-5 py-3.5 text-sm font-black uppercase tracking-wide text-zinc-950 transition hover:bg-yellow-300 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          {loading ? "Conectando..." : "Entrar com Google"}
        </button>
      </div>
    </main>
  );
}
