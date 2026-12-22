import React, { useState, useEffect, useRef, useMemo, useCallback, forwardRef, useImperativeHandle } from 'https://esm.sh/react@18.3.1';
import Konva from 'https://esm.sh/konva@9.3.14';
import { createRoot } from 'https://esm.sh/react-dom@18.3.1/client?deps=react@18.3.1';
import { Stage, Layer, Rect, Text, Transformer, Group, Shape, Ellipse, Circle, Line, Image as KonvaImage } from 'https://esm.sh/react-konva@18.2.10?deps=react@18.3.1,react-dom@18.3.1,konva@9.3.14';
const IMGLY_URL = 'https://esm.sh/@imgly/background-removal@1.5.5';
const IMGLY_FALLBACK = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm';
const COVER_W = 1e3;
const COVER_H = 1500;
const EXPORT_PIXEL_RATIO = 2;
const OVERLAY_SCALE = 1.5;
const PALETTES = [
  { id: "ink-night", name: "\u0644\u064A\u0644 \u0627\u0644\u062D\u0628\u0631", type: "radial", colors: ["#0b0d12", "#1c2230", "#030407"] },
  { id: "volcanic-ash", name: "\u0631\u0645\u0627\u062F \u0628\u0631\u0643\u0627\u0646\u064A", type: "linear", colors: ["#1a1716", "#332c28", "#0a0908"] },
  { id: "desert-dusk", name: "\u063A\u0631\u0648\u0628 \u0627\u0644\u0635\u062D\u0631\u0627\u0621", type: "linear", colors: ["#2a1a10", "#7a4220", "#0f0805"] },
  { id: "burnt-clay", name: "\u0637\u064A\u0646 \u0645\u062D\u0631\u0648\u0642", type: "radial", colors: ["#3a1d14", "#6a3220", "#120604"] },
  { id: "coffee", name: "\u0628\u064F\u0646\u0651 \u0627\u0644\u0642\u0647\u0648\u0629", type: "linear", colors: ["#24170f", "#45301f", "#0c0704"] },
  { id: "military-olive", name: "\u0632\u064A\u062A\u0648\u0646\u064A \u0639\u0633\u0643\u0631\u064A", type: "linear", colors: ["#1b1f14", "#363d27", "#090b06"] },
  { id: "moss", name: "\u0623\u062E\u0636\u0631 \u0627\u0644\u0637\u062D\u0644\u0628", type: "radial", colors: ["#10201a", "#244536", "#040a07"] },
  { id: "old-copper", name: "\u0646\u062D\u0627\u0633 \u0642\u062F\u064A\u0645", type: "linear", colors: ["#2b1c12", "#86522a", "#100a05"] },
  { id: "amber", name: "\u0643\u0647\u0631\u0645\u0627\u0646\u064A", type: "radial", colors: ["#2d1b05", "#956214", "#0f0802"] },
  { id: "burgundy", name: "\u0639\u0646\u0651\u0627\u0628\u064A \u062F\u0627\u0643\u0646", type: "linear", colors: ["#2a0c10", "#651a24", "#0e0305"] },
  { id: "night-violet", name: "\u0628\u0646\u0641\u0633\u062C\u064A \u0627\u0644\u0644\u064A\u0644", type: "radial", colors: ["#17111f", "#33244a", "#07050b"] },
  { id: "steel-blue", name: "\u0623\u0632\u0631\u0642 \u0641\u0648\u0644\u0627\u0630\u064A", type: "linear", colors: ["#0e1620", "#263c52", "#04070b"] },
  { id: "charcoal-gold", name: "\u0641\u062D\u0645 \u0648\u0630\u0647\u0628", type: "radial", colors: ["#0d0c0a", "#3a3120", "#000000"] },
  { id: "sand-fog", name: "\u0636\u0628\u0627\u0628 \u0631\u0645\u0644\u064A", type: "linear", colors: ["#3b342a", "#74695a", "#17140f"] },
  { id: "rust", name: "\u0635\u062F\u0623", type: "radial", colors: ["#2e140a", "#843a16", "#0f0603"] },
  { id: "slate", name: "\u062D\u062C\u0631 \u0627\u0644\u0625\u0631\u062F\u0648\u0627\u0632", type: "linear", colors: ["#1c1f22", "#40464c", "#0a0b0c"] },
  { id: "night-dunes", name: "\u0643\u062B\u0628\u0627\u0646 \u0627\u0644\u0644\u064A\u0644", type: "radial", colors: ["#1e1812", "#4f3e2b", "#080604"] },
  // ── أنماط إضافية: spot = بقعة ضوء من الأعلى، horizon = أفق، corner = ضوء من الزاوية ──
  { id: "royal-navy", name: "\u0643\u062D\u0644\u064A \u0645\u0644\u0643\u064A", type: "spot", colors: ["#0a1a33", "#2c5a9e", "#030812"] },
  { id: "emerald-night", name: "\u0632\u0645\u0631\u0651\u062F \u0627\u0644\u0644\u064A\u0644", type: "spot", colors: ["#06261c", "#1f7a5a", "#020d09"] },
  { id: "ruby", name: "\u064A\u0627\u0642\u0648\u062A\u064A", type: "spot", colors: ["#3a0612", "#a3182f", "#12020a"] },
  { id: "sapphire", name: "\u064A\u0627\u0642\u0648\u062A \u0623\u0632\u0631\u0642", type: "radial", colors: ["#0b1c4a", "#2e5bd6", "#040a1c"] },
  { id: "teal-depth", name: "\u0641\u064A\u0631\u0648\u0632\u064A \u0639\u0645\u064A\u0642", type: "radial", colors: ["#06303a", "#1b8a9c", "#021216"] },
  { id: "plum", name: "\u0628\u0631\u0642\u0648\u0642\u064A", type: "linear", colors: ["#2a0f2e", "#6b2a6e", "#0f0412"] },
  { id: "mocha", name: "\u0645\u0648\u0643\u0627", type: "spot", colors: ["#2b1b14", "#7a5440", "#0f0905"] },
  { id: "gunmetal", name: "\u0631\u0635\u0627\u0635\u064A \u0645\u0639\u062F\u0646\u064A", type: "corner", colors: ["#1a1d21", "#5b636c", "#08090a"] },
  { id: "bronze-light", name: "\u0636\u0648\u0621 \u0628\u0631\u0648\u0646\u0632\u064A", type: "corner", colors: ["#2a1a0e", "#b07a3a", "#0c0703"] },
  { id: "crimson-dusk", name: "\u063A\u0633\u0642 \u0642\u0631\u0645\u0632\u064A", type: "horizon", colors: ["#1a0612", "#c0392b", "#3a0d10"] },
  { id: "desert-gold", name: "\u0630\u0647\u0628 \u0627\u0644\u0635\u062D\u0631\u0627\u0621", type: "horizon", colors: ["#2a1608", "#e0a040", "#5a3412"] },
  { id: "arctic", name: "\u0642\u0637\u0628\u064A", type: "horizon", colors: ["#0c1a2a", "#8fb8d8", "#1d3348"] },
  { id: "forest-dawn", name: "\u0641\u062C\u0631 \u0627\u0644\u063A\u0627\u0628\u0629", type: "horizon", colors: ["#0d1f14", "#7aa35a", "#16301e"] },
  { id: "ink-blue", name: "\u062D\u0628\u0631 \u0623\u0632\u0631\u0642", type: "linear", colors: ["#0a1530", "#203f7a", "#040915"] },
  { id: "olive-gold", name: "\u0632\u064A\u062A\u0648\u0646 \u0648\u0630\u0647\u0628", type: "corner", colors: ["#1f2210", "#9a8a3a", "#0a0b05"] },
  { id: "smoke-gray", name: "\u0631\u0645\u0627\u062F\u064A \u062F\u062E\u0627\u0646\u064A", type: "spot", colors: ["#1e1e20", "#6a6a70", "#0a0a0b"] },
  { id: "sunset-pink", name: "\u063A\u0631\u0648\u0628 \u0648\u0631\u062F\u064A", type: "horizon", colors: ["#24102e", "#e46a8a", "#3a1630"] },
  { id: "midnight-teal", name: "\u0645\u0646\u062A\u0635\u0641 \u0627\u0644\u0644\u064A\u0644", type: "corner", colors: ["#071a1f", "#2a7c86", "#020a0c"] },
  { id: "ivory", name: "\u0639\u0627\u062C\u064A \u0641\u0627\u062A\u062D", type: "radial", colors: ["#e9e2d4", "#fbf8f1", "#cfc4b0"] },
  { id: "sand-light", name: "\u0631\u0645\u0644\u064A \u0641\u0627\u062A\u062D", type: "linear", colors: ["#d9c7a5", "#efe3c8", "#b8a07a"] },
  { id: "sky-light", name: "\u0633\u0645\u0627\u0621 \u0635\u0627\u0641\u064A\u0629", type: "horizon", colors: ["#2f6fb5", "#cfe6f7", "#7fb2dc"] },
  { id: "mint-light", name: "\u0646\u0639\u0646\u0627\u0639\u064A", type: "radial", colors: ["#bfe3d0", "#eefaf3", "#8cc7aa"] },
  { id: "peach", name: "\u062E\u0648\u062E\u064A", type: "linear", colors: ["#f2b08c", "#ffe0cc", "#e08060"] },
  // ── الإصدار 2.6 ──
  { id: "royal-purple", name: "\u0623\u0631\u062C\u0648\u0627\u0646\u064A \u0645\u0644\u0643\u064A", type: "radial", colors: ["#1e0b33", "#5a2a8a", "#09030f"] },
  { id: "wine", name: "\u0646\u0628\u064A\u0630\u064A", type: "spot", colors: ["#2a0710", "#8a1a35", "#0c0205"] },
  { id: "deep-sea", name: "\u0623\u0639\u0645\u0627\u0642 \u0627\u0644\u0628\u062D\u0631", type: "horizon", colors: ["#03141f", "#1f7a8c", "#010a10"] },
  { id: "copper", name: "\u0646\u062D\u0627\u0633\u064A", type: "corner", colors: ["#2a140a", "#b86a3a", "#0e0603"] },
  { id: "jade", name: "\u064A\u0634\u0645", type: "radial", colors: ["#06241c", "#2f9a78", "#020d09"] },
  { id: "steel-mist", name: "\u0641\u0648\u0644\u0627\u0630\u064A", type: "linear", colors: ["#141c26", "#5a7088", "#070a0e"] },
  { id: "amber-night", name: "\u0643\u0647\u0631\u0645\u0627\u0646\u064A", type: "spot", colors: ["#1f1205", "#c8862a", "#0a0602"] },
  { id: "crimson-gold", name: "\u0642\u0631\u0645\u0632\u064A \u0648\u0630\u0647\u0628\u064A", type: "corner", colors: ["#3a0610", "#d9a048", "#120205"] },
  { id: "twilight", name: "\u0634\u0641\u0642 \u0628\u0646\u0641\u0633\u062C\u064A", type: "horizon", colors: ["#120d2e", "#c76aa0", "#2a1640"] },
  { id: "cosmic", name: "\u0643\u0648\u0646\u064A", type: "radial", colors: ["#0a0620", "#3a2a9a", "#02010a"] },
  { id: "terracotta", name: "\u062A\u064A\u0631\u0627\u0643\u0648\u062A\u0627", type: "linear", colors: ["#4a1e12", "#c0623a", "#1e0a05"] },
  { id: "pine", name: "\u0635\u0646\u0648\u0628\u0631\u064A", type: "horizon", colors: ["#06140e", "#3a6a4a", "#0d2016"] },
  { id: "charcoal-red", name: "\u0641\u062D\u0645 \u0648\u0623\u062D\u0645\u0631", type: "spot", colors: ["#141212", "#a8282a", "#050404"] },
  { id: "teal-orange", name: "\u0633\u064A\u0646\u0645\u0627\u0626\u064A (\u0623\u0632\u0631\u0642 \u0648\u0628\u0631\u062A\u0642\u0627\u0644\u064A)", type: "corner", colors: ["#0a2a33", "#e07a3a", "#03121a"] },
  { id: "neon-violet", name: "\u0646\u064A\u0648\u0646 \u0628\u0646\u0641\u0633\u062C\u064A", type: "radial", colors: ["#14052a", "#b030ff", "#05010d"] },
  { id: "cyber-green", name: "\u0623\u062E\u0636\u0631 \u0631\u0642\u0645\u064A", type: "spot", colors: ["#021008", "#1ec46a", "#010603"] },
  { id: "army-olive", name: "\u0632\u064A\u062A\u064A \u0639\u0633\u0643\u0631\u064A", type: "linear", colors: ["#1f2414", "#5a6438", "#0b0d07"] },
  { id: "khaki", name: "\u0643\u0627\u0643\u064A", type: "radial", colors: ["#5a4a2e", "#a8916a", "#2a2014"] },
  { id: "lavender-light", name: "\u062E\u0632\u0627\u0645\u0649 \u0641\u0627\u062A\u062D", type: "radial", colors: ["#d8cdea", "#f5f0fb", "#b4a2d2"] },
  { id: "rose-light", name: "\u0648\u0631\u062F\u064A \u0641\u0627\u062A\u062D", type: "linear", colors: ["#f0c4cc", "#fde8ec", "#d88a98"] },
  { id: "paper-cream", name: "\u0648\u0631\u0642\u064A \u0643\u0631\u064A\u0645\u064A", type: "corner", colors: ["#efe4cc", "#fffaf0", "#d6c29a"] },
  { id: "sage-light", name: "\u0645\u0631\u064A\u0645\u064A\u0629", type: "horizon", colors: ["#a8b89a", "#e8efe0", "#c4d1b6"] },
  { id: "sunny", name: "\u0645\u0634\u0645\u0633", type: "radial", colors: ["#f2c94c", "#fff4c4", "#e09a2a"] },
  { id: "ice-light", name: "\u062C\u0644\u064A\u062F\u064A \u0641\u0627\u062A\u062D", type: "linear", colors: ["#cfe3f2", "#f4fbff", "#9cc2de"] }
];
const getPalette = (id, custom) => id === "custom" && custom ? { id: "custom", ...custom } : PALETTES.find((p) => p.id === id) || PALETTES[0];
function paletteToCss(p) {
  const [a, b, c] = p.colors;
  switch (p.type) {
    case "radial":
      return `radial-gradient(circle at 50% 40%, ${b} 0%, ${a} 55%, ${c} 100%)`;
    case "spot":
      return `radial-gradient(ellipse at 50% 8%, ${b} 0%, ${a} 45%, ${c} 100%)`;
    case "corner":
      return `radial-gradient(circle at 95% 5%, ${b} 0%, ${a} 50%, ${c} 100%)`;
    case "horizon":
      return `linear-gradient(180deg, ${a} 0%, ${b} 62%, ${c} 100%)`;
    default:
      return `linear-gradient(165deg, ${b} 0%, ${a} 50%, ${c} 100%)`;
  }
}
const FONT_CATEGORIES = [
  { id: "calligraphy", label: "\u062E\u0637\u0648\u0637 \u062A\u0631\u0627\u062B\u064A\u0629 \u0648\u0632\u062E\u0631\u0641\u064A\u0629" },
  { id: "naskh", label: "\u0646\u0633\u062E \u0648\u0643\u0644\u0627\u0633\u064A\u0643\u064A" },
  { id: "kufi", label: "\u0643\u0648\u0641\u064A" },
  { id: "display", label: "\u0639\u0646\u0627\u0648\u064A\u0646 \u0639\u0631\u064A\u0636\u0629" },
  { id: "modern", label: "\u062D\u062F\u064A\u062B" },
  { id: "hand", label: "\u064A\u062F\u0648\u064A \u0648\u0645\u0631\u062D" }
];
const ARABIC_FONTS = [
  // ── تراثية وزخرفية ──
  { family: "Aref Ruqaa", label: "\u0639\u0627\u0631\u0641 \u0631\u0642\u0639\u0629", weights: [400, 700], category: "calligraphy", pkg: "aref-ruqaa", core: true },
  { family: "Aref Ruqaa Ink", label: "\u0639\u0627\u0631\u0641 \u0631\u0642\u0639\u0629 \u2014 \u062D\u0628\u0631", weights: [400, 700], category: "calligraphy", pkg: "aref-ruqaa-ink" },
  { family: "Noto Nastaliq Urdu", label: "\u0646\u0633\u062A\u0639\u0644\u064A\u0642", weights: [400, 700], category: "calligraphy", pkg: "noto-nastaliq-urdu" },
  { family: "Gulzar", label: "\u06AF\u0644\u0632\u0627\u0631 \u2014 \u0646\u0633\u062A\u0639\u0644\u064A\u0642", weights: [400], category: "calligraphy", pkg: "gulzar" },
  { family: "Qahiri", label: "\u0627\u0644\u0642\u0627\u0647\u0631\u064A \u2014 \u0643\u0648\u0641\u064A \u0645\u0632\u062E\u0631\u0641", weights: [400], category: "calligraphy", pkg: "qahiri" },
  { family: "Alkalami", label: "\u0627\u0644\u0643\u0644\u0627\u0645\u064A \u2014 \u0645\u063A\u0631\u0628\u064A", weights: [400], category: "calligraphy", pkg: "alkalami" },
  { family: "Reem Kufi Ink", label: "\u0631\u064A\u0645 \u0643\u0648\u0641\u064A \u2014 \u062D\u0628\u0631", weights: [400], category: "calligraphy", pkg: "reem-kufi-ink" },
  // ── نسخ وكلاسيكي ──
  { family: "Amiri", label: "\u0623\u0645\u064A\u0631\u064A", weights: [400, 700], category: "naskh", pkg: "amiri", core: true },
  { family: "Amiri Quran", label: "\u0623\u0645\u064A\u0631\u064A \u0642\u0631\u0622\u0646", weights: [400], category: "naskh", pkg: "amiri-quran" },
  { family: "Scheherazade New", label: "\u0634\u0647\u0631\u0632\u0627\u062F", weights: [400, 700], category: "naskh", pkg: "scheherazade-new" },
  { family: "Noto Naskh Arabic", label: "\u0646\u0648\u062A\u0648 \u0646\u0633\u062E", weights: [400, 700], category: "naskh", pkg: "noto-naskh-arabic" },
  { family: "Lateef", label: "\u0644\u0637\u064A\u0641", weights: [400, 700], category: "naskh", pkg: "lateef" },
  { family: "Markazi Text", label: "\u0645\u0631\u0643\u0632\u064A", weights: [400, 700], category: "naskh", pkg: "markazi-text" },
  { family: "Mirza", label: "\u0645\u064A\u0631\u0632\u0627", weights: [400, 700], category: "naskh", pkg: "mirza" },
  { family: "Harmattan", label: "\u0647\u0631\u0645\u062A\u0627\u0646", weights: [400, 700], category: "naskh", pkg: "harmattan" },
  { family: "El Messiri", label: "\u0627\u0644\u0645\u0633\u064A\u0631\u064A", weights: [400, 700], category: "naskh", pkg: "el-messiri" },
  // ── كوفي ──
  { family: "Reem Kufi", label: "\u0631\u064A\u0645 \u0643\u0648\u0641\u064A", weights: [400, 500, 700], category: "kufi", pkg: "reem-kufi", core: true },
  { family: "Reem Kufi Fun", label: "\u0631\u064A\u0645 \u0643\u0648\u0641\u064A \u2014 \u0645\u0631\u062D", weights: [400, 700], category: "kufi", pkg: "reem-kufi-fun" },
  { family: "Noto Kufi Arabic", label: "\u0646\u0648\u062A\u0648 \u0643\u0648\u0641\u064A", weights: [400, 700, 900], category: "kufi", pkg: "noto-kufi-arabic" },
  { family: "Kufam", label: "\u0643\u0648\u0641\u0627\u0645", weights: [400, 700, 900], category: "kufi", pkg: "kufam" },
  // ── عناوين عريضة ──
  { family: "Lalezar", label: "\u0644\u0627\u0644\u0647\u200C\u0632\u0627\u0631", weights: [400], category: "display", pkg: "lalezar", core: true },
  { family: "Rakkas", label: "\u0631\u0642\u0651\u0627\u0635", weights: [400], category: "display", pkg: "rakkas" },
  { family: "Jomhuria", label: "\u062C\u0645\u0647\u0648\u0631\u064A\u0629", weights: [400], category: "display", pkg: "jomhuria" },
  { family: "Katibeh", label: "\u0643\u0627\u062A\u0628\u0629", weights: [400], category: "display", pkg: "katibeh" },
  { family: "Blaka", label: "\u0628\u0644\u0627\u0643\u0627 \u2014 \u0642\u0648\u0637\u064A", weights: [400], category: "display", pkg: "blaka" },
  { family: "Badeen Display", label: "\u0628\u062F\u064A\u0639", weights: [400], category: "display", pkg: "badeen-display" },
  { family: "Changa", label: "\u0634\u0627\u0646\u063A\u0627", weights: [400, 700, 800], category: "display", pkg: "changa" },
  // ── حديث ──
  { family: "Cairo", label: "\u0627\u0644\u0642\u0627\u0647\u0631\u0629", weights: [400, 700, 900], category: "modern", pkg: "cairo", core: true },
  { family: "Tajawal", label: "\u062A\u062C\u0648\u0627\u0644", weights: [400, 500, 700, 900], category: "modern", pkg: "tajawal", core: true },
  { family: "Almarai", label: "\u0627\u0644\u0645\u0631\u0627\u0639\u064A", weights: [400, 700, 800], category: "modern", pkg: "almarai", core: true },
  { family: "Mada", label: "\u0645\u062F\u0649", weights: [400, 700, 900], category: "modern", pkg: "mada" },
  { family: "Readex Pro", label: "\u0631\u064A\u062F\u0643\u0633", weights: [400, 700], category: "modern", pkg: "readex-pro" },
  { family: "IBM Plex Sans Arabic", label: "\u0628\u0644\u0643\u0633 \u0639\u0631\u0628\u064A", weights: [400, 700], category: "modern", pkg: "ibm-plex-sans-arabic" },
  { family: "Baloo Bhaijaan 2", label: "\u0628\u0627\u0644\u0648", weights: [400, 700, 800], category: "modern", pkg: "baloo-bhaijaan-2" },
  // ── يدوي ومرح ──
  { family: "Marhey", label: "\u0645\u0631\u062D\u064A", weights: [400, 700], category: "hand", pkg: "marhey" },
  { family: "Lemonada", label: "\u0644\u064A\u0645\u0648\u0646\u0627\u062F\u0629", weights: [400, 700], category: "hand", pkg: "lemonada" },
  { family: "Vibes", label: "\u0641\u0627\u064A\u0628\u0632", weights: [400], category: "hand", pkg: "vibes" },
  // ── الإصدار 2.6 ──
  { family: "Ruwudu", label: "\u0631\u064F\u0648\u064F\u062F\u0648 \u2014 \u062F\u064A\u0648\u0627\u0646\u064A", weights: [400, 700], category: "calligraphy", pkg: "ruwudu" },
  { family: "Noto Sans Arabic", label: "\u0646\u0648\u062A\u0648 \u0633\u0627\u0646\u0633", weights: [400, 700, 900], category: "modern", pkg: "noto-sans-arabic" },
  { family: "Alexandria", label: "\u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629", weights: [400, 700, 900], category: "modern", pkg: "alexandria" },
  { family: "Zain", label: "\u0632\u064A\u0646", weights: [400, 700, 900], category: "modern", pkg: "zain" },
  { family: "Beiruti", label: "\u0628\u064A\u0631\u0648\u062A\u064A", weights: [400, 700, 900], category: "modern", pkg: "beiruti" },
  { family: "Rubik", label: "\u0631\u0648\u0628\u064A\u0643", weights: [400, 700, 900], category: "modern", pkg: "rubik" },
  { family: "Vazirmatn", label: "\u0648\u0632\u064A\u0631\u0645\u062A\u0646", weights: [400, 700, 900], category: "modern", pkg: "vazirmatn" },
  { family: "Cairo Play", label: "\u0627\u0644\u0642\u0627\u0647\u0631\u0629 \u2014 \u0645\u0644\u0648\u0651\u0646", weights: [400, 700, 900], category: "display", pkg: "cairo-play" },
  { family: "Handjet", label: "\u0647\u0627\u0646\u062F\u062C\u062A \u2014 \u0646\u0642\u0637\u064A", weights: [400, 700], category: "display", pkg: "handjet" },
  { family: "Blaka Hollow", label: "\u0628\u0644\u0627\u0643\u0627 \u2014 \u0645\u0641\u0631\u0651\u063A", weights: [400], category: "display", pkg: "blaka-hollow" },
  { family: "Blaka Ink", label: "\u0628\u0644\u0627\u0643\u0627 \u2014 \u062D\u0628\u0631", weights: [400], category: "display", pkg: "blaka-ink" },
  { family: "Playpen Sans Arabic", label: "\u0642\u0644\u0645 \u0645\u0631\u062D", weights: [400, 700], category: "hand", pkg: "playpen-sans-arabic" }
];
const WEIGHT_LABELS = {
  200: "\u0631\u0641\u064A\u0639 \u062C\u062F\u0627\u064B",
  300: "\u0631\u0641\u064A\u0639",
  600: "\u0646\u0635\u0641 \u0639\u0631\u064A\u0636",
  400: "\u0639\u0627\u062F\u064A",
  500: "\u0645\u062A\u0648\u0633\u0637",
  700: "\u0639\u0631\u064A\u0636",
  800: "\u0639\u0631\u064A\u0636 \u062C\u062F\u0627\u064B",
  900: "\u0623\u0633\u0648\u062F"
};
const SAMPLE_TEXT = "\u0623\u0628\u062C\u062F \u0647\u0648\u0632 \u062D\u0637\u064A \u0643\u0644\u0645\u0646";
const cache = /* @__PURE__ */ new Map();
function getFontMeta(family) {
  return ARABIC_FONTS.find((f) => f.family === family);
}
function buildGoogleFontsUrl(font) {
  const family = font.family.replace(/ /g, "+");
  return `https://fonts.googleapis.com/css2?family=${family}:wght@${font.weights.join(";")}&display=swap`;
}
function injectStylesheet(href, family) {
  return new Promise((resolve) => {
    const existing = document.querySelector(`link[data-cover-font="${family}"]`);
    if (existing) return resolve();
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.coverFont = family;
    link.onload = () => resolve();
    link.onerror = () => resolve();
    document.head.appendChild(link);
  });
}
function loadGoogleFont(family) {
  if (cache.has(family)) return cache.get(family);
  const font = getFontMeta(family);
  if (!font) return Promise.resolve(false);
  const local = typeof window !== "undefined" && window.__LOCAL_FONTS__;
  const promise = (local ? Promise.resolve() : injectStylesheet(buildGoogleFontsUrl(font), family)).then(
    () => Promise.all(font.weights.map((w) => document.fonts.load(`${w} 64px "${family}"`, SAMPLE_TEXT)))
  ).then(() => true).catch((err) => {
    console.warn(`\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u062E\u0637 ${family}`, err);
    return false;
  });
  cache.set(family, promise);
  return promise;
}
function loadAllArabicFonts() {
  return Promise.all(ARABIC_FONTS.map((f) => loadGoogleFont(f.family)));
}
const CORE_FONTS = ARABIC_FONTS.filter((f) => f.core);
function isFontLoaded(family) {
  return cache.has(family);
}
function closestWeight(family, weight) {
  const font = getFontMeta(family);
  if (!font) return weight;
  return font.weights.reduce((best, w) => Math.abs(w - weight) < Math.abs(best - weight) ? w : best);
}
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
function canvasToBlob(canvas, type = "image/png", quality = 1) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
async function downscaleImage(blob, maxSide = 2048) {
  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;
  const ratio = Math.min(1, maxSide / Math.max(width, height));
  if (ratio === 1) {
    bitmap.close?.();
    return blob;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx2 = canvas.getContext("2d");
  ctx2.imageSmoothingQuality = "high";
  ctx2.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvasToBlob(canvas, "image/png");
}
async function trimTransparent(blob, alphaThreshold = 8, padding = 4) {
  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx2 = canvas.getContext("2d", { willReadFrequently: true });
  ctx2.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  const { data } = ctx2.getImageData(0, 0, width, height);
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      if (data[row + x * 4 + 3] > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return blob;
  minX = Math.max(0, minX - padding);
  minY = Math.max(0, minY - padding);
  maxX = Math.min(width - 1, maxX + padding);
  maxY = Math.min(height - 1, maxY + padding);
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  if (w === width && h === height) return blob;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  out.getContext("2d").drawImage(canvas, minX, minY, w, h, 0, 0, w, h);
  return canvasToBlob(out, "image/png");
}
function fitSize(naturalW, naturalH, maxW, maxH) {
  const ratio = Math.min(maxW / naturalW, maxH / naturalH, 1e9);
  return { width: naturalW * ratio, height: naturalH * ratio };
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return { r: n >> 16 & 255, g: n >> 8 & 255, b: n & 255 };
}
function rgbToHex({ r, g, b }) {
  return "#" + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
}
function rgbToHsl({ r, g, b }) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: h * 60, s, l };
}
function hslToHex(h, s, l) {
  s = clamp(s, 0, 1);
  l = clamp(l, 0, 1);
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex({ r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 });
}
const dist = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
async function extractColors(src, max = 8) {
  const img = await loadImage(src);
  const scale = Math.min(1, 96 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx2 = canvas.getContext("2d", { willReadFrequently: true });
  ctx2.drawImage(img, 0, 0, w, h);
  const { data } = ctx2.getImageData(0, 0, w, h);
  const buckets = /* @__PURE__ */ new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const key = data[i] >> 4 << 8 | data[i + 1] >> 4 << 4 | data[i + 2] >> 4;
    const bk = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    bk.r += data[i];
    bk.g += data[i + 1];
    bk.b += data[i + 2];
    bk.n++;
    buckets.set(key, bk);
  }
  const list = [...buckets.values()].map((bk) => ({ r: bk.r / bk.n, g: bk.g / bk.n, b: bk.b / bk.n, n: bk.n })).sort((a, b) => b.n - a.n);
  const picked = [];
  for (const c of list) {
    if (picked.every((p) => dist(p, c) > 48)) picked.push(c);
    if (picked.length >= max) break;
  }
  const total = picked.reduce((s, c) => s + c.n, 0) || 1;
  return picked.map((c) => ({ ...c, ...rgbToHsl(c), hex: rgbToHex(c), share: c.n / total }));
}
function suggestDesign(colors) {
  if (!colors.length) return null;
  const dominant = colors[0];
  const accent = [...colors].sort((a, b) => b.s * (0.35 + b.l) - a.s * (0.35 + a.l))[0];
  const hue = dominant.s < 0.08 ? accent.h : dominant.h;
  const sat = clamp(dominant.s, 0.12, 0.5);
  return {
    palette: {
      name: "\u0645\u0646 \u0627\u0644\u0635\u0648\u0631\u0629",
      type: "radial",
      colors: [hslToHex(hue, sat, 0.09), hslToHex(hue, Math.min(0.6, sat * 1.2), 0.25), hslToHex(hue, sat * 0.7, 0.03)]
    },
    title: hslToHex(accent.h, clamp(accent.s, 0.3, 0.7), 0.8),
    titleEnd: hslToHex(accent.h, clamp(accent.s, 0.4, 0.8), 0.55),
    subtitle: hslToHex(accent.h, 0.22, 0.7),
    glow: hslToHex(accent.h, 0.75, 0.55),
    swatches: colors.map((c) => c.hex)
  };
}
const BACKDROP_SHAPES = [
  { id: "none", label: "\u0628\u062F\u0648\u0646" },
  { id: "mihrab", label: "\u0645\u062D\u0631\u0627\u0628", w: 0.95, h: 1.1, y: -0.06 },
  { id: "arch", label: "\u0642\u0648\u0633 \u0645\u062F\u0628\u0651\u0628", w: 0.9, h: 1.05, y: -0.04 },
  { id: "round", label: "\u0642\u0648\u0633 \u062F\u0627\u0626\u0631\u064A", w: 0.85, h: 1, y: -0.04 },
  { id: "circle", label: "\u062F\u0627\u0626\u0631\u0629", w: 0.9, h: 0.9 * 1, y: -0.12 },
  { id: "rect", label: "\u0645\u0633\u062A\u0637\u064A\u0644", w: 0.85, h: 0.95, y: -0.04 },
  { id: "diamond", label: "\u0645\u0639\u064A\u0651\u0646", w: 1.1, h: 1.1, y: -0.05 },
  { id: "glow", label: "\u062A\u0648\u0647\u0651\u062C", w: 1.4, h: 1.3, y: -0.05 }
];
const DEFAULT_BACKDROP = {
  shape: "none",
  color: "#b3121f",
  opacity: 0.9,
  width: 1,
  height: 1,
  offsetY: 0,
  fade: 0.25,
  pattern: 0,
  stroke: false,
  strokeColor: "#d4af6a"
};
const K = 0.5522847498;
function ellipsePath(ctx2, rx, ry) {
  ctx2.moveTo(rx, 0);
  ctx2.bezierCurveTo(rx, ry * K, rx * K, ry, 0, ry);
  ctx2.bezierCurveTo(-rx * K, ry, -rx, ry * K, -rx, 0);
  ctx2.bezierCurveTo(-rx, -ry * K, -rx * K, -ry, 0, -ry);
  ctx2.bezierCurveTo(rx * K, -ry, rx, -ry * K, rx, 0);
}
function traceBackdrop(ctx2, shape, w, h) {
  const hw = w / 2, hh = h / 2;
  ctx2.beginPath();
  switch (shape) {
    case "mihrab": {
      const iw = hw * 0.82;
      const shoulder = -hh + h * 0.42;
      const step = shoulder - w * 0.06;
      const spring = -hh + h * 0.28;
      const rise = spring + hh;
      ctx2.moveTo(-hw, hh);
      ctx2.lineTo(-hw, shoulder);
      ctx2.lineTo(-iw, step);
      ctx2.lineTo(-iw, spring);
      ctx2.bezierCurveTo(-iw, spring - rise * 0.55, -iw * 0.15, -hh + rise * 0.15, 0, -hh);
      ctx2.bezierCurveTo(iw * 0.15, -hh + rise * 0.15, iw, spring - rise * 0.55, iw, spring);
      ctx2.lineTo(iw, step);
      ctx2.lineTo(hw, shoulder);
      ctx2.lineTo(hw, hh);
      break;
    }
    case "arch": {
      const spring = -hh + h * 0.3;
      const rise = spring + hh;
      ctx2.moveTo(-hw, hh);
      ctx2.lineTo(-hw, spring);
      ctx2.bezierCurveTo(-hw, spring - rise * 0.6, -hw * 0.12, -hh + rise * 0.12, 0, -hh);
      ctx2.bezierCurveTo(hw * 0.12, -hh + rise * 0.12, hw, spring - rise * 0.6, hw, spring);
      ctx2.lineTo(hw, hh);
      break;
    }
    case "round":
      ctx2.moveTo(-hw, hh);
      ctx2.lineTo(-hw, -hh + hw);
      ctx2.arc(0, -hh + hw, hw, Math.PI, 0, false);
      ctx2.lineTo(hw, hh);
      break;
    case "diamond":
      ctx2.moveTo(0, -hh);
      ctx2.lineTo(hw, 0);
      ctx2.lineTo(0, hh);
      ctx2.lineTo(-hw, 0);
      break;
    case "rect":
      ctx2.moveTo(-hw, -hh);
      ctx2.lineTo(hw, -hh);
      ctx2.lineTo(hw, hh);
      ctx2.lineTo(-hw, hh);
      break;
    default:
      ellipsePath(ctx2, hw, hh);
  }
  ctx2.closePath();
}
function tracePlaque(ctx2, w, h) {
  const hw = w / 2, hh = h / 2;
  const r = h * 0.2;
  const p = h * 0.18;
  ctx2.beginPath();
  ctx2.moveTo(-hw + r, -hh);
  ctx2.lineTo(hw - r, -hh);
  ctx2.arc(hw, -hh, r, Math.PI, Math.PI / 2, true);
  ctx2.lineTo(hw, -hh * 0.35);
  ctx2.lineTo(hw + p, 0);
  ctx2.lineTo(hw, hh * 0.35);
  ctx2.lineTo(hw, hh - r);
  ctx2.arc(hw, hh, r, -Math.PI / 2, -Math.PI, true);
  ctx2.lineTo(-hw + r, hh);
  ctx2.arc(-hw, hh, r, 0, -Math.PI / 2, true);
  ctx2.lineTo(-hw, hh * 0.35);
  ctx2.lineTo(-hw - p, 0);
  ctx2.lineTo(-hw, -hh * 0.35);
  ctx2.lineTo(-hw, -hh + r);
  ctx2.arc(-hw, -hh, r, Math.PI / 2, 0, true);
  ctx2.closePath();
}
function rgba(hex, a) {
  const h = (hex || "#000000").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}
function makeFadedImage(img, bottom = 0, edges = 0) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx2 = c.getContext("2d");
  ctx2.drawImage(img, 0, 0, c.width, c.height);
  ctx2.globalCompositeOperation = "destination-in";
  if (bottom > 0) {
    const g = ctx2.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, "#000");
    g.addColorStop(Math.max(0, 1 - bottom), "#000");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx2.fillStyle = g;
    ctx2.fillRect(0, 0, c.width, c.height);
  }
  if (edges > 0) {
    const R = c.width / 2;
    ctx2.save();
    ctx2.translate(c.width / 2, c.height / 2);
    ctx2.scale(1, c.height / c.width);
    const g = ctx2.createRadialGradient(0, 0, R * (1 - edges) * 0.95, 0, 0, R * 1.02);
    g.addColorStop(0, "#000");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx2.fillStyle = g;
    ctx2.fillRect(-1e5, -1e5, 2e5, 2e5);
    ctx2.restore();
  }
  return c;
}
let ctx = null;
function getCtx() {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  return ctx;
}
function measureLines(t) {
  const c = getCtx();
  c.font = `${t.weight} ${t.size}px "${t.font}"`;
  const ls = t.letterSpacing || 0;
  const measure = (s) => c.measureText(s).width + Math.max(0, s.length - 1) * ls;
  const out = [];
  for (const para of String(t.text || "").split("\n")) {
    const words = para.split(" ");
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (line && measure(test) > t.width) {
        out.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out.map((text) => ({ text, width: Math.min(t.width, measure(text)) }));
}
function hijriNow() {
  try {
    const parts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-arab", { month: "long", year: "numeric" }).formatToParts(/* @__PURE__ */ new Date());
    const month = parts.find((p) => p.type === "month")?.value || "";
    const year = parts.find((p) => p.type === "year")?.value || "";
    return `${month}
${year}\u0647\u0640`;
  } catch {
    return "\u0661\u0664\u0664\u0668\u0647\u0640";
  }
}
const DEFAULT_REFINE = { hardness: 0.4, shrink: 1.2, feather: 0.8, decontaminate: true };
const WORK_MAX_SIDE = 1800;
function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
const ctx2d = (c) => c.getContext("2d", { willReadFrequently: true });
function toWorkCanvas(src, maxSide = WORK_MAX_SIDE) {
  const w0 = src.naturalWidth || src.width;
  const h0 = src.naturalHeight || src.height;
  const r = Math.min(1, maxSide / Math.max(w0, h0));
  const c = makeCanvas(w0 * r, h0 * r);
  const ctx2 = c.getContext("2d");
  ctx2.imageSmoothingQuality = "high";
  ctx2.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
function alphaToMask(fg, w, h) {
  const c = makeCanvas(w, h);
  const ctx2 = ctx2d(c);
  ctx2.drawImage(fg, 0, 0, c.width, c.height);
  const img = ctx2.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = d[i + 3];
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx2.putImageData(img, 0, 0);
  return c;
}
function combineMask(base, edits, w = base.width, h = base.height) {
  const c = makeCanvas(w, h);
  const ctx2 = c.getContext("2d");
  ctx2.fillStyle = "#000";
  ctx2.fillRect(0, 0, c.width, c.height);
  ctx2.drawImage(base, 0, 0, c.width, c.height);
  if (edits) ctx2.drawImage(edits, 0, 0, c.width, c.height);
  return c;
}
function blurred(src, px) {
  const c = makeCanvas(src.width, src.height);
  const ctx2 = c.getContext("2d");
  ctx2.filter = `blur(${px}px)`;
  ctx2.drawImage(src, 0, 0);
  ctx2.filter = "none";
  return c;
}
function refineCutout(original, rawMask, params = DEFAULT_REFINE, scale = 1) {
  const w = original.width, h = original.height;
  let m = makeCanvas(w, h);
  ctx2d(m).drawImage(rawMask, 0, 0, w, h);
  const shrink = (params.shrink || 0) * scale;
  if (shrink > 0.05) m = blurred(m, shrink);
  const mctx = ctx2d(m);
  const mImg = mctx.getImageData(0, 0, w, h);
  const md = mImg.data;
  const span = Math.max(0.02, 1 - (params.hardness || 0) * 0.95);
  let lo = 0.5 - span / 2;
  let hi = 0.5 + span / 2;
  if (shrink > 0.05) {
    lo += 0.15;
    hi = Math.min(1, hi + 0.15);
  }
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) lut[i] = Math.max(0, Math.min(1, (i / 255 - lo) / Math.max(1e-3, hi - lo))) * 255;
  for (let i = 0; i < md.length; i += 4) md[i] = md[i + 1] = md[i + 2] = lut[md[i]];
  mctx.putImageData(mImg, 0, 0);
  const feather = (params.feather || 0) * scale;
  if (feather > 0.05) m = blurred(m, feather);
  const alpha = ctx2d(m).getImageData(0, 0, w, h).data;
  const out = makeCanvas(w, h);
  const octx = ctx2d(out);
  octx.drawImage(original, 0, 0, w, h);
  const oImg = octx.getImageData(0, 0, w, h);
  const od = oImg.data;
  let bleed = null;
  if (params.decontaminate) {
    const core = makeCanvas(w, h);
    const cctx = ctx2d(core);
    const cImg = cctx.createImageData(w, h);
    const cd = cImg.data;
    for (let i = 0; i < cd.length; i += 4) {
      const a = alpha[i];
      if (a > 200) {
        cd[i] = od[i];
        cd[i + 1] = od[i + 1];
        cd[i + 2] = od[i + 2];
        cd[i + 3] = 255;
      }
    }
    cctx.putImageData(cImg, 0, 0);
    bleed = ctx2d(blurred(core, Math.max(2, 7 * scale))).getImageData(0, 0, w, h).data;
  }
  for (let i = 0; i < od.length; i += 4) {
    const a = alpha[i];
    if (bleed && a < 250 && bleed[i + 3] > 8) {
      const t = 1 - a / 255;
      od[i] = od[i] * (1 - t) + bleed[i] * t;
      od[i + 1] = od[i + 1] * (1 - t) + bleed[i + 1] * t;
      od[i + 2] = od[i + 2] * (1 - t) + bleed[i + 2] * t;
    }
    od[i + 3] = a;
  }
  octx.putImageData(oImg, 0, 0);
  return out;
}
const QUALITY_MODES = [
  { id: "high", label: "\u062F\u0642\u0629 \u0642\u0635\u0648\u0649", model: "isnet" },
  { id: "balanced", label: "\u0645\u062A\u0648\u0627\u0632\u0646", model: "isnet_fp16" },
  { id: "fast", label: "\u0633\u0631\u064A\u0639", model: "isnet_quint8" }
];
const LOCAL_MODEL = "isnet_fp16";
let localPathPromise = null;
function localEnginePath() {
  if (!localPathPromise) {
    const path = typeof window !== "undefined" && window.__LOCAL_IMGLY_PATH__;
    localPathPromise = !path ? Promise.resolve(null) : fetch(path + "resources.json", { cache: "no-store" }).then((r) => r.ok ? path : null).catch(() => null);
  }
  return localPathPromise;
}
function hasLocalEngine() {
  return typeof window !== "undefined" && !!window.__LOCAL_IMGLY_PATH__;
}
const QUALITY_KEY = "cover-studio-cut-quality";
function getCutQuality() {
  const fallback = hasLocalEngine() ? "balanced" : "high";
  try {
    return localStorage.getItem(QUALITY_KEY) || fallback;
  } catch {
    return fallback;
  }
}
function setCutQuality(q) {
  try {
    localStorage.setItem(QUALITY_KEY, q);
  } catch {
  }
}
const BG_REMOVAL_CONFIG = {
  output: { format: "image/png", quality: 1 },
  // publicPath: `${typeof window !== 'undefined' ? window.location.origin : ''}/imgly/`,
  debug: false
};
const LIB_LOADERS = [
  () => import(IMGLY_URL),
  () => import(IMGLY_FALLBACK)
];
const libCache = [];
function loadLibrary(i = 0) {
  if (!libCache[i]) {
    libCache[i] = LIB_LOADERS[i]().catch((e) => {
      libCache[i] = null;
      throw e;
    });
  }
  return libCache[i];
}
async function preloadBackgroundRemoval() {
  const lib = await loadLibrary();
  if (typeof lib.preload === "function") await lib.preload(BG_REMOVAL_CONFIG);
}
function describeProgress(key, current, total) {
  const downloading = key.startsWith("fetch");
  return {
    phase: downloading ? "download" : "compute",
    label: downloading ? "\u062A\u0646\u0632\u064A\u0644 \u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (\u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0641\u0642\u0637)\u2026" : "\u062C\u0627\u0631\u064D \u0643\u0634\u0641 \u0627\u0644\u0634\u062E\u0635/\u0627\u0644\u0639\u0646\u0635\u0631 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u062A\u0635\u0641\u062D\u2026",
    percent: total ? Math.min(100, Math.round(current / total * 100)) : 0
  };
}
async function toBlob(input) {
  if (typeof input === "string") return (await fetch(input)).blob();
  return input;
}
let workingAttempt = null;
async function aiMask(input, onProgress, quality = getCutQuality()) {
  onProgress?.({ phase: "prepare", label: "\u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0635\u0648\u0631\u0629\u2026", percent: 0 });
  const bitmap = await createImageBitmap(await toBlob(input));
  const original = toWorkCanvas(bitmap);
  bitmap.close?.();
  const model = (QUALITY_MODES.find((q) => q.id === quality) || QUALITY_MODES[0]).model;
  const localPath = model === LOCAL_MODEL ? await localEnginePath() : null;
  const workBlob = await canvasToBlob(original);
  const attempts = [];
  if (localPath) attempts.push({ lib: 0, publicPath: localPath, name: "\u0627\u0644\u0645\u062D\u0631\u0643 \u0627\u0644\u0645\u062F\u0645\u062C" });
  attempts.push({ lib: 0, publicPath: null, name: "\u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0645\u0646 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A" });
  attempts.push({ lib: 1, publicPath: null, name: "\u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629" });
  if (workingAttempt) attempts.sort((a, b) => a.name === workingAttempt ? -1 : b.name === workingAttempt ? 1 : 0);
  const errors = [];
  for (const att of attempts) {
    try {
      const { removeBackground } = await loadLibrary(att.lib);
      const fg = await removeBackground(workBlob, {
        ...BG_REMOVAL_CONFIG,
        ...att.publicPath ? { publicPath: att.publicPath } : {},
        model,
        progress: (key, current, total) => onProgress?.(describeProgress(key, current, total))
      });
      workingAttempt = att.name;
      const fgBitmap = await createImageBitmap(fg);
      const mask = alphaToMask(fgBitmap, original.width, original.height);
      fgBitmap.close?.();
      return { original, mask };
    } catch (e) {
      console.warn(`\u0641\u0634\u0644\u062A \u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u0642\u0635 (${att.name})`, e);
      errors.push(`${att.name}: ${e?.message || e}`);
    }
  }
  throw new Error("\u062A\u0639\u0630\u0651\u0631 \u062A\u0634\u063A\u064A\u0644 \u0645\u062D\u0631\u0643 \u0627\u0644\u0642\u0635 \u2014 " + errors.join(" | "));
}
async function removeImageBackgroundDetailed(input, onProgress, params = DEFAULT_REFINE) {
  const { original, mask } = await aiMask(input, onProgress);
  onProgress?.({ phase: "finish", label: "\u062A\u062D\u0633\u064A\u0646 \u0627\u0644\u062D\u0648\u0627\u0641 \u0648\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0647\u0627\u0644\u0629\u2026", percent: 100 });
  const out = refineCutout(original, mask, params, 1);
  const blob = await trimTransparent(await canvasToBlob(out));
  const maskUrl = URL.createObjectURL(await canvasToBlob(mask));
  return { blob, maskUrl };
}
async function removeImageBackground(input, onProgress) {
  return (await removeImageBackgroundDetailed(input, onProgress)).blob;
}
function exportStageToBlob(stage, { pixelRatio = EXPORT_PIXEL_RATIO, mimeType = "image/png" } = {}) {
  const displayScale = stage.scaleX() || 1;
  const effectiveRatio = pixelRatio / displayScale;
  return new Promise((resolve, reject) => {
    try {
      stage.toBlob({
        mimeType,
        quality: 1,
        pixelRatio: effectiveRatio,
        callback: (blob) => blob ? resolve(blob) : reject(new Error("\u0641\u0634\u0644 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0635\u0648\u0631\u0629"))
      });
    } catch (err) {
      reject(err);
    }
  });
}
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(",")[1] || "");
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
}
async function saveViaAndroid(blob, filename) {
  const bridge = window.AndroidBridge;
  const b64 = await blobToBase64(blob);
  const id = bridge.beginFile(filename, blob.type || "application/octet-stream");
  const CHUNK = 512 * 1024;
  for (let i = 0; i < b64.length; i += CHUNK) bridge.appendChunk(id, b64.slice(i, i + CHUNK));
  bridge.finishFile(id);
}
function isAndroidApp() {
  return typeof window !== "undefined" && !!window.AndroidBridge;
}
function downloadBlob(blob, filename = "book-cover.png") {
  if (isAndroidApp()) return saveViaAndroid(blob, filename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3e3);
}
async function exportDomNodeToPNG(node, filename = "book-cover.png", pixelRatio = EXPORT_PIXEL_RATIO) {
  const { toBlob: toBlob2 } = await import("https://esm.sh/html-to-image@1.11.11");
  await document.fonts.ready;
  const blob = await toBlob2(node, { pixelRatio, cacheBust: true, backgroundColor: "#000" });
  downloadBlob(blob, filename);
  return blob;
}
function coverFileName(title) {
  const safe = (title || "\u063A\u0644\u0627\u0641").replace(/[\\/:*?"<>|\n]+/g, " ").trim().slice(0, 60) || "\u063A\u0644\u0627\u0641";
  return `${safe}.png`;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const TAU = Math.PI * 2;
function softDot(ctx2, x, y, radius, color0, color1 = "rgba(0,0,0,0)") {
  const g = ctx2.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color0);
  g.addColorStop(1, color1);
  ctx2.fillStyle = g;
  ctx2.beginPath();
  ctx2.arc(x, y, radius, 0, TAU);
  ctx2.fill();
}
function organicBlob(ctx2, x, y, radius, r) {
  const p1 = r() * TAU, p2 = r() * TAU, k1 = 2 + Math.floor(r() * 3), k2 = 5 + Math.floor(r() * 4);
  ctx2.beginPath();
  for (let i = 0; i <= 64; i++) {
    const a = i / 64 * TAU;
    const rr = radius * (1 + 0.12 * Math.sin(k1 * a + p1) + 0.06 * Math.sin(k2 * a + p2));
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? ctx2.lineTo(px, py) : ctx2.moveTo(px, py);
  }
  ctx2.closePath();
}
function drawRain(ctx2, w, h, r) {
  ctx2.fillStyle = "rgba(140,160,185,0.08)";
  ctx2.fillRect(0, 0, w, h);
  ctx2.lineCap = "round";
  for (let i = 0; i < 1700; i++) {
    const depth = r();
    const x = r() * w * 1.3 - w * 0.15;
    const y = r() * h * 1.1 - h * 0.05;
    const len = 16 + depth * 64;
    ctx2.strokeStyle = `rgba(215,228,242,${0.07 + depth * 0.42})`;
    ctx2.lineWidth = 0.4 + depth * 1.6;
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    ctx2.lineTo(x - len * 0.22, y + len);
    ctx2.stroke();
  }
  for (let i = 0; i < 260; i++) {
    softDot(ctx2, r() * w, h * (0.86 + r() * 0.14), 1 + r() * 3, "rgba(230,240,250,0.35)");
  }
}
function drawSnow(ctx2, w, h, r) {
  for (let i = 0; i < 1200; i++) {
    const s = r();
    const radius = 0.6 + s * s * s * 7;
    softDot(ctx2, r() * w, r() * h, radius, `rgba(255,255,255,${0.45 + s * 0.55})`);
  }
}
function drawDust(ctx2, w, h, r) {
  const g = ctx2.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, "rgba(195,145,85,0.5)");
  g.addColorStop(0.45, "rgba(175,125,75,0.16)");
  g.addColorStop(1, "rgba(150,110,70,0)");
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
  for (let i = 0; i < 45; i++) {
    ctx2.save();
    ctx2.translate(r() * w, h * (0.3 + r() * 0.75));
    ctx2.scale(1, 0.12 + r() * 0.1);
    softDot(ctx2, 0, 0, 200 + r() * 320, "rgba(205,160,110,0.12)");
    ctx2.restore();
  }
  for (let i = 0; i < 5500; i++) {
    const size = 0.3 + r() ** 2 * 2.4;
    ctx2.fillStyle = `rgba(238,208,165,${0.1 + r() * 0.5})`;
    ctx2.fillRect(r() * w, r() * h, size, size);
  }
}
function drawSmokeFog(ctx2, w, h, r) {
  for (let i = 0; i < 80; i++) {
    const y = h * (0.2 + r() * 0.9);
    const shade2 = 190 + Math.floor(r() * 40);
    softDot(ctx2, r() * w, y, 120 + r() * 400, `rgba(${shade2},${shade2},${shade2 + 5},${0.07 + r() * 0.09})`);
  }
  const g = ctx2.createLinearGradient(0, h, 0, h * 0.4);
  g.addColorStop(0, "rgba(210,210,215,0.35)");
  g.addColorStop(1, "rgba(210,210,215,0)");
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
}
function drawFilmGrain(ctx2, w, h, r) {
  const cw = ctx2.canvas.width, ch = ctx2.canvas.height;
  const img = ctx2.createImageData(cw, ch);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 128 + (r() - 0.5) * 150;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx2.putImageData(img, 0, 0);
  for (let i = 0; i < 30; i++) {
    ctx2.strokeStyle = r() > 0.5 ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.6)";
    ctx2.lineWidth = 0.6 + r();
    const x = r() * w, y = r() * h;
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    ctx2.bezierCurveTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40, x + (r() - 0.5) * 40, y + (r() - 0.5) * 40, x + (r() - 0.5) * 50, y + (r() - 0.5) * 50);
    ctx2.stroke();
  }
}
function drawGlassScratches(ctx2, w, h, r) {
  ctx2.lineCap = "round";
  for (let i = 0; i < 280; i++) {
    const biased = r() < 0.7;
    const ang = biased ? -0.6 + (r() - 0.5) * 0.7 : r() * Math.PI;
    const len = 20 + r() ** 2 * 480;
    const x = r() * w, y = r() * h;
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    ctx2.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.35})`;
    ctx2.lineWidth = 0.3 + r() * 1.1;
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    ctx2.quadraticCurveTo((x + ex) / 2 + (r() - 0.5) * 50, (y + ey) / 2 + (r() - 0.5) * 50, ex, ey);
    ctx2.stroke();
  }
  for (let i = 0; i < 120; i++) softDot(ctx2, r() * w, r() * h, 1 + r() * 3, "rgba(255,255,255,0.5)");
}
function drawStains(ctx2, w, h, r) {
  for (let i = 0; i < 24; i++) {
    const x = r() * w, y = r() * h, radius = 40 + r() * 230;
    const g = ctx2.createRadialGradient(x, y, 0, x, y, radius * 1.15);
    g.addColorStop(0, "rgba(95,62,30,0.10)");
    g.addColorStop(0.75, "rgba(95,62,30,0.18)");
    g.addColorStop(0.86, "rgba(60,36,15,0.55)");
    g.addColorStop(1, "rgba(60,36,15,0)");
    ctx2.fillStyle = g;
    organicBlob(ctx2, x, y, radius, r);
    ctx2.fill();
  }
  for (let i = 0; i < 160; i++) softDot(ctx2, r() * w, r() * h, 2 + r() * 10, "rgba(70,42,18,0.45)");
}
function drawBurntPaper(ctx2, w, h, r) {
  ctx2.fillStyle = "rgba(140,95,50,0.16)";
  ctx2.fillRect(0, 0, w, h);
  for (let i = 0; i < 1e3; i++) {
    const side = Math.floor(r() * 4), t = r(), inward = r() ** 2.2 * 150;
    const x = side === 0 ? t * w : side === 1 ? w - inward : side === 2 ? t * w : inward;
    const y = side === 0 ? inward : side === 1 ? t * h : side === 2 ? h - inward : t * h;
    const radius = 25 + r() * 95;
    const g = ctx2.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, "rgba(14,5,0,0.75)");
    g.addColorStop(0.6, "rgba(60,25,5,0.32)");
    g.addColorStop(1, "rgba(60,25,5,0)");
    ctx2.fillStyle = g;
    ctx2.beginPath();
    ctx2.arc(x, y, radius, 0, TAU);
    ctx2.fill();
  }
  for (let i = 0; i < 4; i++) {
    const x = w * (0.1 + r() * 0.8), y = h * (0.1 + r() * 0.8), radius = 18 + r() * 50;
    const g = ctx2.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, "rgba(0,0,0,0.95)");
    g.addColorStop(0.65, "rgba(15,6,0,0.9)");
    g.addColorStop(0.8, "rgba(190,85,20,0.55)");
    g.addColorStop(1, "rgba(90,40,10,0)");
    ctx2.fillStyle = g;
    organicBlob(ctx2, x, y, radius, r);
    ctx2.fill();
  }
}
function drawConcrete(ctx2, w, h, r) {
  const cw = ctx2.canvas.width, ch = ctx2.canvas.height;
  const layerNoise = (div, contrast, alpha) => {
    const small = document.createElement("canvas");
    small.width = Math.ceil(cw / div);
    small.height = Math.ceil(ch / div);
    const sctx = small.getContext("2d");
    const si = sctx.createImageData(small.width, small.height);
    for (let i = 0; i < si.data.length; i += 4) {
      const v = 128 + (r() - 0.5) * contrast;
      si.data[i] = si.data[i + 1] = si.data[i + 2] = v;
      si.data[i + 3] = 255;
    }
    sctx.putImageData(si, 0, 0);
    ctx2.save();
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.globalAlpha = alpha;
    ctx2.imageSmoothingEnabled = true;
    ctx2.drawImage(small, 0, 0, cw, ch);
    ctx2.restore();
  };
  layerNoise(14, 130, 1);
  layerNoise(4, 80, 0.5);
  const img = ctx2.getImageData(0, 0, cw, ch);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 55;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  ctx2.putImageData(img, 0, 0);
  for (let i = 0; i < 700; i++) softDot(ctx2, r() * w, r() * h, 0.8 + r() * 2.5, "rgba(40,40,40,0.8)");
  ctx2.strokeStyle = "rgba(30,30,30,0.6)";
  for (let c = 0; c < 7; c++) {
    let x = r() * w, y = r() * h;
    ctx2.lineWidth = 0.6 + r() * 1.2;
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    let ang = r() * TAU;
    for (let s = 0; s < 40; s++) {
      ang += (r() - 0.5) * 0.9;
      x += Math.cos(ang) * 9;
      y += Math.sin(ang) * 9;
      ctx2.lineTo(x, y);
    }
    ctx2.stroke();
  }
}
function drawVignette(ctx2, w, h) {
  const g = ctx2.createRadialGradient(w / 2, h * 0.47, h * 0.22, w / 2, h * 0.47, h * 0.8);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.55, "rgba(0,0,0,0.35)");
  g.addColorStop(1, "rgba(0,0,0,0.96)");
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
}
function drawLightLeak(ctx2, w, h) {
  softDot(ctx2, -60, h * 0.15, 780, "rgba(255,110,30,0.85)");
  softDot(ctx2, w * 0.12, -90, 520, "rgba(255,205,95,0.7)");
  softDot(ctx2, w + 70, h * 0.68, 680, "rgba(232,40,72,0.55)");
  softDot(ctx2, w * 0.9, h * 0.97, 420, "rgba(255,150,60,0.42)");
}
function drawLightRays(ctx2, w, h, r) {
  const ox = w * 0.78, oy = -h * 0.08, len = h * 1.45;
  ctx2.filter = "blur(6px)";
  for (let i = 0; i < 17; i++) {
    const a = Math.PI / 2 - 0.12 + r() * 0.85;
    const wd = 0.012 + r() * 0.045;
    const k = 0.5 + r() * 0.5;
    const g = ctx2.createLinearGradient(ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
    g.addColorStop(0, `rgba(255,236,192,${0.5 * k})`);
    g.addColorStop(0.55, `rgba(255,225,170,${0.13 * k})`);
    g.addColorStop(1, "rgba(255,225,170,0)");
    ctx2.fillStyle = g;
    ctx2.beginPath();
    ctx2.moveTo(ox, oy);
    ctx2.lineTo(ox + Math.cos(a - wd) * len, oy + Math.sin(a - wd) * len);
    ctx2.lineTo(ox + Math.cos(a + wd) * len, oy + Math.sin(a + wd) * len);
    ctx2.closePath();
    ctx2.fill();
  }
  ctx2.filter = "none";
  softDot(ctx2, ox, 0, 360, "rgba(255,230,180,0.45)");
}
function drawWindowShadow(ctx2, w, h) {
  const span = Math.hypot(w, h) * 1.2;
  ctx2.save();
  ctx2.translate(w / 2, h / 2);
  ctx2.rotate(-0.32);
  ctx2.filter = "blur(6px)";
  ctx2.fillStyle = "rgba(0,0,0,0.72)";
  for (let y = -span / 2; y < span / 2; y += 66) ctx2.fillRect(-span / 2, y, span, 32);
  ctx2.fillRect(-span * 0.06, -span / 2, 30, span);
  ctx2.fillRect(span * 0.2, -span / 2, 30, span);
  ctx2.restore();
  ctx2.filter = "none";
}
function drawRandomLines(ctx2, w, h, r) {
  const edgePoint = () => {
    const s = Math.floor(r() * 4), t = r();
    return s === 0 ? [t * w, 0] : s === 1 ? [w, t * h] : s === 2 ? [t * w, h] : [0, t * h];
  };
  for (let i = 0; i < 70; i++) {
    const [x1, y1] = edgePoint();
    const [x2, y2] = edgePoint();
    ctx2.strokeStyle = `rgba(228,208,168,${0.08 + r() * 0.38})`;
    ctx2.lineWidth = 0.5 + r() * 1.4;
    ctx2.setLineDash(r() < 0.3 ? [4 + r() * 12, 4 + r() * 10] : []);
    ctx2.beginPath();
    ctx2.moveTo(x1, y1);
    ctx2.lineTo(x2, y2);
    ctx2.stroke();
    if (r() < 0.15) {
      const len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
      ctx2.setLineDash([]);
      for (let d = 0; d < len; d += 40) {
        const px = x1 + (x2 - x1) * d / len, py = y1 + (y2 - y1) * d / len;
        ctx2.beginPath();
        ctx2.moveTo(px - nx * 5, py - ny * 5);
        ctx2.lineTo(px + nx * 5, py + ny * 5);
        ctx2.stroke();
      }
    }
  }
  ctx2.setLineDash([]);
  for (let i = 0; i < 6; i++) {
    ctx2.strokeStyle = `rgba(228,208,168,${0.15 + r() * 0.25})`;
    ctx2.beginPath();
    ctx2.arc(r() * w, r() * h, 40 + r() * 260, r() * TAU, r() * TAU + 1 + r() * 3);
    ctx2.stroke();
  }
}
function drawGrid(ctx2, w, h) {
  const minor = 50, major = 250;
  ctx2.lineWidth = 1;
  ctx2.strokeStyle = "rgba(190,215,195,0.09)";
  ctx2.beginPath();
  for (let x = 0; x <= w; x += minor) {
    ctx2.moveTo(x, 0);
    ctx2.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += minor) {
    ctx2.moveTo(0, y);
    ctx2.lineTo(w, y);
  }
  ctx2.stroke();
  ctx2.strokeStyle = "rgba(190,215,195,0.3)";
  ctx2.beginPath();
  for (let x = 0; x <= w; x += major) {
    ctx2.moveTo(x, 0);
    ctx2.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += major) {
    ctx2.moveTo(0, y);
    ctx2.lineTo(w, y);
  }
  ctx2.stroke();
  ctx2.fillStyle = "rgba(190,215,195,0.6)";
  ctx2.font = "13px ui-monospace, monospace";
  if ("direction" in ctx2) ctx2.direction = "ltr";
  for (let i = 0, x = 0; x < w; x += major, i++) ctx2.fillText(String.fromCharCode(65 + i), x + 6, 18);
  for (let i = 1, y = major; y < h; y += major, i++) ctx2.fillText(String(i).padStart(2, "0"), 6, y - 6);
  const cx = w * 0.66, cy = h * 0.4;
  ctx2.strokeStyle = "rgba(210,235,215,0.45)";
  ctx2.lineWidth = 1.2;
  [36, 70].forEach((rad) => {
    ctx2.beginPath();
    ctx2.arc(cx, cy, rad, 0, TAU);
    ctx2.stroke();
  });
  ctx2.beginPath();
  ctx2.moveTo(cx - 100, cy);
  ctx2.lineTo(cx - 20, cy);
  ctx2.moveTo(cx + 20, cy);
  ctx2.lineTo(cx + 100, cy);
  ctx2.moveTo(cx, cy - 100);
  ctx2.lineTo(cx, cy - 20);
  ctx2.moveTo(cx, cy + 20);
  ctx2.lineTo(cx, cy + 100);
  ctx2.stroke();
  ctx2.fillText("N 33\xB030\u2032 / E 36\xB018\u2032", cx + 78, cy - 78);
}
function drawScanlines(ctx2, w, h, r) {
  ctx2.fillStyle = "rgba(0,0,0,0.4)";
  for (let y = 0; y < h; y += 4) ctx2.fillRect(0, y, w, 1.6);
  for (let i = 0; i < 3; i++) {
    const y = r() * h, bh = 50 + r() * 120;
    const g = ctx2.createLinearGradient(0, y, 0, y + bh);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.06)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx2.fillStyle = g;
    ctx2.fillRect(0, y, w, bh);
  }
}
const MS_SEGMENTS = {
  1: [[3, 2]],
  2: [[2, 1]],
  3: [[3, 1]],
  4: [[0, 1]],
  5: [[0, 1], [3, 2]],
  6: [[0, 2]],
  7: [[3, 0]],
  8: [[3, 0]],
  9: [[0, 2]],
  10: [[0, 3], [1, 2]],
  11: [[0, 1]],
  12: [[3, 1]],
  13: [[1, 2]],
  14: [[3, 2]]
};
function drawTopographic(ctx2, w, h, r) {
  const hills = Array.from({ length: 10 }, () => ({ x: r() * w, y: r() * h, s: 110 + r() * 260, a: r() * 1.7 - 0.5 }));
  const field = (x, y) => {
    let v = 0;
    for (const hl of hills) {
      const dx = x - hl.x, dy = y - hl.y;
      v += hl.a * Math.exp(-(dx * dx + dy * dy) / (2 * hl.s * hl.s));
    }
    return v + 0.06 * Math.sin(x * 0.011 + y * 7e-3);
  };
  const step = 6, cols = Math.ceil(w / step) + 1, rows = Math.ceil(h / step) + 1;
  const vals = new Float32Array(cols * rows);
  let min = Infinity, max = -Infinity;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const v = field(i * step, j * step);
    vals[j * cols + i] = v;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const levels = 30;
  for (let L = 0; L < levels; L++) {
    const t = min + (max - min) * (L + 0.5) / levels;
    const index = L % 5 === 0;
    ctx2.strokeStyle = index ? "rgba(215,192,150,0.48)" : "rgba(215,192,150,0.22)";
    ctx2.lineWidth = index ? 1.6 : 0.8;
    ctx2.beginPath();
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = vals[j * cols + i], b = vals[j * cols + i + 1];
      const c = vals[(j + 1) * cols + i + 1], d = vals[(j + 1) * cols + i];
      const code = (a > t ? 8 : 0) | (b > t ? 4 : 0) | (c > t ? 2 : 0) | (d > t ? 1 : 0);
      const segs = MS_SEGMENTS[code];
      if (!segs) continue;
      const x0 = i * step, y0 = j * step;
      const pt = (e) => e === 0 ? [x0 + (t - a) / (b - a) * step, y0] : e === 1 ? [x0 + step, y0 + (t - b) / (c - b) * step] : e === 2 ? [x0 + (t - d) / (c - d) * step, y0 + step] : [x0, y0 + (t - a) / (d - a) * step];
      for (const [e1, e2] of segs) {
        const p = pt(e1), q = pt(e2);
        ctx2.moveTo(p[0], p[1]);
        ctx2.lineTo(q[0], q[1]);
      }
    }
    ctx2.stroke();
  }
}
function drawIslamicPattern(ctx2, w, h) {
  const cell = 140;
  ctx2.strokeStyle = "rgba(215,180,105,0.55)";
  ctx2.lineWidth = 1.3;
  const rubElHizb = (cx, cy, R) => {
    for (const rot of [0, Math.PI / 4]) {
      ctx2.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = rot + k * (Math.PI / 2) + Math.PI / 4;
        const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
        k ? ctx2.lineTo(px, py) : ctx2.moveTo(px, py);
      }
      ctx2.closePath();
      ctx2.stroke();
    }
  };
  const star83 = (cx, cy, R) => {
    ctx2.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = k * 3 % 8 * (TAU / 8) + Math.PI / 8;
      const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
      k ? ctx2.lineTo(px, py) : ctx2.moveTo(px, py);
    }
    ctx2.stroke();
  };
  for (let y = 0; y <= h + cell; y += cell) {
    for (let x = 0; x <= w + cell; x += cell) {
      rubElHizb(x, y, cell * 0.44);
      star83(x, y, cell * 0.3);
      ctx2.beginPath();
      ctx2.arc(x, y, cell * 0.12, 0, TAU);
      ctx2.stroke();
      rubElHizb(x + cell / 2, y + cell / 2, cell * 0.18);
    }
  }
  ctx2.strokeStyle = "rgba(215,180,105,0.2)";
  ctx2.beginPath();
  for (let d = -h; d < w + h; d += cell) {
    ctx2.moveTo(d, 0);
    ctx2.lineTo(d + h, h);
    ctx2.moveTo(d + h, 0);
    ctx2.lineTo(d, h);
  }
  ctx2.stroke();
}
function drawClassicFrame(ctx2, w, h) {
  const gold = "rgba(218,184,112,0.92)";
  ctx2.strokeStyle = gold;
  ctx2.lineWidth = 4;
  ctx2.strokeRect(36, 36, w - 72, h - 72);
  ctx2.lineWidth = 1.2;
  ctx2.strokeRect(52, 52, w - 104, h - 104);
  ctx2.strokeRect(62, 62, w - 124, h - 124);
  const diamond = (x, y, s) => {
    ctx2.beginPath();
    ctx2.moveTo(x, y - s);
    ctx2.lineTo(x + s, y);
    ctx2.lineTo(x, y + s);
    ctx2.lineTo(x - s, y);
    ctx2.closePath();
    ctx2.fillStyle = gold;
    ctx2.fill();
  };
  const corners = [[62, 62, 1, 1], [w - 62, 62, -1, 1], [62, h - 62, 1, -1], [w - 62, h - 62, -1, -1]];
  for (const [cx, cy, sx, sy] of corners) {
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.arc(cx, cy, 54, 0, TAU);
    ctx2.stroke();
    ctx2.beginPath();
    ctx2.arc(cx, cy, 40, 0, TAU);
    ctx2.stroke();
    diamond(cx, cy, 14);
    for (let k = 1; k <= 3; k++) {
      ctx2.beginPath();
      ctx2.arc(cx + sx * (54 + k * 22), cy, 3, 0, TAU);
      ctx2.arc(cx, cy + sy * (54 + k * 22), 3, 0, TAU);
      ctx2.fill();
    }
  }
  diamond(w / 2, 36, 12);
  diamond(w / 2, h - 36, 12);
  diamond(36, h / 2, 12);
  diamond(w - 36, h / 2, 12);
  ctx2.lineWidth = 1;
  ctx2.beginPath();
  ctx2.moveTo(w / 2 - 140, 80);
  ctx2.lineTo(w / 2 + 140, 80);
  ctx2.moveTo(w / 2 - 140, h - 80);
  ctx2.lineTo(w / 2 + 140, h - 80);
  ctx2.stroke();
}
function drawEmbers(ctx2, w, h, r) {
  for (let i = 0; i < 420; i++) {
    const x = r() * w, y = h * (0.2 + r() * 0.85), s = r();
    const rad = 0.8 + s * s * 3.5;
    softDot(ctx2, x, y, rad * 5, `rgba(255,${110 + Math.floor(r() * 80)},30,${0.12 + s * 0.25})`);
    ctx2.fillStyle = `rgba(255,${200 + Math.floor(r() * 55)},150,${0.5 + s * 0.5})`;
    ctx2.beginPath();
    ctx2.arc(x, y, rad, 0, TAU);
    ctx2.fill();
  }
  ctx2.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = h * (0.3 + r() * 0.7), len = 10 + r() * 45;
    ctx2.strokeStyle = `rgba(255,170,70,${0.2 + r() * 0.3})`;
    ctx2.lineWidth = 0.8 + r() * 1.5;
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    ctx2.quadraticCurveTo(x + (r() - 0.5) * 20, y - len / 2, x + (r() - 0.5) * 16, y - len);
    ctx2.stroke();
  }
  const g = ctx2.createLinearGradient(0, h, 0, h * 0.5);
  g.addColorStop(0, "rgba(255,90,20,0.35)");
  g.addColorStop(1, "rgba(255,90,20,0)");
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
}
function drawBokeh(ctx2, w, h, r) {
  const palette = [[255, 190, 110], [255, 140, 60], [120, 180, 255], [255, 230, 180], [200, 120, 255]];
  for (let i = 0; i < 90; i++) {
    const [cr, cg, cb] = palette[Math.floor(r() * palette.length)];
    const x = r() * w, y = r() * h, rad = 10 + r() ** 2 * 70, a = 0.06 + r() * 0.2;
    ctx2.fillStyle = `rgba(${cr},${cg},${cb},${a})`;
    ctx2.beginPath();
    ctx2.arc(x, y, rad, 0, TAU);
    ctx2.fill();
    ctx2.strokeStyle = `rgba(${cr},${cg},${cb},${a * 1.4})`;
    ctx2.lineWidth = 1.5;
    ctx2.stroke();
  }
}
function drawSpotlight(ctx2, w, h) {
  ctx2.fillStyle = "rgba(0,0,0,0.88)";
  ctx2.fillRect(0, 0, w, h);
  ctx2.globalCompositeOperation = "destination-out";
  ctx2.save();
  ctx2.translate(w / 2, h * 0.5);
  ctx2.scale(1, 1.35);
  const R = w * 0.48;
  const g = ctx2.createRadialGradient(0, 0, R * 0.25, 0, 0, R);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx2.fillStyle = g;
  ctx2.beginPath();
  ctx2.arc(0, 0, R, 0, TAU);
  ctx2.fill();
  ctx2.restore();
  ctx2.globalCompositeOperation = "source-over";
}
function drawClouds(ctx2, w, h, r) {
  for (let c = 0; c < 26; c++) {
    const cx = r() * w * 1.2 - w * 0.1, cy = h * (r() * 0.65), spread = 120 + r() * 220;
    for (let i = 0; i < 28; i++) {
      const shade2 = 200 + Math.floor(r() * 50);
      softDot(ctx2, cx + (r() - 0.5) * spread * 2, cy + (r() - 0.5) * spread * 0.6, 50 + r() * 130, `rgba(${shade2},${shade2},${shade2 + 6},${0.05 + r() * 0.07})`);
    }
  }
}
function drawLensFlare(ctx2, w, h) {
  const sx = w * 0.82, sy = h * 0.1;
  softDot(ctx2, sx, sy, 380, "rgba(255,220,170,0.55)");
  softDot(ctx2, sx, sy, 90, "rgba(255,255,240,0.95)");
  ctx2.save();
  ctx2.translate(sx, sy);
  ctx2.scale(6, 0.08);
  softDot(ctx2, 0, 0, 120, "rgba(255,230,200,0.9)");
  ctx2.restore();
  const tx = w - sx, ty = h - sy;
  const ghosts = [[0.25, 40, "rgba(120,200,255,0.25)"], [0.45, 70, "rgba(255,170,90,0.18)"], [0.6, 25, "rgba(180,255,180,0.3)"], [0.8, 110, "rgba(255,120,200,0.12)"], [1, 55, "rgba(120,160,255,0.2)"]];
  for (const [t, rad, col] of ghosts) {
    const x = sx + (tx - sx) * t, y = sy + (ty - sy) * t;
    ctx2.fillStyle = col;
    ctx2.beginPath();
    ctx2.arc(x, y, rad, 0, TAU);
    ctx2.fill();
  }
}
function drawTornEdges(ctx2, w, h, r) {
  const pts = [];
  const step = 6;
  let inset = 22;
  const jag = () => {
    inset = Math.min(44, Math.max(10, inset + (r() - 0.5) * 8));
    return inset + (r() - 0.5) * 6;
  };
  for (let x = 0; x <= w; x += step) pts.push([x, jag()]);
  for (let y = 0; y <= h; y += step) pts.push([w - jag(), y]);
  for (let x = w; x >= 0; x -= step) pts.push([x, h - jag()]);
  for (let y = h; y >= 0; y -= step) pts.push([jag(), y]);
  const trace = () => {
    ctx2.beginPath();
    pts.forEach(([x, y], i) => i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y));
    ctx2.closePath();
  };
  ctx2.fillStyle = "#0a0908";
  ctx2.fillRect(0, 0, w, h);
  ctx2.globalCompositeOperation = "destination-out";
  trace();
  ctx2.fill();
  ctx2.globalCompositeOperation = "source-over";
  ctx2.save();
  trace();
  ctx2.clip();
  ctx2.shadowColor = "rgba(0,0,0,0.95)";
  ctx2.shadowBlur = 34;
  ctx2.lineWidth = 24;
  ctx2.strokeStyle = "rgba(0,0,0,0.7)";
  trace();
  ctx2.stroke();
  ctx2.restore();
  ctx2.strokeStyle = "rgba(225,212,190,0.35)";
  ctx2.lineWidth = 1.4;
  trace();
  ctx2.stroke();
}
function drawThinFrame(ctx2, w, h) {
  ctx2.strokeStyle = "rgba(235,225,205,0.8)";
  ctx2.lineWidth = 1.6;
  ctx2.strokeRect(40, 40, w - 80, h - 80);
}
function drawLightning(ctx2, w, h, r) {
  const bolt = (x, y, len, ang, width, depth) => {
    ctx2.lineWidth = width;
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    let cx = x, cy = y;
    const steps = 14;
    for (let i = 0; i < steps; i++) {
      cx += Math.cos(ang) * (len / steps) + (r() - 0.5) * 34;
      cy += Math.sin(ang) * (len / steps) + (r() - 0.5) * 10;
      ctx2.lineTo(cx, cy);
      if (depth < 2 && r() < 0.22) {
        ctx2.stroke();
        bolt(cx, cy, len * 0.4, ang + (r() - 0.5) * 1.4, width * 0.5, depth + 1);
        ctx2.lineWidth = width;
        ctx2.beginPath();
        ctx2.moveTo(cx, cy);
      }
    }
    ctx2.stroke();
  };
  softDot(ctx2, w * 0.62, h * 0.05, 520, "rgba(170,190,255,0.35)");
  ctx2.strokeStyle = "rgba(225,235,255,0.95)";
  ctx2.shadowColor = "rgba(150,180,255,1)";
  ctx2.shadowBlur = 25;
  ctx2.lineCap = "round";
  bolt(w * 0.62, -10, h * 0.75, Math.PI / 2 + 0.15, 4, 0);
  bolt(w * 0.2, -10, h * 0.45, Math.PI / 2 - 0.2, 2.5, 1);
  ctx2.shadowBlur = 0;
}
function drawStars(ctx2, w, h, r) {
  for (let i = 0; i < 900; i++) {
    const s = r();
    const x = r() * w, y = r() * h * 0.75;
    ctx2.fillStyle = `rgba(255,${235 + Math.floor(r() * 20)},${210 + Math.floor(r() * 45)},${0.3 + s * 0.7})`;
    ctx2.beginPath();
    ctx2.arc(x, y, 0.4 + s * s * 1.8, 0, TAU);
    ctx2.fill();
  }
  for (let i = 0; i < 18; i++) {
    const x = r() * w, y = r() * h * 0.7, L = 8 + r() * 18;
    softDot(ctx2, x, y, L, "rgba(255,250,235,0.6)");
    ctx2.strokeStyle = "rgba(255,250,235,0.7)";
    ctx2.lineWidth = 1;
    ctx2.beginPath();
    ctx2.moveTo(x - L, y);
    ctx2.lineTo(x + L, y);
    ctx2.moveTo(x, y - L);
    ctx2.lineTo(x, y + L);
    ctx2.stroke();
  }
  ctx2.save();
  ctx2.translate(w / 2, h * 0.3);
  ctx2.rotate(-0.5);
  ctx2.scale(1, 0.18);
  softDot(ctx2, 0, 0, w * 0.8, "rgba(200,190,255,0.12)");
  ctx2.restore();
}
function drawFlames(ctx2, w, h, r) {
  const g = ctx2.createLinearGradient(0, h, 0, h * 0.45);
  g.addColorStop(0, "rgba(255,120,20,0.85)");
  g.addColorStop(0.4, "rgba(255,60,10,0.35)");
  g.addColorStop(1, "rgba(255,40,0,0)");
  ctx2.fillStyle = g;
  ctx2.fillRect(0, h * 0.45, w, h * 0.55);
  for (let i = 0; i < 60; i++) {
    const x = r() * w, fh = 120 + r() * 380, fw = 30 + r() * 70;
    const fg = ctx2.createLinearGradient(0, h, 0, h - fh);
    fg.addColorStop(0, "rgba(255,230,120,0.55)");
    fg.addColorStop(0.5, "rgba(255,120,30,0.35)");
    fg.addColorStop(1, "rgba(200,30,0,0)");
    ctx2.fillStyle = fg;
    ctx2.beginPath();
    ctx2.moveTo(x - fw, h);
    ctx2.bezierCurveTo(x - fw, h - fh * 0.5, x + (r() - 0.5) * fw, h - fh * 0.7, x + (r() - 0.5) * fw * 0.6, h - fh);
    ctx2.bezierCurveTo(x + fw * 0.4, h - fh * 0.6, x + fw, h - fh * 0.4, x + fw, h);
    ctx2.closePath();
    ctx2.fill();
  }
}
function drawHalftone(ctx2, w, h) {
  const step = 14;
  ctx2.fillStyle = "rgba(0,0,0,0.9)";
  for (let y = 0; y < h; y += step) {
    for (let x = y / step % 2 ? step / 2 : 0; x < w; x += step) {
      const t = Math.min(1, Math.hypot(x - w / 2, y - h * 0.45) / (h * 0.7));
      const rad = 0.5 + t * t * step * 0.55;
      ctx2.beginPath();
      ctx2.arc(x, y, rad, 0, TAU);
      ctx2.fill();
    }
  }
}
function drawOldPaper(ctx2, w, h, r) {
  ctx2.fillStyle = "rgba(214,190,145,0.55)";
  ctx2.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) softDot(ctx2, r() * w, r() * h, 60 + r() * 220, `rgba(150,110,60,${0.05 + r() * 0.1})`);
  for (let i = 0; i < 3500; i++) {
    ctx2.fillStyle = `rgba(90,60,30,${r() * 0.25})`;
    ctx2.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  const g = ctx2.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.8);
  g.addColorStop(0, "rgba(120,80,40,0)");
  g.addColorStop(1, "rgba(90,55,25,0.55)");
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
}
function drawGrunge(ctx2, w, h, r) {
  for (let i = 0; i < 160; i++) {
    const x = r() * w, y = r() * h, rad = 4 + r() ** 2 * 70;
    ctx2.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.5})`;
    organicBlob(ctx2, x, y, rad, r);
    ctx2.fill();
  }
  ctx2.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    ctx2.strokeStyle = `rgba(0,0,0,${0.2 + r() * 0.4})`;
    ctx2.lineWidth = 1 + r() * 5;
    const x = r() * w, y = r() * h, a = r() * TAU, L = 20 + r() * 160;
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    ctx2.quadraticCurveTo(x + Math.cos(a + 0.5) * L * 0.5, y + Math.sin(a + 0.5) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L);
    ctx2.stroke();
  }
  for (let i = 0; i < 6e3; i++) {
    ctx2.fillStyle = `rgba(0,0,0,${r() * 0.35})`;
    ctx2.fillRect(r() * w, r() * h, 1.5, 1.5);
  }
}
function drawGlitch(ctx2, w, h, r) {
  for (let i = 0; i < 26; i++) {
    const y = r() * h, bh = 3 + r() ** 2 * 40, off = (r() - 0.5) * 80;
    const colors = ["rgba(255,0,80,0.45)", "rgba(0,255,230,0.45)", "rgba(255,255,255,0.25)"];
    ctx2.fillStyle = colors[Math.floor(r() * colors.length)];
    ctx2.fillRect(off + r() * w * 0.4, y, w * (0.2 + r() * 0.7), bh);
  }
  ctx2.fillStyle = "rgba(0,0,0,0.25)";
  for (let y = 0; y < h; y += 3) ctx2.fillRect(0, y, w, 1);
  for (let i = 0; i < 40; i++) {
    ctx2.fillStyle = `rgba(${r() < 0.5 ? "255,0,90" : "0,240,255"},${0.3 + r() * 0.4})`;
    ctx2.fillRect(r() * w, r() * h, 4 + r() * 40, 2 + r() * 6);
  }
}
function drawSunburst(ctx2, w, h) {
  const cx = w / 2, cy = h * 0.42, R = Math.hypot(w, h);
  const n = 36;
  for (let i = 0; i < n; i++) {
    if (i % 2) continue;
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU;
    const g = ctx2.createRadialGradient(cx, cy, 0, cx, cy, R * 0.7);
    g.addColorStop(0, "rgba(255,225,160,0.4)");
    g.addColorStop(1, "rgba(255,225,160,0)");
    ctx2.fillStyle = g;
    ctx2.beginPath();
    ctx2.moveTo(cx, cy);
    ctx2.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
    ctx2.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
    ctx2.closePath();
    ctx2.fill();
  }
  softDot(ctx2, cx, cy, 260, "rgba(255,235,190,0.5)");
}
function drawSparkles(ctx2, w, h, r) {
  const sparkle = (x, y, s, a) => {
    ctx2.fillStyle = `rgba(255,245,215,${a})`;
    ctx2.beginPath();
    ctx2.moveTo(x, y - s);
    ctx2.quadraticCurveTo(x, y, x + s * 0.28, y);
    ctx2.quadraticCurveTo(x, y, x, y + s);
    ctx2.quadraticCurveTo(x, y, x - s * 0.28, y);
    ctx2.quadraticCurveTo(x, y, x, y - s);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.moveTo(x - s * 0.7, y);
    ctx2.quadraticCurveTo(x, y, x, y + s * 0.2);
    ctx2.quadraticCurveTo(x, y, x + s * 0.7, y);
    ctx2.quadraticCurveTo(x, y, x, y - s * 0.2);
    ctx2.quadraticCurveTo(x, y, x - s * 0.7, y);
    ctx2.fill();
  };
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = r() * h, s = 5 + r() ** 2 * 28;
    softDot(ctx2, x, y, s * 1.6, "rgba(255,220,150,0.25)");
    sparkle(x, y, s, 0.6 + r() * 0.4);
  }
  for (let i = 0; i < 500; i++) softDot(ctx2, r() * w, r() * h, 1 + r() * 2.5, "rgba(255,235,190,0.8)");
}
function drawGroundFog(ctx2, w, h, r) {
  for (let i = 0; i < 70; i++) {
    ctx2.save();
    ctx2.translate(r() * w, h * (0.72 + r() * 0.3));
    ctx2.scale(1, 0.25);
    softDot(ctx2, 0, 0, 180 + r() * 260, `rgba(225,225,230,${0.08 + r() * 0.1})`);
    ctx2.restore();
  }
  const g = ctx2.createLinearGradient(0, h, 0, h * 0.6);
  g.addColorStop(0, "rgba(220,220,228,0.55)");
  g.addColorStop(1, "rgba(220,220,228,0)");
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
}
function drawCrackedGlass(ctx2, w, h, r) {
  const cx = w * (0.3 + r() * 0.4), cy = h * (0.3 + r() * 0.4);
  ctx2.strokeStyle = "rgba(255,255,255,0.75)";
  ctx2.lineCap = "round";
  const rays = 18;
  for (let i = 0; i < rays; i++) {
    let a = i / rays * TAU + r() * 0.2, x = cx, y = cy;
    ctx2.lineWidth = 1 + r() * 1.5;
    ctx2.beginPath();
    ctx2.moveTo(x, y);
    const L = 300 + r() * 900;
    for (let d = 0; d < L; d += 25) {
      a += (r() - 0.5) * 0.25;
      x += Math.cos(a) * 25;
      y += Math.sin(a) * 25;
      ctx2.lineTo(x, y);
    }
    ctx2.stroke();
  }
  for (let ring = 1; ring <= 4; ring++) {
    ctx2.lineWidth = 0.8;
    ctx2.beginPath();
    for (let i = 0; i <= rays; i++) {
      const a = i / rays * TAU, rr = ring * (45 + r() * 25);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
    }
    ctx2.stroke();
  }
  softDot(ctx2, cx, cy, 40, "rgba(255,255,255,0.6)");
}
const OVERLAY_GROUPS = [
  {
    id: "weather",
    label: "\u0627\u0644\u0637\u0642\u0633",
    items: [
      { id: "rain", label: "\u0645\u0637\u0631", blend: "screen", opacity: 0.6, draw: drawRain },
      { id: "snow", label: "\u062B\u0644\u062C", blend: "screen", opacity: 0.7, draw: drawSnow },
      { id: "dust", label: "\u063A\u0628\u0627\u0631", blend: "screen", opacity: 0.55, draw: drawDust },
      { id: "smoke", label: "\u0636\u0628\u0627\u0628 \u062F\u062E\u0627\u0646\u064A", blend: "screen", opacity: 0.6, draw: drawSmokeFog },
      { id: "clouds", label: "\u063A\u064A\u0648\u0645", blend: "screen", opacity: 0.55, draw: drawClouds },
      { id: "embers", label: "\u062C\u0645\u0631 \u0645\u062A\u0637\u0627\u064A\u0631", blend: "screen", opacity: 0.7, draw: drawEmbers },
      { id: "lightning", label: "\u0628\u0631\u0642", blend: "screen", opacity: 0.85, draw: drawLightning },
      { id: "stars", label: "\u0633\u0645\u0627\u0621 \u0646\u062C\u0648\u0645", blend: "screen", opacity: 0.8, draw: drawStars },
      { id: "flames", label: "\u0644\u0647\u0628", blend: "screen", opacity: 0.7, draw: drawFlames },
      { id: "groundfog", label: "\u0636\u0628\u0627\u0628 \u0623\u0631\u0636\u064A", blend: "screen", opacity: 0.6, draw: drawGroundFog }
    ]
  },
  {
    id: "texture",
    label: "\u0627\u0644\u062A\u0643\u062A\u0634\u0631",
    items: [
      { id: "grain", label: "\u062D\u0628\u064A\u0628\u0627\u062A \u0641\u064A\u0644\u0645", blend: "overlay", opacity: 0.35, draw: drawFilmGrain },
      { id: "scratches", label: "\u062E\u062F\u0648\u0634 \u0632\u062C\u0627\u062C", blend: "screen", opacity: 0.5, draw: drawGlassScratches },
      { id: "stains", label: "\u0628\u0642\u0639", blend: "multiply", opacity: 0.7, draw: drawStains },
      { id: "burnt", label: "\u0648\u0631\u0642 \u0645\u062D\u0631\u0648\u0642", blend: "source-over", opacity: 0.8, draw: drawBurntPaper },
      { id: "concrete", label: "\u062C\u062F\u0627\u0631 \u062E\u0631\u0633\u0627\u0646\u064A", blend: "overlay", opacity: 0.45, draw: drawConcrete },
      { id: "oldpaper", label: "\u0648\u0631\u0642 \u0642\u062F\u064A\u0645", blend: "multiply", opacity: 0.6, draw: drawOldPaper },
      { id: "grunge", label: "\u062A\u0622\u0643\u0644 (Grunge)", blend: "multiply", opacity: 0.55, draw: drawGrunge },
      { id: "halftone", label: "\u0646\u0642\u0627\u0637 \u0637\u0628\u0627\u0639\u0629", blend: "multiply", opacity: 0.35, draw: drawHalftone },
      { id: "cracked", label: "\u0632\u062C\u0627\u062C \u0645\u0643\u0633\u0648\u0631", blend: "screen", opacity: 0.55, draw: drawCrackedGlass }
    ]
  },
  {
    id: "lighting",
    label: "\u0627\u0644\u0625\u0636\u0627\u0621\u0629 \u0648\u0627\u0644\u0638\u0644\u0627\u0644",
    items: [
      { id: "vignette", label: "\u062A\u0638\u0644\u064A\u0644 \u0627\u0644\u0623\u0637\u0631\u0627\u0641", blend: "source-over", opacity: 0.8, draw: drawVignette },
      { id: "leak", label: "\u062A\u0633\u0631\u064A\u0628 \u0636\u0648\u0626\u064A", blend: "screen", opacity: 0.45, draw: drawLightLeak },
      { id: "rays", label: "\u0623\u0634\u0639\u0629 \u0636\u0648\u0621", blend: "screen", opacity: 0.55, draw: drawLightRays },
      { id: "window", label: "\u0638\u0644 \u0646\u0627\u0641\u0630\u0629", blend: "multiply", opacity: 0.6, draw: drawWindowShadow },
      { id: "spotlight", label: "\u0628\u0642\u0639\u0629 \u0636\u0648\u0621", blend: "source-over", opacity: 0.7, draw: drawSpotlight },
      { id: "bokeh", label: "\u0628\u0648\u0643\u064A\u0647", blend: "screen", opacity: 0.5, draw: drawBokeh },
      { id: "flare", label: "\u0648\u0647\u062C \u0639\u062F\u0633\u0629", blend: "screen", opacity: 0.6, draw: drawLensFlare },
      { id: "sunburst", label: "\u0623\u0634\u0639\u0629 \u062F\u0627\u0626\u0631\u064A\u0629", blend: "screen", opacity: 0.45, draw: drawSunburst },
      { id: "sparkles", label: "\u0644\u0645\u0639\u0627\u0646", blend: "screen", opacity: 0.7, draw: drawSparkles }
    ]
  },
  {
    id: "tactical",
    label: "\u0647\u0646\u062F\u0633\u064A\u0629 \u0648\u062A\u0643\u062A\u064A\u0643\u064A\u0629",
    items: [
      { id: "lines", label: "\u062E\u0637\u0648\u0637 \u0639\u0634\u0648\u0627\u0626\u064A\u0629", blend: "screen", opacity: 0.5, draw: drawRandomLines },
      { id: "grid", label: "\u0634\u0628\u0643\u0629 \u0625\u062D\u062F\u0627\u062B\u064A\u0627\u062A", blend: "screen", opacity: 0.55, draw: drawGrid },
      { id: "glitch", label: "\u062A\u0634\u0648\u064A\u0634 \u0631\u0642\u0645\u064A", blend: "screen", opacity: 0.6, draw: drawGlitch },
      { id: "scanlines", label: "\u062E\u0637\u0648\u0637 \u0645\u0633\u062D", blend: "source-over", opacity: 0.5, draw: drawScanlines },
      { id: "topo", label: "\u062E\u0631\u064A\u0637\u0629 \u0637\u0628\u0648\u063A\u0631\u0627\u0641\u064A\u0629", blend: "screen", opacity: 0.45, draw: drawTopographic }
    ]
  },
  {
    id: "decor",
    label: "\u0632\u062E\u0627\u0631\u0641 \u0648\u0625\u0637\u0627\u0631\u0627\u062A",
    items: [
      { id: "islamic", label: "\u0632\u062E\u0627\u0631\u0641 \u0625\u0633\u0644\u0627\u0645\u064A\u0629", blend: "screen", opacity: 0.35, draw: drawIslamicPattern },
      { id: "frame", label: "\u0625\u0637\u0627\u0631 \u0643\u0644\u0627\u0633\u064A\u0643\u064A", blend: "source-over", opacity: 0.85, draw: drawClassicFrame },
      { id: "thinframe", label: "\u0625\u0637\u0627\u0631 \u0631\u0641\u064A\u0639", blend: "source-over", opacity: 0.8, draw: drawThinFrame },
      { id: "torn", label: "\u062D\u0648\u0627\u0641 \u0645\u0645\u0632\u0642\u0629", blend: "source-over", opacity: 1, draw: drawTornEdges }
    ]
  }
];
const ALL_OVERLAYS = OVERLAY_GROUPS.flatMap((g) => g.items);
const canvasCache = /* @__PURE__ */ new Map();
function getOverlayCanvas(id) {
  if (canvasCache.has(id)) return canvasCache.get(id);
  const def = ALL_OVERLAYS.find((o) => o.id === id);
  if (!def) return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(COVER_W * OVERLAY_SCALE);
  canvas.height = Math.round(COVER_H * OVERLAY_SCALE);
  const ctx2 = canvas.getContext("2d", { willReadFrequently: id === "concrete" });
  ctx2.scale(OVERLAY_SCALE, OVERLAY_SCALE);
  const seed = [...id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7);
  def.draw(ctx2, COVER_W, COVER_H, rng(seed));
  canvasCache.set(id, canvas);
  return canvas;
}
function createDefaultLayerState() {
  const state = {};
  for (const o of ALL_OVERLAYS) state[o.id] = { enabled: false, opacity: o.opacity };
  state.vignette.enabled = true;
  state.grain.enabled = true;
  return state;
}
const TEXT_EFFECTS = [
  { id: "none", label: "\u0628\u062F\u0648\u0646", group: "basic" },
  { id: "cinematic", label: "\u0633\u064A\u0646\u0645\u0627\u0626\u064A", group: "basic", needs: [] },
  { id: "gold", label: "\u0630\u0647\u0628 \u0641\u0627\u062E\u0631", group: "metal" },
  { id: "goldFoil", label: "\u0631\u0642\u0627\u0626\u0642 \u0630\u0647\u0628", group: "metal" },
  { id: "chrome", label: "\u0643\u0631\u0648\u0645", group: "metal" },
  { id: "silver", label: "\u0641\u0636\u0651\u064A", group: "metal" },
  { id: "bronze", label: "\u0646\u062D\u0627\u0633\u064A", group: "metal" },
  { id: "embossed", label: "\u0628\u0627\u0631\u0632", group: "relief" },
  { id: "engraved", label: "\u0645\u062D\u0641\u0648\u0631", group: "relief" },
  { id: "extrude", label: "\u062B\u0644\u0627\u062B\u064A \u0627\u0644\u0623\u0628\u0639\u0627\u062F", group: "relief", needs: ["color2"] },
  { id: "longShadow", label: "\u0638\u0644 \u0637\u0648\u064A\u0644", group: "relief" },
  { id: "glow", label: "\u062A\u0648\u0647\u0651\u062C \u0646\u0627\u0639\u0645", group: "light", needs: ["glowColor"] },
  { id: "neon", label: "\u0646\u064A\u0648\u0646", group: "light", needs: ["glowColor"] },
  { id: "fire", label: "\u0646\u0627\u0631\u064A", group: "light" },
  { id: "ice", label: "\u062C\u0644\u064A\u062F\u064A", group: "light" },
  { id: "blood", label: "\u0631\u0639\u0628 \u062F\u0645\u0648\u064A", group: "light" },
  { id: "retro", label: "\u0631\u064A\u062A\u0631\u0648", group: "style", needs: ["color2"] },
  { id: "glitch", label: "\u062A\u0634\u0648\u064A\u0634 \u0631\u0642\u0645\u064A", group: "style" },
  { id: "glass", label: "\u0632\u062C\u0627\u062C\u064A", group: "style" },
  { id: "gradient", label: "\u062A\u062F\u0631\u0651\u062C \u0644\u0648\u0646\u064A", group: "style", needs: ["color2"] },
  { id: "outline", label: "\u0645\u0641\u0631\u0651\u063A", group: "style", needs: ["stroke"] },
  { id: "double", label: "\u062D\u062F\u0651 \u0645\u0632\u062F\u0648\u062C", group: "style", needs: ["stroke", "color2"] }
];
const EFFECT_GROUPS = [
  { id: "basic", label: "\u0623\u0633\u0627\u0633\u064A" },
  { id: "metal", label: "\u0645\u0639\u0627\u062F\u0646" },
  { id: "relief", label: "\u0639\u0645\u0642 \u0648\u0628\u0631\u0648\u0632" },
  { id: "light", label: "\u0636\u0648\u0621" },
  { id: "style", label: "\u0623\u0646\u0645\u0627\u0637" }
];
const PER_LINE_EFFECTS = /* @__PURE__ */ new Set(["gold", "goldFoil", "chrome", "silver", "bronze", "fire", "ice", "blood", "gradient", "cinematic", "glass", "embossed", "engraved", "extrude"]);
const needsPerLine = (effect) => PER_LINE_EFFECTS.has(effect);
const TEXT_BACKGROUNDS = [
  { id: "none", label: "\u0628\u062F\u0648\u0646" },
  { id: "bars", label: "\u0634\u0631\u064A\u0637 \u0644\u0643\u0644 \u0633\u0637\u0631" },
  { id: "box", label: "\u0635\u0646\u062F\u0648\u0642" },
  { id: "glass", label: "\u0632\u062C\u0627\u062C \u0645\u0636\u0628\u0651\u0628" },
  { id: "fade", label: "\u0634\u0631\u064A\u0637 \u0645\u062A\u0644\u0627\u0634\u064D" },
  { id: "brush", label: "\u0636\u0631\u0628\u0629 \u0641\u0631\u0634\u0627\u0629" },
  { id: "ribbon", label: "\u0634\u0631\u064A\u0637 \u0645\u0639\u0642\u0648\u062F" },
  { id: "plaque", label: "\u0644\u0648\u062D\u0629 \u0632\u062E\u0631\u0641\u064A\u0629" },
  { id: "frame", label: "\u0625\u0637\u0627\u0631 \u0645\u0632\u062F\u0648\u062C" },
  { id: "corners", label: "\u0632\u0648\u0627\u064A\u0627" },
  { id: "ornament", label: "\u062E\u0637\u0651\u0627\u0646 \u0648\u0645\u0639\u064A\u0651\u0646" },
  { id: "pill", label: "\u0625\u0637\u0627\u0631 \u0628\u064A\u0636\u0627\u0648\u064A" },
  { id: "stamp", label: "\u062E\u062A\u0645 \u062F\u0627\u0626\u0631\u064A" },
  { id: "torn", label: "\u0648\u0631\u0642\u0629 \u0645\u0645\u0632\u0642\u0629" },
  { id: "tag", label: "\u0644\u0648\u062D\u0629 \u0645\u0639\u062F\u0646\u064A\u0629" },
  { id: "arch", label: "\u0642\u0648\u0633" },
  { id: "halo", label: "\u0647\u0627\u0644\u0629 \u0636\u0648\u0626\u064A\u0629" },
  { id: "underline", label: "\u062E\u0637 \u0633\u0641\u0644\u064A" }
];
const TEXT_EFFECT_DEFAULTS = {
  visible: true,
  letterSpacing: 0,
  secondColor: "",
  bg: "none",
  bgColor: "#7a1c1c",
  bgOpacity: 0.85,
  bgPadding: 18,
  bgRadius: 4,
  bgStroke: "#d4af6a",
  effect: "none",
  color2: "#9c7426",
  glowColor: "#d4af6a",
  strokeColor: "#000000",
  strokeWidth: 5,
  outlineOnly: false,
  // حدّ ملوّن حول النص (مستقل عن التأثير)
  ring: false,
  ringStyle: "solid",
  ringColor: "#000000",
  ringWidth: 6,
  ring2: false,
  ring2Color: "#d4af6a",
  ring2Width: 4
};
function hexRgb(hex) {
  let h = String(hex || "#000").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
const lighten = (c, t) => mixHex(c, "#ffffff", t);
const darken = (c, t) => mixHex(c, "#000000", t);
function rgbaHex(hex, a) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
const GOLD = [0, "#fff7d6", 0.2, "#f5d77e", 0.44, "#c28f2c", 0.5, "#7d5413", 0.56, "#d8a948", 0.78, "#f8e199", 1, "#946a20"];
const GOLD_FOIL = [0, "#8a6420", 0.12, "#f9e7a4", 0.24, "#b98b30", 0.38, "#fff3c4", 0.5, "#a8792a", 0.64, "#f1d27c", 0.8, "#946a22", 0.92, "#f6df98", 1, "#7a5418"];
const CHROME = [0, "#ffffff", 0.3, "#d6e6f5", 0.48, "#7ea6cc", 0.5, "#1a2433", 0.53, "#4a3a2a", 0.72, "#cdb391", 0.9, "#f5ead8", 1, "#ffffff"];
const SILVER = [0, "#ffffff", 0.28, "#dfe3e9", 0.48, "#8a909a", 0.52, "#5f656f", 0.6, "#eef1f5", 0.85, "#a7aeb8", 1, "#5b616a"];
const BRONZE = [0, "#ffe2c4", 0.25, "#e09a62", 0.48, "#8a4a22", 0.52, "#5a2a12", 0.6, "#c87a44", 0.85, "#f0b07a", 1, "#6a3618"];
function buildTextLayers(t, box = {}) {
  const s = t.size || 60;
  const lh = box.lh || s * (t.lineHeight || 1.2);
  const nLines = box.lines || Math.max(1, String(t.text || "").split("\n").length);
  const w = box.w || t.width || 600;
  const gTop = nLines === 1 ? lh / 2 - s * 0.52 : 0;
  const gBot = nLines === 1 ? lh / 2 + s * 0.46 : nLines * lh;
  const grad = (stops, diagonal) => ({
    fillPriority: "linear-gradient",
    fillLinearGradientStartPoint: { x: diagonal ? w * 0.2 : 0, y: gTop },
    fillLinearGradientEndPoint: { x: diagonal ? w * 0.8 : 0, y: gBot },
    fillLinearGradientColorStops: stops
  });
  const noShadow = { shadowEnabled: false };
  const dropShadow = t.shadow ? { shadowEnabled: true, shadowColor: "#000", shadowBlur: s * 0.45, shadowOpacity: 0.85, shadowOffsetX: 0, shadowOffsetY: s * 0.08 } : noShadow;
  const glowOf = (color, blur, extra = {}) => ({
    fill: color,
    shadowEnabled: true,
    shadowColor: color,
    shadowBlur: blur,
    shadowOpacity: 1,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    ...extra
  });
  const gloss = (a = 0.5) => ({
    fillPriority: "linear-gradient",
    fillLinearGradientStartPoint: { x: 0, y: gTop },
    fillLinearGradientEndPoint: { x: 0, y: gTop + (gBot - gTop) * 0.55 },
    fillLinearGradientColorStops: [0, `rgba(255,255,255,${a})`, 0.6, `rgba(255,255,255,${a * 0.25})`, 1, "rgba(255,255,255,0)"],
    ...noShadow
  });
  const metalBase = (edge) => ({
    fill: edge,
    stroke: edge,
    strokeWidth: Math.max(2, s * 0.05),
    lineJoin: "round",
    dy: s * 0.015,
    ...t.shadow ? { shadowEnabled: true, shadowColor: "#000", shadowBlur: s * 0.35, shadowOpacity: 0.9, shadowOffsetY: s * 0.07, shadowOffsetX: 0 } : { shadowEnabled: true, shadowColor: "#000", shadowBlur: s * 0.12, shadowOpacity: 0.6, shadowOffsetY: s * 0.03, shadowOffsetX: 0 }
  });
  const metal = (stops, edge, diagonal) => ({
    under: [metalBase(edge)],
    main: { ...grad(stops, diagonal), stroke: lighten(edge, 0.35), strokeWidth: Math.max(0.8, s * 8e-3), ...noShadow },
    over: [gloss(0.38)]
  });
  switch (t.effect) {
    case "gold":
      return metal(GOLD, "#3d2706");
    case "goldFoil":
      return metal(GOLD_FOIL, "#3a2405", true);
    case "chrome":
      return metal(CHROME, "#0d131c");
    case "silver":
      return metal(SILVER, "#1f2329");
    case "bronze":
      return metal(BRONZE, "#2a1206");
    case "cinematic":
      return {
        under: [
          glowOf(rgbaHex(t.color, 0.55), s * 0.9, { fill: rgbaHex(t.color, 0.35) }),
          { fill: "#000", shadowEnabled: true, shadowColor: "#000", shadowBlur: s * 0.5, shadowOpacity: 0.9, shadowOffsetY: s * 0.1, shadowOffsetX: 0, opacity: 0.9 }
        ],
        main: { ...grad([0, lighten(t.color, 0.55), 0.5, t.color, 1, darken(t.color, 0.3)]), ...noShadow },
        over: [gloss(0.18)]
      };
    case "embossed": {
      const d = Math.max(1.5, s * 0.025);
      return {
        under: [
          { fill: "rgba(0,0,0,0.65)", dx: d, dy: d, shadowEnabled: true, shadowColor: "#000", shadowBlur: d * 3, shadowOpacity: 0.6 },
          { fill: rgbaHex(lighten(t.color, 0.7), 0.85), dx: -d * 0.7, dy: -d * 0.7 }
        ],
        main: { ...grad([0, lighten(t.color, 0.2), 1, darken(t.color, 0.15)]), ...noShadow },
        over: [gloss(0.25)]
      };
    }
    case "engraved": {
      const d = Math.max(1.5, s * 0.022);
      return {
        under: [{ fill: "rgba(255,255,255,0.32)", dy: d, dx: d * 0.3 }],
        main: { ...grad([0, darken(t.color, 0.45), 0.45, darken(t.color, 0.1), 1, t.color]), ...noShadow },
        over: [
          {
            fillPriority: "linear-gradient",
            fillLinearGradientStartPoint: { x: 0, y: gTop },
            fillLinearGradientEndPoint: { x: 0, y: gTop + (gBot - gTop) * 0.4 },
            fillLinearGradientColorStops: [0, "rgba(0,0,0,0.55)", 1, "rgba(0,0,0,0)"],
            ...noShadow
          }
        ]
      };
    }
    case "extrude": {
      const depth = Math.max(5, s * 0.1);
      const steps = 14;
      const under = [];
      for (let i = steps; i >= 1; i--) {
        const k = i / steps;
        under.push({
          fill: mixHex(t.color2, "#000000", 0.15 + k * 0.45),
          dx: depth * k * 0.6,
          dy: depth * k,
          ...i === steps ? { shadowEnabled: true, shadowColor: "#000", shadowBlur: depth * 2.4, shadowOpacity: 0.85, shadowOffsetY: depth * 0.8, shadowOffsetX: depth * 0.3 } : noShadow
        });
      }
      return {
        under,
        main: { ...grad([0, lighten(t.color, 0.35), 1, t.color]), stroke: lighten(t.color, 0.6), strokeWidth: Math.max(1, s * 0.01), ...noShadow },
        over: [gloss(0.3)]
      };
    }
    case "longShadow": {
      const n = 26;
      const len = s * 0.9;
      const under = [];
      for (let i = n; i >= 1; i--) under.push({ fill: `rgba(0,0,0,${0.09 * (1 - i / (n + 4))})`, dx: len * i / n, dy: len * i / n });
      return { under, main: { fill: t.color, ...noShadow }, over: [] };
    }
    case "glow":
      return {
        under: [
          glowOf(t.glowColor, s * 1.2, { opacity: 0.55 }),
          glowOf(t.glowColor, s * 0.5, { opacity: 0.8 })
        ],
        main: { fill: t.color, shadowEnabled: true, shadowColor: t.glowColor, shadowBlur: s * 0.15, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 },
        over: []
      };
    case "neon": {
      const g = t.glowColor;
      return {
        under: [
          { fill: "rgba(0,0,0,0)", stroke: g, strokeWidth: Math.max(3, s * 0.09), lineJoin: "round", shadowEnabled: true, shadowColor: g, shadowBlur: s * 1.3, shadowOpacity: 1, opacity: 0.55 },
          { fill: "rgba(0,0,0,0)", stroke: g, strokeWidth: Math.max(2, s * 0.05), lineJoin: "round", shadowEnabled: true, shadowColor: g, shadowBlur: s * 0.45, shadowOpacity: 1 }
        ],
        main: { fill: lighten(g, 0.82), stroke: lighten(g, 0.35), strokeWidth: Math.max(1, s * 0.018), lineJoin: "round", shadowEnabled: true, shadowColor: g, shadowBlur: s * 0.12, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 },
        over: []
      };
    }
    case "fire":
      return {
        under: [glowOf("#ff3c00", s * 1.1, { opacity: 0.6, dy: -s * 0.05 }), glowOf("#ff9a00", s * 0.4, { opacity: 0.85 })],
        main: { ...grad([0, "#fff8c8", 0.35, "#ffd447", 0.65, "#ff7a00", 1, "#c41e00"]), ...noShadow },
        over: [gloss(0.2)]
      };
    case "ice":
      return {
        under: [
          { fill: "#04121c", stroke: "#04121c", strokeWidth: Math.max(2, s * 0.04), lineJoin: "round", shadowEnabled: true, shadowColor: "#000", shadowBlur: s * 0.3, shadowOpacity: 0.7, shadowOffsetY: s * 0.05 },
          glowOf("#7fdcff", s * 0.5, { opacity: 0.7 })
        ],
        main: { ...grad([0, "#ffffff", 0.45, "#cdf3ff", 0.55, "#8fd6f5", 1, "#3d8fc4"]), stroke: "#f2fcff", strokeWidth: Math.max(1, s * 0.01), ...noShadow },
        over: [gloss(0.45)]
      };
    case "blood":
      return {
        under: [
          { fill: "#000", shadowEnabled: true, shadowColor: "#000", shadowBlur: s * 0.4, shadowOpacity: 1, shadowOffsetY: s * 0.06, shadowOffsetX: 0 },
          glowOf("#8a0000", s * 0.7, { opacity: 0.6 })
        ],
        main: { ...grad([0, "#ff7060", 0.4, "#d81b1b", 1, "#5c0000"]), stroke: "#1a0000", strokeWidth: Math.max(1, s * 0.012), ...noShadow },
        over: [gloss(0.15)]
      };
    case "retro": {
      const o = s * 0.065;
      return {
        under: [
          { fill: "#111", stroke: "#111", strokeWidth: Math.max(2, s * 0.04), lineJoin: "round", dx: o, dy: o },
          { fill: t.color2, stroke: t.color2, strokeWidth: Math.max(2, s * 0.03), lineJoin: "round", dx: o, dy: o },
          { fill: "#111", stroke: "#111", strokeWidth: Math.max(2, s * 0.045), lineJoin: "round" }
        ],
        main: { fill: t.color, ...noShadow },
        over: []
      };
    }
    case "glitch": {
      const o = Math.max(2, s * 0.035);
      return {
        under: [
          { fill: "#00e5ff", dx: -o, dy: -o * 0.3, opacity: 0.9 },
          { fill: "#ff2a6d", dx: o, dy: o * 0.3, opacity: 0.9 }
        ],
        main: { fill: t.color, ...dropShadow },
        over: []
      };
    }
    case "glass":
      return {
        under: [{ fill: "rgba(0,0,0,0.35)", shadowEnabled: true, shadowColor: "#000", shadowBlur: s * 0.3, shadowOpacity: 0.7, shadowOffsetY: s * 0.05, shadowOffsetX: 0, opacity: 0.8 }],
        main: { ...grad([0, rgbaHex(t.color, 0.55), 1, rgbaHex(t.color, 0.15)]), stroke: "rgba(255,255,255,0.85)", strokeWidth: Math.max(1, s * 0.014), ...noShadow },
        over: [gloss(0.55)]
      };
    case "double":
      return {
        under: [{ fill: t.color2, stroke: t.color2, strokeWidth: t.strokeWidth * 3.4, lineJoin: "round", ...dropShadow }],
        main: { fill: t.color, stroke: t.strokeColor, strokeWidth: t.strokeWidth, fillAfterStrokeEnabled: true, lineJoin: "round" },
        over: []
      };
    case "gradient":
      return { under: [], main: { ...grad([0, t.color, 1, t.color2]), ...dropShadow }, over: [] };
    case "outline":
      return {
        under: [],
        main: {
          fill: t.outlineOnly ? "rgba(0,0,0,0)" : t.color,
          stroke: t.strokeColor,
          strokeWidth: t.strokeWidth,
          fillAfterStrokeEnabled: !t.outlineOnly,
          lineJoin: "round",
          ...dropShadow
        },
        over: []
      };
    default:
      return { under: [], main: { fill: t.color, ...dropShadow }, over: [] };
  }
}
function buildRingLayers(t) {
  const out = [];
  if (!t.ring) return out;
  const w1 = Math.max(1, t.ringWidth || 6);
  const soft = t.ringStyle === "soft";
  if (t.ring2) {
    const w2 = w1 + Math.max(1, t.ring2Width || 4);
    out.push({
      fill: t.ring2Color,
      stroke: t.ring2Color,
      strokeWidth: w2 * 2,
      lineJoin: "round",
      ...soft ? { shadowEnabled: true, shadowColor: t.ring2Color, shadowBlur: w2 * 1.5, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 } : { shadowEnabled: false }
    });
  }
  out.push({
    fill: t.ringColor,
    stroke: t.ringColor,
    strokeWidth: w1 * 2,
    lineJoin: "round",
    ...soft ? { shadowEnabled: true, shadowColor: t.ringColor, shadowBlur: w1 * 2, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 } : { shadowEnabled: false }
  });
  return out;
}
function paintLayer(ctx2, L, text, cx, top, lh, boxX) {
  if (L.opacity === 0) return;
  ctx2.save();
  ctx2.globalAlpha = L.opacity ?? 1;
  const x = cx + (L.dx || 0);
  const y = top + lh / 2 + (L.dy || 0);
  let fill = L.fill;
  if (L.fillPriority === "linear-gradient" && L.fillLinearGradientColorStops) {
    const a = L.fillLinearGradientStartPoint, b = L.fillLinearGradientEndPoint;
    const g = ctx2.createLinearGradient(boxX + a.x + (L.dx || 0), top + a.y + (L.dy || 0), boxX + b.x + (L.dx || 0), top + b.y + (L.dy || 0));
    const st = L.fillLinearGradientColorStops;
    for (let i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]);
    fill = g;
  }
  if (L.shadowEnabled) {
    ctx2.shadowColor = L.shadowColor || "#000";
    ctx2.shadowBlur = L.shadowBlur || 0;
    ctx2.shadowOffsetX = L.shadowOffsetX || 0;
    ctx2.shadowOffsetY = L.shadowOffsetY || 0;
  }
  ctx2.lineJoin = L.lineJoin || "miter";
  const doStroke = () => {
    if (L.stroke && L.strokeWidth) {
      ctx2.strokeStyle = L.stroke;
      ctx2.lineWidth = L.strokeWidth;
      ctx2.strokeText(text, x, y);
    }
  };
  if (L.fillAfterStrokeEnabled) doStroke();
  if (fill) {
    ctx2.fillStyle = fill;
    ctx2.fillText(text, x, y);
  }
  if (!L.fillAfterStrokeEnabled) {
    ctx2.shadowColor = "transparent";
    doStroke();
  }
  ctx2.restore();
}
function paintEffectPreview(canvas, t, text) {
  const ctx2 = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx2.clearRect(0, 0, W, H);
  const size = Math.round(H * 0.5);
  const tt = { ...TEXT_EFFECT_DEFAULTS, ...t, size, lineHeight: 1.2, width: W, text };
  const lh = size * 1.2;
  const top = (H - lh) / 2;
  ctx2.font = `${t.weight || 700} ${size}px "${t.font}", sans-serif`;
  ctx2.textAlign = "center";
  ctx2.textBaseline = "middle";
  ctx2.direction = "rtl";
  const { under, main, over } = buildTextLayers(tt, { lh, lines: 1, w: W });
  [...buildRingLayers(tt), ...under, main, ...over].forEach((L) => paintLayer(ctx2, L, text, W / 2, top, lh, 0));
}
const FILTER_PRESETS = [
  { id: "none", label: "\u0628\u062F\u0648\u0646" },
  { id: "bw", label: "\u0623\u0628\u064A\u0636 \u0648\u0623\u0633\u0648\u062F" },
  { id: "cinematic", label: "\u062A\u0628\u0627\u064A\u0646 \u0633\u064A\u0646\u0645\u0627\u0626\u064A" },
  { id: "sepia", label: "\u0628\u0646\u0651\u064A \u0642\u062F\u064A\u0645" },
  { id: "warm", label: "\u062F\u0627\u0641\u0626" },
  { id: "cold", label: "\u0628\u0627\u0631\u062F" },
  { id: "mosaic", label: "\u0641\u0633\u064A\u0641\u0633\u0627\u0621" }
];
const DEFAULT_FX = { preset: "none", brightness: 0, contrast: 0, saturation: 0, tint: 0, tintColor: "#d4af6a", pixelSize: 0, blur: 0 };
function buildImageFilters(fx) {
  if (!fx) return { filters: [], attrs: {} };
  const filters = [];
  const attrs = {};
  let { brightness = 0, contrast = 0, saturation = 0, tint = 0, tintColor = "#d4af6a" } = fx;
  switch (fx.preset) {
    case "bw":
      filters.push(Konva.Filters.Grayscale);
      break;
    case "sepia":
      filters.push(Konva.Filters.Sepia);
      break;
    case "cinematic":
      contrast += 30;
      saturation -= 0.6;
      brightness -= 0.04;
      break;
    case "warm":
      if (!tint) {
        tint = 0.18;
        tintColor = "#ff9a3c";
      }
      break;
    case "cold":
      if (!tint) {
        tint = 0.18;
        tintColor = "#3c8cff";
      }
      break;
    default:
  }
  if (brightness) {
    filters.push(Konva.Filters.Brighten);
    attrs.brightness = brightness;
  }
  if (contrast) {
    filters.push(Konva.Filters.Contrast);
    attrs.contrast = contrast;
  }
  if (saturation && fx.preset !== "bw") {
    filters.push(Konva.Filters.HSL);
    Object.assign(attrs, { saturation, hue: 0, luminance: 0 });
  }
  if (tint > 0) {
    const { r, g, b } = hexToRgb(tintColor);
    filters.push(Konva.Filters.RGBA);
    Object.assign(attrs, { red: r, green: g, blue: b, alpha: tint });
  }
  const pixel = fx.pixelSize || (fx.preset === "mosaic" ? 12 : 0);
  if (pixel > 1) {
    filters.push(Konva.Filters.Pixelate);
    attrs.pixelSize = pixel;
  }
  if (fx.blur > 0) {
    filters.push(Konva.Filters.Blur);
    attrs.blurRadius = fx.blur;
  }
  return { filters, attrs };
}
const TEMPLATE_CATEGORIES = [
  { id: "all", label: "\u0627\u0644\u0643\u0644" },
  { id: "horror", label: "\u0631\u0639\u0628" },
  { id: "history", label: "\u062A\u0627\u0631\u064A\u062E" },
  { id: "religious", label: "\u062F\u064A\u0646\u064A" },
  { id: "selfdev", label: "\u062A\u0637\u0648\u064A\u0631 \u0630\u0627\u062A" },
  { id: "kids", label: "\u0623\u0637\u0641\u0627\u0644" },
  { id: "essay", label: "\u0645\u0642\u0627\u0644\u0627\u062A \u0648\u0641\u0643\u0631" },
  { id: "novel", label: "\u0631\u0648\u0627\u064A\u0627\u062A" },
  { id: "poetry", label: "\u0634\u0639\u0631 \u0648\u0623\u062F\u0628" },
  { id: "security", label: "\u0623\u0645\u0646\u064A \u0648\u0639\u0633\u0643\u0631\u064A" },
  { id: "research", label: "\u0623\u0628\u062D\u0627\u062B \u0648\u0639\u0644\u0648\u0645" },
  { id: "formal", label: "\u0631\u0633\u0645\u064A\u0629 \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u0629" },
  { id: "calm", label: "\u0647\u0627\u062F\u0626\u0629" }
];
const TEMPLATES = [
  // ── رعب ──
  {
    id: "horror-whisper",
    category: "horror",
    name: "\u0647\u0645\u0633 \u0627\u0644\u0638\u0644\u0627\u0645",
    sample: "\u0647\u0645\u0633 \u0627\u0644\u0638\u0644\u0627\u0645",
    paletteId: "burgundy",
    title: { font: "Reem Kufi", weight: 700, size: 140, color: "#e6ddd0", effect: "glow", glowColor: "#b3001b", y: 140, shadow: false },
    subtitle: { font: "Tajawal", weight: 400, size: 42, color: "#a1968a", y: 1270 },
    layers: { vignette: 0.9, grain: 0.4, smoke: 0.5, scratches: 0.4 }
  },
  {
    id: "horror-house",
    category: "horror",
    name: "\u0627\u0644\u0645\u0646\u0632\u0644 \u0627\u0644\u0623\u062E\u064A\u0631",
    sample: "\u0627\u0644\u0645\u0646\u0632\u0644 \u0627\u0644\u0623\u062E\u064A\u0631",
    paletteId: "ink-night",
    title: { font: "Lalezar", weight: 400, size: 150, color: "#ebe4d8", effect: "outline", strokeColor: "#5c0b0b", strokeWidth: 7, y: 150, shadow: true },
    subtitle: { font: "Cairo", weight: 400, size: 40, color: "#9a948b", y: 1280 },
    layers: { rain: 0.55, vignette: 0.85, grain: 0.35, window: 0.5 },
    textAboveLayers: true
  },
  // ── تاريخ ──
  {
    id: "history-kingdoms",
    category: "history",
    name: "\u0633\u062C\u0644\u0651 \u0627\u0644\u0645\u0645\u0627\u0644\u0643",
    sample: "\u0633\u062C\u0644\u0651 \u0627\u0644\u0645\u0645\u0627\u0644\u0643",
    paletteId: "old-copper",
    title: { font: "Aref Ruqaa", weight: 700, size: 135, effect: "gold", y: 150, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 46, color: "#dcc79c", y: 1240 },
    layers: { burnt: 0.6, stains: 0.5, vignette: 0.7, frame: 0.8 }
  },
  {
    id: "history-siege",
    category: "history",
    name: "\u0627\u0644\u062D\u0635\u0627\u0631",
    sample: "\u0627\u0644\u062D\u0635\u0627\u0631",
    paletteId: "sand-fog",
    title: { font: "Amiri", weight: 700, size: 160, color: "#2b2218", effect: "engraved", y: 160, shadow: false },
    subtitle: { font: "Almarai", weight: 700, size: 40, color: "#2e261c", y: 1270, shadow: false },
    layers: { concrete: 0.45, dust: 0.5, vignette: 0.6, topo: 0.3 }
  },
  // ── ديني ──
  {
    id: "religious-noor",
    category: "religious",
    name: "\u0646\u0648\u0631 \u0627\u0644\u064A\u0642\u064A\u0646",
    sample: "\u0646\u0648\u0631 \u0627\u0644\u064A\u0642\u064A\u0646",
    paletteId: "moss",
    title: { font: "Aref Ruqaa", weight: 700, size: 140, effect: "gold", y: 170, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 46, color: "#e3d3a8", y: 1230 },
    layers: { islamic: 0.3, frame: 0.85, vignette: 0.6, rays: 0.4 }
  },
  {
    id: "religious-madarij",
    category: "religious",
    name: "\u0645\u062F\u0627\u0631\u062C",
    sample: "\u0645\u062F\u0627\u0631\u062C \u0627\u0644\u0633\u0627\u0644\u0643\u064A\u0646",
    paletteId: "charcoal-gold",
    title: { font: "Amiri", weight: 700, size: 130, color: "#f2e5c2", effect: "glow", glowColor: "#d4af6a", y: 180, shadow: false },
    subtitle: { font: "Tajawal", weight: 500, size: 42, color: "#cbb78c", y: 1250 },
    layers: { islamic: 0.22, leak: 0.25, vignette: 0.75, grain: 0.2 }
  },
  // ── تطوير ذات ──
  {
    id: "selfdev-start",
    category: "selfdev",
    name: "\u0627\u0628\u062F\u0623 \u0627\u0644\u0622\u0646",
    sample: "\u0627\u0628\u062F\u0623 \u0627\u0644\u0622\u0646",
    paletteId: "steel-blue",
    title: { font: "Cairo", weight: 900, size: 160, color: "#ffffff", color2: "#d4af6a", effect: "gradient", y: 160, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 44, color: "#c9d4df", y: 1260 },
    layers: { rays: 0.35, grain: 0.2, vignette: 0.5 }
  },
  {
    id: "selfdev-habits",
    category: "selfdev",
    name: "\u0639\u0627\u062F\u0627\u062A \u0627\u0644\u0646\u062E\u0628\u0629",
    sample: "\u0639\u0627\u062F\u0627\u062A \u0627\u0644\u0646\u062E\u0628\u0629",
    paletteId: "slate",
    title: { font: "Almarai", weight: 800, size: 135, color: "#f5efe3", effect: "none", y: 170, shadow: true },
    subtitle: { font: "Almarai", weight: 400, size: 40, color: "#b9b5ae", y: 1270 },
    layers: { lines: 0.3, grid: 0.25, vignette: 0.5 }
  },
  // ── أطفال ──
  {
    id: "kids-adventure",
    category: "kids",
    name: "\u0645\u063A\u0627\u0645\u0631\u0627\u062A \u0633\u0646\u0627\u0646",
    sample: "\u0645\u063A\u0627\u0645\u0631\u0627\u062A \u0633\u0646\u0627\u0646",
    customPalette: { name: "\u0633\u0645\u0627\u0621 \u0645\u0631\u062D\u0629", type: "radial", colors: ["#2f7fd1", "#86d6ff", "#1b4f9a"] },
    title: { font: "Lalezar", weight: 400, size: 150, color: "#fff6d5", effect: "outline", strokeColor: "#e0562b", strokeWidth: 12, y: 130, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 44, color: "#ffffff", y: 1280 },
    layers: { vignette: 0.2 },
    textAboveLayers: true
  },
  {
    id: "kids-garden",
    category: "kids",
    name: "\u062D\u062F\u064A\u0642\u0629 \u0627\u0644\u0623\u0644\u0648\u0627\u0646",
    sample: "\u062D\u062F\u064A\u0642\u0629 \u0627\u0644\u0623\u0644\u0648\u0627\u0646",
    customPalette: { name: "\u0631\u0628\u064A\u0639", type: "linear", colors: ["#3fae6a", "#a6e891", "#1f6e45"] },
    title: { font: "Reem Kufi", weight: 700, size: 140, color: "#fff27a", color2: "#ff8a3d", effect: "gradient", y: 140, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 44, color: "#fffbe8", y: 1280 },
    layers: { leak: 0.25 },
    textAboveLayers: true
  },
  // ── مستوحاة من أنماط التصميم: لوحة خلف العنوان، أشرطة ملونة، محراب، حواف ممزقة، إطار رفيع ──
  // ── قوالب سينمائية ──
  {
    id: "cinema-teal",
    category: "horror",
    name: "\u0645\u0644\u0635\u0642 \u0633\u064A\u0646\u0645\u0627\u0626\u064A",
    sample: "\u0627\u0644\u0644\u064A\u0644\u0629 \u0627\u0644\u0623\u062E\u064A\u0631\u0629",
    paletteId: "steel-blue",
    title: { font: "Lalezar", weight: 400, size: 160, color: "#f4efe6", color2: "#7a1d10", effect: "extrude", y: 120, shadow: false },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#e6d9c4", y: 1290, shadow: true },
    layers: { smoke: 0.5, embers: 0.6, vignette: 0.8, grain: 0.3 },
    grade: "tealOrange",
    gradeAmount: 0.7,
    textAboveLayers: true
  },
  {
    id: "neon-noir",
    category: "horror",
    name: "\u0646\u064A\u0648\u0646 \u0627\u0644\u0644\u064A\u0644",
    sample: "\u0645\u062F\u064A\u0646\u0629 \u0628\u0644\u0627 \u0646\u0648\u0645",
    paletteId: "night-violet",
    title: { font: "Reem Kufi", weight: 700, size: 140, color: "#fff3f8", glowColor: "#ff2d75", effect: "neon", y: 160, shadow: false },
    subtitle: { font: "Tajawal", weight: 500, size: 42, color: "#c9b8e8", y: 1280 },
    layers: { rain: 0.5, bokeh: 0.5, vignette: 0.7, grain: 0.25 },
    grade: "cold",
    gradeAmount: 0.45,
    textAboveLayers: true
  },
  {
    id: "silver-history",
    category: "history",
    name: "\u0627\u0644\u0641\u0636\u0651\u064A \u0627\u0644\u0639\u0631\u064A\u0642",
    sample: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u0646\u062F\u0644\u0633",
    paletteId: "slate",
    title: { font: "Amiri", weight: 700, size: 150, effect: "silver", y: 150, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 46, color: "#d9dde3", y: 1250 },
    layers: { clouds: 0.4, spotlight: 0.5, grain: 0.3, frame: 0.6 },
    grade: "bleach",
    gradeAmount: 0.5
  },
  {
    id: "double-kids",
    category: "kids",
    name: "\u0627\u0644\u0645\u063A\u0627\u0645\u0631 \u0627\u0644\u0635\u063A\u064A\u0631",
    sample: "\u0631\u062D\u0644\u0629 \u0625\u0644\u0649 \u0627\u0644\u0642\u0645\u0631",
    customPalette: { name: "\u0644\u064A\u0644 \u0645\u0631\u062D", type: "radial", colors: ["#24307a", "#4a63d6", "#141b4d"] },
    title: { font: "Lalezar", weight: 400, size: 150, color: "#ffe04a", strokeColor: "#c2410c", color2: "#ffffff", strokeWidth: 6, effect: "double", y: 120, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 44, color: "#ffffff", y: 1290 },
    layers: { bokeh: 0.45, flare: 0.4 },
    textAboveLayers: true
  },
  // ── الإصدار 6: خطوط جديدة + زخارف + مؤثرات ──
  {
    id: "gilded-quran",
    category: "religious",
    name: "\u0627\u0644\u0645\u0630\u0647\u0651\u0628",
    sample: "\u0631\u064A\u0627\u0636 \u0627\u0644\u0635\u0627\u0644\u062D\u064A\u0646",
    customPalette: { name: "\u0623\u062E\u0636\u0631 \u0645\u0644\u0643\u064A", type: "radial", colors: ["#0b2a20", "#14513d", "#04140e"] },
    title: { font: "Amiri Quran", weight: 400, size: 128, effect: "gold", y: 210, shadow: true },
    subtitle: { font: "Scheherazade New", weight: 700, size: 50, color: "#e8d9a8", y: 1180 },
    shapes: [
      { kind: "ornateFrame", x: 500, y: 750, width: 840, height: 1340, stroke: "#d4af6a", strokeWidth: 3, fill: "#d4af6a" },
      { kind: "starDivider", x: 500, y: 430, width: 520, height: 56 },
      { kind: "rosette", x: 500, y: 800, width: 380, height: 380, opacity: 0.35, behind: true }
    ],
    layers: { islamic: 0.18, vignette: 0.6, grain: 0.2 },
    grade: "warm",
    gradeAmount: 0.3
  },
  {
    id: "mihrab-gold",
    category: "religious",
    name: "\u0623\u0646\u0648\u0627\u0631 \u0627\u0644\u0645\u062D\u0631\u0627\u0628",
    sample: "\u0623\u0646\u0648\u0627\u0631 \u0627\u0644\u0647\u062F\u0649",
    paletteId: "moss",
    title: { font: "Reem Kufi Ink", weight: 400, size: 140, color: "#f5e6b8", effect: "glow", glowColor: "#d4af6a", y: 140, shadow: false },
    subtitle: { font: "El Messiri", weight: 700, size: 44, color: "#e9dcb8", y: 1290 },
    shapes: [
      { kind: "mihrabFrame", x: 500, y: 820, width: 620, height: 900, strokeWidth: 5 },
      { kind: "star8", x: 500, y: 400, width: 90, height: 90 }
    ],
    layers: { rays: 0.45, islamic: 0.18, vignette: 0.6 }
  },
  {
    id: "nastaliq-poetry",
    category: "poetry",
    name: "\u062F\u064A\u0648\u0627\u0646 \u0627\u0644\u0646\u0633\u062A\u0639\u0644\u064A\u0642",
    sample: "\u0642\u0635\u0627\u0626\u062F \u0627\u0644\u062D\u0646\u064A\u0646",
    paletteId: "night-violet",
    title: { font: "Noto Nastaliq Urdu", weight: 700, size: 104, color: "#f3e6c8", effect: "glow", glowColor: "#c9a2ff", y: 200, shadow: false, lineHeight: 1.6 },
    subtitle: { font: "Markazi Text", weight: 400, size: 48, color: "#d9cfe8", y: 1280 },
    shapes: [
      { kind: "flourish", x: 500, y: 520, width: 520, height: 90, fill: "#f3e6c8", stroke: "#f3e6c8" },
      { kind: "crescent", x: 770, y: 1e3, width: 220, height: 220, fill: "#f3e6c8", opacity: 0.85, rotation: -30 }
    ],
    layers: { stars: 0.8, groundfog: 0.4, vignette: 0.6 },
    textAboveLayers: true
  },
  {
    id: "poetry-night",
    category: "poetry",
    name: "\u0647\u0644\u0627\u0644 \u0627\u0644\u063A\u0631\u0628\u0629",
    sample: "\u0642\u0635\u0627\u0626\u062F \u0627\u0644\u063A\u0631\u0628\u0629",
    paletteId: "night-dunes",
    title: { font: "Gulzar", weight: 400, size: 128, color: "#f0dfb5", effect: "none", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 46, color: "#e2d2ad", y: 1290 },
    shapes: [
      { kind: "crescent", x: 300, y: 320, width: 200, height: 200, fill: "#f0dfb5", rotation: 20 },
      { kind: "flourish", x: 500, y: 830, width: 460, height: 80, fill: "#f0dfb5", stroke: "#f0dfb5" }
    ],
    layers: { stars: 0.8, groundfog: 0.5, vignette: 0.5 },
    textAboveLayers: true
  },
  {
    id: "lightning-horror",
    category: "horror",
    name: "\u0644\u064A\u0644\u0629 \u0627\u0644\u0639\u0627\u0635\u0641\u0629",
    sample: "\u0644\u064A\u0644\u0629 \u0627\u0644\u0639\u0627\u0635\u0641\u0629",
    paletteId: "ink-night",
    title: { font: "Blaka", weight: 400, size: 170, color: "#e6e9f5", effect: "glow", glowColor: "#7f9cff", y: 130, shadow: false },
    subtitle: { font: "Changa", weight: 700, size: 42, color: "#b8c2e0", y: 1290 },
    layers: { lightning: 0.9, rain: 0.6, vignette: 0.8, groundfog: 0.4 },
    grade: "cold",
    gradeAmount: 0.5,
    textAboveLayers: true
  },
  {
    id: "jomhuria-poster",
    category: "novel",
    name: "\u0627\u0644\u0645\u0637\u0627\u0631\u062F\u0629",
    sample: "\u0627\u0644\u0645\u0637\u0627\u0631\u062F\u0629",
    paletteId: "burgundy",
    title: { font: "Jomhuria", weight: 400, size: 240, color: "#f4efe6", color2: "#2a0508", effect: "extrude", y: 90, shadow: false, lineHeight: 0.95 },
    subtitle: { font: "Changa", weight: 700, size: 44, color: "#f0d6d6", y: 1290 },
    layers: { spotlight: 0.6, grain: 0.35, cracked: 0.4 },
    grade: "crimson",
    gradeAmount: 0.5,
    textAboveLayers: true
  },
  {
    id: "neon-scifi",
    category: "novel",
    name: "\u0645\u062F\u0627\u0631 \u0627\u0644\u0635\u0641\u0631",
    sample: "\u0645\u062F\u0627\u0631 \u0627\u0644\u0635\u0641\u0631",
    paletteId: "steel-blue",
    title: { font: "Changa", weight: 800, size: 140, color: "#eafcff", glowColor: "#00e5ff", effect: "neon", y: 150, shadow: false },
    subtitle: { font: "Readex Pro", weight: 400, size: 42, color: "#bfe9f2", y: 1290 },
    shapes: [{ kind: "ring", x: 500, y: 820, width: 520, height: 520, stroke: "#00e5ff", strokeWidth: 3, opacity: 0.7 }],
    layers: { stars: 0.6, glitch: 0.35, scanlines: 0.3, flare: 0.35 },
    grade: "tealOrange",
    gradeAmount: 0.4,
    textAboveLayers: true
  },
  {
    id: "brush-title",
    category: "novel",
    name: "\u0636\u0631\u0628\u0629 \u0627\u0644\u0641\u0631\u0634\u0627\u0629",
    sample: "\u0635\u0631\u062E\u0629 \u0627\u0644\u0635\u0645\u062A",
    paletteId: "charcoal-gold",
    title: { font: "Lalezar", weight: 400, size: 120, color: "#ffffff", effect: "none", y: 175, shadow: true },
    subtitle: { font: "Tajawal", weight: 700, size: 42, color: "#e8e2d8", y: 1290 },
    shapes: [{ kind: "brush", x: 500, y: 255, width: 860, height: 220, fill: "#8a1c1c" }],
    layers: { grunge: 0.45, vignette: 0.7, grain: 0.3 }
  },
  {
    id: "fire-epic",
    category: "history",
    name: "\u0646\u0627\u0631 \u0627\u0644\u0641\u062A\u0648\u062D",
    sample: "\u0646\u0627\u0631 \u0627\u0644\u0641\u062A\u0648\u062D",
    paletteId: "rust",
    title: { font: "Rakkas", weight: 400, size: 170, color: "#ffd27a", color2: "#5a1a00", effect: "extrude", y: 120, shadow: false },
    subtitle: { font: "El Messiri", weight: 700, size: 46, color: "#ffe2b5", y: 1280 },
    layers: { flames: 0.7, embers: 0.7, vignette: 0.7, smoke: 0.3 },
    grade: "warm",
    gradeAmount: 0.5,
    textAboveLayers: true
  },
  {
    id: "old-manuscript",
    category: "history",
    name: "\u0627\u0644\u0645\u062E\u0637\u0648\u0637\u0629",
    sample: "\u0627\u0644\u0645\u062E\u0637\u0648\u0637\u0629",
    customPalette: { name: "\u0631\u0642 \u0642\u062F\u064A\u0645", type: "radial", colors: ["#c9a974", "#e3cc9a", "#7a5a30"] },
    title: { font: "Aref Ruqaa Ink", weight: 700, size: 150, color: "#3a2410", effect: "none", y: 220, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 48, color: "#4a3018", y: 1200, shadow: false },
    shapes: [
      { kind: "doubleFrame", x: 500, y: 750, width: 840, height: 1340, stroke: "#5a3a18", strokeWidth: 3 },
      { kind: "divider", x: 500, y: 460, width: 480, height: 36, fill: "#5a3a18", stroke: "#5a3a18" },
      { kind: "corner", x: 165, y: 165, width: 150, height: 150, fill: "#5a3a18", stroke: "#5a3a18", rotation: 0 },
      { kind: "corner", x: 835, y: 165, width: 150, height: 150, fill: "#5a3a18", stroke: "#5a3a18", rotation: 90 },
      { kind: "corner", x: 835, y: 1335, width: 150, height: 150, fill: "#5a3a18", stroke: "#5a3a18", rotation: 180 },
      { kind: "corner", x: 165, y: 1335, width: 150, height: 150, fill: "#5a3a18", stroke: "#5a3a18", rotation: 270 }
    ],
    layers: { oldpaper: 0.7, stains: 0.5, burnt: 0.5 }
  },
  {
    id: "qahiri-heritage",
    category: "history",
    name: "\u062A\u0631\u0627\u062B \u0627\u0644\u0623\u0645\u0629",
    sample: "\u062A\u0631\u0627\u062B \u0627\u0644\u0623\u0645\u0629",
    paletteId: "old-copper",
    title: { font: "Qahiri", weight: 400, size: 150, effect: "gold", y: 200, shadow: true },
    subtitle: { font: "El Messiri", weight: 400, size: 46, color: "#ead8b0", y: 1240 },
    shapes: [
      { kind: "ornateFrame", x: 500, y: 750, width: 840, height: 1340, stroke: "#d4af6a", fill: "#d4af6a", strokeWidth: 3 },
      { kind: "starDivider", x: 500, y: 430, width: 500, height: 56 }
    ],
    layers: { concrete: 0.3, vignette: 0.6, sparkles: 0.3 }
  },
  {
    id: "kufi-modern",
    category: "essay",
    name: "\u0643\u062A\u0644\u0629 \u062D\u0645\u0631\u0627\u0621",
    sample: "\u0627\u0644\u062E\u0637 \u0627\u0644\u062D\u062F\u064A\u062B",
    paletteId: "slate",
    title: { font: "Kufam", weight: 900, size: 120, color: "#ffffff", effect: "none", y: 200, shadow: true },
    subtitle: { font: "Readex Pro", weight: 400, size: 40, color: "#d6d9dd", y: 520 },
    shapes: [
      { kind: "rect", x: 500, y: 300, width: 1e3, height: 380, fill: "#b3121f", behind: true },
      { kind: "line", x: 500, y: 600, width: 260, height: 20, stroke: "#ffffff", strokeWidth: 4 }
    ],
    layers: { grain: 0.25, halftone: 0.2 }
  },
  {
    id: "halftone-pop",
    category: "essay",
    name: "\u0628\u0648\u0628 \u0622\u0631\u062A",
    sample: "\u062C\u062F\u0644",
    customPalette: { name: "\u0623\u0635\u0641\u0631", type: "linear", colors: ["#f2c230", "#ffe066", "#d99a00"] },
    title: { font: "Lalezar", weight: 400, size: 220, color: "#111111", effect: "none", y: 180, shadow: false },
    subtitle: { font: "Cairo", weight: 900, size: 46, color: "#111111", y: 1290, shadow: false },
    shapes: [{ kind: "circle", x: 500, y: 780, width: 640, height: 640, fill: "#e63946", behind: true }],
    layers: { halftone: 0.35, grain: 0.2 }
  },
  {
    id: "gold-seal-self",
    category: "selfdev",
    name: "\u0627\u0644\u062E\u062A\u0645 \u0627\u0644\u0630\u0647\u0628\u064A",
    sample: "\u0642\u0648\u0627\u0639\u062F \u0627\u0644\u0646\u062C\u0627\u062D",
    paletteId: "ink-night",
    title: { font: "Noto Kufi Arabic", weight: 900, size: 130, color: "#ffffff", color2: "#d4af6a", effect: "gradient", y: 180, shadow: true },
    subtitle: { font: "Noto Kufi Arabic", weight: 400, size: 40, color: "#cfc6b4", y: 1300 },
    shapes: [
      { kind: "line", x: 500, y: 500, width: 200, height: 20, stroke: "#d4af6a", strokeWidth: 5 },
      { kind: "seal", x: 790, y: 1120, width: 240, height: 240, fill: "#d4af6a" }
    ],
    layers: { sunburst: 0.35, grain: 0.2 },
    grade: "warm",
    gradeAmount: 0.3
  },
  {
    id: "business-band",
    category: "selfdev",
    name: "\u0627\u0644\u0634\u0631\u064A\u0637 \u0627\u0644\u0623\u0646\u064A\u0642",
    sample: "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0648\u0642\u062A",
    customPalette: { name: "\u0643\u062D\u0644\u064A", type: "linear", colors: ["#0f2a44", "#1d4f7a", "#071624"] },
    title: { font: "IBM Plex Sans Arabic", weight: 700, size: 130, color: "#ffffff", effect: "none", y: 200, shadow: true },
    subtitle: { font: "IBM Plex Sans Arabic", weight: 700, size: 44, color: "#0f2a44", y: 1255, shadow: false },
    shapes: [{ kind: "rect", x: 500, y: 1290, width: 1e3, height: 170, fill: "#d4af6a" }],
    layers: { lines: 0.25, grid: 0.2 }
  },
  {
    id: "ribbon-kids",
    category: "kids",
    name: "\u062D\u0643\u0627\u064A\u0627\u062A \u062C\u062F\u0651\u062A\u064A",
    sample: "\u062D\u0643\u0627\u064A\u0627\u062A \u062C\u062F\u0651\u062A\u064A",
    customPalette: { name: "\u0628\u0631\u062A\u0642\u0627\u0644\u064A \u062F\u0627\u0641\u0626", type: "radial", colors: ["#ff9a5a", "#ffd38a", "#e0603a"] },
    title: { font: "Lemonada", weight: 700, size: 100, color: "#ffffff", strokeColor: "#7a2e10", strokeWidth: 7, effect: "outline", y: 175, shadow: true },
    subtitle: { font: "Baloo Bhaijaan 2", weight: 700, size: 46, color: "#ffffff", y: 1290 },
    shapes: [
      { kind: "ribbon", x: 500, y: 250, width: 900, height: 220, fill: "#c2410c" },
      { kind: "star5", x: 140, y: 520, width: 110, height: 110, fill: "#fff3b0", rotation: -12 },
      { kind: "star5", x: 860, y: 560, width: 80, height: 80, fill: "#fff3b0", rotation: 15 }
    ],
    layers: { sparkles: 0.5 },
    textAboveLayers: true
  },
  {
    id: "marhey-kids",
    category: "kids",
    name: "\u0627\u0644\u0623\u0631\u0646\u0628 \u0627\u0644\u0634\u062C\u0627\u0639",
    sample: "\u0627\u0644\u0623\u0631\u0646\u0628 \u0627\u0644\u0634\u062C\u0627\u0639",
    customPalette: { name: "\u0628\u0646\u0641\u0633\u062C\u064A \u0645\u0631\u062D", type: "radial", colors: ["#5b3fd0", "#9b8cff", "#2c1e7a"] },
    title: { font: "Marhey", weight: 700, size: 130, color: "#fff27a", strokeColor: "#3a1fa0", color2: "#ffffff", strokeWidth: 6, effect: "double", y: 130, shadow: true },
    subtitle: { font: "Baloo Bhaijaan 2", weight: 700, size: 44, color: "#ffffff", y: 1290 },
    layers: { stars: 0.6, bokeh: 0.4 },
    textAboveLayers: true
  },
  // ── الإصدار 2.3: قوالب على خلفيات جاهزة وأنماط جديدة ──
  {
    id: "scene-mountains",
    category: "novel",
    name: "\u062C\u0628\u0627\u0644 \u0627\u0644\u063A\u0631\u0648\u0628",
    sample: "\u0627\u0644\u0637\u0631\u064A\u0642 \u0625\u0644\u0649 \u0627\u0644\u0642\u0645\u0629",
    paletteId: "crimson-dusk",
    background: { scene: "mountains", dim: 0.1 },
    title: { font: "El Messiri", weight: 700, size: 130, color: "#fff3e0", effect: "none", y: 150, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 44, color: "#ffe2c4", y: 1300 },
    layers: { grain: 0.2, flare: 0.35 }
  },
  {
    id: "scene-dunes",
    category: "poetry",
    name: "\u0643\u062B\u0628\u0627\u0646 \u0627\u0644\u0642\u0645\u0631",
    sample: "\u0644\u064A\u0627\u0644\u064A \u0627\u0644\u0635\u062D\u0631\u0627\u0621",
    paletteId: "night-dunes",
    background: { scene: "dunes", dim: 0.05 },
    title: { font: "Aref Ruqaa", weight: 700, size: 140, color: "#f3ead2", effect: "glow", glowColor: "#c9b98a", y: 470, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 46, color: "#e6dcc0", y: 1300 },
    shapes: [{ kind: "flourish", x: 500, y: 700, width: 440, height: 70, fill: "#f3ead2", stroke: "#f3ead2", opacity: 0.85 }],
    layers: { grain: 0.2 },
    textAboveLayers: true
  },
  {
    id: "scene-city",
    category: "novel",
    name: "\u0623\u0636\u0648\u0627\u0621 \u0627\u0644\u0645\u062F\u064A\u0646\u0629",
    sample: "\u0645\u062F\u064A\u0646\u0629 \u0644\u0627 \u062A\u0646\u0627\u0645",
    paletteId: "ink-blue",
    background: { scene: "city", dim: 0.1 },
    title: { font: "Changa", weight: 800, size: 140, color: "#ffffff", glowColor: "#ff7a3d", effect: "neon", y: 140, shadow: false },
    subtitle: { font: "Readex Pro", weight: 400, size: 42, color: "#ffd9b8", y: 520 },
    layers: { rain: 0.4, bokeh: 0.35, grain: 0.2 },
    textAboveLayers: true
  },
  {
    id: "scene-sea",
    category: "novel",
    name: "\u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0647\u0627\u0626\u062C",
    sample: "\u0631\u062D\u0644\u0629 \u0627\u0644\u0633\u0641\u064A\u0646\u0629",
    paletteId: "steel-blue",
    background: { scene: "sea", dim: 0.1 },
    title: { font: "Lalezar", weight: 400, size: 150, color: "#e9f2f7", color2: "#0b1621", effect: "extrude", y: 150, shadow: false },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#d6e4ee", y: 1300 },
    layers: { lightning: 0.6, rain: 0.5, vignette: 0.6 },
    grade: "cold",
    gradeAmount: 0.4,
    textAboveLayers: true
  },
  {
    id: "scene-forest",
    category: "horror",
    name: "\u0627\u0644\u063A\u0627\u0628\u0629 \u0627\u0644\u0635\u0627\u0645\u062A\u0629",
    sample: "\u0627\u0644\u063A\u0627\u0628\u0629 \u0627\u0644\u0635\u0627\u0645\u062A\u0629",
    paletteId: "smoke-gray",
    background: { scene: "forest", dim: 0.2 },
    title: { font: "Blaka", weight: 400, size: 160, color: "#1a2422", effect: "none", y: 140, shadow: false },
    subtitle: { font: "Tajawal", weight: 700, size: 42, color: "#1a2422", y: 1320, shadow: false },
    layers: { groundfog: 0.6, grain: 0.35, vignette: 0.5 },
    grade: "noir",
    gradeAmount: 0.4
  },
  {
    id: "scene-galaxy",
    category: "novel",
    name: "\u0627\u0644\u0645\u062C\u0631\u0651\u0629",
    sample: "\u0645\u0627 \u0648\u0631\u0627\u0621 \u0627\u0644\u0646\u062C\u0648\u0645",
    paletteId: "night-violet",
    background: { scene: "galaxy", dim: 0 },
    title: { font: "Kufam", weight: 900, size: 140, color: "#ffffff", color2: "#b49bff", effect: "gradient", y: 160, shadow: true },
    subtitle: { font: "Readex Pro", weight: 400, size: 42, color: "#d6ccff", y: 1300 },
    shapes: [{ kind: "ring", x: 500, y: 760, width: 560, height: 560, stroke: "#b49bff", strokeWidth: 2, opacity: 0.6 }],
    layers: { sparkles: 0.4, flare: 0.3 },
    textAboveLayers: true
  },
  {
    id: "scene-mosques",
    category: "religious",
    name: "\u0645\u0622\u0630\u0646 \u0627\u0644\u063A\u0631\u0648\u0628",
    sample: "\u0646\u0641\u062D\u0627\u062A \u0625\u064A\u0645\u0627\u0646\u064A\u0629",
    paletteId: "desert-gold",
    background: { scene: "mosques", dim: 0.05 },
    title: { font: "Aref Ruqaa", weight: 700, size: 140, effect: "gold", y: 150, shadow: true },
    subtitle: { font: "Scheherazade New", weight: 700, size: 50, color: "#fff1d6", y: 470 },
    shapes: [{ kind: "starDivider", x: 500, y: 420, width: 420, height: 50, fill: "#f0d27a", stroke: "#f0d27a" }],
    layers: { rays: 0.3, grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "scene-oldcity",
    category: "history",
    name: "\u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0627\u0644\u0642\u062F\u064A\u0645\u0629",
    sample: "\u0623\u0633\u0648\u0627\u0631 \u062F\u0645\u0634\u0642",
    paletteId: "royal-navy",
    background: { scene: "oldcity", dim: 0.05 },
    title: { font: "Qahiri", weight: 400, size: 150, color: "#efe3c3", effect: "engraved", y: 1060, shadow: false },
    subtitle: { font: "Amiri", weight: 700, size: 46, color: "#efe3c3", y: 1290 },
    layers: { stars: 0.4, grain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "scene-marble",
    category: "essay",
    name: "\u0627\u0644\u0631\u062E\u0627\u0645 \u0627\u0644\u0623\u0633\u0648\u062F",
    sample: "\u0641\u0644\u0633\u0641\u0629 \u0627\u0644\u062C\u0645\u0627\u0644",
    paletteId: "charcoal-gold",
    background: { scene: "marble", dim: 0 },
    title: { font: "Noto Kufi Arabic", weight: 900, size: 120, effect: "gold", y: 230, shadow: true },
    subtitle: { font: "Noto Kufi Arabic", weight: 400, size: 40, color: "#d8d2c4", y: 1300 },
    shapes: [
      { kind: "doubleFrame", x: 500, y: 750, width: 860, height: 1360, stroke: "#d4af6a", strokeWidth: 2 },
      { kind: "line", x: 500, y: 480, width: 220, height: 20, stroke: "#d4af6a", strokeWidth: 3 }
    ],
    layers: { vignette: 0.4 }
  },
  {
    id: "scene-goldmarble",
    category: "selfdev",
    name: "\u0631\u062E\u0627\u0645 \u0641\u0627\u062E\u0631",
    sample: "\u0639\u0627\u062F\u0627\u062A \u0627\u0644\u0623\u062B\u0631\u064A\u0627\u0621",
    paletteId: "ivory",
    background: { scene: "goldMarble", dim: 0 },
    title: { font: "Mada", weight: 900, size: 140, color: "#1a1714", effect: "none", y: 220, shadow: false },
    subtitle: { font: "Mada", weight: 400, size: 44, color: "#4a453e", y: 1300, shadow: false },
    shapes: [{ kind: "rect", x: 500, y: 520, width: 160, height: 10, fill: "#b8914a" }],
    layers: {}
  },
  {
    id: "scene-wood",
    category: "history",
    name: "\u0627\u0644\u062E\u0634\u0628 \u0627\u0644\u0639\u062A\u064A\u0642",
    sample: "\u062D\u0643\u0627\u064A\u0627\u062A \u0627\u0644\u0623\u062C\u062F\u0627\u062F",
    paletteId: "coffee",
    background: { scene: "wood", dim: 0.1 },
    title: { font: "Aref Ruqaa Ink", weight: 700, size: 140, color: "#f2dcb0", effect: "engraved", y: 200, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 48, color: "#e8cfa0", y: 1260 },
    shapes: [{ kind: "scroll", x: 500, y: 290, width: 860, height: 230, fill: "#c9a974", stroke: "#5a3a18", strokeWidth: 3 }],
    layers: { vignette: 0.6, grain: 0.25 }
  },
  {
    id: "scene-leather",
    category: "religious",
    name: "\u0627\u0644\u062C\u0644\u062F \u0627\u0644\u0645\u0630\u0647\u0651\u0628",
    sample: "\u0635\u062D\u064A\u062D \u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B",
    paletteId: "burnt-clay",
    background: { scene: "leather", dim: 0 },
    title: { font: "Amiri Quran", weight: 400, size: 130, effect: "gold", y: 260, shadow: true },
    subtitle: { font: "Amiri", weight: 700, size: 48, color: "#e8c58a", y: 1220 },
    shapes: [
      { kind: "rosette", x: 500, y: 760, width: 360, height: 360, stroke: "#d4af6a", strokeWidth: 4 },
      { kind: "corner", x: 140, y: 140, width: 120, height: 120, fill: "#d4af6a", stroke: "#d4af6a", rotation: 0 },
      { kind: "corner", x: 860, y: 140, width: 120, height: 120, fill: "#d4af6a", stroke: "#d4af6a", rotation: 90 },
      { kind: "corner", x: 860, y: 1360, width: 120, height: 120, fill: "#d4af6a", stroke: "#d4af6a", rotation: 180 },
      { kind: "corner", x: 140, y: 1360, width: 120, height: 120, fill: "#d4af6a", stroke: "#d4af6a", rotation: 270 }
    ],
    layers: {}
  },
  {
    id: "scene-tiles",
    category: "religious",
    name: "\u0627\u0644\u0628\u0644\u0627\u0637 \u0627\u0644\u0623\u0646\u062F\u0644\u0633\u064A",
    sample: "\u0623\u064A\u0627\u0645 \u0627\u0644\u0623\u0646\u062F\u0644\u0633",
    paletteId: "teal-depth",
    background: { scene: "tiles", dim: 0.35 },
    title: { font: "Reem Kufi", weight: 700, size: 130, color: "#ffffff", effect: "none", bg: "box", bgColor: "#0d3b4a", bgOpacity: 0.92, bgPadding: 30, bgRadius: 6, y: 250, shadow: false },
    subtitle: { font: "El Messiri", weight: 700, size: 46, color: "#ffffff", bg: "box", bgColor: "#9c2f2f", bgOpacity: 1, bgPadding: 14, y: 520 },
    layers: { vignette: 0.5 }
  },
  {
    id: "scene-hex",
    category: "selfdev",
    name: "\u0627\u0644\u0634\u0628\u0643\u0629 \u0627\u0644\u0630\u0643\u064A\u0629",
    sample: "\u0639\u0642\u0644\u064A\u0629 \u0627\u0644\u062A\u0642\u0646\u064A\u0629",
    paletteId: "midnight-teal",
    background: { scene: "hexagons", dim: 0 },
    title: { font: "IBM Plex Sans Arabic", weight: 700, size: 130, color: "#ffffff", glowColor: "#4fd1ff", effect: "glow", y: 200, shadow: false },
    subtitle: { font: "IBM Plex Sans Arabic", weight: 400, size: 40, color: "#a8d8ea", y: 1300 },
    layers: { scanlines: 0.2, grain: 0.15 }
  },
  {
    id: "scene-watercolor",
    category: "kids",
    name: "\u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u0645\u0627\u0626\u064A\u0629",
    sample: "\u0641\u0631\u0627\u0634\u0629 \u0641\u064A \u0627\u0644\u062D\u062F\u064A\u0642\u0629",
    paletteId: "ivory",
    background: { scene: "watercolor", dim: 0 },
    title: { font: "Lemonada", weight: 700, size: 110, color: "#5a2a6e", effect: "none", y: 200, shadow: false },
    subtitle: { font: "Baloo Bhaijaan 2", weight: 700, size: 46, color: "#5a2a6e", y: 1300, shadow: false },
    shapes: [{ kind: "flower", x: 820, y: 1120, width: 150, height: 150, fill: "#e46a8a", opacity: 0.9 }],
    layers: {}
  },
  {
    id: "scene-mesh",
    category: "selfdev",
    name: "\u0627\u0644\u062A\u062F\u0631\u0651\u062C \u0627\u0644\u0639\u0635\u0631\u064A",
    sample: "\u0627\u0628\u062F\u0623 \u0628\u0646\u0641\u0633\u0643",
    paletteId: "plum",
    background: { scene: "mesh", dim: 0 },
    title: { font: "Readex Pro", weight: 700, size: 150, color: "#ffffff", effect: "none", y: 220, shadow: true },
    subtitle: { font: "Readex Pro", weight: 400, size: 44, color: "#ffffff", y: 1300 },
    shapes: [{ kind: "roundFrame", x: 500, y: 330, width: 820, height: 330, stroke: "#ffffff", strokeWidth: 3, opacity: 0.7 }],
    layers: { grain: 0.2 }
  },
  {
    id: "scene-waves",
    category: "essay",
    name: "\u0627\u0644\u0623\u0645\u0648\u0627\u062C \u0627\u0644\u0630\u0647\u0628\u064A\u0629",
    sample: "\u062A\u0623\u0645\u0644\u0627\u062A \u0628\u062D\u0631\u064A\u0629",
    paletteId: "sapphire",
    background: { scene: "abstractWaves", dim: 0 },
    title: { font: "Markazi Text", weight: 700, size: 150, color: "#f0dfb5", effect: "none", y: 200, shadow: true },
    subtitle: { font: "Markazi Text", weight: 400, size: 50, color: "#d9c58c", y: 470 },
    layers: { grain: 0.15 }
  },
  {
    id: "scene-velvet",
    category: "poetry",
    name: "\u0627\u0644\u0645\u062E\u0645\u0644 \u0627\u0644\u0623\u062D\u0645\u0631",
    sample: "\u0631\u0633\u0627\u0626\u0644 \u0627\u0644\u062D\u0628",
    paletteId: "ruby",
    background: { scene: "velvet", dim: 0 },
    title: { font: "Noto Nastaliq Urdu", weight: 700, size: 104, effect: "gold", y: 300, shadow: true, lineHeight: 1.6 },
    subtitle: { font: "Markazi Text", weight: 400, size: 48, color: "#f0d6c0", y: 1290 },
    shapes: [
      { kind: "heart", x: 500, y: 820, width: 160, height: 150, fill: "#d4af6a", opacity: 0.85 },
      { kind: "flourish", x: 500, y: 650, width: 420, height: 70, fill: "#d4af6a", stroke: "#d4af6a" }
    ],
    layers: { sparkles: 0.35, vignette: 0.5 }
  },
  {
    id: "spot-royal",
    category: "history",
    name: "\u0627\u0644\u0625\u0636\u0627\u0621\u0629 \u0627\u0644\u0645\u0644\u0643\u064A\u0629",
    sample: "\u0633\u064A\u0631\u0629 \u0627\u0644\u0633\u0644\u0627\u0637\u064A\u0646",
    paletteId: "royal-navy",
    title: { font: "Amiri", weight: 700, size: 150, effect: "silver", y: 170, shadow: true },
    subtitle: { font: "El Messiri", weight: 400, size: 46, color: "#c9d6ec", y: 1270 },
    shapes: [
      { kind: "ornateFrame", x: 500, y: 750, width: 840, height: 1340, stroke: "#c9d6ec", fill: "#c9d6ec", strokeWidth: 2 },
      { kind: "star8", x: 500, y: 760, width: 140, height: 140, fill: "#c9d6ec", opacity: 0.8 }
    ],
    layers: { rays: 0.35, grain: 0.2 }
  },
  {
    id: "horizon-dawn",
    category: "selfdev",
    name: "\u0641\u062C\u0631 \u062C\u062F\u064A\u062F",
    sample: "\u063A\u062F\u0627\u064B \u0623\u062C\u0645\u0644",
    paletteId: "sunset-pink",
    title: { font: "Marhey", weight: 700, size: 150, color: "#ffffff", effect: "none", y: 230, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 44, color: "#ffe6ee", y: 1300 },
    shapes: [{ kind: "sun", x: 500, y: 920, width: 360, height: 360, fill: "#ffd1a8", opacity: 0.9, behind: true }],
    layers: { sunburst: 0.3, grain: 0.15 }
  },
  // ── الإصدار 2.4: قوالب على الخلفيات الجديدة ──
  {
    id: "scene-library",
    category: "essay",
    name: "\u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0639\u062A\u064A\u0642\u0629",
    sample: "\u0641\u064A \u0635\u062D\u0628\u0629 \u0627\u0644\u0643\u062A\u0628",
    frame: { style: "gold", color: "#d4af6a", width: 5, margin: 34 },
    paletteId: "coffee",
    background: { scene: "library", dim: 0.35 },
    title: { font: "Aref Ruqaa", weight: 700, size: 140, color: "#f0dfb5", effect: "gold", y: 520, shadow: true, bg: "plaque", bgColor: "#120b06", bgStroke: "#d4af6a", bgOpacity: 0.85, bgPadding: 34 },
    subtitle: { font: "Amiri", weight: 400, size: 46, color: "#e6c98a", y: 1300 },
    layers: { grain: 0.3, vignette: 0.5 },
    textAboveLayers: true
  },
  {
    id: "scene-candle",
    category: "poetry",
    name: "\u0636\u0648\u0621 \u0627\u0644\u0634\u0645\u0639\u0629",
    sample: "\u062E\u0648\u0627\u0637\u0631 \u0627\u0644\u0644\u064A\u0644",
    paletteId: "amber",
    background: { scene: "candle", dim: 0 },
    title: { font: "Noto Nastaliq Urdu", weight: 700, size: 120, color: "#ffe2a8", effect: "glow", glowColor: "#ff9a3a", y: 170, shadow: false },
    subtitle: { font: "Tajawal", weight: 400, size: 40, color: "#c9a77a", y: 1360 },
    layers: { grain: 0.25, embers: 0.3 },
    textAboveLayers: true
  },
  {
    id: "scene-ruins",
    category: "history",
    name: "\u0623\u0637\u0644\u0627\u0644 \u0627\u0644\u062D\u0636\u0627\u0631\u0629",
    sample: "\u0645\u0645\u0627\u0644\u0643 \u0645\u0646\u0633\u064A\u0629",
    paletteId: "burnt-clay",
    background: { scene: "ruins", dim: 0.05 },
    title: { font: "Reem Kufi", weight: 700, size: 140, color: "#fff0d8", color2: "#3a1a0e", effect: "extrude", y: 1e3, shadow: false },
    subtitle: { font: "Cairo", weight: 600, size: 42, color: "#ffd9b0", y: 1320 },
    layers: { dust: 0.5, grain: 0.3, rays: 0.3 },
    textAboveLayers: true
  },
  {
    id: "scene-oasis",
    category: "novel",
    name: "\u0648\u0627\u062D\u0629 \u0627\u0644\u063A\u0631\u0648\u0628",
    sample: "\u0633\u0631\u0651 \u0627\u0644\u0648\u0627\u062D\u0629",
    paletteId: "desert-gold",
    background: { scene: "oasis", dim: 0.05 },
    title: { font: "Lalezar", weight: 400, size: 150, color: "#fff2d6", effect: "none", y: 140, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 42, color: "#ffe0b0", y: 1340 },
    layers: { grain: 0.2, flare: 0.3 }
  },
  {
    id: "scene-snow",
    category: "novel",
    name: "\u0642\u0645\u0645 \u0627\u0644\u062B\u0644\u062C",
    sample: "\u0634\u062A\u0627\u0621 \u0637\u0648\u064A\u0644",
    paletteId: "arctic",
    background: { scene: "snowpeaks", dim: 0.05 },
    title: { font: "El Messiri", weight: 700, size: 140, color: "#ffffff", effect: "silver", y: 140, shadow: true },
    subtitle: { font: "Readex Pro", weight: 400, size: 40, color: "#1a2a40", y: 1350, shadow: false },
    layers: { snow: 0.5, grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "scene-sunrise",
    category: "selfdev",
    name: "\u0641\u062C\u0631 \u062C\u062F\u064A\u062F",
    sample: "\u0627\u0628\u062F\u0623 \u0645\u0646 \u062C\u062F\u064A\u062F",
    paletteId: "sunset-pink",
    background: { scene: "seaSunrise", dim: 0 },
    title: { font: "Cairo", weight: 800, size: 150, color: "#ffffff", effect: "none", y: 170, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 44, color: "#ffe6cc", y: 470 },
    layers: { flare: 0.45, grain: 0.15 }
  },
  {
    id: "scene-rainwindow",
    category: "poetry",
    name: "\u062E\u0644\u0641 \u0627\u0644\u0646\u0627\u0641\u0630\u0629",
    sample: "\u0645\u0637\u0631\u064C \u0648\u062D\u0646\u064A\u0646",
    paletteId: "ink-blue",
    background: { scene: "rainyWindow", dim: 0.1 },
    title: { font: "Aref Ruqaa", weight: 700, size: 145, color: "#f0f4ff", effect: "glow", glowColor: "#7aa8ff", y: 560, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 44, color: "#c8d4ee", y: 1320 },
    layers: { rain: 0.35, grain: 0.2 },
    textAboveLayers: true
  },
  {
    id: "scene-fog",
    category: "horror",
    name: "\u0637\u0631\u064A\u0642 \u0627\u0644\u0636\u0628\u0627\u0628",
    sample: "\u0644\u0627 \u0639\u0648\u062F\u0629",
    paletteId: "smoke-gray",
    background: { scene: "foggyRoad", dim: 0.1 },
    title: { font: "Blaka", weight: 400, size: 170, color: "#e8e8e8", effect: "none", y: 130, shadow: true },
    subtitle: { font: "Tajawal", weight: 700, size: 40, color: "#d0d0d0", y: 1350 },
    layers: { groundfog: 0.7, grain: 0.4, scratches: 0.3, vignette: 0.6 },
    grade: "noir",
    gradeAmount: 0.5,
    textAboveLayers: true
  },
  {
    id: "scene-lanterns",
    category: "religious",
    name: "\u0644\u064A\u0627\u0644\u064A \u0631\u0645\u0636\u0627\u0646",
    sample: "\u0631\u0645\u0636\u0627\u0646\u064A\u0627\u062A",
    paletteId: "night-violet",
    background: { scene: "lanterns", dim: 0 },
    title: { font: "Aref Ruqaa", weight: 700, size: 150, color: "#f6d58a", effect: "gold", y: 820, shadow: true },
    subtitle: { font: "Amiri", weight: 700, size: 44, color: "#e6d6ff", y: 1320 },
    shapes: [{ kind: "flourish", x: 500, y: 1040, width: 420, height: 64, fill: "#f6d58a", stroke: "#f6d58a", opacity: 0.85 }],
    layers: { sparkles: 0.4, grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "scene-arabesque",
    category: "religious",
    name: "\u0632\u062E\u0631\u0641\u0629 \u0623\u0631\u0627\u0628\u064A\u0633\u0643",
    sample: "\u0623\u0635\u0648\u0644 \u0627\u0644\u0641\u0642\u0647",
    frame: { style: "islamic", color: "#d4af6a", width: 5, margin: 30 },
    paletteId: "emerald-night",
    background: { scene: "arabesque", dim: 0.1 },
    title: { font: "Amiri", weight: 700, size: 130, color: "#f0dfb5", effect: "gold", y: 560, shadow: true, bg: "plaque", bgColor: "#0d1a1a", bgStroke: "#d4af6a", bgOpacity: 0.95, bgPadding: 40 },
    subtitle: { font: "Amiri", weight: 400, size: 44, color: "#e6c98a", y: 1300 },
    layers: { grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "scene-caravan",
    category: "history",
    name: "\u0627\u0644\u0642\u0627\u0641\u0644\u0629",
    sample: "\u0637\u0631\u064A\u0642 \u0627\u0644\u062D\u0631\u064A\u0631",
    paletteId: "desert-dusk",
    background: { scene: "caravan", dim: 0 },
    title: { font: "Reem Kufi", weight: 700, size: 145, color: "#3a1408", effect: "none", y: 150, shadow: false },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#fff0d0", y: 1340 },
    layers: { dust: 0.4, grain: 0.25 }
  },
  {
    id: "scene-aurora",
    category: "novel",
    name: "\u0627\u0644\u0634\u0641\u0642",
    sample: "\u0623\u0636\u0648\u0627\u0621 \u0627\u0644\u0634\u0645\u0627\u0644",
    paletteId: "midnight-teal",
    background: { scene: "aurora", dim: 0 },
    title: { font: "Changa", weight: 700, size: 145, color: "#d8fff0", effect: "neon", glowColor: "#3affb0", y: 640, shadow: false },
    subtitle: { font: "Readex Pro", weight: 400, size: 40, color: "#b8e8ff", y: 1320 },
    layers: { stars: 0.3, grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "scene-ink",
    category: "essay",
    name: "\u0628\u0642\u0639\u0629 \u062D\u0628\u0631",
    sample: "\u0627\u0644\u0643\u062A\u0627\u0628\u0629",
    frame: { style: "film", color: "#efe6d4", color2: "#0d0b0a", width: 6, margin: 0 },
    paletteId: "ivory",
    background: { scene: "inkSplash", dim: 0 },
    title: { font: "Lalezar", weight: 400, size: 160, color: "#0d0b0a", effect: "none", y: 110, shadow: false },
    subtitle: { font: "Tajawal", weight: 700, size: 44, color: "#0d0b0a", y: 1360, shadow: false },
    layers: { grain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "scene-goldfoil",
    category: "selfdev",
    name: "\u0627\u0644\u0630\u0647\u0628",
    sample: "\u0639\u0642\u0644\u064A\u0629 \u0627\u0644\u062B\u0631\u0627\u0621",
    paletteId: "charcoal-gold",
    background: { scene: "goldFoil", dim: 0.15 },
    title: { font: "Cairo", weight: 900, size: 150, color: "#120c04", effect: "none", y: 560, shadow: false, bg: "box", bgColor: "#f6e6b8", bgOpacity: 0.92, bgPadding: 30, bgRadius: 6 },
    subtitle: { font: "Tajawal", weight: 700, size: 42, color: "#1a1206", y: 1340, shadow: false },
    layers: { sparkles: 0.3 }
  },
  {
    id: "scene-deco",
    category: "novel",
    name: "\u0622\u0631\u062A \u062F\u064A\u0643\u0648",
    sample: "\u063A\u0627\u062A\u0633\u0628\u064A",
    frame: { style: "deco", color: "#d4af6a", width: 4, margin: 36 },
    paletteId: "charcoal-gold",
    background: { scene: "artDeco", dim: 0.1 },
    title: { font: "Reem Kufi", weight: 700, size: 140, color: "#e6c98a", effect: "gold", y: 600, shadow: true },
    subtitle: { font: "Tajawal", weight: 400, size: 40, color: "#d4af6a", y: 1340 },
    shapes: [{ kind: "flourish", x: 500, y: 520, width: 440, height: 60, fill: "#d4af6a", stroke: "#d4af6a", opacity: 0.85 }],
    textAboveLayers: true
  },
  {
    id: "scene-storm-blue",
    category: "horror",
    name: "\u0627\u0644\u0639\u0627\u0635\u0641\u0629",
    sample: "\u0644\u064A\u0644\u0629 \u0627\u0644\u0639\u0627\u0635\u0641\u0629",
    paletteId: "gunmetal",
    background: { scene: "stormSky", dim: 0.05 },
    title: { font: "Lalezar", weight: 400, size: 160, color: "#e6eeff", effect: "glow", glowColor: "#9fbaff", y: 1e3, shadow: false },
    subtitle: { font: "Cairo", weight: 700, size: 40, color: "#c0ccee", y: 1340 },
    layers: { rain: 0.55, vignette: 0.5, grain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "scene-mountains-night",
    category: "poetry",
    name: "\u062C\u0628\u0627\u0644 \u0632\u0631\u0642\u0627\u0621",
    sample: "\u0642\u0635\u0627\u0626\u062F \u0627\u0644\u0645\u0633\u0627\u0621",
    paletteId: "royal-navy",
    background: { scene: "mountains", dim: 0.05, hue: 170, sat: 0.9 },
    title: { font: "Aref Ruqaa", weight: 700, size: 140, color: "#eaf2ff", effect: "glow", glowColor: "#8ab4ff", y: 160, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 44, color: "#d0dcf5", y: 1300 },
    layers: { stars: 0.4, grain: 0.15 }
  },
  {
    id: "scene-bokeh",
    category: "selfdev",
    name: "\u0623\u0636\u0648\u0627\u0621 \u0627\u0644\u0646\u062C\u0627\u062D",
    sample: "\u0644\u062D\u0638\u0629 \u0627\u0644\u062A\u0623\u0644\u0651\u0642",
    paletteId: "amber",
    background: { scene: "bokeh", dim: 0.1 },
    title: { font: "El Messiri", weight: 700, size: 150, color: "#ffe8b0", effect: "gold", y: 560, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 42, color: "#ffd890", y: 1330 },
    textAboveLayers: true
  },
  // ── الإصدار 2.5: أمني وعسكري وبحثي ──
  {
    id: "sec-radar",
    category: "security",
    name: "\u0627\u0644\u0631\u0627\u062F\u0627\u0631",
    sample: "\u0639\u064A\u0646 \u0644\u0627 \u062A\u0646\u0627\u0645",
    frame: { style: "tactical", color: "#3cff9a", width: 3, margin: 34, opacity: 0.8 },
    paletteId: "midnight-teal",
    background: { scene: "radar", dim: 0.05 },
    title: { font: "Changa", weight: 800, size: 140, color: "#d8ffe6", effect: "glow", glowColor: "#3cff9a", y: 120, shadow: false },
    subtitle: { font: "Readex Pro", weight: 500, size: 38, color: "#9effc6", y: 1360, bg: "corners", bgColor: "#021008", bgStroke: "#3cff9a", bgOpacity: 0.8, bgPadding: 20 },
    layers: { grain: 0.25, vignette: 0.5 },
    textAboveLayers: true
  },
  {
    id: "sec-dossier",
    category: "security",
    name: "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0633\u0631\u064A",
    sample: "\u0648\u062B\u0627\u0626\u0642 \u0645\u062D\u0638\u0648\u0631\u0629",
    frame: { style: "classified", color: "#b31414", color2: "#f5efe2", width: 6, margin: 0 },
    paletteId: "burnt-clay",
    background: { scene: "dossier", dim: 0 },
    title: { font: "Lalezar", weight: 400, size: 150, color: "#f5efe2", effect: "none", y: 470, shadow: false, bg: "tag", bgColor: "#2a2a2a", bgOpacity: 1, bgPadding: 26 },
    subtitle: { font: "Cairo", weight: 800, size: 46, color: "#b31414", y: 1300, shadow: false, bg: "stamp", bgColor: "#c9a66b", bgStroke: "#b31414", bgOpacity: 0.9, bgPadding: 26 },
    layers: { grain: 0.35, scratches: 0.25 },
    textAboveLayers: true
  },
  {
    id: "sec-camo",
    category: "security",
    name: "\u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u062E\u0627\u0635\u0629",
    sample: "\u0627\u0644\u0642\u0648\u0627\u062A \u0627\u0644\u062E\u0627\u0635\u0629",
    frame: { style: "hazard", color: "#e8c21a", color2: "#111111", width: 6, margin: 0 },
    paletteId: "gunmetal",
    background: { scene: "camoWood", dim: 0.35 },
    title: { font: "Blaka", weight: 400, size: 170, color: "#e9e4cf", effect: "embossed", y: 520, shadow: true, ring: true, ringColor: "#14170d", ringWidth: 8 },
    subtitle: { font: "Cairo", weight: 800, size: 44, color: "#1c1f14", y: 1320, shadow: false, bg: "ribbon", bgColor: "#c8b88a", bgStroke: "#1c1f14", bgOpacity: 0.95, bgPadding: 18 },
    layers: { grain: 0.3, vignette: 0.6 },
    textAboveLayers: true
  },
  {
    id: "sec-desert",
    category: "security",
    name: "\u0639\u0627\u0635\u0641\u0629 \u0627\u0644\u0635\u062D\u0631\u0627\u0621",
    sample: "\u062D\u0631\u0628 \u0627\u0644\u0631\u0645\u0627\u0644",
    paletteId: "desert-gold",
    background: { scene: "camoDesert", dim: 0.15 },
    title: { font: "Reem Kufi", weight: 700, size: 150, color: "#3a2a12", effect: "none", y: 560, shadow: false, bg: "torn", bgColor: "#efe3c4", bgOpacity: 0.95, bgPadding: 30 },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#2a1d0c", y: 1330, shadow: false },
    layers: { dust: 0.5, grain: 0.3 },
    textAboveLayers: true
  },
  {
    id: "sec-hud",
    category: "security",
    name: "\u0627\u0644\u0645\u0647\u0645\u0629",
    sample: "\u0627\u0644\u0645\u0647\u0645\u0629 \u0635\u0641\u0631",
    frame: { style: "tactical", color: "#7fdcff", width: 4, margin: 40 },
    paletteId: "royal-navy",
    background: { scene: "hud", dim: 0 },
    title: { font: "Changa", weight: 800, size: 150, color: "#e8fbff", effect: "chrome", y: 600, shadow: true },
    subtitle: { font: "Readex Pro", weight: 500, size: 38, color: "#7fdcff", y: 1300, bg: "glass", bgColor: "#0a3a5a", bgOpacity: 0.7, bgPadding: 22 },
    layers: { grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "sec-cyber",
    category: "security",
    name: "\u0627\u0644\u0627\u062E\u062A\u0631\u0627\u0642",
    sample: "\u0627\u0644\u062D\u0631\u0628 \u0627\u0644\u0633\u064A\u0628\u0631\u0627\u0646\u064A\u0629",
    paletteId: "emerald-night",
    background: { scene: "cyber", dim: 0 },
    title: { font: "Changa", weight: 800, size: 140, color: "#eafff2", effect: "glitch", y: 900, shadow: true },
    subtitle: { font: "Readex Pro", weight: 500, size: 38, color: "#3cff9a", y: 1330 },
    layers: { grain: 0.2, scratches: 0.15 },
    textAboveLayers: true
  },
  {
    id: "sec-night",
    category: "security",
    name: "\u0639\u064A\u0646 \u0627\u0644\u0644\u064A\u0644",
    sample: "\u0627\u0644\u0645\u0631\u0627\u0642\u0628\u0629",
    paletteId: "emerald-night",
    background: { scene: "nightVision", dim: 0 },
    title: { font: "Blaka", weight: 400, size: 160, color: "#d9ffcc", effect: "neon", glowColor: "#6cff4a", y: 130, shadow: false },
    subtitle: { font: "Readex Pro", weight: 500, size: 38, color: "#b8ffa8", y: 1350 },
    layers: { grain: 0.4 },
    textAboveLayers: true
  },
  {
    id: "sec-battle",
    category: "security",
    name: "\u062E\u0637 \u0627\u0644\u0646\u0627\u0631",
    sample: "\u0645\u0639\u0631\u0643\u0629 \u0627\u0644\u0645\u062F\u064A\u0646\u0629",
    paletteId: "burnt-clay",
    background: { scene: "battlefield", dim: 0 },
    title: { font: "Lalezar", weight: 400, size: 170, color: "#ffe6c8", effect: "fire", y: 150, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#ffd0a0", y: 1350 },
    layers: { embers: 0.5, smoke: 0.3, grain: 0.3 },
    textAboveLayers: true
  },
  {
    id: "sec-map",
    category: "security",
    name: "\u0627\u0644\u062E\u0631\u064A\u0637\u0629",
    sample: "\u062E\u0637\u0629 \u0627\u0644\u0647\u062C\u0648\u0645",
    paletteId: "gunmetal",
    background: { scene: "tacticalMap", dim: 0 },
    title: { font: "Reem Kufi", weight: 700, size: 150, color: "#f2ecd2", effect: "bronze", y: 560, shadow: true, bg: "fade", bgColor: "#0e130c", bgOpacity: 0.85, bgPadding: 26 },
    subtitle: { font: "Cairo", weight: 600, size: 40, color: "#d9d4b0", y: 1340 },
    layers: { grain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "sec-satellite",
    category: "security",
    name: "\u0645\u0646 \u0627\u0644\u0633\u0645\u0627\u0621",
    sample: "\u0631\u0635\u062F",
    paletteId: "smoke-gray",
    background: { scene: "satellite", dim: 0.2 },
    title: { font: "Changa", weight: 800, size: 170, color: "#ffffff", effect: "longShadow", y: 160, shadow: false },
    subtitle: { font: "Readex Pro", weight: 600, size: 40, color: "#ffffff", y: 1340, bg: "bars", bgColor: "#b31414", bgOpacity: 0.95, bgPadding: 14 },
    layers: { grain: 0.3, vignette: 0.5 },
    textAboveLayers: true
  },
  {
    id: "res-evidence",
    category: "research",
    name: "\u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0642\u064A\u0642",
    sample: "\u0627\u0644\u0642\u0636\u064A\u0629 \u0627\u0644\u0645\u0641\u062A\u0648\u062D\u0629",
    paletteId: "coffee",
    background: { scene: "evidenceBoard", dim: 0.1 },
    title: { font: "Aref Ruqaa", weight: 700, size: 140, color: "#1a1206", effect: "none", y: 560, shadow: false, bg: "torn", bgColor: "#f3ead2", bgOpacity: 1, bgPadding: 30 },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#ffffff", y: 1330, bg: "bars", bgColor: "#b31414", bgOpacity: 0.95, bgPadding: 14 },
    layers: { grain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "res-print",
    category: "research",
    name: "\u0627\u0644\u0628\u0635\u0645\u0629",
    sample: "\u0639\u0644\u0645 \u0627\u0644\u0623\u062F\u0644\u0629 \u0627\u0644\u062C\u0646\u0627\u0626\u064A\u0629",
    paletteId: "ink-blue",
    background: { scene: "fingerprint", dim: 0 },
    title: { font: "El Messiri", weight: 700, size: 135, color: "#e6f8ff", effect: "ice", y: 130, shadow: true },
    subtitle: { font: "Readex Pro", weight: 400, size: 38, color: "#9fdcff", y: 1350 },
    layers: { grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "res-dna",
    category: "research",
    name: "\u0627\u0644\u0634\u064A\u0641\u0631\u0629",
    sample: "\u0623\u0633\u0631\u0627\u0631 \u0627\u0644\u062C\u064A\u0646\u0627\u062A",
    paletteId: "royal-navy",
    background: { scene: "dna", dim: 0 },
    title: { font: "Readex Pro", weight: 700, size: 140, color: "#ffffff", effect: "glass", y: 600, shadow: true },
    subtitle: { font: "Readex Pro", weight: 400, size: 38, color: "#bcd8ff", y: 1340, bg: "ornament", bgColor: "#06173a", bgStroke: "#7fb4ff", bgOpacity: 0.9, bgPadding: 22 },
    layers: { grain: 0.1 },
    textAboveLayers: true
  },
  {
    id: "res-network",
    category: "research",
    name: "\u0627\u0644\u0634\u0628\u0643\u0629",
    sample: "\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
    paletteId: "royal-navy",
    background: { scene: "network", dim: 0 },
    title: { font: "Changa", weight: 700, size: 145, color: "#9fd0ff", effect: "cinematic", y: 560, shadow: true },
    subtitle: { font: "Readex Pro", weight: 400, size: 38, color: "#d6e8ff", y: 1340 },
    textAboveLayers: true
  },
  {
    id: "res-blueprint",
    category: "research",
    name: "\u0627\u0644\u0645\u062E\u0637\u0637",
    sample: "\u0647\u0646\u062F\u0633\u0629 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644",
    frame: { style: "double", color: "#e6f3ff", width: 4, margin: 34 },
    paletteId: "royal-navy",
    background: { scene: "blueprint", dim: 0 },
    title: { font: "Reem Kufi", weight: 700, size: 140, color: "#ffffff", effect: "outline", strokeColor: "#ffffff", strokeWidth: 3, outlineOnly: true, y: 120, shadow: false },
    subtitle: { font: "Readex Pro", weight: 500, size: 38, color: "#e6f3ff", y: 1290, bg: "frame", bgColor: "#0d3a6e", bgStroke: "#e6f3ff", bgOpacity: 0.9, bgPadding: 20 },
    textAboveLayers: true
  },
  {
    id: "res-circuit",
    category: "research",
    name: "\u0627\u0644\u062F\u0627\u0626\u0631\u0629",
    sample: "\u0639\u0627\u0644\u0645 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A\u0627\u062A",
    paletteId: "emerald-night",
    background: { scene: "circuit", dim: 0 },
    title: { font: "Changa", weight: 800, size: 140, color: "#d8ffef", effect: "goldFoil", y: 130, shadow: true },
    subtitle: { font: "Readex Pro", weight: 500, size: 38, color: "#78ffc8", y: 1350 },
    layers: { grain: 0.15 },
    textAboveLayers: true
  },
  // ── الإصدار 2.6 ──
  {
    id: "v26-deep",
    category: "novel",
    name: "\u0627\u0644\u0623\u0639\u0645\u0627\u0642",
    sample: "\u0641\u064A \u0642\u0627\u0639 \u0627\u0644\u0645\u062D\u064A\u0637",
    paletteId: "deep-sea",
    background: { scene: "underwater", dim: 0 },
    title: { font: "Alexandria", weight: 900, size: 140, color: "#e6fbff", effect: "ice", y: 150, shadow: true },
    subtitle: { font: "Alexandria", weight: 400, size: 40, color: "#bfefff", y: 1340 },
    layers: { grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "v26-volcano",
    category: "horror",
    name: "\u0627\u0644\u062B\u0648\u0631\u0627\u0646",
    sample: "\u064A\u0648\u0645 \u0627\u0644\u0631\u0645\u0627\u062F",
    paletteId: "charcoal-red",
    background: { scene: "volcano", dim: 0 },
    title: { font: "Blaka Ink", weight: 400, size: 170, color: "#ffe0c0", effect: "fire", y: 120, shadow: true },
    subtitle: { font: "Zain", weight: 700, size: 44, color: "#ffc8a0", y: 1350 },
    layers: { embers: 0.5, grain: 0.3 },
    textAboveLayers: true
  },
  {
    id: "v26-lighthouse",
    category: "novel",
    name: "\u0627\u0644\u0645\u0646\u0627\u0631\u0629",
    sample: "\u0636\u0648\u0621 \u0623\u062E\u064A\u0631",
    paletteId: "steel-blue",
    background: { scene: "lighthouse", dim: 0 },
    title: { font: "Beiruti", weight: 900, size: 150, color: "#fff3d0", effect: "glow", glowColor: "#ffd890", y: 980, shadow: false },
    subtitle: { font: "Beiruti", weight: 400, size: 40, color: "#d8e4f0", y: 1350 },
    layers: { rain: 0.3, grain: 0.2 },
    textAboveLayers: true
  },
  {
    id: "v26-tree",
    category: "poetry",
    name: "\u0627\u0644\u0634\u062C\u0631\u0629 \u0627\u0644\u0648\u062D\u064A\u062F\u0629",
    sample: "\u0648\u062D\u064A\u062F\u064C \u0643\u0627\u0644\u0634\u062C\u0631",
    paletteId: "twilight",
    background: { scene: "loneTree", dim: 0 },
    title: { font: "Ruwudu", weight: 700, size: 130, color: "#fff2e0", effect: "cinematic", y: 200, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 44, color: "#ffe0c8", y: 1360 },
    layers: { stars: 0.3, grain: 0.15 }
  },
  {
    id: "v26-space",
    category: "research",
    name: "\u0627\u0644\u0643\u0648\u0643\u0628 \u0627\u0644\u0623\u0632\u0631\u0642",
    sample: "\u0631\u062D\u0644\u0629 \u0625\u0644\u0649 \u0627\u0644\u0645\u062F\u0627\u0631",
    paletteId: "cosmic",
    background: { scene: "earthSpace", dim: 0 },
    title: { font: "Vazirmatn", weight: 900, size: 140, color: "#ffffff", effect: "chrome", y: 170, shadow: true },
    subtitle: { font: "Vazirmatn", weight: 400, size: 40, color: "#cfe6ff", y: 560 }
  },
  {
    id: "v26-blackhole",
    category: "research",
    name: "\u0627\u0644\u062B\u0642\u0628 \u0627\u0644\u0623\u0633\u0648\u062F",
    sample: "\u0645\u0627 \u0648\u0631\u0627\u0621 \u0627\u0644\u0623\u0641\u0642",
    paletteId: "amber-night",
    background: { scene: "blackHole", dim: 0 },
    title: { font: "Handjet", weight: 700, size: 150, color: "#ffe2b0", effect: "goldFoil", y: 1020, shadow: true },
    subtitle: { font: "Rubik", weight: 400, size: 40, color: "#ffd8a0", y: 1350 },
    frame: { style: "line", color: "#d9a048", width: 3, margin: 40, opacity: 0.8 }
  },
  {
    id: "v26-skyline",
    category: "selfdev",
    name: "\u0645\u062F\u064A\u0646\u0629 \u0627\u0644\u0637\u0645\u0648\u062D",
    sample: "\u0627\u0628\u0646\u0650 \u0645\u0633\u062A\u0642\u0628\u0644\u0643",
    paletteId: "teal-orange",
    background: { scene: "skylineDawn", dim: 0 },
    title: { font: "Noto Sans Arabic", weight: 900, size: 145, color: "#ffffff", effect: "longShadow", y: 150, shadow: false },
    subtitle: { font: "Noto Sans Arabic", weight: 400, size: 42, color: "#fff0e0", y: 1360 }
  },
  {
    id: "v26-zellige",
    category: "religious",
    name: "\u0627\u0644\u0632\u0644\u064A\u062C",
    sample: "\u0645\u0646 \u062A\u0631\u0627\u062B \u0627\u0644\u0623\u0646\u062F\u0644\u0633",
    paletteId: "paper-cream",
    background: { scene: "pZellige", dim: 0.15 },
    title: { font: "Aref Ruqaa", weight: 700, size: 135, color: "#1a2a3a", effect: "none", y: 560, shadow: false, bg: "plaque", bgColor: "#f6eedc", bgStroke: "#1f6a6a", bgOpacity: 0.97, bgPadding: 40 },
    subtitle: { font: "Amiri", weight: 700, size: 44, color: "#1a2a3a", y: 1320, shadow: false, bg: "box", bgColor: "#f6eedc", bgOpacity: 0.95, bgPadding: 16, bgRadius: 6 },
    frame: { style: "islamic", color: "#1f6a6a", width: 5, margin: 26 }
  },
  {
    id: "v26-memphis",
    category: "kids",
    name: "\u0623\u0644\u0648\u0627\u0646 \u0645\u0631\u062D\u0629",
    sample: "\u0644\u0646\u062A\u0639\u0644\u0651\u0645 \u0645\u0639\u0627\u064B",
    paletteId: "sunny",
    background: { scene: "pMemphis", dim: 0 },
    title: { font: "Playpen Sans Arabic", weight: 700, size: 140, color: "#ffffff", effect: "retro", color2: "#ff5a5f", y: 520, shadow: false },
    subtitle: { font: "Playpen Sans Arabic", weight: 400, size: 42, color: "#111111", y: 1330, shadow: false }
  },
  {
    id: "v26-kufi",
    category: "essay",
    name: "\u0627\u0644\u0643\u0648\u0641\u064A \u0627\u0644\u0645\u0631\u0628\u0651\u0639",
    sample: "\u0623\u0635\u0648\u0644 \u0627\u0644\u062D\u0643\u0645\u0629",
    paletteId: "jade",
    background: { scene: "pKufi", dim: 0.35 },
    title: { font: "Cairo Play", weight: 900, size: 140, color: "#f0dfb5", effect: "gold", y: 560, shadow: true, bg: "fade", bgColor: "#0d1414", bgOpacity: 0.9, bgPadding: 30 },
    subtitle: { font: "Cairo Play", weight: 400, size: 42, color: "#d4af6a", y: 1330 }
  },
  {
    id: "v26-autumn",
    category: "poetry",
    name: "\u062E\u0631\u064A\u0641",
    sample: "\u0623\u0648\u0631\u0627\u0642 \u0645\u062A\u0633\u0627\u0642\u0637\u0629",
    paletteId: "copper",
    background: { scene: "autumnForest", dim: 0.1 },
    title: { font: "Aref Ruqaa Ink", weight: 700, size: 140, color: "#fff0d8", effect: "embossed", y: 160, shadow: true },
    subtitle: { font: "Zain", weight: 400, size: 44, color: "#ffe0b8", y: 1350 },
    layers: { grain: 0.2 }
  },
  {
    id: "v26-road",
    category: "selfdev",
    name: "\u0627\u0644\u0637\u0631\u064A\u0642",
    sample: "\u0627\u0644\u0631\u062D\u0644\u0629 \u0623\u0647\u0645 \u0645\u0646 \u0627\u0644\u0648\u0635\u0648\u0644",
    paletteId: "sand-light",
    background: { scene: "desertRoad", dim: 0 },
    title: { font: "Zain", weight: 900, size: 150, color: "#1a1206", effect: "none", y: 150, shadow: false },
    subtitle: { font: "Zain", weight: 700, size: 44, color: "#ffffff", y: 1350, bg: "bars", bgColor: "#1a1206", bgOpacity: 0.9, bgPadding: 14 }
  },
  // ── الإصدار 2.8 ──
  {
    id: "v28-damascus",
    category: "history",
    name: "\u062D\u0627\u0631\u0627\u062A \u0627\u0644\u0634\u0627\u0645",
    sample: "\u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u064A\u0627\u0633\u0645\u064A\u0646",
    paletteId: "coffee",
    background: { scene: "damascusAlley", dim: 0 },
    title: { font: "Aref Ruqaa", weight: 700, size: 145, color: "#ffe8c0", effect: "gold", y: 110, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 44, color: "#f0d8b0", y: 1350 },
    layers: { grain: 0.2 },
    textAboveLayers: true
  },
  {
    id: "v28-pyramids",
    category: "history",
    name: "\u0627\u0644\u0623\u0647\u0631\u0627\u0645\u0627\u062A",
    sample: "\u0623\u0633\u0631\u0627\u0631 \u0627\u0644\u0641\u0631\u0627\u0639\u0646\u0629",
    paletteId: "desert-dusk",
    background: { scene: "pyramids", dim: 0 },
    title: { font: "Reem Kufi", weight: 700, size: 150, color: "#ffe6b8", effect: "bronze", y: 300, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 42, color: "#ffd9a0", y: 1350 },
    layers: { stars: 0.2, grain: 0.2 },
    textAboveLayers: true
  },
  {
    id: "v28-neon",
    category: "novel",
    name: "\u0645\u062F\u064A\u0646\u0629 \u0627\u0644\u0646\u064A\u0648\u0646",
    sample: "\u0645\u0646\u062A\u0635\u0641 \u0627\u0644\u0644\u064A\u0644",
    paletteId: "neon-violet",
    background: { scene: "neonCity", dim: 0 },
    title: { font: "Changa", weight: 800, size: 150, color: "#ffffff", effect: "neon", glowColor: "#ff3cc8", y: 140, shadow: false },
    subtitle: { font: "Readex Pro", weight: 400, size: 40, color: "#9fe8ff", y: 1350 },
    layers: { rain: 0.3, grain: 0.15 },
    textAboveLayers: true
  },
  {
    id: "v28-castle",
    category: "novel",
    name: "\u0627\u0644\u0642\u0644\u0639\u0629",
    sample: "\u062D\u0627\u0631\u0633 \u0627\u0644\u0642\u0644\u0639\u0629",
    paletteId: "twilight",
    background: { scene: "castle", dim: 0 },
    title: { font: "El Messiri", weight: 700, size: 125, color: "#fff0dc", effect: "silver", y: 90, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 42, color: "#ffe0c8", y: 1350 },
    frame: { style: "double", color: "#e8d0b0", width: 3, margin: 36, opacity: 0.8 },
    textAboveLayers: true
  },
  {
    id: "v28-air",
    category: "security",
    name: "\u0633\u0644\u0627\u062D \u0627\u0644\u062C\u0648",
    sample: "\u0645\u0639\u0631\u0643\u0629 \u0627\u0644\u0633\u0645\u0627\u0621",
    paletteId: "steel-blue",
    background: { scene: "warplanes", dim: 0 },
    title: { font: "Noto Kufi Arabic", weight: 900, size: 140, color: "#ffffff", effect: "chrome", y: 110, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 40, color: "#14181f", y: 1360, shadow: false },
    frame: { style: "tactical", color: "#14181f", width: 3, margin: 34, opacity: 0.7 }
  },
  {
    id: "v28-arches",
    category: "selfdev",
    name: "\u0623\u0642\u0648\u0627\u0633 \u0645\u0644\u0648\u0651\u0646\u0629",
    sample: "\u0623\u0628\u0648\u0627\u0628 \u0627\u0644\u0641\u0631\u0635",
    paletteId: "paper-cream",
    background: { scene: "pArches", dim: 0 },
    title: { font: "Zain", weight: 900, size: 140, color: "#1a1206", effect: "none", y: 560, shadow: false, bg: "box", bgColor: "#f4ecdc", bgOpacity: 0.96, bgPadding: 26, bgRadius: 8 },
    subtitle: { font: "Zain", weight: 700, size: 42, color: "#1a1206", y: 1340, shadow: false, bg: "box", bgColor: "#f4ecdc", bgOpacity: 0.95, bgPadding: 14, bgRadius: 6 }
  },
  // ── الإصدار 2.9: أكاديمي وصحافة ──
  {
    id: "v29-manuscript",
    category: "religious",
    name: "\u0627\u0644\u0645\u062E\u0637\u0648\u0637\u0629",
    sample: "\u062A\u062D\u0642\u064A\u0642 \u0627\u0644\u0645\u062E\u0637\u0648\u0637\u0627\u062A",
    paletteId: "paper-cream",
    background: { scene: "manuscript", dim: 0.1 },
    title: { font: "Aref Ruqaa", weight: 700, size: 135, color: "#7a1c1c", effect: "none", y: 560, shadow: false, bg: "plaque", bgColor: "#efe0b8", bgStroke: "#7a1c1c", bgOpacity: 0.97, bgPadding: 40 },
    subtitle: { font: "Amiri", weight: 700, size: 44, color: "#3a2410", y: 1320, shadow: false }
  },
  {
    id: "v29-chalk",
    category: "research",
    name: "\u0627\u0644\u0633\u0628\u0651\u0648\u0631\u0629",
    sample: "\u0645\u062F\u062E\u0644 \u0625\u0644\u0649 \u0627\u0644\u0641\u064A\u0632\u064A\u0627\u0621",
    paletteId: "pine",
    background: { scene: "chalkboard", dim: 0.2 },
    title: { font: "Marhey", weight: 700, size: 140, color: "#f4f4ea", effect: "none", y: 540, shadow: false, bg: "fade", bgColor: "#132a1f", bgOpacity: 0.9, bgPadding: 30 },
    subtitle: { font: "Tajawal", weight: 500, size: 42, color: "#e8e8dc", y: 1330 }
  },
  {
    id: "v29-typewriter",
    category: "essay",
    name: "\u0627\u0644\u0622\u0644\u0629 \u0627\u0644\u0643\u0627\u062A\u0628\u0629",
    sample: "\u0645\u0630\u0643\u0631\u0627\u062A \u0643\u0627\u062A\u0628",
    paletteId: "coffee",
    background: { scene: "typewriter", dim: 0 },
    title: { font: "Markazi Text", weight: 700, size: 80, color: "#1e1812", effect: "none", y: 110, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#e6d6b8", y: 1360 },
    layers: { grain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "v29-grad",
    category: "research",
    name: "\u0631\u0633\u0627\u0644\u0629 \u062C\u0627\u0645\u0639\u064A\u0629",
    sample: "\u0631\u0633\u0627\u0644\u0629 \u0645\u0627\u062C\u0633\u062A\u064A\u0631",
    paletteId: "royal-navy",
    background: { scene: "graduation", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 130, color: "#f0dfb5", effect: "gold", y: 140, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#e6d6b0", y: 1300, bg: "ornament", bgColor: "#0d1a33", bgStroke: "#d4af6a", bgOpacity: 0.9, bgPadding: 20 },
    frame: { style: "double", color: "#d4af6a", width: 4, margin: 34 }
  },
  // ── الإصدار 3.0: رسمية كلاسيكية، أمني وعسكري، هادئة ──
  {
    id: "f-navy",
    category: "formal",
    name: "\u0643\u062D\u0644\u064A \u0631\u0633\u0645\u064A",
    sample: "\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0633\u0646\u0648\u064A",
    paletteId: "royal-navy",
    title: { font: "Amiri", weight: 700, size: 125, color: "#f0dfb5", effect: "gold", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#d8c8a0", y: 1300 },
    frame: { style: "double", color: "#d4af6a", width: 4, margin: 46 },
    shapes: [{ kind: "starDivider", x: 500, y: 470, width: 460, height: 50, fill: "#d4af6a", stroke: "#d4af6a" }, { kind: "starDivider", x: 500, y: 900, width: 460, height: 50, fill: "#d4af6a", stroke: "#d4af6a" }],
    textAboveLayers: true
  },
  {
    id: "f-burgundy",
    category: "formal",
    name: "\u0639\u0646\u0651\u0627\u0628\u064A \u0645\u0644\u0643\u064A",
    sample: "\u0627\u0644\u0623\u0639\u0645\u0627\u0644 \u0627\u0644\u0643\u0627\u0645\u0644\u0629",
    paletteId: "burgundy",
    background: { scene: "leather", dim: 0.25 },
    title: { font: "Aref Ruqaa", weight: 700, size: 140, color: "#f6e2b0", effect: "goldFoil", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 700, size: 44, color: "#e8d0a0", y: 1300 },
    frame: { style: "gold", color: "#d4af6a", width: 5, margin: 40 },
    shapes: [{ kind: "corner", x: 150, y: 150, width: 130, height: 130, fill: "#d4af6a", stroke: "#d4af6a", rotation: 0 }, { kind: "corner", x: 850, y: 150, width: 130, height: 130, fill: "#d4af6a", stroke: "#d4af6a", rotation: 90 }, { kind: "corner", x: 850, y: 1350, width: 130, height: 130, fill: "#d4af6a", stroke: "#d4af6a", rotation: 180 }, { kind: "corner", x: 150, y: 1350, width: 130, height: 130, fill: "#d4af6a", stroke: "#d4af6a", rotation: 270 }],
    textAboveLayers: true
  },
  {
    id: "f-green",
    category: "formal",
    name: "\u0623\u062E\u0636\u0631 \u0631\u0633\u0645\u064A",
    sample: "\u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u062F\u0627\u062E\u0644\u064A",
    paletteId: "emerald-night",
    title: { font: "Reem Kufi", weight: 700, size: 125, color: "#f2e6c8", effect: "embossed", y: 540, shadow: true },
    subtitle: { font: "Tajawal", weight: 500, size: 40, color: "#cfe6d8", y: 1320 },
    frame: { style: "line", color: "#d4af6a", width: 3, margin: 50 },
    shapes: [{ kind: "seal", x: 500, y: 330, width: 170, height: 170, fill: "#d4af6a", stroke: "#d4af6a", opacity: 0.9 }, { kind: "line", x: 500, y: 880, width: 420, height: 20, stroke: "#d4af6a", strokeWidth: 3 }],
    textAboveLayers: true
  },
  {
    id: "f-ivory",
    category: "formal",
    name: "\u0639\u0627\u062C\u064A \u0643\u0644\u0627\u0633\u064A\u0643\u064A",
    sample: "\u0645\u0628\u0627\u062F\u0626 \u0627\u0644\u0642\u0627\u0646\u0648\u0646",
    paletteId: "ivory",
    title: { font: "Amiri", weight: 700, size: 125, color: "#1e2a3a", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#3a3a3a", y: 1300, shadow: false },
    frame: { style: "double", color: "#7a1c1c", width: 4, margin: 46 },
    shapes: [{ kind: "divider", x: 500, y: 470, width: 420, height: 40, fill: "#7a1c1c", stroke: "#7a1c1c" }, { kind: "divider", x: 500, y: 880, width: 420, height: 40, fill: "#7a1c1c", stroke: "#7a1c1c" }],
    textAboveLayers: true
  },
  {
    id: "f-report",
    category: "formal",
    name: "\u062A\u0642\u0631\u064A\u0631 \u0631\u0633\u0645\u064A",
    sample: "\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0623\u062F\u0627\u0621",
    paletteId: "slate",
    title: { font: "IBM Plex Sans Arabic", weight: 700, size: 120, color: "#ffffff", effect: "none", y: 600, shadow: false },
    subtitle: { font: "IBM Plex Sans Arabic", weight: 400, size: 40, color: "#c8d0d8", y: 1320 },
    shapes: [{ kind: "rect", x: 500, y: 470, width: 1e3, height: 10, fill: "#d4af6a" }, { kind: "rect", x: 70, y: 750, width: 14, height: 1500, fill: "#d4af6a", behind: true }],
    textAboveLayers: true
  },
  {
    id: "f-legal",
    category: "formal",
    name: "\u0645\u062C\u0644\u062F \u0642\u0627\u0646\u0648\u0646\u064A",
    sample: "\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0627\u0644\u062A\u0634\u0631\u064A\u0639\u064A\u0629",
    paletteId: "coffee",
    background: { scene: "leather", dim: 0.25 },
    title: { font: "El Messiri", weight: 700, size: 120, color: "#f2d89a", effect: "gold", y: 520, shadow: true },
    subtitle: { font: "El Messiri", weight: 400, size: 42, color: "#e6caa0", y: 1330 },
    frame: { style: "deco", color: "#d4af6a", width: 4, margin: 40 },
    shapes: [{ kind: "rect", x: 500, y: 300, width: 1e3, height: 6, fill: "#d4af6a" }, { kind: "rect", x: 500, y: 1200, width: 1e3, height: 6, fill: "#d4af6a" }],
    textAboveLayers: true
  },
  {
    id: "f-academic",
    category: "formal",
    name: "\u0643\u062A\u0627\u0628 \u0623\u0643\u0627\u062F\u064A\u0645\u064A",
    sample: "\u0645\u0642\u062F\u0645\u0629 \u0641\u064A \u0627\u0644\u0627\u0642\u062A\u0635\u0627\u062F",
    paletteId: "ink-blue",
    title: { font: "Markazi Text", weight: 700, size: 130, color: "#ffffff", effect: "none", y: 300, shadow: false },
    subtitle: { font: "Readex Pro", weight: 400, size: 40, color: "#d6e2ff", y: 1330 },
    shapes: [{ kind: "rect", x: 500, y: 1050, width: 1e3, height: 520, fill: "#f4efe4", behind: true }, { kind: "openBook", x: 500, y: 1050, width: 220, height: 150, fill: "#203f7a", stroke: "#203f7a" }],
    textAboveLayers: true
  },
  {
    id: "f-thesis",
    category: "formal",
    name: "\u0631\u0633\u0627\u0644\u0629 \u062C\u0627\u0645\u0639\u064A\u0629",
    sample: "\u0623\u0637\u0631\u0648\u062D\u0629 \u062F\u0643\u062A\u0648\u0631\u0627\u0647",
    paletteId: "ivory",
    title: { font: "Amiri", weight: 700, size: 110, color: "#0a1a33", effect: "none", y: 600, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#2a2a2a", y: 1250, shadow: false },
    frame: { style: "line", color: "#0a1a33", width: 3, margin: 60 },
    shapes: [{ kind: "starDivider", x: 500, y: 480, width: 420, height: 50, fill: "#0a1a33", stroke: "#0a1a33" }, { kind: "starDivider", x: 500, y: 860, width: 420, height: 50, fill: "#0a1a33", stroke: "#0a1a33" }],
    textAboveLayers: true
  },
  {
    id: "f-islamic",
    category: "formal",
    name: "\u0625\u0633\u0644\u0627\u0645\u064A \u0631\u0633\u0645\u064A",
    sample: "\u0627\u0644\u0641\u062A\u0627\u0648\u0649 \u0627\u0644\u0645\u0639\u0627\u0635\u0631\u0629",
    paletteId: "jade",
    background: { scene: "arabesque", dim: 0.25 },
    title: { font: "Aref Ruqaa", weight: 700, size: 135, color: "#f6e6b8", effect: "gold", y: 560, shadow: true, bg: "plaque", bgColor: "#06241c", bgStroke: "#d4af6a", bgOpacity: 0.95, bgPadding: 40 },
    subtitle: { font: "Amiri", weight: 700, size: 44, color: "#f0dfb5", y: 1310 },
    frame: { style: "islamic", color: "#d4af6a", width: 5, margin: 26 },
    textAboveLayers: true
  },
  {
    id: "f-black-gold",
    category: "formal",
    name: "\u0623\u0633\u0648\u062F \u0648\u0630\u0647\u0628\u064A",
    sample: "\u0643\u062A\u0627\u0628 \u0627\u0644\u062D\u0643\u0645\u0629",
    paletteId: "charcoal-gold",
    background: { scene: "marble", dim: 0.25 },
    title: { font: "El Messiri", weight: 700, size: 130, color: "#f0dfb5", effect: "gold", y: 580, shadow: true },
    subtitle: { font: "El Messiri", weight: 400, size: 40, color: "#d4af6a", y: 1320 },
    frame: { style: "gold", color: "#d4af6a", width: 4, margin: 50 },
    shapes: [{ kind: "flourish", x: 500, y: 480, width: 420, height: 60, fill: "#d4af6a", stroke: "#d4af6a" }, { kind: "flourish", x: 500, y: 900, width: 420, height: 60, fill: "#d4af6a", stroke: "#d4af6a", rotation: 180 }],
    textAboveLayers: true
  },
  {
    id: "f-cream-red",
    category: "formal",
    name: "\u0643\u0631\u064A\u0645\u064A \u0648\u0623\u062D\u0645\u0631",
    sample: "\u062F\u0644\u064A\u0644 \u0627\u0644\u0625\u062C\u0631\u0627\u0621\u0627\u062A",
    paletteId: "paper-cream",
    title: { font: "Noto Kufi Arabic", weight: 800, size: 115, color: "#7a1c1c", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Tajawal", weight: 500, size: 40, color: "#3a3a3a", y: 1320, shadow: false },
    frame: { style: "inset", color: "#7a1c1c", width: 4, margin: 50 },
    shapes: [{ kind: "rect", x: 500, y: 450, width: 300, height: 8, fill: "#7a1c1c" }],
    textAboveLayers: true
  },
  {
    id: "f-official-seal",
    category: "formal",
    name: "\u0648\u062B\u064A\u0642\u0629 \u0631\u0633\u0645\u064A\u0629",
    sample: "\u0627\u0644\u0644\u0627\u0626\u062D\u0629 \u0627\u0644\u062A\u0646\u0641\u064A\u0630\u064A\u0629",
    paletteId: "sand-light",
    background: { scene: "oldPaper", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 120, color: "#2a1a0a", effect: "none", y: 500, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#3a2a1a", y: 1240, shadow: false },
    frame: { style: "double", color: "#5a3a18", width: 4, margin: 44 },
    shapes: [{ kind: "seal", x: 500, y: 1e3, width: 200, height: 200, fill: "#7a1c1c", stroke: "#7a1c1c", opacity: 0.85 }],
    textAboveLayers: true
  },
  {
    id: "f-blue-white",
    category: "formal",
    name: "\u0623\u0632\u0631\u0642 \u0648\u0623\u0628\u064A\u0636",
    sample: "\u0627\u0644\u062E\u0637\u0629 \u0627\u0644\u0627\u0633\u062A\u0631\u0627\u062A\u064A\u062C\u064A\u0629",
    paletteId: "ice-light",
    title: { font: "Cairo", weight: 800, size: 120, color: "#0a2a5a", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Cairo", weight: 400, size: 40, color: "#2a4a7a", y: 1330, shadow: false },
    shapes: [{ kind: "rect", x: 500, y: 60, width: 1e3, height: 120, fill: "#0a2a5a" }, { kind: "rect", x: 500, y: 1440, width: 1e3, height: 120, fill: "#0a2a5a" }, { kind: "rect", x: 500, y: 470, width: 260, height: 8, fill: "#c9a04a" }],
    textAboveLayers: true
  },
  {
    id: "f-octagon",
    category: "formal",
    name: "\u0627\u0644\u0625\u0637\u0627\u0631 \u0627\u0644\u062B\u0645\u0627\u0646\u064A",
    sample: "\u0645\u062E\u062A\u0627\u0631\u0627\u062A \u0623\u062F\u0628\u064A\u0629",
    paletteId: "night-dunes",
    title: { font: "Aref Ruqaa", weight: 700, size: 125, color: "#f2dcae", effect: "embossed", y: 600, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#e0c89a", y: 1320 },
    shapes: [{ kind: "octagonFrame", x: 500, y: 720, width: 760, height: 760, stroke: "#d4af6a", strokeWidth: 4 }],
    textAboveLayers: true
  },
  // ── الإصدار 3.2: قوالب رسمية كلاسيكية على الخلفيات الجديدة ──
  {
    id: "c32-navy-cloth",
    category: "formal",
    name: "\u062A\u062C\u0644\u064A\u062F \u0643\u062D\u0644\u064A",
    sample: "\u0623\u0635\u0648\u0644 \u0627\u0644\u0641\u0642\u0647",
    paletteId: "royal-navy",
    background: { scene: "clothNavy", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 125, color: "#eadcb8", effect: "gold", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#cfc4a8", y: 1290 },
    shapes: [{ kind: "starDivider", x: 500, y: 470, width: 420, height: 46, fill: "#cfb27a", stroke: "#cfb27a" }, { kind: "starDivider", x: 500, y: 890, width: 420, height: 46, fill: "#cfb27a", stroke: "#cfb27a" }],
    textAboveLayers: true
  },
  {
    id: "c32-burgundy-cloth",
    category: "formal",
    name: "\u062A\u062C\u0644\u064A\u062F \u0639\u0646\u0651\u0627\u0628\u064A",
    sample: "\u062F\u064A\u0648\u0627\u0646 \u0627\u0644\u0639\u0631\u0628",
    paletteId: "burgundy",
    background: { scene: "clothBurgundy", dim: 0 },
    title: { font: "Aref Ruqaa", weight: 700, size: 135, color: "#f4dea8", effect: "goldFoil", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 700, size: 44, color: "#efd9a8", y: 1280 },
    shapes: [{ kind: "divider", x: 500, y: 470, width: 400, height: 40, fill: "#cfa65a", stroke: "#cfa65a" }, { kind: "divider", x: 500, y: 900, width: 400, height: 40, fill: "#cfa65a", stroke: "#cfa65a" }],
    textAboveLayers: true
  },
  {
    id: "c32-green-cloth",
    category: "formal",
    name: "\u062A\u062C\u0644\u064A\u062F \u0623\u062E\u0636\u0631",
    sample: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0623\u0645\u0645",
    paletteId: "emerald-night",
    background: { scene: "clothGreen", dim: 0 },
    title: { font: "El Messiri", weight: 700, size: 125, color: "#f0dcae", effect: "gold", y: 560, shadow: true },
    subtitle: { font: "El Messiri", weight: 400, size: 42, color: "#e2d4ae", y: 1230 },
    shapes: [{ kind: "seal", x: 500, y: 360, width: 150, height: 150, fill: "#c9a45c", stroke: "#c9a45c", opacity: 0.9 }],
    textAboveLayers: true
  },
  {
    id: "c32-leather",
    category: "formal",
    name: "\u062C\u0644\u062F \u0645\u0630\u0647\u0651\u0628",
    sample: "\u0643\u0646\u0648\u0632 \u0627\u0644\u062A\u0631\u0627\u062B",
    paletteId: "coffee",
    background: { scene: "leatherGilt", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 130, color: "#f6e2b0", effect: "goldFoil", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 700, size: 44, color: "#ead2a0", y: 1270 },
    shapes: [{ kind: "starDivider", x: 500, y: 900, width: 380, height: 46, fill: "#d2aa5e", stroke: "#d2aa5e" }],
    textAboveLayers: true
  },
  {
    id: "c32-ebru",
    category: "formal",
    name: "\u0648\u0631\u0642 \u0645\u062C\u0632\u0651\u0639",
    sample: "\u0631\u0633\u0627\u0626\u0644 \u0627\u0644\u0623\u062F\u0628\u0627\u0621",
    paletteId: "paper-cream",
    background: { scene: "ebru", dim: 0.12 },
    title: { font: "Amiri", weight: 700, size: 115, color: "#1c2440", effect: "none", y: 580, shadow: false, bg: "plaque", bgColor: "#f3ead6", bgStroke: "#7a5a20", bgOpacity: 0.97, bgPadding: 40 },
    subtitle: { font: "Amiri", weight: 700, size: 40, color: "#1c2440", y: 1290, shadow: false, bg: "box", bgColor: "#f3ead6", bgOpacity: 0.95, bgPadding: 18, bgRadius: 4 },
    textAboveLayers: true
  },
  {
    id: "c32-damask",
    category: "formal",
    name: "\u062F\u0627\u0645\u0627\u0633\u0643",
    sample: "\u0642\u0635\u0627\u0626\u062F \u0645\u062E\u062A\u0627\u0631\u0629",
    paletteId: "wine",
    background: { scene: "damask", dim: 0.1 },
    title: { font: "Aref Ruqaa", weight: 700, size: 140, color: "#f2d9a0", effect: "gold", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 44, color: "#ecd0b0", y: 1290 },
    frame: { style: "double", color: "#d4af6a", width: 4, margin: 44 },
    textAboveLayers: true
  },
  {
    id: "c32-guilloche",
    category: "formal",
    name: "\u0646\u0642\u0634 \u0627\u0644\u0634\u0647\u0627\u062F\u0627\u062A",
    sample: "\u062F\u0644\u064A\u0644 \u0627\u0644\u0645\u0648\u0638\u0641",
    paletteId: "mint-light",
    background: { scene: "guilloche", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 115, color: "#123d30", effect: "none", y: 600, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#2a4a3e", y: 1130, shadow: false },
    textAboveLayers: true
  },
  {
    id: "c32-certificate",
    category: "formal",
    name: "\u0625\u0637\u0627\u0631 \u0634\u0647\u0627\u062F\u0629",
    sample: "\u0648\u062B\u064A\u0642\u0629 \u0627\u0644\u062A\u0623\u0633\u064A\u0633",
    paletteId: "paper-cream",
    background: { scene: "certificate", dim: 0 },
    title: { font: "Aref Ruqaa", weight: 700, size: 125, color: "#5a3a10", effect: "none", y: 500, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#4a3a20", y: 1210, shadow: false },
    shapes: [{ kind: "starDivider", x: 500, y: 420, width: 400, height: 46, fill: "#8a6a2a", stroke: "#8a6a2a" }, { kind: "starDivider", x: 500, y: 800, width: 400, height: 46, fill: "#8a6a2a", stroke: "#8a6a2a" }, { kind: "seal", x: 500, y: 1020, width: 150, height: 150, fill: "#8a6a2a", stroke: "#8a6a2a", opacity: 0.85 }],
    textAboveLayers: true
  },
  {
    id: "c32-pinstripe",
    category: "formal",
    name: "\u0642\u0645\u0627\u0634 \u0645\u0642\u0644\u0651\u0645",
    sample: "\u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0646\u0641\u064A\u0630\u064A\u0629",
    paletteId: "gunmetal",
    background: { scene: "pinstripe", dim: 0.1 },
    title: { font: "IBM Plex Sans Arabic", weight: 700, size: 115, color: "#ffffff", effect: "none", y: 580, shadow: true },
    subtitle: { font: "IBM Plex Sans Arabic", weight: 400, size: 40, color: "#c8ccd2", y: 1300 },
    shapes: [{ kind: "rect", x: 500, y: 490, width: 260, height: 6, fill: "#c9a45c" }],
    textAboveLayers: true
  },
  {
    id: "c32-tweed",
    category: "formal",
    name: "\u062A\u0648\u064A\u062F \u0635\u0648\u0641\u064A",
    sample: "\u0645\u0630\u0643\u0631\u0627\u062A \u0631\u062D\u0627\u0644\u0629",
    paletteId: "mocha",
    background: { scene: "tweed", dim: 0 },
    title: { font: "Markazi Text", weight: 700, size: 120, color: "#f3e8d2", effect: "none", y: 580, shadow: false, bg: "plaque", bgColor: "#2a2018", bgStroke: "#c9a45c", bgOpacity: 0.93, bgPadding: 36 },
    subtitle: { font: "Markazi Text", weight: 400, size: 42, color: "#efe2c8", y: 1300, shadow: false, bg: "box", bgColor: "#2a2018", bgOpacity: 0.88, bgPadding: 16, bgRadius: 4 },
    textAboveLayers: true
  },
  {
    id: "c32-mahogany",
    category: "formal",
    name: "\u062E\u0634\u0628 \u0645\u0627\u0647\u0648\u062C\u0646\u064A",
    sample: "\u0633\u062C\u0644 \u0627\u0644\u0639\u0627\u0626\u0644\u0629",
    paletteId: "burnt-clay",
    background: { scene: "mahogany", dim: 0 },
    title: { font: "El Messiri", weight: 700, size: 120, color: "#f2d89a", effect: "gold", y: 600, shadow: true },
    subtitle: { font: "El Messiri", weight: 400, size: 42, color: "#ead2a8", y: 1240 },
    shapes: [{ kind: "divider", x: 500, y: 510, width: 380, height: 40, fill: "#d4af6a", stroke: "#d4af6a" }],
    textAboveLayers: true
  },
  {
    id: "c32-moire",
    category: "formal",
    name: "\u062D\u0631\u064A\u0631 \u0645\u0645\u0648\u0651\u062C",
    sample: "\u062E\u0637\u0628 \u0648\u0645\u062D\u0627\u0636\u0631\u0627\u062A",
    paletteId: "steel-mist",
    background: { scene: "moire", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 125, color: "#e8eef8", effect: "silver", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#d8dee8", y: 1290 },
    shapes: [{ kind: "starDivider", x: 500, y: 470, width: 420, height: 46, fill: "#c8d0dc", stroke: "#c8d0dc" }, { kind: "starDivider", x: 500, y: 890, width: 420, height: 46, fill: "#c8d0dc", stroke: "#c8d0dc" }],
    textAboveLayers: true
  },
  {
    id: "c32-laid",
    category: "formal",
    name: "\u0648\u0631\u0642 \u0641\u0627\u062E\u0631",
    sample: "\u0645\u0642\u0627\u0644\u0627\u062A \u0641\u064A \u0627\u0644\u0641\u0643\u0631",
    paletteId: "ivory",
    background: { scene: "laidPaper", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 120, color: "#1e2a3a", effect: "none", y: 520, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#3a3a3a", y: 1270, shadow: false },
    frame: { style: "line", color: "#1e2a3a", width: 2, margin: 70 },
    shapes: [{ kind: "divider", x: 500, y: 440, width: 380, height: 36, fill: "#1e2a3a", stroke: "#1e2a3a" }, { kind: "divider", x: 500, y: 820, width: 380, height: 36, fill: "#1e2a3a", stroke: "#1e2a3a" }],
    textAboveLayers: true
  },
  {
    id: "c32-wax",
    category: "formal",
    name: "\u062E\u062A\u0645 \u0634\u0645\u0639\u064A",
    sample: "\u0627\u0644\u0639\u0647\u062F \u0648\u0627\u0644\u0645\u064A\u062B\u0627\u0642",
    paletteId: "paper-cream",
    background: { scene: "waxSeal", dim: 0 },
    title: { font: "Aref Ruqaa", weight: 700, size: 130, color: "#3a1010", effect: "none", y: 360, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#3a2a20", y: 780, shadow: false },
    shapes: [{ kind: "divider", x: 500, y: 700, width: 360, height: 36, fill: "#7a1c1c", stroke: "#7a1c1c" }],
    textAboveLayers: true
  },
  {
    id: "c32-acanthus",
    category: "formal",
    name: "\u0632\u062E\u0631\u0641\u0629 \u0646\u0628\u0627\u062A\u064A\u0629",
    sample: "\u0631\u0648\u0627\u0626\u0639 \u0627\u0644\u0623\u062F\u0628",
    paletteId: "pine",
    background: { scene: "acanthus", dim: 0 },
    title: { font: "Aref Ruqaa", weight: 700, size: 130, color: "#f0d9a0", effect: "gold", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#e0c890", y: 1e3 },
    textAboveLayers: true
  },
  {
    id: "c32-bands",
    category: "formal",
    name: "\u0623\u0634\u0631\u0637\u0629 \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u0629",
    sample: "\u0643\u0644\u0627\u0633\u064A\u0643\u064A\u0627\u062A \u0627\u0644\u0631\u0648\u0627\u064A\u0629",
    paletteId: "paper-cream",
    background: { scene: "classicBands", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 115, color: "#3a0d10", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Amiri", weight: 700, size: 42, color: "#f3e6cf", y: 1280, shadow: false },
    textAboveLayers: true
  },
  {
    id: "c32-navy-gold",
    category: "formal",
    name: "\u0643\u062D\u0644\u064A \u0648\u062E\u0637\u0648\u0637 \u0630\u0647\u0628\u064A\u0629",
    sample: "\u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0633\u0646\u0648\u064A",
    paletteId: "royal-navy",
    background: { scene: "navyGoldRule", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 125, color: "#f0dfb5", effect: "gold", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#d8c8a0", y: 1240 },
    textAboveLayers: true
  },
  {
    id: "c32-stone",
    category: "formal",
    name: "\u062D\u062C\u0631 \u0645\u0646\u0642\u0648\u0634",
    sample: "\u0646\u0642\u0648\u0634 \u0627\u0644\u062D\u0636\u0627\u0631\u0629",
    paletteId: "sand-light",
    background: { scene: "stoneEngraved", dim: 0 },
    title: { font: "Amiri", weight: 700, size: 95, color: "#3a342a", effect: "engraved", y: 580, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#4a4236", y: 1220, shadow: false },
    textAboveLayers: true
  },
  {
    id: "s-topsecret",
    category: "security",
    name: "\u0633\u0631\u064A \u0644\u0644\u063A\u0627\u064A\u0629",
    sample: "\u062A\u0642\u0631\u064A\u0631 \u0627\u0633\u062A\u062E\u0628\u0627\u0631\u0627\u062A\u064A",
    paletteId: "slate",
    background: { scene: "dossier", dim: 0.25 },
    title: { font: "Changa", weight: 800, size: 130, color: "#ffffff", effect: "none", y: 500, shadow: false, bg: "box", bgColor: "#1a1a1a", bgOpacity: 0.92, bgPadding: 28, bgRadius: 2 },
    subtitle: { font: "Cairo", weight: 800, size: 44, color: "#b31414", y: 1320, shadow: false, bg: "stamp", bgColor: "#c9a66b", bgStroke: "#b31414", bgOpacity: 0.9, bgPadding: 26 },
    frame: { style: "classified", color: "#b31414", color2: "#f5efe2", width: 6, margin: 0 },
    layers: { grain: 0.3 },
    textAboveLayers: true
  },
  {
    id: "s-command",
    category: "security",
    name: "\u0645\u0631\u0643\u0632 \u0627\u0644\u0642\u064A\u0627\u062F\u0629",
    sample: "\u063A\u0631\u0641\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
    paletteId: "midnight-teal",
    background: { scene: "hud", dim: 0 },
    title: { font: "Alexandria", weight: 900, size: 135, color: "#e8fbff", effect: "chrome", y: 150, shadow: true },
    subtitle: { font: "Readex Pro", weight: 500, size: 38, color: "#7fdcff", y: 1350 },
    frame: { style: "tactical", color: "#7fdcff", width: 3, margin: 40 },
    layers: { scanlines: 0.12 },
    textAboveLayers: true
  },
  {
    id: "s-border",
    category: "security",
    name: "\u062D\u0631\u0633 \u0627\u0644\u062D\u062F\u0648\u062F",
    sample: "\u062E\u0637\u0648\u0637 \u0627\u0644\u062A\u0645\u0627\u0633",
    paletteId: "army-olive",
    background: { scene: "barbedWire", dim: 0.25 },
    title: { font: "Lalezar", weight: 400, size: 160, color: "#f2ecd2", effect: "embossed", y: 500, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#e8e2cc", y: 1340 },
    frame: { style: "hazard", color: "#e8c21a", color2: "#111111", width: 6, margin: 0 },
    layers: { grain: 0.3 },
    textAboveLayers: true
  },
  {
    id: "s-cyberwar",
    category: "security",
    name: "\u0627\u0644\u062D\u0631\u0628 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A\u0629",
    sample: "\u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u0633\u064A\u0628\u0631\u0627\u0646\u064A",
    paletteId: "cyber-green",
    background: { scene: "terminal", dim: 0 },
    title: { font: "Handjet", weight: 700, size: 150, color: "#eafff2", effect: "neon", glowColor: "#3aff9a", y: 560, shadow: false },
    subtitle: { font: "Readex Pro", weight: 500, size: 38, color: "#3cff9a", y: 1340 },
    frame: { style: "corners", color: "#3cff9a", width: 4, margin: 40 },
    textAboveLayers: true
  },
  {
    id: "s-airdefense",
    category: "security",
    name: "\u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u062C\u0648\u064A",
    sample: "\u062F\u0631\u0639 \u0627\u0644\u0633\u0645\u0627\u0621",
    paletteId: "steel-mist",
    background: { scene: "searchlights", dim: 0 },
    title: { font: "Noto Kufi Arabic", weight: 900, size: 140, color: "#eaf2ff", effect: "silver", y: 140, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 40, color: "#cfd8e6", y: 1360 },
    layers: { grain: 0.2 },
    textAboveLayers: true
  },
  {
    id: "s-recon",
    category: "security",
    name: "\u0627\u0644\u0627\u0633\u062A\u0637\u0644\u0627\u0639",
    sample: "\u0639\u064A\u0646 \u0627\u0644\u0635\u0642\u0631",
    paletteId: "army-olive",
    background: { scene: "scope", dim: 0 },
    title: { font: "Changa", weight: 800, size: 135, color: "#e9f2d8", effect: "none", y: 90, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 40, color: "#d8e0c8", y: 1380 },
    layers: { grain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "s-armor",
    category: "security",
    name: "\u0633\u0644\u0627\u062D \u0627\u0644\u0645\u062F\u0631\u0651\u0639\u0627\u062A",
    sample: "\u0627\u0644\u0641\u0631\u0642\u0629 \u0627\u0644\u0645\u062F\u0631\u0639\u0629",
    paletteId: "rust",
    background: { scene: "tanks", dim: 0 },
    title: { font: "Lalezar", weight: 400, size: 165, color: "#ffe6c8", effect: "bronze", y: 150, shadow: true },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#ffd8b0", y: 1360 },
    frame: { style: "line", color: "#ffd8b0", width: 3, margin: 36, opacity: 0.7 },
    layers: { embers: 0.3, grain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "s-special",
    category: "security",
    name: "\u0627\u0644\u0648\u062D\u062F\u0629 \u0627\u0644\u062E\u0627\u0635\u0629",
    sample: "\u0646\u062E\u0628\u0629 \u0627\u0644\u0646\u062E\u0628\u0629",
    paletteId: "gunmetal",
    background: { scene: "camoDigital", dim: 0.25 },
    title: { font: "Blaka", weight: 400, size: 170, color: "#f0f0e8", effect: "engraved", y: 560, shadow: true, bg: "tag", bgColor: "#3a3f30", bgOpacity: 0.95, bgPadding: 30 },
    subtitle: { font: "Cairo", weight: 800, size: 42, color: "#f0f0e8", y: 1330, bg: "bars", bgColor: "#1c1f14", bgOpacity: 0.9, bgPadding: 14 },
    frame: { style: "tactical", color: "#e9e4cf", width: 3, margin: 34, opacity: 0.8 },
    layers: { grain: 0.3 },
    textAboveLayers: true
  },
  {
    id: "s-intel",
    category: "security",
    name: "\u0627\u0644\u0627\u0633\u062A\u062E\u0628\u0627\u0631\u0627\u062A",
    sample: "\u0645\u0644\u0641\u0627\u062A \u0645\u0641\u062A\u0648\u062D\u0629",
    paletteId: "ink-night",
    background: { scene: "evidenceBoard", dim: 0.25 },
    title: { font: "Noto Kufi Arabic", weight: 900, size: 130, color: "#ffffff", effect: "none", y: 560, shadow: false, bg: "bars", bgColor: "#111111", bgOpacity: 0.9, bgPadding: 20 },
    subtitle: { font: "Cairo", weight: 700, size: 42, color: "#ffffff", y: 1330, bg: "bars", bgColor: "#b31414", bgOpacity: 0.95, bgPadding: 14 },
    textAboveLayers: true
  },
  {
    id: "s-navy",
    category: "security",
    name: "\u0627\u0644\u0642\u0648\u0627\u062A \u0627\u0644\u0628\u062D\u0631\u064A\u0629",
    sample: "\u062D\u0631\u0651\u0627\u0633 \u0627\u0644\u0628\u062D\u0631",
    paletteId: "deep-sea",
    background: { scene: "lighthouse", dim: 0 },
    title: { font: "Alexandria", weight: 900, size: 140, color: "#eaf6ff", effect: "chrome", y: 980, shadow: true },
    subtitle: { font: "Alexandria", weight: 400, size: 40, color: "#cfe6ff", y: 1360 },
    frame: { style: "double", color: "#cfe6ff", width: 3, margin: 36, opacity: 0.7 },
    layers: { rain: 0.25 },
    textAboveLayers: true
  },
  {
    id: "s-strategy",
    category: "security",
    name: "\u0627\u0644\u0627\u0633\u062A\u0631\u0627\u062A\u064A\u062C\u064A\u0629 \u0627\u0644\u0639\u0633\u0643\u0631\u064A\u0629",
    sample: "\u0641\u0646 \u0627\u0644\u062D\u0631\u0628",
    paletteId: "military-olive",
    background: { scene: "tacticalMap", dim: 0.25 },
    title: { font: "Reem Kufi", weight: 700, size: 140, color: "#f2ecd2", effect: "gold", y: 560, shadow: true, bg: "fade", bgColor: "#0e130c", bgOpacity: 0.85, bgPadding: 28 },
    subtitle: { font: "Amiri", weight: 700, size: 44, color: "#e6dcb8", y: 1330 },
    frame: { style: "gold", color: "#d4af6a", width: 4, margin: 40 },
    textAboveLayers: true
  },
  {
    id: "c-sage",
    category: "calm",
    name: "\u0645\u0631\u064A\u0645\u064A\u0629",
    sample: "\u062F\u0641\u062A\u0631 \u0627\u0644\u0623\u0641\u0643\u0627\u0631",
    paletteId: "sage-light",
    title: { font: "Tajawal", weight: 700, size: 110, color: "#2f3d2a", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Tajawal", weight: 400, size: 38, color: "#4a5a44", y: 1340, shadow: false },
    frame: { style: "line", color: "#4a5a44", width: 2, margin: 60, opacity: 0.6 },
    textAboveLayers: true
  },
  {
    id: "c-lavender",
    category: "calm",
    name: "\u062E\u0632\u0627\u0645\u0649",
    sample: "\u0647\u0645\u0633\u0627\u062A",
    paletteId: "lavender-light",
    background: { scene: "watercolor", dim: 0 },
    title: { font: "Aref Ruqaa", weight: 700, size: 125, color: "#3a2a5a", effect: "none", y: 520, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#4a3a6a", y: 1340, shadow: false },
    shapes: [{ kind: "flourish", x: 500, y: 440, width: 320, height: 50, fill: "#6a5a8a", stroke: "#6a5a8a", opacity: 0.7 }],
    textAboveLayers: true
  },
  {
    id: "c-sand",
    category: "calm",
    name: "\u0631\u0645\u0644\u064A \u0647\u0627\u062F\u0626",
    sample: "\u062A\u0623\u0645\u0644\u0627\u062A",
    paletteId: "sand-light",
    title: { font: "Amiri", weight: 700, size: 120, color: "#3a2a14", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#5a4628", y: 1340, shadow: false },
    shapes: [{ kind: "line", x: 500, y: 470, width: 200, height: 20, stroke: "#8a6a3a", strokeWidth: 3 }, { kind: "line", x: 500, y: 880, width: 200, height: 20, stroke: "#8a6a3a", strokeWidth: 3 }],
    textAboveLayers: true
  },
  {
    id: "c-mist",
    category: "calm",
    name: "\u0636\u0628\u0627\u0628 \u0627\u0644\u0635\u0628\u0627\u062D",
    sample: "\u0635\u0628\u0627\u062D \u062C\u062F\u064A\u062F",
    paletteId: "ice-light",
    background: { scene: "mountainLake", dim: 0 },
    title: { font: "Alexandria", weight: 400, size: 110, color: "#1a2a3a", effect: "none", y: 130, shadow: false },
    subtitle: { font: "Alexandria", weight: 400, size: 36, color: "#e8f2fa", y: 1360, shadow: false },
    textAboveLayers: true
  },
  {
    id: "c-paper",
    category: "calm",
    name: "\u0648\u0631\u0642\u0629 \u0628\u064A\u0636\u0627\u0621",
    sample: "\u064A\u0648\u0645\u064A\u0627\u062A",
    paletteId: "ivory",
    background: { scene: "marbleWhite", dim: 0 },
    title: { font: "Markazi Text", weight: 700, size: 125, color: "#2a2622", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Markazi Text", weight: 400, size: 42, color: "#4a4440", y: 1330, shadow: false },
    frame: { style: "inset", color: "#b8a888", width: 2, margin: 60 },
    textAboveLayers: true
  },
  {
    id: "c-sea",
    category: "calm",
    name: "\u0645\u0648\u062C \u0647\u0627\u062F\u0626",
    sample: "\u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0637\u0626",
    paletteId: "ice-light",
    background: { scene: "paperLayers", dim: 0 },
    title: { font: "Beiruti", weight: 700, size: 120, color: "#ffffff", effect: "none", y: 170, shadow: true },
    subtitle: { font: "Beiruti", weight: 400, size: 40, color: "#0e3a4a", y: 1360, shadow: false },
    textAboveLayers: true
  },
  {
    id: "c-clouds",
    category: "calm",
    name: "\u063A\u064A\u0648\u0645 \u0630\u0647\u0628\u064A\u0629",
    sample: "\u0633\u0643\u064A\u0646\u0629",
    paletteId: "peach",
    background: { scene: "goldenClouds", dim: 0 },
    title: { font: "Ruwudu", weight: 700, size: 130, color: "#fff8ec", effect: "cinematic", y: 560, shadow: true },
    subtitle: { font: "Amiri", weight: 400, size: 42, color: "#fff2e0", y: 1340 },
    textAboveLayers: true
  },
  {
    id: "c-mint",
    category: "calm",
    name: "\u0646\u0639\u0646\u0627\u0639\u064A",
    sample: "\u062E\u0648\u0627\u0637\u0631",
    paletteId: "mint-light",
    title: { font: "Zain", weight: 700, size: 125, color: "#1e3a2e", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Zain", weight: 400, size: 40, color: "#2e5a46", y: 1340, shadow: false },
    shapes: [{ kind: "circle", x: 500, y: 620, width: 640, height: 640, fill: "#ffffff", opacity: 0.55, behind: true }],
    textAboveLayers: true
  },
  {
    id: "c-rose",
    category: "calm",
    name: "\u0648\u0631\u062F\u064A \u0646\u0627\u0639\u0645",
    sample: "\u0631\u0633\u0627\u0626\u0644",
    paletteId: "rose-light",
    title: { font: "Aref Ruqaa Ink", weight: 700, size: 125, color: "#5a2030", effect: "none", y: 560, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#6a3040", y: 1340, shadow: false },
    frame: { style: "double", color: "#b8707e", width: 2, margin: 56, opacity: 0.7 },
    textAboveLayers: true
  },
  {
    id: "c-notebook",
    category: "calm",
    name: "\u062F\u0641\u062A\u0631 \u0645\u0633\u0637\u0651\u0631",
    sample: "\u0645\u0644\u0627\u062D\u0638\u0627\u062A\u064A",
    paletteId: "paper-cream",
    background: { scene: "linedNotebook", dim: 0 },
    title: { font: "Playpen Sans Arabic", weight: 700, size: 110, color: "#1e3a6e", effect: "none", y: 110, shadow: false },
    subtitle: { font: "Playpen Sans Arabic", weight: 400, size: 38, color: "#1e3a6e", y: 1370, shadow: false },
    textAboveLayers: true
  },
  {
    id: "c-night",
    category: "calm",
    name: "\u0644\u064A\u0644 \u0647\u0627\u062F\u0626",
    sample: "\u0642\u0628\u0644 \u0627\u0644\u0646\u0648\u0645",
    paletteId: "night-violet",
    background: { scene: "moonLake", dim: 0 },
    title: { font: "Aref Ruqaa", weight: 700, size: 130, color: "#f0ecff", effect: "glow", glowColor: "#b8a8ff", y: 1e3, shadow: false },
    subtitle: { font: "Amiri", weight: 400, size: 40, color: "#d8d0f0", y: 1360 },
    layers: { stars: 0.2 },
    textAboveLayers: true
  },
  {
    id: "c-minimal",
    category: "calm",
    name: "\u0628\u0633\u0627\u0637\u0629 \u0647\u0627\u062F\u0626\u0629",
    sample: "\u0627\u0644\u0639\u064A\u0634 \u0628\u0628\u0633\u0627\u0637\u0629",
    paletteId: "ivory",
    title: { font: "Noto Sans Arabic", weight: 400, size: 105, color: "#2a2a2a", effect: "none", y: 620, shadow: false },
    subtitle: { font: "Noto Sans Arabic", weight: 400, size: 34, color: "#6a6a6a", y: 1380, shadow: false },
    shapes: [{ kind: "rect", x: 500, y: 560, width: 80, height: 6, fill: "#c9a04a" }],
    textAboveLayers: true
  }
];
const STYLE_RESET = { effect: "none", bg: "none", secondColor: "", rotation: 0, letterSpacing: 0, ring: false, ring2: false };
function applyTemplateToDoc(doc, tpl) {
  return fitTemplateDoc(doc, buildTemplateDoc(doc, tpl), tpl);
}
const TEMPLATE_SLOTS = ["tag", "publisher", "date"];
function fitTemplateDoc(prev, next, tpl) {
  const texts = { ...next.texts };
  for (const k of TEMPLATE_SLOTS) {
    if (!texts[k]) continue;
    if (tpl[k]) texts[k] = { ...texts[k], fromTemplate: true };
    else if (prev.texts[k]?.fromTemplate) texts[k] = { ...texts[k], visible: false, fromTemplate: false };
  }
  const t = texts.title;
  if (t && t.visible !== false) {
    const h = measureLines(t).length * t.size * (t.lineHeight || 1.2);
    const limit = COVER_H - 170;
    if (t.y + h > limit) texts.title = { ...t, y: Math.max(50, limit - h) };
  }
  return { ...next, texts };
}
function buildTemplateDoc(doc, tpl) {
  const layers = {};
  for (const o of ALL_OVERLAYS) {
    const v = tpl.layers?.[o.id];
    layers[o.id] = v !== void 0 ? { enabled: true, opacity: v } : { ...doc.layers[o.id], enabled: false };
  }
  return {
    ...doc,
    paletteId: tpl.customPalette ? "custom" : tpl.paletteId,
    frame: tpl.frame ? { ...tpl.frame, fromTemplate: true } : doc.frame?.fromTemplate ? null : doc.frame,
    customPalette: tpl.customPalette || doc.customPalette,
    texts: Object.fromEntries(
      Object.entries(doc.texts).map(([k, t]) => {
        const style = tpl[k];
        if (!style) return [k, k === "title" || k === "subtitle" ? { ...t, ...STYLE_RESET } : t];
        const { text, ...rest } = style;
        const base = k === "title" || k === "subtitle" ? { ...t, ...STYLE_RESET, x: t.x } : t;
        return [k, { ...base, ...rest, ...text && k !== "title" ? { text } : {} }];
      })
    ),
    shapes: [
      ...(doc.shapes || []).filter((sh) => !sh.fromTemplate),
      ...(tpl.shapes || []).map((sp) => createShape(sp.kind, { ...sp, fromTemplate: true }))
    ],
    background: tpl.background ? {
      src: getSceneUrl(tpl.background.scene),
      scene: tpl.background.scene,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      opacity: 1,
      dim: tpl.background.dim ?? 0.12,
      paletteMix: tpl.background.paletteMix ?? 0,
      blend: tpl.background.blend || "soft-light",
      hue: tpl.background.hue || 0,
      sat: tpl.background.sat ?? 1,
      bright: tpl.background.bright ?? 1,
      fromTemplate: true
    } : doc.background?.fromTemplate ? null : doc.background,
    images: tpl.imageStyle ? doc.images.map((img) => ({ ...img, ...tpl.imageStyle, backdrop: { ...img.backdrop || {}, ...tpl.imageStyle.backdrop || {} } })) : doc.images,
    layers,
    textAboveLayers: !!tpl.textAboveLayers,
    grade: tpl.grade ? { preset: tpl.grade, amount: tpl.gradeAmount ?? 0.6 } : { preset: "none", amount: doc.grade?.amount ?? 0.6 }
  };
}
function friendlyError(err) {
  const m = String(err && err.message || err || "");
  if (/Failed to fetch|NetworkError|Load failed|network|ERR_/i.test(m)) return "\u0644\u0627 \u064A\u0648\u062C\u062F \u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u0623\u0648 \u0627\u0644\u062E\u062F\u0645\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0627\u0644\u0622\u0646. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0648\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629";
  return m || "\u062D\u062F\u062B \u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639";
}
const AI_STYLE_SUFFIX = "cinematic dark moody book cover background art, dramatic lighting, atmospheric, film grain, highly detailed, vertical composition, empty space at top for title, no text, no letters, no watermark";
const AI_PRESETS = [
  { label: "\u0645\u062F\u064A\u0646\u0629 \u0645\u062F\u0645\u0651\u0631\u0629 \u062A\u062D\u062A \u0627\u0644\u0645\u0637\u0631 \u0644\u064A\u0644\u0627\u064B", prompt: "ruined destroyed city at night under heavy rain, wet reflective streets, smoke" },
  { label: "\u0635\u062D\u0631\u0627\u0621 \u0648\u0642\u0645\u0631", prompt: "vast desert dunes under a huge full moon, lone traveler silhouette, night" },
  { label: "\u0645\u0633\u062C\u062F \u0642\u062F\u064A\u0645 \u0639\u0646\u062F \u0627\u0644\u0641\u062C\u0631", prompt: "ancient mosque with minaret at dawn, golden mist, sun rays" },
  { label: "\u063A\u0627\u0628\u0629 \u0645\u0638\u0644\u0645\u0629 \u0648\u0636\u0628\u0627\u0628", prompt: "dark haunted forest with thick fog, twisted trees, faint light" },
  { label: "\u0642\u0644\u0639\u0629 \u0639\u0644\u0649 \u062C\u0628\u0644", prompt: "medieval fortress on a mountain cliff, stormy sky, eagles" },
  { label: "\u0633\u0627\u062D\u0629 \u0645\u0639\u0631\u0643\u0629 \u0642\u062F\u064A\u0645\u0629", prompt: "ancient battlefield with banners and dust, horsemen silhouettes, sunset" },
  { label: "\u0628\u062D\u0631 \u0647\u0627\u0626\u062C \u0648\u0633\u0641\u064A\u0646\u0629", prompt: "stormy ocean with a lonely old sailing ship, lightning, giant waves" },
  { label: "\u0645\u0643\u062A\u0628\u0629 \u0642\u062F\u064A\u0645\u0629", prompt: "old abandoned library with dusty books, candle light, cobwebs" },
  { label: "\u0634\u0627\u0631\u0639 \u0645\u0645\u0637\u0631 \u0628\u0623\u0636\u0648\u0627\u0621 \u0646\u064A\u0648\u0646", prompt: "rainy narrow alley at night with neon lights, lone figure with umbrella, noir" },
  { label: "\u0641\u0636\u0627\u0621 \u0648\u0643\u0648\u0627\u0643\u0628", prompt: "deep space nebula with a giant planet, stars, lone astronaut" }
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function generateAIBackground(prompt, { seed = Math.floor(Math.random() * 1e9), width = 1e3, height = 1500, enhanceStyle = true } = {}) {
  const text = (prompt || "").trim();
  if (!text) throw new Error("\u0627\u0643\u062A\u0628 \u0648\u0635\u0641\u0627\u064B \u0644\u0644\u062E\u0644\u0641\u064A\u0629 \u0623\u0648\u0644\u0627\u064B");
  const full = enhanceStyle ? `${text}, ${AI_STYLE_SUFFIX}` : text;
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(full)}?width=${width}&height=${height}&seed=${seed}&nologo=true`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15e4);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.status === 429 && attempt === 0) {
        await sleep(16e3);
        continue;
      }
      if (!res.ok) throw new Error(res.status === 429 ? "\u0627\u0644\u062E\u062F\u0645\u0629 \u0645\u0634\u063A\u0648\u0644\u0629 \u2014 \u0627\u0646\u062A\u0638\u0631 15 \u062B\u0627\u0646\u064A\u0629 \u0648\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629" : `\u0641\u0634\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F (\u0631\u0645\u0632 ${res.status})`);
      const blob = await res.blob();
      if (!blob.type.startsWith("image/")) throw new Error("\u0627\u0644\u062E\u062F\u0645\u0629 \u0644\u0645 \u062A\u064F\u0631\u062C\u0639 \u0635\u0648\u0631\u0629\u060C \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629");
      return URL.createObjectURL(blob);
    } catch (err) {
      if (err.name === "AbortError") throw new Error("\u0627\u0646\u062A\u0647\u062A \u0645\u0647\u0644\u0629 \u0627\u0644\u062A\u0648\u0644\u064A\u062F\u060C \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629");
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("\u0627\u0644\u062E\u062F\u0645\u0629 \u0645\u0634\u063A\u0648\u0644\u0629 \u2014 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F \u0642\u0644\u064A\u0644");
}
const ICON_SUGGESTIONS = [
  ["\u0633\u064A\u0641", "sword"],
  ["\u0647\u0644\u0627\u0644", "crescent"],
  ["\u0645\u0633\u062C\u062F", "mosque"],
  ["\u0643\u062A\u0627\u0628", "book"],
  ["\u062A\u0627\u062C", "crown"],
  ["\u062C\u0645\u062C\u0645\u0629", "skull"],
  ["\u0637\u0627\u0626\u0631", "bird"],
  ["\u0634\u062C\u0631\u0629", "tree"],
  ["\u0646\u062C\u0645\u0629", "star"],
  ["\u0631\u064A\u0634\u0629", "feather"],
  ["\u062F\u0631\u0639", "shield"],
  ["\u0645\u0641\u062A\u0627\u062D", "key"],
  ["\u0639\u064A\u0646", "eye"],
  ["\u0646\u0627\u0631", "fire"],
  ["\u0642\u0645\u0631", "moon"],
  ["\u062D\u0635\u0627\u0646", "horse"]
];
const PNG_SUGGESTIONS = [
  ["\u0623\u0633\u062F", "lion"],
  ["\u062D\u0635\u0627\u0646", "horse"],
  ["\u0646\u0633\u0631", "eagle"],
  ["\u0634\u062C\u0631\u0629", "tree"],
  ["\u0642\u0644\u0639\u0629", "castle"],
  ["\u0641\u0627\u0631\u0633", "knight"],
  ["\u0633\u064A\u0641", "sword"],
  ["\u0633\u0627\u0639\u0629", "clock"],
  ["\u0648\u0631\u062F\u0629", "rose"],
  ["\u063A\u0631\u0627\u0628", "crow"],
  ["\u0641\u0627\u0646\u0648\u0633", "lantern"],
  ["\u0630\u0626\u0628", "wolf"]
];
function translateQuery(q, table) {
  const t = q.trim();
  const hit = table.find(([ar]) => ar === t);
  return hit ? hit[1] : t;
}
async function searchIcons(query, limit = 64) {
  const res = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(query)}&limit=${limit}`);
  if (!res.ok) throw new Error("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0628\u062D\u062B \u0641\u064A \u0627\u0644\u0623\u064A\u0642\u0648\u0646\u0627\u062A");
  const json = await res.json();
  return json.icons || [];
}
function iconSvgUrl(name, color = "#d4af6a") {
  const [prefix, icon] = name.split(":");
  return `https://api.iconify.design/${prefix}/${icon}.svg?height=512&color=${encodeURIComponent(color)}`;
}
async function iconToPngUrl(name, color, size = 1024) {
  const svgText = await (await fetch(iconSvgUrl(name, color))).text();
  const svgUrl = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
  try {
    const img = await loadImage(svgUrl);
    const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(ratio >= 1 ? size : size * ratio);
    canvas.height = Math.round(ratio >= 1 ? size / ratio : size);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    return URL.createObjectURL(blob);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
const stripHtml = (s) => (s || "").replace(/<[^>]*>/g, "").trim();
async function searchCommonsPNG(query, limit = 50, hintTransparent = true) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: `${query}${hintTransparent ? " transparent" : ""} filemime:image/png`,
    gsrlimit: String(limit),
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "330"
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`);
  if (!res.ok) throw new Error("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0628\u062D\u062B \u0641\u064A \u0648\u064A\u0643\u064A\u0645\u064A\u062F\u064A\u0627");
  const json = await res.json();
  return Object.values(json.query?.pages || {}).map((p) => {
    const ii = p.imageinfo?.[0];
    if (!ii || ii.mime !== "image/png") return null;
    return {
      id: p.pageid,
      title: p.title.replace(/^File:/, "").replace(/\.png$/i, ""),
      thumb: ii.thumburl || ii.url,
      full: ii.url,
      width: ii.width,
      license: stripHtml(ii.extmetadata?.LicenseShortName?.value) || "\u062A\u0631\u062E\u064A\u0635 \u062D\u0631",
      artist: stripHtml(ii.extmetadata?.Artist?.value).slice(0, 60),
      page: ii.descriptionurl
    };
  }).filter(Boolean);
}
function hasTransparency(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const S = 48;
        const c = document.createElement("canvas");
        c.width = S;
        c.height = S;
        const ctx2 = c.getContext("2d", { willReadFrequently: true });
        ctx2.drawImage(img, 0, 0, S, S);
        const d = ctx2.getImageData(0, 0, S, S).data;
        let edge = 0, clear = 0;
        for (let y = 0; y < S; y++) {
          for (let x = 0; x < S; x++) {
            if (x > 3 && x < S - 4 && y > 3 && y < S - 4) continue;
            edge++;
            if (d[(y * S + x) * 4 + 3] < 40) clear++;
          }
        }
        resolve(clear / edge > 0.35);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = url;
  });
}
async function searchTransparentPNG(query, onProgress) {
  const [a, b] = await Promise.all([
    searchCommonsPNG(query, 50, true),
    searchCommonsPNG(query, 50, false).catch(() => [])
  ]);
  const seen = /* @__PURE__ */ new Set();
  const all = [...a, ...b].filter((it) => !seen.has(it.id) && seen.add(it.id));
  const out = [];
  let done = 0;
  await Promise.all(
    all.map(async (it) => {
      if (await hasTransparency(it.thumb)) out.push(it);
      onProgress?.(++done, all.length);
    })
  );
  return out;
}
async function fetchCommonsImage(item) {
  const candidates = [];
  if (item.width > 1280 && item.thumb) candidates.push(item.thumb.replace(/\/\d+px-/, "/1280px-"));
  candidates.push(item.full);
  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      return URL.createObjectURL(await res.blob());
    } catch {
    }
  }
  throw new Error("\u062A\u0639\u0630\u0651\u0631 \u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0635\u0648\u0631\u0629");
}
const APP_ID = "cover-studio";
const VERSION = 2;
function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
}
async function toDataURL(src) {
  if (!src || src.startsWith("data:")) return src;
  return blobToDataURL(await (await fetch(src)).blob());
}
async function toObjectURL(src) {
  if (!src || !src.startsWith("data:")) return src;
  return URL.createObjectURL(await (await fetch(src)).blob());
}
async function mapSources(doc, fn) {
  const out = JSON.parse(JSON.stringify(doc));
  for (const img of out.images) {
    img.src = await fn(img.src);
    if (img.originalSrc) img.originalSrc = img.originalSrc === doc.images.find((i) => i.id === img.id)?.src ? img.src : await fn(img.originalSrc);
  }
  for (const img of out.images) if (img.maskSrc) img.maskSrc = await fn(img.maskSrc);
  if (out.logo) out.logo.src = await fn(out.logo.src);
  if (out.background) out.background.src = await fn(out.background.src);
  return out;
}
async function serializeProject(doc) {
  const embedded = await mapSources(doc, toDataURL);
  return JSON.stringify({ app: APP_ID, version: VERSION, savedAt: (/* @__PURE__ */ new Date()).toISOString(), doc: embedded });
}
async function parseProject(file, defaults) {
  let json;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new Error("\u0627\u0644\u0645\u0644\u0641 \u0644\u064A\u0633 \u0645\u0634\u0631\u0648\u0639 \u063A\u0644\u0627\u0641 \u0635\u0627\u0644\u062D\u0627\u064B");
  }
  if (json.app !== APP_ID || !json.doc) throw new Error("\u0647\u0630\u0627 \u0627\u0644\u0645\u0644\u0641 \u0644\u064A\u0633 \u0645\u0646 \u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0627\u0644\u0623\u063A\u0644\u0641\u0629");
  const d = json.doc;
  const merged = {
    ...defaults,
    ...d,
    texts: Object.fromEntries(
      Object.keys(defaults.texts).map((k) => [k, { ...defaults.texts[k], ...d.texts?.[k] || {} }])
    ),
    layers: { ...defaults.layers, ...d.layers || {} },
    images: d.images || []
  };
  return mapSources(merged, toObjectURL);
}
function projectFileName(title) {
  const safe = (title || "\u063A\u0644\u0627\u0641").replace(/[\\/:*?"<>|\n]+/g, " ").trim().slice(0, 50) || "\u063A\u0644\u0627\u0641";
  return `${safe}.cover.json`;
}
const GRADES = [
  { id: "none", label: "\u0628\u062F\u0648\u0646", swatch: ["#333", "#333"] },
  { id: "tealOrange", label: "\u0633\u064A\u0646\u0645\u0627\u0626\u064A", swatch: ["#00808a", "#ff8a2a"] },
  { id: "cold", label: "\u0628\u0627\u0631\u062F", swatch: ["#1b3a6b", "#6aa0ff"] },
  { id: "warm", label: "\u0630\u0647\u0628\u064A \u062F\u0627\u0641\u0626", swatch: ["#5a2e00", "#ffb347"] },
  { id: "noir", label: "\u0623\u0628\u064A\u0636 \u0648\u0623\u0633\u0648\u062F", swatch: ["#111", "#ddd"] },
  { id: "bleach", label: "\u0628\u0627\u0647\u062A", swatch: ["#6d6a63", "#d8d0c0"] },
  { id: "crimson", label: "\u0642\u0631\u0645\u0632\u064A", swatch: ["#3a0008", "#e0102e"] },
  { id: "emerald", label: "\u0632\u0645\u0631\u062F\u064A", swatch: ["#06321f", "#2fbf8a"] },
  { id: "sepia", label: "\u0639\u062A\u064A\u0642", swatch: ["#3b2412", "#c89a5e"] }
];
const DEFAULT_GRADE = { preset: "none", amount: 0.6 };
function gradeLayers(grade, W, H) {
  const a = grade?.amount ?? 0.6;
  const vertical = (stops) => ({
    fillLinearGradientStartPoint: { x: 0, y: 0 },
    fillLinearGradientEndPoint: { x: 0, y: H },
    fillLinearGradientColorStops: stops
  });
  switch (grade?.preset) {
    case "tealOrange":
      return [
        { ...vertical([0, "#00808a", 0.55, "#1b3a4b", 1, "#ff8a2a"]), blend: "soft-light", opacity: a * 0.9 },
        { fill: "#ff9a40", blend: "overlay", opacity: a * 0.08 }
      ];
    case "cold":
      return [
        { fill: "#2a6cff", blend: "soft-light", opacity: a * 0.6 },
        { fill: "#808080", blend: "saturation", opacity: a * 0.3 }
      ];
    case "warm":
      return [
        { fill: "#ffb347", blend: "soft-light", opacity: a * 0.65 },
        { fill: "#5a2e00", blend: "multiply", opacity: a * 0.12 }
      ];
    case "noir":
      return [
        { fill: "#808080", blend: "saturation", opacity: Math.min(1, a * 1.4) },
        { ...vertical([0, "#ffffff", 1, "#000000"]), blend: "soft-light", opacity: a * 0.35 }
      ];
    case "bleach":
      return [
        { fill: "#808080", blend: "saturation", opacity: a * 0.6 },
        { fill: "#d8d0c0", blend: "soft-light", opacity: a * 0.45 }
      ];
    case "crimson":
      return [
        { fill: "#b0001e", blend: "soft-light", opacity: a * 0.75 },
        { fill: "#808080", blend: "saturation", opacity: a * 0.25 }
      ];
    case "emerald":
      return [{ fill: "#0f8a5f", blend: "soft-light", opacity: a * 0.75 }];
    case "sepia":
      return [
        { fill: "#808080", blend: "saturation", opacity: a * 0.85 },
        { fill: "#c08040", blend: "soft-light", opacity: a * 0.7 }
      ];
    default:
      return [];
  }
}
const D_TAU = Math.PI * 2;
const D_K = 0.5522847498;
function dEllipse(ctx2, rx, ry, cx = 0, cy = 0) {
  ctx2.moveTo(cx + rx, cy);
  ctx2.bezierCurveTo(cx + rx, cy + ry * D_K, cx + rx * D_K, cy + ry, cx, cy + ry);
  ctx2.bezierCurveTo(cx - rx * D_K, cy + ry, cx - rx, cy + ry * D_K, cx - rx, cy);
  ctx2.bezierCurveTo(cx - rx, cy - ry * D_K, cx - rx * D_K, cy - ry, cx, cy - ry);
  ctx2.bezierCurveTo(cx + rx * D_K, cy - ry, cx + rx, cy - ry * D_K, cx + rx, cy);
}
function dPoly(ctx2, pts) {
  pts.forEach(([x, y], i) => i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y));
  ctx2.closePath();
}
function dStarPts(n, R, r, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + i * Math.PI / n;
    const rr = i % 2 ? r : R;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return pts;
}
function dRoundRect(ctx2, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx2.moveTo(x + r, y);
  ctx2.lineTo(x + w - r, y);
  ctx2.arcTo(x + w, y, x + w, y + r, r);
  ctx2.lineTo(x + w, y + h - r);
  ctx2.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx2.lineTo(x + r, y + h);
  ctx2.arcTo(x, y + h, x, y + h - r, r);
  ctx2.lineTo(x, y + r);
  ctx2.arcTo(x, y, x + r, y, r);
  ctx2.closePath();
}
function dSeeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const SHAPE_CATEGORIES = [
  { id: "lines", label: "\u062E\u0637\u0648\u0637 \u0648\u0641\u0648\u0627\u0635\u0644" },
  { id: "frames", label: "\u0625\u0637\u0627\u0631\u0627\u062A \u0648\u0632\u0648\u0627\u064A\u0627" },
  { id: "shapes", label: "\u0623\u0634\u0643\u0627\u0644" },
  { id: "ornaments", label: "\u0632\u062E\u0627\u0631\u0641 \u0648\u0631\u0645\u0648\u0632" }
];
const D_GOLD = "#d4af6a";
const D_NONE = "rgba(0,0,0,0)";
const SHAPE_LIBRARY = [
  // ── خطوط وفواصل ──
  {
    id: "line",
    label: "\u062E\u0637",
    cat: "lines",
    w: 500,
    h: 20,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 4,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      ctx2.moveTo(-w / 2, 0);
      ctx2.lineTo(w / 2, 0);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "doubleLine",
    label: "\u062E\u0637 \u0645\u0632\u062F\u0648\u062C",
    cat: "lines",
    w: 500,
    h: 24,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      ctx2.moveTo(-w / 2, -h * 0.3);
      ctx2.lineTo(w / 2, -h * 0.3);
      ctx2.moveTo(-w / 2, h * 0.3);
      ctx2.lineTo(w / 2, h * 0.3);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "dots",
    label: "\u0646\u0642\u0627\u0637",
    cat: "lines",
    w: 500,
    h: 16,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      const n = Math.max(3, Math.round(w / (h * 2.2)));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + h / 2 + i * (w - h) / (n - 1);
        dEllipse(ctx2, h / 2, h / 2, x, 0);
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "divider",
    label: "\u0641\u0627\u0635\u0644 \u0628\u0645\u0639\u064A\u0651\u0646",
    cat: "lines",
    w: 560,
    h: 40,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 2.5,
    draw(ctx2, w, h, s) {
      const d = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(-w / 2, 0);
      ctx2.lineTo(-d * 2.2, 0);
      ctx2.moveTo(d * 2.2, 0);
      ctx2.lineTo(w / 2, 0);
      dPoly(ctx2, [[0, -d], [d, 0], [0, d], [-d, 0]]);
      dEllipse(ctx2, d * 0.32, d * 0.32, -d * 1.6, 0);
      dEllipse(ctx2, d * 0.32, d * 0.32, d * 1.6, 0);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "starDivider",
    label: "\u0641\u0627\u0635\u0644 \u0628\u0646\u062C\u0645\u0629",
    cat: "lines",
    w: 560,
    h: 60,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 2,
    draw(ctx2, w, h, s) {
      const R = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(-w / 2, 0);
      ctx2.lineTo(-R * 1.4, 0);
      ctx2.moveTo(R * 1.4, 0);
      ctx2.lineTo(w / 2, 0);
      ctx2.moveTo(-w / 2 + 20, -6);
      ctx2.lineTo(-R * 2, -6);
      ctx2.moveTo(R * 2, 6);
      ctx2.lineTo(w / 2 - 20, 6);
      dPoly(ctx2, dStarPts(8, R, R * 0.55, -Math.PI / 2));
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "wave",
    label: "\u062E\u0637 \u0645\u062A\u0645\u0648\u0651\u062C",
    cat: "lines",
    w: 500,
    h: 30,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      const n = 6, seg = w / n;
      ctx2.moveTo(-w / 2, 0);
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + i * seg;
        ctx2.bezierCurveTo(x0 + seg * 0.25, (i % 2 ? 1 : -1) * h / 2, x0 + seg * 0.75, (i % 2 ? 1 : -1) * h / 2, x0 + seg, 0);
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "brush",
    label: "\u0636\u0631\u0628\u0629 \u0641\u0631\u0634\u0627\u0629",
    cat: "lines",
    w: 640,
    h: 120,
    fill: "#8a1c1c",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const r = dSeeded(7);
      ctx2.beginPath();
      const n = 24;
      for (let i = 0; i <= n; i++) {
        const x = -w / 2 + w * i / n;
        const y = -h / 2 + (r() - 0.5) * h * 0.18 + (i === 0 || i === n ? h * 0.2 : 0);
        i ? ctx2.lineTo(x, y) : ctx2.moveTo(x + w * 0.02, y);
      }
      ctx2.lineTo(w / 2 + w * 0.02, 0);
      for (let i = n; i >= 0; i--) {
        const x = -w / 2 + w * i / n;
        ctx2.lineTo(x, h / 2 + (r() - 0.5) * h * 0.18 - (i === 0 || i === n ? h * 0.2 : 0));
      }
      ctx2.lineTo(-w / 2 - w * 0.03, h * 0.05);
      ctx2.closePath();
      ctx2.fillStrokeShape(s);
    }
  },
  // ── إطارات وزوايا ──
  {
    id: "frame",
    label: "\u0625\u0637\u0627\u0631",
    cat: "frames",
    w: 820,
    h: 1300,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 4,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      ctx2.rect(-w / 2, -h / 2, w, h);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "doubleFrame",
    label: "\u0625\u0637\u0627\u0631 \u0645\u0632\u062F\u0648\u062C",
    cat: "frames",
    w: 820,
    h: 1300,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      ctx2.rect(-w / 2, -h / 2, w, h);
      ctx2.rect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "roundFrame",
    label: "\u0625\u0637\u0627\u0631 \u0645\u0633\u062A\u062F\u064A\u0631",
    cat: "frames",
    w: 700,
    h: 300,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 4,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dRoundRect(ctx2, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.25);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "ornateFrame",
    label: "\u0625\u0637\u0627\u0631 \u0645\u0632\u062E\u0631\u0641",
    cat: "frames",
    w: 820,
    h: 1300,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2, c = Math.min(w, h) * 0.06;
      ctx2.beginPath();
      ctx2.moveTo(-hw + c, -hh);
      ctx2.lineTo(hw - c, -hh);
      ctx2.moveTo(hw, -hh + c);
      ctx2.lineTo(hw, hh - c);
      ctx2.moveTo(hw - c, hh);
      ctx2.lineTo(-hw + c, hh);
      ctx2.moveTo(-hw, hh - c);
      ctx2.lineTo(-hw, -hh + c);
      for (const [x, y] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) dPoly(ctx2, [[x, y - c], [x + c, y], [x, y + c], [x - c, y]]);
      for (const [x, y] of [[0, -hh], [0, hh], [-hw, 0], [hw, 0]]) dPoly(ctx2, [[x, y - c * 0.6], [x + c * 0.6, y], [x, y + c * 0.6], [x - c * 0.6, y]]);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "mihrabFrame",
    label: "\u0625\u0637\u0627\u0631 \u0645\u062D\u0631\u0627\u0628",
    cat: "frames",
    w: 600,
    h: 820,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 5,
    draw(ctx2, w, h, s) {
      traceBackdrop(ctx2, "mihrab", w, h);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "archFrame",
    label: "\u0625\u0637\u0627\u0631 \u0642\u0648\u0633",
    cat: "frames",
    w: 600,
    h: 820,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 5,
    draw(ctx2, w, h, s) {
      traceBackdrop(ctx2, "arch", w, h);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "ring",
    label: "\u062D\u0644\u0642\u0629",
    cat: "frames",
    w: 500,
    h: 500,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 5,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dEllipse(ctx2, w / 2, h / 2);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "corner",
    label: "\u0632\u0627\u0648\u064A\u0629 \u0645\u0632\u062E\u0631\u0641\u0629",
    cat: "frames",
    w: 180,
    h: 180,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 4,
    draw(ctx2, w, h, s) {
      const x0 = -w / 2, y0 = -h / 2;
      ctx2.beginPath();
      ctx2.moveTo(x0, y0 + h);
      ctx2.lineTo(x0, y0);
      ctx2.lineTo(x0 + w, y0);
      ctx2.moveTo(x0 + w * 0.18, y0 + h * 0.75);
      ctx2.lineTo(x0 + w * 0.18, y0 + h * 0.18);
      ctx2.lineTo(x0 + w * 0.75, y0 + h * 0.18);
      ctx2.moveTo(x0 + w * 0.18, y0 + h * 0.42);
      ctx2.quadraticCurveTo(x0 + w * 0.42, y0 + h * 0.42, x0 + w * 0.42, y0 + h * 0.18);
      dEllipse(ctx2, w * 0.05, w * 0.05, x0 + w * 0.06 + w * 0.03, y0 + h * 0.09);
      dPoly(ctx2, [[x0 + w * 0.3, y0 + h * 0.24], [x0 + w * 0.36, y0 + h * 0.3], [x0 + w * 0.3, y0 + h * 0.36], [x0 + w * 0.24, y0 + h * 0.3]]);
      ctx2.fillStrokeShape(s);
    }
  },
  // ── أشكال ──
  {
    id: "rect",
    label: "\u0645\u0633\u062A\u0637\u064A\u0644",
    cat: "shapes",
    w: 500,
    h: 160,
    fill: "#8a1c1c",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      ctx2.rect(-w / 2, -h / 2, w, h);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "roundRect",
    label: "\u0645\u0633\u062A\u0637\u064A\u0644 \u0645\u0633\u062A\u062F\u064A\u0631",
    cat: "shapes",
    w: 500,
    h: 160,
    fill: "#2c7a5e",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dRoundRect(ctx2, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.3);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "circle",
    label: "\u062F\u0627\u0626\u0631\u0629",
    cat: "shapes",
    w: 400,
    h: 400,
    fill: "#b3121f",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dEllipse(ctx2, w / 2, h / 2);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "triangle",
    label: "\u0645\u062B\u0644\u062B",
    cat: "shapes",
    w: 400,
    h: 350,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dPoly(ctx2, [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "diamond",
    label: "\u0645\u0639\u064A\u0651\u0646",
    cat: "shapes",
    w: 300,
    h: 400,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dPoly(ctx2, [[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]]);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "hexagon",
    label: "\u0633\u062F\u0627\u0633\u064A",
    cat: "shapes",
    w: 400,
    h: 360,
    fill: "#1e4f7a",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dPoly(ctx2, Array.from({ length: 6 }, (_, i) => [Math.cos(i * D_TAU / 6) * w / 2, Math.sin(i * D_TAU / 6) * h / 2]));
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "ribbon",
    label: "\u0634\u0631\u064A\u0637 \u0644\u0627\u0641\u062A\u0629",
    cat: "shapes",
    w: 640,
    h: 110,
    fill: "#8a1c1c",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2, n = h * 0.45;
      ctx2.beginPath();
      dPoly(ctx2, [[-hw, -hh], [hw, -hh], [hw - n, 0], [hw, hh], [-hw, hh], [-hw + n, 0]]);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "arrow",
    label: "\u0633\u0647\u0645",
    cat: "shapes",
    w: 400,
    h: 160,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2, head = Math.min(w * 0.35, h);
      ctx2.beginPath();
      dPoly(ctx2, [[-hw, -hh * 0.35], [hw - head, -hh * 0.35], [hw - head, -hh], [hw, 0], [hw - head, hh], [hw - head, hh * 0.35], [-hw, hh * 0.35]]);
      ctx2.fillStrokeShape(s);
    }
  },
  // ── زخارف ورموز ──
  {
    id: "star8",
    label: "\u0646\u062C\u0645\u0629 \u062B\u0645\u0627\u0646\u064A\u0629",
    cat: "ornaments",
    w: 300,
    h: 300,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      for (const rot of [0, Math.PI / 4]) {
        dPoly(ctx2, [0, 1, 2, 3].map((k) => {
          const a = rot + k * (Math.PI / 2) + Math.PI / 4;
          return [Math.cos(a) * w / 2, Math.sin(a) * h / 2];
        }));
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "rosette",
    label: "\u0648\u0631\u062F\u0629 \u0625\u0633\u0644\u0627\u0645\u064A\u0629",
    cat: "ornaments",
    w: 320,
    h: 320,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      const R = Math.min(w, h) / 2;
      ctx2.beginPath();
      for (const rot of [0, Math.PI / 4]) {
        dPoly(ctx2, [0, 1, 2, 3].map((k) => {
          const a = rot + k * (Math.PI / 2) + Math.PI / 4;
          return [Math.cos(a) * R, Math.sin(a) * R];
        }));
      }
      dEllipse(ctx2, R * 0.45, R * 0.45);
      dEllipse(ctx2, R * 0.2, R * 0.2);
      dPoly(ctx2, Array.from({ length: 8 }, (_, i) => {
        const a = i * 3 % 8 * D_TAU / 8 + Math.PI / 8;
        return [Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72];
      }));
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "star5",
    label: "\u0646\u062C\u0645\u0629",
    cat: "ornaments",
    w: 300,
    h: 300,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dPoly(ctx2, dStarPts(5, Math.min(w, h) / 2, Math.min(w, h) * 0.2));
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "seal",
    label: "\u062E\u062A\u0645 \u0645\u0633\u0646\u0651\u0646",
    cat: "ornaments",
    w: 320,
    h: 320,
    fill: "#b3121f",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dPoly(ctx2, dStarPts(18, Math.min(w, h) / 2, Math.min(w, h) * 0.43));
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "crescent",
    label: "\u0647\u0644\u0627\u0644",
    cat: "ornaments",
    w: 300,
    h: 300,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const R = Math.min(w, h) / 2, d = R * 0.38, r = R * 0.86;
      const x = (R * R - r * r + d * d) / (2 * d);
      const y = Math.sqrt(Math.max(0, R * R - x * x));
      const t1 = Math.atan2(y, x);
      ctx2.beginPath();
      ctx2.arc(0, 0, R, t1, D_TAU - t1, false);
      ctx2.arc(d, 0, r, Math.atan2(-y, x - d), Math.atan2(y, x - d), true);
      ctx2.closePath();
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "flourish",
    label: "\u0632\u062E\u0631\u0641\u0629 \u0645\u0646\u062D\u0646\u064A\u0629",
    cat: "ornaments",
    w: 520,
    h: 90,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      for (const sgn of [-1, 1]) {
        ctx2.moveTo(sgn * hh * 0.6, 0);
        ctx2.bezierCurveTo(sgn * hw * 0.3, -hh, sgn * hw * 0.55, hh, sgn * hw * 0.8, 0);
        ctx2.quadraticCurveTo(sgn * hw * 0.9, -hh * 0.6, sgn * hw, -hh * 0.1);
      }
      dPoly(ctx2, [[0, -hh * 0.5], [hh * 0.5, 0], [0, hh * 0.5], [-hh * 0.5, 0]]);
      ctx2.fillStrokeShape(s);
    }
  },
  // ═════════ زخارف إضافية ═════════
  // ── خطوط ──
  {
    id: "dashed",
    label: "\u062E\u0637 \u0645\u062A\u0642\u0637\u0651\u0639",
    cat: "lines",
    w: 500,
    h: 10,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      const seg = h * 3, gap = h * 1.6;
      for (let x = -w / 2; x < w / 2; x += seg + gap) ctx2.rect(x, -h / 2, Math.min(seg, w / 2 - x), h);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "zigzag",
    label: "\u062E\u0637 \u0645\u062A\u0639\u0631\u0651\u062C",
    cat: "lines",
    w: 500,
    h: 30,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const x = -w / 2 + w * i / n, y = i % 2 ? h / 2 : -h / 2;
        i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "arrowLine",
    label: "\u062E\u0637 \u0628\u0633\u0647\u0645\u064A\u0646",
    cat: "lines",
    w: 500,
    h: 40,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      const a = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(-w / 2 + a, 0);
      ctx2.lineTo(w / 2 - a, 0);
      dPoly(ctx2, [[w / 2, 0], [w / 2 - a * 1.6, -a], [w / 2 - a * 1.6, a]]);
      dPoly(ctx2, [[-w / 2, 0], [-w / 2 + a * 1.6, -a], [-w / 2 + a * 1.6, a]]);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "swash",
    label: "\u062E\u0637 \u062E\u0637\u0651\u0627\u0637\u064A",
    cat: "lines",
    w: 560,
    h: 70,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(-hw, hh * 0.2);
      ctx2.bezierCurveTo(-hw * 0.4, -hh * 0.9, hw * 0.3, hh * 0.9, hw, -hh * 0.6);
      ctx2.bezierCurveTo(hw * 0.3, hh * 0.4, -hw * 0.4, -hh * 0.3, -hw, hh * 0.2);
      ctx2.closePath();
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "beadDivider",
    label: "\u0641\u0627\u0635\u0644 \u062E\u0631\u0632",
    cat: "lines",
    w: 560,
    h: 34,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 2,
    draw(ctx2, w, h, s) {
      const r = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(-w / 2, 0);
      ctx2.lineTo(w / 2, 0);
      for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
        const x = k * r * 3.2, rr = k === 0 ? r : r * (0.75 - Math.abs(k) * 0.12);
        if (k === 0) dPoly(ctx2, [[x, -rr], [x + rr, 0], [x, rr], [x - rr, 0]]);
        else dEllipse(ctx2, rr, rr, x, 0);
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "triDots",
    label: "\u062B\u0644\u0627\u062B \u0646\u0642\u0627\u0637",
    cat: "lines",
    w: 120,
    h: 40,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const r = Math.min(h / 2, w / 7);
      ctx2.beginPath();
      dEllipse(ctx2, r, r, -w / 3, 0);
      dEllipse(ctx2, r, r, 0, 0);
      dEllipse(ctx2, r, r, w / 3, 0);
      ctx2.fillStrokeShape(s);
    }
  },
  // ── إطارات ──
  {
    id: "bracketFrame",
    label: "\u0625\u0637\u0627\u0631 \u0632\u0648\u0627\u064A\u0627",
    cat: "frames",
    w: 820,
    h: 1300,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 5,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2, L = Math.min(w, h) * 0.15;
      ctx2.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx2.moveTo(sx * hw, sy * hh + -sy * L);
        ctx2.lineTo(sx * hw, sy * hh);
        ctx2.lineTo(sx * hw - sx * L, sy * hh);
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "octagonFrame",
    label: "\u0625\u0637\u0627\u0631 \u062B\u0645\u0627\u0646\u064A",
    cat: "frames",
    w: 600,
    h: 600,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 5,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dPoly(ctx2, Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * D_TAU / 8) * w / 2, Math.sin((i + 0.5) * D_TAU / 8) * h / 2]));
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "scallopFrame",
    label: "\u0625\u0637\u0627\u0631 \u0645\u0645\u0648\u0651\u062C",
    cat: "frames",
    w: 800,
    h: 1200,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 4,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2, r = 22;
      ctx2.beginPath();
      const edge = (x0, y0, x1, y1) => {
        const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / (r * 2)));
        for (let i = 0; i < n; i++) {
          const ax = x0 + (x1 - x0) * i / n, ay = y0 + (y1 - y0) * i / n;
          const bx = x0 + (x1 - x0) * (i + 1) / n, by = y0 + (y1 - y0) * (i + 1) / n;
          const nx = -(by - ay), ny = bx - ax;
          ctx2.quadraticCurveTo((ax + bx) / 2 + nx * 0.6, (ay + by) / 2 + ny * 0.6, bx, by);
        }
      };
      ctx2.moveTo(-hw, -hh);
      edge(-hw, -hh, hw, -hh);
      edge(hw, -hh, hw, hh);
      edge(hw, hh, -hw, hh);
      edge(-hw, hh, -hw, -hh);
      ctx2.closePath();
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "dotRing",
    label: "\u062D\u0644\u0642\u0629 \u0645\u0646\u0642\u0651\u0637\u0629",
    cat: "frames",
    w: 500,
    h: 500,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dEllipse(ctx2, w / 2, h / 2);
      for (let i = 0; i < 36; i++) {
        const a = i * D_TAU / 36;
        dEllipse(ctx2, 5, 5, Math.cos(a) * (w / 2 - 18), Math.sin(a) * (h / 2 - 18));
      }
      ctx2.moveTo(w / 2 - 34, 0);
      dEllipse(ctx2, w / 2 - 34, h / 2 - 34);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "shieldFrame",
    label: "\u062F\u0631\u0639",
    cat: "frames",
    w: 420,
    h: 520,
    fill: D_NONE,
    stroke: D_GOLD,
    strokeWidth: 5,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(-hw, -hh);
      ctx2.lineTo(hw, -hh);
      ctx2.lineTo(hw, -hh * 0.1);
      ctx2.bezierCurveTo(hw, hh * 0.5, hw * 0.4, hh * 0.8, 0, hh);
      ctx2.bezierCurveTo(-hw * 0.4, hh * 0.8, -hw, hh * 0.5, -hw, -hh * 0.1);
      ctx2.closePath();
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "cornerLeaf",
    label: "\u0632\u0627\u0648\u064A\u0629 \u0646\u0628\u0627\u062A\u064A\u0629",
    cat: "frames",
    w: 200,
    h: 200,
    fill: D_GOLD,
    stroke: D_GOLD,
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      const x0 = -w / 2, y0 = -h / 2;
      ctx2.beginPath();
      ctx2.moveTo(x0, y0 + h * 0.9);
      ctx2.quadraticCurveTo(x0, y0, x0 + w * 0.9, y0);
      for (const t of [0.3, 0.55, 0.8]) {
        const lx = x0 + w * t * 0.25, ly = y0 + h * (1 - t) * 0.9;
        ctx2.moveTo(lx, ly);
        ctx2.quadraticCurveTo(lx + w * 0.14, ly - h * 0.02, lx + w * 0.16, ly - h * 0.12);
        ctx2.quadraticCurveTo(lx + w * 0.02, ly - h * 0.1, lx, ly);
        const tx = x0 + w * (1 - t) * 0.9, ty = y0 + h * t * 0.25;
        ctx2.moveTo(tx, ty);
        ctx2.quadraticCurveTo(tx - w * 0.02, ty + h * 0.14, tx - w * 0.12, ty + h * 0.16);
        ctx2.quadraticCurveTo(tx - w * 0.1, ty + h * 0.02, tx, ty);
      }
      dEllipse(ctx2, w * 0.05, w * 0.05, x0 + w * 0.12, y0 + h * 0.12);
      ctx2.fillStrokeShape(s);
    }
  },
  // ── أشكال ──
  {
    id: "heart",
    label: "\u0642\u0644\u0628",
    cat: "shapes",
    w: 320,
    h: 300,
    fill: "#c8102e",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(0, hh);
      ctx2.bezierCurveTo(-hw * 1.1, hh * 0.1, -hw * 0.9, -hh * 1.1, 0, -hh * 0.45);
      ctx2.bezierCurveTo(hw * 0.9, -hh * 1.1, hw * 1.1, hh * 0.1, 0, hh);
      ctx2.closePath();
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "cloud",
    label: "\u063A\u064A\u0645\u0629",
    cat: "shapes",
    w: 480,
    h: 260,
    fill: "#f0ede8",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      dEllipse(ctx2, hw * 0.42, hh * 0.55, -hw * 0.45, hh * 0.25);
      dEllipse(ctx2, hw * 0.5, hh * 0.8, -hw * 0.05, -hh * 0.1);
      dEllipse(ctx2, hw * 0.4, hh * 0.6, hw * 0.45, hh * 0.2);
      ctx2.rect(-hw * 0.75, hh * 0.1, hw * 1.5, hh * 0.7);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "speech",
    label: "\u0641\u0642\u0627\u0639\u0629 \u0643\u0644\u0627\u0645",
    cat: "shapes",
    w: 460,
    h: 300,
    fill: "#f0ede8",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2, bh = hh * 0.7;
      ctx2.beginPath();
      dRoundRect(ctx2, -hw, -hh, w, bh * 2, bh * 0.5);
      dPoly(ctx2, [[-hw * 0.35, -hh + bh * 2 - 2], [-hw * 0.6, hh], [-hw * 0.05, -hh + bh * 2 - 2]]);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "scroll",
    label: "\u0644\u0641\u0627\u0641\u0629",
    cat: "shapes",
    w: 680,
    h: 160,
    fill: "#c9a974",
    stroke: "#5a3a18",
    strokeWidth: 3,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2, r = hh * 0.55;
      ctx2.beginPath();
      ctx2.rect(-hw + r, -hh * 0.7, w - r * 2, hh * 1.4);
      dEllipse(ctx2, r * 0.8, hh * 0.85, -hw + r, 0);
      dEllipse(ctx2, r * 0.8, hh * 0.85, hw - r, 0);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "semicircle",
    label: "\u0646\u0635\u0641 \u062F\u0627\u0626\u0631\u0629",
    cat: "shapes",
    w: 600,
    h: 300,
    fill: "#1e4f7a",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      ctx2.moveTo(-w / 2, h / 2);
      ctx2.bezierCurveTo(-w / 2, -h * 0.85, w / 2, -h * 0.85, w / 2, h / 2);
      ctx2.closePath();
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "drop",
    label: "\u0642\u0637\u0631\u0629",
    cat: "shapes",
    w: 220,
    h: 320,
    fill: "#2a7fd1",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(0, -hh);
      ctx2.bezierCurveTo(hw * 0.3, -hh * 0.4, hw, 0, hw, hh * 0.35);
      ctx2.bezierCurveTo(hw, hh * 1.05, -hw, hh * 1.05, -hw, hh * 0.35);
      ctx2.bezierCurveTo(-hw, 0, -hw * 0.3, -hh * 0.4, 0, -hh);
      ctx2.fillStrokeShape(s);
    }
  },
  // ── زخارف ورموز ──
  {
    id: "star12",
    label: "\u0646\u062C\u0645\u0629 \u0627\u062B\u0646\u0627 \u0639\u0634\u0631\u064A\u0629",
    cat: "ornaments",
    w: 320,
    h: 320,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      ctx2.beginPath();
      dPoly(ctx2, dStarPts(12, Math.min(w, h) / 2, Math.min(w, h) * 0.34));
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "lantern",
    label: "\u0641\u0627\u0646\u0648\u0633",
    cat: "ornaments",
    w: 180,
    h: 360,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      dEllipse(ctx2, hw * 0.18, hw * 0.18, 0, -hh + hw * 0.18);
      dPoly(ctx2, [[-hw * 0.5, -hh * 0.72], [hw * 0.5, -hh * 0.72], [hw * 0.75, -hh * 0.5], [-hw * 0.75, -hh * 0.5]]);
      dPoly(ctx2, [[-hw * 0.75, -hh * 0.46], [hw * 0.75, -hh * 0.46], [hw, hh * 0.2], [hw * 0.55, hh * 0.62], [-hw * 0.55, hh * 0.62], [-hw, hh * 0.2]]);
      dPoly(ctx2, [[-hw * 0.45, hh * 0.66], [hw * 0.45, hh * 0.66], [hw * 0.2, hh], [-hw * 0.2, hh]]);
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "mosque",
    label: "\u0645\u0633\u062C\u062F",
    cat: "ornaments",
    w: 520,
    h: 360,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(-hw * 0.45, hh * 0.05);
      ctx2.bezierCurveTo(-hw * 0.5, -hh * 0.75, hw * 0.5, -hh * 0.75, hw * 0.45, hh * 0.05);
      ctx2.closePath();
      dPoly(ctx2, [[-hw * 0.03, -hh * 0.62], [hw * 0.03, -hh * 0.62], [hw * 0.02, -hh * 0.85], [-hw * 0.02, -hh * 0.85]]);
      ctx2.rect(-hw * 0.6, hh * 0.05, hw * 1.2, hh * 0.95);
      for (const sx of [-1, 1]) {
        ctx2.rect(sx * hw * 0.82 - hw * 0.06, -hh * 0.6, hw * 0.12, hh * 1.6);
        dPoly(ctx2, [[sx * hw * 0.82 - hw * 0.08, -hh * 0.6], [sx * hw * 0.82 + hw * 0.08, -hh * 0.6], [sx * hw * 0.82, -hh * 0.95]]);
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "moonStar",
    label: "\u0647\u0644\u0627\u0644 \u0648\u0646\u062C\u0645\u0629",
    cat: "ornaments",
    w: 320,
    h: 300,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const R = Math.min(w, h) / 2, d = R * 0.38, r = R * 0.86;
      const x = (R * R - r * r + d * d) / (2 * d);
      const y = Math.sqrt(Math.max(0, R * R - x * x));
      const t1 = Math.atan2(y, x);
      ctx2.beginPath();
      ctx2.arc(-R * 0.15, 0, R, t1, D_TAU - t1, false);
      ctx2.arc(d - R * 0.15, 0, r, Math.atan2(-y, x - d), Math.atan2(y, x - d), true);
      ctx2.closePath();
      ctx2.save && ctx2.save();
      const pts = dStarPts(5, R * 0.3, R * 0.12).map(([px, py]) => [px + R * 0.55, py - R * 0.05]);
      dPoly(ctx2, pts);
      ctx2.restore && ctx2.restore();
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "sun",
    label: "\u0634\u0645\u0633",
    cat: "ornaments",
    w: 320,
    h: 320,
    fill: "#ffb347",
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const R = Math.min(w, h) / 2;
      ctx2.beginPath();
      dEllipse(ctx2, R * 0.5, R * 0.5);
      for (let i = 0; i < 12; i++) {
        const a = i * D_TAU / 12, b = a + 0.13, c = a - 0.13;
        dPoly(ctx2, [[Math.cos(c) * R * 0.6, Math.sin(c) * R * 0.6], [Math.cos(a) * R, Math.sin(a) * R], [Math.cos(b) * R * 0.6, Math.sin(b) * R * 0.6]]);
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "openBook",
    label: "\u0643\u062A\u0627\u0628 \u0645\u0641\u062A\u0648\u062D",
    cat: "ornaments",
    w: 420,
    h: 260,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      for (const sx of [-1, 1]) {
        ctx2.moveTo(sx * hw * 0.04, -hh * 0.75);
        ctx2.quadraticCurveTo(sx * hw * 0.5, -hh, sx * hw, -hh * 0.8);
        ctx2.lineTo(sx * hw, hh * 0.75);
        ctx2.quadraticCurveTo(sx * hw * 0.5, hh * 0.55, sx * hw * 0.04, hh);
        ctx2.closePath();
      }
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "quill",
    label: "\u0631\u064A\u0634\u0629 \u0642\u0644\u0645",
    cat: "ornaments",
    w: 160,
    h: 420,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx2.beginPath();
      ctx2.moveTo(0, hh);
      ctx2.quadraticCurveTo(-hw * 0.2, hh * 0.3, -hw, -hh * 0.4);
      ctx2.quadraticCurveTo(-hw * 0.4, -hh, hw * 0.3, -hh);
      ctx2.quadraticCurveTo(hw * 0.6, -hh * 0.2, 0, hh);
      ctx2.closePath();
      ctx2.fillStrokeShape(s);
    }
  },
  {
    id: "flower",
    label: "\u0632\u0647\u0631\u0629",
    cat: "ornaments",
    w: 300,
    h: 300,
    fill: D_GOLD,
    stroke: D_NONE,
    strokeWidth: 0,
    draw(ctx2, w, h, s) {
      const R = Math.min(w, h) / 2;
      ctx2.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * D_TAU / 8;
        const cx = Math.cos(a) * R * 0.55, cy = Math.sin(a) * R * 0.55;
        dEllipse(ctx2, R * 0.32, R * 0.32, cx, cy);
      }
      ctx2.fillStrokeShape(s);
    }
  }
];
const getShapeDef = (kind) => SHAPE_LIBRARY.find((s) => s.id === kind) || SHAPE_LIBRARY[0];
function drawShapePreview(canvas, kind, colors = {}) {
  const def = getShapeDef(kind);
  const ctx2 = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx2.clearRect(0, 0, W, H);
  const pad = 6;
  const sc = Math.min((W - pad * 2) / def.w, (H - pad * 2) / def.h);
  const fill = colors.fill ?? def.fill;
  const stroke = colors.stroke ?? def.stroke;
  ctx2.save();
  ctx2.translate(W / 2, H / 2);
  ctx2.scale(sc, sc);
  ctx2.fillStyle = fill;
  ctx2.strokeStyle = stroke;
  ctx2.lineWidth = Math.max(def.strokeWidth, 1.5 / sc);
  ctx2.lineJoin = "round";
  ctx2.fillStrokeShape = () => {
    if (fill && fill !== D_NONE) ctx2.fill();
    if (stroke && stroke !== D_NONE && def.strokeWidth > 0) ctx2.stroke();
  };
  def.draw(ctx2, def.w, def.h, null);
  ctx2.restore();
}
function createShape(kind, overrides = {}) {
  const def = getShapeDef(kind);
  return {
    id: `shp-${Math.random().toString(36).slice(2, 10)}`,
    kind,
    x: 500,
    y: 750,
    width: def.w,
    height: def.h,
    rotation: 0,
    opacity: 1,
    fill: def.fill,
    stroke: def.stroke,
    strokeWidth: def.strokeWidth,
    behind: false,
    ...overrides
  };
}
const TRANSPARENT = D_NONE;
function sceneRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const S_TAU = Math.PI * 2;
function vGrad(ctx2, w, h, stops, y0 = 0, y1 = h) {
  const g = ctx2.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
}
function glow(ctx2, x, y, r, color) {
  const g = ctx2.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx2.fillStyle = g;
  ctx2.beginPath();
  ctx2.arc(x, y, r, 0, S_TAU);
  ctx2.fill();
}
function ridge(ctx2, w, h, baseY, amp, rough, color, r, smooth = false) {
  ctx2.fillStyle = color;
  ctx2.beginPath();
  ctx2.moveTo(0, h);
  const n = smooth ? 6 : 40;
  let y = baseY;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    y = baseY + (r() - 0.5) * amp + Math.sin(i * rough) * amp * 0.35;
    pts.push([w * i / n, y]);
  }
  ctx2.lineTo(pts[0][0], pts[0][1]);
  if (smooth) {
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i - 1], [x, yy] = pts[i];
      ctx2.quadraticCurveTo(px + (x - px) * 0.5, py, (px + x) / 2, (py + yy) / 2);
    }
    ctx2.lineTo(w, pts[pts.length - 1][1]);
  } else {
    pts.forEach(([x, yy]) => ctx2.lineTo(x, yy));
  }
  ctx2.lineTo(w, h);
  ctx2.closePath();
  ctx2.fill();
}
function stars(ctx2, w, h, r, count, maxY) {
  for (let i = 0; i < count; i++) {
    const s = r();
    ctx2.fillStyle = `rgba(255,250,235,${0.3 + s * 0.7})`;
    ctx2.beginPath();
    ctx2.arc(r() * w, r() * maxY, (0.4 + s * s * 1.6) * (w / 1e3), 0, S_TAU);
    ctx2.fill();
  }
}
function moon(ctx2, x, y, R, color = "#f3ead2") {
  glow(ctx2, x, y, R * 3.2, "rgba(255,240,210,0.25)");
  ctx2.fillStyle = color;
  ctx2.beginPath();
  ctx2.arc(x, y, R, 0, S_TAU);
  ctx2.fill();
  ctx2.fillStyle = "rgba(150,140,120,0.18)";
  [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.35, 0.12]].forEach(([dx, dy, rr]) => {
    ctx2.beginPath();
    ctx2.arc(x + dx * R, y + dy * R, rr * R, 0, S_TAU);
    ctx2.fill();
  });
}
function camo(ctx2, w, h, r, cols) {
  ctx2.fillStyle = cols[0];
  ctx2.fillRect(0, 0, w, h);
  for (let c = 1; c < cols.length; c++) {
    ctx2.fillStyle = cols[c];
    for (let i = 0; i < 38; i++) {
      const cx = r() * w, cy = r() * h, R = w * (0.04 + r() * 0.08);
      const n = 14, pts = [];
      for (let j = 0; j < n; j++) {
        const a = j / n * S_TAU;
        const rr = R * (0.55 + r() * 0.75);
        pts.push([cx + Math.cos(a) * rr * 1.6, cy + Math.sin(a) * rr]);
      }
      ctx2.beginPath();
      pts.forEach(([x, y], j) => {
        const [nx, ny] = pts[(j + 1) % n];
        j ? ctx2.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2) : ctx2.moveTo((x + nx) / 2, (y + ny) / 2);
      });
      ctx2.closePath();
      ctx2.fill();
    }
  }
}
function clSpeck(ctx2, w, h, r, density, rgb, maxA, size = 1.4) {
  const k = w / 1e3, n = Math.round(density * (w / 1e3) * (h / 1500));
  for (let i = 0; i < n; i++) {
    ctx2.fillStyle = `rgba(${rgb},${r() * maxA})`;
    ctx2.fillRect(r() * w, r() * h, size * k + 0.5, size * k + 0.5);
  }
}
function clVignette(ctx2, w, h, a = 0.5, inner = 0.3) {
  const g = ctx2.createRadialGradient(w / 2, h / 2, h * inner, w / 2, h / 2, h * 0.8);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
}
function clCloth(ctx2, w, h, r, base, dark, light) {
  ctx2.fillStyle = base;
  ctx2.fillRect(0, 0, w, h);
  const step = Math.max(1.5, 3 * (w / 1e3));
  for (let y = 0; y < h; y += step) {
    ctx2.fillStyle = r() < 0.5 ? `rgba(${dark},${0.08 + r() * 0.14})` : `rgba(${light},${0.03 + r() * 0.06})`;
    ctx2.fillRect(0, y, w, step * 0.5);
  }
  for (let x = 0; x < w; x += step) {
    ctx2.fillStyle = r() < 0.5 ? `rgba(${dark},${0.06 + r() * 0.1})` : `rgba(${light},${0.02 + r() * 0.05})`;
    ctx2.fillRect(x, 0, step * 0.5, h);
  }
  for (let i = 0; i < 40; i++) glow(ctx2, r() * w, r() * h, w * (0.08 + r() * 0.2), `rgba(${r() < 0.5 ? dark : light},0.06)`);
  clSpeck(ctx2, w, h, r, 5e3, dark, 0.25);
}
function clBlind(ctx2, w, h, m, k, dark, light) {
  ctx2.lineWidth = 2.5 * k;
  ctx2.strokeStyle = `rgba(${dark},0.55)`;
  ctx2.strokeRect(m + 1.5 * k, m + 1.5 * k, w - 2 * m, h - 2 * m);
  ctx2.strokeStyle = `rgba(${light},0.22)`;
  ctx2.strokeRect(m - 1.5 * k, m - 1.5 * k, w - 2 * m, h - 2 * m);
}
function clFleuron(ctx2, x, y, s, rot, color) {
  ctx2.save();
  ctx2.translate(x, y);
  ctx2.rotate(rot);
  ctx2.fillStyle = color;
  ctx2.strokeStyle = color;
  ctx2.lineWidth = Math.max(1, s * 0.05);
  ctx2.beginPath();
  ctx2.moveTo(0, 0);
  ctx2.bezierCurveTo(s * 0.4, s * 0.08, s * 0.6, s * 0.35, s * 0.62, s * 0.62);
  ctx2.bezierCurveTo(s * 0.35, s * 0.6, s * 0.08, s * 0.4, 0, 0);
  ctx2.fill();
  [[1, 0], [0, 1]].forEach(([ax, ay]) => {
    const ex = ax * s * 0.78 + ay * s * 0.12, ey = ay * s * 0.78 + ax * s * 0.12;
    ctx2.beginPath();
    ctx2.moveTo(0, 0);
    ctx2.quadraticCurveTo(ax * s * 0.5 - ay * s * 0.04, ay * s * 0.5 - ax * s * 0.04, ex, ey);
    ctx2.stroke();
    ctx2.beginPath();
    ctx2.arc(ex + ay * s * 0.07, ey + ax * s * 0.07, s * 0.08, 0, S_TAU);
    ctx2.stroke();
  });
  ctx2.beginPath();
  ctx2.arc(s * 0.72, s * 0.72, s * 0.05, 0, S_TAU);
  ctx2.fill();
  ctx2.restore();
}
function clGiltFrame(ctx2, w, h, k, color, m, fleuron = 60) {
  ctx2.strokeStyle = color;
  ctx2.lineWidth = 3.5 * k;
  ctx2.strokeRect(m, m, w - 2 * m, h - 2 * m);
  ctx2.lineWidth = 1.4 * k;
  const i = m + 14 * k;
  ctx2.strokeRect(i, i, w - 2 * i, h - 2 * i);
  if (!fleuron) return;
  const s = fleuron * k, j = i + 8 * k;
  clFleuron(ctx2, j, j, s, 0, color);
  clFleuron(ctx2, w - j, j, s, Math.PI / 2, color);
  clFleuron(ctx2, w - j, h - j, s, Math.PI, color);
  clFleuron(ctx2, j, h - j, s, -Math.PI / 2, color);
}
function clBevel(ctx2, x, y, w, h, d, raised, lightA = 0.18, darkA = 0.4) {
  const L = `rgba(255,255,255,${lightA})`, D = `rgba(0,0,0,${darkA})`;
  const quad = (pts, c) => {
    ctx2.fillStyle = c;
    ctx2.beginPath();
    pts.forEach(([a, b], n) => n ? ctx2.lineTo(a, b) : ctx2.moveTo(a, b));
    ctx2.closePath();
    ctx2.fill();
  };
  quad([[x, y], [x + w, y], [x + w - d, y + d], [x + d, y + d]], raised ? L : D);
  quad([[x, y], [x + d, y + d], [x + d, y + h - d], [x, y + h]], raised ? L : D);
  quad([[x, y + h], [x + d, y + h - d], [x + w - d, y + h - d], [x + w, y + h]], raised ? D : L);
  quad([[x + w, y], [x + w, y + h], [x + w - d, y + h - d], [x + w - d, y + d]], raised ? D : L);
}
function clPaper(ctx2, w, h, r, top, bottom) {
  vGrad(ctx2, w, h, [[0, top], [1, bottom]]);
  for (let i = 0; i < 30; i++) glow(ctx2, r() * w, r() * h, w * (0.1 + r() * 0.25), `rgba(${r() < 0.5 ? "120,90,40" : "255,255,245"},0.05)`);
  clSpeck(ctx2, w, h, r, 2500, "90,70,40", 0.18, 1.2);
  const g = ctx2.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(110,80,30,0.22)");
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, w, h);
}
function clSpiral(ctx2, cx, cy, R, dir, turns = 1.6) {
  ctx2.beginPath();
  for (let t = 0; t <= 1; t += 0.02) {
    const a = dir * t * turns * S_TAU, rr = R * (1 - t * 0.85);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    t ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
  }
  ctx2.stroke();
}
const SCENES = [
  {
    id: "mountains",
    label: "\u062C\u0628\u0627\u0644 \u0627\u0644\u063A\u0631\u0648\u0628",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1b1030"], [0.35, "#6b2c4a"], [0.55, "#e0794a"], [0.7, "#f3b36a"]]);
      glow(ctx2, w * 0.5, h * 0.62, w * 0.35, "rgba(255,200,120,0.7)");
      ridge(ctx2, w, h, h * 0.6, h * 0.08, 0.7, "#5a2a45", r);
      ridge(ctx2, w, h, h * 0.68, h * 0.07, 1.1, "#3a1a33", r);
      ridge(ctx2, w, h, h * 0.76, h * 0.06, 1.7, "#22101f", r);
      ridge(ctx2, w, h, h * 0.86, h * 0.04, 2.3, "#120810", r);
    }
  },
  {
    id: "dunes",
    label: "\u0643\u062B\u0628\u0627\u0646 \u062A\u062D\u062A \u0627\u0644\u0642\u0645\u0631",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#070b1a"], [0.5, "#1c2547"], [0.75, "#3b3a5a"]]);
      stars(ctx2, w, h, r, 500, h * 0.55);
      moon(ctx2, w * 0.7, h * 0.2, w * 0.09);
      ridge(ctx2, w, h, h * 0.66, h * 0.1, 0.8, "#5a4636", r, true);
      ridge(ctx2, w, h, h * 0.75, h * 0.08, 1.3, "#3d2e22", r, true);
      ridge(ctx2, w, h, h * 0.86, h * 0.06, 1.9, "#211810", r, true);
    }
  },
  {
    id: "city",
    label: "\u0645\u062F\u064A\u0646\u0629 \u0644\u064A\u0644\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#05070f"], [0.6, "#16203d"], [0.85, "#3b2a4a"]]);
      stars(ctx2, w, h, r, 260, h * 0.45);
      glow(ctx2, w * 0.5, h * 0.85, w * 0.7, "rgba(255,140,80,0.25)");
      for (let layer = 0; layer < 3; layer++) {
        const shade2 = ["#141a2e", "#0d1122", "#070912"][layer];
        let x = -20;
        while (x < w) {
          const bw = (40 + r() * 90) * (w / 1e3);
          const bh = h * (0.18 + r() * 0.32) * (1 - layer * 0.18);
          const top = h - bh - layer * h * 0.02;
          ctx2.fillStyle = shade2;
          ctx2.fillRect(x, top, bw, h - top);
          if (layer > 0) {
            for (let wy = top + 10; wy < h - 10; wy += 14 * (w / 1e3)) {
              for (let wx = x + 6; wx < x + bw - 6; wx += 11 * (w / 1e3)) {
                if (r() < 0.32) {
                  ctx2.fillStyle = r() < 0.8 ? "rgba(255,210,140,0.85)" : "rgba(160,210,255,0.8)";
                  ctx2.fillRect(wx, wy, 4 * (w / 1e3), 6 * (w / 1e3));
                }
              }
            }
          }
          x += bw + 2;
        }
      }
    }
  },
  {
    id: "sea",
    label: "\u0628\u062D\u0631 \u0647\u0627\u0626\u062C",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0b1621"], [0.45, "#2a3e52"], [0.55, "#5d7387"]]);
      glow(ctx2, w * 0.3, h * 0.3, w * 0.5, "rgba(200,220,235,0.25)");
      for (let i = 0; i < 9; i++) {
        const y = h * (0.5 + i * 0.06);
        const c = 40 - i * 3;
        ctx2.fillStyle = `rgb(${c - 20},${c + 15},${c + 30})`;
        ctx2.beginPath();
        ctx2.moveTo(0, h);
        ctx2.lineTo(0, y);
        const n = 10;
        for (let k = 0; k < n; k++) {
          const x0 = w * k / n, x1 = w * (k + 1) / n;
          ctx2.quadraticCurveTo((x0 + x1) / 2, y - (20 + r() * 50) * (w / 1e3) * (1 + i * 0.2), x1, y + (r() - 0.5) * 10);
        }
        ctx2.lineTo(w, h);
        ctx2.closePath();
        ctx2.fill();
        ctx2.strokeStyle = "rgba(220,235,245,0.18)";
        ctx2.lineWidth = 2;
        ctx2.stroke();
      }
    }
  },
  {
    id: "forest",
    label: "\u063A\u0627\u0628\u0629 \u0636\u0628\u0627\u0628\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#cfd6d4"], [0.5, "#8fa09c"], [1, "#2c3a36"]]);
      const tree = (x, base, th, color) => {
        ctx2.fillStyle = color;
        ctx2.beginPath();
        const tw = th * 0.32;
        ctx2.moveTo(x, base - th);
        for (let k = 1; k <= 4; k++) {
          ctx2.lineTo(x + tw * k / 4, base - th + th * k / 4.3);
          ctx2.lineTo(x + tw * k / 8, base - th + th * k / 4.3);
        }
        ctx2.lineTo(x + tw * 0.1, base);
        ctx2.lineTo(x - tw * 0.1, base);
        for (let k = 4; k >= 1; k--) {
          ctx2.lineTo(x - tw * k / 8, base - th + th * k / 4.3);
          ctx2.lineTo(x - tw * k / 4, base - th + th * k / 4.3);
        }
        ctx2.closePath();
        ctx2.fill();
      };
      const layers = ["rgba(110,128,124,0.6)", "rgba(70,88,84,0.8)", "#2f3f3b", "#1a2422"];
      layers.forEach((col, li) => {
        const base = h * (0.62 + li * 0.11);
        for (let i = 0; i < 18; i++) tree(r() * w * 1.1 - w * 0.05, base + r() * 20, h * (0.18 + li * 0.07) * (0.7 + r() * 0.6), col);
        const g = ctx2.createLinearGradient(0, base - h * 0.15, 0, base + h * 0.05);
        g.addColorStop(0, "rgba(210,218,216,0)");
        g.addColorStop(1, "rgba(210,218,216,0.35)");
        ctx2.fillStyle = g;
        ctx2.fillRect(0, base - h * 0.15, w, h * 0.2);
      });
    }
  },
  {
    id: "galaxy",
    label: "\u0645\u062C\u0631\u0651\u0629 \u0648\u0646\u062C\u0648\u0645",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#04030a"], [0.5, "#0d0a24"], [1, "#05030c"]]);
      ctx2.save();
      ctx2.translate(w / 2, h * 0.45);
      ctx2.rotate(-0.6);
      ctx2.scale(1, 0.32);
      glow(ctx2, 0, 0, w * 0.75, "rgba(120,90,200,0.35)");
      glow(ctx2, w * 0.1, 0, w * 0.45, "rgba(230,140,200,0.25)");
      glow(ctx2, -w * 0.15, 0, w * 0.3, "rgba(120,200,255,0.25)");
      ctx2.restore();
      stars(ctx2, w, h, r, 1600, h);
      for (let i = 0; i < 25; i++) glow(ctx2, r() * w, r() * h, (6 + r() * 14) * (w / 1e3), "rgba(255,250,240,0.8)");
    }
  },
  {
    id: "mosques",
    label: "\u0645\u0622\u0630\u0646 \u0648\u0642\u0628\u0627\u0628",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0f1a33"], [0.45, "#3a3a6a"], [0.7, "#c9734a"], [0.8, "#f2b462"]]);
      glow(ctx2, w * 0.5, h * 0.74, w * 0.45, "rgba(255,190,110,0.6)");
      moon(ctx2, w * 0.78, h * 0.16, w * 0.05);
      const base = h * 0.8, sil = "#120d14";
      ctx2.fillStyle = sil;
      ctx2.fillRect(0, base, w, h - base);
      const dome = (cx, R) => {
        ctx2.beginPath();
        ctx2.moveTo(cx - R, base);
        ctx2.bezierCurveTo(cx - R * 1.1, base - R * 1.5, cx + R * 1.1, base - R * 1.5, cx + R, base);
        ctx2.fill();
        ctx2.fillRect(cx - R * 0.04, base - R * 1.45, R * 0.08, R * 0.3);
      };
      const minaret = (x, mh, mw) => {
        ctx2.fillRect(x - mw / 2, base - mh, mw, mh);
        ctx2.fillRect(x - mw * 0.8, base - mh * 0.7, mw * 1.6, mw * 0.35);
        ctx2.beginPath();
        ctx2.moveTo(x - mw * 0.6, base - mh);
        ctx2.lineTo(x, base - mh - mw * 2.2);
        ctx2.lineTo(x + mw * 0.6, base - mh);
        ctx2.fill();
      };
      const k = w / 1e3;
      dome(w * 0.5, 170 * k);
      dome(w * 0.28, 90 * k);
      dome(w * 0.72, 90 * k);
      ctx2.fillRect(w * 0.18, base - 70 * k, w * 0.64, 70 * k);
      minaret(w * 0.12, 420 * k, 34 * k);
      minaret(w * 0.88, 420 * k, 34 * k);
      minaret(w * 0.36, 300 * k, 26 * k);
      minaret(w * 0.64, 300 * k, 26 * k);
      stars(ctx2, w, h, r, 160, h * 0.4);
    }
  },
  {
    id: "oldcity",
    label: "\u0642\u0645\u0631 \u0641\u0648\u0642 \u0645\u062F\u064A\u0646\u0629 \u0642\u062F\u064A\u0645\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#050913"], [0.6, "#1d2a3e"], [1, "#2b3346"]]);
      moon(ctx2, w * 0.5, h * 0.33, w * 0.24, "#efe3c3");
      stars(ctx2, w, h, r, 300, h * 0.5);
      const base = h * 0.83, k = w / 1e3;
      ctx2.fillStyle = "#0a0d14";
      let x = 0;
      while (x < w) {
        const bw = (60 + r() * 120) * k, bh = (90 + r() * 200) * k;
        ctx2.fillRect(x, base - bh, bw, h);
        if (r() < 0.35) {
          ctx2.beginPath();
          ctx2.moveTo(x, base - bh);
          ctx2.bezierCurveTo(x, base - bh - bw * 0.7, x + bw, base - bh - bw * 0.7, x + bw, base - bh);
          ctx2.fill();
        }
        if (r() < 0.25) ctx2.fillRect(x + bw * 0.4, base - bh - 120 * k, bw * 0.2, 120 * k);
        x += bw;
      }
    }
  },
  {
    id: "marble",
    label: "\u0631\u062E\u0627\u0645 \u0623\u0633\u0648\u062F",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#141416"], [1, "#0a0a0b"]]);
      for (let i = 0; i < 40; i++) glow(ctx2, r() * w, r() * h, (100 + r() * 300) * (w / 1e3), "rgba(60,60,66,0.25)");
      const vein = (alpha, width) => {
        let x = r() * w, y = -20, a = Math.PI / 2 + (r() - 0.5);
        ctx2.strokeStyle = `rgba(220,215,200,${alpha})`;
        ctx2.lineWidth = width * (w / 1e3);
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        while (y < h + 20 && x > -50 && x < w + 50) {
          a += (r() - 0.5) * 0.5;
          x += Math.cos(a) * 14 * (w / 1e3);
          y += Math.abs(Math.sin(a)) * 14 * (w / 1e3) + 2;
          ctx2.lineTo(x, y);
        }
        ctx2.stroke();
      };
      for (let i = 0; i < 8; i++) vein(0.25 + r() * 0.3, 1 + r() * 2.5);
      for (let i = 0; i < 16; i++) vein(0.08 + r() * 0.12, 0.6);
      for (let i = 0; i < 3; i++) vein(0.35, 1.5);
    }
  },
  {
    id: "goldMarble",
    label: "\u0631\u062E\u0627\u0645 \u0628\u0639\u0631\u0648\u0642 \u0630\u0647\u0628\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#ece7df"], [1, "#d9d2c6"]]);
      for (let i = 0; i < 30; i++) glow(ctx2, r() * w, r() * h, (120 + r() * 280) * (w / 1e3), "rgba(180,170,160,0.18)");
      const vein = (color, width) => {
        let x = r() * w, y = -20, a = Math.PI / 2 + (r() - 0.5) * 1.2;
        ctx2.strokeStyle = color;
        ctx2.lineWidth = width * (w / 1e3);
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        while (y < h + 20 && x > -60 && x < w + 60) {
          a += (r() - 0.5) * 0.45;
          x += Math.cos(a) * 16 * (w / 1e3);
          y += Math.abs(Math.sin(a)) * 16 * (w / 1e3) + 2;
          ctx2.lineTo(x, y);
        }
        ctx2.stroke();
      };
      for (let i = 0; i < 5; i++) vein("rgba(196,150,60,0.85)", 2 + r() * 2.5);
      for (let i = 0; i < 12; i++) vein("rgba(120,110,100,0.25)", 0.8);
    }
  },
  {
    id: "wood",
    label: "\u062E\u0634\u0628 \u062F\u0627\u0643\u0646",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#3a2414"], [1, "#24160c"]]);
      const k = w / 1e3;
      for (let i = 0; i < 160; i++) {
        const x = r() * w;
        ctx2.strokeStyle = `rgba(${r() < 0.5 ? "20,10,4" : "110,70,40"},${0.1 + r() * 0.25})`;
        ctx2.lineWidth = (0.6 + r() * 2.5) * k;
        ctx2.beginPath();
        ctx2.moveTo(x, 0);
        for (let y = 0; y <= h; y += 40 * k) ctx2.lineTo(x + Math.sin(y * 4e-3 + i) * 14 * k + (r() - 0.5) * 3, y);
        ctx2.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const cx = r() * w, cy = r() * h;
        for (let rr = 6; rr < 50; rr += 5) {
          ctx2.strokeStyle = "rgba(20,10,4,0.35)";
          ctx2.lineWidth = 1.2 * k;
          ctx2.beginPath();
          ctx2.ellipse(cx, cy, rr * 0.5 * k, rr * 1.6 * k, 0, 0, S_TAU);
          ctx2.stroke();
        }
      }
      for (let px = w / 4; px < w; px += w / 4) {
        ctx2.fillStyle = "rgba(0,0,0,0.45)";
        ctx2.fillRect(px, 0, 3 * k, h);
      }
    }
  },
  {
    id: "leather",
    label: "\u062C\u0644\u062F \u0639\u062A\u064A\u0642",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#5a2e1a"], [1, "#3a1c10"]]);
      for (let i = 0; i < 60; i++) glow(ctx2, r() * w, r() * h, (80 + r() * 200) * (w / 1e3), `rgba(${r() < 0.5 ? "30,12,4" : "120,70,40"},0.2)`);
      for (let i = 0; i < 9e3 * (w / 1e3) ** 2; i++) {
        ctx2.fillStyle = `rgba(0,0,0,${r() * 0.22})`;
        ctx2.fillRect(r() * w, r() * h, 1.5, 1.5);
      }
      const g = ctx2.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.75);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.6)");
      ctx2.fillStyle = g;
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3;
      ctx2.strokeStyle = "rgba(200,150,90,0.55)";
      ctx2.setLineDash([10 * k, 8 * k]);
      ctx2.lineWidth = 2 * k;
      ctx2.strokeRect(40 * k, 40 * k, w - 80 * k, h - 80 * k);
      ctx2.setLineDash([]);
    }
  },
  {
    id: "tiles",
    label: "\u0628\u0644\u0627\u0637 \u0625\u0633\u0644\u0627\u0645\u064A",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#0d3b4a";
      ctx2.fillRect(0, 0, w, h);
      const cell = 125 * (w / 1e3);
      const star = (cx, cy, R, rot, fill) => {
        ctx2.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = rot + i * Math.PI / 8;
          const rr = i % 2 ? R * 0.62 : R;
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
        }
        ctx2.closePath();
        ctx2.fillStyle = fill;
        ctx2.fill();
        ctx2.strokeStyle = "rgba(240,230,200,0.85)";
        ctx2.lineWidth = 2 * (w / 1e3);
        ctx2.stroke();
      };
      for (let y = 0; y <= h + cell; y += cell) {
        for (let x = 0; x <= w + cell; x += cell) {
          star(x, y, cell * 0.46, Math.PI / 8, "#1d6f86");
          star(x, y, cell * 0.22, 0, "#e2b14f");
          ctx2.fillStyle = "#9c2f2f";
          ctx2.beginPath();
          ctx2.arc(x + cell / 2, y + cell / 2, cell * 0.12, 0, S_TAU);
          ctx2.fill();
        }
      }
    }
  },
  {
    id: "hexagons",
    label: "\u062E\u0644\u0627\u064A\u0627 \u0633\u062F\u0627\u0633\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0b0f14"], [1, "#141c26"]]);
      const R = 46 * (w / 1e3), dx = R * Math.sqrt(3), dy = R * 1.5;
      for (let row = -1, y = 0; y < h + R; row++, y = row * dy) {
        for (let x = row % 2 ? dx / 2 : 0; x < w + dx; x += dx) {
          ctx2.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = Math.PI / 6 + i * S_TAU / 6;
            ctx2.lineTo(x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.92);
          }
          ctx2.closePath();
          const lit = r();
          ctx2.fillStyle = lit > 0.93 ? "rgba(212,175,106,0.55)" : `rgba(40,60,80,${0.15 + lit * 0.25})`;
          ctx2.fill();
          ctx2.strokeStyle = "rgba(120,160,200,0.18)";
          ctx2.lineWidth = 1.2;
          ctx2.stroke();
        }
      }
      glow(ctx2, w * 0.5, h * 0.45, w * 0.6, "rgba(60,120,200,0.18)");
    }
  },
  {
    id: "watercolor",
    label: "\u0623\u0644\u0648\u0627\u0646 \u0645\u0627\u0626\u064A\u0629",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#f4efe6";
      ctx2.fillRect(0, 0, w, h);
      const cols = ["200,90,110", "90,140,200", "230,170,80", "120,180,150", "160,110,200"];
      for (let i = 0; i < 26; i++) {
        const c = cols[Math.floor(r() * cols.length)];
        const x = r() * w, y = r() * h, rad = (120 + r() * 260) * (w / 1e3);
        for (let k = 0; k < 5; k++) glow(ctx2, x + (r() - 0.5) * rad * 0.5, y + (r() - 0.5) * rad * 0.5, rad * (0.6 + r() * 0.5), `rgba(${c},0.12)`);
      }
      for (let i = 0; i < 6e3 * (w / 1e3) ** 2; i++) {
        ctx2.fillStyle = `rgba(120,100,80,${r() * 0.08})`;
        ctx2.fillRect(r() * w, r() * h, 1.5, 1.5);
      }
    }
  },
  {
    id: "mesh",
    label: "\u062A\u062F\u0631\u0651\u062C \u0639\u0635\u0631\u064A",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#120d2a";
      ctx2.fillRect(0, 0, w, h);
      glow(ctx2, w * 0.15, h * 0.2, w * 0.8, "rgba(255,80,140,0.75)");
      glow(ctx2, w * 0.9, h * 0.35, w * 0.8, "rgba(90,110,255,0.7)");
      glow(ctx2, w * 0.4, h * 0.85, w * 0.9, "rgba(255,170,60,0.6)");
      glow(ctx2, w * 0.75, h * 0.95, w * 0.5, "rgba(60,220,200,0.45)");
    }
  },
  {
    id: "abstractWaves",
    label: "\u0623\u0645\u0648\u0627\u062C \u062A\u062C\u0631\u064A\u062F\u064A\u0629",
    draw(ctx2, w, h) {
      vGrad(ctx2, w, h, [[0, "#0b2140"], [1, "#04101f"]]);
      const cols = ["#103a6b", "#1a5590", "#2a74b5", "#d4af6a", "#f0dfb5"];
      cols.forEach((c, i) => {
        const y0 = h * (0.45 + i * 0.1);
        ctx2.fillStyle = c;
        ctx2.beginPath();
        ctx2.moveTo(0, h);
        ctx2.lineTo(0, y0);
        ctx2.bezierCurveTo(w * 0.3, y0 - h * 0.12, w * 0.6, y0 + h * 0.1, w, y0 - h * 0.05);
        ctx2.lineTo(w, h);
        ctx2.closePath();
        ctx2.globalAlpha = i >= 3 ? 0.9 : 0.85;
        ctx2.fill();
        ctx2.globalAlpha = 1;
      });
    }
  },
  {
    id: "velvet",
    label: "\u0645\u062E\u0645\u0644 \u0623\u062D\u0645\u0631",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#3a0610"], [1, "#1a0207"]]);
      const k = w / 1e3;
      for (let i = 0; i < 14; i++) {
        const x = w * i / 13 + (r() - 0.5) * 20;
        const g = ctx2.createLinearGradient(x - 40 * k, 0, x + 40 * k, 0);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, `rgba(${150 + r() * 60},20,40,0.35)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx2.fillStyle = g;
        ctx2.fillRect(x - 40 * k, 0, 80 * k, h);
      }
      glow(ctx2, w * 0.5, h * 0.25, w * 0.6, "rgba(255,190,120,0.18)");
    }
  },
  // ═════════════ مشاهد جديدة ═════════════
  {
    id: "library",
    label: "\u0645\u0643\u062A\u0628\u0629 \u0642\u062F\u064A\u0645\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#120b06"], [0.5, "#24160c"], [1, "#0b0704"]]);
      const k = w / 1e3;
      const shelfH = 150 * k;
      for (let y = 40 * k, row = 0; y < h; y += shelfH, row++) {
        let x = 20 * k;
        while (x < w - 20 * k) {
          const bw = (16 + r() * 26) * k;
          const bh = shelfH * (0.62 + r() * 0.28);
          const hue = [18, 28, 8, 40, 0, 200, 120][Math.floor(r() * 7)];
          const l = 12 + r() * 18;
          ctx2.fillStyle = `hsl(${hue},${30 + r() * 35}%,${l}%)`;
          const tilt = r() < 0.06;
          ctx2.save();
          ctx2.translate(x, y + shelfH - 12 * k);
          if (tilt) ctx2.rotate(-0.12);
          ctx2.fillRect(0, -bh, bw, bh);
          ctx2.fillStyle = `rgba(212,175,106,${0.25 + r() * 0.35})`;
          ctx2.fillRect(bw * 0.15, -bh * 0.82, bw * 0.7, 2 * k);
          ctx2.fillRect(bw * 0.15, -bh * 0.2, bw * 0.7, 2 * k);
          ctx2.restore();
          x += bw + (tilt ? 10 : 1.5) * k;
        }
        ctx2.fillStyle = "#2a170b";
        ctx2.fillRect(0, y + shelfH - 12 * k, w, 12 * k);
        ctx2.fillStyle = "rgba(0,0,0,0.5)";
        ctx2.fillRect(0, y + shelfH, w, 6 * k);
      }
      glow(ctx2, w * 0.5, h * 0.42, w * 0.9, "rgba(255,170,80,0.28)");
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.85)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "candle",
    label: "\u0634\u0645\u0639\u0629 \u0641\u064A \u0627\u0644\u0638\u0644\u0627\u0645",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#050302";
      ctx2.fillRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.6;
      glow(ctx2, cx, cy - w * 0.08, w * 0.85, "rgba(255,150,50,0.32)");
      glow(ctx2, cx, cy - w * 0.08, w * 0.3, "rgba(255,190,90,0.4)");
      const cw = w * 0.11, ch = h * 0.3;
      const g = ctx2.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
      g.addColorStop(0, "#3a2a1a");
      g.addColorStop(0.35, "#e9d9b8");
      g.addColorStop(1, "#4a3420");
      ctx2.fillStyle = g;
      ctx2.fillRect(cx - cw / 2, cy, cw, ch);
      ctx2.strokeStyle = "#111";
      ctx2.lineWidth = w * 4e-3;
      ctx2.beginPath();
      ctx2.moveTo(cx, cy);
      ctx2.lineTo(cx, cy - w * 0.025);
      ctx2.stroke();
      const fy = cy - w * 0.07;
      const fl = ctx2.createRadialGradient(cx, fy + w * 0.02, 0, cx, fy, w * 0.06);
      fl.addColorStop(0, "#fffbe8");
      fl.addColorStop(0.4, "#ffd27a");
      fl.addColorStop(1, "rgba(255,120,20,0)");
      ctx2.fillStyle = fl;
      ctx2.beginPath();
      ctx2.ellipse(cx, fy, w * 0.022, w * 0.055, 0, 0, S_TAU);
      ctx2.fill();
      const fg = ctx2.createLinearGradient(0, cy + ch, 0, h);
      fg.addColorStop(0, "#1a0f07");
      fg.addColorStop(1, "#030201");
      ctx2.fillStyle = fg;
      ctx2.fillRect(0, cy + ch, w, h - cy - ch);
    }
  },
  {
    id: "ruins",
    label: "\u0623\u0639\u0645\u062F\u0629 \u0623\u062B\u0631\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1a1426"], [0.45, "#7a3b2e"], [0.7, "#d98a4a"], [1, "#2a170e"]]);
      glow(ctx2, w * 0.5, h * 0.66, w * 0.5, "rgba(255,190,110,0.55)");
      const k = w / 1e3;
      const base = h * 0.8;
      ctx2.fillStyle = "#1a0e09";
      const cols = [[0.08, 0.5], [0.24, 0.42], [0.4, 0.3], [0.6, 0.33], [0.76, 0.47], [0.92, 0.25]];
      cols.forEach(([fx, top]) => {
        const cx = w * fx, cw = 62 * k, ty = h * top + r() * 40 * k;
        ctx2.fillRect(cx - cw / 2, ty, cw, base - ty);
        ctx2.fillRect(cx - cw * 0.75, ty - 14 * k, cw * 1.5, 18 * k);
        ctx2.fillRect(cx - cw * 0.75, base - 16 * k, cw * 1.5, 16 * k);
      });
      ctx2.fillRect(w * 0.36, h * 0.28, w * 0.28, 26 * k);
      ctx2.fillRect(0, base, w, h - base);
      ridge(ctx2, w, h, base + 20 * k, 20 * k, 2, "#0d0705", r);
    }
  },
  {
    id: "oasis",
    label: "\u0648\u0627\u062D\u0629 \u0646\u062E\u064A\u0644",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#2a1838"], [0.4, "#b0503e"], [0.6, "#f0a35a"], [0.62, "#5a3a2a"], [1, "#1a0f0a"]]);
      glow(ctx2, w * 0.62, h * 0.58, w * 0.3, "rgba(255,220,150,0.8)");
      ctx2.fillStyle = "rgba(255,190,120,0.25)";
      for (let i = 0; i < 40; i++) ctx2.fillRect(w * (0.45 + r() * 0.35), h * (0.63 + r() * 0.1), w * (0.03 + r() * 0.1), 2 * (w / 1e3));
      ridge(ctx2, w, h, h * 0.78, h * 0.05, 1, "#1a0d08", r, true);
      const palm = (x, y, s, lean) => {
        ctx2.strokeStyle = "#0c0604";
        ctx2.fillStyle = "#0c0604";
        ctx2.lineWidth = 9 * s;
        ctx2.lineCap = "round";
        const tx = x + lean * 120 * s, ty = y - 330 * s;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.quadraticCurveTo(x + lean * 20 * s, y - 180 * s, tx, ty);
        ctx2.stroke();
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.42 + (r() - 0.5) * 0.2;
          const len = (130 + r() * 50) * s;
          const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.6 + len * 0.45;
          ctx2.lineWidth = 3 * s;
          ctx2.beginPath();
          ctx2.moveTo(tx, ty);
          ctx2.quadraticCurveTo(tx + Math.cos(a) * len * 0.6, ty + Math.sin(a) * len * 0.6 - 30 * s, ex, ey);
          ctx2.stroke();
          for (let j = 1; j < 10; j++) {
            const t = j / 10;
            const px = tx + (ex - tx) * t, py = ty + (ey - ty) * t - Math.sin(t * Math.PI) * 30 * s;
            ctx2.lineWidth = 2 * s;
            ctx2.beginPath();
            ctx2.moveTo(px, py);
            ctx2.lineTo(px + 14 * s * Math.cos(a + 1.2), py + 22 * s);
            ctx2.stroke();
          }
        }
      };
      const k = w / 1e3;
      palm(w * 0.18, h * 0.84, 1.15 * k, 0.25);
      palm(w * 0.32, h * 0.82, 0.8 * k, -0.15);
      palm(w * 0.88, h * 0.86, 1 * k, -0.3);
    }
  },
  {
    id: "snowpeaks",
    label: "\u062C\u0628\u0627\u0644 \u0645\u062B\u0644\u062C\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#060b18"], [0.5, "#1d3354"], [0.8, "#6b86a8"]]);
      stars(ctx2, w, h, r, 350, h * 0.45);
      const peak = (bx, by, pw, ph, col, snow) => {
        ctx2.fillStyle = col;
        ctx2.beginPath();
        ctx2.moveTo(bx - pw, h);
        ctx2.lineTo(bx - pw * 0.4, by + ph * 0.5);
        ctx2.lineTo(bx, by);
        ctx2.lineTo(bx + pw * 0.35, by + ph * 0.4);
        ctx2.lineTo(bx + pw, h);
        ctx2.fill();
        ctx2.fillStyle = snow;
        ctx2.beginPath();
        ctx2.moveTo(bx, by);
        ctx2.lineTo(bx - pw * 0.22, by + ph * 0.28);
        ctx2.lineTo(bx - pw * 0.08, by + ph * 0.22);
        ctx2.lineTo(bx + pw * 0.05, by + ph * 0.3);
        ctx2.lineTo(bx + pw * 0.2, by + ph * 0.24);
        ctx2.closePath();
        ctx2.fill();
      };
      peak(w * 0.25, h * 0.42, w * 0.55, h * 0.5, "#2c3e5c", "#dfe9f5");
      peak(w * 0.75, h * 0.36, w * 0.6, h * 0.55, "#22324d", "#f2f6fb");
      peak(w * 0.5, h * 0.55, w * 0.45, h * 0.4, "#18253b", "#c8d6e8");
      ridge(ctx2, w, h, h * 0.86, h * 0.03, 1.4, "#e9f0f8", r, true);
      ctx2.fillStyle = "rgba(255,255,255,0.8)";
      for (let i = 0; i < 260; i++) {
        ctx2.beginPath();
        ctx2.arc(r() * w, r() * h, r() * 2.2 * (w / 1e3), 0, S_TAU);
        ctx2.fill();
      }
    }
  },
  {
    id: "seaSunrise",
    label: "\u0634\u0631\u0648\u0642 \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#14203a"], [0.3, "#5a4a7a"], [0.5, "#f29a6a"], [0.56, "#ffd6a0"], [0.56, "#3a3550"], [1, "#0a0c18"]]);
      glow(ctx2, w * 0.5, h * 0.56, w * 0.45, "rgba(255,200,120,0.6)");
      ctx2.fillStyle = "#fff1c8";
      ctx2.beginPath();
      ctx2.arc(w * 0.5, h * 0.56, w * 0.09, Math.PI, 0);
      ctx2.fill();
      for (let i = 0; i < 70; i++) {
        const y = h * 0.565 + Math.pow(r(), 1.6) * h * 0.42;
        const spread = (y - h * 0.56) / (h * 0.44);
        const len = w * (0.02 + r() * 0.12) * (1 + spread);
        ctx2.fillStyle = `rgba(255,${190 + r() * 50},${120 + r() * 60},${0.5 - spread * 0.35})`;
        ctx2.fillRect(w * 0.5 + (r() - 0.5) * w * (0.15 + spread * 0.6) - len / 2, y, len, (1.5 + spread * 3) * (w / 1e3));
      }
    }
  },
  {
    id: "rainyWindow",
    label: "\u0646\u0627\u0641\u0630\u0629 \u0645\u0645\u0637\u0631\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0b1220"], [1, "#1b2232"]]);
      const cols = ["255,170,80", "255,120,90", "120,190,255", "255,220,140", "200,120,255"];
      for (let i = 0; i < 70; i++) {
        const c = cols[Math.floor(r() * cols.length)];
        glow(ctx2, r() * w, h * (0.25 + r() * 0.7), w * (0.03 + r() * 0.09), `rgba(${c},${0.18 + r() * 0.3})`);
      }
      ctx2.fillStyle = "rgba(10,16,28,0.35)";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        const x = r() * w, y = r() * h, s = (1 + r() * r() * 7) * (w / 1e3);
        ctx2.fillStyle = "rgba(200,220,255,0.18)";
        ctx2.beginPath();
        ctx2.ellipse(x, y, s, s * 1.25, 0, 0, S_TAU);
        ctx2.fill();
        ctx2.fillStyle = "rgba(255,255,255,0.35)";
        ctx2.beginPath();
        ctx2.arc(x - s * 0.3, y - s * 0.4, s * 0.3, 0, S_TAU);
        ctx2.fill();
        if (s > 4 * (w / 1e3) && r() < 0.5) {
          ctx2.strokeStyle = "rgba(200,220,255,0.12)";
          ctx2.lineWidth = s * 0.6;
          ctx2.beginPath();
          ctx2.moveTo(x, y);
          ctx2.lineTo(x + (r() - 0.5) * 10, y + h * (0.05 + r() * 0.15));
          ctx2.stroke();
        }
      }
    }
  },
  {
    id: "goldenClouds",
    label: "\u063A\u064A\u0648\u0645 \u0630\u0647\u0628\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#2a1a2e"], [0.5, "#a0583a"], [1, "#f2c27a"]]);
      glow(ctx2, w * 0.55, h * 0.75, w * 0.6, "rgba(255,230,160,0.6)");
      for (let layer = 0; layer < 5; layer++) {
        const y0 = h * (0.15 + layer * 0.17);
        const tone = 40 + layer * 30;
        for (let i = 0; i < 34; i++) {
          const x = r() * w * 1.2 - w * 0.1, y = y0 + (r() - 0.5) * h * 0.08, R = w * (0.06 + r() * 0.1);
          const g = ctx2.createRadialGradient(x, y - R * 0.3, 0, x, y, R);
          g.addColorStop(0, `rgba(255,${180 + layer * 12},${tone + 60},0.3)`);
          g.addColorStop(0.7, `rgba(${150 + layer * 20},${70 + layer * 25},${tone},0.25)`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx2.fillStyle = g;
          ctx2.save();
          ctx2.translate(x, y);
          ctx2.scale(2.2, 0.8);
          ctx2.translate(-x, -y);
          ctx2.beginPath();
          ctx2.arc(x, y, R, 0, S_TAU);
          ctx2.fill();
          ctx2.restore();
        }
      }
    }
  },
  {
    id: "foggyRoad",
    label: "\u0637\u0631\u064A\u0642 \u0641\u064A \u0627\u0644\u0636\u0628\u0627\u0628",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#5d6670"], [0.45, "#9aa3a8"], [1, "#1b1e22"]]);
      const vy = h * 0.46;
      ctx2.fillStyle = "#26292d";
      ctx2.beginPath();
      ctx2.moveTo(w * 0.48, vy);
      ctx2.lineTo(w * 0.52, vy);
      ctx2.lineTo(w * 0.95, h);
      ctx2.lineTo(w * 0.05, h);
      ctx2.fill();
      ctx2.fillStyle = "rgba(230,220,180,0.55)";
      for (let i = 0; i < 12; i++) {
        const t0 = Math.pow(i / 12, 1.8), t1 = Math.pow((i + 0.5) / 12, 1.8);
        const y0 = vy + (h - vy) * t0, y1 = vy + (h - vy) * t1;
        const hw0 = w * 4e-3 * (1 + t0 * 4), hw1 = w * 4e-3 * (1 + t1 * 4);
        ctx2.beginPath();
        ctx2.moveTo(w / 2 - hw0, y0);
        ctx2.lineTo(w / 2 + hw0, y0);
        ctx2.lineTo(w / 2 + hw1, y1);
        ctx2.lineTo(w / 2 - hw1, y1);
        ctx2.fill();
      }
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 9; i++) {
          const t = Math.pow((i + 1) / 9, 1.6);
          const x = w / 2 + side * (w * 0.06 + t * w * 0.55);
          const y = vy + (h - vy) * t * 0.9;
          const th = h * (0.06 + t * 0.55);
          const a = 0.25 + t * 0.7;
          ctx2.fillStyle = `rgba(20,24,26,${a})`;
          ctx2.fillRect(x - 3 * t * (w / 300), y - th, 6 * t * (w / 300) + 2, th);
          ctx2.beginPath();
          ctx2.moveTo(x, y - th * 1.1);
          ctx2.lineTo(x - th * 0.18, y - th * 0.35);
          ctx2.lineTo(x + th * 0.18, y - th * 0.35);
          ctx2.fill();
        }
      }
      const f = ctx2.createLinearGradient(0, h * 0.25, 0, h * 0.7);
      f.addColorStop(0, "rgba(170,178,184,0)");
      f.addColorStop(0.5, "rgba(170,178,184,0.55)");
      f.addColorStop(1, "rgba(170,178,184,0)");
      ctx2.fillStyle = f;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "goldFoil",
    label: "\u0631\u0642\u0627\u0626\u0642 \u0630\u0647\u0628\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#6b4a1a"], [0.5, "#c9a04a"], [1, "#5a3c12"]]);
      for (let i = 0; i < 380; i++) {
        const x = r() * w, y = r() * h, s = w * (0.02 + r() * 0.08);
        const l = r();
        ctx2.fillStyle = l > 0.6 ? `rgba(255,236,170,${0.15 + r() * 0.3})` : `rgba(70,45,10,${0.1 + r() * 0.25})`;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        for (let j = 0; j < 4; j++) ctx2.lineTo(x + (r() - 0.5) * s * 2, y + (r() - 0.5) * s * 2);
        ctx2.closePath();
        ctx2.fill();
      }
      glow(ctx2, w * 0.3, h * 0.25, w * 0.5, "rgba(255,240,190,0.35)");
    }
  },
  {
    id: "artDeco",
    label: "\u0622\u0631\u062A \u062F\u064A\u0643\u0648",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#0b0b0d";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3;
      const R = 110 * k;
      ctx2.strokeStyle = "rgba(222,188,120,0.9)";
      ctx2.lineWidth = 2.4 * k;
      for (let row = 0; row * R * 0.5 < h + R; row++) {
        const y = row * R * 0.5;
        for (let col = -1; col * R < w + R; col++) {
          const x = col * R + (row % 2 ? R / 2 : 0);
          for (let ring = 1; ring <= 4; ring++) {
            ctx2.beginPath();
            ctx2.arc(x, y, R / 2 * (ring / 4), Math.PI, 0);
            ctx2.stroke();
          }
          ctx2.fillStyle = "#0b0b0d";
        }
      }
      const v = ctx2.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.7);
      v.addColorStop(0, "rgba(11,11,13,0.55)");
      v.addColorStop(0.5, "rgba(11,11,13,0.05)");
      v.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "smoke",
    label: "\u062F\u062E\u0627\u0646 \u0645\u0644\u0648\u0651\u0646",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#060508";
      ctx2.fillRect(0, 0, w, h);
      const cols = ["180,60,255", "255,80,140", "60,160,255", "255,150,60"];
      ctx2.globalCompositeOperation = "lighter";
      for (let s = 0; s < 4; s++) {
        const c = cols[s];
        let x = w * (0.2 + r() * 0.6), y = h;
        for (let i = 0; i < 90; i++) {
          x += (r() - 0.5) * w * 0.06 + Math.sin(i * 0.15 + s) * w * 0.012;
          y -= h * 0.011;
          glow(ctx2, x, y, w * (0.04 + i * 18e-4), `rgba(${c},${0.05})`);
        }
      }
      ctx2.globalCompositeOperation = "source-over";
    }
  },
  {
    id: "papyrus",
    label: "\u0648\u0631\u0642 \u0628\u0631\u062F\u064A",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#c9a96a";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const x = r() * w;
        ctx2.fillStyle = `rgba(${r() < 0.5 ? "120,85,35" : "235,210,150"},${0.08 + r() * 0.12})`;
        ctx2.fillRect(x, 0, (2 + r() * 10) * (w / 1e3), h);
      }
      for (let i = 0; i < 160; i++) {
        const y = r() * h;
        ctx2.fillStyle = `rgba(${r() < 0.5 ? "120,85,35" : "235,210,150"},${0.05 + r() * 0.08})`;
        ctx2.fillRect(0, y, w, (2 + r() * 8) * (w / 1e3));
      }
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(70,40,10,0.65)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "arabesque",
    label: "\u0623\u0631\u0627\u0628\u064A\u0633\u0643 \u0643\u0627\u0645\u0644",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#0d1a1a";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3, S = 125 * k;
      ctx2.strokeStyle = "rgba(222,188,120,0.85)";
      ctx2.lineWidth = 2.6 * k;
      const star = (cx, cy, R) => {
        ctx2.beginPath();
        for (let i = 0; i <= 16; i++) {
          const a = i * Math.PI / 8 - Math.PI / 2;
          const rr = i % 2 ? R * 0.62 : R;
          const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          i ? ctx2.lineTo(px, py) : ctx2.moveTo(px, py);
        }
        ctx2.stroke();
      };
      for (let y = 0; y < h + S; y += S) {
        for (let x = 0; x < w + S; x += S) {
          star(x, y, S * 0.48);
          star(x, y, S * 0.28);
          ctx2.beginPath();
          ctx2.moveTo(x + S * 0.48, y);
          ctx2.lineTo(x + S * 0.52, y);
          ctx2.stroke();
          ctx2.save();
          ctx2.translate(x + S / 2, y + S / 2);
          ctx2.rotate(Math.PI / 4);
          ctx2.strokeRect(-S * 0.14, -S * 0.14, S * 0.28, S * 0.28);
          ctx2.restore();
        }
      }
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.15, w / 2, h / 2, h * 0.7);
      v.addColorStop(0, "rgba(13,26,26,0.5)");
      v.addColorStop(1, "rgba(0,0,0,0.5)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "grainGradient",
    label: "\u062A\u062F\u0631\u0651\u062C \u062D\u0628\u064A\u0628\u064A",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1b1446"], [0.5, "#c2416b"], [1, "#f6a457"]]);
      glow(ctx2, w * 0.2, h * 0.3, w * 0.7, "rgba(90,60,255,0.45)");
      glow(ctx2, w * 0.85, h * 0.8, w * 0.6, "rgba(255,210,120,0.4)");
      const img = ctx2.getImageData(0, 0, w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (r() - 0.5) * 38;
        d[i] += n;
        d[i + 1] += n;
        d[i + 2] += n;
      }
      ctx2.putImageData(img, 0, 0);
    }
  },
  {
    id: "stormSky",
    label: "\u0633\u0645\u0627\u0621 \u0639\u0627\u0635\u0641\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#07090f"], [0.6, "#1d2433"], [1, "#0a0c12"]]);
      for (let i = 0; i < 90; i++) {
        const x = r() * w, y = r() * h * 0.7, R = w * (0.08 + r() * 0.15);
        const g = ctx2.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${60 + r() * 40},${70 + r() * 40},${95 + r() * 40},0.35)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx2.fillStyle = g;
        ctx2.beginPath();
        ctx2.arc(x, y, R, 0, S_TAU);
        ctx2.fill();
      }
      const bolt = (x, y, len, width, depth) => {
        ctx2.lineWidth = width;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        let cx = x, cy = y;
        const steps = 14;
        for (let i = 0; i < steps; i++) {
          cx += (r() - 0.5) * w * 0.06;
          cy += len / steps;
          ctx2.lineTo(cx, cy);
          if (depth < 2 && r() < 0.15) {
            ctx2.stroke();
            bolt(cx, cy, len * 0.4, width * 0.5, depth + 1);
            ctx2.lineWidth = width;
            ctx2.beginPath();
            ctx2.moveTo(cx, cy);
          }
        }
        ctx2.stroke();
      };
      glow(ctx2, w * 0.62, h * 0.35, w * 0.45, "rgba(160,190,255,0.25)");
      ctx2.strokeStyle = "rgba(225,235,255,0.95)";
      ctx2.shadowColor = "#9fbaff";
      ctx2.shadowBlur = 25 * (w / 1e3);
      bolt(w * 0.6, h * 0.12, h * 0.6, 4 * (w / 1e3), 0);
      ctx2.shadowBlur = 0;
      ridge(ctx2, w, h, h * 0.88, h * 0.04, 1.5, "#040508", r);
    }
  },
  {
    id: "lanterns",
    label: "\u0641\u0648\u0627\u0646\u064A\u0633 \u0631\u0645\u0636\u0627\u0646",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0a0718"], [0.7, "#24153a"], [1, "#120a1c"]]);
      stars(ctx2, w, h, r, 200, h);
      const k = w / 1e3;
      const lantern = (x, len, s) => {
        ctx2.strokeStyle = "rgba(212,175,106,0.6)";
        ctx2.lineWidth = 1.5 * k;
        ctx2.beginPath();
        ctx2.moveTo(x, 0);
        ctx2.lineTo(x, len);
        ctx2.stroke();
        const y = len;
        glow(ctx2, x, y + 70 * s, 200 * s, "rgba(255,170,60,0.35)");
        ctx2.fillStyle = "#b8914a";
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.lineTo(x - 26 * s, y + 30 * s);
        ctx2.lineTo(x + 26 * s, y + 30 * s);
        ctx2.fill();
        const body = ctx2.createLinearGradient(x - 34 * s, 0, x + 34 * s, 0);
        body.addColorStop(0, "#7a3a10");
        body.addColorStop(0.5, "#ffcf6a");
        body.addColorStop(1, "#7a3a10");
        ctx2.fillStyle = body;
        ctx2.beginPath();
        ctx2.moveTo(x - 26 * s, y + 30 * s);
        ctx2.lineTo(x - 36 * s, y + 80 * s);
        ctx2.lineTo(x - 22 * s, y + 125 * s);
        ctx2.lineTo(x + 22 * s, y + 125 * s);
        ctx2.lineTo(x + 36 * s, y + 80 * s);
        ctx2.lineTo(x + 26 * s, y + 30 * s);
        ctx2.fill();
        ctx2.strokeStyle = "#5a3a12";
        ctx2.lineWidth = 2 * s;
        for (let i = -1; i <= 1; i++) {
          ctx2.beginPath();
          ctx2.moveTo(x + i * 14 * s, y + 32 * s);
          ctx2.lineTo(x + i * 12 * s, y + 123 * s);
          ctx2.stroke();
        }
        ctx2.fillStyle = "#b8914a";
        ctx2.beginPath();
        ctx2.moveTo(x - 22 * s, y + 125 * s);
        ctx2.lineTo(x, y + 150 * s);
        ctx2.lineTo(x + 22 * s, y + 125 * s);
        ctx2.fill();
      };
      lantern(w * 0.2, h * 0.12, 1.1 * k);
      lantern(w * 0.45, h * 0.04, 0.8 * k);
      lantern(w * 0.7, h * 0.18, 1.3 * k);
      lantern(w * 0.9, h * 0.06, 0.7 * k);
      ctx2.fillStyle = "#f3ead2";
      ctx2.beginPath();
      ctx2.arc(w * 0.82, h * 0.72, w * 0.1, 0, S_TAU);
      ctx2.fill();
      ctx2.fillStyle = "#1b1030";
      ctx2.beginPath();
      ctx2.arc(w * 0.86, h * 0.7, w * 0.09, 0, S_TAU);
      ctx2.fill();
    }
  },
  {
    id: "aurora",
    label: "\u0634\u0641\u0642 \u0642\u0637\u0628\u064A",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#020611"], [0.7, "#0a1a2a"], [1, "#02050a"]]);
      stars(ctx2, w, h, r, 450, h * 0.7);
      ctx2.globalCompositeOperation = "lighter";
      for (let band = 0; band < 3; band++) {
        const col = ["60,255,170", "90,200,255", "170,90,255"][band];
        for (let i = 0; i < 120; i++) {
          const t = i / 120;
          const x = t * w;
          const y = h * (0.28 + band * 0.07) + Math.sin(t * 5 + band) * h * 0.07;
          const g = ctx2.createLinearGradient(x, y - h * 0.22, x, y);
          g.addColorStop(0, "rgba(0,0,0,0)");
          g.addColorStop(1, `rgba(${col},${0.05 + r() * 0.04})`);
          ctx2.fillStyle = g;
          ctx2.fillRect(x, y - h * 0.22, w / 100, h * 0.22 + 4);
        }
      }
      ctx2.globalCompositeOperation = "source-over";
      ridge(ctx2, w, h, h * 0.78, h * 0.08, 1.2, "#050a10", r);
      ridge(ctx2, w, h, h * 0.88, h * 0.04, 2, "#020406", r);
    }
  },
  {
    id: "oldPaper",
    label: "\u0648\u0631\u0642 \u0639\u062A\u064A\u0642",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#e4d3b0";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) glow(ctx2, r() * w, r() * h, w * (0.05 + r() * 0.18), `rgba(150,105,50,${0.06 + r() * 0.1})`);
      const img = ctx2.getImageData(0, 0, w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (r() - 0.5) * 16;
        d[i] += n;
        d[i + 1] += n;
        d[i + 2] += n;
      }
      ctx2.putImageData(img, 0, 0);
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, h * 0.72);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(90,55,15,0.6)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "bokeh",
    label: "\u0623\u0636\u0648\u0627\u0621 \u0630\u0647\u0628\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0a0805"], [1, "#1a120a"]]);
      ctx2.globalCompositeOperation = "lighter";
      for (let i = 0; i < 110; i++) {
        const x = r() * w, y = r() * h, R = w * (0.015 + r() * r() * 0.08);
        const a = 0.08 + r() * 0.25;
        ctx2.fillStyle = `rgba(255,${170 + r() * 60},${70 + r() * 60},${a})`;
        ctx2.beginPath();
        ctx2.arc(x, y, R, 0, S_TAU);
        ctx2.fill();
        ctx2.strokeStyle = `rgba(255,220,150,${a * 0.8})`;
        ctx2.lineWidth = 1.5 * (w / 1e3);
        ctx2.stroke();
      }
      ctx2.globalCompositeOperation = "source-over";
    }
  },
  {
    id: "caravan",
    label: "\u0642\u0627\u0641\u0644\u0629 \u0641\u064A \u0627\u0644\u0635\u062D\u0631\u0627\u0621",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#3a1a20"], [0.45, "#d0603a"], [0.62, "#ffc070"], [1, "#ffd890"]]);
      glow(ctx2, w * 0.3, h * 0.6, w * 0.3, "rgba(255,240,190,0.9)");
      ridge(ctx2, w, h, h * 0.7, h * 0.07, 0.9, "#7a3a20", r, true);
      ridge(ctx2, w, h, h * 0.8, h * 0.05, 1.4, "#3a180c", r, true);
      const k = w / 1e3;
      const camel = (x, y, s) => {
        ctx2.fillStyle = "#1a0a05";
        ctx2.strokeStyle = "#1a0a05";
        ctx2.lineCap = "round";
        ctx2.beginPath();
        ctx2.ellipse(x, y, 42 * s, 20 * s, 0, 0, S_TAU);
        ctx2.fill();
        ctx2.beginPath();
        ctx2.ellipse(x + 2 * s, y - 18 * s, 18 * s, 16 * s, 0, 0, S_TAU);
        ctx2.fill();
        ctx2.lineWidth = 8 * s;
        ctx2.beginPath();
        ctx2.moveTo(x - 36 * s, y - 5 * s);
        ctx2.quadraticCurveTo(x - 60 * s, y - 20 * s, x - 62 * s, y - 45 * s);
        ctx2.stroke();
        ctx2.beginPath();
        ctx2.ellipse(x - 68 * s, y - 46 * s, 12 * s, 6 * s, -0.2, 0, S_TAU);
        ctx2.fill();
        ctx2.lineWidth = 5 * s;
        [-28, -18, 22, 32].forEach((dx) => {
          ctx2.beginPath();
          ctx2.moveTo(x + dx * s, y + 10 * s);
          ctx2.lineTo(x + dx * s + 2 * s, y + 58 * s);
          ctx2.stroke();
        });
        ctx2.lineWidth = 6 * s;
        ctx2.beginPath();
        ctx2.moveTo(x + 2 * s, y - 34 * s);
        ctx2.lineTo(x + 2 * s, y - 62 * s);
        ctx2.stroke();
        ctx2.beginPath();
        ctx2.arc(x + 2 * s, y - 68 * s, 7 * s, 0, S_TAU);
        ctx2.fill();
      };
      [[0.3, 0.73, 1], [0.48, 0.725, 0.9], [0.64, 0.72, 0.8], [0.78, 0.716, 0.7]].forEach(([fx, fy, s]) => camel(w * fx, h * fy, s * k));
    }
  },
  {
    id: "inkSplash",
    label: "\u062D\u0628\u0631 \u0639\u0644\u0649 \u0648\u0631\u0642",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#efe6d4";
      ctx2.fillRect(0, 0, w, h);
      ctx2.fillStyle = "#0d0b0a";
      const blob = (cx, cy, R, n) => {
        const ph = [r() * 6, r() * 6, r() * 6];
        const pts = [];
        for (let i = 0; i < n; i++) {
          const a = i / n * S_TAU;
          const rr = R * (0.82 + 0.12 * Math.sin(a * 3 + ph[0]) + 0.08 * Math.sin(a * 7 + ph[1]) + 0.05 * Math.sin(a * 13 + ph[2]));
          pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
        ctx2.beginPath();
        pts.forEach(([x, y], i) => {
          const [nx, ny] = pts[(i + 1) % n];
          if (i === 0) ctx2.moveTo((x + nx) / 2, (y + ny) / 2);
          else ctx2.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
        });
        ctx2.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
        ctx2.closePath();
        ctx2.fill();
      };
      blob(w * 0.55, h * 0.62, w * 0.32, 60);
      for (let i = 0; i < 70; i++) {
        const a = r() * S_TAU, d = w * (0.3 + r() * 0.35);
        blob(w * 0.55 + Math.cos(a) * d, h * 0.62 + Math.sin(a) * d, w * (4e-3 + r() * r() * 0.03), 12);
      }
    }
  },
  // ═════════════ أمنية وعسكرية وبحثية ═════════════
  {
    id: "radar",
    label: "\u0634\u0627\u0634\u0629 \u0631\u0627\u062F\u0627\u0631",
    cat: "security",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#020a05";
      ctx2.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h * 0.5, R = w * 0.46, k = w / 1e3;
      ctx2.strokeStyle = "rgba(60,255,140,0.07)";
      ctx2.lineWidth = 1 * k;
      for (let x = 0; x < w; x += 40 * k) {
        ctx2.beginPath();
        ctx2.moveTo(x, 0);
        ctx2.lineTo(x, h);
        ctx2.stroke();
      }
      for (let y = 0; y < h; y += 40 * k) {
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        ctx2.lineTo(w, y);
        ctx2.stroke();
      }
      glow(ctx2, cx, cy, R * 1.1, "rgba(30,200,100,0.12)");
      ctx2.strokeStyle = "rgba(80,255,150,0.45)";
      ctx2.lineWidth = 2 * k;
      for (let i = 1; i <= 5; i++) {
        ctx2.beginPath();
        ctx2.arc(cx, cy, R * i / 5, 0, S_TAU);
        ctx2.stroke();
      }
      ctx2.lineWidth = 1 * k;
      for (let a = 0; a < 12; a++) {
        const t = a * Math.PI / 6;
        ctx2.beginPath();
        ctx2.moveTo(cx, cy);
        ctx2.lineTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R);
        ctx2.stroke();
      }
      for (let a = 0; a < 72; a++) {
        const t = a * Math.PI / 36, l = a % 6 ? 10 : 22;
        ctx2.beginPath();
        ctx2.moveTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R);
        ctx2.lineTo(cx + Math.cos(t) * (R - l * k), cy + Math.sin(t) * (R - l * k));
        ctx2.stroke();
      }
      const sweep = -0.6;
      for (let i = 0; i < 60; i++) {
        const a0 = sweep - i * 0.9 / 60;
        ctx2.fillStyle = `rgba(60,255,140,${0.22 * (1 - i / 60)})`;
        ctx2.beginPath();
        ctx2.moveTo(cx, cy);
        ctx2.arc(cx, cy, R, a0 - 0.016, a0);
        ctx2.closePath();
        ctx2.fill();
      }
      ctx2.strokeStyle = "rgba(160,255,200,0.9)";
      ctx2.lineWidth = 2.5 * k;
      ctx2.beginPath();
      ctx2.moveTo(cx, cy);
      ctx2.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
      ctx2.stroke();
      for (let i = 0; i < 9; i++) {
        const a = r() * S_TAU, d = R * (0.2 + r() * 0.75);
        glow(ctx2, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 14 * k, "rgba(120,255,170,0.9)");
      }
    }
  },
  {
    id: "tacticalMap",
    label: "\u062E\u0631\u064A\u0637\u0629 \u062A\u0643\u062A\u064A\u0643\u064A\u0629",
    cat: "security",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1c2418"], [1, "#0e130c"]]);
      const k = w / 1e3;
      const peaks = [[0.3, 0.3], [0.72, 0.55], [0.4, 0.8]].map(([x, y]) => [x * w, y * h]);
      peaks.forEach(([px, py], pi) => {
        const ph = r() * 10;
        for (let ring = 1; ring < 16; ring++) {
          const base = ring * 34 * k;
          ctx2.strokeStyle = ring % 5 === 0 ? "rgba(190,200,140,0.45)" : "rgba(170,185,120,0.2)";
          ctx2.lineWidth = (ring % 5 === 0 ? 2 : 1) * k;
          ctx2.beginPath();
          for (let i = 0; i <= 90; i++) {
            const a = i / 90 * S_TAU;
            const rr = base * (1 + 0.18 * Math.sin(a * 3 + ph + pi) + 0.1 * Math.sin(a * 5 + ring * 0.3));
            const x = px + Math.cos(a) * rr * 1.2, y = py + Math.sin(a) * rr;
            i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
          }
          ctx2.stroke();
        }
      });
      ctx2.strokeStyle = "rgba(220,220,180,0.18)";
      ctx2.lineWidth = 1 * k;
      for (let x = 0; x < w; x += 125 * k) {
        ctx2.beginPath();
        ctx2.moveTo(x, 0);
        ctx2.lineTo(x, h);
        ctx2.stroke();
      }
      for (let y = 0; y < h; y += 125 * k) {
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        ctx2.lineTo(w, y);
        ctx2.stroke();
      }
      ctx2.strokeStyle = "rgba(255,90,60,0.85)";
      ctx2.lineWidth = 4 * k;
      ctx2.setLineDash([18 * k, 12 * k]);
      ctx2.beginPath();
      ctx2.moveTo(w * 0.12, h * 0.9);
      ctx2.bezierCurveTo(w * 0.3, h * 0.6, w * 0.6, h * 0.75, w * 0.7, h * 0.45);
      ctx2.stroke();
      ctx2.setLineDash([]);
      [[0.7, 0.45], [0.3, 0.3]].forEach(([x, y]) => {
        ctx2.strokeStyle = "rgba(255,90,60,0.95)";
        ctx2.lineWidth = 3 * k;
        ctx2.beginPath();
        ctx2.arc(x * w, y * h, 26 * k, 0, S_TAU);
        ctx2.stroke();
        ctx2.beginPath();
        ctx2.moveTo(x * w - 40 * k, y * h);
        ctx2.lineTo(x * w + 40 * k, y * h);
        ctx2.moveTo(x * w, y * h - 40 * k);
        ctx2.lineTo(x * w, y * h + 40 * k);
        ctx2.stroke();
      });
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.7)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "camoWood",
    label: "\u062A\u0645\u0648\u064A\u0647 \u063A\u0627\u0628\u064A",
    cat: "military",
    draw(ctx2, w, h, r) {
      camo(ctx2, w, h, r, ["#4b5320", "#2f3a1e", "#6b5a3a", "#1c1f14"]);
    }
  },
  {
    id: "camoDesert",
    label: "\u062A\u0645\u0648\u064A\u0647 \u0635\u062D\u0631\u0627\u0648\u064A",
    cat: "military",
    draw(ctx2, w, h, r) {
      camo(ctx2, w, h, r, ["#c2a878", "#a68a5b", "#8a6f45", "#d9c49a"]);
    }
  },
  {
    id: "camoDigital",
    label: "\u062A\u0645\u0648\u064A\u0647 \u0631\u0642\u0645\u064A",
    cat: "military",
    draw(ctx2, w, h, r) {
      const cols = ["#5b6340", "#3d452b", "#7a7656", "#272b1c"];
      const px = Math.round(w / 90);
      ctx2.fillStyle = cols[0];
      ctx2.fillRect(0, 0, w, h);
      for (let c = 1; c < 4; c++) {
        for (let i = 0; i < 160; i++) {
          let x = Math.floor(r() * w / px) * px, y = Math.floor(r() * h / px) * px;
          ctx2.fillStyle = cols[c];
          for (let j = 0; j < 14; j++) {
            ctx2.fillRect(x, y, px * (1 + Math.floor(r() * 3)), px * (1 + Math.floor(r() * 2)));
            x += (Math.floor(r() * 3) - 1) * px;
            y += (Math.floor(r() * 3) - 1) * px;
          }
        }
      }
    }
  },
  {
    id: "hud",
    label: "\u0648\u0627\u062C\u0647\u0629 \u062A\u0643\u062A\u064A\u0643\u064A\u0629",
    cat: "security",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#03101a"], [1, "#061c2a"]]);
      const k = w / 1e3, c = "rgba(90,220,255,";
      glow(ctx2, w / 2, h / 2, w * 0.6, "rgba(40,160,220,0.18)");
      ctx2.strokeStyle = c + "0.6)";
      ctx2.lineWidth = 2 * k;
      const cx = w / 2, cy = h * 0.5;
      ctx2.beginPath();
      ctx2.arc(cx, cy, w * 0.22, 0, S_TAU);
      ctx2.stroke();
      ctx2.setLineDash([6 * k, 8 * k]);
      ctx2.beginPath();
      ctx2.arc(cx, cy, w * 0.3, 0, S_TAU);
      ctx2.stroke();
      ctx2.setLineDash([]);
      ctx2.lineWidth = 3 * k;
      for (let i = 0; i < 4; i++) {
        ctx2.beginPath();
        ctx2.arc(cx, cy, w * 0.36, i * Math.PI / 2 + 0.25, i * Math.PI / 2 + 1.3);
        ctx2.stroke();
      }
      ctx2.lineWidth = 1.5 * k;
      ctx2.beginPath();
      ctx2.moveTo(cx - w * 0.45, cy);
      ctx2.lineTo(cx - w * 0.08, cy);
      ctx2.moveTo(cx + w * 0.08, cy);
      ctx2.lineTo(cx + w * 0.45, cy);
      ctx2.moveTo(cx, cy - w * 0.45);
      ctx2.lineTo(cx, cy - w * 0.08);
      ctx2.moveTo(cx, cy + w * 0.08);
      ctx2.lineTo(cx, cy + w * 0.45);
      ctx2.stroke();
      const m = 50 * k, L = 120 * k;
      ctx2.lineWidth = 4 * k;
      ctx2.strokeStyle = c + "0.8)";
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx2.beginPath();
        ctx2.moveTo(x, y + sy * L);
        ctx2.lineTo(x, y);
        ctx2.lineTo(x + sx * L, y);
        ctx2.stroke();
      });
      ctx2.lineWidth = 1.5 * k;
      ctx2.strokeStyle = c + "0.55)";
      for (let i = 0; i <= 40; i++) {
        const x = w * 0.2 + w * 0.6 * i / 40, l = i % 5 ? 10 : 22;
        ctx2.beginPath();
        ctx2.moveTo(x, h * 0.08);
        ctx2.lineTo(x, h * 0.08 + l * k);
        ctx2.stroke();
      }
      for (let i = 0; i < 18; i++) {
        ctx2.fillStyle = c + (0.2 + r() * 0.5) + ")";
        ctx2.fillRect(w * 0.06 + i * 14 * k, h * 0.9 - r() * 90 * k, 8 * k, 4 * k + r() * 90 * k);
      }
      for (let i = 0; i < 6; i++) {
        ctx2.fillStyle = c + "0.35)";
        ctx2.fillRect(w * 0.7, h * (0.82 + i * 0.022), w * (0.08 + r() * 0.16), 6 * k);
      }
      ctx2.fillStyle = "rgba(0,0,0,0.12)";
      for (let y = 0; y < h; y += 4 * k) ctx2.fillRect(0, y, w, 1.5 * k);
    }
  },
  {
    id: "dossier",
    label: "\u0645\u0644\u0641 \u0633\u0631\u0651\u064A",
    cat: "security",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#c9a66b";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 20; i++) glow(ctx2, r() * w, r() * h, w * (0.1 + r() * 0.2), `rgba(120,80,30,${0.05 + r() * 0.08})`);
      const k = w / 1e3;
      ctx2.save();
      ctx2.translate(w * 0.5, h * 0.55);
      ctx2.rotate(-0.03);
      ctx2.fillStyle = "#efe8d8";
      ctx2.shadowColor = "rgba(0,0,0,0.35)";
      ctx2.shadowBlur = 20 * k;
      ctx2.fillRect(-w * 0.38, -h * 0.36, w * 0.76, h * 0.72);
      ctx2.shadowBlur = 0;
      for (let y = -h * 0.3; y < h * 0.32; y += 34 * k) {
        let x = -w * 0.33;
        while (x < w * 0.32) {
          const len = (40 + r() * 140) * k;
          ctx2.fillStyle = r() < 0.35 ? "#111" : "rgba(60,55,50,0.35)";
          ctx2.fillRect(x, y, Math.min(len, w * 0.33 - x), r() < 0.35 ? 20 * k : 6 * k);
          x += len + 14 * k;
        }
      }
      ctx2.restore();
      ctx2.save();
      ctx2.translate(w * 0.7, h * 0.22);
      ctx2.rotate(-0.25);
      ctx2.strokeStyle = "rgba(180,20,20,0.75)";
      ctx2.lineWidth = 8 * k;
      ctx2.strokeRect(-150 * k, -55 * k, 300 * k, 110 * k);
      ctx2.lineWidth = 3 * k;
      ctx2.strokeRect(-135 * k, -42 * k, 270 * k, 84 * k);
      ctx2.restore();
      ctx2.fillStyle = "#9a7b45";
      ctx2.fillRect(0, h * 0.07, w * 0.35, 40 * k);
    }
  },
  {
    id: "fingerprint",
    label: "\u0628\u0635\u0645\u0629",
    cat: "research",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#04080e"], [1, "#0a1622"]]);
      const k = w / 1e3, cx = w * 0.5, cy = h * 0.52;
      ctx2.strokeStyle = "rgba(80,200,255,0.55)";
      ctx2.lineCap = "round";
      for (let i = 1; i < 42; i++) {
        const rr = i * 9 * k;
        ctx2.lineWidth = 3 * k;
        ctx2.beginPath();
        let started = false;
        for (let a = 0; a <= S_TAU; a += 0.04) {
          if (Math.sin(a * 3 + i * 0.7) > 0.93 && r() < 0.5) {
            started = false;
            continue;
          }
          const x = cx + Math.cos(a) * rr * 0.78 * (1 + 0.05 * Math.sin(a * 2 + i * 0.2));
          const y = cy + Math.sin(a) * rr * (1 + 0.08 * Math.cos(a * 3));
          if (y > cy + h * 0.32) {
            started = false;
            continue;
          }
          started ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
          started = true;
        }
        ctx2.stroke();
      }
      const sy = cy - h * 0.05;
      const g = ctx2.createLinearGradient(0, sy - 60 * k, 0, sy + 6 * k);
      g.addColorStop(0, "rgba(80,220,255,0)");
      g.addColorStop(1, "rgba(120,240,255,0.55)");
      ctx2.fillStyle = g;
      ctx2.fillRect(0, sy - 60 * k, w, 66 * k);
      ctx2.fillStyle = "rgba(180,250,255,0.9)";
      ctx2.fillRect(0, sy, w, 3 * k);
    }
  },
  {
    id: "nightVision",
    label: "\u0631\u0624\u064A\u0629 \u0644\u064A\u0644\u064A\u0629",
    cat: "security",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0b2a0b"], [0.6, "#123d12"], [1, "#061806"]]);
      const k = w / 1e3;
      for (let i = 0; i < 9; i++) {
        ctx2.fillStyle = `rgba(20,${60 + r() * 40},20,0.8)`;
        const bw = w * (0.08 + r() * 0.12);
        ctx2.fillRect(r() * w, h * (0.45 + r() * 0.2), bw, h);
      }
      glow(ctx2, w * 0.6, h * 0.45, w * 0.5, "rgba(160,255,140,0.25)");
      const img = ctx2.getImageData(0, 0, w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (r() - 0.5) * 60;
        d[i] += n * 0.4;
        d[i + 1] += n;
        d[i + 2] += n * 0.3;
      }
      ctx2.putImageData(img, 0, 0);
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.62);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.95)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
      ctx2.strokeStyle = "rgba(190,255,170,0.7)";
      ctx2.lineWidth = 2 * k;
      ctx2.beginPath();
      ctx2.moveTo(w / 2 - 60 * k, h / 2);
      ctx2.lineTo(w / 2 + 60 * k, h / 2);
      ctx2.moveTo(w / 2, h / 2 - 60 * k);
      ctx2.lineTo(w / 2, h / 2 + 60 * k);
      ctx2.stroke();
      ctx2.fillStyle = "rgba(255,60,40,0.9)";
      ctx2.beginPath();
      ctx2.arc(w * 0.1, h * 0.06, 12 * k, 0, S_TAU);
      ctx2.fill();
    }
  },
  {
    id: "cyber",
    label: "\u0623\u0645\u0646 \u0633\u064A\u0628\u0631\u0627\u0646\u064A",
    cat: "security",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#020806";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3, fs = 22 * k;
      ctx2.font = `${fs}px monospace`;
      ctx2.textAlign = "center";
      for (let x = fs / 2; x < w; x += fs * 1.1) {
        const len = 8 + r() * 50, y0 = r() * h;
        for (let j = 0; j < len; j++) {
          const a = j / len;
          ctx2.fillStyle = j === Math.floor(len) - 1 ? "rgba(200,255,220,0.95)" : `rgba(40,255,120,${0.05 + a * 0.5})`;
          ctx2.fillText(r() < 0.5 ? "0" : "1", x, (y0 + j * fs) % h);
        }
      }
      glow(ctx2, w / 2, h * 0.45, w * 0.45, "rgba(0,0,0,0.75)");
      const cx = w / 2, cy = h * 0.45;
      ctx2.strokeStyle = "rgba(80,255,160,0.95)";
      ctx2.lineWidth = 14 * k;
      ctx2.shadowColor = "#3cff9a";
      ctx2.shadowBlur = 30 * k;
      ctx2.beginPath();
      ctx2.arc(cx, cy - 50 * k, 70 * k, Math.PI, 0);
      ctx2.stroke();
      ctx2.strokeRect(cx - 105 * k, cy - 50 * k, 210 * k, 170 * k);
      ctx2.beginPath();
      ctx2.arc(cx, cy + 20 * k, 16 * k, 0, S_TAU);
      ctx2.moveTo(cx, cy + 36 * k);
      ctx2.lineTo(cx, cy + 75 * k);
      ctx2.stroke();
      ctx2.shadowBlur = 0;
    }
  },
  {
    id: "circuit",
    label: "\u062F\u0627\u0626\u0631\u0629 \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A\u0629",
    cat: "research",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#04140f"], [1, "#021009"]]);
      const k = w / 1e3, step = 40 * k;
      ctx2.lineCap = "round";
      for (let n = 0; n < 70; n++) {
        let x = Math.round(r() * w / step) * step, y = Math.round(r() * h / step) * step;
        const a = 0.25 + r() * 0.55;
        ctx2.strokeStyle = `rgba(70,230,170,${a})`;
        ctx2.lineWidth = 3 * k;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        let dir = Math.floor(r() * 4);
        for (let s = 0; s < 4 + r() * 8; s++) {
          const len = step * (1 + Math.floor(r() * 4));
          const dx = [1, 0, -1, 0][dir], dy = [0, 1, 0, -1][dir];
          if (r() < 0.5) {
            x += dx * len;
            y += dy * len;
          } else {
            x += dx * len * 0.7 + (dir % 2 ? len * 0.7 : 0);
            y += dy * len * 0.7 + (dir % 2 ? 0 : len * 0.7);
          }
          ctx2.lineTo(x, y);
          dir = (dir + (r() < 0.5 ? 1 : 3)) % 4;
        }
        ctx2.stroke();
        ctx2.fillStyle = `rgba(120,255,200,${a + 0.2})`;
        ctx2.beginPath();
        ctx2.arc(x, y, 7 * k, 0, S_TAU);
        ctx2.fill();
        ctx2.fillStyle = "#021009";
        ctx2.beginPath();
        ctx2.arc(x, y, 3 * k, 0, S_TAU);
        ctx2.fill();
      }
      ctx2.fillStyle = "#0b2a20";
      ctx2.strokeStyle = "rgba(120,255,200,0.8)";
      ctx2.lineWidth = 3 * k;
      ctx2.fillRect(w * 0.35, h * 0.42, w * 0.3, w * 0.3);
      ctx2.strokeRect(w * 0.35, h * 0.42, w * 0.3, w * 0.3);
      glow(ctx2, w * 0.5, h * 0.42 + w * 0.15, w * 0.35, "rgba(60,255,170,0.18)");
    }
  },
  {
    id: "evidenceBoard",
    label: "\u0644\u0648\u062D\u0629 \u0627\u0644\u062A\u062D\u0642\u064A\u0642",
    cat: "research",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#7a5532";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 9e3; i++) {
        ctx2.fillStyle = `rgba(${r() < 0.5 ? "40,25,10" : "200,160,110"},${0.15 + r() * 0.2})`;
        ctx2.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
      }
      const k = w / 1e3;
      const pins = [];
      for (let i = 0; i < 9; i++) {
        const x = w * (0.12 + i % 3 * 0.36) + (r() - 0.5) * 80 * k, y = h * (0.12 + Math.floor(i / 3) * 0.32) + (r() - 0.5) * 80 * k;
        const pw = (150 + r() * 70) * k, ph = (r() < 0.5 ? 1.2 : 0.8) * pw;
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.rotate((r() - 0.5) * 0.25);
        ctx2.shadowColor = "rgba(0,0,0,0.5)";
        ctx2.shadowBlur = 14 * k;
        ctx2.shadowOffsetY = 6 * k;
        ctx2.fillStyle = r() < 0.4 ? "#e9e2cf" : r() < 0.5 ? "#3a3a3a" : "#f3e7a0";
        ctx2.fillRect(-pw / 2, 0, pw, ph);
        ctx2.shadowBlur = 0;
        ctx2.shadowOffsetY = 0;
        ctx2.fillStyle = "rgba(0,0,0,0.25)";
        for (let l = 0; l < 5; l++) ctx2.fillRect(-pw * 0.38, ph * (0.2 + l * 0.14), pw * (0.4 + r() * 0.35), 4 * k);
        ctx2.restore();
        pins.push([x, y + 10 * k]);
      }
      ctx2.strokeStyle = "rgba(200,20,20,0.9)";
      ctx2.lineWidth = 3.5 * k;
      [[0, 4], [4, 8], [1, 4], [4, 6], [2, 5], [3, 7]].forEach(([a, b]) => {
        ctx2.beginPath();
        ctx2.moveTo(...pins[a]);
        ctx2.quadraticCurveTo((pins[a][0] + pins[b][0]) / 2, (pins[a][1] + pins[b][1]) / 2 + 30 * k, ...pins[b]);
        ctx2.stroke();
      });
      pins.forEach(([x, y]) => {
        ctx2.fillStyle = "#c0161a";
        ctx2.beginPath();
        ctx2.arc(x, y, 10 * k, 0, S_TAU);
        ctx2.fill();
        ctx2.fillStyle = "rgba(255,255,255,0.6)";
        ctx2.beginPath();
        ctx2.arc(x - 3 * k, y - 3 * k, 3 * k, 0, S_TAU);
        ctx2.fill();
      });
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.7)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "battlefield",
    label: "\u0633\u0627\u062D\u0629 \u0645\u0639\u0631\u0643\u0629",
    cat: "military",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1a0f0c"], [0.45, "#7a2f12"], [0.7, "#d0672a"], [1, "#1a0b05"]]);
      for (let i = 0; i < 70; i++) {
        const x2 = r() * w, y = h * (0.15 + r() * 0.55), R = w * (0.06 + r() * 0.16);
        const g = ctx2.createRadialGradient(x2, y, 0, x2, y, R);
        g.addColorStop(0, `rgba(${30 + r() * 30},${20 + r() * 20},${15 + r() * 15},0.45)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx2.fillStyle = g;
        ctx2.beginPath();
        ctx2.arc(x2, y, R, 0, S_TAU);
        ctx2.fill();
      }
      glow(ctx2, w * 0.35, h * 0.68, w * 0.25, "rgba(255,170,60,0.55)");
      const base = h * 0.78, k = w / 1e3;
      ctx2.fillStyle = "#0c0705";
      let x = 0;
      while (x < w) {
        const bw = (60 + r() * 140) * k, bh = (80 + r() * 260) * k;
        ctx2.beginPath();
        ctx2.moveTo(x, base);
        ctx2.lineTo(x, base - bh);
        for (let j = 1; j <= 5; j++) ctx2.lineTo(x + bw * j / 5, base - bh + (r() - 0.3) * bh * 0.35);
        ctx2.lineTo(x + bw, base);
        ctx2.closePath();
        ctx2.fill();
        x += bw + r() * 30 * k;
      }
      ctx2.fillRect(0, base, w, h - base);
      ctx2.fillStyle = "rgba(255,180,90,0.8)";
      for (let i = 0; i < 160; i++) {
        ctx2.globalAlpha = r();
        ctx2.fillRect(r() * w, r() * h * 0.85, 2 * k, 2 * k + r() * 5 * k);
      }
      ctx2.globalAlpha = 1;
    }
  },
  {
    id: "dna",
    label: "\u062D\u0645\u0636 \u0646\u0648\u0648\u064A",
    cat: "research",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#020818"], [1, "#06173a"]]);
      for (let i = 0; i < 40; i++) glow(ctx2, r() * w, r() * h, w * (0.01 + r() * 0.05), `rgba(80,150,255,${0.08 + r() * 0.15})`);
      const k = w / 1e3, cx = w * 0.5, amp = w * 0.2;
      ctx2.save();
      ctx2.translate(cx, h / 2);
      ctx2.rotate(-0.35);
      ctx2.translate(-cx, -h / 2);
      const N = 46;
      for (let i = 0; i < N; i++) {
        const y = -h * 0.1 + h * 1.2 * i / N, ph = i * 0.42;
        const x1 = cx + Math.sin(ph) * amp, x2 = cx - Math.sin(ph) * amp;
        const front = Math.cos(ph);
        ctx2.strokeStyle = `rgba(140,200,255,${0.25 + 0.3 * Math.abs(front)})`;
        ctx2.lineWidth = 3 * k;
        ctx2.beginPath();
        ctx2.moveTo(x1, y);
        ctx2.lineTo(x2, y);
        ctx2.stroke();
        [[x1, front], [x2, -front]].forEach(([x, f]) => {
          const R = (9 + 6 * f) * k;
          glow(ctx2, x, y, R * 3, `rgba(90,180,255,${0.25 + 0.25 * f})`);
          ctx2.fillStyle = f > 0 ? "#cfe6ff" : "#4d7fc0";
          ctx2.beginPath();
          ctx2.arc(x, y, R, 0, S_TAU);
          ctx2.fill();
        });
      }
      ctx2.restore();
    }
  },
  {
    id: "network",
    label: "\u0634\u0628\u0643\u0629 \u0628\u064A\u0627\u0646\u0627\u062A",
    cat: "research",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#050a1a"], [1, "#0a1430"]]);
      const k = w / 1e3;
      const pts = Array.from({ length: 70 }, () => [r() * w, r() * h, r()]);
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < 190 * k) {
          ctx2.strokeStyle = `rgba(110,170,255,${0.7 * (1 - d / (190 * k))})`;
          ctx2.lineWidth = 1.5 * k;
          ctx2.beginPath();
          ctx2.moveTo(pts[i][0], pts[i][1]);
          ctx2.lineTo(pts[j][0], pts[j][1]);
          ctx2.stroke();
        }
      }
      pts.forEach(([x, y, s]) => {
        glow(ctx2, x, y, (10 + s * 26) * k, "rgba(120,190,255,0.5)");
        ctx2.fillStyle = "#d6e8ff";
        ctx2.beginPath();
        ctx2.arc(x, y, (2 + s * 4) * k, 0, S_TAU);
        ctx2.fill();
      });
    }
  },
  {
    id: "blueprint",
    label: "\u0645\u062E\u0637\u0637 \u0647\u0646\u062F\u0633\u064A",
    cat: "research",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#0d3a6e";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3;
      ctx2.strokeStyle = "rgba(255,255,255,0.08)";
      ctx2.lineWidth = 1 * k;
      for (let x = 0; x < w; x += 25 * k) {
        ctx2.beginPath();
        ctx2.moveTo(x, 0);
        ctx2.lineTo(x, h);
        ctx2.stroke();
      }
      for (let y = 0; y < h; y += 25 * k) {
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        ctx2.lineTo(w, y);
        ctx2.stroke();
      }
      ctx2.strokeStyle = "rgba(255,255,255,0.18)";
      for (let x = 0; x < w; x += 125 * k) {
        ctx2.beginPath();
        ctx2.moveTo(x, 0);
        ctx2.lineTo(x, h);
        ctx2.stroke();
      }
      for (let y = 0; y < h; y += 125 * k) {
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        ctx2.lineTo(w, y);
        ctx2.stroke();
      }
      ctx2.strokeStyle = "rgba(230,245,255,0.7)";
      ctx2.lineWidth = 2.5 * k;
      const cx = w * 0.5, cy = h * 0.5;
      ctx2.beginPath();
      ctx2.arc(cx, cy, w * 0.28, 0, S_TAU);
      ctx2.stroke();
      ctx2.beginPath();
      ctx2.arc(cx, cy, w * 0.12, 0, S_TAU);
      ctx2.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        ctx2.save();
        ctx2.translate(cx + Math.cos(a) * w * 0.28, cy + Math.sin(a) * w * 0.28);
        ctx2.rotate(a);
        ctx2.strokeRect(-14 * k, -24 * k, 28 * k, 48 * k);
        ctx2.restore();
      }
      ctx2.setLineDash([12 * k, 8 * k, 3 * k, 8 * k]);
      ctx2.lineWidth = 1.5 * k;
      ctx2.beginPath();
      ctx2.moveTo(cx - w * 0.4, cy);
      ctx2.lineTo(cx + w * 0.4, cy);
      ctx2.moveTo(cx, cy - w * 0.4);
      ctx2.lineTo(cx, cy + w * 0.4);
      ctx2.stroke();
      ctx2.setLineDash([]);
      ctx2.beginPath();
      ctx2.moveTo(cx - w * 0.28, cy + w * 0.36);
      ctx2.lineTo(cx + w * 0.28, cy + w * 0.36);
      ctx2.stroke();
      [-1, 1].forEach((s) => {
        ctx2.beginPath();
        ctx2.moveTo(cx + s * w * 0.28, cy + w * 0.33);
        ctx2.lineTo(cx + s * w * 0.28, cy + w * 0.39);
        ctx2.stroke();
      });
      ctx2.strokeRect(w * 0.08, h * 0.82, w * 0.84, h * 0.12);
      ctx2.beginPath();
      ctx2.moveTo(w * 0.6, h * 0.82);
      ctx2.lineTo(w * 0.6, h * 0.94);
      ctx2.stroke();
    }
  },
  {
    id: "satellite",
    label: "\u0635\u0648\u0631\u0629 \u0623\u0642\u0645\u0627\u0631 \u0635\u0646\u0627\u0639\u064A\u0629",
    cat: "security",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#3a3a30";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) {
        ctx2.fillStyle = `rgba(${90 + r() * 60},${85 + r() * 50},${60 + r() * 40},0.35)`;
        ctx2.fillRect(r() * w, r() * h, r() * 80, r() * 80);
      }
      const k = w / 1e3;
      ctx2.strokeStyle = "rgba(200,195,170,0.5)";
      ctx2.lineWidth = 14 * k;
      for (let i = 0; i < 5; i++) {
        ctx2.beginPath();
        ctx2.moveTo(0, r() * h);
        ctx2.lineTo(w, r() * h);
        ctx2.stroke();
        ctx2.beginPath();
        ctx2.moveTo(r() * w, 0);
        ctx2.lineTo(r() * w, h);
        ctx2.stroke();
      }
      for (let i = 0; i < 160; i++) {
        ctx2.fillStyle = `rgba(${40 + r() * 40},${40 + r() * 40},${40 + r() * 30},0.85)`;
        ctx2.fillRect(r() * w, r() * h, (20 + r() * 50) * k, (20 + r() * 50) * k);
      }
      ctx2.fillStyle = "rgba(0,30,10,0.25)";
      ctx2.fillRect(0, 0, w, h);
      ctx2.strokeStyle = "rgba(255,60,40,0.95)";
      ctx2.lineWidth = 4 * k;
      ctx2.strokeRect(w * 0.42, h * 0.4, w * 0.18, w * 0.14);
      ctx2.lineWidth = 2 * k;
      ctx2.beginPath();
      ctx2.moveTo(w * 0.6, h * 0.4);
      ctx2.lineTo(w * 0.78, h * 0.3);
      ctx2.lineTo(w * 0.95, h * 0.3);
      ctx2.stroke();
      ctx2.strokeStyle = "rgba(255,255,255,0.5)";
      ctx2.lineWidth = 1 * k;
      ctx2.beginPath();
      ctx2.moveTo(w / 2, 0);
      ctx2.lineTo(w / 2, h);
      ctx2.moveTo(0, h / 2);
      ctx2.lineTo(w, h / 2);
      ctx2.stroke();
    }
  },
  // ═════════════ الإصدار 2.6: مشاهد جديدة ═════════════
  {
    id: "underwater",
    label: "\u0623\u0639\u0645\u0627\u0642 \u0627\u0644\u0628\u062D\u0631",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0f5a6e"], [0.45, "#06303f"], [1, "#010a10"]]);
      const k = w / 1e3;
      ctx2.globalCompositeOperation = "lighter";
      for (let i = 0; i < 14; i++) {
        const x = w * (0.1 + r() * 0.8), sw = (30 + r() * 90) * k;
        const g = ctx2.createLinearGradient(0, 0, 0, h * 0.8);
        g.addColorStop(0, "rgba(150,230,255,0.16)");
        g.addColorStop(1, "rgba(150,230,255,0)");
        ctx2.fillStyle = g;
        ctx2.beginPath();
        ctx2.moveTo(x - sw * 0.3, 0);
        ctx2.lineTo(x + sw * 0.3, 0);
        ctx2.lineTo(x + sw * 2 + (r() - 0.5) * 200 * k, h * 0.8);
        ctx2.lineTo(x - sw * 2 + (r() - 0.5) * 200 * k, h * 0.8);
        ctx2.fill();
      }
      ctx2.globalCompositeOperation = "source-over";
      for (let i = 0; i < 90; i++) {
        const R = (2 + r() * r() * 14) * k;
        ctx2.strokeStyle = `rgba(200,245,255,${0.15 + r() * 0.35})`;
        ctx2.lineWidth = 1.5 * k;
        ctx2.beginPath();
        ctx2.arc(r() * w, r() * h * 0.85, R, 0, S_TAU);
        ctx2.stroke();
      }
      ridge(ctx2, w, h, h * 0.9, h * 0.04, 1.3, "#020c12", r, true);
      for (let i = 0; i < 9; i++) {
        const x = r() * w, y0 = h * 0.92, len = h * (0.1 + r() * 0.2);
        ctx2.strokeStyle = "rgba(10,40,30,0.95)";
        ctx2.lineWidth = (6 + r() * 8) * k;
        ctx2.lineCap = "round";
        ctx2.beginPath();
        ctx2.moveTo(x, y0);
        for (let j = 1; j <= 8; j++) ctx2.lineTo(x + Math.sin(j * 0.9 + i) * 26 * k, y0 - len * j / 8);
        ctx2.stroke();
      }
    }
  },
  {
    id: "volcano",
    label: "\u0628\u0631\u0643\u0627\u0646 \u062B\u0627\u0626\u0631",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#120606"], [0.5, "#3a0e08"], [0.75, "#7a2408"], [1, "#1a0603"]]);
      const cx = w * 0.5, top = h * 0.5;
      for (let i = 0; i < 60; i++) {
        const x = cx + (r() - 0.5) * w * 0.4 * (1 + i / 30), y = top - h * (0.05 + i * 6e-3), R = w * (0.06 + r() * 0.08);
        const g = ctx2.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${40 + r() * 30},${25 + r() * 15},${20 + r() * 10},0.55)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx2.fillStyle = g;
        ctx2.beginPath();
        ctx2.arc(x, y, R, 0, S_TAU);
        ctx2.fill();
      }
      glow(ctx2, cx, top, w * 0.35, "rgba(255,110,20,0.55)");
      ctx2.fillStyle = "#0d0403";
      ctx2.beginPath();
      ctx2.moveTo(0, h);
      ctx2.lineTo(w * 0.1, h * 0.85);
      ctx2.lineTo(cx - w * 0.08, top);
      ctx2.lineTo(cx + w * 0.08, top);
      ctx2.lineTo(w * 0.92, h * 0.82);
      ctx2.lineTo(w, h);
      ctx2.fill();
      ctx2.strokeStyle = "rgba(255,120,30,0.9)";
      ctx2.lineCap = "round";
      for (let i = 0; i < 5; i++) {
        let x = cx + (r() - 0.5) * w * 0.1, y = top;
        ctx2.lineWidth = (4 + r() * 6) * (w / 1e3);
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        for (let j = 0; j < 14; j++) {
          x += (r() - 0.5 + (i - 2) * 0.25) * w * 0.03;
          y += h * 0.028;
          ctx2.lineTo(x, y);
        }
        ctx2.stroke();
      }
      ctx2.fillStyle = "rgba(255,170,60,0.9)";
      for (let i = 0; i < 120; i++) {
        const a = r();
        ctx2.globalAlpha = a;
        ctx2.beginPath();
        ctx2.arc(cx + (r() - 0.5) * w * 0.6, top - r() * h * 0.45, (1 + r() * 3) * (w / 1e3), 0, S_TAU);
        ctx2.fill();
      }
      ctx2.globalAlpha = 1;
    }
  },
  {
    id: "lighthouse",
    label: "\u0645\u0646\u0627\u0631\u0629 \u0641\u064A \u0627\u0644\u0639\u0627\u0635\u0641\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#05080f"], [0.6, "#132033"], [1, "#03060b"]]);
      const k = w / 1e3, lx = w * 0.7, ly = h * 0.38;
      ctx2.globalCompositeOperation = "lighter";
      const beam = ctx2.createLinearGradient(lx, ly, 0, ly - h * 0.1);
      beam.addColorStop(0, "rgba(255,240,190,0.55)");
      beam.addColorStop(1, "rgba(255,240,190,0)");
      ctx2.fillStyle = beam;
      ctx2.beginPath();
      ctx2.moveTo(lx, ly);
      ctx2.lineTo(0, ly - h * 0.2);
      ctx2.lineTo(0, ly + h * 0.02);
      ctx2.fill();
      glow(ctx2, lx, ly, 90 * k, "rgba(255,235,170,0.9)");
      ctx2.globalCompositeOperation = "source-over";
      ctx2.fillStyle = "#0a0d12";
      ctx2.beginPath();
      ctx2.moveTo(lx - 28 * k, ly + 20 * k);
      ctx2.lineTo(lx + 28 * k, ly + 20 * k);
      ctx2.lineTo(lx + 50 * k, h * 0.72);
      ctx2.lineTo(lx - 50 * k, h * 0.72);
      ctx2.fill();
      ctx2.fillRect(lx - 36 * k, ly - 4 * k, 72 * k, 26 * k);
      ctx2.beginPath();
      ctx2.moveTo(lx - 34 * k, ly - 4 * k);
      ctx2.lineTo(lx, ly - 46 * k);
      ctx2.lineTo(lx + 34 * k, ly - 4 * k);
      ctx2.fill();
      ctx2.fillStyle = "rgba(160,40,30,0.8)";
      for (let i = 0; i < 3; i++) ctx2.fillRect(lx - (34 + i * 6) * k, ly + (70 + i * 90) * k, (68 + i * 12) * k, 24 * k);
      ridge(ctx2, w, h, h * 0.73, h * 0.03, 2, "#06080b", r);
      for (let i = 0; i < 6; i++) ridge(ctx2, w, h, h * (0.78 + i * 0.04), h * 0.03, 0.6 + i * 0.2, `rgba(${10 + i * 4},${20 + i * 6},${32 + i * 8},0.9)`, r, true);
      ctx2.strokeStyle = "rgba(190,210,235,0.22)";
      ctx2.lineWidth = 1.2 * k;
      for (let i = 0; i < 420; i++) {
        const x = r() * w, y = r() * h;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.lineTo(x - 8 * k, y + 26 * k);
        ctx2.stroke();
      }
    }
  },
  {
    id: "loneTree",
    label: "\u0634\u062C\u0631\u0629 \u0648\u062D\u064A\u062F\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0a0f24"], [0.55, "#2c2a55"], [0.75, "#a0577a"], [0.82, "#f0a36a"]]);
      stars(ctx2, w, h, r, 300, h * 0.5);
      glow(ctx2, w * 0.5, h * 0.8, w * 0.5, "rgba(255,170,110,0.35)");
      ridge(ctx2, w, h, h * 0.82, h * 0.015, 1, "#07060c", r, true);
      const k = w / 1e3;
      const branch = (x, y, len, ang, wd, depth) => {
        const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
        ctx2.strokeStyle = "#07060c";
        ctx2.lineWidth = wd;
        ctx2.lineCap = "round";
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.lineTo(x2, y2);
        ctx2.stroke();
        if (depth <= 0) return;
        const n = depth > 6 ? 2 : 2 + (r() < 0.4 ? 1 : 0);
        for (let i = 0; i < n; i++) branch(x2, y2, len * (0.66 + r() * 0.12), ang + (r() - 0.5) * 1.1 + (i - (n - 1) / 2) * 0.45, wd * 0.68, depth - 1);
      };
      branch(w * 0.5, h * 0.83, 170 * k, -Math.PI / 2, 26 * k, 9);
    }
  },
  {
    id: "cave",
    label: "\u0636\u0648\u0621 \u0641\u064A \u0643\u0647\u0641",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#050403";
      ctx2.fillRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.42;
      const g = ctx2.createRadialGradient(cx, cy, 0, cx, cy, w * 0.42);
      g.addColorStop(0, "#fff6dc");
      g.addColorStop(0.25, "#e8b878");
      g.addColorStop(0.6, "#5a3a20");
      g.addColorStop(1, "#050403");
      ctx2.fillStyle = g;
      ctx2.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = i / 60 * S_TAU, rr = w * (0.3 + 0.05 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 11) + (r() - 0.5) * 0.02);
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 1.35;
        i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
      }
      ctx2.closePath();
      ctx2.fill();
      ctx2.globalCompositeOperation = "lighter";
      const beam = ctx2.createLinearGradient(0, cy, 0, h);
      beam.addColorStop(0, "rgba(255,230,180,0.3)");
      beam.addColorStop(1, "rgba(255,230,180,0)");
      ctx2.fillStyle = beam;
      ctx2.beginPath();
      ctx2.moveTo(cx - w * 0.15, cy);
      ctx2.lineTo(cx + w * 0.15, cy);
      ctx2.lineTo(cx + w * 0.45, h);
      ctx2.lineTo(cx - w * 0.45, h);
      ctx2.fill();
      ctx2.globalCompositeOperation = "source-over";
      ridge(ctx2, w, h, h * 0.86, h * 0.05, 2.2, "#070504", r);
      ctx2.fillStyle = "#0a0705";
      ctx2.fillRect(cx - 8 * (w / 1e3), h * 0.72, 16 * (w / 1e3), h * 0.14);
      ctx2.beginPath();
      ctx2.arc(cx, h * 0.71, 12 * (w / 1e3), 0, S_TAU);
      ctx2.fill();
    }
  },
  {
    id: "earthSpace",
    label: "\u0627\u0644\u0623\u0631\u0636 \u0645\u0646 \u0627\u0644\u0641\u0636\u0627\u0621",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#01030a";
      ctx2.fillRect(0, 0, w, h);
      stars(ctx2, w, h, r, 600, h);
      const cx = w * 0.5, cy = h * 1.32, R = w * 1.05;
      glow(ctx2, cx, cy, R * 1.12, "rgba(90,170,255,0.45)");
      const g = ctx2.createRadialGradient(cx - R * 0.3, cy - R * 0.6, R * 0.1, cx, cy, R);
      g.addColorStop(0, "#5fa8e8");
      g.addColorStop(0.5, "#1a4f8a");
      g.addColorStop(1, "#04121f");
      ctx2.fillStyle = g;
      ctx2.beginPath();
      ctx2.arc(cx, cy, R, 0, S_TAU);
      ctx2.fill();
      ctx2.save();
      ctx2.beginPath();
      ctx2.arc(cx, cy, R, 0, S_TAU);
      ctx2.clip();
      for (let i = 0; i < 40; i++) {
        ctx2.fillStyle = `rgba(60,110,60,${0.3 + r() * 0.3})`;
        ctx2.beginPath();
        ctx2.ellipse(cx + (r() - 0.5) * R * 1.4, cy - R + r() * R * 0.5, R * (0.04 + r() * 0.12), R * (0.02 + r() * 0.05), r() * 3, 0, S_TAU);
        ctx2.fill();
      }
      for (let i = 0; i < 60; i++) {
        ctx2.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.3})`;
        ctx2.beginPath();
        ctx2.ellipse(cx + (r() - 0.5) * R * 1.6, cy - R + r() * R * 0.4, R * (0.05 + r() * 0.15), R * 0.012, r() * 0.4 - 0.2, 0, S_TAU);
        ctx2.fill();
      }
      ctx2.restore();
      ctx2.strokeStyle = "rgba(140,210,255,0.8)";
      ctx2.lineWidth = 3 * (w / 1e3);
      ctx2.beginPath();
      ctx2.arc(cx, cy, R, Math.PI * 1.1, Math.PI * 1.9);
      ctx2.stroke();
      glow(ctx2, w * 0.12, h * 0.6, w * 0.12, "rgba(255,250,230,0.8)");
    }
  },
  {
    id: "moonLake",
    label: "\u0628\u062D\u064A\u0631\u0629 \u0627\u0644\u0642\u0645\u0631",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#040814"], [0.55, "#17284a"], [0.56, "#0a1426"], [1, "#02050c"]]);
      stars(ctx2, w, h, r, 260, h * 0.45);
      moon(ctx2, w * 0.5, h * 0.24, w * 0.09);
      ridge(ctx2, w, h, h * 0.52, h * 0.06, 1.6, "#050a16", r);
      ctx2.fillStyle = "#060c18";
      ctx2.fillRect(0, h * 0.555, w, h);
      for (let i = 0; i < 70; i++) {
        const y = h * 0.57 + r() * h * 0.4, spread = (y - h * 0.56) / (h * 0.44), len = w * (0.02 + r() * 0.08) * (1 + spread);
        ctx2.fillStyle = `rgba(240,232,205,${0.55 - spread * 0.4})`;
        ctx2.fillRect(w * 0.5 + (r() - 0.5) * w * (0.08 + spread * 0.3) - len / 2, y, len, (1.5 + spread * 2) * (w / 1e3));
      }
      const k = w / 1e3;
      ctx2.fillStyle = "#030509";
      ctx2.beginPath();
      ctx2.moveTo(w * 0.3, h * 0.78);
      ctx2.quadraticCurveTo(w * 0.36, h * 0.8, w * 0.44, h * 0.78);
      ctx2.lineTo(w * 0.42, h * 0.775);
      ctx2.lineTo(w * 0.32, h * 0.775);
      ctx2.fill();
      ctx2.fillRect(w * 0.37, h * 0.74, 5 * k, h * 0.035);
    }
  },
  {
    id: "skylineDawn",
    label: "\u0623\u0641\u0642 \u0645\u062F\u064A\u0646\u0629 \u062D\u062F\u064A\u062B\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1a2a4a"], [0.45, "#e08a6a"], [0.62, "#ffd2a0"], [1, "#0a0e18"]]);
      glow(ctx2, w * 0.45, h * 0.62, w * 0.35, "rgba(255,220,160,0.7)");
      const k = w / 1e3, base = h * 0.78;
      const layer = (col, minH, maxH, lit) => {
        let x = -20 * k;
        while (x < w) {
          const bw = (40 + r() * 90) * k, bh = (minH + r() * (maxH - minH)) * h;
          ctx2.fillStyle = col;
          ctx2.fillRect(x, base - bh, bw, bh + h);
          if (r() < 0.25) {
            ctx2.fillRect(x + bw * 0.45, base - bh - 60 * k, 4 * k, 60 * k);
          }
          if (lit) {
            for (let wy = base - bh + 12 * k; wy < base; wy += 18 * k) for (let wx = x + 8 * k; wx < x + bw - 8 * k; wx += 14 * k) if (r() < 0.18) {
              ctx2.fillStyle = "rgba(255,215,140,0.8)";
              ctx2.fillRect(wx, wy, 6 * k, 8 * k);
              ctx2.fillStyle = col;
            }
          }
          x += bw + r() * 10 * k;
        }
      };
      layer("rgba(70,60,90,0.8)", 0.2, 0.45, false);
      layer("#141826", 0.1, 0.32, true);
      ctx2.fillStyle = "#0a0e18";
      ctx2.fillRect(0, base, w, h - base);
      for (let i = 0; i < 50; i++) {
        ctx2.fillStyle = `rgba(255,200,140,${0.1 + r() * 0.25})`;
        ctx2.fillRect(r() * w, base + r() * (h - base), (20 + r() * 80) * k, 2 * k);
      }
    }
  },
  {
    id: "wheatField",
    label: "\u062D\u0642\u0644 \u0642\u0645\u062D",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#2a3a6a"], [0.4, "#e9a25a"], [0.55, "#ffd890"]]);
      glow(ctx2, w * 0.6, h * 0.52, w * 0.3, "rgba(255,240,190,0.9)");
      ctx2.fillStyle = "#b8782a";
      ctx2.fillRect(0, h * 0.56, w, h);
      const k = w / 1e3;
      for (let i = 0; i < 1800; i++) {
        const y = h * 0.56 + Math.pow(r(), 0.7) * h * 0.46, d = (y - h * 0.56) / (h * 0.44);
        const x = r() * w, len = (8 + d * 70) * k;
        ctx2.strokeStyle = `rgba(${200 + r() * 55},${140 + r() * 60},${50 + r() * 40},${0.5 + d * 0.5})`;
        ctx2.lineWidth = (0.6 + d * 2.4) * k;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.lineTo(x + (r() - 0.3) * len * 0.3, y - len);
        ctx2.stroke();
      }
      const v = ctx2.createLinearGradient(0, h * 0.7, 0, h);
      v.addColorStop(0, "rgba(60,25,5,0)");
      v.addColorStop(1, "rgba(40,15,3,0.75)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, h * 0.7, w, h * 0.3);
    }
  },
  {
    id: "blackHole",
    label: "\u062B\u0642\u0628 \u0623\u0633\u0648\u062F",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#010104";
      ctx2.fillRect(0, 0, w, h);
      stars(ctx2, w, h, r, 700, h);
      const cx = w * 0.5, cy = h * 0.45, R = w * 0.16;
      ctx2.globalCompositeOperation = "lighter";
      for (let i = 0; i < 240; i++) {
        const t = i / 240, rr = R * (1.3 + t * 1.6);
        ctx2.strokeStyle = `rgba(255,${150 + 80 * (1 - t)},${60 + 60 * (1 - t)},${0.05 * (1 - t) + 0.01})`;
        ctx2.lineWidth = 6 * (w / 1e3);
        ctx2.beginPath();
        ctx2.ellipse(cx, cy, rr, rr * 0.22, -0.18, 0, S_TAU);
        ctx2.stroke();
      }
      glow(ctx2, cx, cy, R * 2.2, "rgba(255,170,80,0.35)");
      ctx2.globalCompositeOperation = "source-over";
      ctx2.fillStyle = "#000";
      ctx2.beginPath();
      ctx2.arc(cx, cy, R, 0, S_TAU);
      ctx2.fill();
      ctx2.strokeStyle = "rgba(255,210,150,0.9)";
      ctx2.lineWidth = 3 * (w / 1e3);
      ctx2.beginPath();
      ctx2.arc(cx, cy, R * 1.02, 0, S_TAU);
      ctx2.stroke();
      ctx2.globalCompositeOperation = "lighter";
      ctx2.strokeStyle = "rgba(255,200,120,0.5)";
      ctx2.lineWidth = 10 * (w / 1e3);
      ctx2.beginPath();
      ctx2.ellipse(cx, cy, R * 1.9, R * 0.35, -0.18, Math.PI * 0.02, Math.PI * 0.98);
      ctx2.stroke();
      ctx2.globalCompositeOperation = "source-over";
    }
  },
  {
    id: "autumnForest",
    label: "\u063A\u0627\u0628\u0629 \u0627\u0644\u062E\u0631\u064A\u0641",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#f2c27a"], [0.5, "#b0502a"], [1, "#2a0f08"]]);
      glow(ctx2, w * 0.5, h * 0.35, w * 0.5, "rgba(255,230,170,0.6)");
      const k = w / 1e3;
      for (let layer = 0; layer < 4; layer++) {
        const a = 0.35 + layer * 0.2;
        for (let i = 0; i < 9; i++) {
          const x = r() * w, tw = (10 + layer * 10) * k;
          ctx2.fillStyle = `rgba(${40 - layer * 8},${18 - layer * 3},${10 - layer * 2},${a})`;
          ctx2.fillRect(x, 0, tw, h);
        }
        for (let i = 0; i < 70; i++) {
          const cols = ["230,120,40", "200,60,30", "240,180,60", "160,50,20"];
          glow(ctx2, r() * w, r() * h * 0.6, (40 + r() * 90) * k * (1 + layer * 0.3), `rgba(${cols[Math.floor(r() * 4)]},${0.18 + layer * 0.1})`);
        }
      }
      ctx2.fillStyle = "rgba(190,80,30,0.9)";
      for (let i = 0; i < 160; i++) {
        ctx2.save();
        ctx2.translate(r() * w, h * 0.6 + r() * h * 0.4);
        ctx2.rotate(r() * 3);
        ctx2.beginPath();
        ctx2.ellipse(0, 0, 10 * k, 5 * k, 0, 0, S_TAU);
        ctx2.fill();
        ctx2.restore();
      }
      const v = ctx2.createLinearGradient(0, h * 0.6, 0, h);
      v.addColorStop(0, "rgba(30,10,4,0)");
      v.addColorStop(1, "rgba(30,10,4,0.8)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, h * 0.6, w, h * 0.4);
    }
  },
  {
    id: "desertRoad",
    label: "\u0637\u0631\u064A\u0642 \u0635\u062D\u0631\u0627\u0648\u064A",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#4a7ab0"], [0.4, "#a9c6de"], [0.46, "#f2d4a8"]]);
      const vy = h * 0.46;
      ctx2.fillStyle = "#d6a868";
      ctx2.fillRect(0, vy, w, h);
      ridge(ctx2, w, h, vy, h * 0.03, 0.9, "#9a6a42", r, true);
      ctx2.fillStyle = "#d6a868";
      ctx2.fillRect(0, vy + h * 0.025, w, h);
      ctx2.fillStyle = "#2a2420";
      ctx2.beginPath();
      ctx2.moveTo(w * 0.49, vy + h * 0.02);
      ctx2.lineTo(w * 0.51, vy + h * 0.02);
      ctx2.lineTo(w * 0.85, h);
      ctx2.lineTo(w * 0.15, h);
      ctx2.fill();
      ctx2.fillStyle = "#f2e6b0";
      for (let i = 0; i < 14; i++) {
        const t0 = Math.pow(i / 14, 1.8), t1 = Math.pow((i + 0.45) / 14, 1.8);
        const y0 = vy + h * 0.02 + (h - vy) * t0, y1 = vy + h * 0.02 + (h - vy) * t1;
        const a = w * 2e-3 * (1 + t0 * 5), b = w * 2e-3 * (1 + t1 * 5);
        ctx2.beginPath();
        ctx2.moveTo(w / 2 - a, y0);
        ctx2.lineTo(w / 2 + a, y0);
        ctx2.lineTo(w / 2 + b, y1);
        ctx2.lineTo(w / 2 - b, y1);
        ctx2.fill();
      }
      for (let i = 0; i < 400; i++) {
        ctx2.fillStyle = `rgba(${r() < 0.5 ? "160,110,60" : "240,210,160"},0.3)`;
        ctx2.fillRect(r() * w, vy + r() * (h - vy), 3, 2);
      }
    }
  },
  // ═════════════ أنماط هندسية ═════════════
  {
    id: "pChevron",
    label: "\u0645\u062A\u0639\u0631\u0651\u062C",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#14201f";
      ctx2.fillRect(0, 0, w, h);
      const s = w / 10;
      ctx2.lineWidth = s * 0.22;
      ctx2.lineJoin = "miter";
      for (let row = -1; row * s * 0.6 < h + s; row++) {
        ctx2.strokeStyle = row % 2 ? "#c9a04a" : "#2a4440";
        ctx2.beginPath();
        for (let x = -s, i = 0; x <= w + s; x += s / 2, i++) ctx2.lineTo(x, row * s * 0.6 + (i % 2 ? s * 0.25 : 0));
        ctx2.stroke();
      }
    }
  },
  {
    id: "pParquet",
    label: "\u0628\u0627\u0631\u0643\u064A\u0647 \u062E\u0634\u0628\u064A",
    cat: "pattern",
    draw(ctx2, w, h, r) {
      const S = w / 6, t = S / 3;
      const cols = ["#5a3a22", "#6a4628", "#4e321d", "#734c2c", "#634024"];
      for (let j = 0; j * S < h; j++) for (let i = 0; i * S < w; i++) {
        for (let p = 0; p < 3; p++) {
          const horiz = (i + j) % 2 === 0;
          const x = i * S + (horiz ? 0 : p * t), y = j * S + (horiz ? p * t : 0), pw = horiz ? S : t, ph = horiz ? t : S;
          ctx2.fillStyle = cols[Math.floor(r() * cols.length)];
          ctx2.fillRect(x, y, pw, ph);
          ctx2.strokeStyle = "rgba(30,15,5,0.35)";
          ctx2.lineWidth = 1;
          for (let g = 0; g < 4; g++) {
            ctx2.beginPath();
            if (horiz) {
              const yy = y + ph * (0.2 + r() * 0.6);
              ctx2.moveTo(x, yy);
              ctx2.lineTo(x + pw, yy + (r() - 0.5) * 3);
            } else {
              const xx = x + pw * (0.2 + r() * 0.6);
              ctx2.moveTo(xx, y);
              ctx2.lineTo(xx + (r() - 0.5) * 3, y + ph);
            }
            ctx2.stroke();
          }
          ctx2.strokeStyle = "rgba(15,8,3,0.8)";
          ctx2.lineWidth = Math.max(1, w / 500);
          ctx2.strokeRect(x, y, pw, ph);
        }
      }
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, "rgba(255,220,170,0.08)");
      v.addColorStop(1, "rgba(0,0,0,0.6)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "pTerrazzo",
    label: "\u062A\u064A\u0631\u0627\u0632\u0648",
    cat: "pattern",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#ece6dc";
      ctx2.fillRect(0, 0, w, h);
      const cols = ["#c9703a", "#2f4a5a", "#d9b45a", "#8a9a8a", "#b84a4a", "#3a3a3a"];
      for (let i = 0; i < 520; i++) {
        const x = r() * w, y = r() * h, s = w * (4e-3 + r() * r() * 0.03);
        ctx2.fillStyle = cols[Math.floor(r() * cols.length)];
        ctx2.beginPath();
        const n = 5 + Math.floor(r() * 3);
        for (let j = 0; j < n; j++) {
          const a = j / n * S_TAU + r() * 0.5, rr = s * (0.6 + r() * 0.6);
          j ? ctx2.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx2.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx2.closePath();
        ctx2.fill();
      }
    }
  },
  {
    id: "pHalftone",
    label: "\u0646\u0642\u0627\u0637 \u0645\u062A\u062F\u0631\u0651\u062C\u0629",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#0e0e14";
      ctx2.fillRect(0, 0, w, h);
      const s = w / 40;
      for (let y = 0; y < h + s; y += s) for (let x = 0; x < w + s; x += s) {
        const d = Math.hypot(x - w * 0.8, y - h * 0.2) / (h * 1.1);
        const R = s * 0.48 * Math.max(0, 1 - d);
        if (R < 0.4) continue;
        ctx2.fillStyle = `hsl(${350 - d * 60},80%,${55 - d * 15}%)`;
        ctx2.beginPath();
        ctx2.arc(x + (y / s % 2 ? s / 2 : 0), y, R, 0, S_TAU);
        ctx2.fill();
      }
    }
  },
  {
    id: "pStripes",
    label: "\u062E\u0637\u0648\u0637 \u0642\u0637\u0631\u064A\u0629",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#0f1a2a";
      ctx2.fillRect(0, 0, w, h);
      const s = w / 14;
      ctx2.save();
      ctx2.translate(w / 2, h / 2);
      ctx2.rotate(-Math.PI / 4);
      const D = Math.hypot(w, h);
      for (let x = -D, i = 0; x < D; x += s, i++) {
        ctx2.fillStyle = ["#1c2f4a", "#0f1a2a", "#c9a04a", "#0f1a2a"][i % 4];
        ctx2.fillRect(x, -D, i % 4 === 2 ? s * 0.25 : s, D * 2);
      }
      ctx2.restore();
    }
  },
  {
    id: "pPolka",
    label: "\u0646\u0642\u0627\u0637",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#7a1c2a";
      ctx2.fillRect(0, 0, w, h);
      const s = w / 9;
      ctx2.fillStyle = "#f2e3c8";
      for (let y = 0, row = 0; y < h + s; y += s * 0.866, row++) for (let x = row % 2 ? s / 2 : 0; x < w + s; x += s) {
        ctx2.beginPath();
        ctx2.arc(x, y, s * 0.16, 0, S_TAU);
        ctx2.fill();
      }
    }
  },
  {
    id: "pZellige",
    label: "\u0632\u0644\u064A\u062C \u0645\u063A\u0631\u0628\u064A",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#f1eadb";
      ctx2.fillRect(0, 0, w, h);
      const S = w / 5, k = w / 1e3;
      const star = (cx, cy, R, fill) => {
        ctx2.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8 - Math.PI / 8, rr = i % 2 ? R * 0.7 : R;
          i ? ctx2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx2.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        ctx2.closePath();
        ctx2.fillStyle = fill;
        ctx2.fill();
        ctx2.strokeStyle = "#1a2a3a";
        ctx2.lineWidth = 3 * k;
        ctx2.stroke();
      };
      for (let y = 0; y < h + S; y += S) for (let x = 0; x < w + S; x += S) {
        star(x, y, S * 0.42, "#1f6a6a");
        star(x, y, S * 0.2, "#e0b040");
        ctx2.save();
        ctx2.translate(x + S / 2, y + S / 2);
        ctx2.rotate(Math.PI / 4);
        ctx2.fillStyle = "#a8322a";
        ctx2.fillRect(-S * 0.12, -S * 0.12, S * 0.24, S * 0.24);
        ctx2.strokeStyle = "#1a2a3a";
        ctx2.lineWidth = 3 * k;
        ctx2.strokeRect(-S * 0.12, -S * 0.12, S * 0.24, S * 0.24);
        ctx2.restore();
      }
    }
  },
  {
    id: "pKufi",
    label: "\u0643\u0648\u0641\u064A \u0645\u0631\u0628\u0651\u0639",
    cat: "pattern",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#0d1414";
      ctx2.fillRect(0, 0, w, h);
      const s = w / 24;
      const cols = Math.ceil(w / s), rows = Math.ceil(h / s);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const bx = Math.floor(x / 6), by = Math.floor(y / 6), lx = x % 6, ly = y % 6;
        const ring = Math.min(lx, ly, 5 - lx, 5 - ly);
        const on = ring === 0 ? !((lx === 2 || lx === 3) && ly === 0 && (bx + by) % 2) : ring === 1 ? (lx + ly + bx) % 3 !== 0 : ring === 2;
        if (!on) continue;
        ctx2.fillStyle = ring === 2 ? "#d4af6a" : ring === 1 ? "#2a5a55" : "#1d3c3a";
        ctx2.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      }
    }
  },
  {
    id: "pScales",
    label: "\u062D\u0631\u0627\u0634\u0641 \u064A\u0627\u0628\u0627\u0646\u064A\u0629",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#0d1a33";
      ctx2.fillRect(0, 0, w, h);
      const R = w / 10, k = w / 1e3;
      for (let row = 0, y = -R; y < h + R * 2; y += R / 2, row++) {
        for (let x = row % 2 ? R : 0; x < w + R * 2; x += R * 2) {
          for (let i = 4; i >= 1; i--) {
            ctx2.fillStyle = i % 2 ? "#1d3a66" : "#e8ddc4";
            ctx2.beginPath();
            ctx2.arc(x, y, R * i / 4, Math.PI, 0);
            ctx2.closePath();
            ctx2.fill();
          }
          ctx2.strokeStyle = "#0d1a33";
          ctx2.lineWidth = 2 * k;
          ctx2.beginPath();
          ctx2.arc(x, y, R, Math.PI, 0);
          ctx2.stroke();
        }
      }
    }
  },
  {
    id: "pLowPoly",
    label: "\u0645\u062B\u0644\u062B\u0627\u062A",
    cat: "pattern",
    draw(ctx2, w, h, r) {
      const s = w / 7, pts = [];
      for (let y = -1; y <= Math.ceil(h / s) + 1; y++) {
        const row = [];
        for (let x = -1; x <= 8; x++) row.push([x * s + (r() - 0.5) * s * 0.6, y * s + (r() - 0.5) * s * 0.6]);
        pts.push(row);
      }
      const col = (x, y) => {
        const t = Math.min(1, Math.max(0, y / h));
        return `hsl(${220 + t * 50 + (r() - 0.5) * 12},${45 + r() * 15}%,${10 + t * 18 + r() * 8}%)`;
      };
      for (let y = 0; y < pts.length - 1; y++) for (let x = 0; x < pts[y].length - 1; x++) {
        const a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x], d = pts[y + 1][x + 1];
        [[a, b, d], [a, d, c]].forEach((tr) => {
          const cx = (tr[0][0] + tr[1][0] + tr[2][0]) / 3, cy = (tr[0][1] + tr[1][1] + tr[2][1]) / 3;
          ctx2.fillStyle = col(cx, cy);
          ctx2.beginPath();
          ctx2.moveTo(...tr[0]);
          ctx2.lineTo(...tr[1]);
          ctx2.lineTo(...tr[2]);
          ctx2.closePath();
          ctx2.fill();
          ctx2.strokeStyle = ctx2.fillStyle;
          ctx2.stroke();
        });
      }
    }
  },
  {
    id: "pPlaid",
    label: "\u0645\u0631\u0628\u0639\u0627\u062A \u0627\u0633\u0643\u062A\u0644\u0646\u062F\u064A\u0629",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#8a1c24";
      ctx2.fillRect(0, 0, w, h);
      const s = w / 4;
      const bands = [[0, 0.32, "rgba(12,40,26,0.55)"], [0.4, 0.05, "rgba(230,190,90,0.7)"], [0.52, 0.28, "rgba(10,20,45,0.5)"], [0.88, 0.03, "rgba(245,235,215,0.6)"]];
      for (let o = 0; o < Math.max(w, h) + s; o += s) bands.forEach(([p, t, c]) => {
        ctx2.fillStyle = c;
        ctx2.fillRect(o + p * s, 0, t * s, h);
        ctx2.fillRect(0, o + p * s, w, t * s);
      });
      ctx2.strokeStyle = "rgba(0,0,0,0.12)";
      ctx2.lineWidth = 1;
      for (let i = -h; i < w; i += 4) {
        ctx2.beginPath();
        ctx2.moveTo(i, 0);
        ctx2.lineTo(i + h, h);
        ctx2.stroke();
      }
    }
  },
  {
    id: "pMemphis",
    label: "\u0645\u0645\u0641\u064A\u0633 \u0639\u0635\u0631\u064A",
    cat: "pattern",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#f6efe0";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3, cols = ["#ff5a5f", "#2ec4b6", "#ffbf47", "#3d5a80", "#111111"];
      for (let i = 0; i < 70; i++) {
        const x = r() * w, y = r() * h, c = cols[Math.floor(r() * cols.length)], s = (18 + r() * 36) * k;
        ctx2.fillStyle = c;
        ctx2.strokeStyle = c;
        ctx2.lineWidth = 6 * k;
        ctx2.lineCap = "round";
        const t = Math.floor(r() * 5);
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.rotate(r() * 3);
        if (t === 0) {
          ctx2.beginPath();
          ctx2.arc(0, 0, s * 0.6, 0, S_TAU);
          ctx2.fill();
        } else if (t === 1) {
          ctx2.beginPath();
          ctx2.moveTo(0, -s);
          ctx2.lineTo(s, s);
          ctx2.lineTo(-s, s);
          ctx2.closePath();
          ctx2.stroke();
        } else if (t === 2) {
          ctx2.beginPath();
          for (let j = 0; j < 5; j++) ctx2.lineTo(-s + j * s * 0.5, j % 2 ? -s * 0.3 : s * 0.3);
          ctx2.stroke();
        } else if (t === 3) {
          ctx2.fillRect(-s * 0.5, -s * 0.5, s, s);
        } else {
          for (let j = 0; j < 3; j++) for (let m = 0; m < 3; m++) {
            ctx2.beginPath();
            ctx2.arc(j * 12 * k, m * 12 * k, 3 * k, 0, S_TAU);
            ctx2.fill();
          }
        }
        ctx2.restore();
      }
    }
  },
  // ═════════════ الإصدار 2.8: مشاهد جديدة ═════════════
  {
    id: "damascusAlley",
    label: "\u0632\u0642\u0627\u0642 \u062F\u0645\u0634\u0642\u064A",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1a1210"], [0.5, "#3a2618"], [1, "#120c08"]]);
      const k = w / 1e3;
      for (let side = -1; side <= 1; side += 2) {
        const x0 = side < 0 ? 0 : w * 0.72, x1 = side < 0 ? w * 0.28 : w;
        for (let y = 0; y < h; y += 36 * k) {
          ctx2.fillStyle = y / (36 * k) % 2 < 1 ? "#5a4632" : "#2a1f16";
          ctx2.fillRect(x0, y, x1 - x0, 36 * k);
          ctx2.strokeStyle = "rgba(0,0,0,0.35)";
          ctx2.lineWidth = 1.5 * k;
          for (let x = x0 + (y / (36 * k) % 2 ? 0 : 30 * k); x < x1; x += 60 * k) {
            ctx2.beginPath();
            ctx2.moveTo(x, y);
            ctx2.lineTo(x, y + 36 * k);
            ctx2.stroke();
          }
        }
      }
      for (let i = 0; i < 5; i++) {
        const t = i / 5, aw = w * (0.44 - t * 0.28), cx = w / 2, top = h * (0.18 + t * 0.12), bot = h * (0.95 - t * 0.12);
        ctx2.fillStyle = `rgba(${20 - i * 2},${14 - i},${10},1)`;
        ctx2.beginPath();
        ctx2.rect(cx - aw / 2 - 40 * k * (1 - t), top - 40 * k, aw + 80 * k * (1 - t), bot - top + 40 * k);
        ctx2.moveTo(cx + aw / 2, bot);
        ctx2.lineTo(cx + aw / 2, top + aw / 2);
        ctx2.arc(cx, top + aw / 2, aw / 2, 0, Math.PI, true);
        ctx2.lineTo(cx - aw / 2, bot);
        ctx2.closePath();
        ctx2.fill("evenodd");
      }
      glow(ctx2, w / 2, h * 0.55, w * 0.25, "rgba(255,190,110,0.5)");
      [[0.34, 0.3], [0.66, 0.38]].forEach(([fx, fy]) => {
        const x = w * fx, y = h * fy;
        ctx2.strokeStyle = "#1a120a";
        ctx2.lineWidth = 2 * k;
        ctx2.beginPath();
        ctx2.moveTo(x, y - 80 * k);
        ctx2.lineTo(x, y);
        ctx2.stroke();
        glow(ctx2, x, y + 30 * k, 110 * k, "rgba(255,170,70,0.45)");
        ctx2.fillStyle = "#ffc870";
        ctx2.beginPath();
        ctx2.moveTo(x - 16 * k, y);
        ctx2.lineTo(x + 16 * k, y);
        ctx2.lineTo(x + 22 * k, y + 40 * k);
        ctx2.lineTo(x, y + 62 * k);
        ctx2.lineTo(x - 22 * k, y + 40 * k);
        ctx2.fill();
      });
      const g = ctx2.createLinearGradient(0, h * 0.8, 0, h);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.7)");
      ctx2.fillStyle = g;
      ctx2.fillRect(0, h * 0.8, w, h * 0.2);
    }
  },
  {
    id: "pyramids",
    label: "\u0623\u0647\u0631\u0627\u0645\u0627\u062A \u062A\u062D\u062A \u0627\u0644\u0646\u062C\u0648\u0645",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#060a1c"], [0.55, "#1e2a52"], [0.68, "#c07a4a"], [0.7, "#5a3420"], [1, "#1a0e08"]]);
      stars(ctx2, w, h, r, 420, h * 0.6);
      moon(ctx2, w * 0.78, h * 0.18, w * 0.05);
      const base = h * 0.72;
      const pyr = (cx, pw, ph, lit, dark) => {
        ctx2.fillStyle = dark;
        ctx2.beginPath();
        ctx2.moveTo(cx - pw / 2, base);
        ctx2.lineTo(cx, base - ph);
        ctx2.lineTo(cx + pw / 2, base);
        ctx2.fill();
        ctx2.fillStyle = lit;
        ctx2.beginPath();
        ctx2.moveTo(cx - pw / 2, base);
        ctx2.lineTo(cx, base - ph);
        ctx2.lineTo(cx + pw * 0.08, base);
        ctx2.fill();
      };
      pyr(w * 0.78, w * 0.32, h * 0.13, "#3a2618", "#1e1209");
      pyr(w * 0.3, w * 0.62, h * 0.27, "#4a301c", "#24160c");
      pyr(w * 0.6, w * 0.46, h * 0.2, "#42291a", "#1f130a");
      ctx2.fillStyle = "#140a05";
      ctx2.fillRect(0, base, w, h - base);
      ridge(ctx2, w, h, base + h * 0.03, h * 0.02, 0.8, "#0e0704", r, true);
    }
  },
  {
    id: "waterfall",
    label: "\u0634\u0644\u0627\u0644",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0e2a24"], [0.5, "#173c30"], [1, "#06120e"]]);
      const k = w / 1e3;
      ctx2.fillStyle = "#0a1a14";
      ctx2.beginPath();
      ctx2.moveTo(0, 0);
      ctx2.lineTo(w * 0.36, 0);
      ctx2.lineTo(w * 0.38, h * 0.7);
      ctx2.lineTo(0, h);
      ctx2.fill();
      ctx2.beginPath();
      ctx2.moveTo(w, 0);
      ctx2.lineTo(w * 0.64, 0);
      ctx2.lineTo(w * 0.62, h * 0.7);
      ctx2.lineTo(w, h);
      ctx2.fill();
      for (let i = 0; i < 260; i++) {
        const x = w * (0.38 + r() * 0.24), len = h * (0.2 + r() * 0.5);
        const y0 = r() * h * 0.3;
        const g = ctx2.createLinearGradient(0, y0, 0, y0 + len);
        g.addColorStop(0, "rgba(220,245,255,0)");
        g.addColorStop(0.5, `rgba(220,245,255,${0.15 + r() * 0.3})`);
        g.addColorStop(1, "rgba(220,245,255,0)");
        ctx2.strokeStyle = g;
        ctx2.lineWidth = (1 + r() * 3) * k;
        ctx2.beginPath();
        ctx2.moveTo(x, y0);
        ctx2.lineTo(x + (r() - 0.5) * 8 * k, y0 + len);
        ctx2.stroke();
      }
      for (let i = 0; i < 30; i++) glow(ctx2, w * (0.3 + r() * 0.4), h * (0.72 + r() * 0.1), w * (0.06 + r() * 0.08), "rgba(230,250,255,0.22)");
      ctx2.fillStyle = "#0c2a2a";
      ctx2.fillRect(0, h * 0.8, w, h * 0.2);
      for (let i = 0; i < 60; i++) {
        ctx2.fillStyle = `rgba(200,240,255,${0.08 + r() * 0.15})`;
        ctx2.fillRect(r() * w, h * (0.8 + r() * 0.2), (20 + r() * 80) * k, 2 * k);
      }
      for (let i = 0; i < 70; i++) glow(ctx2, r() < 0.5 ? r() * w * 0.32 : w - r() * w * 0.32, r() * h * 0.75, (40 + r() * 90) * k, `rgba(${30 + r() * 30},${70 + r() * 50},${40 + r() * 20},0.35)`);
    }
  },
  {
    id: "beachSunset",
    label: "\u0634\u0627\u0637\u0626 \u0648\u063A\u0631\u0648\u0628",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#2a1a4a"], [0.35, "#d0507a"], [0.52, "#ffb070"], [0.55, "#e88a5a"], [0.72, "#3a2a5a"], [0.74, "#e6c898"], [1, "#c9a878"]]);
      glow(ctx2, w * 0.5, h * 0.52, w * 0.2, "rgba(255,230,170,0.9)");
      ctx2.fillStyle = "#fff0c8";
      ctx2.beginPath();
      ctx2.arc(w * 0.5, h * 0.52, w * 0.07, Math.PI, 0);
      ctx2.fill();
      for (let i = 0; i < 50; i++) {
        const y = h * (0.555 + r() * 0.17), s = (y - h * 0.55) / (h * 0.17);
        ctx2.fillStyle = `rgba(255,200,150,${0.5 - s * 0.35})`;
        const len = w * (0.03 + r() * 0.1);
        ctx2.fillRect(w / 2 + (r() - 0.5) * w * (0.1 + s * 0.5) - len / 2, y, len, 2 * (w / 1e3));
      }
      ctx2.strokeStyle = "rgba(255,255,255,0.7)";
      ctx2.lineWidth = 3 * (w / 1e3);
      ctx2.beginPath();
      for (let x = 0; x <= w; x += 20) ctx2.lineTo(x, h * 0.745 + Math.sin(x / 60) * 6);
      ctx2.stroke();
      const k = w / 1e3;
      const palm = (x, y, s, lean) => {
        ctx2.strokeStyle = "#1a0e14";
        ctx2.lineCap = "round";
        ctx2.lineWidth = 12 * s;
        const tx = x + lean * 160 * s, ty = y - 520 * s;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.quadraticCurveTo(x + lean * 20 * s, y - 260 * s, tx, ty);
        ctx2.stroke();
        ctx2.fillStyle = "#1a0e14";
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * S_TAU, len = 200 * s;
          ctx2.beginPath();
          ctx2.moveTo(tx, ty);
          ctx2.quadraticCurveTo(tx + Math.cos(a) * len * 0.5, ty + Math.sin(a) * len * 0.3 - 60 * s, tx + Math.cos(a) * len, ty + Math.abs(Math.sin(a)) * len * 0.3 + 50 * s);
          ctx2.quadraticCurveTo(tx + Math.cos(a) * len * 0.5, ty + Math.sin(a) * len * 0.3 - 30 * s, tx, ty);
          ctx2.fill();
        }
      };
      palm(w * 0.12, h, 1.1 * k, 0.5);
      palm(w * 0.9, h, 0.9 * k, -0.45);
    }
  },
  {
    id: "mountainLake",
    label: "\u0628\u062D\u064A\u0631\u0629 \u062C\u0628\u0644\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#7aa6cf"], [0.45, "#e9d6c2"]]);
      const peaks = (base, amp, col) => {
        ctx2.fillStyle = col;
        ctx2.beginPath();
        ctx2.moveTo(0, base);
        for (let i = 0; i <= 12; i++) ctx2.lineTo(w * i / 12, base - amp * (0.4 + r() * 0.6));
        ctx2.lineTo(w, h * 0.55);
        ctx2.lineTo(0, h * 0.55);
        ctx2.fill();
      };
      peaks(h * 0.4, h * 0.2, "#8b9bb5");
      peaks(h * 0.47, h * 0.15, "#5f708c");
      peaks(h * 0.53, h * 0.1, "#2f4a46");
      const img = ctx2.getImageData(0, 0, w, Math.floor(h * 0.55));
      ctx2.save();
      ctx2.translate(0, h * 1.1);
      ctx2.scale(1, -1);
      const tmp = document.createElement("canvas");
      tmp.width = w;
      tmp.height = Math.floor(h * 0.55);
      tmp.getContext("2d").putImageData(img, 0, 0);
      ctx2.globalAlpha = 0.55;
      ctx2.drawImage(tmp, 0, 0);
      ctx2.restore();
      ctx2.globalAlpha = 1;
      const g = ctx2.createLinearGradient(0, h * 0.55, 0, h);
      g.addColorStop(0, "rgba(30,60,80,0.35)");
      g.addColorStop(1, "rgba(10,25,35,0.85)");
      ctx2.fillStyle = g;
      ctx2.fillRect(0, h * 0.55, w, h * 0.45);
      for (let i = 0; i < 40; i++) {
        ctx2.fillStyle = "rgba(255,255,255,0.12)";
        ctx2.fillRect(r() * w, h * (0.56 + r() * 0.4), (20 + r() * 80) * (w / 1e3), 2 * (w / 1e3));
      }
    }
  },
  {
    id: "neonCity",
    label: "\u0645\u062F\u064A\u0646\u0629 \u0646\u064A\u0648\u0646 \u0645\u0645\u0637\u0631\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0a0418"], [0.6, "#24103a"], [1, "#05020a"]]);
      const k = w / 1e3, base = h * 0.7;
      const neon = ["255,40,180", "40,220,255", "180,90,255", "255,170,40"];
      let x = 0;
      while (x < w) {
        const bw = (60 + r() * 120) * k, bh = h * (0.25 + r() * 0.4);
        ctx2.fillStyle = "#0d0618";
        ctx2.fillRect(x, base - bh, bw, bh);
        if (r() < 0.6) {
          const c = neon[Math.floor(r() * 4)];
          ctx2.shadowColor = `rgb(${c})`;
          ctx2.shadowBlur = 20 * k;
          ctx2.fillStyle = `rgb(${c})`;
          ctx2.fillRect(x + bw * 0.2, base - bh + r() * bh * 0.6, bw * 0.6, 8 * k);
          ctx2.shadowBlur = 0;
        }
        for (let wy = base - bh + 14 * k; wy < base; wy += 20 * k) for (let wx = x + 8 * k; wx < x + bw - 8 * k; wx += 16 * k) if (r() < 0.15) {
          ctx2.fillStyle = `rgba(${neon[Math.floor(r() * 4)]},0.6)`;
          ctx2.fillRect(wx, wy, 6 * k, 8 * k);
        }
        x += bw + 4 * k;
      }
      ctx2.fillStyle = "#07030d";
      ctx2.fillRect(0, base, w, h - base);
      for (let i = 0; i < 40; i++) {
        const c = neon[Math.floor(r() * 4)];
        ctx2.fillStyle = `rgba(${c},${0.1 + r() * 0.25})`;
        ctx2.fillRect(r() * w, base + r() * (h - base), 4 * k, (40 + r() * 160) * k);
      }
      ctx2.strokeStyle = "rgba(200,200,255,0.2)";
      ctx2.lineWidth = 1.2 * k;
      for (let i = 0; i < 500; i++) {
        const x0 = r() * w, y0 = r() * h;
        ctx2.beginPath();
        ctx2.moveTo(x0, y0);
        ctx2.lineTo(x0 - 6 * k, y0 + 24 * k);
        ctx2.stroke();
      }
    }
  },
  {
    id: "canyon",
    label: "\u0648\u0627\u062F\u064D \u0635\u062E\u0631\u064A",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#f2c48a"], [0.35, "#e08a4a"]]);
      glow(ctx2, w * 0.5, h * 0.25, w * 0.4, "rgba(255,240,200,0.7)");
      const layers = [["#b8582a", 0.32], ["#9a4422", 0.42], ["#7a3018", 0.55], ["#5a2010", 0.7], ["#3a140a", 0.85]];
      layers.forEach(([col, y], li) => {
        ctx2.fillStyle = col;
        for (let side = -1; side <= 1; side += 2) {
          ctx2.beginPath();
          const edge = side < 0 ? 0 : w, inner = w / 2 + side * w * (0.08 + li * 0.06);
          ctx2.moveTo(edge, h);
          ctx2.lineTo(edge, h * y);
          for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            ctx2.lineTo(edge + (inner - edge) * t, h * y + (r() - 0.3) * h * 0.04 + t * t * h * 0.08);
          }
          ctx2.lineTo(inner, h);
          ctx2.fill();
        }
        ctx2.fillStyle = "rgba(0,0,0,0.12)";
        for (let s = 0; s < 18; s++) ctx2.fillRect(r() * w, h * y + r() * h * 0.15, (40 + r() * 140) * (w / 1e3), 3 * (w / 1e3));
      });
    }
  },
  {
    id: "starTrails",
    label: "\u0645\u0633\u0627\u0631\u0627\u062A \u0627\u0644\u0646\u062C\u0648\u0645",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#02040c"], [0.8, "#0e1630"], [1, "#05060c"]]);
      const cx = w * 0.5, cy = h * 0.2;
      for (let i = 0; i < 420; i++) {
        const R = r() * h * 0.95, a0 = r() * S_TAU, len = 0.25 + r() * 0.35;
        ctx2.strokeStyle = `rgba(${200 + r() * 55},${210 + r() * 45},255,${0.15 + r() * 0.5})`;
        ctx2.lineWidth = (0.6 + r() * 1.6) * (w / 1e3);
        ctx2.beginPath();
        ctx2.arc(cx, cy, R, a0, a0 + len);
        ctx2.stroke();
      }
      ridge(ctx2, w, h, h * 0.82, h * 0.05, 1.5, "#03040a", r);
      ctx2.fillStyle = "#03040a";
      const tx = w * 0.7, ty = h * 0.82;
      ctx2.beginPath();
      ctx2.moveTo(tx - 50, ty);
      ctx2.lineTo(tx, ty - h * 0.2);
      ctx2.lineTo(tx + 50, ty);
      ctx2.fill();
    }
  },
  {
    id: "castle",
    label: "\u0642\u0644\u0639\u0629 \u0639\u0644\u0649 \u062A\u0644",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#141a30"], [0.6, "#6a4a6a"], [0.75, "#e0905a"]]);
      glow(ctx2, w * 0.3, h * 0.7, w * 0.35, "rgba(255,190,130,0.5)");
      const k = w / 1e3, cx = w * 0.55, base = h * 0.55;
      ridge(ctx2, w, h, h * 0.62, h * 0.04, 1, "#2a1a28", r, true);
      ctx2.fillStyle = "#120a14";
      ctx2.beginPath();
      ctx2.moveTo(w * 0.2, h);
      ctx2.quadraticCurveTo(cx, base - h * 0.02, w * 0.95, h);
      ctx2.fill();
      const tower = (x, tw, th) => {
        ctx2.fillRect(x - tw / 2, base - th, tw, th + 40 * k);
        for (let i = 0; i < 4; i++) ctx2.fillRect(x - tw / 2 + i * tw / 3.5, base - th - 18 * k, tw / 7, 18 * k);
      };
      ctx2.fillRect(cx - 160 * k, base - 120 * k, 320 * k, 160 * k);
      for (let i = 0; i < 9; i++) ctx2.fillRect(cx - 160 * k + i * 38 * k, base - 140 * k, 20 * k, 20 * k);
      tower(cx - 170 * k, 70 * k, 220 * k);
      tower(cx + 170 * k, 70 * k, 240 * k);
      tower(cx, 90 * k, 330 * k);
      ctx2.beginPath();
      ctx2.moveTo(cx - 55 * k, base - 330 * k);
      ctx2.lineTo(cx, base - 420 * k);
      ctx2.lineTo(cx + 55 * k, base - 330 * k);
      ctx2.fill();
      ctx2.fillStyle = "rgba(255,200,110,0.85)";
      [[cx, base - 250 * k], [cx - 170 * k, base - 160 * k], [cx + 170 * k, base - 180 * k]].forEach(([x, y]) => ctx2.fillRect(x - 6 * k, y, 12 * k, 22 * k));
      stars(ctx2, w, h, r, 150, h * 0.35);
    }
  },
  {
    id: "sandstorm",
    label: "\u0639\u0627\u0635\u0641\u0629 \u0631\u0645\u0644\u064A\u0629",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#8a5a2a"], [0.5, "#c8904a"], [1, "#6a3e18"]]);
      for (let i = 0; i < 70; i++) {
        const x = r() * w * 1.2 - w * 0.1, y = r() * h, R = w * (0.1 + r() * 0.25);
        const g = ctx2.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${200 + r() * 40},${150 + r() * 40},${90 + r() * 30},0.3)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx2.fillStyle = g;
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.scale(2.5, 0.7);
        ctx2.beginPath();
        ctx2.arc(0, 0, R, 0, S_TAU);
        ctx2.fill();
        ctx2.restore();
      }
      ridge(ctx2, w, h, h * 0.82, h * 0.05, 0.7, "rgba(90,50,20,0.7)", r, true);
      const k = w / 1e3;
      ctx2.fillStyle = "rgba(50,25,10,0.55)";
      [[0.3, 1], [0.36, 0.85], [0.41, 0.75]].forEach(([fx, s]) => {
        const x = w * fx, y = h * 0.8;
        ctx2.beginPath();
        ctx2.ellipse(x, y - 60 * k * s, 14 * k * s, 16 * k * s, 0, 0, S_TAU);
        ctx2.fill();
        ctx2.beginPath();
        ctx2.moveTo(x - 30 * k * s, y + 40 * k * s);
        ctx2.lineTo(x - 18 * k * s, y - 44 * k * s);
        ctx2.lineTo(x + 18 * k * s, y - 44 * k * s);
        ctx2.lineTo(x + 34 * k * s, y + 40 * k * s);
        ctx2.fill();
      });
      ctx2.strokeStyle = "rgba(255,220,170,0.25)";
      ctx2.lineWidth = 1.5 * k;
      for (let i = 0; i < 400; i++) {
        const x = r() * w, y = r() * h;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.lineTo(x + 40 * k, y + 6 * k);
        ctx2.stroke();
      }
    }
  },
  {
    id: "warplanes",
    label: "\u0637\u0627\u0626\u0631\u0627\u062A \u0641\u0648\u0642 \u0627\u0644\u063A\u064A\u0648\u0645",
    cat: "military",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1a2436"], [0.55, "#7a8aa0"], [0.7, "#d8c8b0"]]);
      for (let i = 0; i < 50; i++) {
        const x = r() * w, y = h * (0.6 + r() * 0.4), R = w * (0.1 + r() * 0.15);
        glow(ctx2, x, y, R, "rgba(240,240,245,0.5)");
      }
      const k = w / 1e3;
      const jet = (x, y, s) => {
        ctx2.fillStyle = "#14181f";
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.rotate(-0.35);
        ctx2.scale(s, s);
        ctx2.beginPath();
        ctx2.moveTo(-90, 0);
        ctx2.lineTo(80, -4);
        ctx2.lineTo(100, 0);
        ctx2.lineTo(80, 4);
        ctx2.closePath();
        ctx2.fill();
        ctx2.beginPath();
        ctx2.moveTo(-10, 0);
        ctx2.lineTo(-50, -70);
        ctx2.lineTo(-30, -70);
        ctx2.lineTo(25, -2);
        ctx2.lineTo(25, 2);
        ctx2.lineTo(-30, 70);
        ctx2.lineTo(-50, 70);
        ctx2.closePath();
        ctx2.fill();
        ctx2.beginPath();
        ctx2.moveTo(-80, 0);
        ctx2.lineTo(-100, -28);
        ctx2.lineTo(-88, -28);
        ctx2.lineTo(-65, 0);
        ctx2.lineTo(-88, 28);
        ctx2.lineTo(-100, 28);
        ctx2.closePath();
        ctx2.fill();
        ctx2.restore();
        ctx2.strokeStyle = "rgba(255,255,255,0.5)";
        ctx2.lineWidth = 3 * k;
        ctx2.beginPath();
        ctx2.moveTo(x - 80 * s * Math.cos(0.35), y + 80 * s * Math.sin(0.35));
        ctx2.lineTo(x - w * 0.6 * Math.cos(0.35), y + w * 0.6 * Math.sin(0.35));
        ctx2.stroke();
      };
      jet(w * 0.62, h * 0.3, 1.2 * k);
      jet(w * 0.45, h * 0.42, 0.9 * k);
      jet(w * 0.78, h * 0.45, 0.8 * k);
    }
  },
  {
    id: "tanks",
    label: "\u0645\u062F\u0631\u0651\u0639\u0627\u062A \u0639\u0646\u062F \u0627\u0644\u063A\u0631\u0648\u0628",
    cat: "military",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#2a1a1a"], [0.5, "#a04a2a"], [0.7, "#e8904a"], [0.72, "#4a2a18"], [1, "#140a06"]]);
      glow(ctx2, w * 0.55, h * 0.68, w * 0.3, "rgba(255,200,120,0.6)");
      for (let i = 0; i < 30; i++) glow(ctx2, r() * w, h * (0.4 + r() * 0.3), w * (0.08 + r() * 0.1), "rgba(40,25,20,0.35)");
      const k = w / 1e3, gy = h * 0.74;
      ctx2.fillStyle = "#100805";
      ctx2.fillRect(0, gy, w, h);
      const tank = (x, s, flip) => {
        ctx2.save();
        ctx2.translate(x, gy);
        ctx2.scale(s * flip, s);
        ctx2.fillStyle = "#100805";
        ctx2.beginPath();
        ctx2.moveTo(-120, 0);
        ctx2.lineTo(-130, -30);
        ctx2.lineTo(130, -30);
        ctx2.lineTo(120, 0);
        ctx2.closePath();
        ctx2.fill();
        ctx2.fillRect(-110, -60, 210, 32);
        ctx2.beginPath();
        ctx2.moveTo(-60, -60);
        ctx2.lineTo(-40, -100);
        ctx2.lineTo(50, -100);
        ctx2.lineTo(70, -60);
        ctx2.fill();
        ctx2.fillRect(50, -88, 160, 10);
        ctx2.restore();
      };
      tank(w * 0.3, 1.1 * k, 1);
      tank(w * 0.75, 0.8 * k, -1);
      ctx2.fillStyle = "rgba(255,170,90,0.7)";
      for (let i = 0; i < 80; i++) {
        ctx2.globalAlpha = r();
        ctx2.fillRect(r() * w, r() * h * 0.7, 2 * k, 2 * k);
      }
      ctx2.globalAlpha = 1;
    }
  },
  {
    id: "barbedWire",
    label: "\u0623\u0633\u0644\u0627\u0643 \u0634\u0627\u0626\u0643\u0629",
    cat: "security",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#6a7580"], [0.6, "#3a424c"], [1, "#14171b"]]);
      glow(ctx2, w * 0.7, h * 0.2, w * 0.6, "rgba(255,240,220,0.35)");
      const k = w / 1e3;
      const wire = (y, amp, s) => {
        ctx2.strokeStyle = "#0a0b0d";
        ctx2.lineWidth = 4 * k * s;
        ctx2.beginPath();
        for (let x = -20; x <= w + 20; x += 10) ctx2.lineTo(x, y + Math.sin(x / (90 * s)) * amp);
        ctx2.stroke();
        ctx2.strokeStyle = "rgba(210,215,220,0.6)";
        ctx2.lineWidth = 1.4 * k * s;
        ctx2.beginPath();
        for (let x = -20; x <= w + 20; x += 10) ctx2.lineTo(x, y - 1.5 * k + Math.sin(x / (90 * s)) * amp);
        ctx2.stroke();
        for (let x = 30 * k; x < w; x += 70 * k * s) {
          const yy = y + Math.sin(x / (90 * s)) * amp;
          ctx2.strokeStyle = "#0a0b0d";
          ctx2.lineWidth = 3 * k * s;
          ctx2.beginPath();
          ctx2.moveTo(x - 14 * k * s, yy - 14 * k * s);
          ctx2.lineTo(x + 14 * k * s, yy + 14 * k * s);
          ctx2.moveTo(x + 14 * k * s, yy - 14 * k * s);
          ctx2.lineTo(x - 14 * k * s, yy + 14 * k * s);
          ctx2.stroke();
        }
      };
      wire(h * 0.3, 18 * k, 0.8);
      wire(h * 0.62, 26 * k, 1.2);
      wire(h * 0.86, 34 * k, 1.6);
    }
  },
  {
    id: "terminal",
    label: "\u0634\u0627\u0634\u0629 \u0623\u0648\u0627\u0645\u0631",
    cat: "security",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#030805";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3, fs = 20 * k;
      ctx2.font = `${fs}px monospace`;
      const chars = "0123456789ABCDEF";
      for (let y = fs * 2; y < h; y += fs * 1.5) {
        let line = "";
        const n = Math.floor(10 + r() * 34);
        for (let i = 0; i < n; i++) line += r() < 0.15 ? " " : chars[Math.floor(r() * 16)];
        ctx2.fillStyle = r() < 0.08 ? "rgba(255,80,80,0.8)" : `rgba(60,255,140,${0.25 + r() * 0.45})`;
        ctx2.fillText("> " + line, 40 * k, y);
      }
      glow(ctx2, w / 2, h / 2, w * 0.6, "rgba(40,255,120,0.08)");
      ctx2.fillStyle = "rgba(0,0,0,0.25)";
      for (let y = 0; y < h; y += 4 * k) ctx2.fillRect(0, y, w, 1.6 * k);
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.7);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.8)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "searchlights",
    label: "\u0643\u0634\u0627\u0641\u0627\u062A \u0644\u064A\u0644\u064A\u0629",
    cat: "security",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#03050c"], [1, "#121a2a"]]);
      stars(ctx2, w, h, r, 200, h * 0.6);
      ctx2.globalCompositeOperation = "lighter";
      [[0.2, -0.35], [0.5, 0.15], [0.82, 0.45]].forEach(([fx, a]) => {
        const x = w * fx, y = h * 0.88;
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.rotate(a);
        const g = ctx2.createLinearGradient(0, 0, 0, -h);
        g.addColorStop(0, "rgba(220,235,255,0.45)");
        g.addColorStop(1, "rgba(220,235,255,0)");
        ctx2.fillStyle = g;
        ctx2.beginPath();
        ctx2.moveTo(-10, 0);
        ctx2.lineTo(10, 0);
        ctx2.lineTo(w * 0.12, -h);
        ctx2.lineTo(-w * 0.12, -h);
        ctx2.fill();
        ctx2.restore();
      });
      ctx2.globalCompositeOperation = "source-over";
      ctx2.fillStyle = "#02030a";
      ctx2.fillRect(0, h * 0.88, w, h);
      const k = w / 1e3;
      for (let x = 0; x < w; x += 40 * k) ctx2.fillRect(x, h * 0.84, 4 * k, h * 0.05);
      ctx2.fillRect(0, h * 0.85, w, 3 * k);
    }
  },
  {
    id: "scope",
    label: "\u0645\u0646\u0638\u0627\u0631 \u0645\u0631\u0627\u0642\u0628\u0629",
    cat: "security",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#3a4a3a"], [0.6, "#5a6a50"], [1, "#2a3022"]]);
      const k = w / 1e3;
      for (let i = 0; i < 12; i++) {
        ctx2.fillStyle = `rgba(${30 + r() * 30},${40 + r() * 30},${30 + r() * 20},0.8)`;
        const bw = w * (0.05 + r() * 0.1);
        ctx2.fillRect(r() * w, h * (0.5 + r() * 0.2), bw, h);
      }
      const cx = w / 2, cy = h * 0.5, R = w * 0.42;
      ctx2.fillStyle = "#000";
      ctx2.beginPath();
      ctx2.rect(0, 0, w, h);
      ctx2.moveTo(cx + R, cy);
      ctx2.arc(cx, cy, R, 0, S_TAU, true);
      ctx2.fill();
      const v = ctx2.createRadialGradient(cx, cy, R * 0.7, cx, cy, R);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.85)");
      ctx2.fillStyle = v;
      ctx2.beginPath();
      ctx2.arc(cx, cy, R, 0, S_TAU);
      ctx2.fill();
      ctx2.strokeStyle = "rgba(10,10,10,0.9)";
      ctx2.lineWidth = 3 * k;
      ctx2.beginPath();
      ctx2.moveTo(cx - R, cy);
      ctx2.lineTo(cx - 30 * k, cy);
      ctx2.moveTo(cx + 30 * k, cy);
      ctx2.lineTo(cx + R, cy);
      ctx2.moveTo(cx, cy - R);
      ctx2.lineTo(cx, cy - 30 * k);
      ctx2.moveTo(cx, cy + 30 * k);
      ctx2.lineTo(cx, cy + R);
      ctx2.stroke();
      ctx2.lineWidth = 2 * k;
      for (let i = 1; i <= 6; i++) {
        ctx2.beginPath();
        ctx2.moveTo(cx + i * 50 * k, cy - 8 * k);
        ctx2.lineTo(cx + i * 50 * k, cy + 8 * k);
        ctx2.moveTo(cx - i * 50 * k, cy - 8 * k);
        ctx2.lineTo(cx - i * 50 * k, cy + 8 * k);
        ctx2.moveTo(cx - 8 * k, cy + i * 50 * k);
        ctx2.lineTo(cx + 8 * k, cy + i * 50 * k);
        ctx2.stroke();
      }
      ctx2.fillStyle = "rgba(255,40,30,0.9)";
      ctx2.beginPath();
      ctx2.arc(cx, cy, 5 * k, 0, S_TAU);
      ctx2.fill();
    }
  },
  {
    id: "marbleWhite",
    label: "\u0631\u062E\u0627\u0645 \u0623\u0628\u064A\u0636",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#efece6";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) glow(ctx2, r() * w, r() * h, w * (0.15 + r() * 0.3), "rgba(200,195,185,0.18)");
      const k = w / 1e3;
      for (let v = 0; v < 14; v++) {
        let x = r() * w, y = -20;
        const dx = (r() - 0.5) * 2.2;
        ctx2.strokeStyle = r() < 0.25 ? "rgba(190,150,80,0.55)" : `rgba(90,90,95,${0.12 + r() * 0.25})`;
        ctx2.lineWidth = (0.6 + r() * 2.4) * k;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        while (y < h + 20) {
          x += dx * 18 * k + (r() - 0.5) * 30 * k;
          y += (14 + r() * 26) * k;
          ctx2.lineTo(x, y);
        }
        ctx2.stroke();
      }
    }
  },
  {
    id: "concreteWall",
    label: "\u062C\u062F\u0627\u0631 \u0625\u0633\u0645\u0646\u062A\u064A",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#6e6c68";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) glow(ctx2, r() * w, r() * h, w * (0.08 + r() * 0.2), `rgba(${r() < 0.5 ? "40,40,40" : "170,168,160"},0.15)`);
      const img = ctx2.getImageData(0, 0, w, h), d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (r() - 0.5) * 34;
        d[i] += n;
        d[i + 1] += n;
        d[i + 2] += n;
      }
      ctx2.putImageData(img, 0, 0);
      const k = w / 1e3;
      ctx2.strokeStyle = "rgba(30,30,30,0.5)";
      ctx2.lineWidth = 2 * k;
      for (let y = h / 3; y < h; y += h / 3) {
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        ctx2.lineTo(w, y);
        ctx2.stroke();
      }
      for (let x = w / 2; x < w; x += w / 2) {
        ctx2.beginPath();
        ctx2.moveTo(x, 0);
        ctx2.lineTo(x, h);
        ctx2.stroke();
      }
      ctx2.fillStyle = "rgba(30,30,30,0.55)";
      [[0.25, 1 / 6], [0.75, 1 / 6], [0.25, 0.5], [0.75, 0.5], [0.25, 5 / 6], [0.75, 5 / 6]].forEach(([fx, fy]) => {
        ctx2.beginPath();
        ctx2.arc(w * fx, h * fy, 8 * k, 0, S_TAU);
        ctx2.fill();
      });
    }
  },
  {
    id: "goldBrush",
    label: "\u0636\u0631\u0628\u0627\u062A \u0641\u0631\u0634\u0627\u0629 \u0630\u0647\u0628\u064A\u0629",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#0e0c0a";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3;
      for (let s = 0; s < 4; s++) {
        const y0 = h * (0.15 + s * 0.22 + r() * 0.05), len = w * (0.6 + r() * 0.5), x0 = r() * w * 0.3 - w * 0.1, thick = (50 + r() * 90) * k;
        for (let i = 0; i < 90; i++) {
          const off = (r() - 0.5) * thick;
          const g = ctx2.createLinearGradient(x0, 0, x0 + len, 0);
          g.addColorStop(0, "rgba(240,200,110,0)");
          g.addColorStop(0.15, `rgba(${230 + r() * 25},${180 + r() * 40},${80 + r() * 50},${0.2 + r() * 0.3})`);
          g.addColorStop(0.85, `rgba(${200 + r() * 40},${150 + r() * 40},60,${0.15 + r() * 0.3})`);
          g.addColorStop(1, "rgba(240,200,110,0)");
          ctx2.strokeStyle = g;
          ctx2.lineWidth = (1 + r() * 4) * k;
          ctx2.beginPath();
          ctx2.moveTo(x0, y0 + off);
          ctx2.bezierCurveTo(x0 + len * 0.3, y0 + off - 20 * k, x0 + len * 0.7, y0 + off + 25 * k, x0 + len, y0 + off - 10 * k);
          ctx2.stroke();
        }
      }
    }
  },
  {
    id: "paperLayers",
    label: "\u0637\u0628\u0642\u0627\u062A \u0648\u0631\u0642\u064A\u0629",
    draw(ctx2, w, h, r) {
      const cols = ["#0e3a4a", "#155a6a", "#1e7a80", "#4aa89a", "#a8d8c8", "#f2ead6"];
      ctx2.fillStyle = cols[0];
      ctx2.fillRect(0, 0, w, h);
      cols.slice(1).forEach((c, i) => {
        const base = h * (0.35 + i * 0.13), amp = h * 0.05, ph = r() * 6;
        ctx2.shadowColor = "rgba(0,0,0,0.45)";
        ctx2.shadowBlur = 30 * (w / 1e3);
        ctx2.shadowOffsetY = -6 * (w / 1e3);
        ctx2.fillStyle = c;
        ctx2.beginPath();
        ctx2.moveTo(0, h);
        for (let x = 0; x <= w; x += 10) ctx2.lineTo(x, base + Math.sin(x / (w / 2.4) + ph) * amp + Math.sin(x / (w / 7) + ph) * amp * 0.3);
        ctx2.lineTo(w, h);
        ctx2.fill();
      });
      ctx2.shadowColor = "transparent";
      glow(ctx2, w * 0.7, h * 0.18, w * 0.12, "rgba(255,240,200,0.9)");
    }
  },
  {
    id: "fluid",
    label: "\u0633\u0627\u0626\u0644 \u0644\u0648\u0646\u064A",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#120820";
      ctx2.fillRect(0, 0, w, h);
      const cols = ["255,90,140", "120,80,255", "40,200,220", "255,180,80"];
      for (let b = 0; b < 7; b++) {
        const c = cols[b % 4], cx = r() * w, cy = r() * h;
        ctx2.fillStyle = `rgba(${c},0.5)`;
        ctx2.beginPath();
        for (let i = 0; i <= 64; i++) {
          const a = i / 64 * S_TAU, rr = w * (0.25 + 0.08 * Math.sin(a * 3 + b) + 0.05 * Math.sin(a * 5 + b * 2));
          i ? ctx2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.3) : ctx2.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.3);
        }
        ctx2.fill();
      }
      ctx2.filter = "blur(40px)";
      const tmp = document.createElement("canvas");
      tmp.width = w;
      tmp.height = h;
      tmp.getContext("2d").drawImage(ctx2.canvas, 0, 0);
      ctx2.clearRect(0, 0, w, h);
      ctx2.drawImage(tmp, 0, 0);
      ctx2.filter = "none";
    }
  },
  {
    id: "pMashrabiya",
    label: "\u0645\u0634\u0631\u0628\u064A\u0629",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#f0c070";
      ctx2.fillRect(0, 0, w, h);
      const S = w / 8;
      ctx2.fillStyle = "#3a2210";
      for (let y = 0; y < h + S; y += S) for (let x = 0; x < w + S; x += S) {
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.beginPath();
        ctx2.rect(-S / 2, -S / 2, S, S);
        ctx2.moveTo(0, -S * 0.36);
        ctx2.lineTo(S * 0.36, 0);
        ctx2.lineTo(0, S * 0.36);
        ctx2.lineTo(-S * 0.36, 0);
        ctx2.closePath();
        ctx2.fill("evenodd");
        ctx2.beginPath();
        ctx2.arc(0, 0, S * 0.1, 0, S_TAU);
        ctx2.fill();
        ctx2.restore();
      }
      const v = ctx2.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, h * 0.8);
      v.addColorStop(0, "rgba(255,230,160,0.25)");
      v.addColorStop(1, "rgba(20,10,0,0.7)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "pGirih",
    label: "\u0646\u062C\u0648\u0645 \u0645\u062A\u0634\u0627\u0628\u0643\u0629",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#0c1a2e";
      ctx2.fillRect(0, 0, w, h);
      const S = w / 4, k = w / 1e3;
      ctx2.lineWidth = 6 * k;
      ctx2.strokeStyle = "#d4af6a";
      ctx2.lineJoin = "round";
      const star = (cx, cy, R, n) => {
        ctx2.beginPath();
        for (let i = 0; i <= n * 2; i++) {
          const a = i * Math.PI / n, rr = i % 2 ? R * 0.55 : R;
          ctx2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        ctx2.closePath();
      };
      for (let y = 0; y < h + S; y += S) for (let x = 0; x < w + S; x += S) {
        star(x, y, S * 0.46, 8);
        ctx2.fillStyle = "#16304e";
        ctx2.fill();
        ctx2.stroke();
        star(x, y, S * 0.2, 8);
        ctx2.fillStyle = "#d4af6a";
        ctx2.fill();
        star(x + S / 2, y + S / 2, S * 0.2, 4);
        ctx2.fillStyle = "#7a1c2a";
        ctx2.fill();
        ctx2.stroke();
      }
    }
  },
  {
    id: "pWaves",
    label: "\u0645\u0648\u062C\u0627\u062A \u062E\u0637\u064A\u0629",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#0d0d12";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3;
      for (let i = 0; i < 70; i++) {
        const y0 = h / 70 * i;
        ctx2.strokeStyle = `hsla(${20 + i * 2.2},80%,${45 + i % 5 * 5}%,0.85)`;
        ctx2.lineWidth = 3 * k;
        ctx2.beginPath();
        for (let x = 0; x <= w; x += 8) ctx2.lineTo(x, y0 + Math.sin(x / (w / 3) + i * 0.15) * 40 * k + Math.sin(x / (w / 9) + i * 0.3) * 10 * k);
        ctx2.stroke();
      }
    }
  },
  {
    id: "pArches",
    label: "\u0623\u0642\u0648\u0627\u0633 \u0645\u062A\u0643\u0631\u0631\u0629",
    cat: "pattern",
    draw(ctx2, w, h) {
      ctx2.fillStyle = "#e9dcc4";
      ctx2.fillRect(0, 0, w, h);
      const cw = w / 4, ch = cw * 1.6, k = w / 1e3;
      const cols = ["#1f4a5a", "#c0623a", "#d9a648", "#2f6a4a"];
      for (let row = 0, y = 0; y < h + ch; y += ch, row++) for (let col = 0, x = 0; x < w; x += cw, col++) {
        const c = cols[(row + col) % 4], aw = cw * 0.7, ax = x + (cw - aw) / 2, ay = y + ch * 0.15;
        ctx2.fillStyle = c;
        ctx2.beginPath();
        ctx2.moveTo(ax, y + ch * 0.92);
        ctx2.lineTo(ax, ay + aw / 2);
        ctx2.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0);
        ctx2.lineTo(ax + aw, y + ch * 0.92);
        ctx2.closePath();
        ctx2.fill();
        ctx2.strokeStyle = "#e9dcc4";
        ctx2.lineWidth = 6 * k;
        ctx2.beginPath();
        ctx2.moveTo(ax + aw * 0.2, y + ch * 0.92);
        ctx2.lineTo(ax + aw * 0.2, ay + aw / 2 + aw * 0.05);
        ctx2.arc(ax + aw / 2, ay + aw / 2 + aw * 0.05, aw * 0.3, Math.PI, 0);
        ctx2.lineTo(ax + aw * 0.8, y + ch * 0.92);
        ctx2.stroke();
      }
    }
  },
  // ═════════════ أكاديمي وصحافة وكتابة ═════════════
  {
    id: "newspaper",
    label: "\u0635\u0641\u062D\u0629 \u0635\u062D\u064A\u0641\u0629",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#e9e2d2";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3, m = 50 * k;
      ctx2.fillStyle = "#1a1714";
      ctx2.fillRect(m, 60 * k, w - m * 2, 90 * k);
      ctx2.fillRect(m, 165 * k, w - m * 2, 4 * k);
      ctx2.fillRect(m, 178 * k, w - m * 2, 1.5 * k);
      const cols = 4, gap = 22 * k, cw = (w - m * 2 - gap * (cols - 1)) / cols;
      let y0 = 210 * k;
      ctx2.fillStyle = "#9a948a";
      ctx2.fillRect(m, y0, cw * 2 + gap, 300 * k);
      for (let i = 0; i < 400; i++) {
        ctx2.fillStyle = `rgba(30,28,25,${r() * 0.25})`;
        ctx2.fillRect(m + r() * (cw * 2 + gap), y0 + r() * 300 * k, 3 * k, 3 * k);
      }
      for (let c = 0; c < cols; c++) {
        const x = w - m - (c + 1) * cw - c * gap;
        let y = c < 2 ? y0 : y0 + 320 * k;
        if (c >= 2) {
          ctx2.fillStyle = "#1a1714";
          ctx2.fillRect(x, y0, cw, 34 * k);
          y = y0 + 50 * k;
        }
        while (y < h - m) {
          if (r() < 0.06) {
            ctx2.fillStyle = "#1a1714";
            ctx2.fillRect(x, y, cw * (0.5 + r() * 0.5), 18 * k);
            y += 34 * k;
            continue;
          }
          const len = r() < 0.12 ? cw * (0.3 + r() * 0.4) : cw;
          ctx2.fillStyle = "rgba(40,36,32,0.55)";
          ctx2.fillRect(x + cw - len, y, len, 5 * k);
          y += 13 * k;
        }
        if (c < cols - 1) {
          ctx2.fillStyle = "rgba(26,23,20,0.4)";
          ctx2.fillRect(x - gap / 2, y0, 1.2 * k, h - y0 - m);
        }
      }
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(90,70,40,0.45)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "journalPage",
    label: "\u0645\u062C\u0644\u0629 \u0639\u0644\u0645\u064A\u0629",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#fbfaf6";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3, m = 70 * k;
      ctx2.fillStyle = "#1d3a5f";
      ctx2.fillRect(0, 0, w, 26 * k);
      ctx2.fillStyle = "rgba(30,30,35,0.8)";
      ctx2.fillRect(m + 120 * k, 90 * k, w - m * 2 - 240 * k, 22 * k);
      ctx2.fillRect(m + 200 * k, 126 * k, w - m * 2 - 400 * k, 22 * k);
      ctx2.fillStyle = "rgba(30,30,35,0.45)";
      ctx2.fillRect(m + 300 * k, 175 * k, w - m * 2 - 600 * k, 9 * k);
      ctx2.fillStyle = "#eef1f5";
      ctx2.fillRect(m, 215 * k, w - m * 2, 170 * k);
      for (let y = 235 * k; y < 370 * k; y += 14 * k) {
        ctx2.fillStyle = "rgba(40,40,50,0.45)";
        ctx2.fillRect(m + 20 * k, y, w - m * 2 - 40 * k, 5 * k);
      }
      const cw = (w - m * 3) / 2;
      for (let c = 0; c < 2; c++) {
        const x = m + c * (cw + m);
        let y = 420 * k;
        while (y < h - m) {
          if (c === 0 && y > 700 * k && y < 720 * k) {
            ctx2.strokeStyle = "#1d3a5f";
            ctx2.lineWidth = 2 * k;
            ctx2.strokeRect(x, y, cw, 260 * k);
            ctx2.beginPath();
            ctx2.moveTo(x + 20 * k, y + 230 * k);
            for (let i = 0; i <= 10; i++) ctx2.lineTo(x + 20 * k + (cw - 40 * k) * (i / 10), y + 230 * k - (i * i * 1.8 + r() * 20) * k);
            ctx2.stroke();
            ctx2.fillStyle = "rgba(29,58,95,0.25)";
            for (let i = 0; i < 7; i++) ctx2.fillRect(x + 30 * k + i * (cw / 8), y + 230 * k - (40 + r() * 120) * k, 18 * k, (40 + r() * 120) * k * 0 + 1);
            y += 290 * k;
            continue;
          }
          if (r() < 0.05) {
            ctx2.fillStyle = "rgba(29,58,95,0.9)";
            ctx2.fillRect(x + cw * 0.4, y, cw * 0.6, 9 * k);
            y += 26 * k;
            continue;
          }
          ctx2.fillStyle = "rgba(40,40,50,0.4)";
          ctx2.fillRect(x + (r() < 0.1 ? cw * 0.3 : 0), y, r() < 0.1 ? cw * 0.7 : cw, 5 * k);
          y += 13 * k;
        }
      }
    }
  },
  {
    id: "typewriter",
    label: "\u0622\u0644\u0629 \u0643\u0627\u062A\u0628\u0629",
    cat: "academic",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#2a1d14"], [1, "#120c08"]]);
      glow(ctx2, w * 0.5, h * 0.35, w * 0.7, "rgba(255,200,130,0.2)");
      const k = w / 1e3;
      ctx2.save();
      ctx2.translate(w * 0.5, h * 0.36);
      ctx2.rotate(-0.03);
      ctx2.shadowColor = "rgba(0,0,0,0.6)";
      ctx2.shadowBlur = 40 * k;
      ctx2.fillStyle = "#f2ead8";
      ctx2.fillRect(-w * 0.3, -h * 0.38, w * 0.6, h * 0.5);
      ctx2.shadowBlur = 0;
      ctx2.font = `${24 * k}px "Courier New", monospace`;
      ctx2.fillStyle = "rgba(30,25,20,0.75)";
      for (let i = 0; i < 5; i++) {
        let line = "";
        const n = 16 + Math.floor(r() * 12);
        for (let j = 0; j < n; j++) line += r() < 0.18 ? " " : String.fromCharCode(97 + Math.floor(r() * 26));
        ctx2.fillText(line, -w * 0.25, -h * 0.1 + i * 34 * k);
      }
      ctx2.restore();
      ctx2.fillStyle = "#0e0d0c";
      ctx2.beginPath();
      ctx2.moveTo(w * 0.1, h * 0.95);
      ctx2.lineTo(w * 0.15, h * 0.55);
      ctx2.lineTo(w * 0.85, h * 0.55);
      ctx2.lineTo(w * 0.9, h * 0.95);
      ctx2.fill();
      ctx2.fillStyle = "#1e1c1a";
      ctx2.fillRect(w * 0.12, h * 0.48, w * 0.76, h * 0.07);
      const g = ctx2.createLinearGradient(0, h * 0.48, 0, h * 0.55);
      g.addColorStop(0, "rgba(255,255,255,0.2)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx2.fillStyle = g;
      ctx2.fillRect(w * 0.12, h * 0.48, w * 0.76, h * 0.07);
      for (let row = 0; row < 4; row++) for (let i = 0; i < 10 - row % 2; i++) {
        const x = w * (0.22 + row * 0.015) + i * w * 0.062, y = h * (0.64 + row * 0.07);
        ctx2.fillStyle = "#2b2825";
        ctx2.beginPath();
        ctx2.arc(x, y, w * 0.024, 0, S_TAU);
        ctx2.fill();
        ctx2.strokeStyle = "rgba(210,180,120,0.6)";
        ctx2.lineWidth = 2 * k;
        ctx2.stroke();
        ctx2.fillStyle = "#e8dcc0";
        ctx2.beginPath();
        ctx2.arc(x, y, w * 0.016, 0, S_TAU);
        ctx2.fill();
      }
    }
  },
  {
    id: "linedNotebook",
    label: "\u062F\u0641\u062A\u0631 \u0645\u0633\u0637\u0651\u0631",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#fbf8ef";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3;
      ctx2.strokeStyle = "rgba(90,140,200,0.45)";
      ctx2.lineWidth = 2 * k;
      for (let y = 150 * k; y < h; y += 46 * k) {
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        ctx2.lineTo(w, y);
        ctx2.stroke();
      }
      ctx2.strokeStyle = "rgba(220,70,70,0.6)";
      ctx2.lineWidth = 3 * k;
      ctx2.beginPath();
      ctx2.moveTo(w - 120 * k, 0);
      ctx2.lineTo(w - 120 * k, h);
      ctx2.stroke();
      ctx2.strokeStyle = "rgba(30,50,110,0.55)";
      ctx2.lineWidth = 3 * k;
      ctx2.lineCap = "round";
      for (let line = 0; line < 9; line++) {
        const y = 150 * k + (line + 4) * 46 * k - 10 * k;
        let x = w - 160 * k;
        const end = 120 * k + r() * 300 * k;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        while (x > end) {
          const step = (8 + r() * 16) * k;
          x -= step;
          ctx2.lineTo(x, y - r() * 14 * k * (r() < 0.3 ? 1.6 : 1));
        }
        ctx2.stroke();
      }
      ctx2.fillStyle = "#2a2622";
      for (let y = 60 * k; y < h; y += 90 * k) {
        ctx2.beginPath();
        ctx2.arc(w - 50 * k, y, 14 * k, 0, S_TAU);
        ctx2.fill();
      }
    }
  },
  {
    id: "chalkboard",
    label: "\u0633\u0628\u0651\u0648\u0631\u0629 \u0648\u0645\u0639\u0627\u062F\u0644\u0627\u062A",
    cat: "academic",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#1f3a2c"], [1, "#132a1f"]]);
      for (let i = 0; i < 30; i++) glow(ctx2, r() * w, r() * h, w * (0.1 + r() * 0.2), "rgba(220,230,220,0.05)");
      const k = w / 1e3;
      const eqs = ["E = mc\xB2", "\u222B f(x) dx", "a\xB2 + b\xB2 = c\xB2", "\u03A3 n = n(n+1)/2", "F = ma", "\u03C0 \u2248 3.1416", "\u0394x \xB7 \u0394p \u2265 \u0127/2", "lim x\u2192\u221E", "sin\xB2\u03B8 + cos\xB2\u03B8 = 1", "PV = nRT"];
      for (let i = 0; i < 16; i++) {
        ctx2.save();
        ctx2.translate(r() * w * 0.8 + w * 0.05, r() * h * 0.9 + h * 0.05);
        ctx2.rotate((r() - 0.5) * 0.15);
        ctx2.font = `${(30 + r() * 30) * k}px Georgia, serif`;
        ctx2.fillStyle = `rgba(240,240,230,${0.35 + r() * 0.45})`;
        ctx2.fillText(eqs[Math.floor(r() * eqs.length)], 0, 0);
        ctx2.restore();
      }
      ctx2.strokeStyle = "rgba(240,240,230,0.4)";
      ctx2.lineWidth = 3 * k;
      ctx2.beginPath();
      ctx2.arc(w * 0.7, h * 0.7, w * 0.12, 0, S_TAU);
      ctx2.stroke();
      ctx2.beginPath();
      ctx2.moveTo(w * 0.58, h * 0.7);
      ctx2.lineTo(w * 0.82, h * 0.7);
      ctx2.moveTo(w * 0.7, h * 0.7);
      ctx2.lineTo(w * 0.78, h * 0.62);
      ctx2.stroke();
      ctx2.fillStyle = "#5a3a20";
      ctx2.fillRect(0, h - 40 * k, w, 40 * k);
      ctx2.fillRect(0, 0, w, 24 * k);
    }
  },
  {
    id: "openBook",
    label: "\u0643\u062A\u0627\u0628 \u0645\u0641\u062A\u0648\u062D",
    cat: "academic",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#2a1c12"], [1, "#0e0905"]]);
      glow(ctx2, w * 0.5, h * 0.55, w * 0.7, "rgba(255,210,150,0.25)");
      const k = w / 1e3, cx = w / 2, top = h * 0.42, bot = h * 0.88, pw = w * 0.44;
      ctx2.shadowColor = "rgba(0,0,0,0.7)";
      ctx2.shadowBlur = 50 * k;
      ctx2.shadowOffsetY = 20 * k;
      ctx2.fillStyle = "#4a2a16";
      ctx2.fillRect(cx - pw - 14 * k, top + 10 * k, pw * 2 + 28 * k, bot - top);
      ctx2.shadowBlur = 0;
      ctx2.shadowOffsetY = 0;
      for (let side = -1; side <= 1; side += 2) {
        ctx2.fillStyle = "#f2e8d2";
        ctx2.beginPath();
        ctx2.moveTo(cx, top + 20 * k);
        ctx2.quadraticCurveTo(cx + side * pw * 0.5, top - 30 * k, cx + side * pw, top);
        ctx2.lineTo(cx + side * pw, bot - 10 * k);
        ctx2.quadraticCurveTo(cx + side * pw * 0.5, bot - 30 * k, cx, bot);
        ctx2.closePath();
        ctx2.fill();
        const g = ctx2.createLinearGradient(cx, 0, cx + side * pw * 0.25, 0);
        g.addColorStop(0, "rgba(0,0,0,0.35)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx2.fillStyle = g;
        ctx2.fill();
        for (let y = top + 50 * k; y < bot - 50 * k; y += 18 * k) {
          const inset = 40 * k;
          ctx2.fillStyle = "rgba(60,45,30,0.4)";
          const len = pw - inset * 2 - (r() < 0.1 ? r() * pw * 0.4 : 0);
          ctx2.fillRect(side < 0 ? cx - inset - len : cx + inset, y + Math.abs(y - (top + bot) / 2) / h * 0, len, 5 * k);
        }
      }
      ctx2.fillStyle = "rgba(255,240,200,0.5)";
      for (let i = 0; i < 60; i++) {
        ctx2.globalAlpha = r() * 0.8;
        ctx2.beginPath();
        ctx2.arc(cx + (r() - 0.5) * w * 0.6, top - r() * h * 0.35, (1 + r() * 3) * k, 0, S_TAU);
        ctx2.fill();
      }
      ctx2.globalAlpha = 1;
    }
  },
  {
    id: "quill",
    label: "\u0631\u064A\u0634\u0629 \u0648\u0645\u062D\u0628\u0631\u0629",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#d9c49a";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 25; i++) glow(ctx2, r() * w, r() * h, w * (0.08 + r() * 0.2), `rgba(120,80,30,${0.06 + r() * 0.08})`);
      const k = w / 1e3;
      ctx2.strokeStyle = "rgba(40,25,10,0.55)";
      ctx2.lineWidth = 3 * k;
      ctx2.lineCap = "round";
      for (let line = 0; line < 10; line++) {
        const y = h * 0.12 + line * 46 * k;
        let x = w * 0.88;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        while (x > w * (0.2 + r() * 0.1)) {
          x -= (10 + r() * 20) * k;
          ctx2.quadraticCurveTo(x + 6 * k, y - r() * 20 * k, x, y - r() * 6 * k);
        }
        ctx2.stroke();
      }
      const ix = w * 0.3, iy = h * 0.8;
      ctx2.fillStyle = "#121010";
      ctx2.beginPath();
      ctx2.ellipse(ix, iy, 90 * k, 26 * k, 0, 0, S_TAU);
      ctx2.fill();
      ctx2.fillRect(ix - 90 * k, iy - 110 * k, 180 * k, 110 * k);
      ctx2.beginPath();
      ctx2.ellipse(ix, iy - 110 * k, 90 * k, 26 * k, 0, 0, S_TAU);
      ctx2.fillStyle = "#2a2622";
      ctx2.fill();
      ctx2.fillStyle = "#121010";
      ctx2.fillRect(ix - 40 * k, iy - 150 * k, 80 * k, 40 * k);
      ctx2.save();
      ctx2.translate(ix + 10 * k, iy - 140 * k);
      ctx2.rotate(0.55);
      const fl = h * 0.5;
      ctx2.fillStyle = "#f4efe4";
      ctx2.beginPath();
      ctx2.moveTo(0, 0);
      ctx2.quadraticCurveTo(70 * k, -fl * 0.4, 30 * k, -fl);
      ctx2.quadraticCurveTo(-30 * k, -fl * 0.5, 0, 0);
      ctx2.fill();
      ctx2.strokeStyle = "rgba(120,100,70,0.6)";
      ctx2.lineWidth = 1.5 * k;
      for (let i = 0; i < 40; i++) {
        const t = i / 40;
        ctx2.beginPath();
        ctx2.moveTo(8 * k * t, -fl * t);
        ctx2.lineTo(40 * k * Math.sin(t * 3), -fl * t - 30 * k);
        ctx2.stroke();
      }
      ctx2.strokeStyle = "#3a2a1a";
      ctx2.lineWidth = 3 * k;
      ctx2.beginPath();
      ctx2.moveTo(0, 30 * k);
      ctx2.quadraticCurveTo(20 * k, -fl * 0.5, 30 * k, -fl);
      ctx2.stroke();
      ctx2.restore();
    }
  },
  {
    id: "graphPaper",
    label: "\u0648\u0631\u0642 \u0628\u064A\u0627\u0646\u064A \u0648\u0631\u0633\u0648\u0645",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#f7fafc";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3;
      for (let x = 0; x < w; x += 20 * k) {
        ctx2.strokeStyle = Math.round(x / (20 * k)) % 5 === 0 ? "rgba(60,140,180,0.35)" : "rgba(60,140,180,0.15)";
        ctx2.lineWidth = 1;
        ctx2.beginPath();
        ctx2.moveTo(x, 0);
        ctx2.lineTo(x, h);
        ctx2.stroke();
      }
      for (let y = 0; y < h; y += 20 * k) {
        ctx2.strokeStyle = Math.round(y / (20 * k)) % 5 === 0 ? "rgba(60,140,180,0.35)" : "rgba(60,140,180,0.15)";
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        ctx2.lineTo(w, y);
        ctx2.stroke();
      }
      const ox = 100 * k, oy = h * 0.88;
      ctx2.strokeStyle = "#1a2a3a";
      ctx2.lineWidth = 3 * k;
      ctx2.beginPath();
      ctx2.moveTo(ox, h * 0.45);
      ctx2.lineTo(ox, oy);
      ctx2.lineTo(w - 60 * k, oy);
      ctx2.stroke();
      const series = [["#d9534f", 0], ["#2a7ab8", 1], ["#3a9a5a", 2]];
      series.forEach(([c, s]) => {
        ctx2.strokeStyle = c;
        ctx2.lineWidth = 4 * k;
        ctx2.beginPath();
        let y = oy - (60 + s * 40) * k;
        for (let i = 0; i <= 14; i++) {
          const x = ox + i * ((w - 180 * k) / 14);
          y -= (r() - 0.35 + s * 0.05) * 50 * k;
          y = Math.max(h * 0.48, Math.min(oy - 10 * k, y));
          i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
          ctx2.fillStyle = c;
          ctx2.fillRect(x - 4 * k, y - 4 * k, 8 * k, 8 * k);
        }
        ctx2.stroke();
      });
      for (let i = 0; i < 6; i++) {
        const bh = (60 + r() * 220) * k;
        ctx2.fillStyle = ["rgba(42,122,184,0.6)", "rgba(217,83,79,0.6)"][i % 2];
        ctx2.fillRect(ox + 40 * k + i * 120 * k, h * 0.35 - bh, 60 * k, bh);
      }
      ctx2.strokeStyle = "#1a2a3a";
      ctx2.beginPath();
      ctx2.moveTo(ox, h * 0.08);
      ctx2.lineTo(ox, h * 0.35);
      ctx2.lineTo(w - 60 * k, h * 0.35);
      ctx2.stroke();
    }
  },
  {
    id: "deskTop",
    label: "\u0645\u0643\u062A\u0628 \u0628\u0627\u062D\u062B",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#5a3820";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) {
        ctx2.strokeStyle = `rgba(${r() < 0.5 ? "40,20,8" : "150,100,60"},${0.1 + r() * 0.15})`;
        ctx2.lineWidth = 1 + r() * 3;
        const y = r() * h;
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        for (let x = 0; x <= w; x += 50) ctx2.lineTo(x, y + Math.sin(x / 200 + i) * 4);
        ctx2.stroke();
      }
      const k = w / 1e3;
      const paper = (x, y, pw, ph, rot, col) => {
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.rotate(rot);
        ctx2.shadowColor = "rgba(0,0,0,0.5)";
        ctx2.shadowBlur = 24 * k;
        ctx2.shadowOffsetY = 8 * k;
        ctx2.fillStyle = col;
        ctx2.fillRect(-pw / 2, -ph / 2, pw, ph);
        ctx2.shadowBlur = 0;
        ctx2.shadowOffsetY = 0;
        for (let yy = -ph / 2 + 40 * k; yy < ph / 2 - 30 * k; yy += 16 * k) {
          ctx2.fillStyle = "rgba(40,40,40,0.35)";
          ctx2.fillRect(-pw / 2 + 30 * k, yy, pw - 60 * k - (r() < 0.15 ? r() * pw * 0.4 : 0), 5 * k);
        }
        ctx2.restore();
      };
      paper(w * 0.35, h * 0.3, w * 0.5, h * 0.42, -0.12, "#f4f1ea");
      paper(w * 0.62, h * 0.5, w * 0.5, h * 0.42, 0.08, "#fbfaf6");
      paper(w * 0.4, h * 0.78, w * 0.45, h * 0.35, -0.04, "#efe8d6");
      ctx2.save();
      ctx2.translate(w * 0.8, h * 0.82);
      ctx2.shadowColor = "rgba(0,0,0,0.5)";
      ctx2.shadowBlur = 20 * k;
      ctx2.fillStyle = "#e8e2d6";
      ctx2.beginPath();
      ctx2.arc(0, 0, 80 * k, 0, S_TAU);
      ctx2.fill();
      ctx2.shadowBlur = 0;
      ctx2.fillStyle = "#3a1e0e";
      ctx2.beginPath();
      ctx2.arc(0, 0, 64 * k, 0, S_TAU);
      ctx2.fill();
      ctx2.restore();
      ctx2.save();
      ctx2.translate(w * 0.75, h * 0.25);
      ctx2.rotate(-0.7);
      ctx2.fillStyle = "#1a1a1c";
      ctx2.fillRect(-10 * k, -170 * k, 20 * k, 340 * k);
      ctx2.fillStyle = "#c9a04a";
      ctx2.fillRect(-10 * k, -100 * k, 20 * k, 10 * k);
      ctx2.restore();
      ctx2.save();
      ctx2.translate(w * 0.15, h * 0.62);
      ctx2.rotate(0.3);
      ctx2.strokeStyle = "#c9a04a";
      ctx2.lineWidth = 6 * k;
      ctx2.beginPath();
      ctx2.arc(-40 * k, 0, 36 * k, 0, S_TAU);
      ctx2.arc(40 * k, 0, 36 * k, 0, S_TAU);
      ctx2.stroke();
      ctx2.restore();
    }
  },
  {
    id: "metalType",
    label: "\u062D\u0631\u0648\u0641 \u0637\u0628\u0627\u0639\u0629",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#121212";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3, s = 78 * k;
      const letters = "\u0627\u0628\u062A\u062B\u062C\u062D\u062E\u062F\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063A\u0641\u0642\u0643\u0644\u0645\u0646\u0647\u0648\u064A";
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      for (let y = 0; y < h + s; y += s) for (let x = 0; x < w + s; x += s) {
        const sh = 0.3 + r() * 0.4;
        const g = ctx2.createLinearGradient(x, y, x + s, y + s);
        g.addColorStop(0, `rgba(${150 * sh + 60},${150 * sh + 60},${150 * sh + 60},1)`);
        g.addColorStop(1, `rgba(${70 * sh},${70 * sh},${70 * sh},1)`);
        ctx2.fillStyle = g;
        ctx2.fillRect(x + 3 * k, y + 3 * k, s - 6 * k, s - 6 * k);
        ctx2.font = `bold ${s * 0.55}px "Amiri", serif`;
        ctx2.fillStyle = r() < 0.08 ? "#c9302c" : "rgba(20,20,20,0.85)";
        ctx2.save();
        ctx2.translate(x + s / 2, y + s / 2);
        ctx2.scale(-1, 1);
        ctx2.fillText(letters[Math.floor(r() * letters.length)], 0, 0);
        ctx2.restore();
      }
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.7);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.75)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "magazineCollage",
    label: "\u0642\u0635\u0627\u0635\u0627\u062A \u0645\u062C\u0644\u0627\u062A",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#ece4d4";
      ctx2.fillRect(0, 0, w, h);
      const k = w / 1e3, cols = ["#c0392b", "#1f3a5f", "#e8b84a", "#2f6a4a", "#111111", "#f4f0e8", "#8a3a6a"];
      for (let i = 0; i < 26; i++) {
        const pw = (140 + r() * 260) * k, ph = (100 + r() * 300) * k;
        ctx2.save();
        ctx2.translate(r() * w, r() * h);
        ctx2.rotate((r() - 0.5) * 0.6);
        ctx2.shadowColor = "rgba(0,0,0,0.35)";
        ctx2.shadowBlur = 12 * k;
        ctx2.shadowOffsetY = 4 * k;
        const c = cols[Math.floor(r() * cols.length)];
        ctx2.fillStyle = c;
        ctx2.fillRect(-pw / 2, -ph / 2, pw, ph);
        ctx2.shadowBlur = 0;
        ctx2.shadowOffsetY = 0;
        const light = c === "#f4f0e8" || c === "#e8b84a";
        ctx2.fillStyle = light ? "rgba(20,20,20,0.55)" : "rgba(255,255,255,0.55)";
        if (r() < 0.5) ctx2.fillRect(-pw / 2 + 14 * k, -ph / 2 + 14 * k, pw * 0.7, 18 * k);
        for (let yy = -ph / 2 + 44 * k; yy < ph / 2 - 10 * k; yy += 12 * k) ctx2.fillRect(-pw / 2 + 14 * k, yy, pw - 28 * k, 4 * k);
        ctx2.restore();
      }
      ctx2.fillStyle = "rgba(236,228,212,0.35)";
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "manuscript",
    label: "\u0645\u062E\u0637\u0648\u0637\u0629 \u0639\u0631\u0628\u064A\u0629",
    cat: "academic",
    draw(ctx2, w, h, r) {
      ctx2.fillStyle = "#d8bf8a";
      ctx2.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) glow(ctx2, r() * w, r() * h, w * (0.06 + r() * 0.2), `rgba(110,70,25,${0.05 + r() * 0.1})`);
      const k = w / 1e3, m = 90 * k;
      ctx2.strokeStyle = "#7a1c1c";
      ctx2.lineWidth = 5 * k;
      ctx2.strokeRect(m, m, w - m * 2, h - m * 2);
      ctx2.strokeStyle = "#c9a04a";
      ctx2.lineWidth = 2 * k;
      ctx2.strokeRect(m + 14 * k, m + 14 * k, w - m * 2 - 28 * k, h - m * 2 - 28 * k);
      ctx2.strokeStyle = "rgba(30,18,8,0.75)";
      ctx2.lineCap = "round";
      for (let line = 0; line < 22; line++) {
        const y = m + 70 * k + line * 52 * k;
        if (y > h - m - 40 * k) break;
        let x = w - m - 40 * k;
        ctx2.lineWidth = (2.5 + r()) * k;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        while (x > m + 40 * k) {
          const word = (40 + r() * 90) * k;
          const xe = Math.max(m + 40 * k, x - word);
          for (let xx = x; xx > xe; xx -= 10 * k) ctx2.lineTo(xx, y - Math.abs(Math.sin(xx * 0.08)) * (r() < 0.2 ? 26 : 9) * k);
          ctx2.stroke();
          x = xe - 18 * k;
          ctx2.beginPath();
          ctx2.moveTo(x, y);
          if (r() < 0.08) {
            ctx2.fillStyle = "#7a1c1c";
            ctx2.beginPath();
            ctx2.arc(x + 9 * k, y - 8 * k, 6 * k, 0, S_TAU);
            ctx2.fill();
            ctx2.beginPath();
            ctx2.moveTo(x, y);
          }
        }
      }
      const v = ctx2.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(70,40,10,0.6)");
      ctx2.fillStyle = v;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "graduation",
    label: "\u0642\u0628\u0639\u0629 \u0627\u0644\u062A\u062E\u0631\u062C",
    cat: "academic",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0d1a33"], [1, "#05080f"]]);
      glow(ctx2, w * 0.5, h * 0.45, w * 0.55, "rgba(212,175,106,0.25)");
      const k = w / 1e3, cx = w / 2, cy = h * 0.45;
      ctx2.fillStyle = "#0a0a0c";
      ctx2.beginPath();
      ctx2.moveTo(cx - 140 * k, cy + 40 * k);
      ctx2.lineTo(cx - 140 * k, cy + 130 * k);
      ctx2.quadraticCurveTo(cx, cy + 190 * k, cx + 140 * k, cy + 130 * k);
      ctx2.lineTo(cx + 140 * k, cy + 40 * k);
      ctx2.fill();
      ctx2.fillStyle = "#16161a";
      ctx2.beginPath();
      ctx2.moveTo(cx, cy - 110 * k);
      ctx2.lineTo(cx + 300 * k, cy);
      ctx2.lineTo(cx, cy + 110 * k);
      ctx2.lineTo(cx - 300 * k, cy);
      ctx2.closePath();
      ctx2.fill();
      ctx2.strokeStyle = "rgba(212,175,106,0.5)";
      ctx2.lineWidth = 2 * k;
      ctx2.stroke();
      ctx2.strokeStyle = "#d4af6a";
      ctx2.lineWidth = 6 * k;
      ctx2.beginPath();
      ctx2.moveTo(cx, cy);
      ctx2.quadraticCurveTo(cx + 180 * k, cy + 20 * k, cx + 220 * k, cy + 160 * k);
      ctx2.stroke();
      ctx2.fillStyle = "#d4af6a";
      ctx2.beginPath();
      ctx2.arc(cx, cy, 14 * k, 0, S_TAU);
      ctx2.fill();
      for (let i = 0; i < 12; i++) ctx2.fillRect(cx + 210 * k + i * 2 * k, cy + 160 * k, 2 * k, (50 + r() * 20) * k);
      for (let i = 0; i < 90; i++) {
        ctx2.fillStyle = ["#d4af6a", "#f0e0b0", "#8ab4ff"][Math.floor(r() * 3)];
        ctx2.globalAlpha = 0.6;
        ctx2.save();
        ctx2.translate(r() * w, r() * h);
        ctx2.rotate(r() * 3);
        ctx2.fillRect(0, 0, 10 * k, 4 * k);
        ctx2.restore();
      }
      ctx2.globalAlpha = 1;
    }
  },
  {
    id: "researchLab",
    label: "\u0645\u062E\u062A\u0628\u0631 \u0623\u0628\u062D\u0627\u062B",
    cat: "academic",
    draw(ctx2, w, h, r) {
      vGrad(ctx2, w, h, [[0, "#0a1a24"], [1, "#04090d"]]);
      const k = w / 1e3;
      glow(ctx2, w * 0.5, h * 0.4, w * 0.6, "rgba(80,200,255,0.15)");
      const flask = (x, y, s, c) => {
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.scale(s, s);
        ctx2.strokeStyle = "rgba(200,240,255,0.85)";
        ctx2.lineWidth = 4;
        ctx2.beginPath();
        ctx2.moveTo(-18, -160);
        ctx2.lineTo(-18, -60);
        ctx2.lineTo(-90, 60);
        ctx2.quadraticCurveTo(-96, 80, -70, 80);
        ctx2.lineTo(70, 80);
        ctx2.quadraticCurveTo(96, 80, 90, 60);
        ctx2.lineTo(18, -60);
        ctx2.lineTo(18, -160);
        ctx2.stroke();
        ctx2.fillStyle = c;
        ctx2.beginPath();
        ctx2.moveTo(-62, 14);
        ctx2.lineTo(62, 14);
        ctx2.lineTo(90, 60);
        ctx2.quadraticCurveTo(96, 80, 70, 80);
        ctx2.lineTo(-70, 80);
        ctx2.quadraticCurveTo(-96, 80, -90, 60);
        ctx2.closePath();
        ctx2.fill();
        ctx2.restore();
        glow(ctx2, x, y + 50 * s, 120 * s, c.replace("0.75", "0.35"));
      };
      flask(w * 0.3, h * 0.7, 1.3 * k, "rgba(60,220,170,0.75)");
      flask(w * 0.65, h * 0.72, 1.6 * k, "rgba(80,160,255,0.75)");
      flask(w * 0.85, h * 0.76, 0.9 * k, "rgba(255,90,140,0.75)");
      ctx2.fillStyle = "#0e1a20";
      ctx2.fillRect(0, h * 0.82, w, h);
      ctx2.strokeStyle = "rgba(120,200,255,0.25)";
      ctx2.lineWidth = 2 * k;
      for (let i = 0; i < 6; i++) {
        const cx = r() * w, cy = r() * h * 0.45, R = (20 + r() * 40) * k;
        for (let j = 0; j < 6; j++) {
          const a = j * Math.PI / 3;
          ctx2.beginPath();
          ctx2.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
          ctx2.lineTo(cx + Math.cos(a + Math.PI / 3) * R, cy + Math.sin(a + Math.PI / 3) * R);
          ctx2.stroke();
        }
      }
    }
  },
  // ── الإصدار 3.2: خلفيات رسمية كلاسيكية للكتب والمقالات ──
  {
    id: "clothNavy",
    label: "\u0642\u0645\u0627\u0634 \u062A\u062C\u0644\u064A\u062F \u0643\u062D\u0644\u064A",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      clCloth(ctx2, w, h, r, "#1c2a4a", "5,10,25", "160,180,220");
      clVignette(ctx2, w, h, 0.45);
      clBlind(ctx2, w, h, 60 * k, k, "0,0,0", "150,170,210");
      clBlind(ctx2, w, h, 78 * k, k, "0,0,0", "150,170,210");
    }
  },
  {
    id: "clothBurgundy",
    label: "\u0642\u0645\u0627\u0634 \u062A\u062C\u0644\u064A\u062F \u0639\u0646\u0651\u0627\u0628\u064A",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      clCloth(ctx2, w, h, r, "#5a1620", "30,3,8", "230,160,160");
      clVignette(ctx2, w, h, 0.5);
      clGiltFrame(ctx2, w, h, k, "#cfa65a", 52 * k, 58);
    }
  },
  {
    id: "clothGreen",
    label: "\u0642\u0645\u0627\u0634 \u062A\u062C\u0644\u064A\u062F \u0623\u062E\u0636\u0631",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      clCloth(ctx2, w, h, r, "#1f3d2c", "4,18,10", "170,210,180");
      clVignette(ctx2, w, h, 0.45);
      ctx2.fillStyle = "#c9a45c";
      [100, h / k - 100].forEach((y) => {
        ctx2.fillRect(0, (y - 12) * k, w, 4 * k);
        ctx2.fillRect(0, (y + 8) * k, w, 4 * k);
        ctx2.fillRect(0, (y - 3) * k, w, 1.5 * k);
      });
    }
  },
  {
    id: "leatherGilt",
    label: "\u062C\u0644\u062F \u0645\u0630\u0647\u0651\u0628",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#4a2418"], [1, "#2a120a"]]);
      for (let i = 0; i < 70; i++) glow(ctx2, r() * w, r() * h, (60 + r() * 180) * k, `rgba(${r() < 0.5 ? "20,6,2" : "120,62,36"},0.22)`);
      clSpeck(ctx2, w, h, r, 14e3, "0,0,0", 0.25, 1.6);
      clSpeck(ctx2, w, h, r, 3e3, "200,140,90", 0.08, 1.6);
      clVignette(ctx2, w, h, 0.6, 0.25);
      const gold = "#d2aa5e";
      clGiltFrame(ctx2, w, h, k, gold, 44 * k, 70);
      ctx2.fillStyle = gold;
      const m = 34 * k;
      for (let x = 60 * k; x < w - 50 * k; x += 16 * k) {
        ctx2.beginPath();
        ctx2.arc(x, m, 2.2 * k, 0, S_TAU);
        ctx2.arc(x, h - m, 2.2 * k, 0, S_TAU);
        ctx2.fill();
      }
      for (let y = 60 * k; y < h - 50 * k; y += 16 * k) {
        ctx2.beginPath();
        ctx2.arc(m, y, 2.2 * k, 0, S_TAU);
        ctx2.arc(w - m, y, 2.2 * k, 0, S_TAU);
        ctx2.fill();
      }
      [[w / 2, 82 * k], [w / 2, h - 82 * k]].forEach(([x, y]) => {
        ctx2.beginPath();
        ctx2.moveTo(x, y - 14 * k);
        ctx2.lineTo(x + 26 * k, y);
        ctx2.lineTo(x, y + 14 * k);
        ctx2.lineTo(x - 26 * k, y);
        ctx2.closePath();
        ctx2.fill();
      });
    }
  },
  {
    id: "ebru",
    label: "\u0648\u0631\u0642 \u0645\u062C\u0632\u0651\u0639 (\u0625\u0628\u0631\u0648)",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const img = ctx2.createImageData(w, h), d = img.data;
      const pal = [[44, 58, 92], [232, 222, 198], [142, 74, 58], [66, 112, 116], [188, 156, 98], [222, 210, 184]];
      const N = 30, ph = r() * 6, ph2 = r() * 6;
      for (let y = 0; y < h; y++) {
        const v0 = y / h, s1 = 0.045 * Math.sin(v0 * S_TAU * 5 + ph);
        for (let x = 0; x < w; x++) {
          let u = x / w + s1;
          const v = v0 + 0.035 * Math.sin(u * S_TAU * 9 + ph2);
          u += 0.03 * Math.sin(v * S_TAU * 11) + 0.012 * Math.sin(v * S_TAU * 37);
          const t = u * N + 0.7 * Math.sin(v * S_TAU * 2 + ph);
          const i = Math.floor(t), f = t - i;
          const c = pal[(i % 6 + 6) % 6];
          const e = f < 0.04 || f > 0.98 ? 0.7 : 0.97 - 0.1 * Math.abs(f - 0.5);
          const o = (y * w + x) * 4;
          d[o] = c[0] * e;
          d[o + 1] = c[1] * e;
          d[o + 2] = c[2] * e;
          d[o + 3] = 255;
        }
      }
      ctx2.putImageData(img, 0, 0);
      clSpeck(ctx2, w, h, r, 3e3, "0,0,0", 0.12);
      clVignette(ctx2, w, h, 0.35);
    }
  },
  {
    id: "damask",
    label: "\u062F\u0627\u0645\u0627\u0633\u0643",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#45152a"], [1, "#2a0b18"]]);
      const motif = (cx, cy, s) => {
        ctx2.save();
        ctx2.translate(cx, cy);
        [1, -1].forEach((sx) => {
          ctx2.save();
          ctx2.scale(sx, 1);
          ctx2.beginPath();
          ctx2.moveTo(0, -s);
          ctx2.bezierCurveTo(s * 0.5, -s * 0.7, s * 0.62, -s * 0.2, s * 0.25, 0);
          ctx2.bezierCurveTo(s * 0.62, s * 0.2, s * 0.5, s * 0.7, 0, s);
          ctx2.lineTo(0, s * 0.72);
          ctx2.bezierCurveTo(s * 0.3, s * 0.5, s * 0.36, s * 0.2, s * 0.1, 0);
          ctx2.bezierCurveTo(s * 0.36, -s * 0.2, s * 0.3, -s * 0.5, 0, -s * 0.72);
          ctx2.closePath();
          ctx2.fill();
          ctx2.beginPath();
          ctx2.ellipse(s * 0.5, -s * 0.5, s * 0.18, s * 0.07, -0.8, 0, S_TAU);
          ctx2.fill();
          ctx2.beginPath();
          ctx2.ellipse(s * 0.5, s * 0.5, s * 0.18, s * 0.07, 0.8, 0, S_TAU);
          ctx2.fill();
          ctx2.beginPath();
          ctx2.ellipse(s * 0.42, 0, s * 0.14, s * 0.05, 0, 0, S_TAU);
          ctx2.fill();
          ctx2.restore();
        });
        ctx2.beginPath();
        ctx2.moveTo(0, -s * 0.35);
        ctx2.lineTo(s * 0.12, 0);
        ctx2.lineTo(0, s * 0.35);
        ctx2.lineTo(-s * 0.12, 0);
        ctx2.closePath();
        ctx2.fill();
        ctx2.restore();
      };
      ctx2.fillStyle = "rgba(214,130,150,0.16)";
      const dx = 240 * k, dy = 320 * k;
      for (let row = -1, y = 0; y < h + dy; row++, y += dy / 2) {
        for (let x = row % 2 ? dx / 2 : 0; x < w + dx; x += dx) motif(x, y, (row % 2 ? 70 : 120) * k);
      }
      const g = ctx2.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "rgba(255,220,230,0.08)");
      g.addColorStop(0.5, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.2)");
      ctx2.fillStyle = g;
      ctx2.fillRect(0, 0, w, h);
      clSpeck(ctx2, w, h, r, 4e3, "0,0,0", 0.15);
      clVignette(ctx2, w, h, 0.5);
    }
  },
  {
    id: "guilloche",
    label: "\u0646\u0642\u0634 \u0627\u0644\u0634\u0647\u0627\u062F\u0627\u062A",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#eef2e6"], [1, "#dde6d4"]]);
      clSpeck(ctx2, w, h, r, 1500, "40,70,50", 0.1);
      ctx2.lineWidth = 1 * k;
      ctx2.strokeStyle = "rgba(30,90,70,0.07)";
      const cx = w / 2, cy = h * 0.47, R = 330 * k;
      for (let j = 0; j < 48; j++) {
        ctx2.save();
        ctx2.translate(cx, cy);
        ctx2.rotate(j / 48 * Math.PI);
        ctx2.beginPath();
        ctx2.ellipse(0, 0, R, R * 0.38, 0, 0, S_TAU);
        ctx2.stroke();
        ctx2.restore();
      }
      const band = (y0, y1) => {
        const mid = (y0 + y1) / 2, A = (y1 - y0) / 2;
        for (let i = 0; i < 14; i++) {
          [0, Math.PI].forEach((p) => {
            ctx2.strokeStyle = `rgba(30,90,70,${p ? 0.28 : 0.4})`;
            ctx2.beginPath();
            for (let x = 0; x <= w; x += 4 * k) {
              const y = mid + A * Math.sin(x / w * S_TAU * 7 + p + i * 0.22) * (0.4 + i / 23);
              x ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
            }
            ctx2.stroke();
          });
        }
        ctx2.fillStyle = "rgba(30,90,70,0.55)";
        ctx2.fillRect(0, y0 - 8 * k, w, 2 * k);
        ctx2.fillRect(0, y1 + 6 * k, w, 2 * k);
      };
      band(80 * k, 190 * k);
      band(h - 190 * k, h - 80 * k);
      ctx2.strokeStyle = "rgba(30,90,70,0.5)";
      ctx2.lineWidth = 2 * k;
      ctx2.strokeRect(30 * k, 30 * k, w - 60 * k, h - 60 * k);
    }
  },
  {
    id: "certificate",
    label: "\u0625\u0637\u0627\u0631 \u0634\u0647\u0627\u062F\u0629",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      clPaper(ctx2, w, h, r, "#f6eed9", "#ecdfc2");
      const col = "rgba(122,88,32,0.8)";
      const m = 44 * k, t = 22 * k;
      ctx2.strokeStyle = col;
      ctx2.lineWidth = 1.6 * k;
      const wave = (horiz, fixed, from, to) => {
        [0, Math.PI].forEach((p) => {
          ctx2.beginPath();
          for (let s = from; s <= to; s += 3 * k) {
            const o = fixed + t * 0.5 * Math.sin(s / k * 0.12 + p);
            horiz ? s === from ? ctx2.moveTo(s, o) : ctx2.lineTo(s, o) : s === from ? ctx2.moveTo(o, s) : ctx2.lineTo(o, s);
          }
          ctx2.stroke();
        });
      };
      wave(true, m + t / 2, m, w - m);
      wave(true, h - m - t / 2, m, w - m);
      wave(false, m + t / 2, m, h - m);
      wave(false, w - m - t / 2, m, h - m);
      ctx2.lineWidth = 2.5 * k;
      ctx2.strokeRect(m - 6 * k, m - 6 * k, w - 2 * m + 12 * k, h - 2 * m + 12 * k);
      ctx2.lineWidth = 1.2 * k;
      ctx2.strokeRect(m + t + 10 * k, m + t + 10 * k, w - 2 * (m + t + 10 * k), h - 2 * (m + t + 10 * k));
      ctx2.strokeRect(m + t + 18 * k, m + t + 18 * k, w - 2 * (m + t + 18 * k), h - 2 * (m + t + 18 * k));
      const j = m + t + 30 * k;
      clFleuron(ctx2, j, j, 70 * k, 0, col);
      clFleuron(ctx2, w - j, j, 70 * k, Math.PI / 2, col);
      clFleuron(ctx2, w - j, h - j, 70 * k, Math.PI, col);
      clFleuron(ctx2, j, h - j, 70 * k, -Math.PI / 2, col);
    }
  },
  {
    id: "pinstripe",
    label: "\u0642\u0645\u0627\u0634 \u0645\u0642\u0644\u0651\u0645",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#2c3036"], [1, "#1b1e22"]]);
      clSpeck(ctx2, w, h, r, 22e3, "0,0,0", 0.3, 1.3);
      clSpeck(ctx2, w, h, r, 9e3, "200,205,215", 0.07, 1.3);
      ctx2.lineWidth = 1.6 * k;
      for (let x = 18 * k; x < w; x += 38 * k) {
        for (let y = 0; y < h; y += 6 * k) {
          ctx2.strokeStyle = `rgba(215,218,225,${0.18 + r() * 0.22})`;
          ctx2.beginPath();
          ctx2.moveTo(x + (r() - 0.5) * k, y);
          ctx2.lineTo(x + (r() - 0.5) * k, y + 5 * k);
          ctx2.stroke();
        }
      }
      glow(ctx2, w * 0.3, h * 0.2, w * 0.9, "rgba(255,255,255,0.05)");
      clVignette(ctx2, w, h, 0.5);
    }
  },
  {
    id: "tweed",
    label: "\u062A\u0648\u064A\u062F \u0635\u0648\u0641\u064A",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      ctx2.fillStyle = "#5a4a38";
      ctx2.fillRect(0, 0, w, h);
      const cw = 36 * k, cols = ["rgba(120,100,74,", "rgba(70,56,40,", "rgba(150,128,96,", "rgba(40,32,24,"];
      ctx2.lineWidth = 2.4 * k;
      for (let c = 0, x = 0; x < w; c++, x += cw) {
        const dir = c % 2 ? 1 : -1;
        for (let y = -cw; y < h + cw; y += 5 * k) {
          ctx2.strokeStyle = cols[Math.floor(r() * 4)] + (0.5 + r() * 0.5) + ")";
          ctx2.beginPath();
          ctx2.moveTo(x, y);
          ctx2.lineTo(x + cw, y + dir * cw * 0.55);
          ctx2.stroke();
        }
      }
      clSpeck(ctx2, w, h, r, 1200, "160,60,40", 0.5, 2);
      clSpeck(ctx2, w, h, r, 900, "60,110,110", 0.45, 2);
      clVignette(ctx2, w, h, 0.5);
    }
  },
  {
    id: "mahogany",
    label: "\u062E\u0634\u0628 \u0645\u0627\u0647\u0648\u062C\u0646\u064A \u0645\u0635\u0642\u0648\u0644",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#4e1c10"], [1, "#2e0e07"]]);
      for (let i = 0; i < 140; i++) {
        const x0 = r() * w, f = 0.5 + r() * 2, ph = r() * 6, A = (8 + r() * 30) * k;
        ctx2.strokeStyle = r() < 0.6 ? `rgba(20,4,0,${0.15 + r() * 0.25})` : `rgba(170,80,45,${0.06 + r() * 0.1})`;
        ctx2.lineWidth = (0.8 + r() * 3) * k;
        ctx2.beginPath();
        for (let y = 0; y <= h; y += 20 * k) {
          const x = x0 + A * Math.sin(y / h * S_TAU * f + ph);
          y ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
        }
        ctx2.stroke();
      }
      const m = 90 * k;
      ctx2.fillStyle = "rgba(255,190,140,0.05)";
      ctx2.fillRect(m + 20 * k, m + 20 * k, w - 2 * m - 40 * k, h - 2 * m - 40 * k);
      clBevel(ctx2, m, m, w - 2 * m, h - 2 * m, 20 * k, true, 0.12, 0.45);
      const g = ctx2.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "rgba(255,220,190,0.1)");
      g.addColorStop(0.45, "rgba(255,255,255,0)");
      g.addColorStop(1, "rgba(0,0,0,0.25)");
      ctx2.fillStyle = g;
      ctx2.fillRect(0, 0, w, h);
    }
  },
  {
    id: "moire",
    label: "\u062D\u0631\u064A\u0631 \u0645\u0645\u0648\u0651\u062C",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#33415c"], [1, "#1a2234"]]);
      ctx2.lineWidth = 3 * k;
      [[1.3, 0.05, 7], [1.7, 0.035, 7.4]].forEach(([f, sh, gap]) => {
        ctx2.strokeStyle = "rgba(220,230,250,0.05)";
        for (let i = -20; i < h / (gap * k) + 20; i++) {
          ctx2.beginPath();
          for (let x = 0; x <= w; x += 10 * k) {
            const y = i * gap * k + 40 * k * Math.sin(x / w * S_TAU * f + i * sh);
            x ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
          }
          ctx2.stroke();
        }
      });
      glow(ctx2, w * 0.25, h * 0.2, w * 0.8, "rgba(230,240,255,0.1)");
      clVignette(ctx2, w, h, 0.5);
    }
  },
  {
    id: "laidPaper",
    label: "\u0648\u0631\u0642 \u0645\u0636\u0644\u0651\u0639 \u0641\u0627\u062E\u0631",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      clPaper(ctx2, w, h, r, "#f5eedf", "#ece2cc");
      for (let y = 0; y < h; y += 3.2 * k) {
        ctx2.fillStyle = `rgba(110,90,50,${0.03 + r() * 0.025})`;
        ctx2.fillRect(0, y, w, 1 * k + 0.3);
      }
      for (let x = 30 * k; x < w; x += 72 * k) {
        ctx2.fillStyle = "rgba(110,90,50,0.07)";
        ctx2.fillRect(x, 0, 2 * k + 0.3, h);
      }
      ctx2.lineWidth = 0.8 * k;
      for (let i = 0; i < 160; i++) {
        ctx2.strokeStyle = `rgba(100,80,50,${0.04 + r() * 0.06})`;
        const x = r() * w, y = r() * h, L = (8 + r() * 20) * k;
        ctx2.beginPath();
        ctx2.moveTo(x, y);
        ctx2.quadraticCurveTo(x + L * 0.5, y + (r() - 0.5) * L, x + L, y + (r() - 0.5) * L * 0.5);
        ctx2.stroke();
      }
    }
  },
  {
    id: "waxSeal",
    label: "\u0648\u0631\u0642\u0629 \u0648\u062E\u062A\u0645 \u0634\u0645\u0639\u064A",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      clPaper(ctx2, w, h, r, "#f4ead3", "#e7d7b6");
      ctx2.strokeStyle = "rgba(90,60,30,0.55)";
      ctx2.lineWidth = 2 * k;
      ctx2.strokeRect(56 * k, 56 * k, w - 112 * k, h - 112 * k);
      ctx2.lineWidth = 0.8 * k;
      ctx2.strokeRect(66 * k, 66 * k, w - 132 * k, h - 132 * k);
      const cx = w / 2, cy = h * 0.8, R = 92 * k;
      ctx2.fillStyle = "#7d0f18";
      [[-1, 0.42], [1, -0.42]].forEach(([s, a]) => {
        ctx2.save();
        ctx2.translate(cx + s * 30 * k, cy + 40 * k);
        ctx2.rotate(a);
        ctx2.beginPath();
        ctx2.moveTo(-26 * k, 0);
        ctx2.lineTo(26 * k, 0);
        ctx2.lineTo(26 * k, 210 * k);
        ctx2.lineTo(0, 185 * k);
        ctx2.lineTo(-26 * k, 210 * k);
        ctx2.closePath();
        ctx2.fill();
        ctx2.fillStyle = "rgba(0,0,0,0.25)";
        ctx2.fillRect(-26 * k, 0, 8 * k, 205 * k);
        ctx2.fillStyle = "#7d0f18";
        ctx2.restore();
      });
      ctx2.save();
      ctx2.shadowColor = "rgba(60,20,10,0.45)";
      ctx2.shadowBlur = 18 * k;
      ctx2.shadowOffsetY = 6 * k;
      const g = ctx2.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R * 1.2);
      g.addColorStop(0, "#c02a30");
      g.addColorStop(1, "#5a0810");
      ctx2.fillStyle = g;
      ctx2.beginPath();
      for (let i = 0; i <= 20; i++) {
        const a = i / 20 * S_TAU, rr = R * (1 + (i % 20 ? (r() - 0.3) * 0.16 : 0));
        i ? ctx2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx2.moveTo(cx + rr, cy);
      }
      ctx2.closePath();
      ctx2.fill();
      ctx2.restore();
      ctx2.lineWidth = 4 * k;
      ctx2.strokeStyle = "rgba(40,0,5,0.5)";
      ctx2.beginPath();
      ctx2.arc(cx + 1.5 * k, cy + 1.5 * k, R * 0.68, 0, S_TAU);
      ctx2.stroke();
      ctx2.strokeStyle = "rgba(255,170,170,0.3)";
      ctx2.beginPath();
      ctx2.arc(cx - 1.5 * k, cy - 1.5 * k, R * 0.68, 0, S_TAU);
      ctx2.stroke();
      ctx2.lineWidth = 3 * k;
      ctx2.strokeStyle = "rgba(60,0,8,0.55)";
      ctx2.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * S_TAU - Math.PI / 2, rr = i % 2 ? R * 0.22 : R * 0.48;
        i ? ctx2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx2.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      ctx2.closePath();
      ctx2.stroke();
    }
  },
  {
    id: "acanthus",
    label: "\u0632\u062E\u0631\u0641\u0629 \u0646\u0628\u0627\u062A\u064A\u0629 \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u0629",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#142a1d"], [1, "#0a160f"]]);
      clSpeck(ctx2, w, h, r, 5e3, "0,0,0", 0.2);
      glow(ctx2, w / 2, h / 2, w * 0.7, "rgba(120,160,120,0.08)");
      const gold = "#c9a45c";
      const vine = (y0, flip) => {
        ctx2.strokeStyle = gold;
        ctx2.fillStyle = gold;
        ctx2.lineWidth = 3 * k;
        const A = 46 * k, L = 250 * k;
        ctx2.beginPath();
        for (let x = 0; x <= w; x += 5 * k) {
          const y = y0 + A * Math.sin(x / L * S_TAU);
          x ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y);
        }
        ctx2.stroke();
        ctx2.lineWidth = 2.2 * k;
        for (let x = L / 4, n = 0; x < w + L; x += L / 2, n++) {
          const s = n % 2 ? 1 : -1, cy = y0 + s * A;
          clSpiral(ctx2, x, cy + s * 38 * k, 34 * k, s);
          ctx2.save();
          ctx2.translate(x - 40 * k, cy);
          ctx2.rotate(s * -0.6);
          ctx2.beginPath();
          ctx2.ellipse(0, 0, 30 * k, 9 * k, 0, 0, S_TAU);
          ctx2.fill();
          ctx2.restore();
          ctx2.save();
          ctx2.translate(x + 40 * k, cy);
          ctx2.rotate(s * 0.6);
          ctx2.beginPath();
          ctx2.ellipse(0, 0, 30 * k, 9 * k, 0, 0, S_TAU);
          ctx2.fill();
          ctx2.restore();
        }
        ctx2.fillRect(0, y0 - (flip ? -1 : 1) * 110 * k, w, 3 * k);
        ctx2.fillRect(0, y0 - (flip ? -1 : 1) * 120 * k, w, 1.2 * k);
      };
      vine(200 * k, false);
      vine(h - 200 * k, true);
    }
  },
  {
    id: "classicBands",
    label: "\u0623\u0634\u0631\u0637\u0629 \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u0629",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      clPaper(ctx2, w, h, r, "#f1e7d0", "#e8dbbd");
      const top = h * 0.3, bot = h * 0.78;
      ctx2.fillStyle = "#6e1a1f";
      ctx2.fillRect(0, 0, w, top);
      ctx2.fillRect(0, bot, w, h - bot);
      clSpeck(ctx2, w, top, r, 2500, "0,0,0", 0.2);
      ctx2.save();
      ctx2.translate(0, bot);
      clSpeck(ctx2, w, h - bot, r, 2e3, "0,0,0", 0.2);
      ctx2.restore();
      ctx2.fillStyle = "#e9d9b6";
      ctx2.fillRect(0, top - 22 * k, w, 3 * k);
      ctx2.fillRect(0, bot + 19 * k, w, 3 * k);
      ctx2.fillStyle = "rgba(110,26,31,0.8)";
      ctx2.fillRect(0, top + 14 * k, w, 2 * k);
      ctx2.fillRect(0, bot - 16 * k, w, 2 * k);
    }
  },
  {
    id: "navyGoldRule",
    label: "\u0643\u062D\u0644\u064A \u0628\u062E\u0637\u0648\u0637 \u0630\u0647\u0628\u064A\u0629",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#162545"], [1, "#0b1428"]]);
      clSpeck(ctx2, w, h, r, 6e3, "0,0,0", 0.2);
      glow(ctx2, w * 0.2, h * 0.12, w * 0.9, "rgba(160,190,255,0.08)");
      const gold = "#d4af6a";
      ctx2.fillStyle = gold;
      [0.27, 0.73].forEach((f) => {
        const y = h * f;
        ctx2.fillRect(w * 0.14, y - 5 * k, w * 0.72, 2.5 * k);
        ctx2.fillRect(w * 0.14, y + 3 * k, w * 0.72, 1.2 * k);
        ctx2.beginPath();
        ctx2.moveTo(w / 2, y - 14 * k);
        ctx2.lineTo(w / 2 + 14 * k, y);
        ctx2.lineTo(w / 2, y + 14 * k);
        ctx2.lineTo(w / 2 - 14 * k, y);
        ctx2.closePath();
        ctx2.fill();
      });
      ctx2.strokeStyle = gold;
      ctx2.lineWidth = 3 * k;
      const m = 50 * k, L = 100 * k;
      [[m, m, 1, 1], [w - m, m, -1, 1], [w - m, h - m, -1, -1], [m, h - m, 1, -1]].forEach(([x, y, sx, sy]) => {
        ctx2.beginPath();
        ctx2.moveTo(x + sx * L, y);
        ctx2.lineTo(x, y);
        ctx2.lineTo(x, y + sy * L);
        ctx2.stroke();
      });
    }
  },
  {
    id: "stoneEngraved",
    label: "\u062D\u062C\u0631 \u0645\u0646\u0642\u0648\u0634",
    cat: "classic",
    draw(ctx2, w, h, r) {
      const k = w / 1e3;
      vGrad(ctx2, w, h, [[0, "#ddd6c6"], [1, "#c9c0ad"]]);
      for (let i = 0; i < 80; i++) glow(ctx2, r() * w, r() * h, (40 + r() * 160) * k, `rgba(${r() < 0.5 ? "120,110,90" : "250,246,236"},0.12)`);
      clSpeck(ctx2, w, h, r, 16e3, "80,70,55", 0.3, 1.3);
      clSpeck(ctx2, w, h, r, 4e3, "255,255,250", 0.25, 1.3);
      const x = 110 * k, y = 400 * k, pw = w - 220 * k, ph = 720 * k;
      clBevel(ctx2, x, y, pw, ph, 16 * k, false, 0.45, 0.3);
      ctx2.strokeStyle = "rgba(70,60,45,0.4)";
      ctx2.lineWidth = 2 * k;
      ctx2.strokeRect(x + 34 * k, y + 34 * k, pw - 68 * k, ph - 68 * k);
      ctx2.strokeStyle = "rgba(255,255,250,0.5)";
      ctx2.strokeRect(x + 36 * k, y + 36 * k, pw - 68 * k, ph - 68 * k);
      clVignette(ctx2, w, h, 0.25);
    }
  }
];
const sceneCache = /* @__PURE__ */ new Map();
function getSceneUrl(id, W = 1e3, H = 1500) {
  const key = `${id}@${W}`;
  if (sceneCache.has(key)) return sceneCache.get(key);
  const scene = SCENES.find((s) => s.id === id);
  if (!scene) return null;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  scene.draw(c.getContext("2d"), W, H, sceneRng([...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 11)));
  const url = c.toDataURL("image/jpeg", 0.92);
  sceneCache.set(key, url);
  return url;
}
function drawScenePreview(canvas, id) {
  const scene = SCENES.find((s) => s.id === id);
  if (!scene) return;
  scene.draw(canvas.getContext("2d"), canvas.width, canvas.height, sceneRng([...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 11)));
}
const MOCKUP_KINDS = [
  { id: "book3d", label: "\u0643\u062A\u0627\u0628 \u0642\u0627\u0626\u0645", icon: "\u{1F4D5}" },
  { id: "flat", label: "\u0643\u062A\u0627\u0628 \u0645\u0633\u0637\u0651\u062D", icon: "\u{1F4D8}" },
  { id: "magazine", label: "\u0645\u062C\u0644\u0629 \u0645\u0641\u062A\u0648\u062D\u0629", icon: "\u{1F4D6}" },
  { id: "notebook", label: "\u062F\u0641\u062A\u0631 \u0633\u0644\u0643\u064A", icon: "\u{1F4D3}" }
];
const MOCKUP_BACKDROPS = [
  { id: "studio", label: "\u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u062F\u0627\u0643\u0646", sw: "radial-gradient(circle,#4a4038,#0b0907)" },
  { id: "light", label: "\u0641\u0627\u062A\u062D", sw: "radial-gradient(circle,#ffffff,#cfc9c0)" },
  { id: "wood", label: "\u0637\u0627\u0648\u0644\u0629 \u062E\u0634\u0628", sw: "linear-gradient(135deg,#8a5a34,#4a2c16)" },
  { id: "concrete", label: "\u0625\u0633\u0645\u0646\u062A", sw: "linear-gradient(135deg,#9a9893,#5e5c58)" },
  { id: "navy", label: "\u0643\u062D\u0644\u064A", sw: "radial-gradient(circle,#2a3a5a,#070b16)" },
  { id: "transparent", label: "\u0634\u0641\u0627\u0641", sw: "repeating-conic-gradient(#555 0 25%,#333 0 50%) 0 0/12px 12px" }
];
const MW = 2400;
const MH = 1800;
function mkCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function paintBackdrop(ctx2, W, H, kind) {
  if (kind === "transparent") return;
  if (kind === "light" || kind === "studio" || kind === "navy") {
    const [a, b] = kind === "light" ? ["#fbfaf7", "#c9c3b9"] : kind === "navy" ? ["#2c3c5e", "#05080f"] : ["#4a4038", "#0a0807"];
    const g = ctx2.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.5, W * 0.75);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx2.fillStyle = g;
    ctx2.fillRect(0, 0, W, H);
    return;
  }
  if (kind === "wood") {
    ctx2.fillStyle = "#6e4526";
    ctx2.fillRect(0, 0, W, H);
    const r2 = rand(7);
    const plank = H / 5;
    for (let p = 0; p < 6; p++) {
      const y0 = p * plank;
      ctx2.fillStyle = `rgba(${p % 2 ? "40,20,8" : "150,95,50"},0.12)`;
      ctx2.fillRect(0, y0, W, plank);
      for (let i = 0; i < 70; i++) {
        const y = y0 + r2() * plank;
        ctx2.strokeStyle = `rgba(${r2() < 0.5 ? "45,22,8" : "170,110,60"},${0.08 + r2() * 0.18})`;
        ctx2.lineWidth = 1 + r2() * 3;
        ctx2.beginPath();
        ctx2.moveTo(0, y);
        const ph = r2() * 10, amp = 2 + r2() * 6;
        for (let x = 0; x <= W; x += 40) ctx2.lineTo(x, y + Math.sin(x / (180 + r2() * 40) + ph) * amp);
        ctx2.stroke();
      }
      ctx2.fillStyle = "rgba(20,8,2,0.55)";
      ctx2.fillRect(0, y0, W, 3);
    }
    const v2 = ctx2.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.75);
    v2.addColorStop(0, "rgba(255,220,170,0.12)");
    v2.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx2.fillStyle = v2;
    ctx2.fillRect(0, 0, W, H);
    return;
  }
  ctx2.fillStyle = "#86847f";
  ctx2.fillRect(0, 0, W, H);
  const r = rand(11);
  for (let i = 0; i < 26e3; i++) {
    ctx2.fillStyle = `rgba(${r() < 0.5 ? "40,40,40" : "230,230,225"},${0.04 + r() * 0.1})`;
    ctx2.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 4);
  }
  const v = ctx2.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.75);
  v.addColorStop(0, "rgba(255,255,255,0.1)");
  v.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx2.fillStyle = v;
  ctx2.fillRect(0, 0, W, H);
}
function softShadow(ctx2, tracePath, blur, alpha, dx = 0, dy = 0) {
  const OFF = 2e4;
  ctx2.save();
  ctx2.shadowColor = `rgba(0,0,0,${alpha})`;
  ctx2.shadowBlur = blur;
  ctx2.shadowOffsetX = OFF + dx;
  ctx2.shadowOffsetY = dy;
  const m = ctx2.getTransform();
  ctx2.setTransform(m.a, m.b, m.c, m.d, m.e - OFF, m.f);
  ctx2.beginPath();
  tracePath(ctx2);
  ctx2.fillStyle = "#000";
  ctx2.fill();
  ctx2.restore();
}
function averageColor(img) {
  const c = mkCanvas(16, 24);
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0, 16, 24);
  const d = x.getImageData(0, 0, 16, 24).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}
function roundRectPath(ctx2, x, y, w, h, r) {
  ctx2.moveTo(x + r, y);
  ctx2.arcTo(x + w, y, x + w, y + h, r);
  ctx2.arcTo(x + w, y + h, x, y + h, r);
  ctx2.arcTo(x, y + h, x, y, r);
  ctx2.arcTo(x, y, x + w, y, r);
  ctx2.closePath();
}
function drawBook3D(ctx2, img, { angle = 28 }) {
  const th = angle * Math.PI / 180;
  const bookH = MH * 0.74;
  const bookW = bookH * (img.width / img.height);
  const p = Math.sin(th) * 0.1;
  const nearH = bookH * (1 + p);
  const farH = bookH * (1 - p);
  const frontW = bookW * Math.cos(th);
  const spineW = bookW * 0.075 * (0.6 + Math.sin(th) * 1.6);
  const total = spineW + frontW;
  const x0 = MW / 2 - total / 2;
  const cy = MH * 0.47;
  const xL = x0 + spineW;
  const xR = xL + frontW;
  const spineFarH = nearH * (1 - p * 0.5);
  softShadow(
    ctx2,
    (c) => {
      c.moveTo(x0, cy + spineFarH / 2);
      c.lineTo(xR, cy + farH / 2);
      c.lineTo(xR + frontW * 0.35, cy + farH / 2 + 20);
      c.lineTo(x0 + 40, cy + nearH / 2 + 30);
      c.closePath();
    },
    60,
    0.75,
    0,
    10
  );
  softShadow(ctx2, (c) => {
    c.rect(x0, cy + nearH / 2 - 6, total, 12);
  }, 14, 0.9);
  const spineSrcW = Math.max(2, img.width * 0.04);
  ctx2.save();
  ctx2.beginPath();
  ctx2.moveTo(x0, cy - spineFarH / 2);
  ctx2.lineTo(xL, cy - nearH / 2);
  ctx2.lineTo(xL, cy + nearH / 2);
  ctx2.lineTo(x0, cy + spineFarH / 2);
  ctx2.closePath();
  ctx2.clip();
  const steps = Math.ceil(spineW);
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const h = spineFarH + (nearH - spineFarH) * t;
    ctx2.drawImage(img, t * spineSrcW, 0, Math.max(1, spineSrcW / steps), img.height, x0 + i, cy - h / 2, 1.6, h);
  }
  const sg = ctx2.createLinearGradient(x0, 0, xL, 0);
  sg.addColorStop(0, "rgba(0,0,0,0.65)");
  sg.addColorStop(0.55, "rgba(0,0,0,0.25)");
  sg.addColorStop(0.85, "rgba(255,255,255,0.12)");
  sg.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx2.fillStyle = sg;
  ctx2.fillRect(x0, 0, spineW + 1, MH);
  ctx2.restore();
  ctx2.save();
  ctx2.beginPath();
  ctx2.moveTo(xL, cy - nearH / 2);
  ctx2.lineTo(xR, cy - farH / 2);
  ctx2.lineTo(xR, cy + farH / 2);
  ctx2.lineTo(xL, cy + nearH / 2);
  ctx2.closePath();
  ctx2.clip();
  const zL = 1 / nearH, zR = 1 / farH;
  const cols = Math.ceil(frontW);
  for (let i = 0; i < cols; i++) {
    const t = i / cols;
    const u = t / zR / ((1 - t) / zL + t / zR);
    const h = nearH + (farH - nearH) * t;
    const sx = Math.min(img.width - 1, u * img.width);
    ctx2.drawImage(img, sx, 0, Math.max(1, img.width / cols), img.height, xL + i, cy - h / 2, 1.6, h);
  }
  const lg = ctx2.createLinearGradient(xL, 0, xR, 0);
  lg.addColorStop(0, "rgba(255,255,255,0.18)");
  lg.addColorStop(0.025, "rgba(0,0,0,0.38)");
  lg.addColorStop(0.05, "rgba(255,255,255,0.14)");
  lg.addColorStop(0.09, "rgba(255,255,255,0)");
  lg.addColorStop(0.7, "rgba(0,0,0,0.05)");
  lg.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx2.fillStyle = lg;
  ctx2.fillRect(xL, 0, frontW + 2, MH);
  const sh = ctx2.createLinearGradient(xL, cy - nearH / 2, xR, cy + farH / 2);
  sh.addColorStop(0, "rgba(255,255,255,0)");
  sh.addColorStop(0.42, "rgba(255,255,255,0)");
  sh.addColorStop(0.5, "rgba(255,255,255,0.13)");
  sh.addColorStop(0.58, "rgba(255,255,255,0)");
  ctx2.fillStyle = sh;
  ctx2.fillRect(xL, 0, frontW + 2, MH);
  ctx2.restore();
  ctx2.strokeStyle = "rgba(0,0,0,0.5)";
  ctx2.lineWidth = 2;
  ctx2.beginPath();
  ctx2.moveTo(xL, cy + nearH / 2);
  ctx2.lineTo(xR, cy + farH / 2);
  ctx2.stroke();
}
function drawFlatBook(ctx2, img) {
  const h = MH * 0.78;
  const w = h * (img.width / img.height);
  const x = MW / 2 - w / 2 - 10;
  const y = MH / 2 - h / 2 - 10;
  const depth = 22;
  softShadow(ctx2, (c) => c.rect(x + 10, y + 20, w + depth, h + depth), 70, 0.7, 30, 40);
  for (let i = depth; i > 0; i -= 2) {
    ctx2.fillStyle = i % 4 ? "#ebe5d9" : "#d8d1c3";
    ctx2.fillRect(x + i, y + i, w, h);
  }
  ctx2.fillStyle = "#3a3128";
  ctx2.fillRect(x + depth, y + depth, w, h);
  for (let i = depth - 2; i > 2; i -= 3) {
    ctx2.fillStyle = i % 2 ? "#f4efe4" : "#e2dccf";
    ctx2.fillRect(x + w, y + i, i, h - i + 1);
    ctx2.fillRect(x + i, y + h, w - i + 1, i);
  }
  ctx2.drawImage(img, x, y, w, h);
  const g = ctx2.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "rgba(0,0,0,0.35)");
  g.addColorStop(0.03, "rgba(255,255,255,0.18)");
  g.addColorStop(0.05, "rgba(0,0,0,0.25)");
  g.addColorStop(0.08, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx2.fillStyle = g;
  ctx2.fillRect(x, y, w, h);
  const sh = ctx2.createLinearGradient(x, y, x + w, y + h);
  sh.addColorStop(0, "rgba(255,255,255,0.10)");
  sh.addColorStop(0.5, "rgba(255,255,255,0)");
  sh.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx2.fillStyle = sh;
  ctx2.fillRect(x, y, w, h);
}
function articlePage(img, pw, ph, title) {
  const c = mkCanvas(pw, ph);
  const x = c.getContext("2d");
  x.fillStyle = "#f7f4ee";
  x.fillRect(0, 0, pw, ph);
  const [r, g, b] = averageColor(img);
  const accent = `rgb(${Math.round(r * 0.8)},${Math.round(g * 0.8)},${Math.round(b * 0.8)})`;
  const m = pw * 0.08;
  const ih = ph * 0.38;
  const scale = Math.max((pw - m * 2) / img.width, ih / img.height);
  const sw = (pw - m * 2) / scale, sh = ih / scale;
  x.drawImage(img, (img.width - sw) / 2, (img.height - sh) * 0.35, sw, sh, m, m, pw - m * 2, ih);
  x.fillStyle = accent;
  x.fillRect(pw - m - pw * 0.25, m + ih + ph * 0.03, pw * 0.25, ph * 8e-3);
  x.fillStyle = "#1a1714";
  x.textAlign = "right";
  x.direction = "rtl";
  x.font = `700 ${Math.round(ph * 0.045)}px "Amiri","Cairo",serif`;
  x.fillText(title || "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u0642\u0627\u0644", pw - m, m + ih + ph * 0.1);
  const colW = (pw - m * 2 - m * 0.6) / 2;
  const top = m + ih + ph * 0.14;
  const rr = rand(3);
  for (let col = 0; col < 2; col++) {
    const cx = pw - m - col * (colW + m * 0.6);
    for (let y = top; y < ph - m; y += ph * 0.022) {
      const len = colW * (y > ph - m - ph * 0.03 ? 0.5 : 0.82 + rr() * 0.18);
      x.fillStyle = "rgba(40,36,32,0.45)";
      x.fillRect(cx - len, y, len, ph * 7e-3);
    }
  }
  return c;
}
function drawMagazine(ctx2, img, { spread = false, title }) {
  const ph = MH * 0.8;
  const pw = ph * (img.width / img.height);
  const sw = pw * 2;
  ctx2.save();
  ctx2.translate(MW / 2, MH / 2);
  ctx2.rotate(-3 * Math.PI / 180);
  const x0 = -sw / 2, y0 = -ph / 2;
  softShadow(ctx2, (c) => c.rect(x0 + 10, y0 + 20, sw, ph), 80, 0.7, 20, 40);
  for (let i = 10; i > 0; i -= 2) {
    ctx2.fillStyle = i % 4 ? "#e6e0d4" : "#cfc8ba";
    ctx2.fillRect(x0 - i * 0.6, y0 + i, pw, ph);
    ctx2.fillRect(x0 + pw + i * 0.6, y0 + i, pw, ph);
  }
  let left, right;
  if (spread) {
    const full = mkCanvas(Math.round(sw), Math.round(ph));
    const fx = full.getContext("2d");
    const sc = Math.max(sw / img.width, ph / img.height);
    const dw = img.width * sc, dh = img.height * sc;
    fx.drawImage(img, (sw - dw) / 2, (ph - dh) / 2, dw, dh);
    left = { src: full, sx: 0, sw: Math.round(pw) };
    right = { src: full, sx: Math.round(pw), sw: Math.round(pw) };
  } else {
    left = { src: articlePage(img, Math.round(pw), Math.round(ph), title), sx: 0, sw: Math.round(pw) };
    right = { src: img, sx: 0, sw: img.width };
  }
  const bend = ph * 0.012;
  const pagePath = (side) => {
    const xa = side < 0 ? x0 : x0 + pw, xb = side < 0 ? x0 + pw : x0 + sw;
    const gx = side < 0 ? xb : xa;
    const ox = side < 0 ? xa : xb;
    ctx2.beginPath();
    ctx2.moveTo(ox, y0);
    ctx2.quadraticCurveTo((ox + gx) / 2, y0 - bend, gx, y0 + bend);
    ctx2.lineTo(gx, y0 + ph - bend);
    ctx2.quadraticCurveTo((ox + gx) / 2, y0 + ph + bend, ox, y0 + ph);
    ctx2.closePath();
  };
  [[-1, left], [1, right]].forEach(([side, pg]) => {
    ctx2.save();
    pagePath(side);
    ctx2.clip();
    const dx = side < 0 ? x0 : x0 + pw;
    const srcH = pg.src === img ? img.height : pg.src.height;
    ctx2.drawImage(pg.src, pg.sx, 0, pg.sw, srcH, dx, y0 - bend, pw, ph + bend * 2);
    const gx = x0 + pw;
    const gg = ctx2.createLinearGradient(gx, 0, gx + side * pw * 0.22, 0);
    gg.addColorStop(0, "rgba(0,0,0,0.55)");
    gg.addColorStop(0.08, "rgba(0,0,0,0.25)");
    gg.addColorStop(0.3, "rgba(255,255,255,0.10)");
    gg.addColorStop(0.55, "rgba(255,255,255,0)");
    gg.addColorStop(1, "rgba(0,0,0,0.06)");
    ctx2.fillStyle = gg;
    ctx2.fillRect(x0, y0 - bend * 2, sw, ph + bend * 4);
    ctx2.restore();
  });
  ctx2.strokeStyle = "rgba(0,0,0,0.35)";
  ctx2.lineWidth = 2;
  ctx2.beginPath();
  ctx2.moveTo(x0 + pw, y0 + bend);
  ctx2.lineTo(x0 + pw, y0 + ph - bend);
  ctx2.stroke();
  ctx2.restore();
}
function drawNotebook(ctx2, img, { band = true }) {
  const h = MH * 0.78;
  const w = h * (img.width / img.height);
  ctx2.save();
  ctx2.translate(MW / 2, MH / 2 + 30);
  ctx2.rotate(2.5 * Math.PI / 180);
  const x = -w / 2, y = -h / 2;
  const R = w * 0.035;
  softShadow(ctx2, (c) => roundRectPath(c, x + 6, y + 14, w + 10, h + 10, R), 70, 0.7, 25, 40);
  for (let i = 12; i > 0; i -= 3) {
    ctx2.beginPath();
    roundRectPath(ctx2, x + i * 0.5, y + i, w, h, R);
    ctx2.fillStyle = i % 2 ? "#f2eee6" : "#ddd7cb";
    ctx2.fill();
  }
  ctx2.save();
  ctx2.beginPath();
  roundRectPath(ctx2, x, y, w, h, R);
  ctx2.clip();
  ctx2.drawImage(img, x, y, w, h);
  const sh = ctx2.createLinearGradient(x, y, x + w, y + h);
  sh.addColorStop(0, "rgba(255,255,255,0.12)");
  sh.addColorStop(0.5, "rgba(255,255,255,0)");
  sh.addColorStop(1, "rgba(0,0,0,0.15)");
  ctx2.fillStyle = sh;
  ctx2.fillRect(x, y, w, h);
  ctx2.restore();
  if (band) {
    const bx = x + w * 0.86, bw = w * 0.035;
    softShadow(ctx2, (c) => c.rect(bx, y - 6, bw, h + 12), 10, 0.6, 4, 0);
    const bg = ctx2.createLinearGradient(bx, 0, bx + bw, 0);
    bg.addColorStop(0, "#0e0d0c");
    bg.addColorStop(0.5, "#3a3734");
    bg.addColorStop(1, "#0e0d0c");
    ctx2.fillStyle = bg;
    ctx2.fillRect(bx, y - 6, bw, h + 12);
  }
  const n = Math.round(w / 52);
  const step = w / (n + 1);
  for (let i = 1; i <= n; i++) {
    const hx = x + step * i, hy = y + h * 0.028;
    ctx2.fillStyle = "#141210";
    ctx2.beginPath();
    ctx2.ellipse(hx, hy, step * 0.13, step * 0.11, 0, 0, Math.PI * 2);
    ctx2.fill();
  }
  for (let i = 1; i <= n; i++) {
    const hx = x + step * i, hy = y + h * 0.028;
    const g = ctx2.createLinearGradient(hx - step * 0.3, 0, hx + step * 0.3, 0);
    g.addColorStop(0, "#5d5e60");
    g.addColorStop(0.45, "#f0f1f3");
    g.addColorStop(1, "#4a4b4d");
    ctx2.strokeStyle = g;
    ctx2.lineWidth = step * 0.09;
    ctx2.lineCap = "round";
    ctx2.beginPath();
    ctx2.moveTo(hx - step * 0.12, hy);
    ctx2.bezierCurveTo(hx - step * 0.22, hy - h * 0.06, hx + step * 0.28, hy - h * 0.065, hx + step * 0.12, hy + step * 0.02);
    ctx2.stroke();
  }
  ctx2.restore();
}
function renderMockup(cover, { kind = "book3d", backdrop = "studio", angle = 28, spread = false, band = true, title = "" } = {}) {
  const c = mkCanvas(MW, MH);
  const ctx2 = c.getContext("2d");
  ctx2.imageSmoothingQuality = "high";
  paintBackdrop(ctx2, MW, MH, backdrop);
  if (kind === "flat") drawFlatBook(ctx2, cover);
  else if (kind === "magazine") drawMagazine(ctx2, cover, { spread, title });
  else if (kind === "notebook") drawNotebook(ctx2, cover, { band });
  else drawBook3D(ctx2, cover, { angle });
  return c;
}
function useArabicFonts() {
  const [version, setVersion] = useState(0);
  const [loadedCount, setLoadedCount] = useState(0);
  useEffect(() => {
    let alive = true;
    CORE_FONTS.forEach((f) => {
      loadGoogleFont(f.family).then(() => {
        if (!alive) return;
        setVersion((v) => v + 1);
        setLoadedCount((c) => c + 1);
      });
    });
    return () => {
      alive = false;
    };
  }, []);
  const ensureFont = useCallback((family) => {
    if (!family || isFontLoaded(family)) return;
    loadGoogleFont(family).then(() => setVersion((v) => v + 1));
  }, []);
  return { fontsVersion: version, allLoaded: loadedCount >= CORE_FONTS.length, ensureFont };
}
function useHTMLImage(src) {
  const [image, setImage] = useState(null);
  useEffect(() => {
    if (!src) {
      setImage(null);
      return;
    }
    let alive = true;
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => alive && setImage(img);
    img.onerror = () => alive && setImage(null);
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);
  return image;
}
const LIMIT = 80;
const MERGE_WINDOW = 800;
function useHistory(initial) {
  const [state, setState] = useState(() => ({
    past: [],
    present: typeof initial === "function" ? initial() : initial,
    future: []
  }));
  const last = useRef({ key: null, t: 0 });
  const set = useCallback((updater, { key = null } = {}) => {
    const now = Date.now();
    const merge = key !== null && last.current.key === key && now - last.current.t < MERGE_WINDOW;
    last.current = { key, t: now };
    setState((s) => {
      const next = typeof updater === "function" ? updater(s.present) : updater;
      if (next === s.present) return s;
      if (merge) return { ...s, present: next, future: [] };
      return { past: [...s.past, s.present].slice(-LIMIT), present: next, future: [] };
    });
  }, []);
  const undo = useCallback(() => {
    last.current = { key: null, t: 0 };
    setState(
      (s) => s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s
    );
  }, []);
  const redo = useCallback(() => {
    last.current = { key: null, t: 0 };
    setState((s) => s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s);
  }, []);
  return {
    present: state.present,
    set,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0
  };
}
function Section({ title, hint, children, action }) {
  return /* @__PURE__ */ React.createElement("section", { className: "rounded-2xl border border-white/5 bg-ink-800/70 p-4 space-y-4" }, (title || action) && /* @__PURE__ */ React.createElement("header", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "text-[13px] font-bold tracking-wide text-gold-300" }, title), hint && /* @__PURE__ */ React.createElement("p", { className: "mt-0.5 text-[11px] text-stone-500" }, hint)), action), children);
}
const GROUP_STATE = {};
function PropGroup({ id, title, icon, summary, defaultOpen = false, children }) {
  const [open, setOpen] = useState(() => id && id in GROUP_STATE ? GROUP_STATE[id] : defaultOpen);
  const toggle = () => {
    const next = !open;
    if (id) GROUP_STATE[id] = next;
    setOpen(next);
  };
  return /* @__PURE__ */ React.createElement("div", { className: `overflow-hidden rounded-xl border transition-colors ${open ? "border-gold-500/20 bg-ink-900/70" : "border-white/5 bg-ink-900/40"}` }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: toggle, className: "flex w-full items-center gap-2.5 px-3 py-2.5 text-start" }, icon && /* @__PURE__ */ React.createElement("span", { className: `grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[14px] ${open ? "bg-gold-400/15 text-gold-300" : "bg-ink-800 text-stone-400"}` }, icon), /* @__PURE__ */ React.createElement("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ React.createElement("span", { className: `block text-[12.5px] font-bold ${open ? "text-gold-200" : "text-stone-300"}` }, title), !open && summary && /* @__PURE__ */ React.createElement("span", { className: "block truncate text-[10.5px] text-stone-500" }, summary)), /* @__PURE__ */ React.createElement("span", { className: `text-[10px] text-stone-500 transition-transform ${open ? "-rotate-90" : ""}` }, "\u25C0")), open && /* @__PURE__ */ React.createElement("div", { className: "space-y-3.5 border-t border-white/5 px-3 pb-3.5 pt-3" }, children));
}
function FieldLabel({ children, value }) {
  return /* @__PURE__ */ React.createElement("div", { className: "mb-1.5 flex items-center justify-between text-[12px] text-stone-400" }, /* @__PURE__ */ React.createElement("span", null, children), value !== void 0 && /* @__PURE__ */ React.createElement("span", { className: "tabular-nums text-stone-500", dir: "ltr" }, value));
}
const SLIDER_SENSITIVITY = 0.35;
const DRAG_START_PX = 9;
function sliderHaptic(strong) {
  try {
    if (window.AndroidBridge?.haptic) window.AndroidBridge.haptic(strong ? 1 : 0);
    else if (navigator.vibrate) navigator.vibrate(strong ? 12 : 6);
  } catch (e) {
  }
}
function snapToStep(v, min, max, step) {
  const n = Math.round((v - min) / step) * step + min;
  const decimals = (String(step).split(".")[1] || "").length;
  return Math.min(max, Math.max(min, parseFloat(n.toFixed(Math.min(decimals + 1, 6)))));
}
function TouchSlider({ value, min, max, step = 1, onChange, disabled, className = "" }) {
  const trackRef = useRef(null);
  const drag = useRef(null);
  const raf = useRef(0);
  const pending = useRef(null);
  const [active, setActive] = useState(false);
  const range = max - min || 1;
  const pct = Math.min(1, Math.max(0, (value - min) / range));
  const emit = (v) => {
    pending.current = v;
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      if (pending.current !== null) onChange(pending.current);
    });
  };
  const onPointerDown = (e) => {
    if (disabled) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: value, engaged: false, last: value, type: e.pointerType };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.engaged) {
      if (Math.abs(dy) > DRAG_START_PX && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      if (Math.abs(dx) < DRAG_START_PX || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      d.engaged = true;
      d.x = e.clientX;
      try {
        trackRef.current?.setPointerCapture(e.pointerId);
      } catch (err) {
      }
      setActive(true);
      return;
    }
    e.preventDefault();
    const width = trackRef.current?.clientWidth || 200;
    const rtl = getComputedStyle(trackRef.current).direction === "rtl";
    const move = (rtl ? -(e.clientX - d.x) : e.clientX - d.x) / width;
    const fine = e.shiftKey ? 0.25 : 1;
    const next = snapToStep(d.start + move * range * SLIDER_SENSITIVITY * fine, min, max, step);
    if (next !== d.last) {
      if (next === min || next === max) sliderHaptic(false);
      d.last = next;
      emit(next);
    }
  };
  const end = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setActive(false);
  };
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      ref: trackRef,
      onPointerDown,
      onPointerMove,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      style: { touchAction: "pan-y" },
      className: `relative h-8 select-none ${disabled ? "opacity-35" : "cursor-ew-resize"} ${className}`
    },
    /* @__PURE__ */ React.createElement("div", { className: "absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-ink-600" }, /* @__PURE__ */ React.createElement("div", { className: "absolute inset-y-0 start-0 rounded-full bg-gradient-to-l from-gold-300 to-gold-600", style: { width: `${pct * 100}%` } })),
    /* @__PURE__ */ React.createElement(
      "div",
      {
        className: `absolute top-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink-800 bg-gold-400 shadow transition-[width,height] ${active ? "h-6 w-6 ring-4 ring-gold-400/25" : "h-[18px] w-[18px]"}`,
        style: { insetInlineStart: `calc(${pct * 100}% - ${active ? 12 : 9}px)` }
      }
    )
  );
}
function StepButton({ dir, onStep, disabled }) {
  const st = useRef({ timer: null, repeating: false, down: false, x: 0, y: 0 });
  const clear = () => {
    clearTimeout(st.current.timer);
    clearInterval(st.current.timer);
    st.current.timer = null;
  };
  const onDown = (e) => {
    if (disabled) return;
    const s = st.current;
    s.down = true;
    s.repeating = false;
    s.x = e.clientX;
    s.y = e.clientY;
    clear();
    s.timer = setTimeout(() => {
      s.repeating = true;
      onStep(dir);
      s.timer = setInterval(() => onStep(dir), 80);
    }, 450);
  };
  const onUp = () => {
    const s = st.current;
    if (s.down && !s.repeating && !disabled) onStep(dir);
    s.down = false;
    clear();
  };
  const onCancel = () => {
    st.current.down = false;
    clear();
  };
  const onMove = (e) => {
    const s = st.current;
    if (s.down && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) onCancel();
  };
  useEffect(() => clear, []);
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      disabled,
      onPointerDown: onDown,
      onPointerUp: onUp,
      onPointerMove: onMove,
      onPointerLeave: onCancel,
      onPointerCancel: onCancel,
      onContextMenu: (e) => e.preventDefault(),
      className: "grid h-8 w-8 shrink-0 select-none place-items-center rounded-lg border border-white/10 bg-ink-900 text-[16px] leading-none text-stone-300 active:bg-gold-400/20 active:text-gold-200 disabled:opacity-30",
      style: { touchAction: "pan-y" },
      "aria-label": dir > 0 ? "\u0632\u064A\u0627\u062F\u0629" : "\u0625\u0646\u0642\u0627\u0635"
    },
    dir > 0 ? "+" : "\u2212"
  );
}
function RangeField({ label, value, min, max, step = 1, onChange, format, disabled, defaultValue, compact }) {
  const initial = useRef(defaultValue ?? value);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const lastTap = useRef(0);
  const stepBy = (dir) => {
    const next = snapToStep((valueRef.current ?? min) + dir * step, min, max, step);
    if (next !== valueRef.current) {
      valueRef.current = next;
      onChange(next);
      if (next === min || next === max) sliderHaptic(false);
    }
  };
  const reset = () => {
    if (disabled) return;
    onChange(initial.current);
    sliderHaptic(true);
  };
  const onLabelTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 350) reset();
    lastTap.current = now;
  };
  const commit = () => {
    setEditing(false);
    const n = parseFloat(String(draft).replace(/[^\d.\-]/g, ""));
    if (!Number.isFinite(n)) return;
    const shown = format ? format(value) : String(value);
    const isPercentOfUnit = max <= 1 && /%/.test(String(shown));
    onChange(snapToStep(isPercentOfUnit ? n / 100 : n, min, max, step));
  };
  const changed = Math.abs((value ?? 0) - initial.current) > step / 2;
  return /* @__PURE__ */ React.createElement("div", { className: `block ${disabled ? "pointer-events-none" : ""}` }, /* @__PURE__ */ React.createElement("div", { className: "mb-0.5 flex items-center justify-between text-[12px] text-stone-400" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onLabelTap, className: "flex items-center gap-1.5 text-start", title: "\u0646\u0642\u0631\u062A\u0627\u0646 \u0644\u0625\u0631\u062C\u0627\u0639 \u0627\u0644\u0642\u064A\u0645\u0629 \u0627\u0644\u0623\u0635\u0644\u064A\u0629" }, /* @__PURE__ */ React.createElement("span", null, label), changed && !disabled && /* @__PURE__ */ React.createElement("span", { className: "h-1.5 w-1.5 rounded-full bg-gold-400/70" })), editing ? /* @__PURE__ */ React.createElement(
    "input",
    {
      autoFocus: true,
      dir: "ltr",
      inputMode: "decimal",
      value: draft,
      onChange: (e) => setDraft(e.target.value),
      onBlur: commit,
      onKeyDown: (e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") setEditing(false);
      },
      className: "w-20 rounded-md border border-gold-500/50 bg-ink-950 px-2 py-0.5 text-center text-[12px] text-gold-200 outline-none"
    }
  ) : /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      dir: "ltr",
      onClick: () => {
        if (disabled) return;
        setDraft(String(format ? format(value) : value).replace(/[^\d.\-]/g, ""));
        setEditing(true);
      },
      className: "rounded-md px-1.5 py-0.5 tabular-nums text-stone-400 hover:bg-white/5 hover:text-gold-200",
      title: "\u0627\u0636\u063A\u0637 \u0644\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0631\u0642\u0645"
    },
    format ? format(value) : value
  )), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, !compact && /* @__PURE__ */ React.createElement(StepButton, { dir: -1, onStep: stepBy, disabled: disabled || value <= min }), /* @__PURE__ */ React.createElement(TouchSlider, { value, min, max, step, onChange, disabled, className: "flex-1" }), !compact && /* @__PURE__ */ React.createElement(StepButton, { dir: 1, onStep: stepBy, disabled: disabled || value >= max })));
}
function SelectField({ label, value, onChange, options, styleFor }) {
  return /* @__PURE__ */ React.createElement("label", { className: "block" }, label && /* @__PURE__ */ React.createElement(FieldLabel, null, label), /* @__PURE__ */ React.createElement(
    "select",
    {
      value,
      onChange: (e) => onChange(e.target.value),
      className: "w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-stone-200 outline-none transition focus:border-gold-500/60"
    },
    options.map((o) => /* @__PURE__ */ React.createElement("option", { key: o.value, value: o.value, style: styleFor?.(o) }, o.label))
  ));
}
function TextAreaField({ label, value, onChange, rows = 2, style, inputRef }) {
  return /* @__PURE__ */ React.createElement("label", { className: "block" }, label && /* @__PURE__ */ React.createElement(FieldLabel, null, label), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      ref: inputRef,
      rows,
      value,
      onChange: (e) => onChange(e.target.value),
      style,
      className: "w-full resize-none rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-base leading-relaxed text-stone-100 outline-none transition focus:border-gold-500/60"
    }
  ));
}
function ColorField({ label, value, onChange }) {
  return /* @__PURE__ */ React.createElement("label", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement("span", { className: "text-[12px] text-stone-400" }, label), /* @__PURE__ */ React.createElement("span", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "text-[11px] uppercase text-stone-500", dir: "ltr" }, value), /* @__PURE__ */ React.createElement("input", { type: "color", className: "swatch", value, onChange: (e) => onChange(e.target.value) })));
}
function Toggle({ checked, onChange, label, small }) {
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      role: "switch",
      "aria-checked": checked,
      onClick: () => onChange(!checked),
      className: "flex items-center gap-3 text-right"
    },
    /* @__PURE__ */ React.createElement(
      "span",
      {
        className: `relative inline-flex shrink-0 rounded-full transition ${small ? "h-5 w-9" : "h-6 w-11"} ${checked ? "bg-gold-500" : "bg-ink-600"}`
      },
      /* @__PURE__ */ React.createElement(
        "span",
        {
          className: `absolute top-0.5 rounded-full bg-ink-950 shadow transition-all ${small ? "h-4 w-4" : "h-5 w-5"} ${checked ? small ? "right-[18px]" : "right-[22px]" : "right-0.5"}`
        }
      )
    ),
    label && /* @__PURE__ */ React.createElement("span", { className: "text-[13px] text-stone-300" }, label)
  );
}
function Button({ children, onClick, variant = "ghost", disabled, className = "", title }) {
  const styles = {
    primary: "bg-gold-400 text-ink-950 hover:bg-gold-300 font-bold",
    ghost: "border border-white/10 bg-ink-900 text-stone-300 hover:border-gold-500/50 hover:text-gold-200",
    danger: "border border-red-900/50 bg-red-950/30 text-red-300 hover:bg-red-950/60"
  };
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      title,
      onClick,
      disabled,
      className: `rounded-xl px-3 py-2 text-[13px] transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`
    },
    children
  );
}
function UploadDrop({ accept = "image/*", onFile, disabled, title, subtitle }) {
  const inputRef = useRef(null);
  const handle = (files) => {
    const file = files?.[0];
    if (file && file.type.startsWith("image/")) onFile(file);
  };
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      role: "button",
      tabIndex: 0,
      onClick: () => !disabled && inputRef.current?.click(),
      onKeyDown: (e) => e.key === "Enter" && !disabled && inputRef.current?.click(),
      onDragOver: (e) => e.preventDefault(),
      onDrop: (e) => {
        e.preventDefault();
        if (!disabled) handle(e.dataTransfer.files);
      },
      className: `group grid place-items-center rounded-2xl border border-dashed px-4 py-6 text-center transition ${disabled ? "cursor-wait border-white/10 opacity-50" : "cursor-pointer border-gold-600/40 hover:border-gold-400 hover:bg-gold-400/5"}`
    },
    /* @__PURE__ */ React.createElement("div", { className: "mb-2 grid h-10 w-10 place-items-center rounded-full bg-gold-400/10 text-xl text-gold-300" }, "\uFF0B"),
    /* @__PURE__ */ React.createElement("div", { className: "text-sm font-bold text-stone-200" }, title),
    subtitle && /* @__PURE__ */ React.createElement("div", { className: "mt-1 text-[11px] text-stone-500" }, subtitle),
    /* @__PURE__ */ React.createElement(
      "input",
      {
        ref: inputRef,
        type: "file",
        accept,
        hidden: true,
        onChange: (e) => {
          handle(e.target.files);
          e.target.value = "";
        }
      }
    )
  );
}
function ProgressBar({ percent, label }) {
  return /* @__PURE__ */ React.createElement("div", { className: "space-y-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between text-[12px] text-stone-400" }, /* @__PURE__ */ React.createElement("span", null, label), /* @__PURE__ */ React.createElement("span", { dir: "ltr" }, percent, "%")), /* @__PURE__ */ React.createElement("div", { className: "h-1.5 overflow-hidden rounded-full bg-ink-600" }, /* @__PURE__ */ React.createElement("div", { className: "h-full rounded-full bg-gradient-to-l from-gold-300 to-gold-600 transition-all", style: { width: `${percent}%` } })));
}
function Backdrop({ item }) {
  const bd = item.backdrop;
  if (!bd || bd.shape === "none") return null;
  const w = item.width * bd.width;
  const h = item.height * bd.height;
  const y = bd.offsetY * item.height;
  const scene = (ctx2, shape) => {
    traceBackdrop(ctx2, bd.shape, w, h);
    ctx2.fillStrokeShape(shape);
  };
  let fill;
  if (bd.shape === "glow") {
    fill = {
      fillRadialGradientStartPoint: { x: 0, y: 0 },
      fillRadialGradientEndPoint: { x: 0, y: 0 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: Math.max(w, h) / 2,
      fillRadialGradientColorStops: [0, rgba(bd.color, 1), 0.45, rgba(bd.color, 0.55), 1, rgba(bd.color, 0)]
    };
  } else if (bd.fade > 0) {
    fill = {
      fillLinearGradientStartPoint: { x: 0, y: -h / 2 },
      fillLinearGradientEndPoint: { x: 0, y: h / 2 },
      fillLinearGradientColorStops: [0, rgba(bd.color, 1), Math.max(0, 1 - bd.fade), rgba(bd.color, 1), 1, rgba(bd.color, 0)]
    };
  } else {
    fill = { fill: bd.color };
  }
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    Shape,
    {
      y,
      sceneFunc: scene,
      ...fill,
      opacity: bd.opacity,
      stroke: bd.stroke ? bd.strokeColor : void 0,
      strokeWidth: bd.stroke ? 4 : 0,
      strokeEnabled: !!bd.stroke
    }
  ), bd.pattern > 0 && bd.shape !== "glow" && /* @__PURE__ */ React.createElement(
    Shape,
    {
      y,
      sceneFunc: scene,
      fillPatternImage: getOverlayCanvas("islamic"),
      fillPatternRepeat: "repeat",
      fillPatternScale: { x: 0.55 / OVERLAY_SCALE, y: 0.55 / OVERLAY_SCALE },
      opacity: bd.pattern,
      listening: false
    }
  ));
}
function TransformableImage({ item, onSelect, onDragEnd, onOpenProps }) {
  const image = useHTMLImage(item.src);
  const imgRef = useRef(null);
  const fadeBottom = item.fadeBottom || 0;
  const fadeEdges = item.fadeEdges || 0;
  const source = useMemo(
    () => image && (fadeBottom > 0 || fadeEdges > 0) ? makeFadedImage(image, fadeBottom, fadeEdges) : image,
    [image, fadeBottom, fadeEdges]
  );
  const { filters, attrs } = useMemo(() => buildImageFilters(item.fx), [item.fx]);
  const mode = item.shadowMode || (item.shadow ? "ground" : "none");
  const shadow = mode === "ground" ? { shadowEnabled: true, shadowColor: "#000", shadowBlur: 45, shadowOpacity: 0.75, shadowOffsetX: 0, shadowOffsetY: 18 } : mode === "glow" ? { shadowEnabled: true, shadowColor: item.glowColor || "#ffffff", shadowBlur: item.glowSize ?? 60, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 } : { shadowEnabled: false };
  useEffect(() => {
    const node = imgRef.current;
    if (!node) return;
    if (filters.length) node.cache({ pixelRatio: 2 });
    else node.clearCache();
    node.getLayer()?.batchDraw();
  }, [source, filters, attrs, item.width, item.height, mode, item.glowColor, item.glowSize]);
  if (!source) return null;
  return /* @__PURE__ */ React.createElement(
    Group,
    {
      id: item.id,
      name: "element",
      x: item.x,
      y: item.y,
      rotation: item.rotation,
      scaleX: item.scale,
      scaleY: item.scale,
      opacity: item.opacity,
      visible: item.visible !== false,
      listening: !item.locked,
      draggable: !item.locked,
      onMouseDown: (e) => onSelect(item.id, e.evt?.shiftKey),
      onTap: () => onSelect(item.id),
      onDblClick: () => onOpenProps?.(item.id),
      onDblTap: () => onOpenProps?.(item.id),
      onDragEnd
    },
    /* @__PURE__ */ React.createElement(Backdrop, { item }),
    /* @__PURE__ */ React.createElement(
      KonvaImage,
      {
        ref: imgRef,
        image: source,
        width: item.width,
        height: item.height,
        offsetX: item.width / 2,
        offsetY: item.height / 2,
        filters,
        ...attrs,
        ...shadow
      }
    )
  );
}
function TransformableShape({ item, onSelect, onDragEnd, onOpenProps }) {
  const def = getShapeDef(item.kind);
  const w = item.width, h = item.height;
  const hasStroke = item.strokeWidth > 0 && item.stroke && item.stroke !== "rgba(0,0,0,0)";
  return /* @__PURE__ */ React.createElement(
    Group,
    {
      id: item.id,
      name: "element",
      shapeW: w,
      shapeH: h,
      x: item.x,
      y: item.y,
      rotation: item.rotation,
      opacity: item.opacity,
      visible: item.visible !== false,
      listening: !item.locked,
      draggable: !item.locked,
      onMouseDown: (e) => onSelect(item.id, e.evt?.shiftKey),
      onTap: () => onSelect(item.id),
      onDblClick: () => onOpenProps?.(item.id),
      onDblTap: () => onOpenProps?.(item.id),
      onDragEnd
    },
    /* @__PURE__ */ React.createElement(Rect, { x: -w / 2, y: -h / 2, width: w, height: h, fill: "rgba(0,0,0,0.01)" }),
    /* @__PURE__ */ React.createElement(
      Shape,
      {
        sceneFunc: (ctx2, shape) => def.draw(ctx2, w, h, shape),
        fill: item.fill,
        stroke: hasStroke ? item.stroke : void 0,
        strokeWidth: hasStroke ? item.strokeWidth : 0,
        strokeEnabled: hasStroke,
        lineJoin: "round",
        lineCap: "round",
        shadowEnabled: !!item.shadow,
        shadowColor: "#000",
        shadowBlur: item.shadow ? 20 : 0,
        shadowOpacity: item.shadow ? 0.7 : 0,
        shadowOffsetY: item.shadow ? 6 : 0,
        listening: false
      }
    )
  );
}
function FontPicker({ value, onChange, sample = "\u0623\u0628\u062C\u062F \u0647\u0648\u0632" }) {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState(() => getFontMeta(value)?.category || "calligraphy");
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    ARABIC_FONTS.filter((f) => f.category === cat).forEach(
      (f) => loadGoogleFont(f.family).then(() => alive && setTick((t) => t + 1))
    );
    return () => {
      alive = false;
    };
  }, [open, cat]);
  const current = getFontMeta(value);
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => setOpen((o) => !o),
      className: `flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-right transition ${open ? "border-gold-500/60 bg-ink-900" : "border-white/10 bg-ink-900 hover:border-gold-500/40"}`
    },
    /* @__PURE__ */ React.createElement("span", { className: "min-w-0" }, /* @__PURE__ */ React.createElement("span", { className: "block text-[11px] text-stone-500" }, "\u0627\u0644\u062E\u0637"), /* @__PURE__ */ React.createElement("span", { className: "block truncate text-[19px] leading-tight text-stone-100", style: { fontFamily: `"${value}"` } }, current?.label || value)),
    /* @__PURE__ */ React.createElement("span", { className: `text-[10px] text-stone-500 transition ${open ? "rotate-90" : ""}` }, "\u25C0")
  ), open && /* @__PURE__ */ React.createElement("div", { className: "mt-2 space-y-2 rounded-xl border border-white/10 bg-ink-900 p-2" }, /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex gap-1 overflow-x-auto pb-1" }, FONT_CATEGORIES.map((c) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: c.id,
      type: "button",
      onClick: () => setCat(c.id),
      className: `shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] transition ${cat === c.id ? "bg-gold-400 font-bold text-ink-950" : "bg-ink-800 text-stone-400"}`
    },
    c.label
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-1.5" }, ARABIC_FONTS.filter((f) => f.category === cat).map((f) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: f.family,
      type: "button",
      onClick: () => {
        onChange(f.family);
        setOpen(false);
      },
      className: `rounded-lg border px-2 py-2 text-center transition ${value === f.family ? "border-gold-400 bg-gold-400/10" : "border-white/5 bg-ink-800 hover:border-white/20"}`
    },
    /* @__PURE__ */ React.createElement("span", { className: "block truncate text-[20px] leading-snug text-stone-100", style: { fontFamily: `"${f.family}"` } }, sample),
    /* @__PURE__ */ React.createElement("span", { className: "block truncate text-[10.5px] text-stone-500" }, f.label)
  )))));
}
function paletteFill(palette) {
  const [base, light, edge] = palette.colors;
  if (palette.type === "spot" || palette.type === "corner") {
    const cx = palette.type === "spot" ? COVER_W / 2 : COVER_W * 0.95;
    const cy = palette.type === "spot" ? COVER_H * 0.08 : COVER_H * 0.05;
    return {
      fillRadialGradientStartPoint: { x: cx, y: cy },
      fillRadialGradientEndPoint: { x: cx, y: cy },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: COVER_H * (palette.type === "spot" ? 1 : 1.15),
      fillRadialGradientColorStops: [0, light, 0.45, base, 1, edge]
    };
  }
  if (palette.type === "horizon") {
    return {
      fillLinearGradientStartPoint: { x: 0, y: 0 },
      fillLinearGradientEndPoint: { x: 0, y: COVER_H },
      fillLinearGradientColorStops: [0, base, 0.62, light, 1, edge]
    };
  }
  if (palette.type === "radial") {
    return {
      fillRadialGradientStartPoint: { x: COVER_W / 2, y: COVER_H * 0.4 },
      fillRadialGradientEndPoint: { x: COVER_W / 2, y: COVER_H * 0.4 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: COVER_H * 0.78,
      fillRadialGradientColorStops: [0, light, 0.55, base, 1, edge]
    };
  }
  return {
    fillLinearGradientStartPoint: { x: COVER_W * 0.1, y: 0 },
    fillLinearGradientEndPoint: { x: COVER_W * 0.45, y: COVER_H },
    fillLinearGradientColorStops: [0, light, 0.5, base, 1, edge]
  };
}
function useRecolored(img, hue = 0, sat = 1, bright = 1) {
  return useMemo(() => {
    if (!img || !hue && sat === 1 && bright === 1) return img;
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx2 = c.getContext("2d");
    if ("filter" in ctx2) {
      ctx2.filter = `hue-rotate(${hue}deg) saturate(${sat}) brightness(${bright})`;
      ctx2.drawImage(img, 0, 0);
      return c;
    }
    ctx2.drawImage(img, 0, 0);
    const data = ctx2.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    const a = hue * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
    const m = [
      0.213 + cos * 0.787 - sin * 0.213,
      0.715 - cos * 0.715 - sin * 0.715,
      0.072 - cos * 0.072 + sin * 0.928,
      0.213 - cos * 0.213 + sin * 0.143,
      0.715 + cos * 0.285 + sin * 0.14,
      0.072 - cos * 0.072 - sin * 0.283,
      0.213 - cos * 0.213 - sin * 0.787,
      0.715 - cos * 0.715 + sin * 0.715,
      0.072 + cos * 0.928 + sin * 0.072
    ];
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let nr = m[0] * r + m[1] * g + m[2] * b, ng = m[3] * r + m[4] * g + m[5] * b, nb = m[6] * r + m[7] * g + m[8] * b;
      const l = 0.2126 * nr + 0.7152 * ng + 0.0722 * nb;
      nr = (l + (nr - l) * sat) * bright;
      ng = (l + (ng - l) * sat) * bright;
      nb = (l + (nb - l) * sat) * bright;
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
    ctx2.putImageData(data, 0, 0);
    return c;
  }, [img, hue, sat, bright]);
}
function BackgroundImage({ bg, palette }) {
  const raw = useHTMLImage(bg.src);
  const img = useRecolored(raw, bg.hue || 0, bg.sat ?? 1, bg.bright ?? 1);
  if (!img || !raw) return null;
  const base = Math.max(COVER_W / raw.naturalWidth, COVER_H / raw.naturalHeight) * bg.scale;
  const w = raw.naturalWidth * base;
  const h = raw.naturalHeight * base;
  const x = (COVER_W - w) / 2 + bg.offsetX * (w - COVER_W) / 2;
  const y = (COVER_H - h) / 2 + bg.offsetY * (h - COVER_H) / 2;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(KonvaImage, { name: "background", image: img, x, y, width: w, height: h, opacity: bg.opacity }), bg.paletteMix > 0 && /* @__PURE__ */ React.createElement(
    Rect,
    {
      name: "background",
      width: COVER_W,
      height: COVER_H,
      ...paletteFill(palette),
      opacity: bg.paletteMix,
      globalCompositeOperation: bg.blend || "soft-light"
    }
  ), bg.dim > 0 && /* @__PURE__ */ React.createElement(Rect, { name: "background", width: COVER_W, height: COVER_H, fill: "#000", opacity: bg.dim }));
}
function seeded(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function shade(hex, amount) {
  let h = String(hex || "#000").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  const target = amount >= 0 ? 255 : 0;
  const k = Math.abs(amount);
  const ch = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => Math.round(v + (target - v) * k));
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("");
}
function TextBackground({ t, lines, lh }) {
  const type = t.bg || "none";
  if (type === "none") return null;
  const pad = t.bgPadding ?? 16;
  const color = t.bgColor || "#000000";
  const op = t.bgOpacity ?? 0.85;
  const glyphH = t.size * 1.15;
  const blockW = Math.max(1, ...lines.map((l) => l.width));
  const blockH = lines.length * lh;
  const top = (lh - glyphH) / 2 - pad;
  const boxH = blockH - (lh - glyphH) + pad * 2;
  switch (type) {
    case "bars":
      return lines.map((l, i) => /* @__PURE__ */ React.createElement(
        Rect,
        {
          key: i,
          x: -l.width / 2 - pad,
          y: i * lh + (lh - glyphH) / 2 - pad * 0.35,
          width: l.width + pad * 2,
          height: glyphH + pad * 0.7,
          fill: color,
          opacity: op,
          cornerRadius: t.bgRadius || 0
        }
      ));
    case "box":
      return /* @__PURE__ */ React.createElement(Rect, { x: -blockW / 2 - pad, y: top, width: blockW + pad * 2, height: boxH, fill: color, opacity: op, cornerRadius: t.bgRadius || 0 });
    case "pill":
      return /* @__PURE__ */ React.createElement(
        Rect,
        {
          x: -blockW / 2 - pad * 1.6,
          y: top,
          width: blockW + pad * 3.2,
          height: boxH,
          cornerRadius: boxH / 2,
          stroke: t.bgStroke || color,
          strokeWidth: Math.max(1.5, t.size * 0.025),
          fill: rgba(color, 0.18 * op),
          opacity: op
        }
      );
    case "plaque": {
      const w = blockW + pad * 2 + boxH * 0.3;
      const cy = top + boxH / 2;
      const dotX = w / 2 + boxH * 0.18 + boxH * 0.22;
      return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
        Shape,
        {
          y: cy,
          sceneFunc: (ctx2, shape) => {
            tracePlaque(ctx2, w, boxH);
            ctx2.fillStrokeShape(shape);
          },
          fillLinearGradientStartPoint: { x: 0, y: -boxH / 2 },
          fillLinearGradientEndPoint: { x: 0, y: boxH / 2 },
          fillLinearGradientColorStops: [0, rgba(color, 1), 1, rgba(color, 0.82)],
          stroke: t.bgStroke,
          strokeWidth: Math.max(2, t.size * 0.03),
          opacity: op
        }
      ), /* @__PURE__ */ React.createElement(Circle, { x: -dotX, y: cy, radius: boxH * 0.07, fill: t.bgStroke || color, opacity: op }), /* @__PURE__ */ React.createElement(Circle, { x: dotX, y: cy, radius: boxH * 0.07, fill: t.bgStroke || color, opacity: op }));
    }
    case "glass":
      return /* @__PURE__ */ React.createElement(
        Rect,
        {
          x: -blockW / 2 - pad * 1.4,
          y: top,
          width: blockW + pad * 2.8,
          height: boxH,
          cornerRadius: Math.min(28, boxH * 0.22),
          fillLinearGradientStartPoint: { x: 0, y: 0 },
          fillLinearGradientEndPoint: { x: 0, y: boxH },
          fillLinearGradientColorStops: [0, rgba(color, 0.42 * op), 0.5, rgba(color, 0.22 * op), 1, rgba(color, 0.32 * op)],
          stroke: `rgba(255,255,255,${0.5 * op})`,
          strokeWidth: Math.max(1.5, t.size * 0.014),
          shadowColor: "#000",
          shadowBlur: t.size * 0.4,
          shadowOpacity: 0.45,
          shadowOffsetY: t.size * 0.06,
          shadowForStrokeEnabled: false
        }
      );
    case "fade": {
      const W = blockW + pad * 10;
      return /* @__PURE__ */ React.createElement(
        Rect,
        {
          x: -W / 2,
          y: top,
          width: W,
          height: boxH,
          fillLinearGradientStartPoint: { x: 0, y: 0 },
          fillLinearGradientEndPoint: { x: W, y: 0 },
          fillLinearGradientColorStops: [0, rgba(color, 0), 0.22, rgba(color, op * 0.9), 0.5, rgba(color, op), 0.78, rgba(color, op * 0.9), 1, rgba(color, 0)]
        }
      );
    }
    case "brush": {
      const W = blockW + pad * 4;
      const H = boxH * 1.05;
      const seed = (t.text || "").length * 31 + Math.round(t.size);
      return /* @__PURE__ */ React.createElement(
        Shape,
        {
          y: top + boxH / 2,
          opacity: op,
          fill: color,
          sceneFunc: (ctx2, shape) => {
            const r = seeded(seed);
            const x0 = -W / 2, x1 = W / 2;
            const steps = 26;
            ctx2.beginPath();
            ctx2.moveTo(x0 + W * 0.02, -H * 0.42);
            for (let i = 1; i <= steps; i++) {
              const x = x0 + W * i / steps;
              ctx2.lineTo(x - W * 0.01, -H * (0.44 + (r() - 0.5) * 0.12) - Math.sin(i * 0.5) * H * 0.03);
            }
            for (let j = 0; j < 7; j++) ctx2.lineTo(x1 + W * (0.01 + r() * 0.05) * (j % 2 ? 1 : 0.3), -H * 0.4 + H * 0.8 * (j + 1) / 7);
            for (let i = steps; i >= 0; i--) {
              const x = x0 + W * i / steps;
              ctx2.lineTo(x + W * 0.01, H * (0.46 + (r() - 0.5) * 0.14) + Math.cos(i * 0.4) * H * 0.03);
            }
            for (let j = 0; j < 7; j++) ctx2.lineTo(x0 - W * (0.01 + r() * 0.06) * (j % 2 ? 1 : 0.4), H * 0.4 - H * 0.8 * (j + 1) / 7);
            ctx2.closePath();
            ctx2.fillShape(shape);
            const native = ctx2._context;
            const prevAlpha = native.globalAlpha;
            native.globalAlpha = prevAlpha * 0.55;
            for (let k = 0; k < 9; k++) {
              const yy = (r() < 0.5 ? -1 : 1) * H * (0.48 + r() * 0.08);
              const xs = x0 + r() * W * 0.7;
              ctx2.beginPath();
              ctx2.rect(xs, yy, W * (0.1 + r() * 0.25), Math.max(1, H * 0.02));
              ctx2.fillShape(shape);
            }
            native.globalAlpha = prevAlpha;
          }
        }
      );
    }
    case "ribbon": {
      const W = blockW + pad * 2.4;
      const H = boxH;
      const tail = H * 0.9;
      const drop = H * 0.28;
      const dark = shade(color, -0.35);
      return /* @__PURE__ */ React.createElement(React.Fragment, null, [-1, 1].map((side) => /* @__PURE__ */ React.createElement(
        Shape,
        {
          key: side,
          opacity: op,
          y: top,
          fill: shade(color, -0.12),
          sceneFunc: (ctx2, shape) => {
            const xe = side * (W / 2 - H * 0.2);
            const xo = side * (W / 2 + tail);
            ctx2.beginPath();
            ctx2.moveTo(xe, drop);
            ctx2.lineTo(xo, drop);
            ctx2.lineTo(xo - side * H * 0.32, drop + H / 2);
            ctx2.lineTo(xo, drop + H);
            ctx2.lineTo(xe, drop + H);
            ctx2.closePath();
            ctx2.fillShape(shape);
          }
        }
      )), [-1, 1].map((side) => /* @__PURE__ */ React.createElement(
        Shape,
        {
          key: `f${side}`,
          opacity: op,
          y: top,
          fill: dark,
          sceneFunc: (ctx2, shape) => {
            const xe = side * (W / 2);
            ctx2.beginPath();
            ctx2.moveTo(xe, H);
            ctx2.lineTo(xe - side * H * 0.2, drop + H);
            ctx2.lineTo(xe - side * H * 0.2, H);
            ctx2.closePath();
            ctx2.fillShape(shape);
          }
        }
      )), /* @__PURE__ */ React.createElement(
        Rect,
        {
          x: -W / 2,
          y: top,
          width: W,
          height: H,
          opacity: op,
          fillLinearGradientStartPoint: { x: 0, y: 0 },
          fillLinearGradientEndPoint: { x: 0, y: H },
          fillLinearGradientColorStops: [0, shade(color, 0.18), 0.5, color, 1, shade(color, -0.15)],
          shadowColor: "#000",
          shadowBlur: t.size * 0.25,
          shadowOpacity: 0.5,
          shadowOffsetY: t.size * 0.05
        }
      ), /* @__PURE__ */ React.createElement(Rect, { x: -W / 2, y: top + H * 0.09, width: W, height: Math.max(1, t.size * 0.012), fill: t.bgStroke || "#fff", opacity: op * 0.7 }), /* @__PURE__ */ React.createElement(Rect, { x: -W / 2, y: top + H * 0.91, width: W, height: Math.max(1, t.size * 0.012), fill: t.bgStroke || "#fff", opacity: op * 0.7 }));
    }
    case "frame": {
      const W = blockW + pad * 3, sw = Math.max(1.5, t.size * 0.02), gap = Math.max(5, t.size * 0.07);
      return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Rect, { x: -W / 2, y: top, width: W, height: boxH, fill: rgba(color, 0.55 * op), stroke: t.bgStroke, strokeWidth: sw }), /* @__PURE__ */ React.createElement(Rect, { x: -W / 2 + gap, y: top + gap, width: W - gap * 2, height: boxH - gap * 2, stroke: t.bgStroke, strokeWidth: sw * 0.5, opacity: op }));
    }
    case "corners": {
      const W = blockW + pad * 3, L = Math.min(W, boxH) * 0.28, sw = Math.max(2, t.size * 0.028);
      const x0 = -W / 2, x1 = W / 2, y0 = top, y1 = top + boxH;
      const c = t.bgStroke || color;
      return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Rect, { x: x0, y: y0, width: W, height: boxH, fill: rgba(color, 0.35 * op) }), [
        [x0, y0 + L, x0, y0, x0 + L, y0],
        [x1 - L, y0, x1, y0, x1, y0 + L],
        [x0, y1 - L, x0, y1, x0 + L, y1],
        [x1 - L, y1, x1, y1, x1, y1 - L]
      ].map((pts, i) => /* @__PURE__ */ React.createElement(Line, { key: i, points: pts, stroke: c, strokeWidth: sw, lineCap: "square", opacity: Math.min(1, op + 0.15) })));
    }
    case "ornament": {
      const W = blockW + pad * 6, sw = Math.max(1.2, t.size * 0.014), d = Math.max(5, t.size * 0.07);
      const c = t.bgStroke || color;
      const row = (y) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
        Rect,
        {
          x: -W / 2,
          y: y - sw / 2,
          width: W,
          height: sw,
          fillLinearGradientStartPoint: { x: 0, y: 0 },
          fillLinearGradientEndPoint: { x: W, y: 0 },
          fillLinearGradientColorStops: [0, rgba(c, 0), 0.3, rgba(c, op), 0.7, rgba(c, op), 1, rgba(c, 0)]
        }
      ), /* @__PURE__ */ React.createElement(Rect, { x: 0, y, width: d * 1.4, height: d * 1.4, offsetX: d * 0.7, offsetY: d * 0.7, rotation: 45, fill: c, opacity: op }), /* @__PURE__ */ React.createElement(Circle, { x: -W * 0.36, y, radius: d * 0.28, fill: c, opacity: op }), /* @__PURE__ */ React.createElement(Circle, { x: W * 0.36, y, radius: d * 0.28, fill: c, opacity: op }));
      return /* @__PURE__ */ React.createElement(React.Fragment, null, row(top + pad * 0.2), row(top + boxH - pad * 0.2));
    }
    case "stamp": {
      const R = Math.max(blockW / 2, boxH / 2) + pad;
      const c = t.bgStroke || color;
      const sw = Math.max(2, t.size * 0.03);
      return /* @__PURE__ */ React.createElement(Group, { x: 0, y: top + boxH / 2, rotation: -8, opacity: op }, /* @__PURE__ */ React.createElement(Circle, { radius: R, fill: rgba(color, 0.25), stroke: c, strokeWidth: sw }), /* @__PURE__ */ React.createElement(Circle, { radius: R - sw * 3, stroke: c, strokeWidth: sw * 0.5, dash: [sw * 1.5, sw] }), /* @__PURE__ */ React.createElement(Circle, { radius: R + sw * 2.5, stroke: c, strokeWidth: sw * 0.45 }), [-1, 1].map((s) => /* @__PURE__ */ React.createElement(
        Shape,
        {
          key: s,
          x: s * (R - sw * 6),
          fill: c,
          sceneFunc: (ctx2, shape) => {
            const r1 = sw * 2.2, r2 = sw;
            ctx2.beginPath();
            for (let i = 0; i < 10; i++) {
              const a = i * Math.PI / 5 - Math.PI / 2;
              const rr = i % 2 ? r2 : r1;
              i ? ctx2.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx2.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx2.closePath();
            ctx2.fillShape(shape);
          }
        }
      )));
    }
    case "torn": {
      const W = blockW + pad * 3;
      const H = boxH * 1.1;
      const seed = (t.text || "").length * 17 + 7;
      return /* @__PURE__ */ React.createElement(
        Shape,
        {
          y: top + boxH / 2,
          rotation: -1.5,
          fill: color,
          opacity: op,
          shadowColor: "#000",
          shadowBlur: t.size * 0.3,
          shadowOpacity: 0.55,
          shadowOffsetY: t.size * 0.06,
          sceneFunc: (ctx2, shape) => {
            const r = seeded(seed);
            const n = 34;
            ctx2.beginPath();
            ctx2.moveTo(-W / 2, -H / 2);
            for (let i = 1; i <= n; i++) ctx2.lineTo(-W / 2 + W * i / n, -H / 2 + (r() - 0.5) * H * 0.09);
            ctx2.lineTo(W / 2 + (r() - 0.5) * 6, H / 2);
            for (let i = n - 1; i >= 0; i--) ctx2.lineTo(-W / 2 + W * i / n, H / 2 + (r() - 0.5) * H * 0.1);
            ctx2.closePath();
            ctx2.fillShape(shape);
          }
        }
      );
    }
    case "tag": {
      const W = blockW + pad * 3.2;
      const rv = Math.max(3, t.size * 0.045);
      const inset = rv * 2.4;
      return /* @__PURE__ */ React.createElement(Group, { opacity: op }, /* @__PURE__ */ React.createElement(
        Rect,
        {
          x: -W / 2,
          y: top,
          width: W,
          height: boxH,
          cornerRadius: rv * 1.5,
          fillLinearGradientStartPoint: { x: 0, y: 0 },
          fillLinearGradientEndPoint: { x: W * 0.3, y: boxH },
          fillLinearGradientColorStops: [0, shade(color, 0.3), 0.45, color, 0.55, shade(color, -0.2), 1, shade(color, 0.1)],
          stroke: shade(color, -0.5),
          strokeWidth: Math.max(1.5, t.size * 0.015),
          shadowColor: "#000",
          shadowBlur: t.size * 0.3,
          shadowOpacity: 0.6,
          shadowOffsetY: t.size * 0.05
        }
      ), [
        [-W / 2 + inset, top + inset],
        [W / 2 - inset, top + inset],
        [-W / 2 + inset, top + boxH - inset],
        [W / 2 - inset, top + boxH - inset]
      ].map(([x, y], i) => /* @__PURE__ */ React.createElement(
        Circle,
        {
          key: i,
          x,
          y,
          radius: rv,
          fillRadialGradientStartPoint: { x: -rv * 0.3, y: -rv * 0.3 },
          fillRadialGradientEndPoint: { x: 0, y: 0 },
          fillRadialGradientStartRadius: 0,
          fillRadialGradientEndRadius: rv,
          fillRadialGradientColorStops: [0, "#ffffff", 0.5, shade(color, 0.2), 1, shade(color, -0.6)]
        }
      )));
    }
    case "arch": {
      const W = blockW + pad * 2.6;
      const H = boxH + W * 0.5;
      const y1 = top + boxH + pad * 0.6;
      return /* @__PURE__ */ React.createElement(
        Shape,
        {
          opacity: op,
          fillLinearGradientStartPoint: { x: 0, y: y1 - H },
          fillLinearGradientEndPoint: { x: 0, y: y1 },
          fillLinearGradientColorStops: [0, shade(color, 0.15), 1, color],
          stroke: t.bgStroke,
          strokeWidth: Math.max(1.5, t.size * 0.018),
          sceneFunc: (ctx2, shape) => {
            ctx2.beginPath();
            ctx2.moveTo(-W / 2, y1);
            ctx2.lineTo(-W / 2, y1 - H + W / 2);
            ctx2.arc(0, y1 - H + W / 2, W / 2, Math.PI, 0, false);
            ctx2.lineTo(W / 2, y1);
            ctx2.closePath();
            ctx2.fillStrokeShape(shape);
          }
        }
      );
    }
    case "halo":
      return /* @__PURE__ */ React.createElement(
        Ellipse,
        {
          x: 0,
          y: blockH / 2,
          radiusX: blockW * 0.62 + pad * 2,
          radiusY: blockH * 0.85 + pad * 2,
          fillRadialGradientStartPoint: { x: 0, y: 0 },
          fillRadialGradientEndPoint: { x: 0, y: 0 },
          fillRadialGradientStartRadius: 0,
          fillRadialGradientEndRadius: blockW * 0.62 + pad * 2,
          fillRadialGradientColorStops: [0, rgba(color, op), 0.55, rgba(color, op * 0.45), 1, rgba(color, 0)],
          listening: false
        }
      );
    case "underline": {
      const y = blockH - (lh - glyphH) / 2 + pad * 0.4;
      return /* @__PURE__ */ React.createElement(Rect, { x: -blockW / 2, y, width: blockW, height: Math.max(3, t.size * 0.05), fill: color, opacity: op, cornerRadius: 2 });
    }
    default:
      return null;
  }
}
function TextGroup({ id, t, fontsVersion, onSelect, onDragEnd, onOpenProps }) {
  const lines = useMemo(
    () => measureLines(t),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t.text, t.font, t.weight, t.size, t.width, t.letterSpacing, fontsVersion]
  );
  const lh = t.size * t.lineHeight;
  const perLine = lines.length > 1 && (!!t.secondColor || needsPerLine(t.effect));
  const pieces = perLine ? lines.map((l, i) => ({ text: l.text, y: i * lh, color: i > 0 && t.secondColor ? t.secondColor : t.color })) : [{ text: t.text, y: 0, color: t.color }];
  const k = `${id}-${t.font}-${t.weight}-${t.effect}-${perLine}-${fontsVersion}`;
  const common = {
    fontFamily: t.font,
    fontStyle: String(t.weight),
    fontSize: t.size,
    lineHeight: t.lineHeight,
    letterSpacing: t.letterSpacing || 0,
    align: "center",
    width: t.width,
    offsetX: t.width / 2,
    x: 0,
    wrap: perLine ? "none" : "word"
  };
  return /* @__PURE__ */ React.createElement(
    Group,
    {
      id: `text-${id}`,
      x: t.x,
      y: t.y,
      rotation: t.rotation || 0,
      opacity: t.opacity ?? 1,
      name: "element",
      visible: t.visible !== false,
      listening: !t.locked,
      draggable: !t.locked,
      onMouseDown: (e) => onSelect(`text-${id}`, e.evt?.shiftKey),
      onTap: () => onSelect(`text-${id}`),
      onDblClick: () => onOpenProps?.(`text-${id}`),
      onDblTap: () => onOpenProps?.(`text-${id}`),
      onDragEnd
    },
    /* @__PURE__ */ React.createElement(TextBackground, { t, lines, lh }),
    pieces.map((p, pi) => {
      const tp = { ...t, text: p.text, color: p.color };
      const { main, under, over } = buildTextLayers(tp, { lh, lines: perLine ? 1 : lines.length, w: t.width });
      const back = [...buildRingLayers(tp), ...under];
      return [
        ...back.map(({ dy = 0, dx = 0, ...u }, i) => /* @__PURE__ */ React.createElement(Text, { key: `${k}-${pi}-u${i}`, ...common, text: p.text, x: dx, y: p.y + dy, ...u, listening: false })),
        /* @__PURE__ */ React.createElement(Text, { key: `${k}-${pi}`, ...common, text: p.text, y: p.y, ...main }),
        ...(over || []).map(({ dy = 0, dx = 0, ...o }, i) => /* @__PURE__ */ React.createElement(Text, { key: `${k}-${pi}-o${i}`, ...common, text: p.text, x: dx, y: p.y + dy, ...o, listening: false }))
      ];
    })
  );
}
const FRAME_STYLES = [
  { id: "none", label: "\u0628\u062F\u0648\u0646" },
  { id: "line", label: "\u062E\u0637 \u0631\u0641\u064A\u0639" },
  { id: "double", label: "\u062E\u0637 \u0645\u0632\u062F\u0648\u062C" },
  { id: "gold", label: "\u0630\u0647\u0628\u064A \u0641\u0627\u062E\u0631" },
  { id: "thick", label: "\u062D\u0627\u0641\u0629 \u0639\u0631\u064A\u0636\u0629" },
  { id: "inset", label: "\u0625\u0637\u0627\u0631 \u0645\u0633\u062A\u062F\u064A\u0631" },
  { id: "corners", label: "\u0632\u0648\u0627\u064A\u0627 \u0632\u062E\u0631\u0641\u064A\u0629" },
  { id: "deco", label: "\u0622\u0631\u062A \u062F\u064A\u0643\u0648" },
  { id: "islamic", label: "\u0646\u062C\u0648\u0645 \u0625\u0633\u0644\u0627\u0645\u064A\u0629" },
  { id: "dashed", label: "\u0645\u062A\u0642\u0637\u0651\u0639" },
  { id: "tactical", label: "\u062A\u0643\u062A\u064A\u0643\u064A" },
  { id: "hazard", label: "\u0634\u0631\u064A\u0637 \u062A\u062D\u0630\u064A\u0631" },
  { id: "classified", label: "\u0634\u0631\u064A\u0637 \u0633\u0631\u0651\u064A" },
  { id: "film", label: "\u0634\u0631\u064A\u0637 \u0633\u064A\u0646\u0645\u0627\u0626\u064A" }
];
const DEFAULT_FRAME = { style: "none", color: "#d4af6a", color2: "#111111", width: 6, margin: 36, opacity: 1 };
function DesignFrame({ frame }) {
  const f = { ...DEFAULT_FRAME, ...frame || {} };
  if (!f.style || f.style === "none") return null;
  const W = COVER_W, H = COVER_H, m = f.margin, sw = f.width, c = f.color, c2 = f.color2;
  const common = { listening: false, opacity: f.opacity };
  switch (f.style) {
    case "line":
      return /* @__PURE__ */ React.createElement(Rect, { ...common, x: m, y: m, width: W - m * 2, height: H - m * 2, stroke: c, strokeWidth: sw });
    case "double":
      return /* @__PURE__ */ React.createElement(Group, { ...common }, /* @__PURE__ */ React.createElement(Rect, { x: m, y: m, width: W - m * 2, height: H - m * 2, stroke: c, strokeWidth: sw }), /* @__PURE__ */ React.createElement(Rect, { x: m + sw * 2.5, y: m + sw * 2.5, width: W - (m + sw * 2.5) * 2, height: H - (m + sw * 2.5) * 2, stroke: c, strokeWidth: Math.max(1, sw * 0.4) }));
    case "gold": {
      const g = { strokeLinearGradientStartPoint: { x: 0, y: 0 }, strokeLinearGradientEndPoint: { x: W, y: H }, strokeLinearGradientColorStops: [0, "#fff3c4", 0.25, "#c9972f", 0.5, "#f8e08e", 0.75, "#8a6420", 1, "#f2d27c"] };
      return /* @__PURE__ */ React.createElement(Group, { ...common }, /* @__PURE__ */ React.createElement(Rect, { x: m, y: m, width: W - m * 2, height: H - m * 2, strokeWidth: sw * 2, ...g, shadowColor: "#000", shadowBlur: sw * 2, shadowOpacity: 0.6 }), /* @__PURE__ */ React.createElement(Rect, { x: m + sw * 3, y: m + sw * 3, width: W - (m + sw * 3) * 2, height: H - (m + sw * 3) * 2, strokeWidth: Math.max(1, sw * 0.4), ...g }));
    }
    case "thick":
      return /* @__PURE__ */ React.createElement(Group, { ...common }, /* @__PURE__ */ React.createElement(
        Shape,
        {
          fill: c,
          fillRule: "evenodd",
          sceneFunc: (ctx2, shape) => {
            const b = Math.max(m, sw * 3);
            ctx2.beginPath();
            ctx2.rect(0, 0, W, H);
            ctx2.moveTo(b, b);
            ctx2.lineTo(b, H - b);
            ctx2.lineTo(W - b, H - b);
            ctx2.lineTo(W - b, b);
            ctx2.closePath();
            ctx2.fillShape(shape);
          }
        }
      ), /* @__PURE__ */ React.createElement(Rect, { x: Math.max(m, sw * 3) + sw, y: Math.max(m, sw * 3) + sw, width: W - (Math.max(m, sw * 3) + sw) * 2, height: H - (Math.max(m, sw * 3) + sw) * 2, stroke: c, strokeWidth: Math.max(1, sw * 0.35) }));
    case "inset":
      return /* @__PURE__ */ React.createElement(Rect, { ...common, x: m, y: m, width: W - m * 2, height: H - m * 2, cornerRadius: Math.min(120, m * 2.4), stroke: c, strokeWidth: sw });
    case "dashed":
      return /* @__PURE__ */ React.createElement(Rect, { ...common, x: m, y: m, width: W - m * 2, height: H - m * 2, stroke: c, strokeWidth: sw, dash: [sw * 4, sw * 2.5] });
    case "corners": {
      const L = 160, o = sw * 2.6;
      return /* @__PURE__ */ React.createElement(Group, { ...common }, [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].map(([cx, cy, sx, sy], i) => /* @__PURE__ */ React.createElement(Group, { key: i }, /* @__PURE__ */ React.createElement(Line, { points: [cx, cy + sy * L, cx, cy, cx + sx * L, cy], stroke: c, strokeWidth: sw, lineCap: "square" }), /* @__PURE__ */ React.createElement(Line, { points: [cx + sx * o, cy + sy * L * 0.7, cx + sx * o, cy + sy * o, cx + sx * L * 0.7, cy + sy * o], stroke: c, strokeWidth: Math.max(1, sw * 0.4) }), /* @__PURE__ */ React.createElement(Rect, { x: cx + sx * o * 2.4, y: cy + sy * o * 2.4, width: sw * 2.6, height: sw * 2.6, offsetX: sw * 1.3, offsetY: sw * 1.3, rotation: 45, fill: c }))));
    }
    case "deco": {
      const s = 34;
      const corner = (x, y, sx, sy) => [x, y + sy * s * 4, x + sx * s, y + sy * s * 4, x + sx * s, y + sy * s * 2, x + sx * s * 2, y + sy * s * 2, x + sx * s * 2, y + sy * s, x + sx * s * 4, y + sy * s, x + sx * s * 4, y];
      return /* @__PURE__ */ React.createElement(Group, { ...common }, /* @__PURE__ */ React.createElement(Rect, { x: m, y: m, width: W - m * 2, height: H - m * 2, stroke: c, strokeWidth: Math.max(1, sw * 0.5) }), [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].map(([x, y, sx, sy], i) => /* @__PURE__ */ React.createElement(Group, { key: i }, /* @__PURE__ */ React.createElement(Line, { points: corner(x + sx * sw * 2, y + sy * sw * 2, sx, sy), stroke: c, strokeWidth: sw }), /* @__PURE__ */ React.createElement(Line, { points: corner(x + sx * sw * 5, y + sy * sw * 5, sx, sy).map((v) => v), stroke: c, strokeWidth: Math.max(1, sw * 0.4) }))), /* @__PURE__ */ React.createElement(Line, { points: [W / 2 - 120, m, W / 2 + 120, m], stroke: c, strokeWidth: sw * 2.2 }), /* @__PURE__ */ React.createElement(Line, { points: [W / 2 - 120, H - m, W / 2 + 120, H - m], stroke: c, strokeWidth: sw * 2.2 }));
    }
    case "islamic": {
      const band = Math.max(28, sw * 6);
      return /* @__PURE__ */ React.createElement(Group, { ...common }, /* @__PURE__ */ React.createElement(Rect, { x: m, y: m, width: W - m * 2, height: H - m * 2, stroke: c, strokeWidth: Math.max(1, sw * 0.4) }), /* @__PURE__ */ React.createElement(Rect, { x: m + band, y: m + band, width: W - (m + band) * 2, height: H - (m + band) * 2, stroke: c, strokeWidth: Math.max(1, sw * 0.4) }), /* @__PURE__ */ React.createElement(
        Shape,
        {
          stroke: c,
          strokeWidth: Math.max(1, sw * 0.35),
          sceneFunc: (ctx2, shape) => {
            const R = band * 0.38;
            const star = (cx, cy) => {
              ctx2.moveTo(cx + R, cy);
              for (let i = 1; i <= 16; i++) {
                const a = i * Math.PI / 8;
                const rr = i % 2 ? R * 0.6 : R;
                ctx2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
              }
            };
            ctx2.beginPath();
            const mid = m + band / 2;
            const nx = Math.floor((W - m * 2) / band), ny = Math.floor((H - m * 2) / band);
            for (let i = 0; i < nx; i++) {
              const x = m + band / 2 + i * (W - m * 2 - band) / (nx - 1);
              star(x, mid);
              star(x, H - mid);
            }
            for (let j = 1; j < ny - 1; j++) {
              const y = m + band / 2 + j * (H - m * 2 - band) / (ny - 1);
              star(mid, y);
              star(W - mid, y);
            }
            ctx2.strokeShape(shape);
          }
        }
      ));
    }
    case "tactical": {
      const L = 110;
      const br = [
        [m, m + L, m, m, m + L, m],
        [W - m - L, m, W - m, m, W - m, m + L],
        [m, H - m - L, m, H - m, m + L, H - m],
        [W - m - L, H - m, W - m, H - m, W - m, H - m - L]
      ];
      const ticks = [];
      for (let i = 1; i < 20; i++) {
        const y = m + (H - m * 2) * i / 20, l = i % 5 ? 10 : 24;
        ticks.push([m, y, m + l, y], [W - m, y, W - m - l, y]);
      }
      for (let i = 1; i < 14; i++) {
        const x = m + (W - m * 2) * i / 14, l = i % 7 ? 10 : 24;
        ticks.push([x, m, x, m + l], [x, H - m, x, H - m - l]);
      }
      return /* @__PURE__ */ React.createElement(Group, { ...common }, br.map((p, i) => /* @__PURE__ */ React.createElement(Line, { key: i, points: p, stroke: c, strokeWidth: sw })), ticks.map((p, i) => /* @__PURE__ */ React.createElement(Line, { key: `t${i}`, points: p, stroke: c, strokeWidth: Math.max(1, sw * 0.3), opacity: 0.75 })));
    }
    case "hazard": {
      const b = Math.max(40, sw * 7);
      const stripes = (y) => /* @__PURE__ */ React.createElement(
        Shape,
        {
          y,
          sceneFunc: (ctx2, shape) => {
            ctx2.beginPath();
            ctx2.rect(0, 0, W, b);
            ctx2.closePath();
            ctx2.fillStrokeShape(shape);
            ctx2.save();
            ctx2.beginPath();
            ctx2.rect(0, 0, W, b);
            ctx2.clip();
            ctx2.beginPath();
            for (let x = -b; x < W + b; x += b * 1.2) {
              ctx2.moveTo(x, b);
              ctx2.lineTo(x + b * 0.6, b);
              ctx2.lineTo(x + b * 0.6 + b, 0);
              ctx2.lineTo(x + b, 0);
              ctx2.closePath();
            }
            ctx2.setAttr("fillStyle", c2);
            ctx2.fill();
            ctx2.restore();
          },
          fill: c
        }
      );
      return /* @__PURE__ */ React.createElement(Group, { ...common }, stripes(m * 0.3), stripes(H - b - m * 0.3));
    }
    case "classified": {
      const b = Math.max(46, sw * 7);
      return /* @__PURE__ */ React.createElement(Group, { ...common }, [m * 0.4, H - b - m * 0.4].map((y, i) => /* @__PURE__ */ React.createElement(Group, { key: i, y }, /* @__PURE__ */ React.createElement(Rect, { width: W, height: b, fill: c }), /* @__PURE__ */ React.createElement(Rect, { y: b * 0.15, width: W, height: 2, fill: c2 }), /* @__PURE__ */ React.createElement(Rect, { y: b * 0.85 - 2, width: W, height: 2, fill: c2 }))));
    }
    case "film": {
      const b = Math.max(48, sw * 8);
      const holes = [];
      const hs = b * 0.42;
      for (let y = hs; y < H - hs; y += hs * 2) holes.push(y);
      return /* @__PURE__ */ React.createElement(Group, { ...common }, [0, W - b].map((x, i) => /* @__PURE__ */ React.createElement(Group, { key: i, x }, /* @__PURE__ */ React.createElement(Rect, { width: b, height: H, fill: c2 }), holes.map((y, j) => /* @__PURE__ */ React.createElement(Rect, { key: j, x: b * 0.29, y, width: b * 0.42, height: hs * 1.1, cornerRadius: 4, fill: c })))));
    }
    default:
      return null;
  }
}
const SAFE_MARGIN = 60;
const SNAP = 8;
const CoverCanvas = forwardRef(function CoverCanvas2({ texts, images, shapes = [], logo, palette, background, layers, grade, textAboveLayers, frame, selectedIds, onSelect, onCommit, onOpenProps, fontsVersion, snapping = true, zoom = 1, onZoomChange }, ref) {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const layerRef = useRef(null);
  const trRef = useRef(null);
  const snapTargets = useRef(null);
  const [fit, setFit] = useState(0.4);
  const [guides, setGuides] = useState([]);
  const scale = fit * zoom;
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const doFit = () => {
      const pad = el.clientWidth < 700 ? 10 : 64;
      setFit(Math.max(0.08, Math.min((el.clientWidth - pad) / COVER_W, (el.clientHeight - pad) / COVER_H)));
    };
    doFit();
    const ro = new ResizeObserver(doFit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const findNode = (id) => stageRef.current?.findOne(`#${id}`);
  const selectedNodes = () => selectedIds.map(findNode).filter(Boolean);
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    tr.nodes(selectedIds.map(findNode).filter((n) => n && n.listening() && n.visible()));
    tr.getLayer()?.batchDraw();
  }, [selectedIds, images, shapes, logo, texts, fontsVersion]);
  const readPatch = (node) => {
    const id = node.id();
    const patch = { x: node.x(), y: node.y(), rotation: node.rotation() };
    if (id.startsWith("shp-")) {
      patch.width = Math.max(4, node.getAttr("shapeW") * Math.abs(node.scaleX()));
      patch.height = Math.max(2, node.getAttr("shapeH") * Math.abs(node.scaleY()));
      node.scale({ x: 1, y: 1 });
      return { id, patch };
    }
    if (!id.startsWith("text-")) patch.scale = Math.max(0.05, node.scaleX());
    return { id, patch };
  };
  const handleDragEnd = (e) => {
    setGuides([]);
    snapTargets.current = null;
    const node = e.target;
    const nodes = /* @__PURE__ */ new Set([node]);
    if (selectedIds.includes(node.id())) selectedNodes().forEach((n) => nodes.add(n));
    onCommit([...nodes].map(readPatch));
  };
  const elementIds = [
    ...images.map((i) => i.id),
    ...shapes.filter((s) => s.visible !== false).map((s) => s.id),
    ...logo ? ["logo"] : [],
    ...Object.keys(texts).filter((k) => texts[k].visible !== false).map((k) => `text-${k}`)
  ];
  const handleDragStart = (e) => {
    if (!snapping || selectedIds.length > 1 || !e.target.id()) return;
    const layer = layerRef.current;
    const vs = [0, SAFE_MARGIN, COVER_W / 2, COVER_W - SAFE_MARGIN, COVER_W];
    const hs = [0, SAFE_MARGIN, COVER_H / 2, COVER_H - SAFE_MARGIN, COVER_H];
    for (const id of elementIds) {
      if (id === e.target.id()) continue;
      const n = findNode(id);
      if (!n || !n.visible()) continue;
      const r = n.getClientRect({ relativeTo: layer, skipShadow: true });
      vs.push(r.x, r.x + r.width / 2, r.x + r.width);
      hs.push(r.y, r.y + r.height / 2, r.y + r.height);
    }
    snapTargets.current = { vs, hs };
  };
  const handleDragMove = (e) => {
    const t = snapTargets.current;
    const node = e.target;
    if (!t || !node.id()) return;
    const r = node.getClientRect({ relativeTo: layerRef.current, skipShadow: true });
    const best = (edges, targets) => {
      let res = null;
      for (const ed of edges) for (const tg of targets) {
        const d = tg - ed;
        if (Math.abs(d) <= SNAP && (!res || Math.abs(d) < Math.abs(res.d))) res = { d, pos: tg };
      }
      return res;
    };
    const bx = best([r.x, r.x + r.width / 2, r.x + r.width], t.vs);
    const by = best([r.y, r.y + r.height / 2, r.y + r.height], t.hs);
    const g = [];
    if (bx) {
      node.x(node.x() + bx.d);
      g.push({ v: true, pos: bx.pos });
    }
    if (by) {
      node.y(node.y() + by.d);
      g.push({ v: false, pos: by.pos });
    }
    setGuides(g);
  };
  useImperativeHandle(ref, () => ({
    getStage: () => stageRef.current,
    /** نسخة فورية من التصميم للمشاهدة (بدون ترميز PNG — أسرع بكثير) */
    previewCanvas(logicalRatio = 1) {
      const stage = stageRef.current;
      const tr = trRef.current;
      const previous = tr ? tr.nodes() : [];
      tr?.nodes([]);
      setGuides([]);
      stage.draw();
      try {
        return stage.toCanvas({ pixelRatio: logicalRatio / (stage.scaleX() || 1) });
      } finally {
        tr?.nodes(previous);
        stage.draw();
      }
    },
    async exportPNG(pixelRatio = 2) {
      const stage = stageRef.current;
      const tr = trRef.current;
      const previous = tr ? tr.nodes() : [];
      tr?.nodes([]);
      setGuides([]);
      stage.draw();
      try {
        return await exportStageToBlob(stage, { pixelRatio });
      } finally {
        tr?.nodes(previous);
        stage.draw();
      }
    },
    /** محاذاة العناصر المحددة إلى الغلاف */
    align(type) {
      const layer = layerRef.current;
      const patches = selectedNodes().map((n) => {
        const r = n.getClientRect({ relativeTo: layer, skipShadow: true });
        let dx = 0, dy = 0;
        if (type === "centerH") dx = COVER_W / 2 - (r.x + r.width / 2);
        if (type === "centerV") dy = COVER_H / 2 - (r.y + r.height / 2);
        if (type === "left") dx = SAFE_MARGIN - r.x;
        if (type === "right") dx = COVER_W - SAFE_MARGIN - (r.x + r.width);
        if (type === "top") dy = SAFE_MARGIN - r.y;
        if (type === "bottom") dy = COVER_H - SAFE_MARGIN - (r.y + r.height);
        return { id: n.id(), patch: { x: n.x() + dx, y: n.y() + dy } };
      });
      if (patches.length) onCommit(patches);
    }
  }));
  const overlays = useMemo(
    () => ALL_OVERLAYS.filter((o) => layers[o.id]?.enabled).map((o) => ({
      id: o.id,
      blend: o.blend,
      opacity: layers[o.id].opacity,
      canvas: getOverlayCanvas(o.id)
    })),
    [layers]
  );
  const grading = gradeLayers(grade, COVER_W, COVER_H);
  const selectedTexts = selectedIds.some((id) => id.startsWith("text-"));
  const onlyShapes = selectedIds.length > 0 && selectedIds.every((id) => id.startsWith("shp-"));
  const shapeNodes = (behind) => shapes.filter((sh) => !!sh.behind === behind).map((sh) => /* @__PURE__ */ React.createElement(TransformableShape, { key: sh.id, item: sh, onSelect, onDragEnd: handleDragEnd, onOpenProps }));
  const textNodes = Object.entries(texts).map(([key, t]) => /* @__PURE__ */ React.createElement(TextGroup, { key, id: key, t, fontsVersion, onSelect, onDragEnd: handleDragEnd, onOpenProps }));
  const handleStageDown = (e) => {
    const target = e.target;
    if (target === target.getStage() || target.name() === "background") onSelect(null);
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { ref: wrapRef, className: "scroll-thin absolute inset-0 overflow-auto" }, /* @__PURE__ */ React.createElement("div", { className: "flex min-h-full min-w-full items-center justify-center p-1 lg:p-8", style: { width: "max-content", height: "max-content" } }, /* @__PURE__ */ React.createElement("div", { className: "shrink-0 shadow-cover", style: { width: COVER_W * scale, height: COVER_H * scale } }, /* @__PURE__ */ React.createElement(
    Stage,
    {
      ref: stageRef,
      width: COVER_W * scale,
      height: COVER_H * scale,
      scaleX: scale,
      scaleY: scale,
      onMouseDown: handleStageDown,
      onTouchStart: handleStageDown
    },
    /* @__PURE__ */ React.createElement(Layer, { ref: layerRef, onDragStart: handleDragStart, onDragMove: handleDragMove }, /* @__PURE__ */ React.createElement(Rect, { name: "background", x: 0, y: 0, width: COVER_W, height: COVER_H, ...paletteFill(palette) }), background && /* @__PURE__ */ React.createElement(BackgroundImage, { bg: background, palette }), shapeNodes(true), images.map((img) => /* @__PURE__ */ React.createElement(TransformableImage, { key: img.id, item: img, onSelect, onDragEnd: handleDragEnd, onOpenProps })), logo && /* @__PURE__ */ React.createElement(TransformableImage, { item: logo, onSelect, onDragEnd: handleDragEnd, onOpenProps }), shapeNodes(false), !textAboveLayers && textNodes, overlays.map((o) => /* @__PURE__ */ React.createElement(
      KonvaImage,
      {
        key: o.id,
        image: o.canvas,
        x: 0,
        y: 0,
        width: COVER_W,
        height: COVER_H,
        opacity: o.opacity,
        globalCompositeOperation: o.blend,
        listening: false
      }
    )), grading.map(({ blend, ...g }, i) => /* @__PURE__ */ React.createElement(Rect, { key: `grade-${i}`, x: 0, y: 0, width: COVER_W, height: COVER_H, ...g, globalCompositeOperation: blend, listening: false })), textAboveLayers && textNodes, /* @__PURE__ */ React.createElement(DesignFrame, { frame }), /* @__PURE__ */ React.createElement(
      Transformer,
      {
        ref: trRef,
        rotateEnabled: true,
        keepRatio: !onlyShapes,
        enabledAnchors: selectedTexts ? [] : onlyShapes ? ["top-left", "top-center", "top-right", "middle-left", "middle-right", "bottom-left", "bottom-center", "bottom-right"] : ["top-left", "top-right", "bottom-left", "bottom-right"],
        anchorFill: "#d4af6a",
        anchorStroke: "#0d0b09",
        anchorSize: 12,
        anchorCornerRadius: 6,
        borderStroke: "#d4af6a",
        borderDash: [6, 4],
        rotateAnchorOffset: 36,
        rotationSnaps: [0, 45, 90, 135, 180, 225, 270, 315],
        rotationSnapTolerance: 4,
        onTransformEnd: () => onCommit(selectedNodes().map(readPatch)),
        boundBoxFunc: (oldBox, newBox) => Math.abs(newBox.width) < 8 || Math.abs(newBox.height) < 4 ? oldBox : newBox
      }
    )),
    /* @__PURE__ */ React.createElement(Layer, { listening: false }, guides.map((g, i) => /* @__PURE__ */ React.createElement(
      Line,
      {
        key: i,
        points: g.v ? [g.pos, 0, g.pos, COVER_H] : [0, g.pos, COVER_W, g.pos],
        stroke: "#ff3d7f",
        strokeWidth: 1.2 / scale,
        dash: [6 / scale, 4 / scale]
      }
    )))
  )))));
});
const GEN_WORDS = [
  ["\u0631\u0639\u0628 \u0645\u0631\u0639\u0628 \u0645\u062E\u064A\u0641 \u0627\u0634\u0628\u0627\u062D \u0634\u0628\u062D \u062C\u0646 \u0645\u0648\u062A \u062F\u0645\u0627\u0621 \u062F\u0645 \u0643\u0627\u0628\u0648\u0633 \u0644\u0639\u0646\u0647 \u0634\u064A\u0637\u0627\u0646", "horror dark"],
  ["\u063A\u0645\u0648\u0636 \u0644\u063A\u0632 \u0627\u0644\u063A\u0627\u0632 \u0627\u0633\u0631\u0627\u0631 \u0633\u0631 \u063A\u0627\u0645\u0636 \u0645\u062C\u0647\u0648\u0644", "mystery"],
  ["\u062C\u0631\u064A\u0645\u0647 \u062C\u0631\u0627\u0626\u0645 \u0642\u0627\u062A\u0644 \u062A\u062D\u0642\u064A\u0642 \u0628\u0648\u0644\u064A\u0633\u064A \u0645\u062D\u0642\u0642 \u0642\u0636\u064A\u0647 \u062C\u0646\u0627\u0626\u064A", "crime mystery"],
  ["\u062A\u0627\u0631\u064A\u062E \u062D\u0636\u0627\u0631\u0647 \u062D\u0636\u0627\u0631\u0627\u062A \u0645\u0645\u0627\u0644\u0643 \u0645\u0645\u0644\u0643\u0647 \u0639\u062B\u0645\u0627\u0646\u064A \u0633\u0644\u0627\u0637\u064A\u0646 \u0633\u0644\u0637\u0627\u0646 \u0641\u062A\u0648\u062D \u062E\u0644\u0627\u0641\u0647 \u0642\u062F\u064A\u0645", "history"],
  ["\u0627\u0646\u062F\u0644\u0633 \u0642\u0631\u0637\u0628\u0647 \u063A\u0631\u0646\u0627\u0637\u0647 \u0645\u063A\u0631\u0628\u064A \u0645\u063A\u0631\u0628", "andalus history religious"],
  ["\u062F\u064A\u0646 \u0641\u0642\u0647 \u062D\u062F\u064A\u062B \u0642\u0631\u0627\u0646 \u062A\u0641\u0633\u064A\u0631 \u0633\u064A\u0631\u0647 \u0639\u0642\u064A\u062F\u0647 \u062F\u0639\u0648\u0647 \u0627\u064A\u0645\u0627\u0646 \u0635\u0644\u0627\u0647 \u0627\u0630\u0643\u0627\u0631 \u0646\u0628\u0648\u064A \u0635\u062D\u0627\u0628\u0647 \u0632\u0647\u062F \u0631\u0642\u0627\u0626\u0642 \u0627\u0633\u0644\u0627\u0645", "religious"],
  ["\u0631\u0645\u0636\u0627\u0646 \u0641\u0627\u0646\u0648\u0633 \u0641\u0648\u0627\u0646\u064A\u0633", "ramadan religious night"],
  ["\u0645\u0633\u062C\u062F \u0645\u0633\u0627\u062C\u062F \u0645\u0627\u0630\u0646 \u0645\u0626\u0630\u0646\u0647 \u0642\u0628\u0647 \u0642\u0628\u0627\u0628", "mosque religious"],
  ["\u062A\u0637\u0648\u064A\u0631 \u0646\u062C\u0627\u062D \u0630\u0627\u062A \u062A\u062D\u0641\u064A\u0632 \u0627\u062F\u0627\u0631\u0647 \u0642\u064A\u0627\u062F\u0647 \u0627\u0639\u0645\u0627\u0644 \u062B\u0631\u0627\u0621 \u062B\u0631\u0648\u0647 \u0639\u0627\u062F\u0627\u062A \u0627\u0646\u062A\u0627\u062C\u064A\u0647 \u0637\u0645\u0648\u062D \u0631\u064A\u0627\u062F\u0647", "selfdev modern"],
  ["\u0627\u0637\u0641\u0627\u0644 \u0637\u0641\u0644 \u0635\u063A\u0627\u0631 \u062A\u0644\u0648\u064A\u0646 \u062D\u0631\u0648\u0641 \u0645\u0631\u062D \u062D\u064A\u0648\u0627\u0646\u0627\u062A", "kids fun light"],
  ["\u0645\u0642\u0627\u0644 \u0645\u0642\u0627\u0644\u0627\u062A \u0641\u0643\u0631 \u0641\u0644\u0633\u0641\u0647 \u0631\u0627\u064A \u0646\u0642\u062F \u062B\u0642\u0627\u0641\u0647 \u062A\u0627\u0645\u0644\u0627\u062A", "essay"],
  ["\u0631\u0648\u0627\u064A\u0647 \u0631\u0648\u0627\u064A\u0627\u062A \u0642\u0635\u0647 \u0642\u0635\u0635 \u062D\u0643\u0627\u064A\u0647 \u062D\u0643\u0627\u064A\u0627\u062A", "novel"],
  ["\u0634\u0639\u0631 \u0642\u0635\u0627\u0626\u062F \u0642\u0635\u064A\u062F\u0647 \u062F\u064A\u0648\u0627\u0646 \u062E\u0648\u0627\u0637\u0631 \u0627\u062F\u0628 \u0646\u062B\u0631", "poetry"],
  ["\u062D\u0628 \u063A\u0631\u0627\u0645 \u0631\u0648\u0645\u0627\u0646\u0633 \u0639\u0634\u0642 \u0639\u0627\u0637\u0641\u0647", "romance"],
  ["\u062D\u0632\u0646 \u062D\u0632\u064A\u0646 \u0641\u0642\u062F \u0641\u0631\u0627\u0642 \u063A\u0631\u0628\u0647 \u062D\u0646\u064A\u0646 \u0648\u062D\u062F\u0647 \u0648\u062D\u064A\u062F \u062F\u0645\u0648\u0639", "sad"],
  ["\u0627\u0645\u0646 \u0627\u0645\u0646\u064A \u0627\u0645\u0646\u064A\u0647 \u0627\u0633\u062A\u062E\u0628\u0627\u0631\u0627\u062A \u062C\u0627\u0633\u0648\u0633 \u062A\u062C\u0633\u0633 \u0645\u062E\u0627\u0628\u0631\u0627\u062A \u0633\u0631\u064A \u0633\u0631\u064A\u0647 \u0645\u0631\u0627\u0642\u0628\u0647 \u0631\u0635\u062F", "security mystery"],
  ["\u0639\u0633\u0643\u0631\u064A \u0639\u0633\u0643\u0631\u064A\u0647 \u062C\u064A\u0634 \u062D\u0631\u0628 \u062D\u0631\u0648\u0628 \u0645\u0639\u0631\u0643\u0647 \u0645\u0639\u0627\u0631\u0643 \u0642\u062A\u0627\u0644 \u062C\u0646\u0648\u062F \u062C\u0646\u062F\u064A \u0633\u0644\u0627\u062D \u0639\u0645\u0644\u064A\u0627\u062A", "war military"],
  ["\u0633\u064A\u0628\u0631\u0627\u0646\u064A \u0627\u062E\u062A\u0631\u0627\u0642 \u0647\u0627\u0643\u0631 \u0628\u0631\u0645\u062C\u0647 \u062A\u0642\u0646\u064A\u0647 \u062A\u0643\u0646\u0648\u0644\u0648\u062C\u064A\u0627 \u0631\u0642\u0645\u064A \u062D\u0627\u0633\u0648\u0628 \u0627\u0646\u062A\u0631\u0646\u062A \u0628\u064A\u0627\u0646\u0627\u062A", "tech scifi"],
  ["\u0628\u062D\u062B \u0627\u0628\u062D\u0627\u062B \u0639\u0644\u0645 \u0639\u0644\u0648\u0645 \u0639\u0644\u0645\u064A \u062F\u0631\u0627\u0633\u0647 \u062F\u0631\u0627\u0633\u0627\u062A \u0627\u0643\u0627\u062F\u064A\u0645\u064A \u062C\u0627\u0645\u0639\u0647 \u0627\u0637\u0631\u0648\u062D\u0647 \u0645\u0627\u062C\u0633\u062A\u064A\u0631 \u062F\u0643\u062A\u0648\u0631\u0627\u0647 \u062A\u062E\u0631\u062C", "research academic"],
  ["\u0635\u062D\u064A\u0641\u0647 \u0635\u062D\u0641 \u062C\u0631\u064A\u062F\u0647 \u062C\u0631\u0627\u0626\u062F \u0635\u062D\u0627\u0641\u0647 \u0635\u062D\u0641\u064A \u0627\u0639\u0644\u0627\u0645 \u062E\u0628\u0631 \u0627\u062E\u0628\u0627\u0631 \u0645\u062C\u0644\u0647 \u0645\u062C\u0644\u0627\u062A", "press essay"],
  ["\u0643\u062A\u0627\u0628\u0647 \u0643\u0627\u062A\u0628 \u0645\u0630\u0643\u0631\u0627\u062A \u064A\u0648\u0645\u064A\u0627\u062A \u062A\u062D\u0631\u064A\u0631", "essay"],
  ["\u0645\u062E\u0637\u0648\u0637 \u0645\u062E\u0637\u0648\u0637\u0627\u062A \u062A\u0631\u0627\u062B", "classic history"],
  ["\u0637\u0628 \u0637\u0628\u064A \u062C\u064A\u0646\u0627\u062A \u0648\u0631\u0627\u062B\u0647 \u0627\u062D\u064A\u0627\u0621 \u062E\u0644\u064A\u0647 \u0643\u064A\u0645\u064A\u0627\u0621 \u0641\u064A\u0632\u064A\u0627\u0621", "science research"],
  ["\u0647\u0646\u062F\u0633\u0647 \u0639\u0645\u0627\u0631\u0647 \u0645\u0639\u0645\u0627\u0631 \u0645\u062E\u0637\u0637", "engineering research"],
  ["\u0641\u0636\u0627\u0621 \u0643\u0648\u0643\u0628 \u0643\u0648\u0627\u0643\u0628 \u0646\u062C\u0648\u0645 \u0645\u062C\u0631\u0647 \u0643\u0648\u0646 \u0641\u0644\u0643 \u0645\u062F\u0627\u0631", "space scifi night"],
  ["\u0645\u0633\u062A\u0642\u0628\u0644 \u0631\u0648\u0628\u0648\u062A", "scifi"],
  ["\u0635\u062D\u0631\u0627\u0621 \u0631\u0645\u0627\u0644 \u0631\u0645\u0644 \u0643\u062B\u0628\u0627\u0646 \u0628\u0627\u062F\u064A\u0647 \u0642\u0627\u0641\u0644\u0647 \u0628\u062F\u0648", "desert"],
  ["\u0628\u062D\u0631 \u0628\u062D\u0627\u0631 \u0645\u062D\u064A\u0637 \u0633\u0641\u064A\u0646\u0647 \u0645\u0648\u062C \u0633\u0627\u062D\u0644 \u0634\u0627\u0637\u0626 \u0627\u0639\u0645\u0627\u0642 \u0645\u0646\u0627\u0631\u0647", "sea"],
  ["\u0645\u062F\u064A\u0646\u0647 \u0645\u062F\u0646 \u0634\u0648\u0627\u0631\u0639 \u0634\u0627\u0631\u0639 \u0646\u0627\u0637\u062D\u0627\u062A", "city"],
  ["\u063A\u0627\u0628\u0647 \u063A\u0627\u0628\u0627\u062A \u0627\u0634\u062C\u0627\u0631 \u0634\u062C\u0631\u0647 \u0634\u062C\u0631", "forest"],
  ["\u062C\u0628\u0644 \u062C\u0628\u0627\u0644 \u0642\u0645\u0645 \u0642\u0645\u0647", "mountain"],
  ["\u062B\u0644\u062C \u062B\u0644\u0648\u062C \u0634\u062A\u0627\u0621 \u0628\u0631\u062F \u062C\u0644\u064A\u062F \u0642\u0637\u0628\u064A", "snow cold"],
  ["\u0644\u064A\u0644 \u0644\u064A\u0644\u064A \u0644\u064A\u0644\u0647 \u0642\u0645\u0631 \u0638\u0644\u0627\u0645", "night"],
  ["\u0641\u062C\u0631 \u0634\u0631\u0648\u0642 \u0635\u0628\u0627\u062D \u063A\u0631\u0648\u0628 \u0634\u0645\u0633 \u0636\u062D\u064A", "dawn"],
  ["\u0645\u0637\u0631 \u0645\u0645\u0637\u0631 \u0627\u0645\u0637\u0627\u0631 \u0639\u0627\u0635\u0641\u0647 \u0639\u0648\u0627\u0635\u0641 \u0628\u0631\u0642", "rain storm"],
  ["\u0646\u0627\u0631 \u0646\u064A\u0631\u0627\u0646 \u0644\u0647\u0628 \u0628\u0631\u0643\u0627\u0646 \u062C\u062D\u064A\u0645 \u062D\u0631\u064A\u0642", "fire"],
  ["\u062E\u0631\u064A\u0641", "autumn"],
  ["\u0641\u0627\u062E\u0631 \u0641\u062E\u0627\u0645\u0647 \u0630\u0647\u0628 \u0630\u0647\u0628\u064A \u0645\u0644\u0643\u064A \u0645\u0644\u0648\u0643 \u0627\u0646\u0627\u0642\u0647 \u0627\u0646\u064A\u0642", "luxury"],
  ["\u0647\u0627\u062F\u0626 \u0647\u062F\u0648\u0621 \u0633\u0643\u064A\u0646\u0647 \u0633\u0644\u0627\u0645 \u062A\u0627\u0645\u0644 \u0635\u0641\u0627\u0621", "calm"],
  ["\u0639\u0635\u0631\u064A \u062D\u062F\u064A\u062B \u0628\u0633\u064A\u0637 \u0628\u0633\u064A\u0637\u0647 \u0645\u0648\u062F\u0631\u0646", "modern minimal"],
  ["\u0643\u0644\u0627\u0633\u064A\u0643\u064A \u0639\u062A\u064A\u0642 \u062A\u0631\u0627\u062B \u062A\u0631\u0627\u062B\u064A \u0645\u062E\u0637\u0648\u0637", "classic"],
  ["\u0641\u0627\u062A\u062D \u0641\u0627\u062A\u062D\u0647 \u0627\u0628\u064A\u0636 \u0645\u0634\u0631\u0642 \u0646\u0627\u0639\u0645", "light"],
  ["\u062F\u0627\u0643\u0646 \u0645\u0638\u0644\u0645 \u0645\u0638\u0644\u0645\u0647 \u0627\u0633\u0648\u062F \u0633\u0648\u062F\u0627\u0621 \u0642\u0627\u062A\u0645", "dark"],
  ["\u0645\u063A\u0627\u0645\u0631\u0647 \u0645\u063A\u0627\u0645\u0631\u0627\u062A \u0631\u062D\u0644\u0647 \u0633\u0641\u0631 \u0627\u0633\u062A\u0643\u0634\u0627\u0641 \u0637\u0631\u064A\u0642", "adventure"],
  ["\u0627\u062B\u0627\u0631 \u0627\u0637\u0644\u0627\u0644 \u0627\u062B\u0631\u064A \u062E\u0631\u0627\u0628 \u062F\u0645\u0627\u0631 \u0645\u062F\u0645\u0631", "ruins history"],
  ["\u0646\u0645\u0637 \u0627\u0646\u0645\u0627\u0637 \u0632\u062E\u0631\u0641\u0647 \u0632\u062E\u0627\u0631\u0641 \u0647\u0646\u062F\u0633\u064A", "pattern"]
].map(([w, t]) => [w.split(" "), t.split(" ")]);
const GEN_PHRASES = [
  [/(ال)?ذكاء (ال)?اصطناعي/, "tech scifi research"],
  [/(ال)?خيال (ال)?علمي/, "scifi"],
  [/منتصف (ال)?ليل/, "night"],
  [/تطوير (ال)?ذات/, "selfdev"]
].map(([p, t]) => [p, t.split(" ")]);
const genNorm = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647");
const GEN_SUFFIX = ["", "\u0647", "\u064A", "\u064A\u0647", "\u0627\u062A", "\u064A\u0646", "\u0648\u0646", "\u0647\u0627"];
function genForms(tok) {
  const out = /* @__PURE__ */ new Set([tok]);
  for (const pre of ["\u0648\u0628\u0627\u0644", "\u0648\u0627\u0644", "\u0628\u0627\u0644", "\u0641\u0627\u0644", "\u0643\u0627\u0644", "\u0644\u0644", "\u0627\u0644"]) if (tok.startsWith(pre) && tok.length - pre.length >= 2) out.add(tok.slice(pre.length));
  for (const f of [...out]) if (/^[وبفلك]/.test(f) && f.length >= 4) out.add(f.slice(1));
  return out;
}
function stemMatch(form, stem) {
  if (stem.length <= 3) return GEN_SUFFIX.some((suf) => form === stem + suf);
  return form.startsWith(stem) && form.length - stem.length <= 3;
}
const SCENE_TAGS = {
  clothNavy: "classic formal essay research religious minimal",
  clothBurgundy: "classic formal luxury poetry history",
  clothGreen: "classic formal history religious",
  leatherGilt: "classic luxury history religious",
  ebru: "classic poetry history essay",
  damask: "classic luxury romance poetry",
  guilloche: "formal light minimal research",
  certificate: "formal classic light history",
  pinstripe: "formal modern minimal selfdev",
  tweed: "classic essay history adventure",
  mahogany: "classic history luxury",
  moire: "formal luxury calm minimal",
  laidPaper: "formal light minimal essay calm",
  waxSeal: "classic history light romance",
  acanthus: "classic luxury poetry history",
  classicBands: "classic light novel essay",
  navyGoldRule: "formal classic minimal research",
  stoneEngraved: "classic history ruins light",
  mountains: "mountain dawn calm novel poetry",
  dunes: "desert night history religious",
  city: "city night modern crime novel",
  sea: "sea storm adventure novel",
  forest: "forest mystery horror",
  galaxy: "space night scifi",
  mosques: "mosque religious history dawn ramadan",
  oldcity: "history night religious novel",
  marble: "luxury minimal essay",
  goldMarble: "luxury classic religious selfdev",
  wood: "classic essay history",
  leather: "classic history luxury",
  tiles: "religious andalus pattern classic",
  hexagons: "modern scifi research tech",
  watercolor: "light calm poetry kids romance",
  mesh: "modern light selfdev",
  abstractWaves: "modern selfdev calm",
  velvet: "luxury romance",
  library: "classic essay history research",
  candle: "poetry night calm religious sad",
  ruins: "history ruins",
  oasis: "desert history adventure",
  snowpeaks: "snow mountain cold adventure",
  seaSunrise: "sea dawn selfdev calm",
  rainyWindow: "rain poetry sad city romance",
  goldenClouds: "dawn calm religious poetry",
  foggyRoad: "mystery horror sad",
  goldFoil: "luxury selfdev",
  artDeco: "luxury classic novel",
  smoke: "modern mystery",
  papyrus: "history classic",
  arabesque: "religious andalus classic luxury",
  grainGradient: "modern selfdev",
  stormSky: "storm rain horror war",
  lanterns: "religious night ramadan",
  aurora: "night cold scifi calm snow",
  oldPaper: "classic history essay light",
  bokeh: "luxury night selfdev romance",
  caravan: "desert history adventure",
  inkSplash: "essay modern minimal light poetry",
  radar: "security tech military",
  tacticalMap: "security war military",
  camoWood: "military war",
  camoDesert: "military war desert",
  camoDigital: "military war",
  hud: "security scifi tech",
  dossier: "security crime mystery",
  fingerprint: "crime research security",
  nightVision: "security night military",
  cyber: "security tech scifi",
  circuit: "research tech scifi",
  evidenceBoard: "crime mystery research",
  battlefield: "war fire history military",
  dna: "research science",
  network: "research tech scifi",
  blueprint: "research engineering",
  satellite: "security military",
  underwater: "sea calm mystery adventure",
  volcano: "fire horror",
  lighthouse: "sea storm night novel",
  loneTree: "sad poetry night calm",
  cave: "mystery adventure",
  earthSpace: "space scifi research",
  moonLake: "night calm poetry romance",
  skylineDawn: "city modern selfdev",
  wheatField: "dawn calm selfdev",
  blackHole: "space scifi",
  autumnForest: "autumn sad poetry forest",
  desertRoad: "desert selfdev adventure",
  newspaper: "press essay research light",
  journalPage: "research academic light essay",
  typewriter: "essay novel classic press",
  linedNotebook: "essay kids light academic",
  chalkboard: "research academic science kids",
  openBook: "essay classic novel religious academic",
  quill: "poetry classic essay history",
  graphPaper: "research academic science light",
  deskTop: "research academic essay",
  metalType: "press essay classic",
  magazineCollage: "press modern essay",
  manuscript: "religious history classic",
  graduation: "academic research selfdev",
  researchLab: "research science tech",
  damascusAlley: "history night classic city religious",
  pyramids: "history desert night ruins",
  waterfall: "forest calm adventure",
  beachSunset: "sea dawn calm romance",
  mountainLake: "mountain calm light selfdev",
  neonCity: "city night scifi tech crime",
  canyon: "desert adventure mountain",
  starTrails: "night space calm",
  castle: "history mountain novel",
  sandstorm: "desert storm adventure war",
  warplanes: "war military",
  tanks: "war military desert",
  barbedWire: "war security military",
  terminal: "tech security scifi",
  searchlights: "war security night",
  scope: "security military",
  marbleWhite: "luxury light minimal essay",
  concreteWall: "modern minimal security",
  goldBrush: "luxury modern",
  paperLayers: "sea calm modern",
  fluid: "modern romance",
  pMashrabiya: "pattern religious history",
  pGirih: "pattern religious luxury",
  pWaves: "pattern modern",
  pArches: "pattern modern religious light",
  pChevron: "pattern modern",
  pParquet: "pattern classic",
  pTerrazzo: "pattern modern light",
  pHalftone: "pattern modern",
  pStripes: "pattern modern classic",
  pPolka: "pattern kids fun",
  pZellige: "pattern andalus religious light",
  pKufi: "pattern religious",
  pScales: "pattern calm",
  pLowPoly: "pattern modern scifi",
  pPlaid: "pattern classic",
  pMemphis: "pattern kids fun light"
};
const GEN_TITLE_FONTS = {
  luxury: ["Aref Ruqaa", "Amiri", "El Messiri", "Reem Kufi", "Markazi Text", "Scheherazade New"],
  classic: ["Amiri", "Markazi Text", "El Messiri", "Aref Ruqaa", "Scheherazade New"],
  religious: ["Amiri", "Aref Ruqaa", "Scheherazade New", "Reem Kufi", "Noto Nastaliq Urdu", "Ruwudu", "Qahiri"],
  history: ["Reem Kufi", "Aref Ruqaa", "El Messiri", "Kufam", "Markazi Text"],
  horror: ["Blaka", "Blaka Ink", "Lalezar", "Rakkas", "Jomhuria"],
  mystery: ["Lalezar", "Changa", "Noto Kufi Arabic", "Zain", "Blaka"],
  security: ["Changa", "Cairo", "Noto Kufi Arabic", "Zain", "Alexandria", "Lalezar"],
  war: ["Lalezar", "Changa", "Blaka", "Noto Kufi Arabic", "Kufam"],
  scifi: ["Handjet", "Changa", "Alexandria", "Readex Pro", "Vazirmatn", "Rubik"],
  research: ["Alexandria", "Readex Pro", "IBM Plex Sans Arabic", "Vazirmatn", "Noto Sans Arabic"],
  modern: ["Cairo", "Tajawal", "Alexandria", "Zain", "Beiruti", "Almarai", "Noto Sans Arabic", "Rubik"],
  poetry: ["Aref Ruqaa Ink", "Gulzar", "Noto Nastaliq Urdu", "Ruwudu", "Amiri", "Lateef"],
  kids: ["Marhey", "Lemonada", "Playpen Sans Arabic", "Baloo Bhaijaan 2", "Reem Kufi Fun"],
  essay: ["Amiri", "Markazi Text", "Noto Naskh Arabic", "IBM Plex Sans Arabic", "Readex Pro"]
};
const GEN_EFFECTS = {
  luxury: ["gold", "goldFoil", "silver", "embossed"],
  religious: ["gold", "goldFoil", "embossed", "cinematic"],
  history: ["bronze", "gold", "extrude", "engraved"],
  horror: ["blood", "cinematic", "glitch", "engraved"],
  fire: ["fire", "bronze", "cinematic"],
  war: ["fire", "bronze", "chrome", "embossed"],
  mystery: ["cinematic", "none", "glitch"],
  security: ["chrome", "embossed", "none", "glitch"],
  scifi: ["neon", "chrome", "glow", "glass"],
  research: ["glass", "cinematic", "none", "chrome"],
  poetry: ["cinematic", "glow", "none"],
  modern: ["none", "longShadow", "gradient", "cinematic"],
  kids: ["retro", "none", "longShadow"],
  essay: ["none", "cinematic", "embossed"]
};
const GEN_FRAMES = {
  luxury: ["gold", "double", "deco"],
  classic: ["double", "gold", "line"],
  religious: ["islamic", "gold", "double"],
  andalus: ["islamic"],
  security: ["tactical", "classified", "corners"],
  war: ["hazard", "tactical"],
  crime: ["classified"],
  modern: ["line", "corners", "inset"],
  scifi: ["tactical", "corners"],
  research: ["line", "double", "corners"],
  essay: ["line", "film"],
  novel: ["line", "corners", "film"]
};
const GEN_GLOW = { horror: "#ff2a2a", scifi: "#4fd8ff", tech: "#3affb0", space: "#7aa8ff", fire: "#ff8a2a", romance: "#ff7ab0", calm: "#ffd890" };
const GEN_CATEGORY = [
  ["horror", "horror"],
  ["security", "security"],
  ["war", "security"],
  ["research", "research"],
  ["scifi", "research"],
  ["religious", "religious"],
  ["history", "history"],
  ["selfdev", "selfdev"],
  ["kids", "kids"],
  ["essay", "essay"],
  ["poetry", "poetry"],
  ["novel", "novel"]
];
const GEN_EXAMPLES = [
  "\u0631\u0648\u0627\u064A\u0629 \u0631\u0639\u0628 \u0641\u064A \u063A\u0627\u0628\u0629 \u0645\u0638\u0644\u0645\u0629",
  "\u0643\u062A\u0627\u0628 \u0641\u0642\u0647 \u0628\u0637\u0627\u0628\u0639 \u0623\u0646\u062F\u0644\u0633\u064A \u0641\u0627\u062E\u0631",
  "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u062F\u0648\u0644\u0629 \u0627\u0644\u0639\u062B\u0645\u0627\u0646\u064A\u0629",
  "\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0630\u0627\u062A \u0648\u0627\u0644\u0646\u062C\u0627\u062D \u0628\u0623\u0633\u0644\u0648\u0628 \u0639\u0635\u0631\u064A",
  "\u062F\u064A\u0648\u0627\u0646 \u0634\u0639\u0631 \u062D\u0632\u064A\u0646 \u0641\u064A \u0627\u0644\u0644\u064A\u0644",
  "\u0643\u062A\u0627\u0628 \u0627\u0633\u062A\u062E\u0628\u0627\u0631\u0627\u062A \u0648\u0639\u0645\u0644\u064A\u0627\u062A \u0633\u0631\u064A\u0629",
  "\u0628\u062D\u062B \u0639\u0644\u0645\u064A \u0639\u0646 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A",
  "\u0642\u0635\u0635 \u0623\u0637\u0641\u0627\u0644 \u0645\u0631\u062D\u0629",
  "\u0645\u063A\u0627\u0645\u0631\u0629 \u0641\u064A \u0627\u0644\u0635\u062D\u0631\u0627\u0621",
  "\u0631\u0648\u0627\u064A\u0629 \u0628\u0648\u0644\u064A\u0633\u064A\u0629 \u0641\u064A \u0627\u0644\u0645\u062F\u064A\u0646\u0629"
];
function genTags(text) {
  const t = genNorm(text);
  const tags = /* @__PURE__ */ new Set();
  for (const [re, add] of GEN_PHRASES) if (re.test(t)) add.forEach((x) => tags.add(x));
  const forms = t.split(/[^\u0621-\u064A]+/).filter(Boolean).flatMap((tok) => [...genForms(tok)]);
  for (const [stems, add] of GEN_WORDS) if (stems.some((st) => forms.some((f) => stemMatch(f, st)))) add.forEach((x) => tags.add(x));
  return tags;
}
const sceneStatsCache = /* @__PURE__ */ new Map();
function sceneStats(id) {
  if (sceneStatsCache.has(id)) return sceneStatsCache.get(id);
  const c = document.createElement("canvas");
  c.width = 40;
  c.height = 60;
  drawScenePreview(c, id);
  const d = c.getContext("2d").getImageData(0, 0, 40, 60).data;
  const band = (y0, y1) => {
    let sum = 0, sum2 = 0, n = 0, edges = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < 40; x++) {
      const i = (y * 40 + x) * 4;
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += l;
      sum2 += l * l;
      n++;
      if (x > 0) {
        const j = i - 4;
        edges += Math.abs(l - (0.2126 * d[j] + 0.7152 * d[j + 1] + 0.0722 * d[j + 2]));
      }
    }
    const mean = sum / n;
    return { lum: mean / 255, busy: (Math.sqrt(Math.max(0, sum2 / n - mean * mean)) + edges / n) / 255 };
  };
  const st = { top: band(3, 18), center: band(20, 37), bottom: band(37, 53) };
  st.lum = (st.top.lum + st.center.lum + st.bottom.lum) / 3;
  sceneStatsCache.set(id, st);
  return st;
}
function paletteTone(p) {
  const { r, g, b } = hexToRgb(p.colors[1]);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let hue = 0;
  if (mx !== mn) {
    if (mx === r) hue = (g - b) / (mx - mn) * 60;
    else if (mx === g) hue = (2 + (b - r) / (mx - mn)) * 60;
    else hue = (4 + (r - g) / (mx - mn)) * 60;
    if (hue < 0) hue += 360;
  }
  return { lum, hue, sat: mx ? (mx - mn) / mx : 0, light: (() => {
    const c = hexToRgb(p.colors[0]);
    return (c.r + c.g + c.b) / 765 > 0.55;
  })() };
}
const GEN_SETTING = /* @__PURE__ */ new Set(["desert", "sea", "city", "forest", "mountain", "snow", "night", "dawn", "rain", "storm", "fire", "autumn", "space", "mosque", "ramadan", "andalus", "ruins"]);
const GEN_WEAK = /* @__PURE__ */ new Set(["novel", "modern", "calm", "classic", "minimal"]);
const WARM_TAGS = ["desert", "fire", "autumn", "dawn", "history", "luxury", "war"];
const COLD_TAGS = ["sea", "snow", "night", "space", "scifi", "tech", "research", "security", "calm"];
function pickWeighted(items, weightOf, r) {
  const ws = items.map((it) => Math.max(0, weightOf(it)));
  const total = ws.reduce((a, b) => a + b, 0);
  if (!total) return items[Math.floor(r() * items.length)];
  let x = r() * total;
  for (let i = 0; i < items.length; i++) {
    x -= ws[i];
    if (x <= 0) return items[i];
  }
  return items[items.length - 1];
}
const pickOne = (arr, r) => arr[Math.floor(r() * arr.length)];
function poolFor(map, tags, fallback) {
  const hits = Object.keys(map).filter((k) => tags.has(k));
  if (!hits.length) return map[fallback] || [];
  return [...new Set(hits.flatMap((k) => map[k]))];
}
function fontExists(f) {
  return ARABIC_FONTS.some((x) => x.family === f);
}
function generateTemplates(description, { count = 6, seed = Date.now(), sample = "", avoid = [] } = {}) {
  const r = sceneRng(seed);
  const descTags = genTags(description);
  const tags = descTags.size ? descTags : genTags(sample);
  const hasTags = tags.size > 0;
  const wantLight = tags.has("light") && !tags.has("dark");
  const used = new Set(avoid);
  const usedFonts = /* @__PURE__ */ new Set();
  const out = [];
  const sceneScore = (sc) => {
    const st = (SCENE_TAGS[sc.id] || "").split(" ");
    let hits = 0;
    st.forEach((t) => {
      if (tags.has(t)) hits += GEN_SETTING.has(t) ? 2 : t === "light" || t === "dark" ? 0 : GEN_WEAK.has(t) ? 0.5 : 1;
    });
    let s = hasTags ? hits ? Math.pow(1 + hits * 3, 1.5) : 0.04 : 1;
    if (!tags.has("pattern") && st.includes("pattern") && hits < 2) s *= 0.35;
    if (tags.has("light")) s *= sceneStats(sc.id).lum > 0.5 ? 2 : 0.5;
    if (tags.has("dark")) s *= sceneStats(sc.id).lum < 0.35 ? 1.6 : 0.6;
    if (used.has(sc.id)) s *= 0.05;
    return s;
  };
  for (let n = 0; n < count; n++) {
    const usePalette = !tags.has("pattern") && r() < (hasTags ? 0.18 : 0.3);
    const scene = usePalette ? null : pickWeighted(SCENES, sceneScore, r);
    if (scene) used.add(scene.id);
    const sTags = scene ? new Set((SCENE_TAGS[scene.id] || "").split(" ")) : /* @__PURE__ */ new Set();
    const all = /* @__PURE__ */ new Set([...tags, ...sTags]);
    const palettes = PALETTES.filter((p) => {
      const t = paletteTone(p);
      return wantLight ? t.light : !t.light;
    });
    const warm = WARM_TAGS.some((t) => all.has(t)), cold = COLD_TAGS.some((t) => all.has(t));
    const palette = pickWeighted(palettes.length ? palettes : PALETTES, (p) => {
      const t = paletteTone(p);
      let w = 1;
      const isWarm = t.hue < 60 || t.hue > 330, isCold = t.hue > 170 && t.hue < 280;
      if (warm && isWarm) w += 2;
      if (cold && isCold) w += 2;
      if (all.has("horror") && (t.hue < 15 || t.hue > 340) && t.sat > 0.4) w += 3;
      if ((all.has("religious") || all.has("andalus")) && t.hue > 90 && t.hue < 180) w += 2;
      if (all.has("tech") && t.hue > 100 && t.hue < 190) w += 2;
      return w;
    }, r);
    const stats = scene ? sceneStats(scene.id) : null;
    const dim = scene ? all.has("light") ? 0 : 0.05 + r() * 0.2 : 0;
    const bands = ["top", "center", "bottom"];
    let zone;
    if (stats) {
      const ranked = [...bands].sort((a, b) => stats[a].busy - stats[b].busy);
      zone = r() < 0.65 ? ranked[0] : ranked[1];
    } else zone = pickWeighted(bands, (b) => b === "top" ? 3 : b === "center" ? 2 : 1, r);
    const area = stats ? stats[zone] : { lum: paletteTone(palette).light ? 0.8 : 0.15, busy: 0.02 };
    const areaLum = area.lum * (1 - dim);
    const darkText = areaLum > 0.55;
    const busy = area.busy > 0.11;
    let titlePool = poolFor(GEN_TITLE_FONTS, all, "modern").filter(fontExists);
    const fresh = titlePool.filter((f) => !usedFonts.has(f));
    const titleFont = pickOne(fresh.length ? fresh : titlePool, r);
    usedFonts.add(titleFont);
    const cat = getFontMeta(titleFont)?.category;
    const subPool = cat === "calligraphy" || cat === "naskh" ? ["Amiri", "Tajawal", "Noto Naskh Arabic", "Markazi Text"] : cat === "hand" ? ["Tajawal", "Playpen Sans Arabic", "Almarai"] : ["Tajawal", "Readex Pro", "IBM Plex Sans Arabic", "Almarai", "Noto Sans Arabic"];
    const subFont = pickOne(subPool.filter(fontExists), r);
    const lightCols = ["#fff6e6", "#f6e6c8", "#ffffff", "#f0dfb5", "#eaf2ff"];
    const darkCols = ["#1a1206", "#14202a", "#2a0f0a", "#111111", "#1a2a3a"];
    let color = darkText ? pickOne(darkCols, r) : pickOne(lightCols, r);
    let effects = poolFor(GEN_EFFECTS, all, "modern");
    if (darkText) effects = ["none", "none", "extrude", "embossed", "retro"];
    const effect = pickOne(effects, r);
    const glowColor = Object.keys(GEN_GLOW).find((k) => all.has(k)) ? GEN_GLOW[Object.keys(GEN_GLOW).find((k) => all.has(k))] : "#ffd890";
    if (effect === "neon") color = "#ffffff";
    const accent = palette.colors[1];
    const len = String(sample || "\u0627\u0644\u0639\u0646\u0648\u0627\u0646").replace(/\s+/g, " ").trim().length;
    const fontScale = cat === "calligraphy" || cat === "naskh" ? 1.15 : 1;
    const size = Math.round(Math.max(110, Math.min(175, 190 - len * 3)) * fontScale);
    const y = zone === "top" ? 110 + Math.round(r() * 60) : zone === "center" ? 520 + Math.round(r() * 80) : 980 + Math.round(r() * 60);
    const title = { font: titleFont, weight: closestWeight(titleFont, 900), size, color, effect, y, shadow: !darkText, letterSpacing: 0 };
    if (effect === "glow" || effect === "neon") title.glowColor = glowColor;
    if (effect === "extrude" || effect === "retro" || effect === "gradient") title.color2 = darkText ? "#c9a04a" : accent;
    if (busy || r() < 0.22) {
      const opts = darkText ? ["box", "plaque", "torn"] : busy ? ["fade", "glass", "bars", "plaque"] : ["ornament", "corners", "ribbon", "frame", "plaque", "fade"];
      const bg = pickOne(opts, r);
      const base = darkText ? "#f4ecdc" : scene ? "#0b0a09" : palette.colors[2];
      Object.assign(title, { bg, bgColor: bg === "ribbon" ? accent : base, bgStroke: darkText ? "#1a1206" : "#d4af6a", bgOpacity: bg === "glass" ? 0.6 : 0.88, bgPadding: 26, bgRadius: 6 });
    } else if (area.busy > 0.08) {
      Object.assign(title, { ring: true, ringStyle: "soft", ringColor: darkText ? "#ffffff" : "#000000", ringWidth: 6 });
    }
    const subtitle = { font: subFont, weight: 400, size: 42, color: darkText ? "#1a1206" : "#e8dcc4", y: zone === "bottom" ? 1365 : 1340, shadow: !darkText };
    const layers = {};
    if (r() < 0.75) layers.grain = +(0.12 + r() * 0.15).toFixed(2);
    if (!darkText && r() < 0.5) layers.vignette = 0.4;
    const L = (tag, id, v) => {
      if (all.has(tag) && r() < 0.75) layers[id] = v;
    };
    L("rain", "rain", 0.35);
    L("snow", "snow", 0.45);
    L("fire", "embers", 0.4);
    L("war", "embers", 0.3);
    L("desert", "dust", 0.35);
    L("night", "stars", 0.3);
    L("space", "stars", 0.35);
    L("horror", "scratches", 0.25);
    L("horror", "groundfog", 0.35);
    L("mystery", "smoke", 0.3);
    L("luxury", "sparkles", 0.25);
    L("dawn", "flare", 0.3);
    L("scifi", "scanlines", 0.15);
    if (!scene) {
      const tex = all.has("classic") || all.has("history") ? "oldpaper" : all.has("religious") ? "islamic" : all.has("security") || all.has("war") ? "topo" : all.has("horror") ? "grunge" : all.has("luxury") ? "bokeh" : all.has("modern") ? "halftone" : "rays";
      layers[tex] = 0.35;
    }
    let frame;
    const framePool = poolFor(GEN_FRAMES, all, "");
    if (framePool.length && r() < 0.35) frame = { style: pickOne(framePool, r), color: darkText ? "#1a1206" : pickOne(["#d4af6a", color, "#e8dcc4"], r), color2: "#111111", width: 4, margin: 34, opacity: 0.9 };
    if (frame && frame.style === "hazard") frame.color = "#e8c21a";
    if (frame && frame.style === "classified") Object.assign(frame, { color: "#b31414", color2: "#f5efe2", margin: 0 });
    if (frame && frame.style === "film") Object.assign(frame, { color: "#efe6d4", color2: "#0d0b0a", margin: 0 });
    const category = (GEN_CATEGORY.find(([t]) => all.has(t)) || [null, "novel"])[1];
    out.push({
      id: `gen-${seed}-${n}`,
      category,
      name: scene ? scene.label : palette.name,
      sample: sample || "\u0627\u0644\u0639\u0646\u0648\u0627\u0646",
      paletteId: palette.id,
      background: scene ? { scene: scene.id, dim: +dim.toFixed(2) } : void 0,
      title,
      subtitle,
      layers,
      frame,
      textAboveLayers: true,
      generated: true
    });
  }
  return out;
}
const MY_TPL_KEY = "cover.myTemplates";
function loadMyTemplates() {
  try {
    const v = JSON.parse(localStorage.getItem(MY_TPL_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function storeMyTemplates(list) {
  try {
    localStorage.setItem(MY_TPL_KEY, JSON.stringify(list.slice(0, 60)));
    return true;
  } catch {
    return false;
  }
}
function templateFromDoc(doc, name) {
  const style = (t, keepText) => {
    if (!t) return void 0;
    const { text, x, ...rest } = t;
    return keepText ? { ...rest, text } : rest;
  };
  const layers = {};
  Object.entries(doc.layers || {}).forEach(([k, v]) => {
    if (v?.enabled) layers[k] = v.opacity;
  });
  const bg = doc.background;
  const tpl = {
    id: `my-${Date.now()}`,
    category: "mine",
    name: name || "\u0642\u0627\u0644\u0628\u064A",
    sample: String(doc.texts.title?.text || "\u0627\u0644\u0639\u0646\u0648\u0627\u0646"),
    paletteId: doc.paletteId,
    customPalette: doc.paletteId === "custom" ? doc.customPalette : void 0,
    background: bg?.scene ? { scene: bg.scene, dim: bg.dim, paletteMix: bg.paletteMix, blend: bg.blend, hue: bg.hue, sat: bg.sat, bright: bg.bright } : void 0,
    title: style(doc.texts.title),
    subtitle: style(doc.texts.subtitle),
    layers,
    frame: doc.frame && doc.frame.style && doc.frame.style !== "none" ? { ...doc.frame, fromTemplate: void 0 } : void 0,
    shapes: (doc.shapes || []).map(({ id, fromTemplate, ...s }) => s),
    textAboveLayers: !!doc.textAboveLayers,
    grade: doc.grade?.preset && doc.grade.preset !== "none" ? doc.grade.preset : void 0,
    gradeAmount: doc.grade?.amount
  };
  ["tag", "publisher", "date"].forEach((k) => {
    if (doc.texts[k]?.visible) tpl[k] = style(doc.texts[k], true);
  });
  return tpl;
}
function Carousel({ items, index, onIndex, renderItem, getKey, onActivate, cardWidth = 118, cardHeight = 177, caption }) {
  const n = items.length;
  const drag = useRef(null);
  const [dx, setDx] = useState(0);
  if (!n) return null;
  const i0 = (index % n + n) % n;
  const go = (d) => onIndex(((i0 + d) % n + n) % n, d);
  const offsets = n >= 5 ? [-2, -1, 0, 1, 2] : n === 4 ? [-1, 0, 1, 2] : n === 3 ? [-1, 0, 1] : n === 2 ? [0, 1] : [0];
  const step = cardWidth * 0.78;
  const onDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, moved: false };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x, my = e.clientY - d.y;
    if (!d.on) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) {
        drag.current = null;
        return;
      }
      if (Math.abs(mx) < 8) return;
      d.on = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (err) {
      }
    }
    d.moved = true;
    setDx(mx);
  };
  const onUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.on) return;
    e.preventDefault();
    const moved = dx;
    setDx(0);
    if (Math.abs(moved) > 28) {
      const steps = Math.max(1, Math.min(3, Math.round(Math.abs(moved) / step)));
      go(moved > 0 ? steps : -steps);
    }
    const stop = (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    window.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0);
  };
  return /* @__PURE__ */ React.createElement("div", { className: "select-none" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "relative overflow-hidden",
      style: { height: cardHeight + 14, touchAction: "pan-y", perspective: "900px" },
      onPointerDown: onDown,
      onPointerMove: onMove,
      onPointerUp: onUp,
      onPointerCancel: () => {
        drag.current = null;
        setDx(0);
      }
    },
    offsets.map((d) => {
      const i = ((i0 + d) % n + n) % n;
      const item = items[i];
      const a = Math.abs(d);
      const shift = -d * step + dx;
      const scale = d === 0 ? 1 : a === 1 ? 0.8 : 0.66;
      return /* @__PURE__ */ React.createElement(
        "div",
        {
          key: getKey(item),
          role: "button",
          tabIndex: -1,
          onClick: () => d === 0 ? onActivate?.(item, i) : go(d),
          className: "absolute cursor-pointer overflow-hidden rounded-xl border bg-ink-900",
          style: {
            width: cardWidth,
            height: cardHeight,
            top: 6,
            left: "50%",
            marginLeft: -cardWidth / 2,
            transform: `translateX(${shift}px) scale(${scale}) rotateY(${d * 22}deg)`,
            opacity: a === 0 ? 1 : a === 1 ? 0.72 : 0.3,
            zIndex: 10 - a,
            transition: dx ? "none" : "transform .32s cubic-bezier(.2,.8,.2,1), opacity .32s",
            borderColor: d === 0 ? "#d4af6a" : "rgba(255,255,255,.1)",
            boxShadow: d === 0 ? "0 10px 30px rgba(0,0,0,.55), 0 0 0 2px rgba(212,175,106,.25)" : "none"
          }
        },
        renderItem(item, d === 0)
      );
    }),
    n > 1 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => go(-1), "aria-label": "\u0627\u0644\u0633\u0627\u0628\u0642", style: { right: 0, zIndex: 20 }, className: "absolute top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-ink-950 text-stone-200" }, "\u203A"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => go(1), "aria-label": "\u0627\u0644\u062A\u0627\u0644\u064A", style: { left: 0, zIndex: 20 }, className: "absolute top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-ink-950 text-stone-200" }, "\u2039"))
  ), /* @__PURE__ */ React.createElement("div", { className: "mt-1 flex items-center justify-between gap-2 text-[11.5px]" }, /* @__PURE__ */ React.createElement("span", { className: "min-w-0 truncate text-stone-200" }, caption ? caption(items[i0], i0) : ""), /* @__PURE__ */ React.createElement("span", { className: "shrink-0 tabular-nums text-stone-500", dir: "ltr" }, i0 + 1, " / ", n)));
}
function ChipStrip({ items, value, onChange }) {
  return /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex gap-1.5 overflow-x-auto pb-1" }, items.map((t) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: t.id,
      type: "button",
      onClick: () => onChange(t.id),
      className: `shrink-0 rounded-full px-3 py-1 text-[12px] transition ${value === t.id ? "bg-gold-400 font-bold text-ink-950" : "border border-white/10 bg-ink-900 text-stone-400"}`
    },
    t.label
  )));
}
const GOLD_CSS = "linear-gradient(180deg,#fff4c8 0%,#e6c46a 30%,#9c7426 50%,#f2d47c 62%,#b8892f 85%,#76531a 100%)";
function TplScene({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) drawScenePreview(ref.current, id);
  }, [id]);
  return /* @__PURE__ */ React.createElement("canvas", { ref, width: 90, height: 135, className: "pointer-events-none absolute inset-0 h-full w-full" });
}
function bgStyle(t) {
  switch (t.bg) {
    case "bars":
    case "box":
      return { background: t.bgColor, padding: "1px 6px", borderRadius: t.bgRadius || 0, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" };
    case "plaque":
      return { background: t.bgColor, padding: "2px 10px", borderRadius: 6, border: `1px solid ${t.bgStroke}` };
    case "pill":
      return { border: `1px solid ${t.bgStroke}`, padding: "1px 10px", borderRadius: 999 };
    case "halo":
      return { textShadow: `0 0 14px ${t.bgColor}` };
    default:
      return {};
  }
}
function titleStyle(t) {
  const base = { fontFamily: `"${t.font}"`, fontWeight: t.weight, lineHeight: 1.25 };
  switch (t.effect) {
    case "gold":
      return { ...base, backgroundImage: GOLD_CSS, WebkitBackgroundClip: "text", color: "transparent" };
    case "gradient":
      return { ...base, backgroundImage: `linear-gradient(180deg,${t.color},${t.color2})`, WebkitBackgroundClip: "text", color: "transparent" };
    case "glow":
      return { ...base, color: t.color, textShadow: `0 0 10px ${t.glowColor}, 0 0 22px ${t.glowColor}` };
    case "outline":
      return { ...base, color: t.color, WebkitTextStroke: `${Math.max(1, t.strokeWidth / 5)}px ${t.strokeColor}`, paintOrder: "stroke fill" };
    case "engraved":
      return { ...base, color: t.color, textShadow: "0 1px 0 rgba(255,255,255,.3), 0 -1px 1px rgba(0,0,0,.8)" };
    default:
      return { ...base, color: t.color, textShadow: "0 2px 8px rgba(0,0,0,.8)" };
  }
}
function TemplateCard({ tpl, active, onApply }) {
  const palette = tpl.customPalette ? tpl.customPalette : getPalette(tpl.paletteId);
  const category = tpl.category === "mine" ? "\u0642\u0648\u0627\u0644\u0628\u064A" : TEMPLATE_CATEGORIES.find((c) => c.id === tpl.category)?.label;
  const sample = String(tpl.sample || "\u0627\u0644\u0639\u0646\u0648\u0627\u0646");
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => onApply(tpl),
      className: `group w-full overflow-hidden rounded-xl border text-right transition ${active ? "border-gold-400 ring-2 ring-gold-400/30" : "border-white/10 hover:border-gold-500/50"}`
    },
    /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "relative flex aspect-[2/3] flex-col items-center justify-between overflow-hidden px-2 py-4 text-center",
        style: { background: paletteToCss(palette), boxShadow: "inset 0 0 50px rgba(0,0,0,.6)" }
      },
      tpl.background?.scene && /* @__PURE__ */ React.createElement(TplScene, { id: tpl.background.scene }),
      tpl.background?.scene && tpl.background.dim > 0 && /* @__PURE__ */ React.createElement("div", { className: "pointer-events-none absolute inset-0", style: { background: `rgba(0,0,0,${tpl.background.dim})` } }),
      tpl.layers?.frame && /* @__PURE__ */ React.createElement("div", { className: "pointer-events-none absolute inset-2 rounded-sm border border-gold-400/60" }),
      tpl.layers?.thinframe && /* @__PURE__ */ React.createElement("div", { className: "pointer-events-none absolute inset-2 border border-white/50" }),
      tpl.frame && tpl.frame.style !== "none" && /* @__PURE__ */ React.createElement("div", { className: "pointer-events-none absolute inset-2", style: { border: `1px solid ${tpl.frame.color}` } }),
      tpl.layers?.torn && /* @__PURE__ */ React.createElement("div", { className: "pointer-events-none absolute inset-0", style: { boxShadow: "inset 0 0 0 5px #0a0908, inset 0 0 18px 8px rgba(0,0,0,.9)" } }),
      tpl.imageStyle?.backdrop?.shape === "mihrab" && /* @__PURE__ */ React.createElement("div", { className: "pointer-events-none absolute bottom-0 left-1/2 h-[55%] w-[55%] -translate-x-1/2 rounded-t-[50%] opacity-80", style: { background: `linear-gradient(${tpl.imageStyle.backdrop.color}, transparent)` } }),
      tpl.tag?.visible && /* @__PURE__ */ React.createElement("div", { className: "absolute right-2 top-2 bg-stone-300 px-1.5 text-[8px] font-bold text-stone-900" }, tpl.tag.text || "\u0645\u0642\u0627\u0644"),
      /* @__PURE__ */ React.createElement(
        "div",
        {
          className: "relative z-10 whitespace-pre-line text-[20px]",
          style: { marginTop: tpl.generated ? `${Math.max(0, Math.min(62, (tpl.title.y || 0) / 1500 * 100 - 8))}%` : 0 }
        },
        /* @__PURE__ */ React.createElement("span", { style: { ...titleStyle({ color: "#fff", color2: "#fff", glowColor: "#fff", strokeColor: "#000", strokeWidth: 5, ...tpl.title }), ...bgStyle(tpl.title) } }, tpl.title.secondColor ? /* @__PURE__ */ React.createElement(React.Fragment, null, sample.split("\n")[0], "\n", /* @__PURE__ */ React.createElement("span", { style: { color: tpl.title.secondColor } }, sample.split("\n")[1])) : sample)
      ),
      /* @__PURE__ */ React.createElement("div", { className: "relative z-10 text-[9px] opacity-80", style: { fontFamily: `"${tpl.subtitle.font}"`, color: tpl.subtitle.color } }, "\u0627\u0633\u0645 \u0627\u0644\u0645\u0624\u0644\u0641")
    ),
    /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2 bg-ink-900 px-2.5 py-2" }, /* @__PURE__ */ React.createElement("span", { className: "truncate text-[12px] text-stone-200" }, tpl.name), /* @__PURE__ */ React.createElement("span", { className: "shrink-0 text-[10px] text-stone-500" }, category))
  );
}
function useTemplateFonts(list) {
  const [, setTick] = useState(0);
  const key = list.map((t) => `${t.title?.font}|${t.subtitle?.font}`).join(",");
  useEffect(() => {
    let alive = true;
    const fonts = new Set(list.flatMap((t) => [t.title?.font, t.subtitle?.font]).filter(Boolean));
    fonts.forEach((f) => loadGoogleFont(f).then(() => alive && setTick((n) => n + 1)).catch(() => {
    }));
    return () => {
      alive = false;
    };
  }, [key]);
}
function TemplateGenerator({ onApplyTemplate, activeTemplateId, sample, onSave }) {
  const [desc, setDesc] = useState("");
  const [results, setResults] = useState([]);
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState({});
  useTemplateFonts(results);
  const tags = genTags(desc);
  const generate = (more) => {
    const avoid = more ? results.map((t) => t.background?.scene).filter(Boolean) : [];
    const list = generateTemplates(desc, { count: 6, seed: Date.now() + round * 7919, sample, avoid });
    setResults(list);
    setRound((n) => n + 1);
    setSaved({});
  };
  return /* @__PURE__ */ React.createElement(Section, { title: "\u0645\u0648\u0644\u0651\u062F \u0627\u0644\u0642\u0648\u0627\u0644\u0628", hint: "\u0627\u0643\u062A\u0628 \u0648\u0635\u0641\u0627\u064B \u0644\u0643\u062A\u0627\u0628\u0643 \u0628\u0643\u0644\u0645\u0627\u062A\u0643\u060C \u0648\u064A\u0631\u0643\u0651\u0628 \u0644\u0643 \u0627\u0644\u0645\u0648\u0644\u0651\u062F \u0642\u0648\u0627\u0644\u0628 \u062C\u062F\u064A\u062F\u0629 \u0645\u0646 \u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A \u0648\u0627\u0644\u062E\u0637\u0648\u0637 \u0648\u0627\u0644\u0645\u0624\u062B\u0631\u0627\u062A. \u0643\u0644 \u0636\u063A\u0637\u0629 \u062A\u0639\u0637\u064A \u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A \u0645\u062E\u062A\u0644\u0641\u0629." }, /* @__PURE__ */ React.createElement(
    "textarea",
    {
      rows: 2,
      value: desc,
      onChange: (e) => setDesc(e.target.value),
      placeholder: "\u0645\u062B\u0627\u0644: \u0631\u0648\u0627\u064A\u0629 \u0631\u0639\u0628 \u0641\u064A \u063A\u0627\u0628\u0629 \u0645\u0638\u0644\u0645\u0629\u060C \u0623\u0648 \u0643\u062A\u0627\u0628 \u0641\u0642\u0647 \u0628\u0637\u0627\u0628\u0639 \u0623\u0646\u062F\u0644\u0633\u064A \u0641\u0627\u062E\u0631",
      className: "w-full resize-none rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-base leading-relaxed text-stone-100 outline-none transition focus:border-gold-500/60"
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-1.5" }, GEN_EXAMPLES.map((ex) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: ex,
      type: "button",
      onClick: () => setDesc(ex),
      className: "rounded-full border border-white/10 bg-ink-900 px-2.5 py-1 text-[11px] text-stone-400 transition hover:text-stone-200"
    },
    ex
  ))), desc.trim() && /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-stone-500" }, tags.size ? `\u0641\u0647\u0645 \u0627\u0644\u0645\u0648\u0644\u0651\u062F ${tags.size} \u0635\u0641\u0627\u062A \u0645\u0646 \u0648\u0635\u0641\u0643.` : "\u0644\u0645 \u064A\u062A\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0648\u0644\u0651\u062F \u0639\u0644\u0649 \u0643\u0644\u0645\u0627\u062A \u0648\u0635\u0641\u0643\u060C \u0641\u0633\u064A\u0642\u062A\u0631\u062D \u062A\u0635\u0627\u0645\u064A\u0645 \u0645\u062A\u0646\u0648\u0639\u0629. \u062C\u0631\u0651\u0628 \u0643\u0644\u0645\u0627\u062A \u0645\u062B\u0644: \u0631\u0639\u0628\u060C \u062A\u0627\u0631\u064A\u062E\u060C \u0641\u0627\u062E\u0631\u060C \u0635\u062D\u0631\u0627\u0621\u060C \u0644\u064A\u0644."), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(Button, { variant: "primary", onClick: () => generate(false) }, "\u2726 \u0648\u0644\u0651\u062F \u0627\u0644\u0642\u0648\u0627\u0644\u0628"), /* @__PURE__ */ React.createElement(Button, { onClick: () => generate(true), disabled: !results.length }, "\u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A \u0623\u062E\u0631\u0649")), results.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-3" }, results.map((tpl) => /* @__PURE__ */ React.createElement("div", { key: tpl.id, className: "space-y-2" }, /* @__PURE__ */ React.createElement(TemplateCard, { tpl, active: activeTemplateId === tpl.id, onApply: onApplyTemplate }), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      disabled: !!saved[tpl.id],
      onClick: () => {
        if (onSave({ ...tpl, id: `my-${Date.now()}`, category: "mine", generated: true, name: desc.trim().slice(0, 30) || tpl.name })) setSaved((m) => ({ ...m, [tpl.id]: true }));
      },
      className: "w-full rounded-lg border border-white/10 bg-ink-900 py-1.5 text-[11.5px] text-stone-300 transition hover:text-gold-200 disabled:opacity-50"
    },
    saved[tpl.id] ? "\u062D\u064F\u0641\u0638 \u0641\u064A \u0642\u0648\u0627\u0644\u0628\u064A" : "\u0627\u062D\u0641\u0638 \u0641\u064A \u0642\u0648\u0627\u0644\u0628\u064A"
  )))));
}
function TemplatesTab({ onApplyTemplate, activeTemplateId, sample = "", getDoc, onNotify }) {
  const [cat, setCat] = useState("all");
  const [mine, setMine] = useState(loadMyTemplates);
  const saveMine = (tpl) => {
    const next = [tpl, ...mine];
    if (!storeMyTemplates(next)) {
      onNotify?.("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062D\u0641\u0638: \u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0641\u064A \u0627\u0644\u062C\u0647\u0627\u0632 \u0645\u0645\u062A\u0644\u0626\u0629", "error");
      return false;
    }
    setMine(next);
    onNotify?.("\u062D\u064F\u0641\u0638 \u0627\u0644\u0642\u0627\u0644\u0628 \u0641\u064A \xAB\u0642\u0648\u0627\u0644\u0628\u064A\xBB");
    return true;
  };
  const removeMine = (id) => {
    const next = mine.filter((t) => t.id !== id);
    storeMyTemplates(next);
    setMine(next);
  };
  const withSample = (t) => ({ ...t, sample: t.category === "mine" && sample ? sample : t.sample });
  const list = cat === "mine" ? mine.map(withSample) : cat === "all" ? TEMPLATES : TEMPLATES.filter((t) => t.category === cat);
  useTemplateFonts(list);
  const cats = [...mine.length ? [{ id: "mine", label: `\u0642\u0648\u0627\u0644\u0628\u064A (${mine.length})` }] : [], ...TEMPLATE_CATEGORIES];
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(TemplateGenerator, { onApplyTemplate, activeTemplateId, sample, onSave: saveMine }), /* @__PURE__ */ React.createElement(Section, { title: "\u0627\u0644\u0642\u0648\u0627\u0644\u0628 \u0627\u0644\u062C\u0627\u0647\u0632\u0629", hint: "\u0646\u0642\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u062A\u0636\u0628\u0637 \u0627\u0644\u062E\u0637\u0648\u0637 \u0648\u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0648\u0627\u0644\u0637\u0628\u0642\u0627\u062A \u2014 \u0646\u0635\u0648\u0635\u0643 \u0648\u0635\u0648\u0631\u0643 \u062A\u0628\u0642\u0649 \u0643\u0645\u0627 \u0647\u064A\u060C \u0648\u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0628\u0632\u0631 \u21B6" }, getDoc && /* @__PURE__ */ React.createElement(Button, { onClick: () => saveMine(templateFromDoc(getDoc(), (getDoc().texts.title?.text || "\u0642\u0627\u0644\u0628\u064A").split("\n")[0].slice(0, 30))), className: "w-full" }, "\uFF0B \u0627\u062D\u0641\u0638 \u062A\u0635\u0645\u064A\u0645\u064A \u0627\u0644\u062D\u0627\u0644\u064A \u0643\u0642\u0627\u0644\u0628"), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-1.5" }, cats.map((c) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: c.id,
      type: "button",
      onClick: () => setCat(c.id),
      className: `rounded-full px-3 py-1 text-[12px] transition ${cat === c.id ? "bg-gold-400 font-bold text-ink-950" : "border border-white/10 bg-ink-900 text-stone-400 hover:text-stone-200"}`
    },
    c.label
  ))), cat === "mine" && /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-stone-500" }, "\u0627\u0644\u0642\u0648\u0627\u0644\u0628 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u062A\u0628\u0642\u0649 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632. \u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u0631\u0641\u0648\u0639\u0629 \u0644\u0627 \u062A\u064F\u062D\u0641\u0638 \u062F\u0627\u062E\u0644 \u0627\u0644\u0642\u0627\u0644\u0628\u060C \u0628\u0644 \u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A \u0627\u0644\u062C\u0627\u0647\u0632\u0629 \u0648\u0627\u0644\u0623\u0646\u0645\u0627\u0637 \u0641\u0642\u0637."), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-3" }, list.map((tpl) => /* @__PURE__ */ React.createElement("div", { key: tpl.id, className: "space-y-2" }, /* @__PURE__ */ React.createElement(TemplateCard, { tpl, active: activeTemplateId === tpl.id, onApply: onApplyTemplate }), cat === "mine" && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => removeMine(tpl.id),
      className: "w-full rounded-lg border border-red-900/50 bg-red-950/30 py-1.5 text-[11.5px] text-red-300"
    },
    "\u062D\u0630\u0641 \u0645\u0646 \u0642\u0648\u0627\u0644\u0628\u064A"
  ))))));
}
const TEXT_SLOTS = [
  { id: "title", label: "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0643\u062A\u0627\u0628", hint: "\u062E\u0637 \u0632\u062E\u0631\u0641\u064A \u0641\u062E\u0645: \u0639\u0627\u0631\u0641 \u0631\u0642\u0639\u0629\u060C \u0623\u0645\u064A\u0631\u064A\u060C \u0631\u064A\u0645 \u0643\u0648\u0641\u064A" },
  { id: "subtitle", label: "\u0627\u0644\u0646\u0635 \u0627\u0644\u0641\u0631\u0639\u064A / \u0627\u0644\u0645\u0624\u0644\u0641", hint: "\u062E\u0637 \u062D\u062F\u064A\u062B: \u062A\u062C\u0648\u0627\u0644\u060C \u0627\u0644\u0642\u0627\u0647\u0631\u0629\u060C \u0627\u0644\u0645\u0631\u0627\u0639\u064A" },
  { id: "tag", label: "\u0648\u0633\u0645 \u0635\u063A\u064A\u0631", hint: "\u0645\u062B\u0644: \u0645\u0642\u0627\u0644\u060C \u0631\u0648\u0627\u064A\u0629\u060C \u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0623\u0648\u0644 \u2014 \u064A\u0648\u0636\u0639 \u0641\u064A \u0632\u0627\u0648\u064A\u0629 \u0627\u0644\u063A\u0644\u0627\u0641" },
  { id: "publisher", label: "\u062F\u0627\u0631 \u0627\u0644\u0646\u0634\u0631", hint: "\u0623\u0633\u0641\u0644 \u0627\u0644\u063A\u0644\u0627\u0641 \u2014 \u064A\u0645\u0643\u0646 \u0625\u0636\u0627\u0641\u0629 \u0633\u0637\u0631 \u0644\u0627\u062A\u064A\u0646\u064A \u0645\u062A\u0628\u0627\u0639\u062F \u0627\u0644\u0623\u062D\u0631\u0641" },
  { id: "date", label: "\u0627\u0644\u062A\u0627\u0631\u064A\u062E", hint: "\u0627\u0644\u0634\u0647\u0631 \u0648\u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u0647\u062C\u0631\u064A\u0629 \u2014 \u0632\u0627\u0648\u064A\u0629 \u0627\u0644\u063A\u0644\u0627\u0641 \u0627\u0644\u0633\u0641\u0644\u064A\u0629" }
];
function ChipGroup({ items, value, onChange, cols = 3 }) {
  return /* @__PURE__ */ React.createElement("div", { className: `grid gap-1.5 ${cols === 4 ? "grid-cols-4" : "grid-cols-3"}` }, items.map((it) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: it.id,
      type: "button",
      onClick: () => onChange(it.id),
      className: `rounded-lg px-1.5 py-2 text-[11.5px] transition ${value === it.id ? "bg-gold-400 font-bold text-ink-950" : "bg-ink-800 text-stone-400 hover:text-stone-200"}`
    },
    it.label
  )));
}
function EffectTile({ t, effect, label, active, onPick, sample }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = 150 * dpr;
    c.height = 64 * dpr;
    const draw = () => {
      try {
        paintEffectPreview(c, { ...t, effect }, sample);
      } catch (e) {
      }
    };
    draw();
    let alive = true;
    document.fonts?.load?.(`${t.weight || 700} 40px "${t.font}"`).then(() => alive && draw()).catch(() => {
    });
    return () => {
      alive = false;
    };
  }, [t.font, t.weight, t.color, t.color2, t.glowColor, t.strokeColor, t.strokeWidth, t.shadow, t.ring, t.ringColor, t.ringWidth, t.ring2, t.ring2Color, t.ring2Width, t.ringStyle, effect, sample]);
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => onPick(effect),
      className: `overflow-hidden rounded-xl border text-center transition ${active ? "border-gold-400 ring-2 ring-gold-400/30" : "border-white/10 hover:border-white/25"}`
    },
    /* @__PURE__ */ React.createElement("canvas", { ref, className: "block h-16 w-full", style: { background: "radial-gradient(circle at 50% 40%, #2b2119, #0b0907)" } }),
    /* @__PURE__ */ React.createElement("span", { className: `block py-1 text-[11px] ${active ? "bg-gold-400/15 text-gold-200" : "bg-ink-900 text-stone-400"}` }, label)
  );
}
function EffectGallery({ value, onPick }) {
  const current = TEXT_EFFECTS.find((e) => e.id === value.effect);
  const [group, setGroup] = useState(current?.group || "metal");
  const sample = (String(value.text || "\u0627\u0644\u0639\u0646\u0648\u0627\u0646").split(/\s+/)[0] || "\u0627\u0644\u0639\u0646\u0648\u0627\u0646").slice(0, 9);
  return /* @__PURE__ */ React.createElement("div", { className: "space-y-2" }, /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex gap-1.5 overflow-x-auto pb-0.5" }, EFFECT_GROUPS.map((g) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: g.id,
      type: "button",
      onClick: () => setGroup(g.id),
      className: `shrink-0 rounded-full px-3 py-1 text-[11.5px] ${group === g.id ? "bg-gold-400 font-bold text-ink-950" : "bg-ink-900 text-stone-400"}`
    },
    g.label
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, TEXT_EFFECTS.filter((e) => e.group === group).map((e) => /* @__PURE__ */ React.createElement(EffectTile, { key: e.id, t: value, effect: e.id, label: e.label, active: value.effect === e.id, onPick, sample }))));
}
function TextBlockEditor({ slot, value, onChange, onSelect, open, onToggleOpen, focusSignal }) {
  const id = slot.id;
  const font = getFontMeta(value.font);
  const weightOptions = (font?.weights || [400]).map((w) => ({ value: String(w), label: WEIGHT_LABELS[w] || w }));
  const set = (patch) => onChange(id, patch);
  const visible = value.visible !== false;
  const boxRef = useRef(null);
  const textRef = useRef(null);
  useEffect(() => {
    if (!focusSignal || !open) return;
    boxRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const t = setTimeout(() => {
      textRef.current?.focus();
      textRef.current?.select();
    }, 250);
    return () => clearTimeout(t);
  }, [focusSignal, open]);
  return /* @__PURE__ */ React.createElement("section", { ref: boxRef, className: `scroll-mt-4 rounded-2xl border bg-ink-800/70 ${open ? "border-gold-500/30" : "border-white/5"}` }, /* @__PURE__ */ React.createElement("header", { className: "flex items-center justify-between gap-2 p-3" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onToggleOpen, className: "flex min-w-0 flex-1 items-center gap-2 text-right" }, /* @__PURE__ */ React.createElement("span", { className: `text-[10px] text-stone-500 transition ${open ? "rotate-90" : ""}` }, "\u25C0"), /* @__PURE__ */ React.createElement("span", { className: "min-w-0" }, /* @__PURE__ */ React.createElement("span", { className: `block text-[13px] font-bold ${visible ? "text-gold-300" : "text-stone-500"}` }, slot.label), /* @__PURE__ */ React.createElement("span", { className: "block truncate text-[11px] text-stone-500" }, value.text.replace(/\n/g, " \xB7 ") || "\u2014"))), /* @__PURE__ */ React.createElement(Toggle, { checked: visible, onChange: (v) => set({ visible: v }), small: true })), open && /* @__PURE__ */ React.createElement("div", { className: "space-y-4 border-t border-white/5 p-4" }, /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-stone-500" }, slot.hint), /* @__PURE__ */ React.createElement(
    TextAreaField,
    {
      inputRef: textRef,
      value: value.text,
      rows: id === "title" || id === "subtitle" ? 2 : 2,
      onChange: (text) => set({ text }),
      style: { fontFamily: `"${value.font}"`, fontWeight: value.weight }
    }
  ), id === "date" && /* @__PURE__ */ React.createElement(Button, { onClick: () => set({ text: hijriNow() }), className: "w-full text-[12px]" }, "\u0625\u062F\u0631\u0627\u062C \u0627\u0644\u0634\u0647\u0631 \u0648\u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u0647\u062C\u0631\u064A\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629"), /* @__PURE__ */ React.createElement(PropGroup, { id: "t-font", icon: "\u0639", title: "\u0627\u0644\u062E\u0637 \u0648\u0627\u0644\u062D\u062C\u0645", defaultOpen: true, summary: `${value.font} \xB7 ${value.size}px` }, /* @__PURE__ */ React.createElement(
    FontPicker,
    {
      value: value.font,
      sample: (value.text || "\u0623\u0628\u062C\u062F").split("\n")[0].slice(0, 12) || "\u0623\u0628\u062C\u062F",
      onChange: (fontName) => set({ font: fontName, weight: closestWeight(fontName, value.weight) })
    }
  ), /* @__PURE__ */ React.createElement(SelectField, { label: "\u0627\u0644\u0648\u0632\u0646", value: String(value.weight), options: weightOptions, onChange: (w) => set({ weight: Number(w) }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062D\u062C\u0645", min: 12, max: 260, value: value.size, onChange: (size) => set({ size }), format: (v) => `${v}px` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062A\u0628\u0627\u0639\u062F \u0627\u0644\u0623\u0633\u0637\u0631", min: 0.8, max: 2.2, step: 0.05, value: value.lineHeight, onChange: (lineHeight) => set({ lineHeight }), format: (v) => v.toFixed(2) }), /* @__PURE__ */ React.createElement(
    RangeField,
    {
      label: "\u062A\u0628\u0627\u0639\u062F \u0627\u0644\u0623\u062D\u0631\u0641 (\u0644\u0644\u0627\u062A\u064A\u0646\u064A \u0641\u0642\u0637)",
      min: 0,
      max: 40,
      value: value.letterSpacing || 0,
      onChange: (letterSpacing) => set({ letterSpacing })
    }
  )), /* @__PURE__ */ React.createElement(PropGroup, { id: "t-color", icon: "\u25D0", title: "\u0627\u0644\u0623\u0644\u0648\u0627\u0646", defaultOpen: true, summary: value.secondColor ? "\u0644\u0648\u0646\u0627\u0646" : value.color }, /* @__PURE__ */ React.createElement(ColorField, { label: value.effect === "gradient" ? "\u0644\u0648\u0646 \u0627\u0644\u0628\u062F\u0627\u064A\u0629" : "\u0627\u0644\u0644\u0648\u0646", value: value.color, onChange: (color) => set({ color }) }), /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement(
    Toggle,
    {
      checked: !!value.secondColor,
      onChange: (on) => set({ secondColor: on ? "#5fb39a" : "" }),
      label: "\u0644\u0648\u0646 \u0645\u062E\u062A\u0644\u0641 \u0644\u0644\u0633\u0637\u0631 \u0627\u0644\u062B\u0627\u0646\u064A",
      small: true
    }
  ), value.secondColor && /* @__PURE__ */ React.createElement("input", { type: "color", className: "swatch", value: value.secondColor, onChange: (e) => set({ secondColor: e.target.value }) }))), /* @__PURE__ */ React.createElement(PropGroup, { id: "t-box", icon: "\u2B1A", title: "\u0627\u0644\u0635\u0646\u062F\u0648\u0642 \u0648\u0627\u0644\u0645\u0648\u0636\u0639", summary: `\u0639\u0631\u0636 ${value.width} \xB7 ${Math.round(value.rotation || 0)}\xB0` }, /* @__PURE__ */ React.createElement(RangeField, { label: "\u0639\u0631\u0636 \u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0646\u0635", min: 120, max: COVER_W, step: 10, value: value.width, onChange: (width) => set({ width }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0645\u0648\u0636\u0639 \u0627\u0644\u0623\u0641\u0642\u064A", min: 0, max: COVER_W, value: Math.round(value.x), onChange: (x) => set({ x }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0645\u0648\u0636\u0639 \u0627\u0644\u0639\u0645\u0648\u062F\u064A", min: 0, max: COVER_H - 20, value: Math.round(value.y), onChange: (y) => set({ y }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062A\u062F\u0648\u064A\u0631", min: -30, max: 30, value: Math.round(value.rotation || 0), onChange: (rotation) => set({ rotation }), format: (v) => `${v}\xB0`, defaultValue: 0 }), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(Button, { onClick: () => set({ x: COVER_W / 2, rotation: 0 }), className: "text-[12px]" }, "\u062A\u0648\u0633\u064A\u0637 \u0623\u0641\u0642\u064A"), /* @__PURE__ */ React.createElement(Button, { onClick: () => onSelect(`text-${id}`), className: "text-[12px]" }, "\u062A\u062D\u062F\u064A\u062F \u0639\u0644\u0649 \u0627\u0644\u063A\u0644\u0627\u0641"))), /* @__PURE__ */ React.createElement(PropGroup, { id: "t-bg", icon: "\u25AD", title: "\u0634\u0643\u0644 \u062E\u0644\u0641 \u0627\u0644\u0646\u0635", summary: TEXT_BACKGROUNDS.find((b) => b.id === (value.bg || "none"))?.label }, /* @__PURE__ */ React.createElement(ChipGroup, { items: TEXT_BACKGROUNDS, value: value.bg || "none", onChange: (bg) => set({ bg }), cols: 3 }), value.bg && value.bg !== "none" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u0634\u0643\u0644", value: value.bgColor, onChange: (bgColor) => set({ bgColor }) }), ["pill", "plaque", "frame", "corners", "ornament", "stamp", "ribbon", "arch"].includes(value.bg) && /* @__PURE__ */ React.createElement(ColorField, { label: value.bg === "ribbon" ? "\u0644\u0648\u0646 \u0627\u0644\u062E\u064A\u0648\u0637" : "\u0644\u0648\u0646 \u0627\u0644\u0625\u0637\u0627\u0631 \u0648\u0627\u0644\u0632\u062E\u0631\u0641\u0629", value: value.bgStroke, onChange: (bgStroke) => set({ bgStroke }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629", min: 0.05, max: 1, step: 0.01, value: value.bgOpacity, onChange: (bgOpacity) => set({ bgOpacity }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0647\u0627\u0645\u0634", min: 0, max: 60, value: value.bgPadding, onChange: (bgPadding) => set({ bgPadding }) }), (value.bg === "bars" || value.bg === "box") && /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0633\u062A\u062F\u0627\u0631\u0629 \u0627\u0644\u0632\u0648\u0627\u064A\u0627", min: 0, max: 40, value: value.bgRadius || 0, onChange: (bgRadius) => set({ bgRadius }) }))), /* @__PURE__ */ React.createElement(PropGroup, { id: "t-fx", icon: "\u2726", title: "\u0627\u0644\u062A\u0623\u062B\u064A\u0631 \u0648\u0627\u0644\u0636\u0648\u0621", summary: `${TEXT_EFFECTS.find((e) => e.id === value.effect)?.label || "\u0628\u062F\u0648\u0646"}${value.shadow ? " \xB7 \u0638\u0644" : ""}` }, /* @__PURE__ */ React.createElement(EffectGallery, { value, onPick: (effect) => set({ effect }) }), value.effect === "gradient" && /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u0646\u0647\u0627\u064A\u0629", value: value.color2, onChange: (color2) => set({ color2 }) }), value.effect === "retro" && /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u0638\u0644 \u0627\u0644\u0645\u0644\u0648\u0651\u0646", value: value.color2, onChange: (color2) => set({ color2 }) }), (value.effect === "glow" || value.effect === "neon") && /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062A\u0648\u0647\u0651\u062C", value: value.glowColor, onChange: (glowColor) => set({ glowColor }) }), value.effect === "extrude" && /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u0639\u0645\u0642", value: value.color2, onChange: (color2) => set({ color2 }) }), value.effect === "double" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062D\u062F\u0651 \u0627\u0644\u062F\u0627\u062E\u0644\u064A", value: value.strokeColor, onChange: (strokeColor) => set({ strokeColor }) }), /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062D\u062F\u0651 \u0627\u0644\u062E\u0627\u0631\u062C\u064A", value: value.color2, onChange: (color2) => set({ color2 }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0633\u0645\u0627\u0643\u0629", min: 1, max: 16, value: value.strokeWidth, onChange: (strokeWidth) => set({ strokeWidth }) })), value.effect === "outline" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062D\u062F\u0651", value: value.strokeColor, onChange: (strokeColor) => set({ strokeColor }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0633\u0645\u0627\u0643\u0629 \u0627\u0644\u062D\u062F\u0651", min: 1, max: 24, value: value.strokeWidth, onChange: (strokeWidth) => set({ strokeWidth }) }), /* @__PURE__ */ React.createElement(Toggle, { checked: !!value.outlineOnly, onChange: (outlineOnly) => set({ outlineOnly }), label: "\u062D\u062F\u0651 \u0641\u0642\u0637 (\u0646\u0635 \u0645\u0641\u0631\u063A)", small: true })), value.effect === "engraved" && /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-stone-500" }, "\u064A\u0628\u062F\u0648 \u0623\u0641\u0636\u0644 \u0628\u0644\u0648\u0646 \u0646\u0635 \u0623\u063A\u0645\u0642 \u0642\u0644\u064A\u0644\u0627\u064B \u0645\u0646 \u0627\u0644\u062E\u0644\u0641\u064A\u0629."), /* @__PURE__ */ React.createElement(Toggle, { checked: !!value.shadow, onChange: (shadow) => set({ shadow }), label: "\u0638\u0644 \u0633\u064A\u0646\u0645\u0627\u0626\u064A", small: true })), /* @__PURE__ */ React.createElement(PropGroup, { id: "t-ring", icon: "\u25CE", title: "\u062D\u062F\u0651 \u0645\u0644\u0648\u0651\u0646 \u062D\u0648\u0644 \u0627\u0644\u0646\u0635", summary: value.ring ? value.ring2 ? "\u062D\u062F\u0651\u0627\u0646" : "\u062D\u062F\u0651 \u0648\u0627\u062D\u062F" : "\u0628\u062F\u0648\u0646" }, /* @__PURE__ */ React.createElement(Toggle, { checked: !!value.ring, onChange: (ring) => set({ ring }), label: "\u0625\u0638\u0647\u0627\u0631 \u062D\u062F\u0651 \u062D\u0648\u0644 \u0627\u0644\u062D\u0631\u0648\u0641", small: true }), value.ring && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    ChipGroup,
    {
      items: [{ id: "solid", label: "\u062D\u062F\u0651 \u0635\u0644\u0628" }, { id: "soft", label: "\u0647\u0627\u0644\u0629 \u0646\u0627\u0639\u0645\u0629" }],
      value: value.ringStyle || "solid",
      onChange: (ringStyle) => set({ ringStyle }),
      cols: 2
    }
  ), /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062D\u062F\u0651", value: value.ringColor, onChange: (ringColor) => set({ ringColor }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0633\u0645\u0627\u0643\u0629", min: 1, max: 30, value: value.ringWidth ?? 6, onChange: (ringWidth) => set({ ringWidth }), defaultValue: 6 }), /* @__PURE__ */ React.createElement(Toggle, { checked: !!value.ring2, onChange: (ring2) => set({ ring2 }), label: "\u062D\u062F\u0651 \u062B\u0627\u0646\u064D \u062E\u0627\u0631\u062C\u064A", small: true }), value.ring2 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062D\u062F\u0651 \u0627\u0644\u062B\u0627\u0646\u064A", value: value.ring2Color, onChange: (ring2Color) => set({ ring2Color }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0633\u0645\u0627\u0643\u0629 \u0627\u0644\u062D\u062F\u0651 \u0627\u0644\u062B\u0627\u0646\u064A", min: 1, max: 30, value: value.ring2Width ?? 4, onChange: (ring2Width) => set({ ring2Width }), defaultValue: 4 }))))));
}
function TypographyTab({ texts, onChangeText, onSelect, openSlot, onOpenSlot, focusSignal }) {
  const [localOpen, setLocalOpen] = useState("title");
  const open = openSlot !== void 0 ? openSlot : localOpen;
  const setOpen = onOpenSlot || setLocalOpen;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, TEXT_SLOTS.filter((s) => texts[s.id]).map((slot) => /* @__PURE__ */ React.createElement(
    TextBlockEditor,
    {
      key: slot.id,
      slot,
      value: texts[slot.id],
      onChange: onChangeText,
      onSelect,
      open: open === slot.id,
      onToggleOpen: () => setOpen(open === slot.id ? null : slot.id),
      focusSignal: open === slot.id ? focusSignal : 0
    }
  )), /* @__PURE__ */ React.createElement(Section, null, /* @__PURE__ */ React.createElement("p", { className: "text-[11px] leading-relaxed text-stone-500" }, "\u0627\u0633\u062D\u0628 \u0623\u064A \u0646\u0635 \u0645\u0628\u0627\u0634\u0631\u0629 \u0639\u0644\u0649 \u0627\u0644\u063A\u0644\u0627\u0641. \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0628\u062C\u0627\u0646\u0628 \u0643\u0644 \u0646\u0635 \u064A\u064F\u0638\u0647\u0631\u0647 \u0623\u0648 \u064A\u062E\u0641\u064A\u0647. \u062A\u0628\u0627\u0639\u062F \u0627\u0644\u0623\u062D\u0631\u0641 \u064A\u0641\u0643\u0651\u0643 \u0627\u0644\u062D\u0631\u0648\u0641 \u0627\u0644\u0639\u0631\u0628\u064A\u0629\u060C \u0641\u0627\u0633\u062A\u062E\u062F\u0645\u0647 \u0644\u0644\u0646\u0635 \u0627\u0644\u0644\u0627\u062A\u064A\u0646\u064A \u0641\u0642\u0637.")));
}
function FiltersEditor({ item, paletteLight, onChange }) {
  const fx = { ...DEFAULT_FX, ...item.fx || {} };
  const set = (patch) => onChange(item.id, { fx: { ...fx, ...patch } });
  return /* @__PURE__ */ React.createElement(PropGroup, { id: "i-fx", icon: "\u25D1", title: "\u0627\u0644\u0645\u0631\u0634\u062D\u0627\u062A \u0648\u0627\u0644\u0623\u0644\u0648\u0627\u0646", summary: FILTER_PRESETS.find((p) => p.id === fx.preset)?.label }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-3 gap-1.5" }, FILTER_PRESETS.map((p) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: p.id,
      type: "button",
      onClick: () => set({ preset: p.id }),
      className: `rounded-lg px-2 py-2 text-[12px] transition ${fx.preset === p.id ? "bg-gold-400 font-bold text-ink-950" : "bg-ink-800 text-stone-400 hover:text-stone-200"}`
    },
    p.label
  ))), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0633\u0637\u0648\u0639", min: -0.5, max: 0.5, step: 0.01, value: fx.brightness, onChange: (brightness) => set({ brightness }), format: (v) => Math.round(v * 100) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062A\u0628\u0627\u064A\u0646", min: -50, max: 60, value: fx.contrast, onChange: (contrast) => set({ contrast }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062A\u0634\u0628\u0651\u0639", min: -2, max: 1, step: 0.05, value: fx.saturation, onChange: (saturation) => set({ saturation }), format: (v) => v.toFixed(2) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062F\u0645\u062C \u0627\u0644\u0644\u0648\u0646", min: 0, max: 0.7, step: 0.01, value: fx.tint, onChange: (tint) => set({ tint }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062F\u0645\u062C", value: fx.tintColor, onChange: (tintColor) => set({ tintColor }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0641\u0633\u064A\u0641\u0633\u0627\u0621 (\u0628\u0643\u0633\u0644\u0629)", min: 0, max: 40, value: fx.pixelSize || 0, onChange: (pixelSize) => set({ pixelSize }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0636\u0628\u0627\u0628\u064A\u0629", min: 0, max: 30, value: fx.blur || 0, onChange: (blur) => set({ blur }) }), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(Button, { onClick: () => set({ tintColor: paletteLight, tint: Math.max(fx.tint, 0.25) }), className: "text-[12px]" }, "\u2726 \u062F\u0645\u062C \u0645\u0639 \u0644\u0648\u0646 \u0627\u0644\u062E\u0644\u0641\u064A\u0629"), /* @__PURE__ */ React.createElement(Button, { onClick: () => onChange(item.id, { fx: { ...DEFAULT_FX } }), className: "text-[12px]" }, "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0636\u0628\u0637")));
}
function Chips({ items, value, onChange }) {
  return /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-4 gap-1.5" }, items.map((it) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: it.id,
      type: "button",
      onClick: () => onChange(it.id),
      className: `rounded-lg px-1 py-2 text-[11.5px] transition ${value === it.id ? "bg-gold-400 font-bold text-ink-950" : "bg-ink-800 text-stone-400 hover:text-stone-200"}`
    },
    it.label
  )));
}
const SHADOW_MODES = [
  { id: "none", label: "\u0628\u062F\u0648\u0646" },
  { id: "ground", label: "\u0638\u0644 \u0623\u0631\u0636\u064A" },
  { id: "glow", label: "\u062A\u0648\u0647\u0651\u062C \u062E\u0644\u0641\u064A" }
];
function AppearanceEditor({ item, onChange, paletteLight }) {
  const mode = item.shadowMode || (item.shadow ? "ground" : "none");
  const bd = { ...DEFAULT_BACKDROP, ...item.backdrop || {} };
  const setBd = (patch) => onChange(item.id, { backdrop: { ...bd, ...patch } });
  const pickShape = (shape) => {
    const def = BACKDROP_SHAPES.find((b) => b.id === shape);
    setBd(def && def.w ? { shape, width: def.w, height: def.h, offsetY: def.y } : { shape });
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(PropGroup, { id: "i-light", icon: "\u2600", title: "\u0627\u0644\u0638\u0644 \u0648\u0627\u0644\u0636\u0648\u0621 \u0648\u0627\u0644\u062A\u0644\u0627\u0634\u064A", summary: SHADOW_MODES.find((m) => m.id === mode)?.label }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-3 gap-1.5" }, SHADOW_MODES.map((m) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: m.id,
      type: "button",
      onClick: () => onChange(item.id, { shadowMode: m.id, shadow: m.id === "ground" }),
      className: `rounded-lg px-1 py-2 text-[12px] transition ${mode === m.id ? "bg-gold-400 font-bold text-ink-950" : "bg-ink-800 text-stone-400 hover:text-stone-200"}`
    },
    m.label
  ))), mode === "glow" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062A\u0648\u0647\u0651\u062C", value: item.glowColor || "#ffffff", onChange: (glowColor) => onChange(item.id, { glowColor }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0642\u0648\u0629 \u0627\u0644\u062A\u0648\u0647\u0651\u062C", min: 10, max: 150, value: item.glowSize ?? 60, onChange: (glowSize) => onChange(item.id, { glowSize }) })), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062A\u0644\u0627\u0634\u064A \u0627\u0644\u0623\u0633\u0641\u0644 (\u062F\u0645\u062C \u0645\u0639 \u0627\u0644\u062E\u0644\u0641\u064A\u0629)", min: 0, max: 0.8, step: 0.01, value: item.fadeBottom || 0, onChange: (fadeBottom) => onChange(item.id, { fadeBottom }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062A\u0644\u0627\u0634\u064A \u0627\u0644\u0623\u0637\u0631\u0627\u0641", min: 0, max: 0.9, step: 0.01, value: item.fadeEdges || 0, onChange: (fadeEdges) => onChange(item.id, { fadeEdges }), format: (v) => `${Math.round(v * 100)}%` })), /* @__PURE__ */ React.createElement(PropGroup, { id: "i-backdrop", icon: "\u25E0", title: "\u0634\u0643\u0644 \u0645\u0644\u0648\u0651\u0646 \u062E\u0644\u0641 \u0627\u0644\u0639\u0646\u0635\u0631", summary: BACKDROP_SHAPES.find((b) => b.id === bd.shape)?.label }, /* @__PURE__ */ React.createElement(Chips, { items: BACKDROP_SHAPES, value: bd.shape, onChange: pickShape }), bd.shape !== "none" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex-1" }, /* @__PURE__ */ React.createElement(ColorField, { label: "\u0627\u0644\u0644\u0648\u0646", value: bd.color, onChange: (color) => setBd({ color }) })), /* @__PURE__ */ React.createElement(Button, { onClick: () => setBd({ color: paletteLight }), className: "!px-2 text-[11px]" }, "\u0644\u0648\u0646 \u0627\u0644\u062E\u0644\u0641\u064A\u0629")), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629", min: 0.05, max: 1, step: 0.01, value: bd.opacity, onChange: (opacity) => setBd({ opacity }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0639\u0631\u0636", min: 0.3, max: 2.5, step: 0.01, value: bd.width, onChange: (width) => setBd({ width }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0627\u0631\u062A\u0641\u0627\u0639", min: 0.3, max: 2.5, step: 0.01, value: bd.height, onChange: (height) => setBd({ height }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0625\u0632\u0627\u062D\u0629 \u0639\u0645\u0648\u062F\u064A\u0629", min: -0.8, max: 0.8, step: 0.01, value: bd.offsetY, onChange: (offsetY) => setBd({ offsetY }), format: (v) => Math.round(v * 100) }), bd.shape !== "glow" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(RangeField, { label: "\u062A\u0644\u0627\u0634\u064A \u0627\u0644\u0634\u0643\u0644 \u0645\u0646 \u0627\u0644\u0623\u0633\u0641\u0644", min: 0, max: 0.9, step: 0.01, value: bd.fade, onChange: (fade) => setBd({ fade }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0632\u062E\u0631\u0641\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u0634\u0643\u0644", min: 0, max: 1, step: 0.01, value: bd.pattern, onChange: (pattern) => setBd({ pattern }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(Toggle, { checked: !!bd.stroke, onChange: (stroke) => setBd({ stroke }), label: "\u0625\u0637\u0627\u0631 \u0630\u0647\u0628\u064A \u062D\u0648\u0644 \u0627\u0644\u0634\u0643\u0644", small: true }), bd.stroke && /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u0625\u0637\u0627\u0631", value: bd.strokeColor, onChange: (strokeColor) => setBd({ strokeColor }) })))));
}
function CompositingTab({
  images,
  selectedId,
  onSelect,
  onAddImage,
  onChangeNode,
  onRemoveImage,
  onMoveImage,
  autoColors,
  onToggleAutoColors,
  onSuggestColors,
  paletteLight,
  onOpenCutout,
  focusSignal
}) {
  const [autoRemove, setAutoRemove] = useState(true);
  const [quality, setQuality] = useState(getCutQuality);
  const editorRef = useRef(null);
  const [job, setJob] = useState({ status: "idle", label: "", percent: 0, error: null });
  const busy = job.status === "working";
  const selected = images.find((i) => i.id === selectedId);
  useEffect(() => {
    if (focusSignal && editorRef.current) editorRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focusSignal, selectedId]);
  const runRemoval = async (input) => {
    setJob({ status: "working", label: "\u062A\u062D\u0645\u064A\u0644 \u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0641\u0631\u064A\u063A\u2026", percent: 0, error: null });
    try {
      const { blob, maskUrl } = await removeImageBackgroundDetailed(input, (p) => setJob((j) => ({ ...j, label: p.label, percent: p.percent })));
      setJob({ status: "done", label: "", percent: 100, error: null });
      return { src: URL.createObjectURL(blob), maskSrc: maskUrl };
    } catch (err) {
      console.error(err);
      setJob({ status: "error", label: "", percent: 0, error: err?.message || "\u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641" });
      return null;
    }
  };
  const handleFile = async (file) => {
    const originalUrl = URL.createObjectURL(file);
    if (!autoRemove) {
      onAddImage(originalUrl, { name: file.name, cutout: false, originalSrc: originalUrl });
      return;
    }
    const res = await runRemoval(file);
    onAddImage(res?.src || originalUrl, { name: file.name, cutout: !!res, originalSrc: originalUrl, maskSrc: res?.maskSrc });
  };
  const removeFromSelected = async () => {
    if (!selected) return;
    const res = await runRemoval(selected.originalSrc || selected.src);
    if (res) onChangeNode(selected.id, { src: res.src, maskSrc: res.maskSrc, cutout: true, originalSrc: selected.originalSrc || selected.src });
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Section, { title: "\u0631\u0641\u0639 \u0635\u0648\u0631\u0629", hint: "\u0634\u062E\u0635\u060C \u0639\u0646\u0635\u0631\u060C \u0645\u0628\u0646\u0649\u2026 \u062A\u064F\u0641\u0631\u064E\u0651\u063A \u062F\u0627\u062E\u0644 \u0645\u062A\u0635\u0641\u062D\u0643 \u062F\u0648\u0646 \u0631\u0641\u0639\u0647\u0627 \u0644\u0623\u064A \u062E\u0627\u062F\u0645" }, /* @__PURE__ */ React.createElement(
    UploadDrop,
    {
      onFile: handleFile,
      disabled: busy,
      title: busy ? "\u062C\u0627\u0631\u064D \u0627\u0644\u0645\u0639\u0627\u0644\u062C\u0629\u2026" : "\u0627\u0633\u062D\u0628 \u0627\u0644\u0635\u0648\u0631\u0629 \u0647\u0646\u0627 \u0623\u0648 \u0627\u0636\u063A\u0637 \u0644\u0644\u0627\u062E\u062A\u064A\u0627\u0631",
      subtitle: "PNG \xB7 JPG \xB7 WEBP"
    }
  ), /* @__PURE__ */ React.createElement(Toggle, { checked: autoRemove, onChange: setAutoRemove, label: "\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B (AI \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u062A\u0635\u0641\u062D)", small: true }), autoRemove && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(FieldLabel, null, "\u062C\u0648\u062F\u0629 \u0627\u0644\u0642\u0635"), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-3 gap-1.5" }, QUALITY_MODES.map((q) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: q.id,
      type: "button",
      onClick: () => {
        setQuality(q.id);
        setCutQuality(q.id);
      },
      className: `rounded-lg py-2 text-[12px] transition ${quality === q.id ? "bg-gold-400 font-bold text-ink-950" : "bg-ink-800 text-stone-400 hover:text-stone-200"}`
    },
    q.label
  )))), /* @__PURE__ */ React.createElement(Toggle, { checked: autoColors, onChange: onToggleAutoColors, label: "\u0627\u0642\u062A\u0631\u0627\u062D \u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0645\u0646 \u0627\u0644\u0635\u0648\u0631\u0629", small: true }), busy && /* @__PURE__ */ React.createElement(ProgressBar, { percent: job.percent, label: job.label }), job.status === "error" && /* @__PURE__ */ React.createElement("p", { className: "rounded-xl border border-red-900/50 bg-red-950/30 p-3 text-[12px] text-red-300" }, "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u0641\u0631\u064A\u063A: ", job.error, ". \u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0639\u0646\u062F \u0623\u0648\u0644 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0644\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0646\u0645\u0648\u0630\u062C."), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] leading-relaxed text-stone-500" }, "\u0623\u0648\u0644 \u062A\u0641\u0631\u064A\u063A \u064A\u0633\u062A\u063A\u0631\u0642 \u0648\u0642\u062A\u0627\u064B \u0623\u0637\u0648\u0644 \u0644\u062A\u0646\u0632\u064A\u0644 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629\u060C \u062B\u0645 \u064A\u064F\u062E\u0632\u064E\u0651\u0646 \u0641\u064A \u0627\u0644\u0645\u062A\u0635\u0641\u062D.")), images.length > 0 && /* @__PURE__ */ React.createElement(Section, { title: "\u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0639\u0644\u0649 \u0627\u0644\u063A\u0644\u0627\u0641", hint: "\u0627\u0636\u063A\u0637 \u0639\u0646\u0635\u0631\u0627\u064B \u0644\u062A\u062D\u062F\u064A\u062F\u0647\u060C \u0623\u0648 \u062D\u062F\u0651\u062F\u0647 \u0645\u0628\u0627\u0634\u0631\u0629 \u0639\u0644\u0649 \u0627\u0644\u0643\u0627\u0646\u0641\u0627\u0633" }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-4 gap-2" }, images.map((img) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: img.id,
      type: "button",
      title: img.credit || img.name,
      onClick: () => onSelect(img.id),
      className: `relative aspect-square overflow-hidden rounded-xl border bg-[conic-gradient(#1f1b16_25%,#15120f_0_50%,#1f1b16_0_75%,#15120f_0)] bg-[length:12px_12px] transition ${img.id === selectedId ? "border-gold-400 ring-2 ring-gold-400/30" : "border-white/10 hover:border-white/30"}`
    },
    /* @__PURE__ */ React.createElement("img", { src: img.src, alt: img.name, className: "h-full w-full object-contain p-1" }),
    img.cutout && /* @__PURE__ */ React.createElement("span", { className: "absolute bottom-1 right-1 rounded bg-gold-500 px-1 text-[9px] font-bold text-ink-950" }, "\u0634\u0641\u0627\u0641\u0629")
  )))), selected && /* @__PURE__ */ React.createElement("div", { ref: editorRef, className: "scroll-mt-4" }, /* @__PURE__ */ React.createElement(Section, { title: "\u062A\u062D\u0631\u064A\u0631 \u0627\u0644\u0639\u0646\u0635\u0631 \u0627\u0644\u0645\u062D\u062F\u062F", hint: "\u0646\u0642\u0631\u062A\u0627\u0646 \u0639\u0644\u0649 \u0623\u064A \u0635\u0648\u0631\u0629 \u0641\u064A \u0627\u0644\u063A\u0644\u0627\u0641 \u062A\u0641\u062A\u062D \u062E\u0635\u0627\u0626\u0635\u0647\u0627 \u0647\u0646\u0627 \u0645\u0628\u0627\u0634\u0631\u0629" }, /* @__PURE__ */ React.createElement(Button, { variant: "primary", onClick: () => onOpenCutout(selected.id), className: "w-full" }, "\u2702 \u062A\u062D\u0633\u064A\u0646 \u0627\u0644\u0642\u0635 \u064A\u062F\u0648\u064A\u0627\u064B (\u0645\u0645\u062D\u0627\u0629 / \u0627\u0633\u062A\u0639\u0627\u062F\u0629 / \u0627\u0644\u062D\u0648\u0627\u0641)"), /* @__PURE__ */ React.createElement(PropGroup, { id: "i-size", icon: "\u2922", title: "\u0627\u0644\u062D\u062C\u0645 \u0648\u0627\u0644\u062F\u0648\u0631\u0627\u0646 \u0648\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629", defaultOpen: true, summary: `${Math.round(selected.scale * 100)}% \xB7 ${Math.round(selected.rotation)}\xB0` }, /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062D\u062C\u0645", min: 0.1, max: 3, step: 0.01, value: selected.scale, onChange: (scale) => onChangeNode(selected.id, { scale }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062A\u062F\u0648\u064A\u0631", min: -180, max: 180, value: Math.round(selected.rotation), onChange: (rotation) => onChangeNode(selected.id, { rotation }), format: (v) => `${v}\xB0`, defaultValue: 0 }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629", min: 0, max: 1, step: 0.01, value: selected.opacity, onChange: (opacity) => onChangeNode(selected.id, { opacity }), format: (v) => `${Math.round(v * 100)}%`, defaultValue: 1 }), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(Button, { onClick: () => onMoveImage(selected.id, 1) }, "\u2B06 \u0625\u0644\u0649 \u0627\u0644\u0623\u0645\u0627\u0645"), /* @__PURE__ */ React.createElement(Button, { onClick: () => onMoveImage(selected.id, -1) }, "\u2B07 \u0625\u0644\u0649 \u0627\u0644\u062E\u0644\u0641"))), /* @__PURE__ */ React.createElement(AppearanceEditor, { item: selected, onChange: onChangeNode, paletteLight }), /* @__PURE__ */ React.createElement(FiltersEditor, { item: selected, paletteLight, onChange: onChangeNode }), /* @__PURE__ */ React.createElement(PropGroup, { id: "i-actions", icon: "\u22EF", title: "\u0625\u062C\u0631\u0627\u0621\u0627\u062A \u0623\u062E\u0631\u0649", summary: "\u0623\u0644\u0648\u0627\u0646 \u0645\u0646 \u0627\u0644\u0635\u0648\u0631\u0629\u060C \u0627\u0644\u0623\u0635\u0644\u060C \u062D\u0630\u0641" }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(Button, { onClick: () => onSuggestColors(selected.src), className: "col-span-2" }, "\u{1F3A8} \u0627\u0642\u062A\u0631\u0627\u062D \u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u063A\u0644\u0627\u0641 \u0645\u0646 \u0647\u0630\u0647 \u0627\u0644\u0635\u0648\u0631\u0629"), !selected.cutout && /* @__PURE__ */ React.createElement(Button, { variant: "primary", onClick: removeFromSelected, disabled: busy, className: "col-span-2" }, "\u2726 \u0625\u0632\u0627\u0644\u0629 \u062E\u0644\u0641\u064A\u0629 \u0647\u0630\u0647 \u0627\u0644\u0635\u0648\u0631\u0629"), selected.cutout && selected.originalSrc && selected.originalSrc !== selected.src && /* @__PURE__ */ React.createElement(Button, { onClick: () => onChangeNode(selected.id, { src: selected.originalSrc, cutout: false }), className: "col-span-2" }, "\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0635\u0644\u064A\u0629"), /* @__PURE__ */ React.createElement(Button, { variant: "danger", onClick: () => onRemoveImage(selected.id), className: "col-span-2" }, "\u062D\u0630\u0641 \u0627\u0644\u0639\u0646\u0635\u0631"))), selected.credit && /* @__PURE__ */ React.createElement("p", { className: "text-[11px] leading-relaxed text-stone-500" }, "\u0627\u0644\u0645\u0635\u062F\u0631: ", selected.credit))));
}
function LibraryTab({ onAddImage }) {
  const [mode, setMode] = useState("icons");
  const [query, setQuery] = useState("");
  const [color, setColor] = useState("#d4af6a");
  const [results, setResults] = useState([]);
  const [pick, setPick] = useState(0);
  const [status, setStatus] = useState({ loading: false, error: null, adding: null });
  const suggestions = mode === "icons" ? ICON_SUGGESTIONS : PNG_SUGGESTIONS;
  const search = async (q) => {
    const term = translateQuery(q, suggestions);
    if (!term) return;
    setStatus({ loading: true, error: null, adding: null });
    try {
      const list = mode === "icons" ? await searchIcons(term) : await searchTransparentPNG(term, (done, total) => setStatus((st) => ({ ...st, progress: `\u0641\u062D\u0635 \u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629 ${done}/${total}` })));
      setResults(list);
      setPick(0);
      setStatus({
        loading: false,
        adding: null,
        error: list.length ? null : mode === "icons" ? "\u0644\u0627 \u062A\u0648\u062C\u062F \u0646\u062A\u0627\u0626\u062C \u2014 \u062C\u0631\u0651\u0628 \u0643\u0644\u0645\u0629 \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 (\u0645\u062B\u0644: sword, lion, moon)" : "\u0644\u0627 \u062A\u0648\u062C\u062F \u0635\u0648\u0631 PNG \u0634\u0641\u0627\u0641\u0629 \u0644\u0647\u0630\u0647 \u0627\u0644\u0643\u0644\u0645\u0629 \u2014 \u062C\u0631\u0651\u0628 \u0643\u0644\u0645\u0629 \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0623\u062E\u0631\u0649"
      });
    } catch (err) {
      setStatus({ loading: false, error: friendlyError(err), adding: null });
    }
  };
  useEffect(() => {
    setResults([]);
    setStatus({ loading: false, error: null, adding: null });
  }, [mode]);
  const addIcon = async (name) => {
    setStatus((s) => ({ ...s, adding: name }));
    try {
      const src = await iconToPngUrl(name, color);
      await onAddImage(src, { name, cutout: true, credit: `\u0623\u064A\u0642\u0648\u0646\u0629 ${name.split(":")[0]} \u0639\u0628\u0631 Iconify (\u0645\u0641\u062A\u0648\u062D\u0629 \u0627\u0644\u0645\u0635\u062F\u0631)`, suggestColors: false });
    } catch {
      setStatus((s) => ({ ...s, error: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0623\u064A\u0642\u0648\u0646\u0629" }));
    } finally {
      setStatus((s) => ({ ...s, adding: null }));
    }
  };
  const addPng = async (item) => {
    setStatus((s) => ({ ...s, adding: item.id }));
    try {
      const src = await fetchCommonsImage(item);
      const credit = `${item.title} \u2014 ${item.artist || "\u0648\u064A\u0643\u064A\u0645\u064A\u062F\u064A\u0627 \u0643\u0648\u0645\u0646\u0632"} (${item.license})`;
      await onAddImage(src, { name: item.title, cutout: true, credit });
    } catch (err) {
      setStatus((s) => ({ ...s, error: friendlyError(err) }));
    } finally {
      setStatus((s) => ({ ...s, adding: null }));
    }
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Section, { title: "\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629", hint: "\u0623\u064A\u0642\u0648\u0646\u0627\u062A \u0648\u0635\u0648\u0631 PNG \u0634\u0641\u0627\u0641\u0629 \u0641\u0642\u0637 \u0645\u0646 \u0645\u0635\u0627\u062F\u0631 \u0645\u0641\u062A\u0648\u062D\u0629" }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-1 rounded-xl bg-ink-900 p-1" }, [["icons", "\u0623\u064A\u0642\u0648\u0646\u0627\u062A"], ["png", "\u0635\u0648\u0631 PNG"]].map(([id, label]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: id,
      type: "button",
      onClick: () => setMode(id),
      className: `rounded-lg py-2 text-[13px] transition ${mode === id ? "bg-gold-400 font-bold text-ink-950" : "text-stone-400"}`
    },
    label
  ))), /* @__PURE__ */ React.createElement(
    "form",
    {
      className: "flex gap-2",
      onSubmit: (e) => {
        e.preventDefault();
        search(query);
      }
    },
    /* @__PURE__ */ React.createElement(
      "input",
      {
        value: query,
        onChange: (e) => setQuery(e.target.value),
        placeholder: mode === "icons" ? "\u0627\u0628\u062D\u062B: sword, crown, moon\u2026" : "\u0627\u0628\u062D\u062B: lion, castle, rose\u2026",
        className: "min-w-0 flex-1 rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-stone-100 outline-none placeholder:text-stone-600 focus:border-gold-500/60"
      }
    ),
    /* @__PURE__ */ React.createElement("button", { type: "submit", className: "rounded-xl bg-gold-400 px-4 text-sm font-bold text-ink-950 hover:bg-gold-300" }, "\u0628\u062D\u062B")
  ), /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex gap-1.5 overflow-x-auto pb-1" }, suggestions.map(([ar, en]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: en,
      type: "button",
      onClick: () => {
        setQuery(ar);
        search(en);
      },
      className: "shrink-0 rounded-full border border-white/10 bg-ink-900 px-2.5 py-1 text-[11px] text-stone-400 transition hover:border-gold-500/50 hover:text-gold-200"
    },
    ar
  ))), mode === "icons" && /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u0623\u064A\u0642\u0648\u0646\u0629", value: color, onChange: setColor }), status.loading && /* @__PURE__ */ React.createElement("p", { className: "text-[12px] text-stone-400" }, status.progress || "\u062C\u0627\u0631\u064D \u0627\u0644\u0628\u062D\u062B\u2026"), status.error && /* @__PURE__ */ React.createElement("p", { className: "text-[12px] text-red-300" }, status.error)), results.length > 0 && /* @__PURE__ */ React.createElement(Section, { title: `\u0627\u0644\u0646\u062A\u0627\u0626\u062C (${results.length})`, hint: "\u0627\u0633\u062D\u0628 \u064A\u0645\u064A\u0646\u0627\u064B \u0623\u0648 \u064A\u0633\u0627\u0631\u0627\u064B \u0644\u0644\u062A\u0635\u0641\u0651\u062D\u060C \u062B\u0645 \u0623\u0636\u0641 \u0627\u0644\u0639\u0646\u0635\u0631 \u0627\u0644\u0630\u064A \u0641\u064A \u0627\u0644\u0648\u0633\u0637" }, /* @__PURE__ */ React.createElement(
    Carousel,
    {
      items: results,
      index: pick,
      onIndex: setPick,
      getKey: (it) => mode === "icons" ? it : it.id,
      onActivate: (it) => mode === "icons" ? addIcon(it) : addPng(it),
      cardWidth: 128,
      cardHeight: 128,
      renderItem: (it) => /* @__PURE__ */ React.createElement("div", { className: "grid h-full w-full place-items-center bg-[conic-gradient(#1f1b16_25%,#15120f_0_50%,#1f1b16_0_75%,#15120f_0)] bg-[length:12px_12px] p-3" }, /* @__PURE__ */ React.createElement("img", { src: mode === "icons" ? iconSvgUrl(it, color) : it.thumb, alt: "", draggable: false, className: "h-full w-full object-contain" })),
      caption: (it) => mode === "icons" ? it.split(":")[1] || it : `${it.title} \xB7 ${it.license}`
    }
  ), (() => {
    const it = results[Math.min(pick, results.length - 1)];
    const busy = status.adding === (mode === "icons" ? it : it.id);
    return /* @__PURE__ */ React.createElement(Button, { variant: "primary", className: "w-full", disabled: !!status.adding, onClick: () => mode === "icons" ? addIcon(it) : addPng(it) }, busy ? "\u062C\u0627\u0631\u064D \u0627\u0644\u0625\u0636\u0627\u0641\u0629\u2026" : "\uFF0B \u0623\u0636\u0641 \u0625\u0644\u0649 \u0627\u0644\u063A\u0644\u0627\u0641");
  })(), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] leading-relaxed text-stone-500" }, mode === "icons" ? "\u0627\u0644\u0623\u064A\u0642\u0648\u0646\u0627\u062A \u0645\u0646 \u0645\u062C\u0645\u0648\u0639\u0627\u062A \u0645\u0641\u062A\u0648\u062D\u0629 \u0627\u0644\u0645\u0635\u062F\u0631 \u0639\u0628\u0631 Iconify\u060C \u0648\u062A\u064F\u0636\u0627\u0641 \u0643\u0640 PNG \u0634\u0641\u0627\u0641 \u0628\u062F\u0642\u0629 1024px." : "\u0627\u0644\u0635\u0648\u0631 \u0645\u0646 \u0648\u064A\u0643\u064A\u0645\u064A\u062F\u064A\u0627 \u0643\u0648\u0645\u0646\u0632 \u0628\u062A\u0631\u0627\u062E\u064A\u0635 \u062D\u0631\u0629. \u0628\u0639\u0636\u0647\u0627 \u064A\u0634\u062A\u0631\u0637 \u0630\u0643\u0631 \u0627\u0633\u0645 \u0627\u0644\u0645\u0624\u0644\u0641 \u2014 \u064A\u0638\u0647\u0631 \u0627\u0644\u0645\u0635\u062F\u0631 \u0639\u0646\u062F \u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0639\u0646\u0635\u0631.")));
}
const MARGIN = 90;
const POSITIONS = [
  ["top", "right"],
  ["top", "center"],
  ["top", "left"],
  ["middle", "right"],
  ["middle", "center"],
  ["middle", "left"],
  ["bottom", "right"],
  ["bottom", "center"],
  ["bottom", "left"]
];
function positionFor(logo, v, hz) {
  const w = logo.width * logo.scale;
  const h = logo.height * logo.scale;
  const x = hz === "left" ? MARGIN + w / 2 : hz === "right" ? COVER_W - MARGIN - w / 2 : COVER_W / 2;
  const y = v === "top" ? MARGIN + h / 2 : v === "bottom" ? COVER_H - MARGIN - h / 2 : COVER_H / 2;
  return { x, y, rotation: 0 };
}
function LogoTab({ logo, onSetLogo, onChangeNode, onRemoveLogo, onSelect }) {
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Section, { title: "\u0634\u0639\u0627\u0631 \u062F\u0627\u0631 \u0627\u0644\u0646\u0634\u0631", hint: "\u064A\u064F\u0641\u0636\u064E\u0651\u0644 PNG \u0628\u062E\u0644\u0641\u064A\u0629 \u0634\u0641\u0627\u0641\u0629" }, /* @__PURE__ */ React.createElement(
    UploadDrop,
    {
      accept: "image/png,image/svg+xml,image/webp",
      onFile: (file) => onSetLogo(URL.createObjectURL(file)),
      title: logo ? "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0634\u0639\u0627\u0631" : "\u0631\u0641\u0639 \u0627\u0644\u0634\u0639\u0627\u0631",
      subtitle: "PNG \u0634\u0641\u0627\u0641 \xB7 SVG \xB7 WEBP"
    }
  )), logo && /* @__PURE__ */ React.createElement(
    Section,
    {
      title: "\u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0627\u0644\u062D\u062C\u0645",
      action: /* @__PURE__ */ React.createElement(Button, { onClick: () => onSelect("logo"), className: "!px-2.5 !py-1 text-[11px]" }, "\u062A\u062D\u062F\u064A\u062F \u0639\u0644\u0649 \u0627\u0644\u063A\u0644\u0627\u0641")
    },
    /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "mb-2 text-[12px] text-stone-400" }, "\u0645\u0648\u0636\u0639 \u0633\u0631\u064A\u0639"), /* @__PURE__ */ React.createElement("div", { className: "mx-auto grid w-40 grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-ink-900 p-2", style: { aspectRatio: "2 / 3" } }, POSITIONS.map(([v, hz]) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: `${v}-${hz}`,
        type: "button",
        title: `${v} ${hz}`,
        onClick: () => onChangeNode("logo", positionFor(logo, v, hz)),
        className: "grid place-items-center rounded-md bg-white/5 transition hover:bg-gold-400/30"
      },
      /* @__PURE__ */ React.createElement("span", { className: "h-1.5 w-1.5 rounded-full bg-gold-400" })
    )))),
    /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062D\u062C\u0645", min: 0.1, max: 3, step: 0.01, value: logo.scale, onChange: (scale) => onChangeNode("logo", { scale }), format: (v) => `${Math.round(v * 100)}%` }),
    /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062A\u062F\u0648\u064A\u0631", min: -180, max: 180, value: Math.round(logo.rotation), onChange: (rotation) => onChangeNode("logo", { rotation }), format: (v) => `${v}\xB0` }),
    /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629", min: 0, max: 1, step: 0.01, value: logo.opacity, onChange: (opacity) => onChangeNode("logo", { opacity }), format: (v) => `${Math.round(v * 100)}%` }),
    /* @__PURE__ */ React.createElement(AppearanceEditor, { item: logo, onChange: onChangeNode, paletteLight: "#d4af6a" }),
    /* @__PURE__ */ React.createElement(Button, { variant: "danger", onClick: onRemoveLogo, className: "w-full" }, "\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0634\u0639\u0627\u0631")
  ));
}
const TINTS = [
  { label: "\u0627\u0644\u0623\u0635\u0644", hue: 0, sat: 1, sw: "linear-gradient(135deg,#d98a4a,#3a1a33)" },
  { label: "\u0644\u064A\u0644\u064A", hue: 200, sat: 0.9, sw: "linear-gradient(135deg,#2a5a9a,#0a1a33)" },
  { label: "\u0632\u0645\u0631\u062F\u064A", hue: 110, sat: 1, sw: "linear-gradient(135deg,#3aa070,#0a2a1a)" },
  { label: "\u0628\u0646\u0641\u0633\u062C\u064A", hue: -70, sat: 1, sw: "linear-gradient(135deg,#8a4ad9,#1a0a33)" },
  { label: "\u0642\u0631\u0645\u0632\u064A", hue: -25, sat: 1.25, sw: "linear-gradient(135deg,#d93a3a,#330a0a)" },
  { label: "\u0630\u0647\u0628\u064A", hue: 18, sat: 1.15, sw: "linear-gradient(135deg,#e6c070,#3a2a0a)" },
  { label: "\u0631\u0645\u0627\u062F\u064A", hue: 0, sat: 0, sw: "linear-gradient(135deg,#aaa,#222)" },
  { label: "\u0633\u064A\u0628\u064A\u0627", hue: 25, sat: 0.35, sw: "linear-gradient(135deg,#b89a70,#2a1e10)" }
];
const BLEND_OPTIONS = [
  { value: "soft-light", label: "\u0636\u0648\u0621 \u0646\u0627\u0639\u0645" },
  { value: "overlay", label: "\u062A\u0631\u0627\u0643\u0628" },
  { value: "multiply", label: "\u062A\u0639\u062A\u064A\u0645 (\u0636\u0631\u0628)" },
  { value: "color", label: "\u062A\u0644\u0648\u064A\u0646" },
  { value: "source-over", label: "\u0639\u0627\u062F\u064A" }
];
const TEXTURE_SCENES = /* @__PURE__ */ new Set(["marble", "goldMarble", "wood", "leather", "tiles", "hexagons", "watercolor", "mesh", "abstractWaves", "velvet", "goldFoil", "artDeco", "smoke", "papyrus", "arabesque", "grainGradient", "oldPaper", "bokeh", "inkSplash", "marbleWhite", "concreteWall", "goldBrush", "paperLayers", "fluid"]);
const SCENE_TABS = [
  { id: "scenes", label: "\u0645\u0634\u0627\u0647\u062F" },
  { id: "classic", label: "\u0631\u0633\u0645\u064A\u0629 \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u0629" },
  { id: "security", label: "\u0623\u0645\u0646\u064A \u0648\u0639\u0633\u0643\u0631\u064A" },
  { id: "textures", label: "\u0623\u0646\u0633\u062C\u0629 \u0648\u0641\u0646" },
  { id: "academic", label: "\u0623\u0643\u0627\u062F\u064A\u0645\u064A \u0648\u0635\u062D\u0627\u0641\u0629" },
  { id: "pattern", label: "\u0623\u0646\u0645\u0627\u0637 \u0647\u0646\u062F\u0633\u064A\u0629" },
  { id: "all", label: "\u0627\u0644\u0643\u0644" }
];
function sceneTabOf(sc) {
  if (sc.cat === "pattern") return "pattern";
  if (sc.cat === "academic") return "academic";
  if (sc.cat === "classic") return "classic";
  if (sc.cat) return "security";
  return TEXTURE_SCENES.has(sc.id) ? "textures" : "scenes";
}
function ScenePreview({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) drawScenePreview(ref.current, id);
  }, [id]);
  return /* @__PURE__ */ React.createElement("canvas", { ref, width: 160, height: 240, className: "h-full w-full" });
}
function SceneGallery({ onPick, activeScene }) {
  const [tab, setTab] = useState(() => {
    const sc = SCENES.find((x) => x.id === activeScene);
    return sc ? sceneTabOf(sc) : "scenes";
  });
  const list = tab === "all" ? SCENES : SCENES.filter((sc) => sceneTabOf(sc) === tab);
  const [index, setIndex] = useState(() => Math.max(0, list.findIndex((sc) => sc.id === activeScene)));
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const apply = (sc, delay = 220) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onPick(getSceneUrl(sc.id), sc.id), delay);
  };
  return /* @__PURE__ */ React.createElement(Section, { title: "\u062E\u0644\u0641\u064A\u0627\u062A \u062C\u0627\u0647\u0632\u0629", hint: `${SCENES.length} \u062E\u0644\u0641\u064A\u0629 \u0645\u0631\u0633\u0648\u0645\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642. \u0627\u0633\u062D\u0628 \u064A\u0645\u064A\u0646\u0627\u064B \u0623\u0648 \u064A\u0633\u0627\u0631\u0627\u064B\u060C \u0648\u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u0627\u0644\u062A\u064A \u0641\u064A \u0627\u0644\u0648\u0633\u0637 \u062A\u064F\u0637\u0628\u064E\u0651\u0642 \u0639\u0644\u0649 \u0627\u0644\u063A\u0644\u0627\u0641.` }, /* @__PURE__ */ React.createElement(
    ChipStrip,
    {
      items: SCENE_TABS,
      value: tab,
      onChange: (t) => {
        setTab(t);
        const l = t === "all" ? SCENES : SCENES.filter((sc) => sceneTabOf(sc) === t);
        setIndex(Math.max(0, l.findIndex((sc) => sc.id === activeScene)));
      }
    }
  ), /* @__PURE__ */ React.createElement(
    Carousel,
    {
      items: list,
      index,
      getKey: (sc) => sc.id,
      onIndex: (i) => {
        setIndex(i);
        apply(list[i]);
      },
      onActivate: (sc) => apply(sc, 0),
      renderItem: (sc) => /* @__PURE__ */ React.createElement(ScenePreview, { id: sc.id }),
      caption: (sc) => `${sc.label}${activeScene === sc.id ? " \xB7 \u0645\u0637\u0628\u0651\u0642\u0629" : " \xB7 \u0627\u0636\u063A\u0637 \u0644\u062A\u0637\u0628\u064A\u0642\u0647\u0627"}`
    }
  ));
}
function AIGenerator({ onResult }) {
  const [prompt, setPrompt] = useState("");
  const [enhance, setEnhance] = useState(true);
  const [state, setState] = useState({ busy: false, error: null, started: 0 });
  const run = async (text) => {
    setState({ busy: true, error: null, started: Date.now() });
    try {
      const url = await generateAIBackground(text, { enhanceStyle: enhance });
      onResult(url);
      setState({ busy: false, error: null, started: 0 });
    } catch (err) {
      setState({ busy: false, error: friendlyError(err), started: 0 });
    }
  };
  return /* @__PURE__ */ React.createElement(Section, { title: "\u2726 \u062A\u0648\u0644\u064A\u062F \u062E\u0644\u0641\u064A\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A", hint: "\u0627\u0643\u062A\u0628 \u0648\u0635\u0641 \u0627\u0644\u0645\u0634\u0647\u062F\u060C \u0623\u0648 \u0627\u062E\u062A\u0631 \u0641\u0643\u0631\u0629 \u062C\u0627\u0647\u0632\u0629" }, /* @__PURE__ */ React.createElement(
    "textarea",
    {
      rows: 3,
      value: prompt,
      onChange: (e) => setPrompt(e.target.value),
      placeholder: "\u0645\u062B\u0627\u0644: ruined city at night under heavy rain \u2014 \u0623\u0648 \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629: \u0645\u062F\u064A\u0646\u0629 \u0645\u062F\u0645\u0651\u0631\u0629 \u062A\u062D\u062A \u0627\u0644\u0645\u0637\u0631 \u0644\u064A\u0644\u0627\u064B",
      className: "w-full resize-none rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm leading-relaxed text-stone-100 outline-none placeholder:text-stone-600 focus:border-gold-500/60"
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-1.5" }, AI_PRESETS.map((p) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: p.label,
      type: "button",
      disabled: state.busy,
      onClick: () => {
        setPrompt(p.prompt);
        run(p.prompt);
      },
      className: "rounded-full border border-white/10 bg-ink-900 px-2.5 py-1 text-[11px] text-stone-400 transition hover:border-gold-500/50 hover:text-gold-200 disabled:opacity-40"
    },
    p.label
  ))), /* @__PURE__ */ React.createElement(Toggle, { checked: enhance, onChange: setEnhance, label: "\u0625\u0636\u0627\u0641\u0629 \u0637\u0627\u0628\u0639 \u0633\u064A\u0646\u0645\u0627\u0626\u064A \u062F\u0627\u0643\u0646 \u0644\u0644\u0648\u0635\u0641 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B", small: true }), /* @__PURE__ */ React.createElement(Button, { variant: "primary", onClick: () => run(prompt), disabled: state.busy || !prompt.trim(), className: "w-full" }, state.busy ? "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u0648\u0644\u064A\u062F\u2026 (\u0642\u062F \u064A\u0633\u062A\u063A\u0631\u0642 15\u201360 \u062B\u0627\u0646\u064A\u0629)" : "\u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062E\u0644\u0641\u064A\u0629"), state.busy && /* @__PURE__ */ React.createElement("div", { className: "h-1.5 overflow-hidden rounded-full bg-ink-600" }, /* @__PURE__ */ React.createElement("div", { className: "h-full w-1/3 animate-pulse rounded-full bg-gold-400" })), state.error && /* @__PURE__ */ React.createElement("p", { className: "rounded-xl border border-red-900/50 bg-red-950/30 p-3 text-[12px] text-red-300" }, state.error), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] leading-relaxed text-stone-500" }, "\u064A\u062A\u0645 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u0639\u0628\u0631 \u062E\u062F\u0645\u0629 Pollinations \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629 (\u062A\u062D\u062A\u0627\u062C \u0625\u0646\u062A\u0631\u0646\u062A). \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u064A\u0639\u0637\u064A \u0646\u062A\u0627\u0626\u062C \u0623\u062F\u0642. \u0643\u0644 \u0636\u063A\u0637\u0629 \u062A\u0639\u0637\u064A \u0635\u0648\u0631\u0629 \u0645\u062E\u062A\u0644\u0641\u0629."));
}
function PalettesTab({
  paletteId,
  customPalette,
  onChangePalette,
  background,
  onSetBackground,
  onChangeBackground,
  onRemoveBackground,
  onSuggestColors
}) {
  const options = [
    ...customPalette ? [{ value: "custom", label: `\u2605 ${customPalette.name || "\u0646\u0645\u0637 \u0645\u062E\u0635\u0635"}` }] : [],
    ...PALETTES.map((p, i) => ({ value: p.id, label: `${i + 1}. ${p.name}` }))
  ];
  const bgSection = /* @__PURE__ */ React.createElement(Section, { title: background ? "\u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u2014 \u062A\u0644\u0648\u064A\u0646 \u0648\u0636\u0628\u0637" : "\u0635\u0648\u0631\u0629 \u062E\u0644\u0641\u064A\u0629 \u0643\u0627\u0645\u0644\u0629", hint: "\u0627\u0631\u0641\u0639 \u0635\u0648\u0631\u0629\u060C \u0623\u0648 \u0627\u062E\u062A\u0631 \u0645\u0634\u0647\u062F\u0627\u064B \u062C\u0627\u0647\u0632\u0627\u064B \u062B\u0645 \u0644\u0648\u0651\u0646\u0647 \u0645\u0646 \u0647\u0646\u0627" }, /* @__PURE__ */ React.createElement(UploadDrop, { onFile: (file) => onSetBackground(URL.createObjectURL(file)), title: background ? "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0635\u0648\u0631\u0629 \u0627\u0644\u062E\u0644\u0641\u064A\u0629" : "\u0631\u0641\u0639 \u0635\u0648\u0631\u0629 \u062E\u0644\u0641\u064A\u0629", subtitle: "JPG \xB7 PNG \xB7 WEBP" }), background && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(PropGroup, { id: "bg-tint", icon: "\u{1F3A8}", title: "\u062A\u0644\u0648\u064A\u0646 \u0627\u0644\u062E\u0644\u0641\u064A\u0629", defaultOpen: true, summary: background.hue || (background.sat ?? 1) !== 1 ? "\u0645\u0644\u0648\u0651\u0646\u0629" : "\u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u0623\u0635\u0644\u064A\u0629" }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-4 gap-1.5" }, TINTS.map((t) => {
    const on = (background.hue || 0) === t.hue && (background.sat ?? 1) === t.sat;
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: t.label,
        type: "button",
        onClick: () => onChangeBackground({ hue: t.hue, sat: t.sat, bright: 1 }),
        className: `overflow-hidden rounded-lg border text-[10.5px] ${on ? "border-gold-400 text-gold-200" : "border-white/10 text-stone-400"}`
      },
      /* @__PURE__ */ React.createElement("span", { className: "block h-6", style: { background: t.sw } }),
      /* @__PURE__ */ React.createElement("span", { className: "block bg-ink-900 py-1" }, t.label)
    );
  })), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062F\u0631\u062C\u0629 \u0627\u0644\u0644\u0648\u0646", min: -180, max: 180, value: background.hue || 0, onChange: (hue) => onChangeBackground({ hue }), format: (v) => `${v}\xB0`, defaultValue: 0 }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062A\u0634\u0628\u0651\u0639", min: 0, max: 2, step: 0.05, value: background.sat ?? 1, onChange: (sat) => onChangeBackground({ sat }), format: (v) => `${Math.round(v * 100)}%`, defaultValue: 1 }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0625\u0636\u0627\u0621\u0629", min: 0.4, max: 1.6, step: 0.02, value: background.bright ?? 1, onChange: (bright) => onChangeBackground({ bright }), format: (v) => `${Math.round(v * 100)}%`, defaultValue: 1 })), /* @__PURE__ */ React.createElement(PropGroup, { id: "bg-frame", icon: "\u2922", title: "\u0627\u0644\u0625\u0637\u0627\u0631 \u0648\u0627\u0644\u062A\u0639\u062A\u064A\u0645", summary: `${Math.round(background.scale * 100)}% \xB7 \u062A\u0639\u062A\u064A\u0645 ${Math.round(background.dim * 100)}%` }, /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062A\u0643\u0628\u064A\u0631", min: 1, max: 3, step: 0.01, value: background.scale, onChange: (scale) => onChangeBackground({ scale }), format: (v) => `${Math.round(v * 100)}%`, defaultValue: 1 }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0625\u0632\u0627\u062D\u0629 \u0623\u0641\u0642\u064A\u0629", min: -1, max: 1, step: 0.01, value: background.offsetX, onChange: (offsetX) => onChangeBackground({ offsetX }), format: (v) => Math.round(v * 100), defaultValue: 0 }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0625\u0632\u0627\u062D\u0629 \u0639\u0645\u0648\u062F\u064A\u0629", min: -1, max: 1, step: 0.01, value: background.offsetY, onChange: (offsetY) => onChangeBackground({ offsetY }), format: (v) => Math.round(v * 100), defaultValue: 0 }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062A\u0639\u062A\u064A\u0645 \u0627\u0644\u0635\u0648\u0631\u0629", min: 0, max: 0.9, step: 0.01, value: background.dim, onChange: (dim) => onChangeBackground({ dim }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0645\u0632\u062C \u0627\u0644\u0646\u0645\u0637 \u0627\u0644\u0644\u0648\u0646\u064A \u0641\u0648\u0642\u0647\u0627", min: 0, max: 1, step: 0.01, value: background.paletteMix, onChange: (paletteMix) => onChangeBackground({ paletteMix }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(SelectField, { label: "\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u0645\u0632\u062C", value: background.blend, options: BLEND_OPTIONS, onChange: (blend) => onChangeBackground({ blend }) })), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(Button, { onClick: () => onSuggestColors(background.src), className: "text-[12px]" }, "\u{1F3A8} \u0623\u0644\u0648\u0627\u0646 \u0645\u0646 \u0627\u0644\u062E\u0644\u0641\u064A\u0629"), /* @__PURE__ */ React.createElement(Button, { variant: "danger", onClick: onRemoveBackground, className: "text-[12px]" }, "\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u062E\u0644\u0641\u064A\u0629"))));
  return /* @__PURE__ */ React.createElement(React.Fragment, null, background && bgSection, /* @__PURE__ */ React.createElement(SceneGallery, { activeScene: background?.scene, onPick: (src, scene) => onSetBackground(src, { scene, quiet: true, historyKey: "scene-carousel" }) }), /* @__PURE__ */ React.createElement(AIGenerator, { onResult: (src) => onSetBackground(src, { generated: true }) }), !background && bgSection, /* @__PURE__ */ React.createElement(Section, { title: "\u0627\u0644\u0646\u0645\u0637 \u0627\u0644\u0644\u0648\u0646\u064A", hint: `${PALETTES.length} \u0646\u0645\u0637\u0627\u064B \u0644\u0648\u0646\u064A\u0627\u064B + \u0627\u0644\u0646\u0645\u0637 \u0627\u0644\u0645\u0642\u062A\u0631\u062D \u0645\u0646 \u0635\u0648\u0631\u0643` }, /* @__PURE__ */ React.createElement(SelectField, { value: paletteId, onChange: onChangePalette, options }), /* @__PURE__ */ React.createElement(PaletteCarousel, { paletteId, customPalette, onChangePalette })));
}
function PaletteCarousel({ paletteId, customPalette, onChangePalette }) {
  const list = [...customPalette ? [{ id: "custom", ...customPalette, name: `\u2605 ${customPalette.name || "\u0646\u0645\u0637 \u0645\u062E\u0635\u0635"}` }] : [], ...PALETTES];
  const index = Math.max(0, list.findIndex((p) => p.id === paletteId));
  return /* @__PURE__ */ React.createElement(
    Carousel,
    {
      items: list,
      index,
      getKey: (p) => p.id,
      onIndex: (i) => onChangePalette(list[i].id),
      cardWidth: 96,
      cardHeight: 144,
      renderItem: (p) => /* @__PURE__ */ React.createElement("div", { className: "h-full w-full", style: { background: paletteToCss(p) } }),
      caption: (p) => p.name
    }
  );
}
function OverlayPreview({ item }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx2 = c.getContext("2d");
    const g = ctx2.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, "#3a3a48");
    g.addColorStop(1, "#141418");
    ctx2.fillStyle = g;
    ctx2.fillRect(0, 0, c.width, c.height);
    const tmp = document.createElement("canvas");
    tmp.width = c.width;
    tmp.height = c.height;
    const t = tmp.getContext("2d");
    t.scale(c.width / COVER_W, c.height / COVER_H);
    try {
      item.draw(t, COVER_W, COVER_H, rng([...item.id].reduce((v, ch) => v * 31 + ch.charCodeAt(0), 7)));
    } catch (e) {
    }
    ctx2.globalCompositeOperation = item.blend === "source-over" ? "source-over" : item.blend;
    ctx2.globalAlpha = Math.min(1, item.opacity + 0.25);
    ctx2.drawImage(tmp, 0, 0);
  }, [item]);
  return /* @__PURE__ */ React.createElement("canvas", { ref, width: 120, height: 180, className: "h-full w-full" });
}
function LayersTab({ layers, onChangeLayer, onResetLayers, textAboveLayers, onToggleTextAbove, grade, onChangeGrade }) {
  const [group, setGroup] = useState(OVERLAY_GROUPS[0].id);
  const [index, setIndex] = useState(0);
  const items = OVERLAY_GROUPS.find((g) => g.id === group).items;
  const current = items[Math.min(index, items.length - 1)];
  const state = layers[current.id];
  const active = ALL_OVERLAYS.filter((o) => layers[o.id]?.enabled);
  const jump = (id) => {
    const g = OVERLAY_GROUPS.find((x) => x.items.some((o) => o.id === id));
    setGroup(g.id);
    setIndex(g.items.findIndex((o) => o.id === id));
  };
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Section, { title: "\u0627\u0644\u062A\u062F\u0631\u0651\u062C \u0627\u0644\u0644\u0648\u0646\u064A \u0627\u0644\u0633\u064A\u0646\u0645\u0627\u0626\u064A", hint: "\u064A\u0644\u0648\u0651\u0646 \u0627\u0644\u063A\u0644\u0627\u0641 \u0643\u0627\u0645\u0644\u0627\u064B \u0643\u0645\u0627 \u0641\u064A \u0623\u0641\u0644\u0627\u0645 \u0627\u0644\u0633\u064A\u0646\u0645\u0627" }, /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex gap-2 overflow-x-auto pb-1" }, GRADES.map((g) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: g.id,
      type: "button",
      onClick: () => onChangeGrade({ preset: g.id }),
      style: { width: 76 },
      className: `shrink-0 overflow-hidden rounded-xl border text-center transition ${grade.preset === g.id ? "border-gold-400 ring-2 ring-gold-400/30" : "border-white/10"}`
    },
    /* @__PURE__ */ React.createElement("div", { className: "h-8", style: { background: `linear-gradient(135deg, ${g.swatch[0]}, ${g.swatch[1]})` } }),
    /* @__PURE__ */ React.createElement("div", { className: "truncate bg-ink-900 px-1 py-1 text-[11px] text-stone-300" }, g.label)
  ))), grade.preset !== "none" && /* @__PURE__ */ React.createElement(RangeField, { label: "\u0642\u0648\u0629 \u0627\u0644\u062A\u062F\u0631\u0651\u062C", min: 0.05, max: 1, step: 0.01, value: grade.amount, onChange: (amount) => onChangeGrade({ amount }), format: (v) => `${Math.round(v * 100)}%` })), /* @__PURE__ */ React.createElement(
    Section,
    {
      title: "\u0627\u0644\u0637\u0628\u0642\u0627\u062A \u0648\u0627\u0644\u0645\u0624\u062B\u0631\u0627\u062A",
      hint: "\u0627\u0633\u062D\u0628 \u064A\u0645\u064A\u0646\u0627\u064B \u0623\u0648 \u064A\u0633\u0627\u0631\u0627\u064B \u0644\u062A\u0635\u0641\u0651\u062D \u0627\u0644\u0645\u0624\u062B\u0631\u0627\u062A. \u0627\u0636\u063A\u0637 \u0627\u0644\u0645\u0624\u062B\u0631 \u0627\u0644\u0630\u064A \u0641\u064A \u0627\u0644\u0648\u0633\u0637 \u0644\u062A\u0634\u063A\u064A\u0644\u0647 \u0623\u0648 \u0625\u064A\u0642\u0627\u0641\u0647.",
      action: /* @__PURE__ */ React.createElement(Button, { onClick: onResetLayers, className: "!px-2.5 !py-1 text-[11px]" }, "\u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u0643\u0644")
    },
    /* @__PURE__ */ React.createElement(
      ChipStrip,
      {
        items: OVERLAY_GROUPS.map((g) => ({ id: g.id, label: g.label })),
        value: group,
        onChange: (id) => {
          setGroup(id);
          setIndex(0);
        }
      }
    ),
    /* @__PURE__ */ React.createElement(
      Carousel,
      {
        items,
        index,
        getKey: (o) => o.id,
        onIndex: setIndex,
        onActivate: (o) => onChangeLayer(o.id, { enabled: !layers[o.id].enabled }),
        cardWidth: 104,
        cardHeight: 156,
        renderItem: (o) => /* @__PURE__ */ React.createElement("div", { className: "relative h-full w-full" }, /* @__PURE__ */ React.createElement(OverlayPreview, { item: o }), layers[o.id].enabled && /* @__PURE__ */ React.createElement("span", { className: "absolute right-2 top-2 rounded-full bg-gold-400 px-1.5 text-[10px] font-bold text-ink-950" }, "\u0645\u0641\u0639\u0651\u0644")),
        caption: (o) => o.label
      }
    ),
    /* @__PURE__ */ React.createElement("div", { className: `rounded-xl border p-3 transition ${state.enabled ? "border-gold-500/30 bg-gold-400/5" : "border-white/5 bg-ink-900/60"}` }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement(Toggle, { checked: state.enabled, onChange: (enabled) => onChangeLayer(current.id, { enabled }), label: current.label, small: true }), /* @__PURE__ */ React.createElement("span", { className: "text-[11px] tabular-nums text-stone-500", dir: "ltr" }, Math.round(state.opacity * 100), "%")), /* @__PURE__ */ React.createElement(TouchSlider, { className: "mt-2", min: 0, max: 1, step: 0.01, value: state.opacity, disabled: !state.enabled, onChange: (v) => onChangeLayer(current.id, { opacity: v }) })),
    active.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center gap-1.5" }, /* @__PURE__ */ React.createElement("span", { className: "text-[11px] text-stone-500" }, "\u0627\u0644\u0645\u0641\u0639\u0651\u0644 \u0627\u0644\u0622\u0646:"), active.map((o) => /* @__PURE__ */ React.createElement("button", { key: o.id, type: "button", onClick: () => jump(o.id), className: "rounded-full border border-gold-500/40 bg-gold-400/10 px-2 py-0.5 text-[11px] text-gold-200" }, o.label))),
    /* @__PURE__ */ React.createElement(Toggle, { checked: textAboveLayers, onChange: onToggleTextAbove, label: "\u0625\u0628\u0642\u0627\u0621 \u0627\u0644\u0646\u0635\u0648\u0635 \u0641\u0648\u0642 \u0627\u0644\u0645\u0624\u062B\u0631\u0627\u062A (\u0648\u0636\u0648\u062D \u0623\u0639\u0644\u0649)", small: true })
  ));
}
function IconBtn({ children, onClick, active, title, disabled }) {
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      title,
      disabled,
      onClick: (e) => {
        e.stopPropagation();
        onClick();
      },
      className: `grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[13px] transition disabled:opacity-25 ${active ? "text-gold-300" : "text-stone-500 hover:bg-white/5 hover:text-stone-200"}`
    },
    children
  );
}
function Row({ selected, onClick, thumb, label, sub, visible, locked, onToggleVisible, onToggleLock, extra }) {
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      role: "button",
      tabIndex: 0,
      onClick,
      className: `flex items-center gap-2 rounded-xl border px-2 py-1.5 transition ${selected ? "border-gold-400/60 bg-gold-400/10" : "border-transparent hover:bg-white/5"} ${visible ? "" : "opacity-50"}`
    },
    /* @__PURE__ */ React.createElement("div", { className: "grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-[conic-gradient(#1f1b16_25%,#15120f_0_50%,#1f1b16_0_75%,#15120f_0)] bg-[length:10px_10px] text-[13px] text-gold-300" }, thumb),
    /* @__PURE__ */ React.createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ React.createElement("div", { className: "truncate text-[12.5px] text-stone-200" }, label), sub && /* @__PURE__ */ React.createElement("div", { className: "truncate text-[10.5px] text-stone-500" }, sub)),
    extra,
    /* @__PURE__ */ React.createElement(IconBtn, { onClick: onToggleLock, active: locked, title: locked ? "\u0641\u0643 \u0627\u0644\u0642\u0641\u0644" : "\u0642\u0641\u0644 (\u064A\u0645\u0646\u0639 \u0627\u0644\u062A\u062D\u0631\u064A\u0643)" }, locked ? "\u{1F512}" : "\u{1F513}"),
    /* @__PURE__ */ React.createElement(IconBtn, { onClick: onToggleVisible, active: visible, title: visible ? "\u0625\u062E\u0641\u0627\u0621" : "\u0625\u0638\u0647\u0627\u0631" }, visible ? "\u{1F441}" : "\u25CC")
  );
}
function ElementsTab({ texts, images, shapes = [], logo, selectedIds, onSelect, onChangeText, onChangeNode, onMoveImage, onRemoveImage, onDuplicate }) {
  const isSel = (id) => selectedIds.includes(id);
  const pick = (id, e) => onSelect(id, e?.shiftKey);
  const ordered = [...images].reverse();
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Section, { title: "\u0627\u0644\u0639\u0646\u0627\u0635\u0631", hint: "\u0627\u0636\u063A\u0637 \u0644\u0644\u062A\u062D\u062F\u064A\u062F \xB7 \u0627\u0644\u0642\u0641\u0644 \u064A\u0645\u0646\u0639 \u0627\u0644\u062A\u062D\u0631\u064A\u0643 \u0628\u0627\u0644\u062E\u0637\u0623 \xB7 \u0627\u0644\u0639\u064A\u0646 \u062A\u064F\u062E\u0641\u064A \u0627\u0644\u0639\u0646\u0635\u0631" }, /* @__PURE__ */ React.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React.createElement("div", { className: "px-1 pb-1 text-[11px] font-bold text-stone-500" }, "\u0627\u0644\u0646\u0635\u0648\u0635"), TEXT_SLOTS.filter((s) => texts[s.id]).map((slot) => {
    const t = texts[slot.id];
    const id = `text-${slot.id}`;
    return /* @__PURE__ */ React.createElement(
      Row,
      {
        key: slot.id,
        selected: isSel(id),
        onClick: (e) => t.visible !== false && pick(id, e),
        thumb: /* @__PURE__ */ React.createElement("span", { style: { fontFamily: `"${t.font}"`, color: t.color } }, "\u0623"),
        label: slot.label,
        sub: t.text.replace(/\n/g, " \xB7 "),
        visible: t.visible !== false,
        locked: !!t.locked,
        onToggleVisible: () => onChangeText(slot.id, { visible: t.visible === false }),
        onToggleLock: () => onChangeText(slot.id, { locked: !t.locked })
      }
    );
  }), logo && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "px-1 pb-1 pt-3 text-[11px] font-bold text-stone-500" }, "\u0627\u0644\u0634\u0639\u0627\u0631"), /* @__PURE__ */ React.createElement(
    Row,
    {
      selected: isSel("logo"),
      onClick: (e) => pick("logo", e),
      thumb: /* @__PURE__ */ React.createElement("img", { src: logo.src, alt: "", className: "h-full w-full object-contain p-0.5" }),
      label: "\u0627\u0644\u0634\u0639\u0627\u0631",
      visible: logo.visible !== false,
      locked: !!logo.locked,
      onToggleVisible: () => onChangeNode("logo", { visible: logo.visible === false }),
      onToggleLock: () => onChangeNode("logo", { locked: !logo.locked })
    }
  )), shapes.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "px-1 pb-1 pt-3 text-[11px] font-bold text-stone-500" }, "\u0627\u0644\u0632\u062E\u0627\u0631\u0641 (", shapes.length, ")"), [...shapes].reverse().map((sh) => /* @__PURE__ */ React.createElement(
    Row,
    {
      key: sh.id,
      selected: isSel(sh.id),
      onClick: (e) => pick(sh.id, e),
      thumb: /* @__PURE__ */ React.createElement("span", { style: { color: sh.fill && sh.fill !== "rgba(0,0,0,0)" ? sh.fill : sh.stroke } }, "\u2724"),
      label: getShapeDef(sh.kind).label,
      sub: sh.behind ? "\u062E\u0644\u0641 \u0627\u0644\u0635\u0648\u0631" : "\u0623\u0645\u0627\u0645 \u0627\u0644\u0635\u0648\u0631",
      visible: sh.visible !== false,
      locked: !!sh.locked,
      onToggleVisible: () => onChangeNode(sh.id, { visible: sh.visible === false }),
      onToggleLock: () => onChangeNode(sh.id, { locked: !sh.locked }),
      extra: /* @__PURE__ */ React.createElement(IconBtn, { onClick: () => onDuplicate([sh.id]), title: "\u062A\u0643\u0631\u0627\u0631" }, "\u29C9")
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "px-1 pb-1 pt-3 text-[11px] font-bold text-stone-500" }, "\u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u0639\u0646\u0627\u0635\u0631 (", images.length, ")"), ordered.length === 0 && /* @__PURE__ */ React.createElement("p", { className: "px-1 text-[11px] text-stone-600" }, "\u0644\u0627 \u062A\u0648\u062C\u062F \u0635\u0648\u0631 \u0628\u0639\u062F \u2014 \u0623\u0636\u0641\u0647\u0627 \u0645\u0646 \u062A\u0628\u0648\u064A\u0628 \xAB\u0627\u0644\u0635\u0648\u0631\xBB \u0623\u0648 \xAB\u0627\u0644\u0645\u0643\u062A\u0628\u0629\xBB."), ordered.map((img, i) => /* @__PURE__ */ React.createElement(
    Row,
    {
      key: img.id,
      selected: isSel(img.id),
      onClick: (e) => pick(img.id, e),
      thumb: /* @__PURE__ */ React.createElement("img", { src: img.src, alt: "", className: "h-full w-full object-contain p-0.5" }),
      label: img.name,
      sub: img.backdrop?.shape && img.backdrop.shape !== "none" ? "\u0645\u0639 \u0634\u0643\u0644 \u062E\u0644\u0641\u064A" : img.cutout ? "\u0634\u0641\u0627\u0641\u0629" : "\u0635\u0648\u0631\u0629",
      visible: img.visible !== false,
      locked: !!img.locked,
      onToggleVisible: () => onChangeNode(img.id, { visible: img.visible === false }),
      onToggleLock: () => onChangeNode(img.id, { locked: !img.locked }),
      extra: /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(IconBtn, { onClick: () => onMoveImage(img.id, 1), disabled: i === 0, title: "\u0644\u0644\u0623\u0645\u0627\u0645" }, "\u25B2"), /* @__PURE__ */ React.createElement(IconBtn, { onClick: () => onMoveImage(img.id, -1), disabled: i === ordered.length - 1, title: "\u0644\u0644\u062E\u0644\u0641" }, "\u25BC"), /* @__PURE__ */ React.createElement(IconBtn, { onClick: () => onDuplicate([img.id]), title: "\u062A\u0643\u0631\u0627\u0631" }, "\u29C9"), /* @__PURE__ */ React.createElement(IconBtn, { onClick: () => onRemoveImage(img.id), title: "\u062D\u0630\u0641" }, "\u2715"))
    }
  )))));
}
function Preview({ kind, fill, stroke }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) drawShapePreview(ref.current, kind, { fill, stroke });
  }, [kind, fill, stroke]);
  return /* @__PURE__ */ React.createElement("canvas", { ref, width: 120, height: 72, className: "h-[54px] w-full" });
}
const SWATCHES = ["#d4af6a", "#f0ede8", "#000000", "#b3121f", "#8a1c1c", "#2c7a5e", "#1e4f7a", "#5a34c4", "#c8102e", "#ffb347"];
function Swatches({ onPick }) {
  return /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-1.5" }, SWATCHES.map((c) => /* @__PURE__ */ React.createElement("button", { key: c, type: "button", onClick: () => onPick(c), className: "h-6 w-6 rounded-full border border-white/20", style: { background: c } })));
}
const FRAME_ICONS = { none: "\u2205", line: "\u25A2", double: "\u29C8", gold: "\u2726", thick: "\u25A3", inset: "\u25A2", corners: "\u231C", deco: "\u25EB", islamic: "\u2736", dashed: "\u2B1A", tactical: "\u2316", hazard: "\u26A0", classified: "\u25A4", film: "\u{1F39E}" };
const TWO_COLOR_FRAMES = /* @__PURE__ */ new Set(["hazard", "classified", "film"]);
function FrameSection({ frame, onChange }) {
  const f = { ...DEFAULT_FRAME, ...frame || {} };
  const set = (patch) => onChange({ ...f, ...patch, fromTemplate: false });
  return /* @__PURE__ */ React.createElement(Section, { title: "\u0625\u0637\u0627\u0631 \u062D\u0648\u0644 \u0627\u0644\u062A\u0635\u0645\u064A\u0645", hint: "\u062D\u0627\u0641\u0629 \u062A\u062D\u064A\u0637 \u0628\u0627\u0644\u063A\u0644\u0627\u0641 \u0643\u0627\u0645\u0644\u0627\u064B \u2014 \u062A\u0638\u0647\u0631 \u0641\u0648\u0642 \u0643\u0644 \u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0648\u0641\u064A \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0635\u062F\u0651\u0631\u0629" }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-4 gap-1.5" }, FRAME_STYLES.map((st) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: st.id,
      type: "button",
      onClick: () => set({ style: st.id }),
      className: `rounded-lg border px-1 py-1.5 text-[10.5px] leading-tight ${f.style === st.id ? "border-gold-400 bg-gold-400/15 text-gold-200" : "border-white/10 bg-ink-900 text-stone-400"}`
    },
    /* @__PURE__ */ React.createElement("span", { className: "block text-[16px] leading-none" }, FRAME_ICONS[st.id] || "\u25A2"),
    /* @__PURE__ */ React.createElement("span", { className: "mt-1 block truncate" }, st.label)
  ))), f.style !== "none" && /* @__PURE__ */ React.createElement("div", { className: "space-y-3" }, /* @__PURE__ */ React.createElement(ColorField, { label: TWO_COLOR_FRAMES.has(f.style) ? "\u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0623\u0648\u0644" : "\u0644\u0648\u0646 \u0627\u0644\u0625\u0637\u0627\u0631", value: f.color, onChange: (color) => set({ color }) }), /* @__PURE__ */ React.createElement(Swatches, { onPick: (color) => set({ color }) }), TWO_COLOR_FRAMES.has(f.style) && /* @__PURE__ */ React.createElement(ColorField, { label: "\u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u062B\u0627\u0646\u064A", value: f.color2, onChange: (color2) => set({ color2 }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0633\u0645\u0627\u0643\u0629", min: 1, max: 30, value: f.width, onChange: (width) => set({ width }), defaultValue: DEFAULT_FRAME.width }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0628\u0639\u062F \u0639\u0646 \u0627\u0644\u062D\u0627\u0641\u0629", min: 0, max: 160, value: f.margin, onChange: (margin) => set({ margin }), defaultValue: DEFAULT_FRAME.margin }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629", min: 0.1, max: 1, step: 0.01, value: f.opacity, onChange: (opacity) => set({ opacity }), format: (v) => `${Math.round(v * 100)}%`, defaultValue: 1 })));
}
function ShapesTab({ shapes, selectedId, onAddShape, onChangeShape, onRemoveShape, onDuplicate, focusSignal, frame, onChangeFrame }) {
  const [cat, setCat] = useState("lines");
  const selected = shapes.find((s) => s.id === selectedId);
  const editorRef = useRef(null);
  useEffect(() => {
    if (focusSignal && selected && editorRef.current) editorRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focusSignal, selectedId]);
  const set = (patch) => selected && onChangeShape(selected.id, patch);
  const noFill = selected && (!selected.fill || selected.fill === TRANSPARENT);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, selected && /* @__PURE__ */ React.createElement("div", { ref: editorRef, className: "scroll-mt-4" }, /* @__PURE__ */ React.createElement(Section, { title: "\u062A\u062D\u0631\u064A\u0631 \u0627\u0644\u0632\u062E\u0631\u0641\u0629 \u0627\u0644\u0645\u062D\u062F\u062F\u0629", hint: "\u0646\u0642\u0631\u062A\u0627\u0646 \u0639\u0644\u0649 \u0623\u064A \u0632\u062E\u0631\u0641\u0629 \u0641\u064A \u0627\u0644\u063A\u0644\u0627\u0641 \u062A\u0641\u062A\u062D \u062E\u0635\u0627\u0626\u0635\u0647\u0627 \u0647\u0646\u0627" }, /* @__PURE__ */ React.createElement("div", { className: "rounded-xl border border-white/5 bg-ink-900 p-2" }, /* @__PURE__ */ React.createElement(Preview, { kind: selected.kind, fill: selected.fill, stroke: selected.stroke })), /* @__PURE__ */ React.createElement(PropGroup, { id: "s-color", icon: "\u25D0", title: "\u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0648\u0627\u0644\u062D\u062F\u0651", defaultOpen: true, summary: noFill ? "\u0628\u062F\u0648\u0646 \u062A\u0639\u0628\u0626\u0629" : selected.fill }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ React.createElement("span", { className: "text-[12px] text-stone-400" }, "\u0644\u0648\u0646 \u0627\u0644\u062A\u0639\u0628\u0626\u0629"), /* @__PURE__ */ React.createElement(Toggle, { checked: !noFill, onChange: (on) => set({ fill: on ? "#d4af6a" : TRANSPARENT }), label: noFill ? "\u0628\u062F\u0648\u0646" : "", small: true })), !noFill && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(ColorField, { label: "\u0627\u0644\u0644\u0648\u0646", value: selected.fill, onChange: (fill) => set({ fill }) }), /* @__PURE__ */ React.createElement(Swatches, { onPick: (fill) => set({ fill }) })), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0633\u0645\u0627\u0643\u0629 \u0627\u0644\u062D\u062F\u0651", min: 0, max: 30, step: 0.5, value: selected.strokeWidth, onChange: (strokeWidth) => set({ strokeWidth, stroke: selected.stroke === TRANSPARENT ? "#d4af6a" : selected.stroke }) }), selected.strokeWidth > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(ColorField, { label: "\u0644\u0648\u0646 \u0627\u0644\u062D\u062F\u0651", value: selected.stroke === TRANSPARENT ? "#d4af6a" : selected.stroke, onChange: (stroke) => set({ stroke }) }), /* @__PURE__ */ React.createElement(Swatches, { onPick: (stroke) => set({ stroke }) }))), /* @__PURE__ */ React.createElement(PropGroup, { id: "s-size", icon: "\u2922", title: "\u0627\u0644\u062D\u062C\u0645 \u0648\u0627\u0644\u062F\u0648\u0631\u0627\u0646 \u0648\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629", defaultOpen: true, summary: `${Math.round(selected.width)}\xD7${Math.round(selected.height)}` }, /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0639\u0631\u0636", min: 10, max: 1200, value: Math.round(selected.width), onChange: (width) => set({ width }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0627\u0631\u062A\u0641\u0627\u0639", min: 4, max: 1600, value: Math.round(selected.height), onChange: (height) => set({ height }) }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u062A\u062F\u0648\u064A\u0631", min: -180, max: 180, value: Math.round(selected.rotation), onChange: (rotation) => set({ rotation }), format: (v) => `${v}\xB0`, defaultValue: 0 }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629", min: 0.05, max: 1, step: 0.01, value: selected.opacity, onChange: (opacity) => set({ opacity }), format: (v) => `${Math.round(v * 100)}%` })), /* @__PURE__ */ React.createElement(Toggle, { checked: !!selected.shadow, onChange: (shadow) => set({ shadow }), label: "\u0638\u0644", small: true }), /* @__PURE__ */ React.createElement(Toggle, { checked: !!selected.behind, onChange: (behind) => set({ behind }), label: "\u062E\u0644\u0641 \u0627\u0644\u0635\u0648\u0631", small: true }), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(Button, { onClick: () => set({ x: 500 }) }, "\u062A\u0648\u0633\u064A\u0637 \u0623\u0641\u0642\u064A"), /* @__PURE__ */ React.createElement(Button, { onClick: () => onDuplicate([selected.id]) }, "\u29C9 \u062A\u0643\u0631\u0627\u0631"), /* @__PURE__ */ React.createElement(Button, { variant: "danger", onClick: () => onRemoveShape(selected.id), className: "col-span-2" }, "\u062D\u0630\u0641 \u0627\u0644\u0632\u062E\u0631\u0641\u0629")))), onChangeFrame && /* @__PURE__ */ React.createElement(FrameSection, { frame, onChange: onChangeFrame }), /* @__PURE__ */ React.createElement(Section, { title: "\u0625\u0636\u0627\u0641\u0629 \u0632\u062E\u0631\u0641\u0629", hint: "\u062E\u0637\u0648\u0637 \u0648\u0641\u0648\u0627\u0635\u0644 \u0648\u0625\u0637\u0627\u0631\u0627\u062A \u0648\u0632\u0648\u0627\u064A\u0627 \u0648\u0623\u0634\u0643\u0627\u0644 \u0648\u0631\u0645\u0648\u0632 \u2014 \u0643\u0644\u0647\u0627 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u062A\u0644\u0648\u064A\u0646 \u0648\u0627\u0644\u062A\u0645\u062F\u064A\u062F" }, /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex gap-1 overflow-x-auto pb-1" }, SHAPE_CATEGORIES.map((c) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: c.id,
      type: "button",
      onClick: () => setCat(c.id),
      className: `shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[12px] transition ${cat === c.id ? "bg-gold-400 font-bold text-ink-950" : "border border-white/10 bg-ink-900 text-stone-400"}`
    },
    c.label
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-3 gap-2" }, SHAPE_LIBRARY.filter((s) => s.cat === cat).map((s) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: s.id,
      type: "button",
      onClick: () => onAddShape(s.id),
      className: "rounded-xl border border-white/10 bg-ink-900 p-1.5 transition hover:border-gold-500/50"
    },
    /* @__PURE__ */ React.createElement(Preview, { kind: s.id }),
    /* @__PURE__ */ React.createElement("div", { className: "mt-1 truncate text-[11px] text-stone-400" }, s.label)
  )))));
}
const PANEL_TABS = [
  { id: "templates", label: "\u0627\u0644\u0642\u0648\u0627\u0644\u0628", icon: "\u2605" },
  { id: "typography", label: "\u0627\u0644\u0646\u0635\u0648\u0635", icon: "\u062A" },
  { id: "compositing", label: "\u0627\u0644\u0635\u0648\u0631", icon: "\u25D0" },
  { id: "shapes", label: "\u0627\u0644\u0632\u062E\u0627\u0631\u0641", icon: "\u2724" },
  { id: "library", label: "\u0627\u0644\u0645\u0643\u062A\u0628\u0629", icon: "\u271A" },
  { id: "palettes", label: "\u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A", icon: "\u25A6" },
  { id: "layers", label: "\u0627\u0644\u0645\u0624\u062B\u0631\u0627\u062A", icon: "\u2604" },
  { id: "logo", label: "\u0627\u0644\u0634\u0639\u0627\u0631", icon: "\u25C8" },
  { id: "elements", label: "\u0627\u0644\u0639\u0646\u0627\u0635\u0631", icon: "\u274F" }
];
const PANEL_MIN = 20;
const PANEL_MAX = 78;
const PANEL_DEFAULT = 34;
const PANEL_TALL = 66;
function useIsDesktop() {
  const q = "(min-width: 1024px)";
  const [d, setD] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setD(m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return d;
}
function loadPanelHeight() {
  try {
    const v = Number(localStorage.getItem("cover.panelH"));
    if (v >= PANEL_MIN && v <= PANEL_MAX) return v;
  } catch (e) {
  }
  return PANEL_DEFAULT;
}
function ControlPanel(props) {
  const [localTab] = useState("templates");
  const tab = props.activeTab || localTab;
  const current = PANEL_TABS.find((t) => t.id === tab);
  const asideRef = useRef(null);
  const isDesktop = useIsDesktop();
  const startDrag = (e) => {
    if (isDesktop) return;
    const box = asideRef.current?.parentElement?.getBoundingClientRect();
    if (!box) return;
    e.preventDefault();
    let raf = 0;
    const move = (ev) => {
      const pct = Math.max(PANEL_MIN, Math.min(PANEL_MAX, (box.bottom - ev.clientY) / box.height * 100));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => props.onResize(pct));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      props.onResizeEnd?.();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  return /* @__PURE__ */ React.createElement(
    "aside",
    {
      ref: asideRef,
      className: `w-full shrink-0 flex-col border-t border-white/10 bg-ink-900 lg:flex lg:h-auto lg:w-[380px] lg:border-l lg:border-t-0 lg:border-white/5 ${props.open ? "flex" : "hidden"}`,
      style: isDesktop ? void 0 : { height: `${props.heightPct}%` }
    },
    /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "flex shrink-0 touch-none justify-center pb-0.5 lg:hidden",
        style: { cursor: "row-resize", paddingTop: 6 },
        onPointerDown: startDrag,
        title: "\u0627\u0633\u062D\u0628 \u0644\u062A\u063A\u064A\u064A\u0631 \u062D\u062C\u0645 \u0627\u0644\u0644\u0648\u062D\u0629"
      },
      /* @__PURE__ */ React.createElement("span", { className: "w-12 rounded-full", style: { height: 4, background: "rgba(255,255,255,0.25)" } })
    ),
    /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "flex shrink-0 touch-none items-center justify-between gap-2 border-b border-white/5 px-3 pb-0.5 lg:px-4 lg:py-3",
        onPointerDown: (e) => !e.target.closest("button") && startDrag(e)
      },
      /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2 text-[14px] font-bold text-gold-300 lg:text-[15px]" }, /* @__PURE__ */ React.createElement("span", null, current?.icon), current?.label),
      /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1 lg:hidden" }, /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: props.onToggleTall,
          className: "rounded-lg px-2.5 py-1 text-[12px] text-stone-400 hover:bg-white/5",
          title: "\u062A\u0643\u0628\u064A\u0631/\u062A\u0635\u063A\u064A\u0631 \u0627\u0644\u0644\u0648\u062D\u0629"
        },
        props.heightPct > 50 ? "\u2B07 \u062A\u0635\u063A\u064A\u0631" : "\u2B06 \u062A\u0643\u0628\u064A\u0631"
      ), /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: props.onClose,
          className: "rounded-lg px-2.5 py-1 text-[12px] text-stone-400 hover:bg-white/5",
          title: "\u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u0644\u0648\u062D\u0629"
        },
        "\u2715"
      ))
    ),
    /* @__PURE__ */ React.createElement("div", { className: "scroll-thin min-h-0 flex-1 space-y-4 overflow-y-auto p-3 lg:p-4" }, tab === "elements" && /* @__PURE__ */ React.createElement(
      ElementsTab,
      {
        texts: props.texts,
        images: props.images,
        shapes: props.shapes,
        logo: props.logo,
        selectedIds: props.selectedIds,
        onSelect: props.onSelect,
        onChangeText: props.onChangeText,
        onChangeNode: props.onChangeNode,
        onMoveImage: props.onMoveImage,
        onRemoveImage: props.onRemoveImage,
        onDuplicate: props.onDuplicate
      }
    ), tab === "shapes" && /* @__PURE__ */ React.createElement(
      ShapesTab,
      {
        shapes: props.shapes,
        selectedId: props.selectedId,
        onAddShape: props.onAddShape,
        onChangeShape: props.onChangeNode,
        onRemoveShape: props.onRemoveShape,
        onDuplicate: props.onDuplicate,
        focusSignal: props.focusSignal,
        frame: props.frame,
        onChangeFrame: props.onChangeFrame
      }
    ), tab === "templates" && /* @__PURE__ */ React.createElement(TemplatesTab, { onApplyTemplate: props.onApplyTemplate, activeTemplateId: props.activeTemplateId, sample: props.titleText, getDoc: props.getDoc, onNotify: props.onNotify }), tab === "typography" && /* @__PURE__ */ React.createElement(
      TypographyTab,
      {
        texts: props.texts,
        onChangeText: props.onChangeText,
        onSelect: props.onSelect,
        openSlot: props.openSlot,
        onOpenSlot: props.onOpenSlot,
        focusSignal: props.focusSignal
      }
    ), tab === "compositing" && /* @__PURE__ */ React.createElement(
      CompositingTab,
      {
        images: props.images,
        selectedId: props.selectedId,
        onSelect: props.onSelect,
        onAddImage: props.onAddImage,
        onChangeNode: props.onChangeNode,
        onRemoveImage: props.onRemoveImage,
        onMoveImage: props.onMoveImage,
        autoColors: props.autoColors,
        onToggleAutoColors: props.onToggleAutoColors,
        onSuggestColors: props.onSuggestColors,
        paletteLight: props.paletteLight,
        onOpenCutout: props.onOpenCutout,
        focusSignal: props.focusSignal
      }
    ), tab === "library" && /* @__PURE__ */ React.createElement(LibraryTab, { onAddImage: props.onAddImage }), tab === "palettes" && /* @__PURE__ */ React.createElement(
      PalettesTab,
      {
        paletteId: props.paletteId,
        customPalette: props.customPalette,
        onChangePalette: props.onChangePalette,
        background: props.background,
        onSetBackground: props.onSetBackground,
        onChangeBackground: props.onChangeBackground,
        onRemoveBackground: props.onRemoveBackground,
        onSuggestColors: props.onSuggestColors
      }
    ), tab === "layers" && /* @__PURE__ */ React.createElement(
      LayersTab,
      {
        layers: props.layers,
        onChangeLayer: props.onChangeLayer,
        onResetLayers: props.onResetLayers,
        textAboveLayers: props.textAboveLayers,
        onToggleTextAbove: props.onToggleTextAbove,
        grade: props.grade,
        onChangeGrade: props.onChangeGrade
      }
    ), tab === "logo" && /* @__PURE__ */ React.createElement(LogoTab, { logo: props.logo, onSetLogo: props.onSetLogo, onChangeNode: props.onChangeNode, onRemoveLogo: props.onRemoveLogo, onSelect: props.onSelect }))
  );
}
function RailButton({ icon, label, onClick, active, disabled, gold, badge }) {
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick,
      disabled,
      title: label,
      className: `relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] leading-tight transition disabled:opacity-25 ${gold ? "bg-gold-400 font-bold text-ink-950 hover:bg-gold-300" : active ? "bg-gold-400/15 text-gold-300" : "text-stone-400 hover:bg-white/5 hover:text-stone-200"}`
    },
    /* @__PURE__ */ React.createElement("span", { className: "text-[17px] leading-none" }, icon),
    /* @__PURE__ */ React.createElement("span", { className: "w-full truncate px-0.5 text-center" }, label),
    badge > 0 && /* @__PURE__ */ React.createElement("span", { className: "absolute left-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold-500 px-1 text-[9px] font-bold text-ink-950" }, badge)
  );
}
function SideRail({
  tab,
  panelOpen,
  onTab,
  layersCount,
  onWizard,
  onShuffle,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onPreview,
  onMockup,
  onOpen,
  onSave,
  onExport,
  exporting
}) {
  return /* @__PURE__ */ React.createElement("nav", { className: "scroll-thin z-40 flex h-full w-16 shrink-0 flex-col items-center gap-1 overflow-y-auto border-l border-white/5 bg-ink-900 px-1.5 py-2" }, /* @__PURE__ */ React.createElement("div", { className: "mb-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-600 text-lg font-bold text-ink-950", title: "\u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0627\u0644\u0623\u063A\u0644\u0641\u0629 \u2014 \u062A\u0637\u0648\u064A\u0631 \u0623\u0628\u0648 \u0639\u0628\u062F\u0627\u0644\u0644\u0647 \u0627\u0644\u0634\u0627\u0645\u064A" }, "\u063A"), PANEL_TABS.map((t) => /* @__PURE__ */ React.createElement(
    RailButton,
    {
      key: t.id,
      icon: t.icon,
      label: t.label,
      active: tab === t.id && panelOpen,
      badge: t.id === "layers" ? layersCount : 0,
      onClick: () => onTab(t.id)
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "my-1 h-px w-8 shrink-0 bg-white/10" }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u2726", label: "\u0627\u0644\u0645\u0639\u0627\u0644\u062C", onClick: onWizard }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u{1F3B2}", label: "\u062A\u0635\u0645\u064A\u0645 \u0622\u062E\u0631", onClick: onShuffle }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u21B6", label: "\u062A\u0631\u0627\u062C\u0639", onClick: onUndo, disabled: !canUndo }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u21B7", label: "\u0625\u0639\u0627\u062F\u0629", onClick: onRedo, disabled: !canRedo }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u{1F441}", label: "\u0645\u0634\u0627\u0647\u062F\u0629", onClick: onPreview }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u{1F4D6}", label: "\u0645\u062C\u0633\u0651\u0645", onClick: onMockup }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u{1F4C2}", label: "\u0641\u062A\u062D", onClick: onOpen }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u{1F4BE}", label: "\u062D\u0641\u0638", onClick: onSave }), /* @__PURE__ */ React.createElement(RailButton, { icon: "\u2B07", label: exporting ? "\u2026" : "\u062A\u062D\u0645\u064A\u0644", onClick: onExport, gold: true, disabled: exporting }));
}
const ALIGN = [
  { id: "right", icon: "\u21E5", title: "\u0645\u062D\u0627\u0630\u0627\u0629 \u0644\u0644\u064A\u0645\u064A\u0646" },
  { id: "centerH", icon: "\u21D4", title: "\u062A\u0648\u0633\u064A\u0637 \u0623\u0641\u0642\u064A" },
  { id: "left", icon: "\u21E4", title: "\u0645\u062D\u0627\u0630\u0627\u0629 \u0644\u0644\u064A\u0633\u0627\u0631" },
  { id: "top", icon: "\u2912", title: "\u0645\u062D\u0627\u0630\u0627\u0629 \u0644\u0644\u0623\u0639\u0644\u0649" },
  { id: "centerV", icon: "\u21D5", title: "\u062A\u0648\u0633\u064A\u0637 \u0639\u0645\u0648\u062F\u064A" },
  { id: "bottom", icon: "\u2913", title: "\u0645\u062D\u0627\u0630\u0627\u0629 \u0644\u0644\u0623\u0633\u0641\u0644" }
];
function Btn({ children, onClick, title, danger, active }) {
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      title,
      onClick,
      className: `grid h-9 min-w-9 shrink-0 place-items-center rounded-lg px-1.5 text-[15px] transition ${danger ? "text-red-300 hover:bg-red-950/60" : active ? "bg-gold-400/20 text-gold-300" : "text-stone-300 hover:bg-white/10 hover:text-gold-200"}`
    },
    children
  );
}
const Sep = () => /* @__PURE__ */ React.createElement("span", { className: "mx-0.5 h-5 w-px shrink-0 bg-white/10" });
function TopBar({
  count,
  label,
  onAlign,
  onNudge,
  onDuplicate,
  canDuplicate,
  onDelete,
  onLock,
  onDeselect,
  onOpenProps,
  snapping,
  onToggleSnapping,
  multiSelect,
  onToggleMulti,
  zoom,
  onZoom
}) {
  return /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex h-12 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-white/5 bg-ink-900/90 px-2" }, count > 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onOpenProps, className: "shrink-0 whitespace-nowrap rounded-lg bg-gold-400/10 px-2.5 py-1.5 text-[12px] text-gold-300", title: "\u0641\u062A\u062D \u0627\u0644\u062E\u0635\u0627\u0626\u0635" }, "\u270E ", count > 1 ? `${count} \u0639\u0646\u0627\u0635\u0631` : label), /* @__PURE__ */ React.createElement(Sep, null), ALIGN.map((a) => /* @__PURE__ */ React.createElement(Btn, { key: a.id, title: a.title, onClick: () => onAlign(a.id) }, a.icon)), /* @__PURE__ */ React.createElement(Sep, null), /* @__PURE__ */ React.createElement(Btn, { title: "\u062A\u062D\u0631\u064A\u0643 \u0644\u0644\u0623\u0639\u0644\u0649", onClick: () => onNudge(0, -4) }, "\u2191"), /* @__PURE__ */ React.createElement(Btn, { title: "\u062A\u062D\u0631\u064A\u0643 \u0644\u0644\u0623\u0633\u0641\u0644", onClick: () => onNudge(0, 4) }, "\u2193"), /* @__PURE__ */ React.createElement(Btn, { title: "\u062A\u062D\u0631\u064A\u0643 \u0644\u0644\u064A\u0645\u064A\u0646", onClick: () => onNudge(4, 0) }, "\u2192"), /* @__PURE__ */ React.createElement(Btn, { title: "\u062A\u062D\u0631\u064A\u0643 \u0644\u0644\u064A\u0633\u0627\u0631", onClick: () => onNudge(-4, 0) }, "\u2190"), /* @__PURE__ */ React.createElement(Sep, null), /* @__PURE__ */ React.createElement(Btn, { title: snapping ? "\u0627\u0644\u0645\u062D\u0627\u0630\u0627\u0629 \u0627\u0644\u0630\u0643\u064A\u0629 \u0645\u0641\u0639\u0651\u0644\u0629" : "\u0627\u0644\u0645\u062D\u0627\u0630\u0627\u0629 \u0627\u0644\u0630\u0643\u064A\u0629 \u0645\u0639\u0637\u0651\u0644\u0629", onClick: onToggleSnapping, active: snapping }, "\u{1F9F2}"), canDuplicate && /* @__PURE__ */ React.createElement(Btn, { title: "\u062A\u0643\u0631\u0627\u0631", onClick: onDuplicate }, "\u29C9"), /* @__PURE__ */ React.createElement(Btn, { title: "\u0642\u0641\u0644", onClick: onLock }, "\u{1F512}"), /* @__PURE__ */ React.createElement(Btn, { title: "\u062D\u0630\u0641 / \u0625\u062E\u0641\u0627\u0621", onClick: onDelete, danger: true }, "\u{1F5D1}"), /* @__PURE__ */ React.createElement(Btn, { title: "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062A\u062D\u062F\u064A\u062F", onClick: onDeselect }, "\u2715")) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: "min-w-0 truncate px-1 text-[11.5px] text-stone-500" }, "\u0627\u0636\u063A\u0637 \u0639\u0646\u0635\u0631\u0627\u064B \u0644\u062A\u062D\u062F\u064A\u062F\u0647 \xB7 \u0646\u0642\u0631\u062A\u0627\u0646 \u0644\u062E\u0635\u0627\u0626\u0635\u0647"), /* @__PURE__ */ React.createElement(Btn, { title: snapping ? "\u0627\u0644\u0645\u062D\u0627\u0630\u0627\u0629 \u0627\u0644\u0630\u0643\u064A\u0629 \u0645\u0641\u0639\u0651\u0644\u0629" : "\u0627\u0644\u0645\u062D\u0627\u0630\u0627\u0629 \u0627\u0644\u0630\u0643\u064A\u0629 \u0645\u0639\u0637\u0651\u0644\u0629", onClick: onToggleSnapping, active: snapping }, "\u{1F9F2}")), /* @__PURE__ */ React.createElement(Btn, { title: "\u062A\u062D\u062F\u064A\u062F \u0645\u062A\u0639\u062F\u062F \u0628\u0627\u0644\u0644\u0645\u0633", onClick: onToggleMulti, active: multiSelect }, "\u29C8"), /* @__PURE__ */ React.createElement("div", { className: "mr-auto flex shrink-0 items-center gap-0.5 pr-2" }, /* @__PURE__ */ React.createElement(Btn, { title: "\u062A\u0635\u063A\u064A\u0631", onClick: () => onZoom(-1) }, "\u2212"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => onZoom(0), className: "w-12 shrink-0 text-center text-[12px] tabular-nums text-stone-300", dir: "ltr", title: "\u0645\u0644\u0627\u0621\u0645\u0629" }, Math.round(zoom * 100), "%"), /* @__PURE__ */ React.createElement(Btn, { title: "\u062A\u0643\u0628\u064A\u0631", onClick: () => onZoom(1) }, "+")));
}
const QB_SELECT = "h-8 shrink-0 rounded-lg border border-white/10 bg-ink-950 px-2 text-[12px] text-stone-200 outline-none focus:border-gold-500/60";
function QbLabel({ children }) {
  return /* @__PURE__ */ React.createElement("span", { className: "shrink-0 text-[10.5px] text-stone-500" }, children);
}
function QuickBar({ kind, value, onChange }) {
  if (!value) return null;
  if (kind === "text") {
    const size = value.size || 40;
    const stepSize = (dir) => onChange({ size: Math.max(12, Math.min(260, size + dir * 2)) });
    return /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex h-11 shrink-0 items-center gap-2 overflow-x-auto border-b border-white/5 bg-ink-800/80 px-2" }, /* @__PURE__ */ React.createElement(
      "select",
      {
        className: `${QB_SELECT} max-w-[128px]`,
        value: value.font,
        onChange: (e) => onChange({ font: e.target.value, weight: closestWeight(e.target.value, value.weight) }),
        style: { fontFamily: `"${value.font}"` }
      },
      ARABIC_FONTS.map((f) => /* @__PURE__ */ React.createElement("option", { key: f.family, value: f.family }, f.label))
    ), /* @__PURE__ */ React.createElement("div", { className: "flex shrink-0 items-center gap-1" }, /* @__PURE__ */ React.createElement(StepButton, { dir: -1, onStep: stepSize, disabled: size <= 12 }), /* @__PURE__ */ React.createElement("span", { className: "w-9 text-center text-[12px] tabular-nums text-stone-200", dir: "ltr" }, size), /* @__PURE__ */ React.createElement(StepButton, { dir: 1, onStep: stepSize, disabled: size >= 260 })), /* @__PURE__ */ React.createElement("label", { className: "flex shrink-0 items-center gap-1.5" }, /* @__PURE__ */ React.createElement(QbLabel, null, "\u0644\u0648\u0646"), /* @__PURE__ */ React.createElement("input", { type: "color", className: "h-7 w-7 cursor-pointer rounded-md border border-white/15 bg-transparent p-0", value: value.color, onChange: (e) => onChange({ color: e.target.value }) })), /* @__PURE__ */ React.createElement("select", { className: QB_SELECT, value: value.effect || "none", onChange: (e) => onChange({ effect: e.target.value }) }, TEXT_EFFECTS.map((fx) => /* @__PURE__ */ React.createElement("option", { key: fx.id, value: fx.id }, "\u2726 ", fx.label))), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => onChange({ shadow: !value.shadow }),
        className: `h-8 shrink-0 rounded-lg px-2.5 text-[12px] ${value.shadow ? "bg-gold-400/20 text-gold-200" : "border border-white/10 text-stone-400"}`
      },
      "\u0638\u0644"
    ));
  }
  const isShape = kind === "shape";
  const scale = value.scale ?? 1;
  const opacity = value.opacity ?? 1;
  const stepScale = (dir) => {
    if (isShape) {
      const f = dir > 0 ? 1.05 : 1 / 1.05;
      onChange({ width: Math.max(10, value.width * f), height: Math.max(4, value.height * f) });
    } else onChange({ scale: Math.max(0.1, Math.min(3, Math.round((scale + dir * 0.03) * 100) / 100)) });
  };
  const stepOpacity = (dir) => onChange({ opacity: Math.max(0.05, Math.min(1, Math.round((opacity + dir * 0.05) * 100) / 100)) });
  return /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex h-11 shrink-0 items-center gap-3 overflow-x-auto border-b border-white/5 bg-ink-800/80 px-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex shrink-0 items-center gap-1" }, /* @__PURE__ */ React.createElement(QbLabel, null, "\u0627\u0644\u062D\u062C\u0645"), /* @__PURE__ */ React.createElement(StepButton, { dir: -1, onStep: stepScale }), !isShape && /* @__PURE__ */ React.createElement("span", { className: "w-10 text-center text-[12px] tabular-nums text-stone-200", dir: "ltr" }, Math.round(scale * 100), "%"), /* @__PURE__ */ React.createElement(StepButton, { dir: 1, onStep: stepScale })), /* @__PURE__ */ React.createElement("div", { className: "flex shrink-0 items-center gap-1" }, /* @__PURE__ */ React.createElement(QbLabel, null, "\u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629"), /* @__PURE__ */ React.createElement(StepButton, { dir: -1, onStep: stepOpacity, disabled: opacity <= 0.05 }), /* @__PURE__ */ React.createElement("span", { className: "w-10 text-center text-[12px] tabular-nums text-stone-200", dir: "ltr" }, Math.round(opacity * 100), "%"), /* @__PURE__ */ React.createElement(StepButton, { dir: 1, onStep: stepOpacity, disabled: opacity >= 1 })), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => onChange({ rotation: 0 }), className: "h-8 shrink-0 rounded-lg border border-white/10 px-2.5 text-[12px] text-stone-400" }, "\u062A\u0635\u0641\u064A\u0631 \u0627\u0644\u062F\u0648\u0631\u0627\u0646"), isShape && /* @__PURE__ */ React.createElement("label", { className: "flex shrink-0 items-center gap-1.5" }, /* @__PURE__ */ React.createElement(QbLabel, null, "\u0644\u0648\u0646"), /* @__PURE__ */ React.createElement("input", { type: "color", className: "h-7 w-7 cursor-pointer rounded-md border border-white/15 bg-transparent p-0", value: value.fill && value.fill.startsWith("#") ? value.fill : "#d4af6a", onChange: (e) => onChange({ fill: e.target.value }) })));
}
function QuickWizard({ onRun, onClose }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("horror");
  const [file, setFile] = useState(null);
  const [removeBg, setRemoveBg] = useState(true);
  const [useAI, setUseAI] = useState(false);
  const [aiPrompt, setAiPrompt] = useState(AI_PRESETS[0].prompt);
  const [progress, setProgress] = useState(null);
  const busy = !!progress;
  const run = async () => {
    setProgress({ label: "\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u0635\u0645\u064A\u0645\u2026", percent: 5 });
    try {
      await onRun(
        { title: title.trim(), author: author.trim(), category, file, removeBg, aiPrompt: useAI ? aiPrompt : "" },
        (label, percent) => setProgress({ label, percent: percent ?? 50 })
      );
      onClose();
    } catch (err) {
      setProgress(null);
      alert(err?.message || "\u062D\u062F\u062B \u062E\u0637\u0623");
    }
  };
  const input = "w-full rounded-xl border border-white/10 bg-ink-900 px-4 py-3 text-[15px] text-stone-100 outline-none placeholder:text-stone-600 focus:border-gold-500/60";
  return /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" }, /* @__PURE__ */ React.createElement("div", { className: "scroll-thin max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-gold-500/20 bg-ink-900 p-6 shadow-2xl" }, /* @__PURE__ */ React.createElement("div", { className: "mb-5 flex items-start justify-between gap-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", { className: "text-xl font-bold text-gold-300" }, "\u2726 \u0627\u0644\u0645\u0639\u0627\u0644\u062C \u0627\u0644\u0633\u0631\u064A\u0639"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-[13px] text-stone-400" }, "\u0627\u0643\u062A\u0628 \u0628\u064A\u0627\u0646\u0627\u062A \u0643\u062A\u0627\u0628\u0643 \u0648\u0627\u062E\u062A\u0631 \u0646\u0648\u0639\u0647\u060C \u0648\u0633\u0646\u0635\u0645\u0651\u0645 \u0627\u0644\u063A\u0644\u0627\u0641 \u0644\u0643 \u2014 \u062B\u0645 \u0639\u062F\u0651\u0644 \u0645\u0627 \u062A\u0634\u0627\u0621.")), !busy && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onClose, className: "rounded-lg px-2 py-1 text-stone-500 hover:bg-white/5 hover:text-stone-200" }, "\u2715")), /* @__PURE__ */ React.createElement("div", { className: "space-y-4" }, /* @__PURE__ */ React.createElement("label", { className: "block" }, /* @__PURE__ */ React.createElement("span", { className: "mb-1.5 block text-[12px] text-stone-400" }, "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0643\u062A\u0627\u0628"), /* @__PURE__ */ React.createElement("input", { className: input, value: title, onChange: (e) => setTitle(e.target.value), placeholder: "\u0645\u062B\u0627\u0644: \u0638\u0644\u0627\u0644 \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0627\u0644\u0623\u062E\u064A\u0631\u0629", autoFocus: true })), /* @__PURE__ */ React.createElement("label", { className: "block" }, /* @__PURE__ */ React.createElement("span", { className: "mb-1.5 block text-[12px] text-stone-400" }, "\u0627\u0633\u0645 \u0627\u0644\u0645\u0624\u0644\u0641 \u0623\u0648 \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0641\u0631\u0639\u064A"), /* @__PURE__ */ React.createElement("input", { className: input, value: author, onChange: (e) => setAuthor(e.target.value), placeholder: "\u0645\u062B\u0627\u0644: \u0631\u0648\u0627\u064A\u0629 \u2014 \u0623\u062D\u0645\u062F \u0645\u062D\u0645\u062F" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "mb-1.5 block text-[12px] text-stone-400" }, "\u0646\u0648\u0639 \u0627\u0644\u0643\u062A\u0627\u0628"), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-3 gap-2" }, TEMPLATE_CATEGORIES.filter((c) => c.id !== "all").map((c) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: c.id,
      type: "button",
      onClick: () => setCategory(c.id),
      className: `rounded-xl py-2.5 text-[13px] transition ${category === c.id ? "bg-gold-400 font-bold text-ink-950" : "border border-white/10 bg-ink-800 text-stone-300 hover:border-gold-500/40"}`
    },
    c.label
  )))), /* @__PURE__ */ React.createElement("div", { className: "rounded-2xl border border-white/5 bg-ink-800/60 p-4" }, /* @__PURE__ */ React.createElement("span", { className: "mb-2 block text-[12px] text-stone-400" }, "\u0635\u0648\u0631\u0629 \u0631\u0626\u064A\u0633\u064A\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A) \u2014 \u0634\u062E\u0635 \u0623\u0648 \u0639\u0646\u0635\u0631"), /* @__PURE__ */ React.createElement("label", { className: "flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-gold-600/40 px-4 py-3 hover:border-gold-400" }, /* @__PURE__ */ React.createElement("span", { className: "text-lg text-gold-300" }, "\uFF0B"), /* @__PURE__ */ React.createElement("span", { className: "truncate text-[13px] text-stone-300" }, file ? file.name : "\u0627\u062E\u062A\u0631 \u0635\u0648\u0631\u0629"), /* @__PURE__ */ React.createElement("input", { type: "file", accept: "image/*", hidden: true, onChange: (e) => setFile(e.target.files?.[0] || null) })), file && /* @__PURE__ */ React.createElement("div", { className: "mt-3" }, /* @__PURE__ */ React.createElement(Toggle, { checked: removeBg, onChange: setRemoveBg, label: "\u0625\u0632\u0627\u0644\u0629 \u062E\u0644\u0641\u064A\u0629 \u0627\u0644\u0635\u0648\u0631\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B", small: true }))), /* @__PURE__ */ React.createElement("div", { className: "rounded-2xl border border-white/5 bg-ink-800/60 p-4" }, /* @__PURE__ */ React.createElement(Toggle, { checked: useAI, onChange: setUseAI, label: "\u062A\u0648\u0644\u064A\u062F \u062E\u0644\u0641\u064A\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", small: true }), useAI && /* @__PURE__ */ React.createElement("div", { className: "mt-3 space-y-2" }, /* @__PURE__ */ React.createElement(
    "select",
    {
      value: aiPrompt,
      onChange: (e) => setAiPrompt(e.target.value),
      className: "w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-stone-200 outline-none"
    },
    AI_PRESETS.map((p) => /* @__PURE__ */ React.createElement("option", { key: p.label, value: p.prompt }, p.label))
  ), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-stone-500" }, "\u064A\u0633\u062A\u063A\u0631\u0642 15\u201360 \u062B\u0627\u0646\u064A\u0629 \u0648\u064A\u062D\u062A\u0627\u062C \u0625\u0646\u062A\u0631\u0646\u062A."))), busy ? /* @__PURE__ */ React.createElement(ProgressBar, { percent: progress.percent, label: progress.label }) : /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: run,
      className: "w-full rounded-2xl bg-gradient-to-l from-gold-300 to-gold-500 py-3.5 text-[15px] font-bold text-ink-950 shadow-[0_10px_40px_rgba(212,175,106,.3)] transition hover:brightness-110"
    },
    "\u0635\u0645\u0651\u0645 \u0627\u0644\u063A\u0644\u0627\u0641"
  ), !busy && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onClose, className: "w-full text-[12px] text-stone-500 hover:text-stone-300" }, "\u062A\u062E\u0637\u064E\u0651 \u0648\u0627\u0628\u062F\u0623 \u0628\u063A\u0644\u0627\u0641 \u0641\u0627\u0631\u063A"))));
}
const PREVIEW_MAX = 1e3;
const UNDO_LIMIT = 10;
const BACKDROPS = [
  { id: "checker", label: "\u0634\u0641\u0627\u0641" },
  { id: "#000000", label: "\u0623\u0633\u0648\u062F" },
  { id: "#ffffff", label: "\u0623\u0628\u064A\u0636" },
  { id: "#c8102e", label: "\u0623\u062D\u0645\u0631" },
  { id: "#1e6bd6", label: "\u0623\u0632\u0631\u0642" }
];
function CutoutEditor({ item, onSave, onClose }) {
  const viewRef = useRef(null);
  const work = useRef({ original: null, base: null, edits: null, prevOriginal: null, scale: 1 });
  const undoStack = useRef([]);
  const drawing = useRef(null);
  const raf = useRef(0);
  const [status, setStatus] = useState({ loading: true, label: "\u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0635\u0648\u0631\u0629\u2026", percent: 0, error: null });
  const [params, setParams] = useState({ ...DEFAULT_REFINE, ...item.cutParams || {} });
  const [tool, setTool] = useState("erase");
  const [brush, setBrush] = useState(40);
  const [softness, setSoftness] = useState(0.5);
  const [backdrop, setBackdrop] = useState("checker");
  const [showMask, setShowMask] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [cursor, setCursor] = useState(null);
  const render = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const w = work.current;
      const view = viewRef.current;
      if (!w.original || !view) return;
      const pw = w.prevOriginal.width, ph = w.prevOriginal.height;
      if (view.width !== pw) view.width = pw;
      if (view.height !== ph) view.height = ph;
      const ctx2 = view.getContext("2d");
      ctx2.clearRect(0, 0, pw, ph);
      const mask = combineMask(w.base, w.edits, pw, ph);
      if (showMask) {
        ctx2.drawImage(mask, 0, 0);
        return;
      }
      ctx2.drawImage(refineCutout(w.prevOriginal, mask, params, w.scale), 0, 0);
    });
  }, [params, showMask]);
  useEffect(() => {
    render();
  }, [render]);
  const setupFrom = (original, base) => {
    const scale = Math.min(1, PREVIEW_MAX / Math.max(original.width, original.height));
    work.current = {
      original,
      base,
      edits: makeCanvas(original.width, original.height),
      prevOriginal: toWorkCanvas(original, Math.max(original.width, original.height) * scale),
      scale
    };
    undoStack.current = [];
    setUndoCount(0);
  };
  const runAI = async (quality) => {
    setStatus({ loading: true, label: "\u062A\u062D\u0645\u064A\u0644 \u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0641\u0631\u064A\u063A\u2026", percent: 0, error: null });
    try {
      const { original, mask } = await aiMask(item.originalSrc || item.src, (p) => setStatus((s) => ({ ...s, label: p.label, percent: p.percent })), quality);
      setupFrom(original, mask);
      setStatus({ loading: false, label: "", percent: 100, error: null });
      render();
    } catch (err) {
      setStatus({ loading: false, label: "", percent: 0, error: err?.message || "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0643\u0634\u0641" });
    }
  };
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (item.maskSrc) {
          const original = toWorkCanvas(await loadImage(item.originalSrc || item.src));
          const maskImg = await loadImage(item.maskSrc);
          const base = makeCanvas(original.width, original.height);
          base.getContext("2d").drawImage(maskImg, 0, 0, base.width, base.height);
          if (!alive) return;
          setupFrom(original, base);
          setStatus({ loading: false, label: "", percent: 100, error: null });
          render();
        } else if (item.cutout && !item.originalSrc) {
          const img = await loadImage(item.src);
          const original = toWorkCanvas(img);
          if (!alive) return;
          setupFrom(original, alphaToMask(original, original.width, original.height));
          setStatus({ loading: false, label: "", percent: 100, error: null });
          render();
        } else {
          await runAI(getCutQuality());
        }
      } catch (err) {
        if (alive) setStatus({ loading: false, label: "", percent: 0, error: err?.message || "\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0635\u0648\u0631\u0629" });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  const toWork = (e) => {
    const rect = viewRef.current.getBoundingClientRect();
    const w = work.current.original;
    return {
      x: (e.clientX - rect.left) / rect.width * w.width,
      y: (e.clientY - rect.top) / rect.height * w.height,
      ratio: w.width / rect.width
    };
  };
  const stamp = (x, y, radius) => {
    const ctx2 = work.current.edits.getContext("2d");
    const color = tool === "erase" ? "0,0,0" : "255,255,255";
    const g = ctx2.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(${color},1)`);
    g.addColorStop(Math.max(0.01, 1 - softness), `rgba(${color},1)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx2.fillStyle = g;
    ctx2.beginPath();
    ctx2.arc(x, y, radius, 0, Math.PI * 2);
    ctx2.fill();
  };
  const onPointerDown = (e) => {
    if (status.loading || !work.current.edits) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const ed = work.current.edits;
    undoStack.current.push(ed.getContext("2d").getImageData(0, 0, ed.width, ed.height));
    if (undoStack.current.length > UNDO_LIMIT) undoStack.current.shift();
    setUndoCount(undoStack.current.length);
    const p = toWork(e);
    drawing.current = p;
    stamp(p.x, p.y, brush / 2 * p.ratio);
    render();
  };
  const onPointerMove = (e) => {
    const rect = viewRef.current?.getBoundingClientRect();
    if (rect) setCursor({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    if (!drawing.current) return;
    const p = toWork(e);
    const last = drawing.current;
    const radius = brush / 2 * p.ratio;
    const dist2 = Math.hypot(p.x - last.x, p.y - last.y);
    const steps = Math.max(1, Math.ceil(dist2 / (radius * 0.3)));
    for (let i = 1; i <= steps; i++) stamp(last.x + (p.x - last.x) * i / steps, last.y + (p.y - last.y) * i / steps, radius);
    drawing.current = p;
    render();
  };
  const onPointerUp = () => {
    drawing.current = null;
  };
  const undo = () => {
    const snap = undoStack.current.pop();
    if (!snap) return;
    work.current.edits.getContext("2d").putImageData(snap, 0, 0);
    setUndoCount(undoStack.current.length);
    render();
  };
  const clearEdits = () => {
    const ed = work.current.edits;
    if (!ed) return;
    undoStack.current.push(ed.getContext("2d").getImageData(0, 0, ed.width, ed.height));
    ed.getContext("2d").clearRect(0, 0, ed.width, ed.height);
    setUndoCount(undoStack.current.length);
    render();
  };
  const save = async () => {
    setSaving(true);
    try {
      const w = work.current;
      const mask = combineMask(w.base, w.edits);
      const out = refineCutout(w.original, mask, params, 1);
      const blob = await trimTransparent(await canvasToBlob(out));
      const maskBlob = await canvasToBlob(mask);
      onSave({ src: URL.createObjectURL(blob), maskSrc: URL.createObjectURL(maskBlob), cutParams: params, cutout: true });
    } finally {
      setSaving(false);
    }
  };
  const checker = "conic-gradient(#2a2622 25%, #1b1815 0 50%, #2a2622 0 75%, #1b1815 0) 0 0 / 22px 22px";
  const setP = (patch) => setParams((p) => ({ ...p, ...patch }));
  return /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 flex flex-col-reverse bg-black/85 backdrop-blur-sm lg:flex-row" }, /* @__PURE__ */ React.createElement("aside", { className: "scroll-thin flex h-[48%] w-full shrink-0 flex-col gap-4 overflow-y-auto border-t border-white/10 bg-ink-900 p-4 lg:h-auto lg:w-[330px] lg:border-l lg:border-t-0 lg:p-5" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", { className: "text-lg font-bold text-gold-300" }, "\u2702 \u0645\u062D\u0631\u0631 \u0627\u0644\u0642\u0635"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-[12px] leading-relaxed text-stone-400" }, "\u0627\u0645\u0633\u062D \u0645\u0627 \u062A\u0628\u0642\u0651\u0649 \u0645\u0646 \u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u0628\u0627\u0644\u0645\u0645\u062D\u0627\u0629\u060C \u0648\u0627\u0633\u062A\u0631\u062C\u0639 \u0645\u0627 \u062D\u064F\u0630\u0641 \u062E\u0637\u0623\u064B \u0628\u0623\u062F\u0627\u0629 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629.")), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, [["erase", "\u232B \u0645\u0645\u062D\u0627\u0629"], ["restore", "\u{1F58C} \u0627\u0633\u062A\u0639\u0627\u062F\u0629"]].map(([id, label]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: id,
      type: "button",
      onClick: () => setTool(id),
      className: `rounded-xl py-2.5 text-[13px] transition ${tool === id ? "bg-gold-400 font-bold text-ink-950" : "border border-white/10 bg-ink-800 text-stone-300"}`
    },
    label
  ))), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062D\u062C\u0645 \u0627\u0644\u0641\u0631\u0634\u0627\u0629", min: 4, max: 300, value: brush, onChange: setBrush, format: (v) => `${v}px` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u0646\u0639\u0648\u0645\u0629 \u0627\u0644\u0641\u0631\u0634\u0627\u0629", min: 0, max: 0.95, step: 0.01, value: softness, onChange: setSoftness, format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: undo, disabled: !undoCount, className: "rounded-xl border border-white/10 bg-ink-800 py-2 text-[12px] text-stone-300 disabled:opacity-30" }, "\u21B6 \u062A\u0631\u0627\u062C\u0639 (", undoCount, ")"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: clearEdits, className: "rounded-xl border border-white/10 bg-ink-800 py-2 text-[12px] text-stone-300" }, "\u0645\u0633\u062D \u062A\u0639\u062F\u064A\u0644\u0627\u062A \u0627\u0644\u0641\u0631\u0634\u0627\u0629")), /* @__PURE__ */ React.createElement("div", { className: "space-y-3 rounded-2xl border border-white/5 bg-ink-800/60 p-3" }, /* @__PURE__ */ React.createElement("div", { className: "text-[12px] font-bold text-stone-300" }, "\u062A\u062D\u0633\u064A\u0646 \u0627\u0644\u062D\u0648\u0627\u0641"), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062D\u062F\u0651\u0629 \u0627\u0644\u062D\u0648\u0627\u0641", min: 0, max: 1, step: 0.01, value: params.hardness, onChange: (hardness) => setP({ hardness }), format: (v) => `${Math.round(v * 100)}%` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062A\u0642\u0644\u064A\u0635 \u0627\u0644\u062D\u0648\u0627\u0641 (\u064A\u0632\u064A\u0644 \u0627\u0644\u0647\u0627\u0644\u0629)", min: 0, max: 8, step: 0.1, value: params.shrink, onChange: (shrink) => setP({ shrink }), format: (v) => `${v.toFixed(1)}px` }), /* @__PURE__ */ React.createElement(RangeField, { label: "\u062A\u0646\u0639\u064A\u0645 \u0627\u0644\u062D\u0627\u0641\u0629", min: 0, max: 6, step: 0.1, value: params.feather, onChange: (feather) => setP({ feather }), format: (v) => `${v.toFixed(1)}px` }), /* @__PURE__ */ React.createElement(Toggle, { checked: params.decontaminate, onChange: (decontaminate) => setP({ decontaminate }), label: "\u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0647\u0627\u0644\u0629 \u0627\u0644\u0644\u0648\u0646\u064A\u0629 \u062D\u0648\u0644 \u0627\u0644\u0634\u0639\u0631 \u0648\u0627\u0644\u062D\u0648\u0627\u0641", small: true }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setParams({ ...DEFAULT_REFINE }), className: "text-[11px] text-stone-500 hover:text-stone-300" }, "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0642\u064A\u0645 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0629")), /* @__PURE__ */ React.createElement("div", { className: "space-y-2 rounded-2xl border border-white/5 bg-ink-800/60 p-3" }, /* @__PURE__ */ React.createElement("div", { className: "text-[12px] font-bold text-stone-300" }, "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0643\u0634\u0641 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A"), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-3 gap-1.5" }, QUALITY_MODES.map((q) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: q.id,
      type: "button",
      disabled: status.loading,
      onClick: () => {
        setCutQuality(q.id);
        runAI(q.id);
      },
      className: "rounded-lg border border-white/10 bg-ink-900 py-2 text-[11.5px] text-stone-300 hover:border-gold-500/50 disabled:opacity-30"
    },
    q.label
  ))), /* @__PURE__ */ React.createElement("p", { className: "text-[10.5px] text-stone-500" }, "\u064A\u064F\u0644\u063A\u064A \u062A\u0639\u062F\u064A\u0644\u0627\u062A \u0627\u0644\u0641\u0631\u0634\u0627\u0629 \u0648\u064A\u0639\u064A\u062F \u0627\u0644\u0643\u0634\u0641 \u0645\u0646 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0635\u0644\u064A\u0629.")), /* @__PURE__ */ React.createElement("div", { className: "space-y-2" }, /* @__PURE__ */ React.createElement("div", { className: "text-[12px] text-stone-400" }, "\u062E\u0644\u0641\u064A\u0629 \u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629"), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-1.5" }, BACKDROPS.map((b) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: b.id,
      type: "button",
      onClick: () => setBackdrop(b.id),
      className: `rounded-lg px-2.5 py-1 text-[11px] ${backdrop === b.id ? "bg-gold-400 text-ink-950" : "border border-white/10 text-stone-400"}`
    },
    b.label
  ))), /* @__PURE__ */ React.createElement(Toggle, { checked: showMask, onChange: setShowMask, label: "\u0639\u0631\u0636 \u0627\u0644\u0642\u0646\u0627\u0639 (\u0623\u0628\u064A\u0636 = \u064A\u0628\u0642\u0649)", small: true })), /* @__PURE__ */ React.createElement("div", { className: "mt-auto grid grid-cols-2 gap-2 pt-2" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: save,
      disabled: status.loading || saving || !!status.error,
      className: "rounded-xl bg-gold-400 py-3 text-[14px] font-bold text-ink-950 hover:bg-gold-300 disabled:opacity-40"
    },
    saving ? "\u062C\u0627\u0631\u064D \u0627\u0644\u062D\u0641\u0638\u2026" : "\u2713 \u062D\u0641\u0638 \u0627\u0644\u0642\u0635"
  ), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onClose, className: "rounded-xl border border-white/10 py-3 text-[14px] text-stone-300 hover:bg-white/5" }, "\u0625\u0644\u063A\u0627\u0621"))), /* @__PURE__ */ React.createElement("main", { className: "relative grid min-h-0 min-w-0 flex-1 place-items-center p-3 lg:p-6" }, status.loading && /* @__PURE__ */ React.createElement("div", { className: "w-80 rounded-2xl border border-white/10 bg-ink-900 p-5" }, /* @__PURE__ */ React.createElement(ProgressBar, { percent: status.percent, label: status.label })), status.error && /* @__PURE__ */ React.createElement("div", { className: "rounded-2xl border border-red-900/50 bg-red-950/40 p-5 text-red-200" }, status.error), /* @__PURE__ */ React.createElement(
    "div",
    {
      className: `relative max-h-full max-w-full ${status.loading || status.error ? "hidden" : ""}`,
      style: { background: backdrop === "checker" ? checker : backdrop, lineHeight: 0 }
    },
    /* @__PURE__ */ React.createElement(
      "canvas",
      {
        ref: viewRef,
        className: "block max-h-[calc(52dvh-24px)] max-w-full touch-none lg:max-h-[calc(100vh-48px)]",
        style: { cursor: "none" },
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerLeave: () => {
          onPointerUp();
          setCursor(null);
        }
      }
    ),
    cursor && work.current.original && /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "pointer-events-none absolute rounded-full border-2",
        style: {
          left: cursor.x,
          top: cursor.y,
          width: brush,
          height: brush,
          transform: "translate(-50%, -50%)",
          borderColor: tool === "erase" ? "#ff4d6d" : "#4dffa6",
          boxShadow: "0 0 0 1px rgba(0,0,0,.6)"
        }
      }
    )
  )));
}
function Chip({ active, onClick, children }) {
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick,
      className: `shrink-0 rounded-xl border px-3 py-2 text-[12px] ${active ? "border-gold-400 bg-gold-400/15 font-bold text-gold-200" : "border-white/10 bg-ink-900 text-stone-300"}`
    },
    children
  );
}
function MockupStudio({ cover, title, onClose, onDone }) {
  const hostRef = useRef(null);
  const [kind, setKind] = useState("book3d");
  const [backdrop, setBackdrop] = useState("studio");
  const [angle, setAngle] = useState(28);
  const [spread, setSpread] = useState(false);
  const [band, setBand] = useState(true);
  const [busy, setBusy] = useState(false);
  const outRef = useRef(null);
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!cover) return;
    const id = requestAnimationFrame(() => {
      const c = renderMockup(cover, { kind, backdrop, angle, spread, band, title });
      outRef.current = c;
      c.style.borderRadius = "12px";
      if (backdrop === "transparent") c.style.background = "repeating-conic-gradient(#3a3a3a 0 25%,#262626 0 50%) 0 0/24px 24px";
      setShown(c);
    });
    return () => cancelAnimationFrame(id);
  }, [cover, kind, backdrop, angle, spread, band, title]);
  useFitCanvas(hostRef, shown);
  const download = async () => {
    if (!outRef.current || busy) return;
    setBusy(true);
    try {
      const blob = await new Promise((res, rej) => outRef.current.toBlob((b) => b ? res(b) : rej(new Error("\u0641\u0634\u0644 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0635\u0648\u0631\u0629")), "image/png"));
      const name = `${(title || "\u063A\u0644\u0627\u0641").replace(/[\\/:*?"<>|\n]+/g, " ").trim().slice(0, 50)} - ${MOCKUP_KINDS.find((k) => k.id === kind)?.label}.png`;
      await downloadBlob(blob, name);
      onDone?.("\u062A\u0645 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u062C\u0633\u0651\u0645");
    } catch (e) {
      onDone?.("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u062C\u0633\u0651\u0645", "error");
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 flex flex-col bg-ink-950" }, /* @__PURE__ */ React.createElement("div", { className: "flex shrink-0 items-center justify-between gap-2 border-b border-white/5 p-3" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onClose, className: "rounded-xl border border-white/15 px-4 py-2 text-[13px] text-stone-200" }, "\u2715 \u0631\u062C\u0648\u0639"), /* @__PURE__ */ React.createElement("div", { className: "text-[14px] font-bold text-gold-200" }, "\u0645\u062C\u0633\u0651\u0645 \u0627\u0644\u062A\u0635\u0645\u064A\u0645"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: download, disabled: busy, className: "rounded-xl bg-gold-400 px-4 py-2 text-[13px] font-bold text-ink-950 disabled:opacity-50" }, busy ? "\u2026" : "\u2B07 \u062A\u062D\u0645\u064A\u0644")), /* @__PURE__ */ React.createElement("div", { className: "relative min-h-0 flex-1" }, /* @__PURE__ */ React.createElement("div", { ref: hostRef, className: "absolute inset-0 grid place-items-center" })), /* @__PURE__ */ React.createElement("div", { className: "scroll-thin max-h-[42%] shrink-0 space-y-3 overflow-y-auto border-t border-white/5 bg-ink-900/80 p-3" }, /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex gap-2 overflow-x-auto pb-1" }, MOCKUP_KINDS.map((k) => /* @__PURE__ */ React.createElement(Chip, { key: k.id, active: kind === k.id, onClick: () => setKind(k.id) }, /* @__PURE__ */ React.createElement("span", { className: "me-1" }, k.icon), k.label))), /* @__PURE__ */ React.createElement("div", { className: "scroll-thin flex gap-2 overflow-x-auto pb-1" }, MOCKUP_BACKDROPS.map((b) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: b.id,
      type: "button",
      onClick: () => setBackdrop(b.id),
      className: `flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[12px] ${backdrop === b.id ? "border-gold-400 text-gold-200" : "border-white/10 text-stone-400"}`
    },
    /* @__PURE__ */ React.createElement("span", { className: "h-5 w-5 rounded-md border border-white/20", style: { background: b.sw } }),
    b.label
  ))), kind === "book3d" && /* @__PURE__ */ React.createElement(RangeField, { label: "\u0632\u0627\u0648\u064A\u0629 \u0627\u0644\u0643\u062A\u0627\u0628", min: 8, max: 50, value: angle, onChange: setAngle, format: (v) => `${v}\xB0`, defaultValue: 28 }), kind === "magazine" && /* @__PURE__ */ React.createElement(Toggle, { checked: spread, onChange: setSpread, label: "\u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0645\u0645\u062A\u062F \u0639\u0644\u0649 \u0627\u0644\u0635\u0641\u062D\u062A\u064A\u0646 (\u0628\u062F\u0644 \u0635\u0641\u062D\u0629 \u0645\u0642\u0627\u0644)", small: true }), kind === "notebook" && /* @__PURE__ */ React.createElement(Toggle, { checked: band, onChange: setBand, label: "\u0634\u0631\u064A\u0637 \u0645\u0637\u0627\u0637\u064A", small: true })));
}
const uid = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
const DEFAULT_TEXTS = {
  title: {
    ...TEXT_EFFECT_DEFAULTS,
    text: "\u0638\u0644\u0627\u0644 \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0627\u0644\u0623\u062E\u064A\u0631\u0629",
    font: "Aref Ruqaa",
    weight: 700,
    size: 128,
    lineHeight: 1.15,
    color: "#ecd9a6",
    width: 880,
    x: COVER_W / 2,
    y: 150,
    rotation: 0,
    shadow: true
  },
  subtitle: {
    ...TEXT_EFFECT_DEFAULTS,
    text: "\u0631\u0648\u0627\u064A\u0629\n\u0627\u0633\u0645 \u0627\u0644\u0645\u0624\u0644\u0641",
    font: "Tajawal",
    weight: 500,
    size: 46,
    lineHeight: 1.6,
    color: "#cdbb95",
    width: 760,
    x: COVER_W / 2,
    y: 1250,
    rotation: 0,
    shadow: true
  },
  tag: {
    ...TEXT_EFFECT_DEFAULTS,
    visible: false,
    text: "\u0631\u0648\u0627\u064A\u0629",
    font: "Tajawal",
    weight: 700,
    size: 30,
    lineHeight: 1.2,
    color: "#1a1714",
    width: 220,
    x: COVER_W - 150,
    y: 62,
    rotation: 0,
    shadow: false,
    bg: "box",
    bgColor: "#cfc6b6",
    bgOpacity: 1,
    bgPadding: 14,
    bgRadius: 2
  },
  publisher: {
    ...TEXT_EFFECT_DEFAULTS,
    visible: false,
    text: "\u0627\u0633\u0645 \u062F\u0627\u0631 \u0627\u0644\u0646\u0634\u0631",
    font: "Amiri",
    weight: 400,
    size: 30,
    lineHeight: 1.4,
    color: "#bdb3a3",
    width: 420,
    x: COVER_W / 2,
    y: 1385,
    rotation: 0,
    shadow: true
  },
  date: {
    ...TEXT_EFFECT_DEFAULTS,
    visible: false,
    text: hijriNow(),
    font: "Tajawal",
    weight: 700,
    size: 40,
    lineHeight: 1.05,
    color: "#e8e1d4",
    width: 260,
    x: COVER_W - 160,
    y: 1350,
    rotation: 0,
    shadow: true
  }
};
const createDefaultDoc = () => ({
  texts: DEFAULT_TEXTS,
  images: [],
  shapes: [],
  logo: null,
  paletteId: "ink-night",
  customPalette: null,
  background: null,
  layers: createDefaultLayerState(),
  textAboveLayers: false,
  grade: { ...DEFAULT_GRADE },
  templateId: null
});
const SLOT_LABELS = { title: "\u0627\u0644\u0639\u0646\u0648\u0627\u0646", subtitle: "\u0627\u0644\u0646\u0635 \u0627\u0644\u0641\u0631\u0639\u064A", tag: "\u0627\u0644\u0648\u0633\u0645", publisher: "\u062F\u0627\u0631 \u0627\u0644\u0646\u0634\u0631", date: "\u0627\u0644\u062A\u0627\u0631\u064A\u062E" };
const WIZARD_KEY = "cover-studio-wizard-seen";
function useFitCanvas(ref, canvas, pad = 12) {
  useEffect(() => {
    const host = ref.current;
    if (!host || !canvas) return;
    const fit = () => {
      const w = host.clientWidth - pad * 2, h = host.clientHeight - pad * 2;
      if (w <= 0 || h <= 0) return;
      const k = Math.min(w / canvas.width, h / canvas.height);
      canvas.style.width = `${Math.floor(canvas.width * k)}px`;
      canvas.style.height = `${Math.floor(canvas.height * k)}px`;
    };
    canvas.style.maxWidth = "none";
    canvas.style.maxHeight = "none";
    canvas.style.position = "static";
    host.replaceChildren(canvas);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    return () => {
      ro.disconnect();
      if (canvas.parentNode === host) host.removeChild(canvas);
    };
  }, [ref, canvas, pad]);
}
function PreviewHost({ canvas }) {
  const ref = useRef(null);
  useEffect(() => {
    if (canvas) canvas.style.boxShadow = "0 30px 100px rgba(0,0,0,.9)";
  }, [canvas]);
  useFitCanvas(ref, canvas);
  return /* @__PURE__ */ React.createElement("div", { ref, className: "absolute inset-0 grid place-items-center" });
}
function App() {
  const canvasRef = useRef(null);
  const openRef = useRef(null);
  const { fontsVersion, ensureFont } = useArabicFonts();
  const { present: doc, set: setDoc, undo, redo, canUndo, canRedo } = useHistory(createDefaultDoc);
  const [selection, setSelection] = useState([]);
  const selectedId = selection[selection.length - 1] || null;
  const [snapping, setSnapping] = useState(true);
  const [showWizard, setShowWizard] = useState(() => {
    try {
      return !localStorage.getItem(WIZARD_KEY);
    } catch {
      return true;
    }
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelH, setPanelH] = useState(loadPanelHeight);
  const savePanelH = (v) => {
    try {
      localStorage.setItem("cover.panelH", String(Math.round(v)));
    } catch (e) {
    }
  };
  const [multiSelect, setMultiSelect] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [mockupCover, setMockupCover] = useState(null);
  const [panelTab, setPanelTab] = useState("templates");
  const [openSlot, setOpenSlot] = useState("title");
  const [focusSignal, setFocusSignal] = useState(0);
  const [cutoutEditId, setCutoutEditId] = useState(null);
  const multiSelectRef = useRef(false);
  multiSelectRef.current = multiSelect;
  useEffect(() => {
    Object.values(doc.texts).forEach((t) => ensureFont(t.font));
  }, [doc.texts, ensureFont]);
  const select = useCallback((id, additive = false) => {
    setSelection((prev) => {
      if (!id) return [];
      if (additive || multiSelectRef.current) return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (prev.includes(id) && prev.length > 1) return prev;
      return [id];
    });
  }, []);
  const [exporting, setExporting] = useState(false);
  const [autoColors, setAutoColors] = useState(true);
  const [notice, setNotice] = useState(null);
  const flash = useCallback((text, tone = "ok") => {
    setNotice({ text, tone, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);
  const palette = getPalette(doc.paletteId, doc.customPalette);
  const updateText = useCallback(
    (key, patch) => setDoc((d) => ({ ...d, texts: { ...d.texts, [key]: { ...d.texts[key], ...patch } } }), {
      key: `text:${key}:${Object.keys(patch).join(",")}`
    }),
    [setDoc]
  );
  const suggestColors = useCallback(
    async (src, { silent = false } = {}) => {
      try {
        const s = suggestDesign(await extractColors(src));
        if (!s) return;
        setDoc((d) => ({
          ...d,
          paletteId: "custom",
          customPalette: s.palette,
          texts: {
            ...d.texts,
            title: { ...d.texts.title, color: s.title, color2: s.titleEnd, glowColor: s.glow },
            subtitle: { ...d.texts.subtitle, color: s.subtitle }
          }
        }));
        if (!silent) flash("\u062A\u0645 \u062A\u0637\u0628\u064A\u0642 \u0623\u0644\u0648\u0627\u0646 \u0645\u0642\u062A\u0631\u062D\u0629 \u0645\u0646 \u0627\u0644\u0635\u0648\u0631\u0629");
      } catch (err) {
        console.error(err);
        if (!silent) flash("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0644\u064A\u0644 \u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u0635\u0648\u0631\u0629", "error");
      }
    },
    [setDoc, flash]
  );
  const addImage = useCallback(
    async (src, meta = {}) => {
      const img = await loadImage(src);
      const { width, height } = fitSize(img.naturalWidth, img.naturalHeight, COVER_W * 0.85, COVER_H * 0.6);
      const item = {
        id: uid("img"),
        src,
        name: meta.name || "\u0635\u0648\u0631\u0629",
        cutout: !!meta.cutout,
        originalSrc: meta.originalSrc,
        maskSrc: meta.maskSrc,
        credit: meta.credit,
        width,
        height,
        x: COVER_W / 2,
        y: COVER_H * 0.62,
        rotation: 0,
        scale: 1,
        opacity: 1,
        shadow: !!meta.cutout,
        shadowMode: meta.cutout ? "ground" : "none",
        glowColor: "#ffffff",
        glowSize: 60,
        fadeBottom: 0,
        fadeEdges: 0,
        backdrop: { ...DEFAULT_BACKDROP },
        fx: { ...DEFAULT_FX }
      };
      setDoc((d) => ({ ...d, images: [...d.images, item] }));
      setSelection([item.id]);
      if (autoColors && meta.suggestColors !== false) suggestColors(src, { silent: true });
      return item;
    },
    [setDoc, autoColors, suggestColors]
  );
  const changeNode = useCallback(
    async (id, patch) => {
      const key = `node:${id}:${Object.keys(patch).join(",")}`;
      let apply = (node) => ({ ...node, ...patch });
      if (patch.src) {
        const img = await loadImage(patch.src);
        apply = (node) => ({ ...node, ...patch, width: img.naturalWidth / img.naturalHeight * node.height });
      }
      if (id === "logo") setDoc((d) => d.logo ? { ...d, logo: apply(d.logo) } : d, { key });
      else if (id.startsWith("shp-")) setDoc((d) => ({ ...d, shapes: (d.shapes || []).map((n) => n.id === id ? apply(n) : n) }), { key });
      else setDoc((d) => ({ ...d, images: d.images.map((n) => n.id === id ? apply(n) : n) }), { key });
    },
    [setDoc]
  );
  const removeImage = useCallback(
    (id) => {
      setDoc((d) => ({ ...d, images: d.images.filter((n) => n.id !== id) }));
      setSelection((s) => s.filter((x) => x !== id));
    },
    [setDoc]
  );
  const moveImage = useCallback(
    (id, direction) => setDoc((d) => {
      const i = d.images.findIndex((n) => n.id === id);
      const j = i + direction;
      if (i < 0 || j < 0 || j >= d.images.length) return d;
      const images = [...d.images];
      [images[i], images[j]] = [images[j], images[i]];
      return { ...d, images };
    }),
    [setDoc]
  );
  const addShape = useCallback(
    (kind) => {
      const item = createShape(kind, { x: COVER_W / 2, y: COVER_H / 2 });
      setDoc((d) => ({ ...d, shapes: [...d.shapes || [], item] }));
      setSelection([item.id]);
    },
    [setDoc]
  );
  const removeShape = useCallback(
    (id) => {
      setDoc((d) => ({ ...d, shapes: (d.shapes || []).filter((n) => n.id !== id) }));
      setSelection((s) => s.filter((x) => x !== id));
    },
    [setDoc]
  );
  const setLogoFromSrc = useCallback(
    async (src) => {
      const img = await loadImage(src);
      const { width, height } = fitSize(img.naturalWidth, img.naturalHeight, 180, 140);
      setDoc((d) => ({
        ...d,
        logo: { id: "logo", src, width, height, x: COVER_W / 2, y: COVER_H - 90 - height / 2, rotation: 0, scale: 1, opacity: 0.95, shadow: false }
      }));
      setSelection(["logo"]);
    },
    [setDoc]
  );
  const removeLogo = useCallback(() => {
    setDoc((d) => ({ ...d, logo: null }));
    setSelection((s) => s.filter((x) => x !== "logo"));
  }, [setDoc]);
  const setBackground = useCallback(
    (src, meta = {}) => {
      setDoc(
        (d) => ({
          ...d,
          background: {
            src,
            generated: !!meta.generated,
            scene: meta.scene || null,
            scale: 1,
            offsetX: 0,
            offsetY: 0,
            opacity: 1,
            dim: meta.scene ? 0.12 : 0.3,
            paletteMix: meta.scene ? 0 : 0.3,
            blend: "soft-light"
          }
        }),
        meta.historyKey ? { key: meta.historyKey } : void 0
      );
      if (autoColors && meta.suggest !== false && !meta.scene) suggestColors(src, { silent: true });
      if (!meta.quiet) flash(meta.generated ? "\u062A\u0645 \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062E\u0644\u0641\u064A\u0629" : meta.scene ? "\u062A\u0645 \u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u062E\u0644\u0641\u064A\u0629" : "\u062A\u0645\u062A \u0625\u0636\u0627\u0641\u0629 \u0635\u0648\u0631\u0629 \u0627\u0644\u062E\u0644\u0641\u064A\u0629");
    },
    [setDoc, autoColors, suggestColors, flash]
  );
  const changeBackground = useCallback(
    (patch) => setDoc((d) => d.background ? { ...d, background: { ...d.background, ...patch } } : d, {
      key: `bg:${Object.keys(patch).join(",")}`
    }),
    [setDoc]
  );
  const changeLayer = useCallback(
    (id, patch) => setDoc((d) => ({ ...d, layers: { ...d.layers, [id]: { ...d.layers[id], ...patch } } }), {
      key: `layer:${id}:${Object.keys(patch).join(",")}`
    }),
    [setDoc]
  );
  const resetLayers = useCallback(
    () => setDoc((d) => ({ ...d, layers: Object.fromEntries(ALL_OVERLAYS.map((o) => [o.id, { ...d.layers[o.id], enabled: false }])) })),
    [setDoc]
  );
  const applyTemplate = useCallback(
    (tpl, { quiet = false } = {}) => {
      setDoc((d) => ({ ...applyTemplateToDoc(d, tpl), templateId: tpl.id }));
      if (!quiet) flash(`\u062A\u0645 \u062A\u0637\u0628\u064A\u0642 \u0642\u0627\u0644\u0628 \xAB${tpl.name}\xBB`);
    },
    [setDoc, flash]
  );
  const openProps = useCallback((id) => {
    if (!id) return;
    setSelection([id]);
    if (id.startsWith("text-")) {
      setPanelTab("typography");
      setOpenSlot(id.slice(5));
    } else if (id === "logo") {
      setPanelTab("logo");
    } else if (id.startsWith("shp-")) {
      setPanelTab("shapes");
    } else {
      setPanelTab("compositing");
    }
    setPanelOpen(true);
    setFocusSignal((n) => n + 1);
  }, []);
  const shuffleDesign = () => {
    const current = TEMPLATES.find((t) => t.id === doc.templateId);
    const pool = current ? TEMPLATES.filter((t) => t.category === current.category) : TEMPLATES;
    const list = pool.length > 1 ? pool : TEMPLATES;
    const i = list.findIndex((t) => t.id === doc.templateId);
    applyTemplate(list[(i + 1) % list.length]);
  };
  const applyPatches = useCallback(
    (patches, key = null) => setDoc(
      (d) => {
        let { texts, images, logo } = d;
        let shapes = d.shapes || [];
        for (const { id, patch } of patches) {
          if (id.startsWith("text-")) {
            const k = id.slice(5);
            if (texts[k]) texts = { ...texts, [k]: { ...texts[k], ...patch } };
          } else if (id === "logo") {
            if (logo) logo = { ...logo, ...patch };
          } else if (id.startsWith("shp-")) {
            shapes = shapes.map((n) => n.id === id ? { ...n, ...patch } : n);
          } else {
            images = images.map((n) => n.id === id ? { ...n, ...patch } : n);
          }
        }
        return { ...d, texts, images, logo, shapes };
      },
      { key }
    ),
    [setDoc]
  );
  const duplicateImages = useCallback(
    (ids) => {
      const imgs = doc.images.filter((n) => ids.includes(n.id));
      const shps = (doc.shapes || []).filter((n) => ids.includes(n.id));
      if (!imgs.length && !shps.length) return;
      const copy = (n, prefix) => ({ ...JSON.parse(JSON.stringify(n)), id: uid(prefix), x: n.x + 30, y: n.y + 30, locked: false, fromTemplate: false });
      const imgCopies = imgs.map((n) => copy(n, "img"));
      const shpCopies = shps.map((n) => copy(n, "shp"));
      setDoc((d) => ({ ...d, images: [...d.images, ...imgCopies], shapes: [...d.shapes || [], ...shpCopies] }));
      setSelection([...imgCopies, ...shpCopies].map((c) => c.id));
    },
    [doc.images, doc.shapes, setDoc]
  );
  const deleteSelection = () => {
    if (!selection.length) return;
    setDoc((d) => {
      const texts = { ...d.texts };
      for (const id of selection) if (id.startsWith("text-")) texts[id.slice(5)] = { ...texts[id.slice(5)], visible: false };
      return {
        ...d,
        texts,
        images: d.images.filter((n) => !selection.includes(n.id)),
        shapes: (d.shapes || []).filter((n) => !selection.includes(n.id)),
        logo: selection.includes("logo") ? null : d.logo
      };
    });
    setSelection([]);
  };
  const lockSelection = () => {
    applyPatches(selection.map((id) => ({ id, patch: { locked: true } })));
    setSelection([]);
    flash("\u062A\u0645 \u0627\u0644\u0642\u0641\u0644 \u2014 \u0641\u0643\u0651\u0647 \u0645\u0646 \u062A\u0628\u0648\u064A\u0628 \xAB\u0627\u0644\u0639\u0646\u0627\u0635\u0631\xBB");
  };
  const nudge = (dx, dy) => {
    const patches = selection.map((id) => {
      const node = id.startsWith("text-") ? doc.texts[id.slice(5)] : id === "logo" ? doc.logo : id.startsWith("shp-") ? (doc.shapes || []).find((n) => n.id === id) : doc.images.find((n) => n.id === id);
      return node && !node.locked ? { id, patch: { x: node.x + dx, y: node.y + dy } } : null;
    }).filter(Boolean);
    if (patches.length) applyPatches(patches, "nudge");
  };
  const closeWizard = () => {
    setShowWizard(false);
    try {
      localStorage.setItem(WIZARD_KEY, "1");
    } catch {
    }
  };
  const runWizard = async ({ title, author, category, file, removeBg, aiPrompt }, progress) => {
    const pool = TEMPLATES.filter((t) => t.category === category);
    const tpl = pool[Math.floor(Math.random() * pool.length)] || TEMPLATES[0];
    setDoc((d) => ({
      ...d,
      images: [],
      shapes: (d.shapes || []).filter((n) => !n.fromTemplate),
      background: null,
      texts: {
        ...d.texts,
        title: { ...d.texts.title, text: title || d.texts.title.text },
        subtitle: { ...d.texts.subtitle, text: author || d.texts.subtitle.text }
      }
    }));
    if (aiPrompt) {
      progress("\u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A\u2026 (\u062D\u062A\u0649 \u062F\u0642\u064A\u0642\u0629)", 20);
      try {
        setBackground(await generateAIBackground(aiPrompt), { generated: true, suggest: false, quiet: true });
      } catch (err) {
        flash("\u062A\u0639\u0630\u0651\u0631 \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062E\u0644\u0641\u064A\u0629: " + friendlyError(err), "error");
      }
    }
    if (file) {
      const original = URL.createObjectURL(file);
      let src = original;
      let maskSrc;
      if (removeBg) {
        progress("\u062A\u0641\u0631\u064A\u063A \u062E\u0644\u0641\u064A\u0629 \u0627\u0644\u0635\u0648\u0631\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u062A\u0635\u0641\u062D\u2026", 50);
        try {
          const res = await removeImageBackgroundDetailed(file, (p) => progress(p.label, 40 + Math.round(p.percent * 0.5)));
          src = URL.createObjectURL(res.blob);
          maskSrc = res.maskUrl;
        } catch {
          src = original;
        }
      }
      const item = await addImage(src, { name: file.name, cutout: removeBg && src !== original, originalSrc: original, maskSrc, suggestColors: false });
      applyPatches([{ id: item.id, patch: { y: COVER_H - item.height / 2 + 10 } }]);
    }
    progress("\u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u062A\u0635\u0645\u064A\u0645\u2026", 95);
    applyTemplate(tpl, { quiet: true });
    setSelection([]);
    flash(`\u062A\u0645 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0628\u0642\u0627\u0644\u0628 \xAB${tpl.name}\xBB \u2014 \u062C\u0631\u0651\u0628 \xAB\u062A\u0635\u0645\u064A\u0645 \u0622\u062E\u0631\xBB \u0644\u0644\u062A\u0646\u0648\u064A\u0639`);
  };
  const saveProject = async () => {
    try {
      const json = await serializeProject(doc);
      downloadBlob(new Blob([json], { type: "application/json" }), projectFileName(doc.texts.title.text));
      flash("\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u2014 \u064A\u0645\u0643\u0646\u0643 \u0641\u062A\u062D\u0647 \u0644\u0627\u062D\u0642\u0627\u064B \u0645\u0646 \u0632\u0631 \xAB\u0641\u062A\u062D\xBB");
    } catch (err) {
      console.error(err);
      flash("\u062A\u0639\u0630\u0651\u0631 \u062D\u0641\u0638 \u0627\u0644\u0645\u0634\u0631\u0648\u0639", "error");
    }
  };
  const openProject = async (file) => {
    try {
      const loaded = await parseProject(file, createDefaultDoc());
      setDoc(loaded);
      setSelection([]);
      flash("\u062A\u0645 \u0641\u062A\u062D \u0627\u0644\u0645\u0634\u0631\u0648\u0639");
    } catch (err) {
      flash(friendlyError(err), "error");
    }
  };
  const handleExport = async () => {
    if (!canvasRef.current || exporting) return;
    setExporting(true);
    try {
      await document.fonts.ready;
      const blob = await canvasRef.current.exportPNG();
      downloadBlob(blob, coverFileName(doc.texts.title.text));
      flash("\u062A\u0645 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u063A\u0644\u0627\u0641");
    } catch (err) {
      console.error(err);
      flash("\u062A\u0639\u0630\u0651\u0631 \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u063A\u0644\u0627\u0641: " + (err?.message || err), "error");
    } finally {
      setExporting(false);
    }
  };
  const openPreview = () => {
    try {
      const ratio = Math.min(1.5, Math.max(0.5, window.innerHeight * (window.devicePixelRatio || 1) / COVER_H));
      setPreviewUrl(canvasRef.current.previewCanvas(ratio));
    } catch (err) {
      flash("\u062A\u0639\u0630\u0651\u0631 \u0639\u0631\u0636 \u0627\u0644\u062A\u0635\u0645\u064A\u0645", "error");
    }
  };
  const closePreview = () => setPreviewUrl(null);
  const openMockup = async () => {
    try {
      await document.fonts.ready;
      setPreviewUrl(null);
      setMockupCover(canvasRef.current.previewCanvas(1.6));
    } catch (err) {
      flash("\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u062C\u0633\u0651\u0645", "error");
    }
  };
  const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
  const zoomStep = (dir) => {
    if (dir === 0) return setZoom(1);
    const next = dir > 0 ? ZOOMS.find((z) => z > zoom + 1e-3) ?? ZOOMS[ZOOMS.length - 1] : [...ZOOMS].reverse().find((z) => z < zoom - 1e-3) ?? ZOOMS[0];
    setZoom(next);
  };
  const onRailTab = (id) => {
    if (panelTab === id && panelOpen) setPanelOpen(false);
    else {
      setPanelTab(id);
      setPanelOpen(true);
    }
  };
  const selectionLabel = (() => {
    if (!selectedId) return "";
    if (selectedId.startsWith("text-")) return SLOT_LABELS[selectedId.slice(5)] || "\u0646\u0635";
    if (selectedId === "logo") return "\u0627\u0644\u0634\u0639\u0627\u0631";
    if (selectedId.startsWith("shp-")) return "\u0632\u062E\u0631\u0641\u0629";
    return doc.images.find((n) => n.id === selectedId)?.name || "\u0635\u0648\u0631\u0629";
  })();
  const layersCount = Object.values(doc.layers).filter((l) => l.enabled).length;
  return /* @__PURE__ */ React.createElement("div", { className: "relative flex h-[100dvh] bg-ink-950 text-stone-200" }, /* @__PURE__ */ React.createElement(
    SideRail,
    {
      tab: panelTab,
      panelOpen,
      onTab: onRailTab,
      layersCount,
      onWizard: () => setShowWizard(true),
      onShuffle: shuffleDesign,
      onUndo: undo,
      onRedo: redo,
      canUndo,
      canRedo,
      onPreview: openPreview,
      onMockup: openMockup,
      onOpen: () => openRef.current?.click(),
      onSave: saveProject,
      onExport: handleExport,
      exporting
    }
  ), /* @__PURE__ */ React.createElement(
    "input",
    {
      ref: openRef,
      type: "file",
      accept: ".json,application/json",
      hidden: true,
      onChange: (e) => {
        const f = e.target.files?.[0];
        if (f) openProject(f);
        e.target.value = "";
      }
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "relative flex min-w-0 flex-1 flex-col-reverse lg:flex-row" }, /* @__PURE__ */ React.createElement(
    ControlPanel,
    {
      open: panelOpen,
      onClose: () => setPanelOpen(false),
      heightPct: panelH,
      onResize: setPanelH,
      onResizeEnd: () => setPanelH((v) => (savePanelH(v), v)),
      onToggleTall: () => setPanelH((v) => {
        const n = v > 50 ? PANEL_DEFAULT : PANEL_TALL;
        savePanelH(n);
        return n;
      }),
      texts: doc.texts,
      onChangeText: updateText,
      images: doc.images,
      shapes: doc.shapes || [],
      frame: doc.frame,
      onChangeFrame: (frame) => setDoc((d) => ({ ...d, frame }), { key: `frame:${frame.style}` }),
      onAddShape: addShape,
      onRemoveShape: removeShape,
      selectedId,
      selectedIds: selection,
      onSelect: select,
      onDuplicate: duplicateImages,
      activeTab: panelTab,
      openSlot,
      onOpenSlot: setOpenSlot,
      focusSignal,
      onOpenCutout: setCutoutEditId,
      grade: doc.grade || DEFAULT_GRADE,
      onChangeGrade: (patch) => setDoc((d) => ({ ...d, grade: { ...d.grade || DEFAULT_GRADE, ...patch } }), { key: `grade:${Object.keys(patch).join(",")}` }),
      onAddImage: addImage,
      onChangeNode: changeNode,
      onRemoveImage: removeImage,
      onMoveImage: moveImage,
      autoColors,
      onToggleAutoColors: setAutoColors,
      onSuggestColors: suggestColors,
      paletteLight: palette.colors[1],
      logo: doc.logo,
      onSetLogo: setLogoFromSrc,
      onRemoveLogo: removeLogo,
      paletteId: doc.paletteId,
      customPalette: doc.customPalette,
      onChangePalette: (paletteId) => setDoc((d) => ({ ...d, paletteId }), { key: "palette" }),
      background: doc.background,
      onSetBackground: setBackground,
      onChangeBackground: changeBackground,
      onRemoveBackground: () => setDoc((d) => ({ ...d, background: null })),
      layers: doc.layers,
      onChangeLayer: changeLayer,
      onResetLayers: resetLayers,
      textAboveLayers: doc.textAboveLayers,
      onToggleTextAbove: (textAboveLayers) => setDoc((d) => ({ ...d, textAboveLayers })),
      onApplyTemplate: applyTemplate,
      titleText: doc.texts.title?.text || "",
      getDoc: () => doc,
      onNotify: flash,
      activeTemplateId: doc.templateId
    }
  ), /* @__PURE__ */ React.createElement("main", { className: "relative flex min-h-0 min-w-0 flex-1 flex-col" }, /* @__PURE__ */ React.createElement(
    TopBar,
    {
      count: selection.length,
      label: selectionLabel,
      onOpenProps: () => selectedId && openProps(selectedId),
      onAlign: (type) => canvasRef.current?.align(type),
      onNudge: nudge,
      onDuplicate: () => duplicateImages(selection),
      canDuplicate: selection.some((id) => id.startsWith("img-") || id.startsWith("shp-")),
      onDelete: deleteSelection,
      onLock: lockSelection,
      onDeselect: () => setSelection([]),
      snapping,
      onToggleSnapping: () => setSnapping((v) => !v),
      multiSelect,
      onToggleMulti: () => setMultiSelect((v) => !v),
      zoom,
      onZoom: zoomStep
    }
  ), selection.length === 1 && (() => {
    const id = selection[0];
    if (id.startsWith("text-")) {
      const key = id.slice(5);
      return /* @__PURE__ */ React.createElement(QuickBar, { kind: "text", value: doc.texts[key], onChange: (patch) => updateText(key, patch) });
    }
    const node = id === "logo" ? doc.logo : id.startsWith("shp-") ? (doc.shapes || []).find((n) => n.id === id) : doc.images.find((n) => n.id === id);
    if (!node || node.locked) return null;
    return /* @__PURE__ */ React.createElement(QuickBar, { kind: id.startsWith("shp-") ? "shape" : "image", value: node, onChange: (patch) => changeNode(id, patch) });
  })(), /* @__PURE__ */ React.createElement("div", { className: "stage-backdrop relative min-h-0 flex-1" }, /* @__PURE__ */ React.createElement(
    CoverCanvas,
    {
      ref: canvasRef,
      texts: doc.texts,
      images: doc.images,
      shapes: doc.shapes || [],
      logo: doc.logo,
      palette,
      background: doc.background,
      layers: doc.layers,
      textAboveLayers: doc.textAboveLayers,
      frame: doc.frame,
      grade: doc.grade || DEFAULT_GRADE,
      selectedIds: selection,
      onSelect: select,
      onCommit: (patches) => applyPatches(patches),
      onOpenProps: openProps,
      fontsVersion,
      snapping,
      zoom
    }
  )), notice && /* @__PURE__ */ React.createElement(
    "div",
    {
      key: notice.id,
      className: `pointer-events-none absolute left-1/2 top-14 z-30 max-w-[92%] -translate-x-1/2 rounded-2xl border px-4 py-2 text-center text-[12px] shadow-xl backdrop-blur ${notice.tone === "error" ? "border-red-900/60 bg-red-950/90 text-red-200" : "border-gold-500/30 bg-ink-800/95 text-gold-200"}`
    },
    notice.text
  ))), previewUrl && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 flex flex-col bg-black", onClick: closePreview }, /* @__PURE__ */ React.createElement("div", { className: "flex shrink-0 items-center justify-between gap-2 p-3", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: closePreview, className: "rounded-xl border border-white/15 px-4 py-2 text-[13px] text-stone-200" }, "\u2715 \u0631\u062C\u0648\u0639 \u0644\u0644\u062A\u062D\u0631\u064A\u0631"), /* @__PURE__ */ React.createElement("div", { className: "flex gap-2" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: openMockup, className: "rounded-xl border border-gold-500/40 px-4 py-2 text-[13px] text-gold-200" }, "\u{1F4D6} \u0645\u062C\u0633\u0651\u0645"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: handleExport, className: "rounded-xl bg-gold-400 px-4 py-2 text-[13px] font-bold text-ink-950" }, "\u2B07 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u063A\u0644\u0627\u0641"))), /* @__PURE__ */ React.createElement("div", { className: "relative min-h-0 flex-1" }, /* @__PURE__ */ React.createElement(PreviewHost, { canvas: previewUrl }))), mockupCover && /* @__PURE__ */ React.createElement(
    MockupStudio,
    {
      cover: mockupCover,
      title: doc.texts.title?.text?.split("\n")[0],
      onClose: () => setMockupCover(null),
      onDone: (text, tone) => flash(text, tone)
    }
  ), showWizard && /* @__PURE__ */ React.createElement(QuickWizard, { onRun: runWizard, onClose: closeWizard }), cutoutEditId && doc.images.find((n) => n.id === cutoutEditId) && /* @__PURE__ */ React.createElement(
    CutoutEditor,
    {
      item: doc.images.find((n) => n.id === cutoutEditId),
      onClose: () => setCutoutEditId(null),
      onSave: (patch) => {
        changeNode(cutoutEditId, patch);
        setCutoutEditId(null);
        flash("\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0642\u0635");
      }
    }
  ));
}
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    window.__APP_FAILED__ = true;
    console.error(error, info);
  }
  render() {
    if (!this.state.error) return this.props.children;
    const e = this.state.error;
    return /* @__PURE__ */ React.createElement("div", { style: { minHeight: "100vh", display: "grid", placeItems: "center", background: "#070605", color: "#e6c98a", fontFamily: "Tajawal, sans-serif", padding: 24, direction: "rtl" } }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 600, width: "100%" } }, /* @__PURE__ */ React.createElement("h2", { style: { fontSize: 20, marginBottom: 10 } }, "\u062D\u062F\u062B \u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u0633\u062A\u0648\u062F\u064A\u0648"), /* @__PURE__ */ React.createElement("p", { style: { color: "#a8a29e", fontSize: 13, marginBottom: 12 } }, "\u0635\u0648\u0651\u0631 \u0647\u0630\u0647 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0648\u0623\u0631\u0633\u0644\u0647\u0627 \u0644\u0644\u0645\u0637\u0648\u0651\u0631:"), /* @__PURE__ */ React.createElement("pre", { style: { whiteSpace: "pre-wrap", direction: "ltr", textAlign: "left", background: "#15120f", padding: 12, borderRadius: 12, fontSize: 11, color: "#fca5a5", maxHeight: "50vh", overflow: "auto" } }, String(e && (e.stack || e.message) || e)), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => location.reload(), style: { marginTop: 16, background: "#d4af6a", color: "#0d0b09", padding: "10px 22px", borderRadius: 12, fontWeight: 700 } }, "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629")));
  }
}
window.__APP_STARTED__ = true;
createRoot(document.getElementById("root")).render(/* @__PURE__ */ React.createElement(ErrorBoundary, null, /* @__PURE__ */ React.createElement(App, null)));
setTimeout(() => {
  if (!window.__APP_FAILED__) {
    try {
      window.AndroidBridge?.appReady?.();
    } catch (e) {
    }
  }
}, 4e3);
