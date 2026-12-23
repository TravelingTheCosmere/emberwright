/**
 * Original, MIT-licensed geometric SVG icon library and elemental color palette
 * for Emberwright. Zero third-party or proprietary game assets.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

export const RUNE_THEMES = {
  control:      { accent: "#a48be0", soft: "rgba(164, 139, 224, 0.14)", glow: "rgba(164, 139, 224, 0.24)" },
  death:        { accent: "#95ab82", soft: "rgba(149, 171, 130, 0.14)", glow: "rgba(149, 171, 130, 0.24)" },
  earth:        { accent: "#c29b59", soft: "rgba(194, 155, 89, 0.14)",  glow: "rgba(194, 155, 89, 0.24)" },
  flame:        { accent: "#e47a3c", soft: "rgba(228, 122, 60, 0.15)",  glow: "rgba(228, 122, 60, 0.28)" },
  frost:        { accent: "#74bce0", soft: "rgba(116, 188, 224, 0.14)", glow: "rgba(116, 188, 224, 0.24)" },
  illumination: { accent: "#ecc86a", soft: "rgba(236, 200, 106, 0.15)", glow: "rgba(236, 200, 106, 0.26)" },
  illusion:     { accent: "#cb8ac2", soft: "rgba(203, 138, 194, 0.14)", glow: "rgba(203, 138, 194, 0.24)" },
  kinesis:      { accent: "#cf9e72", soft: "rgba(207, 158, 114, 0.14)", glow: "rgba(207, 158, 114, 0.24)" },
  life:         { accent: "#6ec485", soft: "rgba(110, 196, 133, 0.15)", glow: "rgba(110, 196, 133, 0.26)" },
  oblivion:     { accent: "#8c82b8", soft: "rgba(140, 130, 184, 0.15)", glow: "rgba(140, 130, 184, 0.25)" },
  soul:         { accent: "#6bccc0", soft: "rgba(107, 204, 192, 0.15)", glow: "rgba(107, 204, 192, 0.26)" },
  storm:        { accent: "#80aef0", soft: "rgba(128, 174, 240, 0.15)", glow: "rgba(128, 174, 240, 0.26)" }
};

export const DEFAULT_RUNE_THEME = {
  accent: "#d68445",
  soft: "rgba(214, 132, 69, 0.13)",
  glow: "rgba(214, 132, 69, 0.22)"
};

export function runeTheme(id) {
  return RUNE_THEMES[String(id || "").toLowerCase()] ?? DEFAULT_RUNE_THEME;
}

// Each icon is a list of SVG primitive descriptors: [tag, attrs]
// Rendered on a 24x24 viewBox with a consistent 1.5px stroke (set in CSS) and round caps/joins.

export const RUNE_ICONS = {
  control: [
    ["path", { d: "M4 17l2.5-9 5.5 4 5.5-4L20 17z" }],
    ["circle", { cx: "12", cy: "6", r: "1.5" }],
    ["path", { d: "M6 20h12" }]
  ],
  death: [
    ["path", { d: "M7 4h10M7 20h10" }],
    ["path", { d: "M8 4v3.5c0 2 4 3.5 4 4.5s-4 2.5-4 4.5V20" }],
    ["path", { d: "M16 4v3.5c0 2-4 3.5-4 4.5s4 2.5 4 4.5V20" }],
    ["path", { d: "M10.5 17.5h3" }]
  ],
  earth: [
    ["polygon", { points: "12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" }],
    ["path", { d: "M12 3v9m0 0l8-4.5M12 12L4 7.5" }],
    ["path", { d: "M12 12v9" }]
  ],
  flame: [
    ["path", { d: "M12 2.5c2.2 3.2 6.5 6.3 6.5 11.2a6.5 6.5 0 1 1-13 0c0-2.6 1.4-5.1 3-6.8.2 1.8 1.2 2.8 2.2 3.1-.4-2.8.4-5.5 1.3-7.5z" }],
    ["path", { d: "M12 19a2.8 2.8 0 0 0 2.5-2.8c0-1.6-1.4-2.8-2.5-4-1.1 1.2-2.5 2.4-2.5 4A2.8 2.8 0 0 0 12 19z" }]
  ],
  frost: [
    ["path", { d: "M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" }],
    ["path", { d: "M9.5 5.5L12 8l2.5-2.5M9.5 18.5L12 16l2.5 2.5" }],
    ["path", { d: "M5.5 10.5L8.5 10l-.5-3M18.5 13.5L15.5 14l.5 3" }],
    ["circle", { cx: "12", cy: "12", r: "2" }]
  ],
  illumination: [
    ["circle", { cx: "12", cy: "12", r: "4" }],
    ["path", { d: "M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" }],
    ["path", { d: "M5.3 5.3l2.2 2.2M16.5 16.5l2.2 2.2M18.7 5.3l-2.2 2.2M7.5 16.5l-2.2 2.2" }]
  ],
  illusion: [
    ["path", { d: "M2.5 12s3.8-6 9.5-6 9.5 6 9.5 6-3.8 6-9.5 6-9.5-6-9.5-6z" }],
    ["circle", { cx: "12", cy: "12", r: "2.8" }],
    ["path", { d: "M12 6v2M12 16v2" }]
  ],
  kinesis: [
    ["circle", { cx: "12", cy: "12", r: "3" }],
    ["path", { d: "M12 3a9 9 0 0 1 9 9" }],
    ["path", { d: "M21 12a9 9 0 0 1-9 9" }],
    ["path", { d: "M12 21a9 9 0 0 1-9-9" }],
    ["path", { d: "M8 5.5L12 3l-1.2 4.2M16 18.5L12 21l1.2-4.2" }]
  ],
  life: [
    ["path", { d: "M12 20V11" }],
    ["path", { d: "M12 13c0-5 4-8.5 8-9-0.5 4.5-3.5 9-8 9z" }],
    ["path", { d: "M12 15c0-4-3.2-6.8-6.5-7.5.4 3.8 2.8 7.5 6.5 7.5z" }],
    ["path", { d: "M9 20h6" }]
  ],
  oblivion: [
    ["circle", { cx: "12", cy: "12", r: "7.5" }],
    ["path", { d: "M15.5 5.4A6.5 6.5 0 0 0 8.5 18.6" }],
    ["circle", { cx: "12", cy: "12", r: "2.5" }]
  ],
  soul: [
    ["path", { d: "M12 3.5L17.5 9.5 12 20.5 6.5 9.5z" }],
    ["path", { d: "M12 8.5c1.6 1.6 1.6 3.8 0 5.4-1.6-1.6-1.6-3.8 0-5.4z" }],
    ["path", { d: "M6.5 9.5h11" }]
  ],
  storm: [
    ["path", { d: "M13.5 2.5L5.5 13h6l-1.5 8.5L18.5 11h-6z" }]
  ]
};

export const GESTURE_ICONS = {
  arrow: [
    ["path", { d: "M4 20L19 5" }],
    ["path", { d: "M12 5h7v7" }],
    ["path", { d: "M4 15v5h5" }]
  ],
  aspect: [
    ["polygon", { points: "12,3 19,12 12,21 5,12" }],
    ["circle", { cx: "12", cy: "12", r: "2.5" }]
  ],
  aura: [
    ["circle", { cx: "12", cy: "12", r: "3" }],
    ["circle", { cx: "12", cy: "12", r: "6.5", "stroke-dasharray": "3 2.5" }],
    ["circle", { cx: "12", cy: "12", r: "9.5" }]
  ],
  blast: [
    ["path", { d: "M12 2.5l2 5.5 5.5-2-2 5.5 4 2.5-4 2.5 2 5.5-5.5-2-2 5.5-2-5.5-5.5 2 2-5.5-4-2.5 4-2.5-2-5.5 5.5 2z" }]
  ],
  cone: [
    ["path", { d: "M4 19L10.5 5M4 19L19 13.5" }],
    ["path", { d: "M10.5 5A13 13 0 0 1 19 13.5" }],
    ["path", { d: "M8.2 10.5a7.5 7.5 0 0 1 5.3 5.3" }]
  ],
  conjure: [
    ["ellipse", { cx: "12", cy: "17.5", rx: "7.5", ry: "3" }],
    ["path", { d: "M12 3.5l1.6 3.9 3.9 1.6-3.9 1.6L12 14.5l-1.6-3.9L6.5 9l3.9-1.6z" }]
  ],
  create: [
    ["polygon", { points: "12,3 20,7.5 12,12 4,7.5" }],
    ["path", { d: "M4 7.5v9L12 21l8-4.5v-9" }],
    ["path", { d: "M12 12v9" }]
  ],
  fan: [
    ["path", { d: "M12 19L4.5 8.5A12 12 0 0 1 19.5 8.5z" }],
    ["path", { d: "M12 19V5.5M12 19L7.8 6.8M12 19l4.2-12.2" }]
  ],
  influence: [
    ["path", { d: "M4 12a8 8 0 0 1 14-5.2" }],
    ["path", { d: "M20 12a8 8 0 0 1-14 5.2" }],
    ["circle", { cx: "12", cy: "12", r: "2.5" }]
  ],
  pulse: [
    ["circle", { cx: "12", cy: "12", r: "2.2" }],
    ["path", { d: "M7.5 7.5a6.4 6.4 0 0 1 9 0M16.5 16.5a6.4 6.4 0 0 1-9 0" }],
    ["path", { d: "M4.5 12a7.5 7.5 0 0 1 1.5-4.5M19.5 12a7.5 7.5 0 0 1-1.5 4.5" }]
  ],
  ray: [
    ["path", { d: "M3 20L18 5" }],
    ["path", { d: "M14 4h6v6" }],
    ["path", { d: "M8 20L20 8M4 16L16 4" }]
  ],
  sense: [
    ["path", { d: "M3 12s3.5-5.5 9-5.5S21 12 21 12s-3.5 5.5-9 5.5S3 12 3 12z" }],
    ["circle", { cx: "12", cy: "12", r: "2.5" }],
    ["path", { d: "M12 2.5v2M12 19.5v2" }]
  ],
  step: [
    ["path", { d: "M4 16c3-6 7-8 14-8" }],
    ["path", { d: "M14 4l4 4-4 4" }],
    ["path", { d: "M5 20h6" }]
  ],
  strike: [
    ["path", { d: "M19 4L6 17" }],
    ["path", { d: "M14.5 4H19v4.5" }],
    ["path", { d: "M4 14.5l5.5 5.5M3.5 20.5L6 18" }]
  ],
  surge: [
    ["path", { d: "M3 16c2.5-5 5-7 7.5-7 2 0 3 1.5 3 3s-1 2.5-2.5 2.5" }],
    ["path", { d: "M11 19c3-5.5 6-8.5 10-8.5" }],
    ["path", { d: "M3 20h18" }]
  ],
  touch: [
    ["path", { d: "M12 12V5.5a1.5 1.5 0 0 1 3 0V11" }],
    ["path", { d: "M9 11V7a1.5 1.5 0 0 1 3 0" }],
    ["path", { d: "M15 9.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a5.5 5.5 0 0 1-5-3.2L4.5 13a1.5 1.5 0 0 1 2.6-1.4L9 14" }]
  ],
  ward: [
    ["path", { d: "M12 3l7.5 3v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6z" }],
    ["path", { d: "M12 7v10M8.5 11h7" }]
  ]
};

export const INFLECTION_ICONS = {
  "": [
    ["circle", { cx: "12", cy: "12", r: "7", "stroke-dasharray": "3 3" }],
    ["path", { d: "M9 12h6" }]
  ],
  compose: [
    ["circle", { cx: "9.5", cy: "12", r: "5" }],
    ["circle", { cx: "14.5", cy: "12", r: "5" }]
  ],
  determine: [
    ["circle", { cx: "12", cy: "12", r: "7.5" }],
    ["polygon", { points: "12,6.5 14,12 12,17.5 10,12" }]
  ],
  eluding: [
    ["path", { d: "M5 17c2-7 6-10 14-10" }],
    ["path", { d: "M15 4l4 3-3.5 3.5" }],
    ["circle", { cx: "6", cy: "17", r: "2" }]
  ],
  extend: [
    ["path", { d: "M4 12h16" }],
    ["path", { d: "M16 8l4 4-4 4M4 8v8" }]
  ],
  negate: [
    ["circle", { cx: "12", cy: "12", r: "8" }],
    ["path", { d: "M6.5 6.5l11 11" }]
  ],
  pull: [
    ["path", { d: "M20 12H7" }],
    ["path", { d: "M11 8l-4 4 4 4M4 7v10" }]
  ],
  push: [
    ["path", { d: "M4 12h13" }],
    ["path", { d: "M13 8l4 4-4 4M20 7v10" }]
  ],
  quicken: [
    ["path", { d: "M6 6l6 6-6 6" }],
    ["path", { d: "M13 6l6 6-6 6" }]
  ],
  reach: [
    ["path", { d: "M4 12h16" }],
    ["path", { d: "M8 8l-4 4 4 4M16 8l4 4-4 4" }]
  ],
  react: [
    ["path", { d: "M18 7a7.5 7.5 0 1 0 1.5 7" }],
    ["path", { d: "M18 3v4h-4" }]
  ],
  reshape: [
    ["rect", { x: "4", y: "4", width: "7", height: "7", rx: "1" }],
    ["polygon", { points: "16.5,12 21,20 12,20" }],
    ["path", { d: "M14 5.5h4.5V10" }]
  ],
  emberGlyphspeak: [
    ["path", { d: "M6 4h12v16H6z" }],
    ["path", { d: "M12 7v10M9 10l3-3 3 3M9 14h6" }]
  ],
  emberDrakonfire: [
    ["path", { d: "M12 3l3 4 4-2-1.5 5c1 2.2 0 5.5-2.5 7.5L12 21l-3-3.5C6.5 15.5 5.5 12.2 6.5 10L5 5l4 2z" }],
    ["path", { d: "M12 11v5" }]
  ],
  emberAbyss: [
    ["circle", { cx: "12", cy: "12", r: "8" }],
    ["path", { d: "M12 6a6 6 0 0 1 4 10.5M12 18a6 6 0 0 1-4-10.5" }],
    ["circle", { cx: "12", cy: "12", r: "2" }]
  ],
  emberSignara: [
    ["polygon", { points: "12,3 14.5,9.5 21,12 14.5,14.5 12,21 9.5,14.5 3,12 9.5,9.5" }]
  ],
  emberAura: [
    ["circle", { cx: "12", cy: "12", r: "4" }],
    ["circle", { cx: "12", cy: "12", r: "8.5", "stroke-dasharray": "4 3" }]
  ],
  emberAkon: [
    ["polygon", { points: "12,3 20,18 4,18" }],
    ["circle", { cx: "12", cy: "13", r: "2" }]
  ],
  emberLuxarum: [
    ["circle", { cx: "12", cy: "12", r: "3.5" }],
    ["path", { d: "M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.5 5.5l2.8 2.8M15.7 15.7l2.8 2.8M18.5 5.5l-2.8 2.8M8.3 15.7l-2.8 2.8" }]
  ],
  emberCora: [
    ["path", { d: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" }]
  ],
  emberPrimordis: [
    ["circle", { cx: "12", cy: "12", r: "8" }],
    ["path", { d: "M12 4v16M4 12h16" }]
  ],
  emberRagen: [
    ["path", { d: "M12 3v18M6 8l6-5 6 5M7 16l5 5 5-5" }]
  ],
  emberHeart: [
    ["path", { d: "M12 19.5s-6.5-4.3-6.5-9.5a3.8 3.8 0 0 1 6.5-2.5A3.8 3.8 0 0 1 18.5 10c0 5.2-6.5 9.5-6.5 9.5z" }],
    ["circle", { cx: "12", cy: "11", r: "1.5" }]
  ],
  emberMayis: [
    ["path", { d: "M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z" }]
  ],
  emberOrbis: [
    ["circle", { cx: "12", cy: "12", r: "8" }],
    ["ellipse", { cx: "12", cy: "12", rx: "3.5", ry: "8" }],
    ["path", { d: "M4.5 12h15" }]
  ]
};

export const UI_ICONS = {
  brand: [
    ["polygon", { points: "12,2 21,7 21,17 12,22 3,17 3,7" }],
    ["path", { d: "M12 6c1.6 2.1 4.2 4.1 4.2 7.2a4.2 4.2 0 1 1-8.4 0c0-1.6.9-3.2 2-4.4.1 1.2.8 1.9 1.4 2.1-.3-1.8.2-3.5.8-4.9z" }],
    ["path", { d: "M12 17.5V19.5M7.5 18.5h9" }]
  ],
  action: [
    ["polygon", { points: "12,3 20,12 12,21 4,12" }],
    ["polygon", { points: "12,8 15.5,12 12,16 8.5,12" }]
  ],
  focus: [
    ["polygon", { points: "12,2.5 18.5,9.5 12,21.5 5.5,9.5" }],
    ["path", { d: "M5.5 9.5h13M12 2.5v19" }]
  ],
  heroism: [
    ["polygon", { points: "12,2.5 14.4,8.6 21,9.2 16,13.5 17.5,20 12,16.5 6.5,20 8,13.5 3,9.2 9.6,8.6" }]
  ],
  range: [
    ["circle", { cx: "12", cy: "12", r: "7.5" }],
    ["circle", { cx: "12", cy: "12", r: "2" }],
    ["path", { d: "M12 2v3M12 19v3M2 12h3M19 12h3" }]
  ],
  damage: [
    ["path", { d: "M18.5 3.5L6.5 15.5M14 3.5h4.5V8" }],
    ["path", { d: "M5 13l6 6M3.5 20.5L7 17" }]
  ],
  healing: [
    ["path", { d: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" }],
    ["path", { d: "M12 8.5v5M9.5 11h5" }]
  ],
  rallying: [
    ["path", { d: "M6 3v18" }],
    ["path", { d: "M6 4h11l-2.5 4L17 12H6" }]
  ],
  dc: [
    ["path", { d: "M12 3l7 3v5.5c0 4.5-3 7.7-7 9.5-4-1.8-7-5-7-9.5V6z" }]
  ],
  caster: [
    ["path", { d: "M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16H7a2.5 2.5 0 0 0-2.5 2.5z" }],
    ["path", { d: "M4.5 19.5A2.5 2.5 0 0 1 7 17h12.5" }],
    ["path", { d: "M12 7l1.2 2.8L16 11l-2.8 1.2L12 15l-1.2-2.8L8 11l2.8-1.2z" }]
  ],
  rune: [
    ["polygon", { points: "12,3 19,12 12,21 5,12" }],
    ["path", { d: "M12 7v10" }]
  ],
  gesture: [
    ["path", { d: "M5 19L18 6" }],
    ["path", { d: "M11 6h7v7" }]
  ],
  inflection: [
    ["polygon", { points: "12,3 14.5,9.5 21,12 14.5,14.5 12,21 9.5,14.5 3,12 9.5,9.5" }]
  ],
  rename: [
    ["path", { d: "M16.5 4.5l3 3L8 19H5v-3z" }],
    ["path", { d: "M14 7l3 3" }]
  ],
  delete: [
    ["path", { d: "M5 7h14M9 7V5h6v2" }],
    ["path", { d: "M7 7l1 12h8l1-12" }],
    ["path", { d: "M10 11v5M14 11v5" }]
  ],
  save: [
    ["path", { d: "M6 3h12v18l-6-4-6 4z" }],
    ["path", { d: "M12 7v5M9.5 9.5h5" }]
  ],
  export: [
    ["path", { d: "M12 4v12M7 11l5 5 5-5M4 20h16" }]
  ],
  upload: [
    ["path", { d: "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" }]
  ],
  sparkle: [
    ["path", { d: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" }],
    ["path", { d: "M18.5 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" }]
  ],
  compare: [
    ["rect", { x: "3.5", y: "4.5", width: "7", height: "15", rx: "1.5" }],
    ["rect", { x: "13.5", y: "4.5", width: "7", height: "15", rx: "1.5" }]
  ]
};

export function iconShapes(kind, id) {
  const key = String(id ?? "");
  if (kind === "rune") return RUNE_ICONS[key] ?? UI_ICONS.rune;
  if (kind === "gesture") return GESTURE_ICONS[key] ?? UI_ICONS.gesture;
  if (kind === "inflection") return INFLECTION_ICONS[key] ?? UI_ICONS.inflection;
  return UI_ICONS[key] ?? UI_ICONS.sparkle;
}

/**
 * Create an SVG DOM node for an icon. Uses createElementNS in real browsers
 * and falls back cleanly to createElement in lightweight test DOMs.
 */
export function createIconElement(doc, kind, id, { className = "ew-icon", size = 18 } = {}) {
  const make = (tag) => (typeof doc.createElementNS === "function"
    ? doc.createElementNS(SVG_NS, tag)
    : doc.createElement(tag));
  const svg = make("svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const [tag, attrs] of iconShapes(kind, id)) {
    const node = make(tag);
    for (const [attr, value] of Object.entries(attrs)) {
      node.setAttribute(attr, String(value));
    }
    svg.append(node);
  }
  return svg;
}

function escapeAttr(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

/**
 * Render an inline SVG string for Handlebars templates (e.g. Foundry Spellbook).
 */
export function iconSvgMarkup(kind, id, { className = "ew-icon", size = 18 } = {}) {
  const shapes = iconShapes(kind, id)
    .map(([tag, attrs]) => {
      const pairs = Object.entries(attrs).map(([k, v]) => `${k}="${escapeAttr(v)}"`).join(" ");
      return `<${tag} ${pairs}/>`;
    })
    .join("");
  return `<svg class="${escapeAttr(className)}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${shapes}</svg>`;
}
