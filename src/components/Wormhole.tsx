import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import {
  TTravel,
  TTravelOrigin,
  WormholeContext,
} from "../context/WormholeContext";
import { EASE_OUT } from "../motion";
import { useCopy } from "../content/copy";

type TTrip = TTravelOrigin & { to: string; id: number };

const STREAKS = 40;
/** Pause under full cover while the new page mounts behind it. */
const HOLD_MS = 650;

/** Distance from a point to the farthest corner of the viewport. */
const coverRadius = ({ x, y }: TTravelOrigin) =>
  Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 2;

type TTransitProps = {
  trip: TTrip;
  onArrive: () => void;
  onDone: () => void;
};

/**
 * One trip: darkness spreads from the origin with rings rippling out, warp
 * streaks rush past while the route changes underneath, then the new page
 * opens from the centre of the screen.
 */
const Transit = ({ trip, onArrive, onDone }: TTransitProps) => {
  const cover = useMotionValue(0);
  const opening = useMotionValue(0);
  const [inTransit, setInTransit] = useState(false);
  const caption = useCopy().wormholeCaption;
  // The sequence runs once per trip. Navigating gives `navigate` (and so
  // onArrive) a new identity mid-trip, so read the callbacks through refs
  // instead of restarting the effect.
  const onArriveRef = useRef(onArrive);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onArriveRef.current = onArrive;
    onDoneRef.current = onDone;
  }, [onArrive, onDone]);

  // Fixed per trip: random streak angles and timings.
  const streaks = useMemo(
    () =>
      Array.from({ length: STREAKS }, (_, index) => ({
        angle: (index / STREAKS) * 360 + Math.random() * 6,
        delay: Math.random() * 0.6,
        length: 40 + Math.random() * 80,
      })),
    []
  );

  const clipPath = useTransform(cover, (radius) => `circle(${radius}px at ${trip.x}px ${trip.y}px)`);
  const mask = useTransform(opening, (radius) =>
    radius <= 0
      ? "none"
      : `radial-gradient(circle at 50% 50%, transparent ${radius}px, #000 ${radius + 2}px)`
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      await animate(cover, coverRadius(trip), { duration: 0.75, ease: [0.7, 0, 0.84, 0] });
      if (cancelled) return;
      setInTransit(true);
      onArriveRef.current();
      await new Promise((resolve) => window.setTimeout(resolve, HOLD_MS));
      if (cancelled) return;
      setInTransit(false);
      const centre = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      await animate(opening, coverRadius(centre), { duration: 1.1, ease: EASE_OUT });
      if (!cancelled) onDoneRef.current();
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [cover, opening, trip]);

  return (
    <div className="wormhole" aria-hidden="true">
      {[0, 0.14, 0.28].map((delay) => (
        <motion.span
          key={delay}
          className="wormhole-ring"
          style={{ left: trip.x, top: trip.y }}
          initial={{ scale: 0, opacity: 0.9 }}
          animate={{ scale: 1, opacity: 0 }}
          transition={{ duration: 1, delay, ease: EASE_OUT }}
        />
      ))}
      <motion.div
        className="wormhole-cover"
        style={{ clipPath, WebkitMaskImage: mask, maskImage: mask }}
      >
        <div className="wormhole-streaks">
          {streaks.map((streak, index) => (
            <span
              key={index}
              className="wormhole-streak-arm"
              style={{ transform: `rotate(${streak.angle}deg)` }}
            >
              <motion.span
                className="wormhole-streak"
                style={{ width: streak.length }}
                initial={{ x: 20, scaleX: 0.2, opacity: 0 }}
                animate={{ x: "60vmax", scaleX: 1, opacity: [0, 1, 0] }}
                transition={{
                  duration: 0.9,
                  delay: 0.3 + streak.delay,
                  ease: "easeIn",
                  repeat: Infinity,
                }}
              />
            </span>
          ))}
        </div>
        <AnimatePresence>
          {inTransit && (
            <motion.p
              className="wormhole-caption"
              initial={{ opacity: 0, letterSpacing: "0.6em" }}
              animate={{ opacity: 1, letterSpacing: "0.32em" }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
            >
              {caption}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

/**
 * Lets any page leave through the wormhole with useWormhole(). With reduced
 * motion it simply navigates.
 */
export const WormholeProvider = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [trip, setTrip] = useState<TTrip | null>(null);

  const travel = useCallback<TTravel>(
    (to, origin) => {
      if (reduceMotion) {
        navigate(to);
        return;
      }
      setTrip((current) => current ?? { to, ...origin, id: Date.now() });
    },
    [navigate, reduceMotion]
  );

  const arrive = useCallback(() => {
    if (trip) navigate(trip.to);
  }, [navigate, trip]);
  const finish = useCallback(() => setTrip(null), []);

  return (
    <WormholeContext.Provider value={travel}>
      {children}
      {trip && <Transit key={trip.id} trip={trip} onArrive={arrive} onDone={finish} />}
    </WormholeContext.Provider>
  );
};
