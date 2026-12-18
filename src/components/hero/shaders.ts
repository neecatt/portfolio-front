// 3D simplex noise by Ian McEwan / Ashima Arts (MIT), as used across WebGL demos.
const simplexNoise = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

/**
 * Where a point sits once the cloud collapses into a black hole, relative to
 * its centre and in view space, so the disk always faces the camera the same
 * way. Three populations, picked by the point's seed:
 *  - a thin accretion disk seen almost edge-on; inner orbits run faster, the
 *    far half is hidden behind the shadow, and the side turning toward us is
 *    brighter (relativistic beaming);
 *  - a halo hugging the shadow: the disk's far side, bent over the top and
 *    under the bottom by gravitational lensing;
 *  - a thin, white-hot photon ring at the shadow's edge.
 */
const blackHole = /* glsl */ `
const float TAU = 6.28318530718;

vec3 blackHolePoint(float seed, out float alpha, out float heat) {
  float kind = fract(seed * 91.7 + 0.13);
  float r3 = fract(seed * 13.37 + 0.71);
  float r4 = fract(seed * 57.31 + 0.29);
  vec3 q;

  if (kind < 0.6) {
    float radius = mix(1.5, 2.8, pow(r3, 1.3));
    float phi = r4 * TAU + uTime * 1.1 / pow(radius, 1.5);
    vec3 d = vec3(
      cos(phi) * radius,
      (fract(seed * 211.0) - 0.5) * 0.04 * radius,
      sin(phi) * radius
    );
    float incline = 0.16;
    q = vec3(
      d.x,
      d.y * cos(incline) - d.z * sin(incline),
      d.y * sin(incline) + d.z * cos(incline)
    );
    float approach = 0.5 + 0.5 * cos(phi);
    alpha = 0.45 + 0.9 * approach;
    if (q.z < 0.0 && abs(q.x) < 1.02) alpha = 0.0;
    heat = 1.0 - smoothstep(1.5, 2.8, radius);
  } else if (kind < 0.9) {
    float radius = mix(1.1, 1.85, pow(r3, 2.0));
    float psi = r4 * TAU + uTime * 0.35 / pow(radius, 1.5);
    q = vec3(cos(psi) * radius, sin(psi) * radius * 0.96, -0.05);
    alpha = (0.35 + 0.65 * abs(sin(psi))) * (0.6 + 0.4 * (0.5 + 0.5 * cos(psi)));
    heat = 1.0 - 0.8 * smoothstep(1.1, 1.85, radius);
  } else {
    float radius = 1.03 + (r3 - 0.5) * 0.035;
    float psi = r4 * TAU + uTime * 0.6;
    q = vec3(cos(psi) * radius, sin(psi) * radius, 0.0);
    alpha = 1.3;
    heat = 1.0;
  }
  return q;
}
`;

/**
 * Vice mode's solved shape instead of the black hole: a wanted level. Points
 * gather into five stars in a row, half tracing each outline and half filling
 * it. Every star waits as a faint outline until uStars passes its index, then
 * pops and burns gold, one after another.
 */
const wantedStars = /* glsl */ `
vec3 wantedStarPoint(float seed, out float alpha, out float heat) {
  float k = floor(fract(seed * 91.7 + 0.13) * 5.0);
  float r3 = fract(seed * 13.37 + 0.71);
  float r4 = fract(seed * 57.31 + 0.29);
  float r5 = fract(seed * 211.0);

  // A point on one of the star's ten edges, first vertex pointing up.
  float edge = floor(r3 * 10.0);
  float along = fract(r3 * 10.0);
  float a0 = edge * TAU / 10.0 + TAU / 4.0;
  float a1 = a0 + TAU / 10.0;
  bool outer = mod(edge, 2.0) < 0.5;
  float radius0 = outer ? 0.55 : 0.22;
  float radius1 = outer ? 0.22 : 0.55;
  vec2 point = mix(vec2(cos(a0), sin(a0)) * radius0, vec2(cos(a1), sin(a1)) * radius1, along);
  bool fill = r4 < 0.5;
  if (fill) point *= sqrt(r4 * 2.0);

  float lit = smoothstep(k, k + 0.6, uStars);
  float pop = 1.0 + 0.3 * sin(clamp((uStars - k) * 2.0, 0.0, 1.0) * 3.14159);
  vec2 centre = vec2((k - 2.0) * 1.25, sin(uTime * 1.6 + k * 0.9) * 0.04);

  alpha = fill ? mix(0.0, 0.9, lit) : mix(0.3, 1.25, lit);
  alpha *= 0.75 + 0.25 * sin(uTime * 3.0 + r5 * TAU);
  heat = lit * (fill ? 0.75 : 1.0);
  return vec3(centre + point * pop, 0.0);
}
`;

export const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uScatter;
uniform float uPixelRatio;
uniform float uSize;
uniform float uAspect;
uniform vec2 uPointer;
uniform float uPointerStrength;
uniform float uHole;
uniform float uHoleScale;
uniform float uPull;
uniform float uMorse;
uniform float uShape;
uniform float uStars;

attribute float aRandom;

varying float vAlpha;
varying float vHeat;

${simplexNoise}
${blackHole}
${wantedStars}

void main() {
  vec3 base = position;
  vec3 dir = normalize(base);

  // Slow "breathing": push points along their normal with drifting noise.
  float n = snoise(base * 0.85 + vec3(0.0, uTime * 0.12, uTime * 0.07));
  vec3 p = base + dir * n * 0.32;

  // Scroll scatters the cloud outward, each point at its own speed.
  vec3 scatterDir = normalize(dir + (vec3(aRandom, fract(aRandom * 7.13), fract(aRandom * 3.71)) - 0.5) * 0.9);
  float scatter = uScatter * (1.2 + aRandom * 3.0);
  p += scatterDir * scatter;

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mvPosition;

  // Bend points away from the pointer in screen space.
  vec2 ndc = clip.xy / clip.w;
  vec2 delta = (ndc - uPointer) * vec2(uAspect, 1.0);
  float dist = length(delta);
  float push = smoothstep(0.45, 0.0, dist) * uPointerStrength * (1.0 - uHole);
  // While the pointer rests near the core, gravity builds (uPull): the hole
  // widens a little and its rim warms, a hint before the collapse.
  mvPosition.xy += normalize(delta + 1e-5) * push * (0.45 + uPull * 0.18);
  float rim = push * (1.0 - push) * 4.0 * uPull * (0.25 + 0.75 * uMorse);

  // Solved: each point falls in at its own moment, swirling on the way, to a
  // black hole, or in Vice mode (uShape 1) to a row of wanted stars.
  float h = smoothstep(aRandom * 0.4, aRandom * 0.4 + 0.6, uHole);
  float holeAlpha;
  float heat;
  vec3 hole = uShape > 0.5
    ? wantedStarPoint(aRandom, holeAlpha, heat)
    : blackHolePoint(aRandom, holeAlpha, heat);
  vec3 center = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 holeView = center + (hole + scatterDir * scatter) * uHoleScale;

  float swirl = h * (1.0 - h) * 5.0;
  vec2 rel = mvPosition.xy - center.xy;
  rel = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * rel;
  vec3 cloudView = vec3(center.xy + rel, mvPosition.z);
  mvPosition.xyz = mix(cloudView, holeView, h);

  gl_Position = projectionMatrix * mvPosition;
  float sizeScale = mix(1.0, 0.75 + heat * 0.45, h);
  gl_PointSize = uSize * uPixelRatio * (0.55 + aRandom * 0.9) * sizeScale / -mvPosition.z;

  float fade = 1.0 - uScatter * 0.9;
  float glow = 0.35 + 0.65 * (n * 0.5 + 0.5);
  float cloudAlpha = glow * fade + push * 0.35 + rim * 0.6;
  float blackHoleAlpha = holeAlpha * (0.5 + 0.6 * heat) * fade;
  vAlpha = mix(cloudAlpha, blackHoleAlpha, h);
  vHeat = max(heat * h, min(1.0, rim * 1.2));
}
`;

export const fragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uHotColor;
uniform float uOpacity;
varying float vAlpha;
varying float vHeat;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float alpha = min(1.0, smoothstep(0.5, 0.05, r) * vAlpha * uOpacity);
  gl_FragColor = vec4(mix(uColor, uHotColor, vHeat), alpha);
}
`;
