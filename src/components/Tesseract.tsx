import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

type TVec4 = [number, number, number, number];

/** The 16 corners of a 4D hypercube. */
const VERTICES: TVec4[] = Array.from({ length: 16 }, (_, index) => [
  index & 1 ? 1 : -1,
  index & 2 ? 1 : -1,
  index & 4 ? 1 : -1,
  index & 8 ? 1 : -1,
]);

/** The 32 edges: corners that differ in exactly one coordinate. */
const EDGES: [number, number][] = VERTICES.flatMap((_, a) =>
  [1, 2, 4, 8].map((bit) => [a, a ^ bit] as [number, number]).filter(([from, to]) => from < to)
);

const SIZE = 240;

/** Rotates in the XW and YZ planes, then projects 4D → 3D → 2D. */
const project = ([x, y, z, w]: TVec4, xw: number, yz: number) => {
  const x1 = x * Math.cos(xw) - w * Math.sin(xw);
  const w1 = x * Math.sin(xw) + w * Math.cos(xw);
  const y1 = y * Math.cos(yz) - z * Math.sin(yz);
  const z1 = y * Math.sin(yz) + z * Math.cos(yz);
  const k4 = 1 / (3 - w1);
  const [x3, y3, z3] = [x1 * k4, y1 * k4, z1 * k4];
  const k3 = 1 / (2.4 - z3);
  return [x3 * k3 * SIZE * 0.9, y3 * k3 * SIZE * 0.9, k4] as const;
};

/**
 * A slowly turning tesseract, drawn as thin lines: the 404 page's nod to the
 * five-dimensional bookshelf. Decorative; still with reduced motion.
 */
const Tesseract = () => {
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let frame = 0;
    const draw = (seconds: number) => {
      const points = VERTICES.map((vertex) => project(vertex, seconds * 0.35, 0.5 + seconds * 0.12));
      EDGES.forEach(([from, to], index) => {
        const line = lineRefs.current[index];
        if (!line) return;
        const [x1, y1, depth1] = points[from];
        const [x2, y2, depth2] = points[to];
        line.setAttribute("x1", x1.toFixed(2));
        line.setAttribute("y1", y1.toFixed(2));
        line.setAttribute("x2", x2.toFixed(2));
        line.setAttribute("y2", y2.toFixed(2));
        // The "inner" cube (further along w) fades back.
        line.setAttribute("stroke-opacity", Math.min(1, ((depth1 + depth2) / 2) * 1.6).toFixed(2));
      });
    };
    if (reduceMotion) {
      draw(2);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      draw((now - start) / 1000);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion]);

  return (
    <svg
      className="tesseract"
      viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`}
      aria-hidden="true"
    >
      {EDGES.map((_, index) => (
        <line
          key={index}
          ref={(node) => {
            lineRefs.current[index] = node;
          }}
        />
      ))}
    </svg>
  );
};

export default Tesseract;
