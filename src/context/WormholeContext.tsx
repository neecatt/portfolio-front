import { createContext, useContext } from "react";

export type TTravelOrigin = { x: number; y: number };

/** Navigates to `to` through the wormhole transition, opening at `origin`. */
export type TTravel = (to: string, origin: TTravelOrigin) => void;

export const WormholeContext = createContext<TTravel | null>(null);

export const useWormhole = (): TTravel => {
  const travel = useContext(WormholeContext);
  if (!travel) {
    throw new Error("useWormhole must be used inside <WormholeProvider>");
  }
  return travel;
};
