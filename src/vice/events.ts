/**
 * A tiny event bus for the hidden Vice mode: cheats and the wanted level
 * raise mission banners and clear the stars without knowing who shows them.
 */

export type TViceBanner = {
  /** Small line above the title, e.g. "Cheat activated". */
  kicker: string;
  title: string;
  note?: string;
};

type TListener<T> = (value: T) => void;

const createChannel = <T,>() => {
  const listeners = new Set<TListener<T>>();
  return {
    emit: (value: T) => listeners.forEach((listener) => listener(value)),
    subscribe: (listener: TListener<T>) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

const banners = createChannel<TViceBanner>();
export const showViceBanner = banners.emit;
export const onViceBanner = banners.subscribe;

/** Codes punched into a field (phones have no keyboard to type "anywhere"). */
const cheatEntries = createChannel<string>();
export const enterCheatCode = cheatEntries.emit;
export const onCheatCodeEntered = cheatEntries.subscribe;

const wantedResets = createChannel<void>();
export const clearWantedLevel = () => wantedResets.emit(undefined);
export const onWantedLevelCleared = wantedResets.subscribe;
