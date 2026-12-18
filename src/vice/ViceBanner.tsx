import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EASE_OUT } from "../motion";
import { onViceBanner, TViceBanner } from "./events";

const SHOW_MS = 3400;

/** The mission banner: one at a time, the newest replacing the last. */
const ViceBanner = () => {
  const reduceMotion = useReducedMotion();
  const [banner, setBanner] = useState<(TViceBanner & { id: number }) | null>(null);

  useEffect(
    () => onViceBanner((next) => setBanner({ ...next, id: performance.now() })),
    []
  );

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [banner]);

  return (
    <div className="vice-banner-host" role="status" aria-live="polite">
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            className="vice-banner"
            initial={{ opacity: 0, y: reduceMotion ? 0 : -18, scale: reduceMotion ? 1 : 1.08 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -10 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
          >
            <span className="vice-banner-kicker">{banner.kicker}</span>
            <span className="vice-banner-title">{banner.title}</span>
            {banner.note && <span className="vice-banner-note">{banner.note}</span>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ViceBanner;
