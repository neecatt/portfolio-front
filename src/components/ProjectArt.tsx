import { useId, useMemo } from "react";

type TProjectArtProps = {
  /** Any stable string; the same seed always draws the same picture. */
  seed: string;
  className?: string;
};

type TNode = { x: number; y: number; r: number };

const hashString = (value: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const mulberry32 = (seed: number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const WIDTH = 160;
const HEIGHT = 100;

/**
 * A generative "network" drawing for projects without a thumbnail, so cards
 * never show an empty box. Deterministic per seed.
 */
const ProjectArt = ({ seed, className }: TProjectArtProps) => {
  const id = useId().replace(/:/g, "");

  const { nodes, edges, hub } = useMemo(() => {
    const random = mulberry32(hashString(seed));
    const count = 12 + Math.floor(random() * 6);
    const points: TNode[] = Array.from({ length: count }, () => ({
      x: 10 + random() * (WIDTH - 20),
      y: 10 + random() * (HEIGHT - 20),
      r: 0.8 + random() * 1.6,
    }));

    const links = new Set<string>();
    points.forEach((point, index) => {
      const nearest = points
        .map((other, otherIndex) => ({
          otherIndex,
          distance: Math.hypot(other.x - point.x, other.y - point.y),
        }))
        .filter(({ otherIndex }) => otherIndex !== index)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 2);
      nearest.forEach(({ otherIndex }) => {
        const key = [index, otherIndex].sort((a, b) => a - b).join("-");
        links.add(key);
      });
    });

    return {
      nodes: points,
      edges: Array.from(links).map((key) => key.split("-").map(Number)),
      hub: Math.floor(random() * count),
    };
  }, [seed]);

  return (
    <svg
      className={className}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={`dots-${id}`} width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.35" style={{ fill: "rgba(var(--ink-rgb), 0.12)" }} />
        </pattern>
        <radialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" style={{ stopColor: "var(--accent)" }} stopOpacity="0.22" />
          <stop offset="100%" style={{ stopColor: "var(--accent)" }} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={WIDTH} height={HEIGHT} style={{ fill: "var(--media-bg)" }} />
      <rect width={WIDTH} height={HEIGHT} fill={`url(#dots-${id})`} />
      <circle
        cx={nodes[hub].x}
        cy={nodes[hub].y}
        r="34"
        fill={`url(#glow-${id})`}
      />
      {edges.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={nodes[a].x}
          y1={nodes[a].y}
          x2={nodes[b].x}
          y2={nodes[b].y}
          style={{ stroke: "var(--accent)" }}
          strokeOpacity="0.28"
          strokeWidth="0.4"
        />
      ))}
      {nodes.map((node, index) => (
        <circle
          key={index}
          cx={node.x}
          cy={node.y}
          r={index === hub ? node.r + 1.2 : node.r}
          style={{ fill: index === hub ? "var(--text-strong)" : "var(--accent)" }}
          fillOpacity={index === hub ? 0.9 : 0.7}
        />
      ))}
      <circle
        cx={nodes[hub].x}
        cy={nodes[hub].y}
        r="5.5"
        fill="none"
        style={{ stroke: "var(--accent)" }}
        strokeOpacity="0.5"
        strokeWidth="0.4"
      />
    </svg>
  );
};

export default ProjectArt;
