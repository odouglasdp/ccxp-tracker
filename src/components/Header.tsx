"use client";

import { User, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase-client";
import { TabKey } from "@/types";
import { Users, BookMarked, Sparkles, LogOut } from "lucide-react";

interface HeaderProps {
  user: User;
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
}

export function Header({ user, activeTab, setActiveTab }: HeaderProps) {
  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: "artists", label: "Meus Artistas", icon: <Users className="h-4 w-4" /> },
    { key: "comics", label: "Minhas HQs", icon: <BookMarked className="h-4 w-4" /> },
    { key: "research", label: "Descobrir HQs", icon: <Sparkles className="h-4 w-4" /> },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-yellow-400 font-black text-zinc-950 text-sm">
              CCXP
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black leading-tight text-white">
                Autograph <span className="text-yellow-400">Tracker</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {user.photoURL && (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "Usuário"}
                  className="h-8 w-8 rounded-full border border-zinc-700"
                />
              )}
              <span className="hidden sm:inline text-sm font-medium text-zinc-300">
                {user.displayName}
              </span>
            </div>
            <button
              onClick={() => signOut(auth)}
              title="Sair"
              className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:border-red-500/50 hover:text-red-400 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        <nav className="mt-3 grid grid-cols-3 gap-2">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                  active
                    ? "bg-yellow-400 text-zinc-950 shadow-lg shadow-yellow-400/20"
                    : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white border border-zinc-800"
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
