"use client";

import React, { memo, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useMotionValueEvent, useTransform } from "framer-motion";
import { setContext, track } from "@/lib/analytics";
import { TAKEOFF_SEEN_KEY, takeoffClimb } from "./takeoffBus";
import { HZ, P, VIEW_H, VIEW_W, VP, col, r1 } from "./flightdeck/geometry";
import { Shell } from "./flightdeck/Shell";
import { Panel } from "./flightdeck/Panel";
import { resumePath } from "@/components/data";

// The landing scene: an airliner flight deck at the start of the take-off roll. Scrolling flies
// the take-off. Three layered SVGs share one camera (see flightdeck/geometry.ts):
//   1. the world outside, 2. the cockpit shell and HUD, 3. the glareshield and panel.
// Shake and parallax move only those layers; the name card and buttons stay still.

const ground = (X: number, z: number, h: number) => P(X, -h, z);
const quadBase = (X1: number, X2: number, z1: number, z2: number, h: number) =>
  `M${[ground(X1, z1, h), ground(X2, z1, h), ground(X2, z2, h), ground(X1, z2, h)].map((p) => p.join(" ")).join(" L")} Z`;
const quad = quadBase;
/** Many dots as one path (a circle each), so a frame updates one attribute, not hundreds of elements. */
const dotsPath = (dots: [number, number, number][]) =>
  dots
    .map(([x, y, rr]) => {
      const r = r1(rr);
      return `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${r1(2 * r)} 0a${r} ${r} 0 1 0 ${r1(-2 * r)} 0`;
    })
    .join("");
const face = (pts: [number, number, number][], h: number) => `M${pts.map(([X, Y, z]) => P(X, Y - h, z).join(" ")).join(" L")} Z`;

// ── Outside ─────────────────────────────────────────────────────────────
// ── Runways and taxiways ────────────────────────────────────────────────
// Explicit one-point perspective: every line parallel to our heading is a ground line at a
// fixed lateral offset X, so on screen it runs from the vanishing point (behind the centre
// post, on the horizon) at a slope of eyeHeight / X. Offsets are in eye heights:
//   main runway edges ±8   → about 7° below the horizon, meeting the sill near the outer
//                            edges of the two front panes
//   parallel taxiway ~14   → about 4°, much shallower
//   parallel runway 24–31  → about 2°, a thin sliver to the right
// The surfaces are static; only markings and lights move, sliding out from the vanishing
// point as distance travelled (d) increases.
const RWY = 8;
const TWY_L = 12.6;
const TWY_R = 15.4;
const TWY_C = (TWY_L + TWY_R) / 2;
const PRW_L = 24;
const PRW_R = 31;
const FAR = 900; // effectively the horizon
const EXITS = [70, 150, 240]; // rapid-exit taxiways, by distance along the runway
const EXIT_RUN = (TWY_L - RWY) / Math.tan((30 * Math.PI) / 180); // 30° in plan

/** Static surfaces and edge lines. Depends only on height, so it doesn't re-render during the roll. */
const GroundSurfaces = memo(function GroundSurfaces({ h }: { h: number }) {
  const strip = (X1: number, X2: number) => quad(X1, X2, 0.9, FAR, h);
  const line = (X: number, wdt: number) => quad(X - wdt, X + wdt, 0.9, FAR, h);
  return (
    <g>
      <path d={strip(PRW_L, PRW_R)} style={{ fill: col("runway") }} />
      <path d={strip(TWY_L, TWY_R)} style={{ fill: col("taxiway") }} />
      <path d={strip(-RWY, RWY)} style={{ fill: col("runway") }} />
      {/* Edge lines: main runway, taxiway (yellow) and parallel runway. */}
      <path d={`${line(-RWY + 0.25, 0.12)} ${line(RWY - 0.25, 0.12)} ${line(PRW_L + 0.2, 0.1)} ${line(PRW_R - 0.2, 0.1)}`} fill="rgba(240,240,235,0.6)" />
      <path d={`${line(TWY_L + 0.15, 0.06)} ${line(TWY_R - 0.15, 0.06)}`} fill="rgba(255,205,60,0.45)" />
    </g>
  );
});

/** Rapid-exit taxiways: strips leaving the runway's right edge at 30°, narrowing with distance. */
const RapidExits = ({ d, h }: { d: number; h: number }) => {
  const parts: string[] = [];
  const dots: [number, number, number][] = [];
  for (const s0 of EXITS) {
    const z0 = s0 - d;
    const z1 = z0 + EXIT_RUN;
    if (z1 < 1.2 || z0 > FAR) continue;
    const w = 0.9;
    const pts: [number, number][] = [
      [RWY, Math.max(1.2, z0 - w)],
      [RWY, Math.max(1.2, z0 + w * 2.2)],
      [TWY_L, Math.max(1.2, z1 + w)],
      [TWY_L, Math.max(1.2, z1 - w * 2.2)],
    ];
    parts.push(`M${pts.map(([X, z]) => ground(X, z, h).join(" ")).join(" L")} Z`);
    for (let k = 1; k < 6; k++) {
      const f = k / 6;
      const X = RWY + (TWY_L - RWY) * f;
      const z = z0 + EXIT_RUN * f;
      if (z < 1.5) continue;
      const [x, y] = ground(X, z, h);
      dots.push([x, y, Math.max(0.5, 4 / z)]);
    }
  }
  return (
    <g>
      <path d={parts.join(" ")} style={{ fill: col("taxiway") }} />
      <g style={{ opacity: "calc(var(--lights) * 0.6 + 0.4)" }}>
        <path d={dotsPath(dots)} fill="#3dff8c" />
      </g>
    </g>
  );
};

/** Markings and lights that move: dashes and dots slide along their perspective lines. */
const GroundMarkings = ({ d, h, lite }: { d: number; h: number; lite: boolean }) => {
  const dash = (X: number, half: number, len: number, period: number, near = 1.2, far = 420) => {
    const out: string[] = [];
    const first = Math.floor(d / period) * period;
    for (let s0 = first; s0 - d < far; s0 += period) {
      const z1 = s0 - d;
      const z2 = z1 + len;
      if (z2 < near) continue;
      out.push(quad(X - half, X + half, Math.max(near, z1), z2, h));
    }
    return out.join(" ");
  };
  const dots = (Xs: number[], period: number, size: number, far = 260) => {
    const out: [number, number, number][] = [];
    const first = Math.floor(d / period) * period;
    for (let s0 = first; s0 - d < far; s0 += period) {
      const z = s0 - d;
      if (z < 1.2) continue;
      for (const X of Xs) {
        const [x, y] = ground(X, z, h);
        out.push([x, y, Math.max(0.45, size / z)]);
      }
    }
    return out;
  };
  // Threshold piano keys at the start of the roll; they scroll away under us.
  const keys = [-6.6, -5.4, -4.2, -3, -1.8, 1.8, 3, 4.2, 5.4, 6.6].map((X) => quad(X - 0.4, X + 0.4, Math.max(1.2, 12 - d), 18 - d, h));
  // Phones only see the middle of the scene: the taxiway and parallel runway are almost
  // entirely off-screen there, so skip their lights and draw fewer, nearer runway lights.
  const edgeLights = lite ? dots([-RWY, RWY], 6, 9, 120) : dots([-RWY, RWY], 4, 9);
  const twyGreen = lite ? [] : dots([TWY_C], 3, 5, 200);
  const twyBlue = lite ? [] : dots([TWY_L, TWY_R], 5, 5, 200);
  const prwLights = lite ? [] : dots([PRW_L, PRW_R], 6, 4, 260);
  return (
    <g>
      {18 - d > 1.2 && <path d={keys.join(" ")} fill="rgba(245,245,240,0.88)" />}
      <path d={dash(0, 0.34, 3.4, 6)} fill="rgba(245,245,240,0.92)" />
      {!lite && <path d={dash(TWY_C, 0.08, 1.6, 3, 1.2, 300)} fill="rgba(255,205,60,0.85)" />}
      {!lite && <path d={dash((PRW_L + PRW_R) / 2, 0.15, 3.4, 6, 1.2, 300)} fill="rgba(245,245,240,0.7)" />}
      <g style={{ opacity: "calc(var(--lights) * 0.5 + 0.5)" }}>
        <path d={dotsPath([...edgeLights, ...prwLights])} fill="#fff6dc" />
      </g>
      <g style={{ opacity: "calc(var(--lights) * 0.6 + 0.4)" }}>
        <path d={dotsPath(twyGreen)} fill="#3dff8c" />
        <path d={dotsPath(twyBlue)} fill="#4f8cff" />
      </g>
    </g>
  );
};

const Ground = ({ d, h, lite = false }: { d: number; h: number; lite?: boolean }) => (
  <g>
    <GroundSurfaces h={Math.round(h * 100) / 100} />
    {!lite && <RapidExits d={d} h={h} />}
    <GroundMarkings d={d} h={h} lite={lite} />
  </g>
);

type Building = { X1: number; X2: number; s: number; depth: number; H: number; tower?: boolean; terminal?: boolean };
const BUILDINGS: Building[] = [];

const BuildingShape = ({ b, d, h }: { b: Building; d: number; h: number }) => {
  const z1 = Math.max(1.2, b.s - d);
  const z2 = b.s - d + b.depth;
  if (z2 < 1.5 || b.s - d > 260) return null;
  const inner = b.X2 < 0 ? b.X2 : b.X1;
  const winY = b.H * 0.55;
  return (
    <g>
      {/* Ground shadow on the sun side. */}
      <path d={face([[inner, 0, z1], [inner, 0, z2], [inner + (inner < 0 ? 1.2 : -1.2), 0, z2], [inner + (inner < 0 ? 1.2 : -1.2), 0, z1]], h)} fill="rgba(0,0,0,0.22)" />
      <path d={face([[b.X1, b.H, z1], [b.X2, b.H, z1], [b.X2, b.H, z2], [b.X1, b.H, z2]], h)} style={{ fill: col("building-roof") }} />
      <path d={face([[inner, 0, z1], [inner, 0, z2], [inner, b.H, z2], [inner, b.H, z1]], h)} style={{ fill: col("building-side") }} />
      {b.terminal && <path d={face([[inner, b.H * 0.25, z1], [inner, b.H * 0.25, z2], [inner, b.H * 0.85, z2], [inner, b.H * 0.85, z1]], h)} style={{ fill: col("glass-band") }} />}
      <path d={face([[b.X1, 0, z1], [b.X2, 0, z1], [b.X2, b.H, z1], [b.X1, b.H, z1]], h)} style={{ fill: col("building") }} />
      {!b.terminal && <path d={face([[b.X1 + 0.4, winY, z1], [b.X2 - 0.4, winY, z1], [b.X2 - 0.4, winY + 0.25, z1], [b.X1 + 0.4, winY + 0.25, z1]], h)} fill="#ffd28a" style={{ opacity: "calc(var(--lights) * 0.9)" }} />}
      {b.tower && <path d={face([[b.X1 - 0.5, b.H, z1], [b.X2 + 0.5, b.H, z1], [b.X2 + 0.5, b.H + 1.4, z1], [b.X1 - 0.5, b.H + 1.4, z1]], h)} fill="#ffe2a8" style={{ opacity: "var(--lights)" }} />}
    </g>
  );
};

// ── DXB concourse ───────────────────────────────────────────────────────
// A long, low tube with a vaulted roof of alternating silver ribs and teal glass, a blue glass
// facade along its runway side, and jet bridges at each stand.
// On the left of the runway, seen through the left side windows; it ends before the HUD area.
const C_IN = -26; // glass wall facing the runway
const C_RIDGE = -31;
const C_WALL = 1.0;
const C_RISE = 2.3;
// Two identical concourses one behind the other, with a short gap (where the tower stands).
const CONCOURSES: [number, number][] = [
  [24, 104],
  [114, 194],
];
const STANDS = CONCOURSES.flatMap(([a]) => [8, 20, 32, 44, 56, 68].map((o) => a + o));
const arc = (z: number, h: number, upto = Math.PI / 2, n = 6) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = (upto * i) / n;
    return P(C_RIDGE - (C_RIDGE - C_IN) * Math.cos(t), C_WALL + C_RISE * Math.sin(t) - h, z);
  });

const Concourse = ({ d, h, C_S0, C_S1, lite = false }: { d: number; h: number; C_S0: number; C_S1: number; lite?: boolean }) => {
  if (C_S1 - d < 2) return null;
  const z0 = Math.max(1.6, C_S0 - d);
  const segs: { d: string; glass: boolean }[] = [];
  // Phones draw the roof in fewer, larger ribs (the concourse is small in the corner there).
  const step = lite ? 6 : 3;
  const n = lite ? 3 : 6;
  for (let s0 = C_S0, k = 0; s0 < C_S1; s0 += step, k++) {
    const za = Math.max(1.6, s0 - d);
    const zb = s0 + step - d;
    if (zb <= 1.6 || za > 260) continue;
    const A = arc(za, h, Math.PI / 2, n);
    const B = arc(zb, h, Math.PI / 2, n).reverse();
    segs.push({ d: `M${[...A, ...B].map((p) => p.join(" ")).join(" L")} Z`, glass: k % 2 === 1 });
  }
  const zEnd = C_S1 - d;
  const wall = face([[C_IN, 0, z0], [C_IN, 0, zEnd], [C_IN, C_WALL, zEnd], [C_IN, C_WALL, z0]], h);
  const cap = `M${[...arc(z0, h, Math.PI, 10), P(C_IN + 2 * (C_RIDGE - C_IN), -h, z0), P(C_IN, -h, z0)].map((p) => p.join(" ")).join(" L")} Z`;
  const mullions = Array.from({ length: 14 }, (_, i) => C_S0 + i * 9 - d)
    .filter((z) => z > z0 && z < zEnd)
    .map((z) => `M${P(C_IN, -h, z).join(" ")} L${P(C_IN, C_WALL - h, z).join(" ")}`)
    .join(" ");
  return (
    <g>
      <path d={face([[C_IN + 1.4, 0, z0], [C_IN + 1.4, 0, zEnd], [C_IN, 0, zEnd], [C_IN, 0, z0]], h)} fill="rgba(0,0,0,0.2)" />
      {segs.map((sg, i) => (
        <path key={i} d={sg.d} style={{ fill: sg.glass ? col("glass-band") : col("vault") }} />
      ))}
      <path d={wall} style={{ fill: col("glass-band") }} />
      <path d={wall} fill="url(#to-glass-sheen)" />
      <path d={mullions} stroke="rgba(255,255,255,0.25)" strokeWidth="0.8" />
      {/* The rounded glass end facing us, as on Concourse A. */}
      <path d={cap} style={{ fill: col("glass-band") }} />
      <path d={`M${arc(z0, h, Math.PI, 10).map((p) => p.join(" ")).join(" L")}`} fill="none" style={{ stroke: col("vault") }} strokeWidth="2" />
      <g style={{ opacity: "calc(var(--lights) * 0.8)" }}>
        <path d={face([[C_IN, 0.35, z0], [C_IN, 0.35, zEnd], [C_IN, 0.42, zEnd], [C_IN, 0.42, z0]], h)} fill="#ffd28a" />
      </g>
    </g>
  );
};

/** DXB-style control tower: a blue core inside a white A-frame of arched legs, a ringed cab and a mast. */
const AtcTower = ({ s, d, h }: { s: number; d: number; h: number }) => {
  const z = s - d;
  if (z < 4 || z > 260) return null;
  const X = -36; // in the gap between the two concourses
  const pt = (dx: number, Y: number) => P(X + dx, Y - h, z).join(" ");
  const H = 10;
  return (
    <g>
      {/* Core. */}
      <path d={`M${pt(-0.55, 0)} L${pt(0.55, 0)} L${pt(0.55, H)} L${pt(-0.55, H)} Z`} style={{ fill: col("tower-core") }} />
      <path d={`M${pt(0.15, 0)} L${pt(0.55, 0)} L${pt(0.55, H)} L${pt(0.15, H)} Z`} fill="rgba(0,0,0,0.18)" />
      {/* White A-frame legs, curving in to meet the cab, with cross-braces. */}
      <path d={`M${pt(-2.6, 0)} Q${pt(-2.3, H * 0.75)} ${pt(-1.1, H)} M${pt(2.6, 0)} Q${pt(2.3, H * 0.75)} ${pt(1.1, H)}`} fill="none" style={{ stroke: col("vault") }} strokeWidth={r1(Math.max(0.8, 120 / z))} strokeLinecap="round" />
      <path d={`M${pt(-2.4, 2)} L${pt(-0.55, 4)} M${pt(2.4, 2)} L${pt(0.55, 4)} M${pt(-2.2, 5)} L${pt(-0.55, 7)} M${pt(2.2, 5)} L${pt(0.55, 7)}`} fill="none" style={{ stroke: col("vault") }} strokeWidth={r1(Math.max(0.5, 50 / z))} />
      {/* Cab: rings and glass bands that flare outward towards a wide flat roof, then a lattice mast. */}
      <path d={`M${pt(-0.9, H)} L${pt(0.9, H)} L${pt(1.15, H + 0.5)} L${pt(-1.15, H + 0.5)} Z`} style={{ fill: col("vault") }} />
      <path d={`M${pt(-1.15, H + 0.5)} L${pt(1.15, H + 0.5)} L${pt(1.35, H + 1.2)} L${pt(-1.35, H + 1.2)} Z`} style={{ fill: col("glass-band") }} />
      <path d={`M${pt(-1.35, H + 1.2)} L${pt(1.35, H + 1.2)} L${pt(1.5, H + 1.6)} L${pt(-1.5, H + 1.6)} Z`} style={{ fill: col("vault") }} />
      <path d={`M${pt(-1.5, H + 1.6)} L${pt(1.5, H + 1.6)} L${pt(1.75, H + 2.4)} L${pt(-1.75, H + 2.4)} Z`} style={{ fill: col("glass-band") }} />
      <path d={`M${pt(-1.85, H + 2.4)} L${pt(1.85, H + 2.4)} L${pt(1.85, H + 2.75)} L${pt(-1.85, H + 2.75)} Z`} style={{ fill: col("vault") }} />
      <path d={`M${pt(-0.35, H + 2.75)} L${pt(0, H + 4.2)} L${pt(0.35, H + 2.75)} M${pt(-0.25, H + 3.2)} L${pt(0.25, H + 3.2)} M${pt(-0.15, H + 3.7)} L${pt(0.15, H + 3.7)}`} fill="none" style={{ stroke: col("vault") }} strokeWidth="0.8" />
      <circle cx={P(X, H + 4.2 - h, z)[0]} cy={P(X, H + 4.2 - h, z)[1]} r="0.9" fill="#ff4a3a" style={{ opacity: "calc(var(--lights) + 0.3)" }} />
      <path d={`M${pt(-1.3, H + 0.85)} L${pt(1.3, H + 0.85)}`} stroke="#ffd59a" strokeWidth="0.6" style={{ opacity: "var(--lights)" }} />
    </g>
  );
};

const JetBridge = ({ s, d, h }: { s: number; d: number; h: number }) => {
  const z = s - d;
  if (z < 2.5 || z > 220) return null;
  return (
    <g>
      <path d={face([[C_IN + 3.2, 0.75, z], [C_IN, 0.75, z], [C_IN, 0.75, z + 0.7], [C_IN + 3.2, 0.75, z + 0.7]], h)} style={{ fill: col("vault") }} />
      <path d={face([[C_IN + 3.2, 0.4, z], [C_IN, 0.4, z], [C_IN, 0.75, z], [C_IN + 3.2, 0.75, z]], h)} style={{ fill: col("building-side") }} />
      <path d={face([[C_IN + 2.6, 0, z + 0.3], [C_IN + 2.5, 0, z + 0.3], [C_IN + 2.5, 0.4, z + 0.3], [C_IN + 2.6, 0.4, z + 0.3]], h)} fill="#333" />
    </g>
  );
};

/** A parked widebody, nose-in at its stand, drawn from one shared symbol. */
const Jet = ({ s, d, h }: { s: number; d: number; h: number }) => {
  const z = s - d + 0.35;
  if (z < 3 || z > 220) return null;
  const [x, y] = P(C_IN + 5.4, -h, z);
  const k = r1((440 / z) * 1.7);
  // Mirrored so the nose points left, into its stand.
  return <use href="#jet-art" transform={`translate(${x} ${y}) scale(${-k} ${k})`} />;
};

const Surroundings = ({ d, h, lite = false }: { d: number; h: number; lite?: boolean }) => {
  const blue: [number, number, number][] = [];
  for (let s = 0; s < 260; s += 2) {
    const z = s - d;
    if (z < 1 || z > 160) continue;
    for (const X of [] as number[]) {
      const [x, y] = ground(X, z, h);
      blue.push([x, y, Math.max(0.6, 5 / z)]);
    }
  }
  const zA = Math.max(1, -10 - d);
  const taxiEnd = 260 - d;
  const apronA = Math.max(1, 20 - d);
  const apronB = 200 - d;
  // Yellow lead-in lines from the apron taxiway to each stand.
  const leads = STANDS.map((st) => quad(-25, -18, Math.max(1, st + 0.25 - d), Math.max(1.05, st + 0.45 - d), h)).join(" ");
  return (
    <>
      {/* Apron in front of the terminal, with its taxiway line and stand lead-ins. */}
      {apronB > 1 && (
        <>
          <path d={quad(-26, -15, apronA, apronB, h)} style={{ fill: col("apron") }} />
          <path d={quad(-17.1, -16.95, apronA, apronB, h)} fill="rgba(255,205,60,0.7)" />
          <path d={leads} fill="rgba(255,205,60,0.6)" />
        </>
      )}
      {[...BUILDINGS]
        .sort((a, b) => b.s - a.s)
        .map((b, i) => (
          <BuildingShape key={i} b={b} d={d} h={h} />
        ))}
      <AtcTower s={108} d={d} h={h} />
      {[...CONCOURSES].reverse().map(([a, b]) => (
        <Concourse key={a} C_S0={a} C_S1={b} d={d} h={h} lite={lite} />
      ))}
      {STANDS.map((st) => (
        <JetBridge key={st} s={st} d={d} h={h} />
      ))}
      {STANDS.map((st) => (
        <Jet key={st} s={st} d={d} h={h} />
      ))}
      <g style={{ opacity: "calc(var(--lights) + 0.15)" }}>
        {blue.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r1(r)} fill="#4f8cff" />
        ))}
      </g>
    </>
  );
};

// ── Dubai skyline ───────────────────────────────────────────────────────
// Screen-space silhouettes on the horizon, in three layers: a pale hazy back row, the Sheikh Zayed
// Road cluster with the landmarks, and the Burj Khalifa well above everything else.
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const BACK_ROW = Array.from({ length: 38 }, (_, i) => [520 + i * 11 + hash(i) * 6, 6 + hash(i + 50) * 14, 6 + hash(i + 90) * 5] as const);
// [x, height, width, top]: flat, slanted or crowned tops, unevenly spaced.
const SZR: [number, number, number, "flat" | "slant" | "crown" | "spire"][] = [
  [596, 15, 6, "flat"], [628, 21, 5, "slant"], [668, 18, 5, "crown"], [676, 24, 6, "flat"], [684, 14, 4, "slant"],
  [712, 26, 5, "spire"], [719, 19, 6, "flat"], [727, 31, 5, "crown"], [734, 22, 5, "slant"], [741, 17, 6, "flat"],
  [752, 28, 5, "flat"], [759, 20, 4, "crown"], [768, 23, 6, "slant"], [779, 16, 5, "flat"], [816, 18, 6, "crown"],
  [825, 13, 5, "flat"], [836, 21, 5, "slant"], [846, 15, 6, "flat"], [860, 11, 5, "flat"],
];
const tower = ([x, t, w, top]: (typeof SZR)[number]) => {
  const y = HZ - t;
  if (top === "slant") return `M${x} ${HZ} V${y + 3} L${x + w} ${y} V${HZ} Z`;
  if (top === "crown") return `M${x} ${HZ} V${y + 2} L${x + w / 2} ${y - 3} L${x + w} ${y + 2} V${HZ} Z`;
  if (top === "spire") return `M${x} ${HZ} V${y} H${x + w / 2 - 0.4} V${y - 7} H${x + w / 2 + 0.4} V${y} H${x + w} V${HZ} Z`;
  return `M${x} ${HZ} V${y} H${x + w} V${HZ} Z`;
};
// Burj Khalifa: staggered setbacks that step in on alternating sides, and a long needle spire.
// Left of centre in the skyline, so it stays in frame on narrow screens.
const BURJ_X = 616;
const BURJ = (() => {
  const L = [[0, 7.5], [12, 7.5], [12, 6.2], [24, 6.2], [24, 5], [36, 5], [36, 3.8], [47, 3.8], [47, 2.8], [57, 2.8], [57, 1.8], [66, 1.8], [66, 1.1], [74, 1.1]];
  const R = [[0, 7.5], [18, 7.5], [18, 6], [30, 6], [30, 4.6], [42, 4.6], [42, 3.4], [52, 3.4], [52, 2.4], [61, 2.4], [61, 1.5], [70, 1.5], [70, 1.1], [74, 1.1]];
  const up = R.map(([y, w]) => `${BURJ_X + w} ${HZ - y}`);
  const down = [...L].reverse().map(([y, w]) => `${BURJ_X - w} ${HZ - y}`);
  return `M${up.join(" L")} L${BURJ_X + 0.5} ${HZ - 80} L${BURJ_X} ${HZ - 100} L${BURJ_X - 0.5} ${HZ - 80} L${down.join(" L")} Z`;
})();
// Emirates Towers: two slim towers with sharp triangular tops, one taller.
const EMIRATES = [
  `M688 ${HZ} V${HZ - 30} L692 ${HZ - 42} L696 ${HZ - 30} V${HZ} Z`,
  `M699 ${HZ} V${HZ - 25} L702.5 ${HZ - 35} L706 ${HZ - 25} V${HZ} Z`,
];
// Cayan Tower: a twisting tower, its outline zig-zagging as the floors rotate.
const CAYAN = (() => {
  const x = 796;
  const pts: string[] = [];
  for (let i = 0; i <= 8; i++) pts.push(`${x + 5 + (i % 2 ? 1.2 : -1.2)} ${HZ - i * 3.6}`);
  for (let i = 8; i >= 0; i--) pts.push(`${x + (i % 2 ? -1.2 : 1.2)} ${HZ - i * 3.6}`);
  return `M${pts.join(" L")} Z`;
})();
// Museum of the Future: a low torus on a mound. Dubai Frame: a tall thin rectangle frame.
const MUSEUM = `M648 ${HZ - 2} a7.5 6 0 1 0 15 0 a7.5 6 0 1 0 -15 0 Z M651.5 ${HZ - 2} a4 2.6 0 1 1 8 0 a4 2.6 0 1 1 -8 0 Z`;
const FRAME = `M572 ${HZ} V${HZ - 27} H584 V${HZ} H581.6 V${HZ - 24.6} H574.4 V${HZ} Z`;

const Skyline = memo(function Skyline() {
  const lights: [number, number][] = [];
  SZR.forEach(([x, t, w], i) => {
    for (let k = 0; k < 4; k++) if (hash(i * 7 + k) > 0.35) lights.push([x + 1 + hash(i * 3 + k) * (w - 2), HZ - 2 - hash(i * 11 + k) * (t - 4)]);
  });
  for (let k = 0; k < 14; k++) lights.push([BURJ_X - 3 + hash(k + 200) * 6, HZ - 3 - hash(k + 300) * 60]);
  return (
    <g>
      <g style={{ fill: col("skyline-far") }}>
        {BACK_ROW.map(([x, t, w], i) => (
          <rect key={i} x={r1(x)} y={r1(HZ - t)} width={r1(w)} height={r1(t)} />
        ))}
      </g>
      <rect x="-1000" y={HZ - 40} width="3000" height="42" fill="url(#to-haze)" />
      <g style={{ fill: col("skyline") }}>
        {SZR.map((b, i) => (
          <path key={i} d={tower(b)} />
        ))}
        {EMIRATES.map((p) => (
          <path key={p} d={p} />
        ))}
        <path d={CAYAN} />
        <path d={MUSEUM} fillRule="evenodd" />
        <path d={FRAME} />
        <path d={BURJ} />
      </g>
      {/* A cooler sheen down one side of the Burj and the Emirates Towers. */}
      <path d={`M${BURJ_X} ${HZ} V${HZ - 74} L${BURJ_X + 1.1} ${HZ - 74} L${BURJ_X + 7.5} ${HZ} Z`} fill="rgba(255,255,255,0.08)" />
      <g style={{ opacity: "var(--lights)" }}>
        {lights.map(([x, y], i) => (
          <rect key={i} x={r1(x)} y={r1(y)} width="0.8" height="0.6" fill={i % 5 ? "#ffd59a" : "#fff1d6"} />
        ))}
      </g>
      <circle cx={BURJ_X} cy={HZ - 100} r="1" fill="#ff4a3a" style={{ opacity: "calc(var(--lights) + 0.3)" }} />
      <rect x="-1000" y={HZ - 12} width="3000" height="14" fill="url(#to-haze)" />
    </g>
  );
});

/** Sky, sun, stars and the distant city: everything that doesn't change frame to frame. */
const Backdrop = memo(function Backdrop() {
  return (
    <>
      <rect x="-1000" y={-2000} width="3000" height={2000 + HZ} fill="url(#to-sky)" />
      <g style={{ opacity: "var(--stars)" }}>
        {Array.from({ length: 50 }).map((_, i) => (
          <circle key={i} cx={((i * 151) % 1400) - 200} cy={-300 + ((i * 89) % 330)} r={i % 5 ? 0.7 : 1.2} fill="#fff" />
        ))}
      </g>
      <circle cx="330" cy={HZ - 6} r="170" fill="url(#to-sun)" style={{ opacity: "var(--sun)" }} />
      {/* Soft clouds, daytime only. They drift slowly; reduced motion holds them still. */}
      <g className="cloud-drift" style={{ opacity: "var(--clouds)" }} filter="url(#to-cloud-blur)">
        {[
          [120, 70, 110, 16],
          [430, 40, 140, 18],
          [760, 95, 120, 14],
          [980, 55, 100, 15],
          [-120, 120, 130, 15],
          [600, 150, 90, 10],
        ].map(([x, y, rx, ry], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity="0.85" />
            <ellipse cx={x - rx * 0.35} cy={y - ry * 0.7} rx={rx * 0.45} ry={ry * 1.1} fill="#fff" opacity="0.9" />
            <ellipse cx={x + rx * 0.25} cy={y - ry * 0.5} rx={rx * 0.4} ry={ry} fill="#fff" opacity="0.85" />
          </g>
        ))}
      </g>
      <Skyline />
      <rect x="-1000" y={HZ} width="3000" height="1400" fill="url(#to-ground)" />
      {/* A few long sand ripples for texture. */}
      <g style={{ stroke: col("ground-far", 0.6) }} strokeWidth="1" fill="none">
        <path d={`M-200 ${HZ + 14} Q 200 ${HZ + 11} 600 ${HZ + 15} T 1300 ${HZ + 13}`} />
        <path d={`M-200 ${HZ + 34} Q 250 ${HZ + 30} 700 ${HZ + 36} T 1300 ${HZ + 32}`} />
        <path d={`M-200 ${HZ + 70} Q 300 ${HZ + 64} 800 ${HZ + 72} T 1300 ${HZ + 66}`} />
      </g>
      <rect x="-1000" y={HZ - 1} width="3000" height="2" style={{ fill: col("sky-3", 0.8) }} />
      <g style={{ opacity: "var(--lights)" }}>
        {Array.from({ length: 90 }).map((_, i) => (
          <circle key={i} cx={((i * 37) % 1400) - 200} cy={HZ + 2 + ((i * 13) % 6)} r="1" fill="#ffd59a" opacity={0.4 + ((i * 7) % 5) / 10} />
        ))}
      </g>
    </>
  );
});

const OutsideDefs = memo(function OutsideDefs() {
  return (
    <defs>
      <linearGradient id="to-sky" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-420} y2={HZ}>
        <stop offset="0" style={{ stopColor: col("sky-0") }} />
        <stop offset="0.45" style={{ stopColor: col("sky-1") }} />
        <stop offset="0.8" style={{ stopColor: col("sky-2") }} />
        <stop offset="0.975" style={{ stopColor: col("sky-3") }} />
        <stop offset="1" style={{ stopColor: col("sky-3") }} />
      </linearGradient>
      <linearGradient id="to-ground" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={HZ} y2={HZ + 260}>
        <stop offset="0" style={{ stopColor: col("ground-far") }} />
        <stop offset="1" style={{ stopColor: col("ground") }} />
      </linearGradient>
      <filter id="to-cloud-blur" x="-20%" y="-50%" width="140%" height="200%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <linearGradient id="to-haze" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" style={{ stopColor: col("haze", 0) }} />
        <stop offset="0.75" style={{ stopColor: col("haze", 0.55) }} />
        <stop offset="1" style={{ stopColor: col("haze", 0.2) }} />
      </linearGradient>
      <linearGradient id="to-glass-sheen" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.25" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <clipPath id="jet-fin">
        <path d="M-1.6 -0.5 L-1.1 -0.5 L-1.38 -1.1 L-1.56 -1.1 Q-1.6 -1.1 -1.6 -1.05 Z" />
      </clipPath>
      {/* One widebody, side-on with its nose to the right. White, with a UAE flag on the tail. */}
      <g id="jet-art">
        <ellipse cx="0" cy="0" rx="1.8" ry="0.12" fill="rgba(0,0,0,0.28)" />
        <path d="M-1.6 -0.5 L1.35 -0.5 Q1.62 -0.5 1.65 -0.39 Q1.62 -0.29 1.35 -0.27 L-1.42 -0.27 Q-1.66 -0.32 -1.6 -0.5 Z" style={{ fill: col("jet") }} />
        <path d="M-1.58 -0.31 L1.4 -0.31" stroke="rgba(0,0,0,0.12)" strokeWidth="0.04" />
        <path d="M-0.25 -0.34 L0.55 -0.34 L0.28 -0.2 L-0.38 -0.2 Z" style={{ fill: col("jet") }} stroke="rgba(0,0,0,0.25)" strokeWidth="0.02" />
        <ellipse cx="0.22" cy="-0.19" rx="0.24" ry="0.075" style={{ fill: col("jet") }} stroke="rgba(0,0,0,0.3)" strokeWidth="0.02" />
        <path d="M-1.0 -0.43 H1.15" stroke="rgba(30,40,60,0.6)" strokeWidth="0.03" strokeDasharray="0.04 0.05" />
        <path d="M1.42 -0.44 L1.55 -0.44" stroke="#1a2230" strokeWidth="0.05" />
        <path d="M-0.08 -0.27 V0 M1.05 -0.27 V0" stroke="#333" strokeWidth="0.03" />
        {/* Tail after the Emirates scheme: green, white and black stripes sweep down and forward
            from the trailing edge into a red band that runs from mid-fin onto the fuselage. */}
        <g clipPath="url(#jet-fin)">
          <rect x="-1.62" y="-1.12" width="0.56" height="0.64" fill="#fff" />
          <path d="M-1.64 -1.05 L-1.4 -0.93 L-1.36 -0.86 L-1.64 -0.96 Z" fill="#00843d" />
          <path d="M-1.64 -0.88 L-1.33 -0.76 L-1.28 -0.68 L-1.64 -0.79 Z" fill="#111" />
          <path d="M-1.42 -0.94 L-1.35 -0.96 L-0.98 -0.44 L-1.14 -0.44 Z" fill="#d0202a" />
          <rect x="-1.62" y="-1.12" width="0.56" height="0.64" fill="#000" style={{ opacity: "var(--jet-dim)" }} />
        </g>
        <path d="M-1.18 -0.5 L-1.03 -0.5 L-0.86 -0.29 L-1.0 -0.28 Z" fill="#d0202a" />
        <path d="M-1.6 -0.5 L-1.1 -0.5 L-1.38 -1.1 L-1.56 -1.1 Q-1.6 -1.1 -1.6 -1.05 Z" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="0.02" />
      </g>
      <radialGradient id="to-sun">
        <stop offset="0" stopColor="#fff6dc" />
        <stop offset="0.08" stopColor="#ffd88a" stopOpacity="0.95" />
        <stop offset="0.35" stopColor="#ff9a4a" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ff7a3a" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
});

const CALLOUTS: [number, string][] = [
  [0, "THRUST SET"],
  [0.267, "80 KNOTS"],
  [0.42, "V1"], // a beat before ROTATE, so both read even in the quicker standard pacing
  [0.5, "ROTATE"],
  [0.61, "V2"], // just after lift-off (LIFTOFF)
  [0.66, "POSITIVE RATE"],
  [0.71, "GEAR UP"],
];

const Layer = React.forwardRef<HTMLDivElement, { children: React.ReactNode; label?: string }>(function Layer({ children, label }, ref) {
  // The slight overscan (and the compositing hint) is only needed for desktop mouse parallax.
  return (
    <div ref={ref} className="absolute inset-0 md:inset-[-12px] md:will-change-transform">
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        {children}
      </svg>
    </div>
  );
});

/** The intro, from first frame to removal. */
/** Length of the master timeline (the pacings below play it faster or slower). */
export const TAKEOFF_TOTAL_MS = 7400;
// Timeline (ms), paced like a real departure:
//  - hold (0–400): brakes on, thrust set.
//  - roll (400–4000): after thrust-up the plane creeps, then the speed builds hard (speed grows
//    as time^ROLL_POW), so the runway lights barely move at first and then stream past: 80 KNOTS
//    late in the roll, V1 just before rotation.
//  - rotation and climb (4000–6000): ROTATE, a gradual nose-up to 15° over about 2 s. The nose
//    wheel comes up first; the main wheels keep rolling (the rumble fading as the wings take the
//    weight) until lift-off at about 7° (LIFTOFF), and only then does the ground fall away. Then V2,
//    POSITIVE RATE, GEAR UP. The camera move starts at ROTATE but barely moves until after lift-off.
//  - dusk (4700–6450): runs into the camera's final rush, so the last of the glow sweeps away as
//    the pane fills the screen; it completes just before the hand-off (never delays it): the plane keeps climbing; the sky darkens from the zenith down (golden
//    amber → deep amber → warm dark brown → the page colour) until every window shows flat page
//    colour. In daylight it climbs through cloud to the page beige. The cockpit stays fully lit.
//  - camera (4000–7400): from ROTATE, a slow forward drift through the middle of the windscreen,
//    running under the climb and the dusk; it only rushes, by perspective, at the end.
//  - hand-off: the moment the frame has passed the camera (the screen is flat page colour), the
//    page content appears and the overlay, now the same colour as the page, clears.
const T = { hold: 400, roll: 4000, climb: 6000, duskFrom: 4700, dusk: 6450, dollyFrom: 4000, end: 7400 } as const;

// ── Pacing ───────────────────────────────────────────────────────────────
// T above is the master timeline. A pacing plays each phase of it at its own rate (2 = twice as
// fast), so the parts that carry the experience keep their time and the rest is quicker:
//  - hold: the brakes-on moment before the roll; carries little.
//  - roll: the slow creep after thrust-up and the surge to V1, the heart of it; kept close to real.
//  - climb: rotation, lift-off and the climb-out; the payoff, a little quicker.
//  - tail: the last of the dusk and the camera rushing into the window; a transition, so always quick.
// `shake` scales the runway rumble; it builds with speed (`shakeCurve` > 1 makes it build later and harder).
// `shakeFreq` is how quickly it shakes (radians per ms: 0.125 is about 20 shakes a second).
// The roll's speed curve: speed = rollLin·u + (1 − rollLin)·u^rollPow over the roll (u: 0 → 1).
// `rollLin` gives an immediate, gentle but visible roll from brake release; `rollPow` (higher)
// holds the speed down longer, then surges. Distance down the runway is the integral of speed,
// so the runway streams by as speed builds; `rollDist` is how far down the runway rotation comes.
export type Pacing = { hold: number; roll: number; climb: number; tail: number; shake: number; shakeCurve: number; rollPow: number; rollLin: number; rollDist: number; shakeFreq: number };
export const PACING = {
  /** Every page load: about 4.2 s to the page. A short roll (about 1.9 s): rollDist is scaled
   *  with the roll's length, so the runway streams by just as fast at rotation. */
  standard: { hold: 2, roll: 1.9, climb: 1.5, tail: 1.7, shake: 1, shakeCurve: 1, rollPow: 1.7, rollLin: 0.06, rollDist: 91, shakeFreq: 0.08 },
  /** "Replay take-off": for the fans. A long roll down the runway (about 8 s) with a slow creep
   *  that builds to a strong surge, heavier progressive shake, and a gentle, gradual rotation and
   *  lift-off (about 3.6 s); about 13 s in all. The zoom at the end stays quick. */
  immersive: { hold: 1.4, roll: 0.42, climb: 0.55, tail: 1.7, shake: 1.8, shakeCurve: 1.5, rollPow: 2.3, rollLin: 0.2, rollDist: 200, shakeFreq: 0.08 },
} satisfies Record<string, Pacing>;
export type PacingName = keyof typeof PACING;
type SkipMethod = "button" | "scroll" | "key";
// Flight mode annunciations, as fixed arrays so the displays showing them only redraw when they change.
const FMA_TAKEOFF: [string, string, string] = ["THR REF", "TO/GA", "TO/GA"];
const FMA_CLIMB: [string, string, string] = ["THR REF", "LNAV", "VNAV SPD"];
/** Master-timeline ms at `real` ms of playback under a pacing. */
const timelineAt = (real: number, pace: Pacing) => {
  const edges = [0, T.hold, T.roll, T.climb, Infinity];
  const rates = [pace.hold, pace.roll, pace.climb, pace.tail];
  let r = Math.max(0, real);
  for (let i = 0; i < 4; i++) {
    const realLen = (edges[i + 1] - edges[i]) / rates[i];
    if (r <= realLen) return edges[i] + r * rates[i];
    r -= realLen;
  }
  return T.end;
};
/** Default roll acceleration curve (each pacing sets its own `rollPow`): speed grows as time^ROLL_POW. */
const ROLL_POW = 1.7;
const HANDOFF_MS = 350; // the overlay (pure page colour by then) clearing as the page content appears
const SKIP_DOLLY_MS = 550;
// A frame that arrives late (the browser was busy) moves the take-off on by at most this much, so
// a stall pauses it instead of skipping part of it.
const MAX_FRAME_MS = 50;
// Before starting: wait for two frames in a row under SMOOTH_FRAME_MS, for at most SETTLE_CAP_MS.
const SMOOTH_FRAME_MS = 40;
const SETTLE_CAP_MS = 1500;
// The camera move, as a real forward move: each layer scales by its depth, 1 / (1 − travel / depth),
// about the vanishing point in the middle of the windscreen. The panel and yokes are closest and rush past
// first; the window frame next; outside is effectively at infinity and doesn't move.
const DEPTH = { panel: 0.62, shell: 1 } as const;
const TRAVEL = 0.93; // how far the camera moves, in shell depths (the frame ends ~14× larger)
/** Camera travel at dolly progress v: a very gentle start (a slow drift under the climb); perspective does the rush. */
const travelAt = (v: number) => TRAVEL * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, v)))) ** 1.8;
const depthScale = (v: number, depth: number) => 1 / Math.max(0.02, 1 - travelAt(v) / depth);
/** Once the instruments are mostly past the camera (the panel half faded, at 4.5×), it's mostly
 *  frame and sky, so the rest of the move plays this many times faster. */
const AFTER_PANEL_SPEED = 2.5;
const PANEL_GONE_V = (() => {
  let v = 0;
  while (v < 1 && depthScale(v, DEPTH.panel) < 4.5) v += 0.001;
  return v;
})();
/** Camera-move progress at `ms` into it (base duration `dur`), with the faster tail. */
const dollyAt = (ms: number, dur: number) => {
  const v = ms / dur;
  return v <= PANEL_GONE_V ? Math.max(0, v) : Math.min(1, PANEL_GONE_V + (v - PANEL_GONE_V) * AFTER_PANEL_SPEED);
};
const SCENE_END = 0.76; // scene time at GEAR UP; the dusk climb carries it on to 1
/** Scene time when the main wheels leave the runway (rotation starts at 0.5). */
const LIFTOFF = 0.6;
/** The same moment on the master timeline (ms). */
const LIFTOFF_MS = T.roll + ((LIFTOFF - 0.5) / (SCENE_END - 0.5)) * (T.climb - T.roll);
/** By this scale the first officer's pane covers the whole screen (desktop and phone): the hand-off point. */
const HANDOFF_SCALE = 8.5;
/** The camera's aim drifts from the centre post to the middle of the first officer's front pane,
 *  so the post sweeps off the left edge like a passing pillar (scene units). */
const AIM = { postX: VP, paneX: 630, y: 190 } as const;
/** How far the aim has drifted at dolly progress v (0 → 1). */
const drift = (v: number) => ease(clamp01((v - 0.25) / 0.6));
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Ease in and out (smoothstep). */
const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
/** Roll speed (0 → 1) at roll progress u, and the distance covered (0 → 1, the normalised integral). */
const rollSpeed = (u: number, pace: Pacing) => pace.rollLin * u + (1 - pace.rollLin) * u ** pace.rollPow;
const rollTravel = (u: number, pace: Pacing) => {
  const G = (x: number) => (pace.rollLin * x * x) / 2 + ((1 - pace.rollLin) * x ** (pace.rollPow + 1)) / (pace.rollPow + 1);
  return G(u) / G(1);
};
/** Scene time (0 → 1, rotation at 0.5) at `ms` into the intro. */
const sceneAt = (ms: number, pace?: Pacing, rollPow = ROLL_POW) =>
  ms < T.hold
    ? 0
    : ms < T.roll
      ? (pace ? rollSpeed((ms - T.hold) / (T.roll - T.hold), pace) : ((ms - T.hold) / (T.roll - T.hold)) ** rollPow) * 0.5
      : ms < T.climb
        ? 0.5 + ((ms - T.roll) / (T.climb - T.roll)) * (SCENE_END - 0.5)
        : SCENE_END + (1 - SCENE_END) * ease((ms - T.climb) / (T.dusk - T.climb));


/**
 * The take-off: a one-time autoplay intro, as a fixed overlay above the page (which sits at the
 * top, underneath, its content hidden until the overlay is gone). See the timeline above. Never
 * fades the screen to a colour and never scrolls the page. A deliberate scroll, a navigation key
 * or Skip (the only option on touch screens) jumps to the end of the dusk climb and dollies
 * through in 300 ms. Plays on every load
 * (never with reduced motion); "Replay take-off" plays it again.
 */
export const Takeoff = () => {
  const outsideRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [active, setActive] = useState(false);
  const compactRef = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => {
      setCompact(mq.matches);
      compactRef.current = mq.matches;
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Everything the timeline drives, as motion values.
  const p = useMotionValue(0); // scene time
  const dusk = useMotionValue(0); // the dusk sweeping down the sky, 0 → 1
  const dolly = useMotionValue(0); // the move through the windscreen, 0 → 1
  const rumble = useMotionValue(0); // runway rumble (px), set by the controller
  const lever = useMotionValue(0); // thrust levers, idle → take-off thrust
  // The dusk layer is 3× the screen tall; it starts already part-way in, so the zenith is
  // brownish from the start, and sweeps down until it covers everything.
  // Ends when the flat page colour (the top half of the layer) just reaches the screen's bottom
  // edge, so the last of the glow is still sweeping down the screen during the final rush.
  const duskY = useTransform(dusk, (v) => `${-82 + 65.3 * v}%`);
  const shellScale = useTransform(dolly, (v) => depthScale(v, DEPTH.shell));
  const panelScale = useTransform(dolly, (v) => Math.min(30, depthScale(v, DEPTH.panel)));
  // Fade a layer only as it gets very close (huge, so it never smears): the panel as the camera
  // passes it, the frame over the last stretch. The page-colour outside never fades.
  const panelFade = useTransform(panelScale, [3, 7], [1, 0]);
  // The frame never visibly fades: only once the pane fills the screen (just its faint glass tint is
  // left) does it go.
  const frame = useTransform(shellScale, [HANDOFF_SCALE, HANDOFF_SCALE + 3.5], [1, 0]);
  const clear = useMotionValue(1); // the overlay's opacity during the hand-off (it's page colour by then)
  const cardFade = useTransform(dolly, [0, 0.35], [1, 0]);
  const skipRef = useRef<(method?: SkipMethod) => void>(() => {});

  // ── The controller ───────────────────────────────────────────────────────
  useEffect(() => {
    const html = document.documentElement;
    let raf = 0;
    let start = 0; // real start, for analytics
    let played = 0; // playback clock (ms): real time, but a stalled frame only counts as MAX_FRAME_MS
    let lastFrame = 0;
    let pace: Pacing = PACING.standard; // page load: standard; a replay picks its own
    let lastMs = 0; // master-timeline position of the last frame
    let skipAt = 0;
    let skipFrom = 0; // the camera move's progress when skipped
    let running = false;
    let waiting = false; // overlay up, timeline not started yet (fonts loading)
    let skipQueued = false;
    let skipMethod: SkipMethod = "button";
    let isReplay = false; // for analytics: a Replay take-off, not the page-load intro
    let alive = true;
    let handedAt = 0;
    // The frame has passed the camera; the screen is flat page colour. Show the page content and
    // start its reveal straight away; the overlay (the same colour) clears over HANDOFF_MS.
    const handOff = (now: number) => {
      if (handedAt) return;
      handedAt = now;
      takeoffClimb.set(1);
      html.dataset.takeoff = "out";
      window.dispatchEvent(new CustomEvent("takeoff:done"));
    };
    const finish = (skipped: boolean) => {
      running = false;
      try {
        sessionStorage.setItem(TAKEOFF_SEEN_KEY, "1");
      } catch {
        // Storage blocked: it'll just play again next time.
      }
      delete html.dataset.takeoff;
      setActive(false);
      window.dispatchEvent(new CustomEvent("takeoff:finished"));
      const pacing = pace === PACING.immersive ? "immersive" : "standard";
      setContext({ takeoff_seen: true });
      if (!skipped) {
        const duration_s = Math.round((performance.now() - start) / 100) / 10; // real seconds, not timeline
        track("takeoff_completed", `Watched the ${isReplay ? "replayed " : ""}take-off to the end (${duration_s} s)`, { duration_s, pacing, is_replay: isReplay });
      }
    };
    // Once handed off: clear the overlay, then remove it.
    const clearing = (now: number, skipped: boolean) => {
      const k = clamp01((now - handedAt) / HANDOFF_MS);
      clear.set(1 - k);
      if (k >= 1) {
        finish(skipped);
        return true;
      }
      return false;
    };
    const tick = (now: number) => {
      if (!running) return;
      if (skipAt) {
        const k = clamp01((now - skipAt) / SKIP_DOLLY_MS);
        dolly.set(skipFrom + (1 - skipFrom) * k);
        if (shellScale.get() >= HANDOFF_SCALE || k >= 1) handOff(now);
        if (handedAt && clearing(now, true)) return;
      } else {
        // Dev-only test hook: window.__takeoffAt freezes the timeline at that many ms.
        const frozen = process.env.NODE_ENV !== "production" ? (window as unknown as { __takeoffAt?: number }).__takeoffAt : undefined;
        played += Math.min(Math.max(0, now - lastFrame), MAX_FRAME_MS);
        lastFrame = now;
        const ms = frozen ?? timelineAt(played, pace);
        lastMs = ms;
        // Distance down the runway (set before the scene time, which triggers the redraw).
        const ru = clamp01((ms - T.hold) / (T.roll - T.hold));
        travel.current = { d: pace.rollDist * rollTravel(ru, pace), atRotate: pace.rollDist };
        p.set(sceneAt(ms, pace));
        // Runway rumble, in real time (so a slower pacing doesn't slow the vibration itself):
        // builds with speed through the roll, carries on (fading) while the main wheels are still on
        // the runway during rotation, and is gone at lift-off.
        const roll = clamp01((ms - T.hold) / (T.roll - T.hold));
        const onWheels = 1 - ease((ms - T.roll) / (LIFTOFF_MS - T.roll));
        rumble.set(frozen === undefined && ms < LIFTOFF_MS ? Math.sin(now * pace.shakeFreq) * 1.6 * pace.shake * roll ** pace.shakeCurve * onWheels : 0);
        // THRUST SET: the levers slide forward over 0.5 s (ease-out) and stay there.
        lever.set(1 - (1 - clamp01((ms - 80) / 500)) ** 3);
        takeoffClimb.set(clamp01((ms - T.roll) / (T.dusk - T.roll)));
        // Eases in: the sky holds its amber longer, then the dusk sweeps down fast, crossing the
        // windows during the camera's final rush and clearing just as the pane fills the screen.
        const dx = clamp01((ms - T.duskFrom) / (T.dusk - T.duskFrom));
        dusk.set(dx ** 2.5);
        dolly.set(dollyAt(ms - T.dollyFrom, T.end - T.dollyFrom));
        // Hand off once the pane fills the screen and the dusk is complete (flat page colour).
        if ((shellScale.get() >= HANDOFF_SCALE && dusk.get() >= 0.999) || ms >= T.end) handOff(now);
        if (handedAt && clearing(now, false)) return;
      }
      raf = requestAnimationFrame(tick);
    };
    // Skip: straight to the end of the dusk climb (windows all page colour), then the dolly in
    // 300 ms. Never blocks input.
    const skip = (method: SkipMethod = "button") => {
      skipMethod = method;
      if (waiting) {
        skipQueued = true;
        return;
      }
      if (!running || skipAt) return;
      const now = performance.now();
      if (handedAt || lastMs >= T.dusk) return; // already moving through
      skipAt = now;
      skipFrom = dolly.get();
      const at_s = Math.round((now - start) / 100) / 10;
      const how = { button: "the Skip button", scroll: "a scroll", key: "a key press" }[skipMethod];
      track("takeoff_skipped", `Skipped the ${isReplay ? "replayed " : ""}take-off with ${how} at ${at_s} s`, { at_s, method: skipMethod, pacing: pace === PACING.immersive ? "immersive" : "standard", is_replay: isReplay });
      p.set(1);
      dusk.set(1);
      lever.set(1);
      takeoffClimb.set(1);
      rumble.set(0);
    };
    skipRef.current = skip;
    const play = async () => {
      p.set(0);
      dusk.set(0);
      dolly.set(0);
      lever.set(0);
      clear.set(1);
      handedAt = 0;
      takeoffClimb.set(0);
      skipAt = 0;
      skipQueued = false;
      waiting = true;
      html.dataset.takeoff = "on";
      setActive(true);
      window.dispatchEvent(new CustomEvent("takeoff:start"));
      // Start after first paint, once the fonts are in (capped, so a slow font never stalls it).
      await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1200))]);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      // The first frames of the cockpit are slow (first draw of the SVG, the rest of the page
      // starting up). Hold on the brakes until two frames in a row are smooth (capped), so the
      // roll starts from a standstill instead of jumping ahead.
      await new Promise<void>((resolve) => {
        const until = performance.now() + SETTLE_CAP_MS;
        let prev = performance.now();
        let smooth = 0;
        const check = (t: number) => {
          smooth = t - prev < SMOOTH_FRAME_MS ? smooth + 1 : 0;
          prev = t;
          if (smooth >= 2 || t > until || !alive) resolve();
          else requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      });
      waiting = false;
      if (!alive) return;
      start = performance.now();
      played = 0;
      lastFrame = start;
      window.dispatchEvent(new CustomEvent("takeoff:rolling")); // brakes off: the timeline starts
      running = true;
      if (skipQueued) skip(skipMethod);
      raf = requestAnimationFrame(tick);
    };
    // ── What skips, and what doesn't ──────────────────────────────────────
    // Skips: a deliberate scroll (wheel/trackpad ≥30px accumulated), navigation keys without
    // modifiers, or the Skip button. Doesn't: anything on a touch screen except the Skip button
    // (people tap or swipe by instinct when a page opens, and the button is large on phones), so
    // swipes are held while it plays and the page underneath stays at the top; mouse clicks or
    // movement, modifier keys or shortcuts, focus changes, or anything in the first 300 ms
    // (momentum from the previous page). After a skip, downward scrolling is swallowed until it
    // has paused for 400 ms (capped at 1.2 s after the intro ends), so a hard flick's momentum
    // lands on the Captain's announcement instead of carrying past it.
    const IGNORE_MS = 300;
    const SWALLOW_MS = 400;
    const SWALLOW_CAP_MS = 1200;
    let swallowCap = 0;
    const SKIP_KEYS = new Set([" ", "Enter", "Escape", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"]);
    let wheelSum = 0;
    let wheelAt = 0;
    let skippedByInput = false;
    let swallowUntil = 0;
    const settling = () => performance.now() - start < IGNORE_MS;
    const userSkip = (method: SkipMethod) => {
      if (!running || waiting || settling()) return;
      skippedByInput = true;
      skip(method);
    };
    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      if (skippedByInput && e.deltaY > 0 && (running || (now < swallowUntil && now < swallowCap))) {
        e.preventDefault();
        swallowUntil = now + SWALLOW_MS; // keep swallowing while the momentum continues
        return;
      }
      if (!running) return;
      if (now - wheelAt > 300) wheelSum = 0;
      wheelAt = now;
      wheelSum += Math.abs(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1));
      if (wheelSum > 30) userSkip("scroll");
    };
    // Touch never skips: while the intro plays, swipes are held so the page doesn't scroll
    // underneath it.
    const onTouchMove = (e: TouchEvent) => {
      if (running && e.cancelable) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !SKIP_KEYS.has(e.key)) return;
      if ((e.target as HTMLElement)?.closest?.("a, button, input, textarea, [contenteditable]")) return;
      userSkip("key");
    };
    const onDone = () => {
      if (skippedByInput) {
        swallowUntil = performance.now() + SWALLOW_MS;
        swallowCap = performance.now() + SWALLOW_CAP_MS;
      }
    };
    const onReplay = (e: Event) => {
      if (!running && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const name = (e as CustomEvent<{ pacing?: PacingName }>).detail?.pacing;
        pace = name && name in PACING ? PACING[name] : PACING.immersive;
        skippedByInput = false;
        isReplay = true;
        play();
      }
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("takeoff:replay", onReplay);
    window.addEventListener("takeoff:finished", onDone);
    if (html.dataset.takeoff) play();
    return () => {
      alive = false;
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("takeoff:replay", onReplay);
      window.removeEventListener("takeoff:finished", onDone);
    };
  }, [p, dusk, dolly, clear, shellScale, lever, rumble]);

  // ── Scene state from the scene time ─────────────────────────────────────
  const [s, setS] = useState({ t: 0, d: 0, h: 1, kt: 0, alt: 0, call: CALLOUTS[0][1], thrust: 0, pitch: 0, horizon: 0 });
  const pending = useRef<number | null>(null);
  const frameCount = useRef(0);
  const latest = useRef(0);
  const travel = useRef({ d: 0, atRotate: 130 }); // distance down the runway, set by the controller
  useMotionValueEvent(p, "change", (t) => {
    latest.current = t;
    if (pending.current !== null) return;
    pending.current = requestAnimationFrame(() => {
      pending.current = null;
      // Phones: redraw the SVG scene every other frame (the world motion and shake are motion
      // values and still run every frame); always draw the last frame.
      frameCount.current += 1;
      if (compactRef.current && frameCount.current % 2 && latest.current < 1) return;
      update(latest.current);
    });
  });
  const update = (t: number) => {
    const { d: rolled, atRotate } = travel.current;
    const d = t < 0.5 ? rolled : atRotate + (t - 0.5) * 2 * 190;
    const climb = Math.max(0, (t - LIFTOFF) / (1 - LIFTOFF));
    setS({
      t,
      d,
      h: 1 + climb ** 1.4 * 9,
      kt: Math.round(t < 0.5 ? (t / 0.5) * 150 : 150 + (t - 0.5) * 70),
      alt: Math.round((climb ** 1.4 * 3000) / 10) * 10,
      call: [...CALLOUTS].reverse().find(([at]) => t >= at)?.[1] ?? CALLOUTS[0][1],
      thrust: Math.min(1, t / 0.04),
      pitch: t < 0.5 ? 0 : Math.min(15, ((t - 0.5) / 0.22) * 15),
      horizon: t < 0.5 ? 0 : t < 0.64 ? ((t - 0.5) / 0.14) * 70 : t < SCENE_END ? 70 + ((t - 0.64) / 0.12) * 50 : 120 + ((t - SCENE_END) / (1 - SCENE_END)) * 110,
    });
  };

  // Rotation and climb: the nose comes up and the world drops away, so the terminal and the
  // skyline sink below the sill.
  const worldY = useTransform(p, [0.5, 0.64, SCENE_END, 1], [0, 70, 120, 230]);
  // Scene units → CSS pixels (the SVG is "slice"-scaled), and the camera's aim points.
  const [unit, setUnit] = useState({ k: 1, ox: "50%", oy: "34%", postX: 720, paneX: 900, aimY: 285, w: 1440 });
  useEffect(() => {
    const measure = () => {
      const w = window.innerWidth;
      const hgt = window.innerHeight;
      const k = Math.max(w / VIEW_W, hgt / VIEW_H);
      const toX = (x: number) => w / 2 + (x - VIEW_W / 2) * k;
      setUnit({
        k,
        ox: `${toX(VP)}px`,
        oy: `${hgt / 2 + (HZ - VIEW_H / 2) * k}px`,
        postX: toX(AIM.postX),
        paneX: toX(AIM.paneX),
        aimY: hgt / 2 + (AIM.y - VIEW_H / 2) * k,
        w,
      });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const worldYPx = useTransform(worldY, (v) => v * unit.k);
  // The camera: one moving aim point for every cockpit layer, plus a slight sideways drift of the
  // camera itself, so the centre post slides past rather than growing in the middle.
  const camOrigin = useTransform(dolly, (v) => `${unit.postX + (unit.paneX - unit.postX) * drift(v)}px ${unit.aimY}px`);
  const camX = useTransform(dolly, (v) => -drift(v) * 0.03 * unit.w);
  // As the camera moves and turns, the glare on the glass slides off its angle and is gone well
  // before the pane fills the screen.
  const glare = useTransform(dolly, (v) => 1 - ease(clamp01((drift(v) - 0.2) / 0.5)));
  const pitchRot = useTransform(p, [0.5, 0.66, SCENE_END, 1], [0, -1.2, -0.6, -0.4]);
  const shake = rumble;

  // Mouse parallax: a few pixels between layers, desktop only, while the intro plays.
  useEffect(() => {
    if (!active || compact || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    const tick = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      if (outsideRef.current) outsideRef.current.style.transform = `translate3d(${(-cx * 7).toFixed(2)}px, ${(-cy * 4).toFixed(2)}px, 0)`;
      if (panelRef.current) panelRef.current.style.transform = `translate3d(${(cx * 5).toFixed(2)}px, ${(cy * 4).toFixed(2)}px, 0)`;
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: MouseEvent) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [active, compact]);

  const airborne = s.t > LIFTOFF;
  const climbing = s.t >= 0.66; // POSITIVE RATE
  const fma = climbing ? FMA_CLIMB : FMA_TAKEOFF;
  // Yokes: pulled back at ROTATE, easing to a gentle climb position after POSITIVE RATE.
  const pull = s.t < 0.5 ? 0 : s.t < 0.58 ? ease((s.t - 0.5) / 0.08) : 1 - 0.08 * ease(Math.min(1, (s.t - 0.58) / 0.42));
  const jitter = s.t > 0 && s.t < 0.5 ? Math.sin(s.t * 1300) * 0.8 * (s.t / 0.5) : 0;

  return (
    // Rendered in the page markup, but shown only while html[data-takeoff] is set (CSS), so a
    // first visit gets the cockpit on the very first paint and later visits never see it.
    <div className="takeoff-overlay fixed inset-0 z-[39] select-none">
      <motion.div className="absolute inset-0" style={{ opacity: clear }}>
        {/* The camera moves forward through the captain's window: each layer scales by its depth. */}
        <div className="absolute inset-0 overflow-hidden bg-floor">
          <motion.div className="absolute inset-0" style={{ y: shake }}>
            {/* The world outside, composited on its own layer. */}
            <div ref={outsideRef} className="absolute inset-0 md:inset-[-12px] md:will-change-transform">
              <motion.div className="absolute inset-0 will-change-transform" style={{ y: worldYPx, rotate: pitchRot, transformOrigin: `${unit.ox} ${unit.oy}` }}>
                <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full overflow-visible" role="img" aria-label="View from an airliner flight deck during take-off">
                  <OutsideDefs />
                  <Backdrop />
                  <Surroundings d={s.d} h={s.h} lite={compact} />
                  <Ground d={s.d} h={s.h} lite={compact} />
                </svg>
              </motion.div>
              {/* The dusk, sweeping down from the zenith; it ends as flat page colour over every window. */}
              <motion.div aria-hidden="true" className="dusk-sweep absolute inset-x-0 top-0 h-[300%] will-change-transform" style={{ y: duskY }} />
            </div>
            {/* The cockpit: fully lit throughout. */}
            <motion.div className="absolute inset-0 will-change-transform" style={{ scale: shellScale, opacity: frame, transformOrigin: camOrigin, x: camX }}>
              <Layer>
                <Shell compact={compact} glare={glare} fma={fma} call={s.call} kt={s.kt} alt={s.alt} horizon={s.horizon} climb={Math.min(1, Math.max(0, (s.t - LIFTOFF) / 0.1)) * 8} />
              </Layer>
            </motion.div>
            <motion.div className="absolute inset-0 will-change-transform" style={{ scale: panelScale, opacity: panelFade, transformOrigin: camOrigin, x: camX }}>
              <Layer ref={panelRef}>
                <Panel ias={s.kt} alt={s.alt} pitch={s.pitch} n1={22 + s.thrust * 72} egt={420 + s.thrust * 360} ff={600 + s.thrust * 2240} thrust={s.thrust} airborne={airborne} fma={fma} pull={pull} jitter={jitter} detail={!compact} lever={lever} />
              </Layer>
            </motion.div>
          </motion.div>
        </div>

        {/* Name card and actions: pinned at a fixed safe inset, outside the moving layers. */}
        <motion.div
          className="absolute top-0 z-10 flex items-start justify-between gap-3 pt-4 [--inset:1rem] md:pt-6 md:[--inset:1.5rem]"
          style={{ left: "max(var(--inset), env(safe-area-inset-left))", right: "max(var(--inset), env(safe-area-inset-right))", opacity: cardFade }}
        >
          <div className="sign-housing inline-flex">
            <div className="lightbox rounded-[3px] px-4 py-2.5 font-sign text-[#1a1206]">
              <p className="text-lg font-extrabold leading-tight md:text-2xl">Vivek Jude Manoj</p>
              <p className="text-xs font-semibold text-[#2a1d0a] md:text-sm">Software Engineer · Backend &amp; Cloud Infra</p>
            </div>
          </div>
          {/* Résumé is the primary action (filled gold); Skip is secondary (gold outline). */}
          <div className="flex shrink-0 items-start gap-2 pb-1 md:gap-2.5">
            <a href={resumePath} target="_blank" rel="noopener noreferrer" className="btn-gold whitespace-nowrap rounded-[4px] px-3 py-1.5 font-mono text-[11px] font-bold md:px-4 md:py-2 md:text-[14px]" data-ph-capture-attribute-name="Résumé (take-off)">
              Résumé ↗
            </a>
            <button
              type="button"
              onClick={() => skipRef.current("button")}
              data-ph-capture-attribute-name="Skip take-off"
              className="device inline-flex h-[31px] items-center whitespace-nowrap rounded-[4px] border-2 border-sign bg-black/60 px-3 font-mono text-[11px] font-semibold text-[rgb(var(--sign))] shadow-[0_4px_12px_-6px_rgba(0,0,0,0.8)] transition-colors hover:bg-sign hover:text-[#1a1206] focus-visible:bg-sign focus-visible:text-[#1a1206] focus-visible:outline-none md:h-[39px] md:px-4 md:text-[14px]"
            >
              Skip →
            </button>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};
