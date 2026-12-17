"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useState } from "react";

// Load on demand and stay mounted while minimized, even across navigation.
const ScaleUp = dynamic(() => import("./ScaleUp"), {
  ssr: false,
  loading: () => <div role="status" className="panel fixed right-4 bottom-4 z-[60] px-5 py-3 text-sm">Loading Scale Up…</div>,
});

export type GameView = "closed" | "open" | "mini";
type GameState = { view: GameView; toggle: () => void; setView: (v: GameView) => void };

const Ctx = createContext<GameState>({ view: "closed", toggle: () => {}, setView: () => {} });

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<GameView>("closed");
  const toggle = useCallback(() => setView((v) => v === "open" ? "mini" : "open"), []);
  return (
    <Ctx.Provider value={{ view, toggle, setView }}>
      {children}
      {view !== "closed" && <ScaleUp view={view} setView={setView} />}
    </Ctx.Provider>
  );
}

export const useGame = () => useContext(Ctx);
