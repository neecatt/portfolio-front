import { useEffect, useState } from "react";

/** False while the browser tab is hidden, so heavy animation can pause. */
export const usePageVisible = (): boolean => {
  const [visible, setVisible] = useState<boolean>(
    () => typeof document === "undefined" || document.visibilityState !== "hidden"
  );

  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return visible;
};
