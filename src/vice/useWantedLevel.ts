import { useEffect, useState } from "react";
import { onWantedLevelCleared, showViceBanner } from "./events";

const STORAGE_KEY = "vice-wanted";
export const MAX_STARS = 5;

/** Each part of the site is worth one star. */
const areaOf = (pathname: string): string => {
  if (pathname === "/" || pathname === "/home") return "home";
  if (pathname === "/projects") return "projects";
  if (pathname.startsWith("/projects/")) return "case-file";
  if (pathname === "/experience") return "experience";
  if (pathname === "/education") return "education";
  return "off-map";
};

type TWanted = { areas: string[]; announced: boolean };

const readWanted = (): TWanted => {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
    if (
      parsed &&
      typeof parsed === "object" &&
      "areas" in parsed &&
      Array.isArray(parsed.areas) &&
      "announced" in parsed
    ) {
      return {
        areas: parsed.areas.filter((area): area is string => typeof area === "string"),
        announced: parsed.announced === true,
      };
    }
  } catch {
    // Unreadable or blocked storage: start clean.
  }
  return { areas: [], announced: false };
};

const saveWanted = (wanted: TWanted) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(wanted));
  } catch {
    // The stars just won't survive a reload.
  }
};

/**
 * The wanted level in Vice: a star for every part of the site visited this
 * session. The fifth one passes the mission. AEZAKMI clears them.
 */
export const useWantedLevel = (pathname: string, active: boolean): number => {
  const [wanted, setWanted] = useState<TWanted>(readWanted);

  useEffect(() => {
    if (!active) return;
    const area = areaOf(pathname);
    setWanted((current) => {
      if (current.areas.includes(area)) return current;
      const next = { ...current, areas: [...current.areas, area] };
      saveWanted(next);
      return next;
    });
  }, [active, pathname]);

  const stars = Math.min(MAX_STARS, wanted.areas.length);

  useEffect(() => {
    if (!active || stars < MAX_STARS || wanted.announced) return;
    const next = { ...wanted, announced: true };
    saveWanted(next);
    setWanted(next);
    showViceBanner({
      kicker: "Mission passed",
      title: "Respect +",
      note: "Five stars. You've seen every corner of the map.",
    });
  }, [active, stars, wanted]);

  useEffect(
    () =>
      onWantedLevelCleared(() => {
        const cleared = { areas: [], announced: false };
        saveWanted(cleared);
        setWanted(cleared);
      }),
    []
  );

  return stars;
};
