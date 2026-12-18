import { useCallback, useEffect, useState } from "react";
import { TLoad } from "./ui";

export type TCollection<T> = {
  load: TLoad<T>;
  reload: () => Promise<void>;
  /** Changes the loaded items in place, for optimistic updates. */
  update: (change: (items: T[]) => T[]) => void;
};

/** Loads one list from the API on mount, with a readable error if it fails. */
export const useCollection = <T>(
  fetchAll: () => Promise<T[]>,
  label: string
): TCollection<T> => {
  const [load, setLoad] = useState<TLoad<T>>({ status: "loading" });

  const reload = useCallback(async () => {
    try {
      setLoad({ status: "ready", items: await fetchAll() });
    } catch {
      setLoad({
        status: "error",
        message: `${label} couldn't be loaded. Check that the API is running.`,
      });
    }
  }, [fetchAll, label]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const update = useCallback((change: (items: T[]) => T[]) => {
    setLoad((current) =>
      current.status === "ready" ? { status: "ready", items: change(current.items) } : current
    );
  }, []);

  return { load, reload, update };
};
