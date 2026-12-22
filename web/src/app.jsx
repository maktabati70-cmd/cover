import React, { useState, useEffect, useRef, useMemo, useCallback, forwardRef, useImperativeHandle } from 'react';
import Konva from 'konva';
import { createRoot } from 'react-dom/client';
import { Stage, Layer, Rect, Text, Transformer, Group, Shape, Ellipse, Circle, Line, Image as KonvaImage } from 'react-konva';

// مكتبة إزالة الخلفية: النسخة المدمجة أولاً ثم CDN احتياطاً
const IMGLY_URL = './imgly.js';
const IMGLY_FALLBACK = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm';

// ===== lib/constants.js =====
// الأبعاد المنطقية للغلاف (نسبة 2:3 القياسية لأغلفة الكتب)
const COVER_W = 1000;
const COVER_H = 1500;

// مضاعف دقة التصدير: 1000×1500 × 2 = 2000×3000 بكسل
const EXPORT_PIXEL_RATIO = 2;

// دقة توليد طبقات المؤثرات (أعلى من 1 لتبقى حادة عند التصدير)
const OVERLAY_SCALE = 1.5;

// ===== lib/palettes.js =====
// أنماط لونية داكنة وترابية وفاتحة.
// colors: [اللون الأساسي, لون الإضاءة, لون الأطراف]
// type: linear تدرّج قُطري | radial تدرّج دائري من المنتصف
const PALETTES = [
  { id: 'ink-night', name: 'ليل الحبر', type: 'radial', colors: ['#0b0d12', '#1c2230', '#030407'] },
  { id: 'volcanic-ash', name: 'رماد بركاني', type: 'linear', colors: ['#1a1716', '#332c28', '#0a0908'] },
  { id: 'desert-dusk', name: 'غروب الصحراء', type: 'linear', colors: ['#2a1a10', '#7a4220', '#0f0805'] },
  { id: 'burnt-clay', name: 'طين محروق', type: 'radial', colors: ['#3a1d14', '#6a3220', '#120604'] },
  { id: 'coffee', name: 'بُنّ القهوة', type: 'linear', colors: ['#24170f', '#45301f', '#0c0704'] },
  { id: 'military-olive', name: 'زيتوني عسكري', type: 'linear', colors: ['#1b1f14', '#363d27', '#090b06'] },
  { id: 'moss', name: 'أخضر الطحلب', type: 'radial', colors: ['#10201a', '#244536', '#040a07'] },
  { id: 'old-copper', name: 'نحاس قديم', type: 'linear', colors: ['#2b1c12', '#86522a', '#100a05'] },
  { id: 'amber', name: 'كهرماني', type: 'radial', colors: ['#2d1b05', '#956214', '#0f0802'] },
  { id: 'burgundy', name: 'عنّابي داكن', type: 'linear', colors: ['#2a0c10', '#651a24', '#0e0305'] },
  { id: 'night-violet', name: 'بنفسجي الليل', type: 'radial', colors: ['#17111f', '#33244a', '#07050b'] },
  { id: 'steel-blue', name: 'أزرق فولاذي', type: 'linear', colors: ['#0e1620', '#263c52', '#04070b'] },
  { id: 'charcoal-gold', name: 'فحم وذهب', type: 'radial', colors: ['#0d0c0a', '#3a3120', '#000000'] },
  { id: 'sand-fog', name: 'ضباب رملي', type: 'linear', colors: ['#3b342a', '#74695a', '#17140f'] },
  { id: 'rust', name: 'صدأ', type: 'radial', colors: ['#2e140a', '#843a16', '#0f0603'] },
  { id: 'slate', name: 'حجر الإردواز', type: 'linear', colors: ['#1c1f22', '#40464c', '#0a0b0c'] },
  { id: 'night-dunes', name: 'كثبان الليل', type: 'radial', colors: ['#1e1812', '#4f3e2b', '#080604'] },
  // ── أنماط إضافية: spot = بقعة ضوء من الأعلى، horizon = أفق، corner = ضوء من الزاوية ──
  { id: 'royal-navy', name: 'كحلي ملكي', type: 'spot', colors: ['#0a1a33', '#2c5a9e', '#030812'] },
  { id: 'emerald-night', name: 'زمرّد الليل', type: 'spot', colors: ['#06261c', '#1f7a5a', '#020d09'] },
  { id: 'ruby', name: 'ياقوتي', type: 'spot', colors: ['#3a0612', '#a3182f', '#12020a'] },
  { id: 'sapphire', name: 'ياقوت أزرق', type: 'radial', colors: ['#0b1c4a', '#2e5bd6', '#040a1c'] },
  { id: 'teal-depth', name: 'فيروزي عميق', type: 'radial', colors: ['#06303a', '#1b8a9c', '#021216'] },
  { id: 'plum', name: 'برقوقي', type: 'linear', colors: ['#2a0f2e', '#6b2a6e', '#0f0412'] },
  { id: 'mocha', name: 'موكا', type: 'spot', colors: ['#2b1b14', '#7a5440', '#0f0905'] },
  { id: 'gunmetal', name: 'رصاصي معدني', type: 'corner', colors: ['#1a1d21', '#5b636c', '#08090a'] },
  { id: 'bronze-light', name: 'ضوء برونزي', type: 'corner', colors: ['#2a1a0e', '#b07a3a', '#0c0703'] },
  { id: 'crimson-dusk', name: 'غسق قرمزي', type: 'horizon', colors: ['#1a0612', '#c0392b', '#3a0d10'] },
  { id: 'desert-gold', name: 'ذهب الصحراء', type: 'horizon', colors: ['#2a1608', '#e0a040', '#5a3412'] },
  { id: 'arctic', name: 'قطبي', type: 'horizon', colors: ['#0c1a2a', '#8fb8d8', '#1d3348'] },
  { id: 'forest-dawn', name: 'فجر الغابة', type: 'horizon', colors: ['#0d1f14', '#7aa35a', '#16301e'] },
  { id: 'ink-blue', name: 'حبر أزرق', type: 'linear', colors: ['#0a1530', '#203f7a', '#040915'] },
  { id: 'olive-gold', name: 'زيتون وذهب', type: 'corner', colors: ['#1f2210', '#9a8a3a', '#0a0b05'] },
  { id: 'smoke-gray', name: 'رمادي دخاني', type: 'spot', colors: ['#1e1e20', '#6a6a70', '#0a0a0b'] },
  { id: 'sunset-pink', name: 'غروب وردي', type: 'horizon', colors: ['#24102e', '#e46a8a', '#3a1630'] },
  { id: 'midnight-teal', name: 'منتصف الليل', type: 'corner', colors: ['#071a1f', '#2a7c86', '#020a0c'] },
  { id: 'ivory', name: 'عاجي فاتح', type: 'radial', colors: ['#e9e2d4', '#fbf8f1', '#cfc4b0'] },
  { id: 'sand-light', name: 'رملي فاتح', type: 'linear', colors: ['#d9c7a5', '#efe3c8', '#b8a07a'] },
  { id: 'sky-light', name: 'سماء صافية', type: 'horizon', colors: ['#2f6fb5', '#cfe6f7', '#7fb2dc'] },
  { id: 'mint-light', name: 'نعناعي', type: 'radial', colors: ['#bfe3d0', '#eefaf3', '#8cc7aa'] },
  { id: 'peach', name: 'خوخي', type: 'linear', colors: ['#f2b08c', '#ffe0cc', '#e08060'] },
  // ── الإصدار 2.6 ──
  { id: 'royal-purple', name: 'أرجواني ملكي', type: 'radial', colors: ['#1e0b33', '#5a2a8a', '#09030f'] },
  { id: 'wine', name: 'نبيذي', type: 'spot', colors: ['#2a0710', '#8a1a35', '#0c0205'] },
  { id: 'deep-sea', name: 'أعماق البحر', type: 'horizon', colors: ['#03141f', '#1f7a8c', '#010a10'] },
  { id: 'copper', name: 'نحاسي', type: 'corner', colors: ['#2a140a', '#b86a3a', '#0e0603'] },
  { id: 'jade', name: 'يشم', type: 'radial', colors: ['#06241c', '#2f9a78', '#020d09'] },
  { id: 'steel-mist', name: 'فولاذي', type: 'linear', colors: ['#141c26', '#5a7088', '#070a0e'] },
  { id: 'amber-night', name: 'كهرماني', type: 'spot', colors: ['#1f1205', '#c8862a', '#0a0602'] },
  { id: 'crimson-gold', name: 'قرمزي وذهبي', type: 'corner', colors: ['#3a0610', '#d9a048', '#120205'] },
  { id: 'twilight', name: 'شفق بنفسجي', type: 'horizon', colors: ['#120d2e', '#c76aa0', '#2a1640'] },
  { id: 'cosmic', name: 'كوني', type: 'radial', colors: ['#0a0620', '#3a2a9a', '#02010a'] },
  { id: 'terracotta', name: 'تيراكوتا', type: 'linear', colors: ['#4a1e12', '#c0623a', '#1e0a05'] },
  { id: 'pine', name: 'صنوبري', type: 'horizon', colors: ['#06140e', '#3a6a4a', '#0d2016'] },
  { id: 'charcoal-red', name: 'فحم وأحمر', type: 'spot', colors: ['#141212', '#a8282a', '#050404'] },
  { id: 'teal-orange', name: 'سينمائي (أزرق وبرتقالي)', type: 'corner', colors: ['#0a2a33', '#e07a3a', '#03121a'] },
  { id: 'neon-violet', name: 'نيون بنفسجي', type: 'radial', colors: ['#14052a', '#b030ff', '#05010d'] },
  { id: 'cyber-green', name: 'أخضر رقمي', type: 'spot', colors: ['#021008', '#1ec46a', '#010603'] },
  { id: 'army-olive', name: 'زيتي عسكري', type: 'linear', colors: ['#1f2414', '#5a6438', '#0b0d07'] },
  { id: 'khaki', name: 'كاكي', type: 'radial', colors: ['#5a4a2e', '#a8916a', '#2a2014'] },
  { id: 'lavender-light', name: 'خزامى فاتح', type: 'radial', colors: ['#d8cdea', '#f5f0fb', '#b4a2d2'] },
  { id: 'rose-light', name: 'وردي فاتح', type: 'linear', colors: ['#f0c4cc', '#fde8ec', '#d88a98'] },
  { id: 'paper-cream', name: 'ورقي كريمي', type: 'corner', colors: ['#efe4cc', '#fffaf0', '#d6c29a'] },
  { id: 'sage-light', name: 'مريمية', type: 'horizon', colors: ['#a8b89a', '#e8efe0', '#c4d1b6'] },
  { id: 'sunny', name: 'مشمس', type: 'radial', colors: ['#f2c94c', '#fff4c4', '#e09a2a'] },
  { id: 'ice-light', name: 'جليدي فاتح', type: 'linear', colors: ['#cfe3f2', '#f4fbff', '#9cc2de'] },
];

const getPalette = (id, custom) =>
  id === 'custom' && custom ? { id: 'custom', ...custom } : PALETTES.find((p) => p.id === id) || PALETTES[0];

// CSS مطابق لتدرّج الكانفاس — لعرض المعاينات الصغيرة في لوحة التحكم
function paletteToCss(p) {
  const [a, b, c] = p.colors;
  switch (p.type) {
    case 'radial':
      return `radial-gradient(circle at 50% 40%, ${b} 0%, ${a} 55%, ${c} 100%)`;
    case 'spot':
      return `radial-gradient(ellipse at 50% 8%, ${b} 0%, ${a} 45%, ${c} 100%)`;
    case 'corner':
      return `radial-gradient(circle at 95% 5%, ${b} 0%, ${a} 50%, ${c} 100%)`;
    case 'horizon':
      return `linear-gradient(180deg, ${a} 0%, ${b} 62%, ${c} 100%)`;
    default:
      return `linear-gradient(165deg, ${b} 0%, ${a} 50%, ${c} 100%)`;
  }
}

// ===== lib/fonts.js =====
// ─────────────────────────────────────────────────────────────
// الخطوة 4: تحميل الخطوط العربية من Google Fonts ديناميكياً
// ─────────────────────────────────────────────────────────────
// الكانفاس (Konva) لا يعيد الرسم تلقائياً عند وصول الخط، لذلك:
// 1) نحقن <link> لملف CSS الخاص بالخط عند الحاجة فقط.
// 2) ننتظر document.fonts.load حتى يصبح الخط جاهزاً فعلياً للرسم.
// 3) نُعلم الواجهة (عبر useArabicFonts) لتعيد رسم النصوص بالقياسات الصحيحة.

const FONT_CATEGORIES = [
  { id: 'calligraphy', label: 'خطوط تراثية وزخرفية' },
  { id: 'naskh', label: 'نسخ وكلاسيكي' },
  { id: 'kufi', label: 'كوفي' },
  { id: 'display', label: 'عناوين عريضة' },
  { id: 'modern', label: 'حديث' },
  { id: 'hand', label: 'يدوي ومرح' },
];

// pkg: اسم الحزمة في fontsource (لدمج الخط داخل تطبيق أندرويد)
// core: يُحمَّل عند بدء التشغيل — البقية تُحمَّل عند اختيارها فقط
const ARABIC_FONTS = [
  // ── تراثية وزخرفية ──
  { family: 'Aref Ruqaa', label: 'عارف رقعة', weights: [400, 700], category: 'calligraphy', pkg: 'aref-ruqaa', core: true },
  { family: 'Aref Ruqaa Ink', label: 'عارف رقعة — حبر', weights: [400, 700], category: 'calligraphy', pkg: 'aref-ruqaa-ink' },
  { family: 'Noto Nastaliq Urdu', label: 'نستعليق', weights: [400, 700], category: 'calligraphy', pkg: 'noto-nastaliq-urdu' },
  { family: 'Gulzar', label: 'گلزار — نستعليق', weights: [400], category: 'calligraphy', pkg: 'gulzar' },
  { family: 'Qahiri', label: 'القاهري — كوفي مزخرف', weights: [400], category: 'calligraphy', pkg: 'qahiri' },
  { family: 'Alkalami', label: 'الكلامي — مغربي', weights: [400], category: 'calligraphy', pkg: 'alkalami' },
  { family: 'Reem Kufi Ink', label: 'ريم كوفي — حبر', weights: [400], category: 'calligraphy', pkg: 'reem-kufi-ink' },
  // ── نسخ وكلاسيكي ──
  { family: 'Amiri', label: 'أميري', weights: [400, 700], category: 'naskh', pkg: 'amiri', core: true },
  { family: 'Amiri Quran', label: 'أميري قرآن', weights: [400], category: 'naskh', pkg: 'amiri-quran' },
  { family: 'Scheherazade New', label: 'شهرزاد', weights: [400, 700], category: 'naskh', pkg: 'scheherazade-new' },
  { family: 'Noto Naskh Arabic', label: 'نوتو نسخ', weights: [400, 700], category: 'naskh', pkg: 'noto-naskh-arabic' },
  { family: 'Lateef', label: 'لطيف', weights: [400, 700], category: 'naskh', pkg: 'lateef' },
  { family: 'Markazi Text', label: 'مركزي', weights: [400, 700], category: 'naskh', pkg: 'markazi-text' },
  { family: 'Mirza', label: 'ميرزا', weights: [400, 700], category: 'naskh', pkg: 'mirza' },
  { family: 'Harmattan', label: 'هرمتان', weights: [400, 700], category: 'naskh', pkg: 'harmattan' },
  { family: 'El Messiri', label: 'المسيري', weights: [400, 700], category: 'naskh', pkg: 'el-messiri' },
  // ── كوفي ──
  { family: 'Reem Kufi', label: 'ريم كوفي', weights: [400, 500, 700], category: 'kufi', pkg: 'reem-kufi', core: true },
  { family: 'Reem Kufi Fun', label: 'ريم كوفي — مرح', weights: [400, 700], category: 'kufi', pkg: 'reem-kufi-fun' },
  { family: 'Noto Kufi Arabic', label: 'نوتو كوفي', weights: [400, 700, 900], category: 'kufi', pkg: 'noto-kufi-arabic' },
  { family: 'Kufam', label: 'كوفام', weights: [400, 700, 900], category: 'kufi', pkg: 'kufam' },
  // ── عناوين عريضة ──
  { family: 'Lalezar', label: 'لاله‌زار', weights: [400], category: 'display', pkg: 'lalezar', core: true },
  { family: 'Rakkas', label: 'رقّاص', weights: [400], category: 'display', pkg: 'rakkas' },
  { family: 'Jomhuria', label: 'جمهورية', weights: [400], category: 'display', pkg: 'jomhuria' },
  { family: 'Katibeh', label: 'كاتبة', weights: [400], category: 'display', pkg: 'katibeh' },
  { family: 'Blaka', label: 'بلاكا — قوطي', weights: [400], category: 'display', pkg: 'blaka' },
  { family: 'Badeen Display', label: 'بديع', weights: [400], category: 'display', pkg: 'badeen-display' },
  { family: 'Changa', label: 'شانغا', weights: [400, 700, 800], category: 'display', pkg: 'changa' },
  // ── حديث ──
  { family: 'Cairo', label: 'القاهرة', weights: [400, 700, 900], category: 'modern', pkg: 'cairo', core: true },
  { family: 'Tajawal', label: 'تجوال', weights: [400, 500, 700, 900], category: 'modern', pkg: 'tajawal', core: true },
  { family: 'Almarai', label: 'المراعي', weights: [400, 700, 800], category: 'modern', pkg: 'almarai', core: true },
  { family: 'Mada', label: 'مدى', weights: [400, 700, 900], category: 'modern', pkg: 'mada' },
  { family: 'Readex Pro', label: 'ريدكس', weights: [400, 700], category: 'modern', pkg: 'readex-pro' },
  { family: 'IBM Plex Sans Arabic', label: 'بلكس عربي', weights: [400, 700], category: 'modern', pkg: 'ibm-plex-sans-arabic' },
  { family: 'Baloo Bhaijaan 2', label: 'بالو', weights: [400, 700, 800], category: 'modern', pkg: 'baloo-bhaijaan-2' },
  // ── يدوي ومرح ──
  { family: 'Marhey', label: 'مرحي', weights: [400, 700], category: 'hand', pkg: 'marhey' },
  { family: 'Lemonada', label: 'ليمونادة', weights: [400, 700], category: 'hand', pkg: 'lemonada' },
  { family: 'Vibes', label: 'فايبز', weights: [400], category: 'hand', pkg: 'vibes' },
  // ── الإصدار 2.6 ──
  { family: 'Ruwudu', label: 'رُوُدو — ديواني', weights: [400, 700], category: 'calligraphy', pkg: 'ruwudu' },
  { family: 'Noto Sans Arabic', label: 'نوتو سانس', weights: [400, 700, 900], category: 'modern', pkg: 'noto-sans-arabic' },
  { family: 'Alexandria', label: 'الإسكندرية', weights: [400, 700, 900], category: 'modern', pkg: 'alexandria' },
  { family: 'Zain', label: 'زين', weights: [400, 700, 900], category: 'modern', pkg: 'zain' },
  { family: 'Beiruti', label: 'بيروتي', weights: [400, 700, 900], category: 'modern', pkg: 'beiruti' },
  { family: 'Rubik', label: 'روبيك', weights: [400, 700, 900], category: 'modern', pkg: 'rubik' },
  { family: 'Vazirmatn', label: 'وزيرمتن', weights: [400, 700, 900], category: 'modern', pkg: 'vazirmatn' },
  { family: 'Cairo Play', label: 'القاهرة — ملوّن', weights: [400, 700, 900], category: 'display', pkg: 'cairo-play' },
  { family: 'Handjet', label: 'هاندجت — نقطي', weights: [400, 700], category: 'display', pkg: 'handjet' },
  { family: 'Blaka Hollow', label: 'بلاكا — مفرّغ', weights: [400], category: 'display', pkg: 'blaka-hollow' },
  { family: 'Blaka Ink', label: 'بلاكا — حبر', weights: [400], category: 'display', pkg: 'blaka-ink' },
  { family: 'Playpen Sans Arabic', label: 'قلم مرح', weights: [400, 700], category: 'hand', pkg: 'playpen-sans-arabic' },
];

const WEIGHT_LABELS = {
  200: 'رفيع جداً',
  300: 'رفيع',
  600: 'نصف عريض',
  400: 'عادي',
  500: 'متوسط',
  700: 'عريض',
  800: 'عريض جداً',
  900: 'أسود',
};

const SAMPLE_TEXT = 'أبجد هوز حطي كلمن';
const cache = new Map(); // family -> Promise

function getFontMeta(family) {
  return ARABIC_FONTS.find((f) => f.family === family);
}

function buildGoogleFontsUrl(font) {
  const family = font.family.replace(/ /g, '+');
  return `https://fonts.googleapis.com/css2?family=${family}:wght@${font.weights.join(';')}&display=swap`;
}

function injectStylesheet(href, family) {
  return new Promise((resolve) => {
    const existing = document.querySelector(`link[data-cover-font="${family}"]`);
    if (existing) return resolve();
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.coverFont = family;
    link.onload = () => resolve();
    link.onerror = () => resolve(); // لا نوقف التطبيق إذا فشل خط واحد
    document.head.appendChild(link);
  });
}

/** يحمّل خطاً واحداً بكل أوزانه ويعيد Promise تُحل عند جاهزيته للرسم */
function loadGoogleFont(family) {
  if (cache.has(family)) return cache.get(family);
  const font = getFontMeta(family);
  if (!font) return Promise.resolve(false);

  // في تطبيق أندرويد الخطوط مدمجة محلياً (window.__LOCAL_FONTS__) فلا حاجة لـ Google Fonts
  const local = typeof window !== 'undefined' && window.__LOCAL_FONTS__;
  const promise = (local ? Promise.resolve() : injectStylesheet(buildGoogleFontsUrl(font), family))
    .then(() =>
      Promise.all(font.weights.map((w) => document.fonts.load(`${w} 64px "${family}"`, SAMPLE_TEXT)))
    )
    .then(() => true)
    .catch((err) => {
      console.warn(`تعذّر تحميل الخط ${family}`, err);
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

/** أقرب وزن متاح للخط (مثلاً Lalezar لا يملك إلا 400) */
function closestWeight(family, weight) {
  const font = getFontMeta(family);
  if (!font) return weight;
  return font.weights.reduce((best, w) => (Math.abs(w - weight) < Math.abs(best - weight) ? w : best));
}

// ===== lib/image.js =====
// أدوات مساعدة للصور

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function canvasToBlob(canvas, type = 'image/png', quality = 1) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** تصغير الصور الضخمة قبل التفريغ — يسرّع النموذج كثيراً دون خسارة ملحوظة */
async function downscaleImage(blob, maxSide = 2048) {
  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;
  const ratio = Math.min(1, maxSide / Math.max(width, height));
  if (ratio === 1) {
    bitmap.close?.();
    return blob;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvasToBlob(canvas, 'image/png');
}

/** قصّ الحواف الشفافة حول العنصر المفرَّغ ليُحيط به إطار التحويل بدقة */
async function trimTransparent(blob, alphaThreshold = 8, padding = 4) {
  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();

  const { data } = ctx.getImageData(0, 0, width, height);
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
  if (maxX < 0) return blob; // الصورة شفافة بالكامل

  minX = Math.max(0, minX - padding);
  minY = Math.max(0, minY - padding);
  maxX = Math.min(width - 1, maxX + padding);
  maxY = Math.min(height - 1, maxY + padding);
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  if (w === width && h === height) return blob;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d').drawImage(canvas, minX, minY, w, h, 0, 0, w, h);
  return canvasToBlob(out, 'image/png');
}

/** حجم مبدئي مناسب لعنصر جديد داخل الغلاف */
function fitSize(naturalW, naturalH, maxW, maxH) {
  const ratio = Math.min(maxW / naturalW, maxH / naturalH, 1e9);
  return { width: naturalW * ratio, height: naturalH * ratio };
}

// ===== lib/color.js =====
// ─────────────────────────────────────────────────────────────
// استخراج ألوان الصورة واقتراح نمط لوني ولون للعنوان تلقائياً
// ─────────────────────────────────────────────────────────────


const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex({ r, g, b }) {
  return '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}

function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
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
  s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex({ r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 });
}

const dist = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);

/** أهم ألوان الصورة مرتبة حسب مساحتها (يتجاهل البكسلات الشفافة) */
async function extractColors(src, max = 8) {
  const img = await loadImage(src);
  const scale = Math.min(1, 96 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const buckets = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const bk = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    bk.r += data[i]; bk.g += data[i + 1]; bk.b += data[i + 2]; bk.n++;
    buckets.set(key, bk);
  }
  const list = [...buckets.values()]
    .map((bk) => ({ r: bk.r / bk.n, g: bk.g / bk.n, b: bk.b / bk.n, n: bk.n }))
    .sort((a, b) => b.n - a.n);

  const picked = [];
  for (const c of list) {
    if (picked.every((p) => dist(p, c) > 48)) picked.push(c);
    if (picked.length >= max) break;
  }
  const total = picked.reduce((s, c) => s + c.n, 0) || 1;
  return picked.map((c) => ({ ...c, ...rgbToHsl(c), hex: rgbToHex(c), share: c.n / total }));
}

/** يبني نمطاً لونياً داكناً من ألوان الصورة + ألوان متناسقة للنصوص */
function suggestDesign(colors) {
  if (!colors.length) return null;
  const dominant = colors[0];
  const accent = [...colors].sort((a, b) => b.s * (0.35 + b.l) - a.s * (0.35 + a.l))[0];
  const hue = dominant.s < 0.08 ? accent.h : dominant.h;
  const sat = clamp(dominant.s, 0.12, 0.5);

  return {
    palette: {
      name: 'من الصورة',
      type: 'radial',
      colors: [hslToHex(hue, sat, 0.09), hslToHex(hue, Math.min(0.6, sat * 1.2), 0.25), hslToHex(hue, sat * 0.7, 0.03)],
    },
    title: hslToHex(accent.h, clamp(accent.s, 0.3, 0.7), 0.8),
    titleEnd: hslToHex(accent.h, clamp(accent.s, 0.4, 0.8), 0.55),
    subtitle: hslToHex(accent.h, 0.22, 0.7),
    glow: hslToHex(accent.h, 0.75, 0.55),
    swatches: colors.map((c) => c.hex),
  };
}

// ===== lib/shapes.js =====
// ─────────────────────────────────────────────────────────────
// أشكال زخرفية: خلفيات خلف الصور (محراب، قوس…) ولوحة النص الزخرفية
// تُرسم داخل Konva Shape عبر sceneFunc، ومركزها (0,0)
// ─────────────────────────────────────────────────────────────

const BACKDROP_SHAPES = [
  { id: 'none', label: 'بدون' },
  { id: 'mihrab', label: 'محراب', w: 0.95, h: 1.1, y: -0.06 },
  { id: 'arch', label: 'قوس مدبّب', w: 0.9, h: 1.05, y: -0.04 },
  { id: 'round', label: 'قوس دائري', w: 0.85, h: 1.0, y: -0.04 },
  { id: 'circle', label: 'دائرة', w: 0.9, h: 0.9 * 1, y: -0.12 },
  { id: 'rect', label: 'مستطيل', w: 0.85, h: 0.95, y: -0.04 },
  { id: 'diamond', label: 'معيّن', w: 1.1, h: 1.1, y: -0.05 },
  { id: 'glow', label: 'توهّج', w: 1.4, h: 1.3, y: -0.05 },
];

const DEFAULT_BACKDROP = {
  shape: 'none',
  color: '#b3121f',
  opacity: 0.9,
  width: 1,
  height: 1,
  offsetY: 0,
  fade: 0.25,
  pattern: 0,
  stroke: false,
  strokeColor: '#d4af6a',
};

const K = 0.5522847498;

function ellipsePath(ctx, rx, ry) {
  ctx.moveTo(rx, 0);
  ctx.bezierCurveTo(rx, ry * K, rx * K, ry, 0, ry);
  ctx.bezierCurveTo(-rx * K, ry, -rx, ry * K, -rx, 0);
  ctx.bezierCurveTo(-rx, -ry * K, -rx * K, -ry, 0, -ry);
  ctx.bezierCurveTo(rx * K, -ry, rx, -ry * K, rx, 0);
}

function traceBackdrop(ctx, shape, w, h) {
  const hw = w / 2, hh = h / 2;
  ctx.beginPath();
  switch (shape) {
    case 'mihrab': {
      const iw = hw * 0.82;
      const shoulder = -hh + h * 0.42;
      const step = shoulder - w * 0.06;
      const spring = -hh + h * 0.28;
      const rise = spring + hh;
      ctx.moveTo(-hw, hh);
      ctx.lineTo(-hw, shoulder);
      ctx.lineTo(-iw, step);
      ctx.lineTo(-iw, spring);
      ctx.bezierCurveTo(-iw, spring - rise * 0.55, -iw * 0.15, -hh + rise * 0.15, 0, -hh);
      ctx.bezierCurveTo(iw * 0.15, -hh + rise * 0.15, iw, spring - rise * 0.55, iw, spring);
      ctx.lineTo(iw, step);
      ctx.lineTo(hw, shoulder);
      ctx.lineTo(hw, hh);
      break;
    }
    case 'arch': {
      const spring = -hh + h * 0.3;
      const rise = spring + hh;
      ctx.moveTo(-hw, hh);
      ctx.lineTo(-hw, spring);
      ctx.bezierCurveTo(-hw, spring - rise * 0.6, -hw * 0.12, -hh + rise * 0.12, 0, -hh);
      ctx.bezierCurveTo(hw * 0.12, -hh + rise * 0.12, hw, spring - rise * 0.6, hw, spring);
      ctx.lineTo(hw, hh);
      break;
    }
    case 'round':
      ctx.moveTo(-hw, hh);
      ctx.lineTo(-hw, -hh + hw);
      ctx.arc(0, -hh + hw, hw, Math.PI, 0, false);
      ctx.lineTo(hw, hh);
      break;
    case 'diamond':
      ctx.moveTo(0, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(0, hh);
      ctx.lineTo(-hw, 0);
      break;
    case 'rect':
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw, -hh);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      break;
    default: // circle, glow
      ellipsePath(ctx, hw, hh);
  }
  ctx.closePath();
}

/** لوحة زخرفية بزوايا مقعّرة وأطراف مدبّبة — توضع خلف العنوان */
function tracePlaque(ctx, w, h) {
  const hw = w / 2, hh = h / 2;
  const r = h * 0.2;
  const p = h * 0.18;
  ctx.beginPath();
  ctx.moveTo(-hw + r, -hh);
  ctx.lineTo(hw - r, -hh);
  ctx.arc(hw, -hh, r, Math.PI, Math.PI / 2, true);
  ctx.lineTo(hw, -hh * 0.35);
  ctx.lineTo(hw + p, 0);
  ctx.lineTo(hw, hh * 0.35);
  ctx.lineTo(hw, hh - r);
  ctx.arc(hw, hh, r, -Math.PI / 2, -Math.PI, true);
  ctx.lineTo(-hw + r, hh);
  ctx.arc(-hw, hh, r, 0, -Math.PI / 2, true);
  ctx.lineTo(-hw, hh * 0.35);
  ctx.lineTo(-hw - p, 0);
  ctx.lineTo(-hw, -hh * 0.35);
  ctx.lineTo(-hw, -hh + r);
  ctx.arc(-hw, -hh, r, Math.PI / 2, 0, true);
  ctx.closePath();
}

function rgba(hex, a) {
  const h = (hex || '#000000').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** تلاشي حواف الصورة (أسفل / إطار بيضاوي) حتى تندمج مع الخلفية */
function makeFadedImage(img, bottom = 0, edges = 0) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'destination-in';
  if (bottom > 0) {
    const g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, '#000');
    g.addColorStop(Math.max(0, 1 - bottom), '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  if (edges > 0) {
    const R = c.width / 2;
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2);
    ctx.scale(1, c.height / c.width);
    const g = ctx.createRadialGradient(0, 0, R * (1 - edges) * 0.95, 0, 0, R * 1.02);
    g.addColorStop(0, '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1e5, -1e5, 2e5, 2e5);
    ctx.restore();
  }
  return c;
}

// ===== lib/textMeasure.js =====
// قياس أسطر النص بعد الالتفاف (لرسم الأشرطة والصناديق خلف كل سطر بدقة)

let ctx = null;
function getCtx() {
  if (!ctx) ctx = document.createElement('canvas').getContext('2d');
  return ctx;
}

function measureLines(t) {
  const c = getCtx();
  c.font = `${t.weight} ${t.size}px "${t.font}"`;
  const ls = t.letterSpacing || 0;
  const measure = (s) => c.measureText(s).width + Math.max(0, s.length - 1) * ls;
  const out = [];
  for (const para of String(t.text || '').split('\n')) {
    const words = para.split(' ');
    let line = '';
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

/** التاريخ الهجري الحالي بالأرقام العربية: "جمادى الأولى\n١٤٤٨هـ" */
function hijriNow() {
  try {
    const parts = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', { month: 'long', year: 'numeric' }).formatToParts(new Date());
    const month = parts.find((p) => p.type === 'month')?.value || '';
    const year = parts.find((p) => p.type === 'year')?.value || '';
    return `${month}\n${year}هـ`;
  } catch {
    return '١٤٤٨هـ';
  }
}

// ===== lib/maskRefine.js =====
// ─────────────────────────────────────────────────────────────
// تحسين قناع القص: حدّة الحواف، تقليص الهالة، التنعيم، إزالة التلوّث اللوني
// كل شيء داخل المتصفح على Canvas
// ─────────────────────────────────────────────────────────────

const DEFAULT_REFINE = { hardness: 0.4, shrink: 1.2, feather: 0.8, decontaminate: true };
const WORK_MAX_SIDE = 1800; // كافٍ للغلاف وأسرع على الهاتف

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

const ctx2d = (c) => c.getContext('2d', { willReadFrequently: true });

/** نسخة من الصورة بحجم العمل (أطول ضلع ≤ maxSide) */
function toWorkCanvas(src, maxSide = WORK_MAX_SIDE) {
  const w0 = src.naturalWidth || src.width;
  const h0 = src.naturalHeight || src.height;
  const r = Math.min(1, maxSide / Math.max(w0, h0));
  const c = makeCanvas(w0 * r, h0 * r);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

/** يحوّل قناة الشفافية لصورة مفرّغة إلى قناع رمادي (أبيض = يبقى) */
function alphaToMask(fg, w, h) {
  const c = makeCanvas(w, h);
  const ctx = ctx2d(c);
  ctx.drawImage(fg, 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = d[i + 3];
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** القناع الأساسي + تعديلات الفرشاة (أسود = ممحاة، أبيض = استعادة) */
function combineMask(base, edits, w = base.width, h = base.height) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(base, 0, 0, c.width, c.height);
  if (edits) ctx.drawImage(edits, 0, 0, c.width, c.height);
  return c;
}

function blurred(src, px) {
  const c = makeCanvas(src.width, src.height);
  const ctx = c.getContext('2d');
  ctx.filter = `blur(${px}px)`;
  ctx.drawImage(src, 0, 0);
  ctx.filter = 'none';
  return c;
}

/**
 * يُنتج صورة مفرّغة نهائية (RGBA) من الأصل + القناع الخام.
 * scale: نسبة الدقة الحالية إلى دقة العمل (للمعاينة المصغّرة).
 */
function refineCutout(original, rawMask, params = DEFAULT_REFINE, scale = 1) {
  const w = original.width, h = original.height;
  let m = makeCanvas(w, h);
  ctx2d(m).drawImage(rawMask, 0, 0, w, h);

  // 1) تقليص الحواف (يزيل هالة الخلفية): تمويه ثم رفع العتبة
  const shrink = (params.shrink || 0) * scale;
  if (shrink > 0.05) m = blurred(m, shrink);

  // 2) حدّة الحواف عبر جدول تحويل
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
  for (let i = 0; i < 256; i++) lut[i] = Math.max(0, Math.min(1, (i / 255 - lo) / Math.max(0.001, hi - lo))) * 255;
  for (let i = 0; i < md.length; i += 4) md[i] = md[i + 1] = md[i + 2] = lut[md[i]];
  mctx.putImageData(mImg, 0, 0);

  // 3) تنعيم الحافة
  const feather = (params.feather || 0) * scale;
  if (feather > 0.05) m = blurred(m, feather);
  const alpha = ctx2d(m).getImageData(0, 0, w, h).data;

  // 4) تركيب النتيجة
  const out = makeCanvas(w, h);
  const octx = ctx2d(out);
  octx.drawImage(original, 0, 0, w, h);
  const oImg = octx.getImageData(0, 0, w, h);
  const od = oImg.data;

  // 5) إزالة التلوّث اللوني: ألوان الحافة تُستبدل بألوان الداخل المجاورة
  let bleed = null;
  if (params.decontaminate) {
    const core = makeCanvas(w, h);
    const cctx = ctx2d(core);
    const cImg = cctx.createImageData(w, h);
    const cd = cImg.data;
    for (let i = 0; i < cd.length; i += 4) {
      const a = alpha[i];
      if (a > 200) {
        cd[i] = od[i]; cd[i + 1] = od[i + 1]; cd[i + 2] = od[i + 2]; cd[i + 3] = 255;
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

// ===== lib/backgroundRemoval.js =====
// ─────────────────────────────────────────────────────────────
// إزالة الخلفية بالكامل داخل المتصفح (Client-side)
// ─────────────────────────────────────────────────────────────
// المكتبة: @imgly/background-removal (ONNX Runtime + WebAssembly / WebGPU)
// • الصورة لا تغادر جهاز المستخدم — لا يوجد أي API خارجي للمعالجة.
// • في أول استخدام تُنزَّل ملفات النموذج وتُخزَّن في المتصفح.
//
// المسار المحسّن:
//   1) النموذج يُنتج قناعاً (Mask) على نسخة بحجم العمل.
//   2) القناع يُحسَّن (حدّة، تقليص الهالة، تنعيم، إزالة التلوّث اللوني) — lib/maskRefine.js
//   3) يُطبَّق على الصورة بدقتها، ويُحفظ القناع لإعادة التحرير يدوياً لاحقاً.




const QUALITY_MODES = [
  { id: 'high', label: 'دقة قصوى', model: 'isnet' },
  { id: 'balanced', label: 'متوازن', model: 'isnet_fp16' },
  { id: 'fast', label: 'سريع', model: 'isnet_quint8' },
];

// في تطبيق أندرويد: نموذج «متوازن» ومحرك التشغيل مدمجان داخل التطبيق (لا تنزيل)
const LOCAL_MODEL = 'isnet_fp16';
let localPathPromise = null;
function localEnginePath() {
  if (!localPathPromise) {
    const path = typeof window !== 'undefined' && window.__LOCAL_IMGLY_PATH__;
    localPathPromise = !path
      ? Promise.resolve(null)
      : fetch(path + 'resources.json', { cache: 'no-store' })
          .then((r) => (r.ok ? path : null))
          .catch(() => null);
  }
  return localPathPromise;
}

function hasLocalEngine() {
  return typeof window !== 'undefined' && !!window.__LOCAL_IMGLY_PATH__;
}

const QUALITY_KEY = 'cover-studio-cut-quality';

function getCutQuality() {
  const fallback = hasLocalEngine() ? 'balanced' : 'high';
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
    /* التخزين غير متاح */
  }
}

const BG_REMOVAL_CONFIG = {
  output: { format: 'image/png', quality: 1 },
  // publicPath: `${typeof window !== 'undefined' ? window.location.origin : ''}/imgly/`,
  debug: false,
};

// مصادر المكتبة بالترتيب: النسخة المدمجة (أو npm) ثم نسخة CDN احتياطية
const LIB_LOADERS = [
  () => import(IMGLY_URL),
  () => import(IMGLY_FALLBACK),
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
  if (typeof lib.preload === 'function') await lib.preload(BG_REMOVAL_CONFIG);
}

function describeProgress(key, current, total) {
  const downloading = key.startsWith('fetch');
  return {
    phase: downloading ? 'download' : 'compute',
    label: downloading ? 'تنزيل نموذج الذكاء الاصطناعي (مرة واحدة فقط)…' : 'جارٍ كشف الشخص/العنصر داخل المتصفح…',
    percent: total ? Math.min(100, Math.round((current / total) * 100)) : 0,
  };
}

async function toBlob(input) {
  if (typeof input === 'string') return (await fetch(input)).blob();
  return input;
}

/** يُرجع الصورة بحجم العمل + قناعها الخام من النموذج */
let workingAttempt = null; // آخر طريقة نجحت — نبدأ بها في المرة القادمة

async function aiMask(input, onProgress, quality = getCutQuality()) {
  onProgress?.({ phase: 'prepare', label: 'تجهيز الصورة…', percent: 0 });
  const bitmap = await createImageBitmap(await toBlob(input));
  const original = toWorkCanvas(bitmap);
  bitmap.close?.();

  const model = (QUALITY_MODES.find((q) => q.id === quality) || QUALITY_MODES[0]).model;
  const localPath = model === LOCAL_MODEL ? await localEnginePath() : null;
  const workBlob = await canvasToBlob(original);

  // محاولات متتالية: المحرك المدمج ← ملفات النموذج من الإنترنت ← المكتبة كاملة من الإنترنت
  const attempts = [];
  if (localPath) attempts.push({ lib: 0, publicPath: localPath, name: 'المحرك المدمج' });
  attempts.push({ lib: 0, publicPath: null, name: 'النموذج من الإنترنت' });
  attempts.push({ lib: 1, publicPath: null, name: 'المكتبة الاحتياطية' });
  if (workingAttempt) attempts.sort((a, b) => (a.name === workingAttempt ? -1 : b.name === workingAttempt ? 1 : 0));

  const errors = [];
  for (const att of attempts) {
    try {
      const { removeBackground } = await loadLibrary(att.lib);
      const fg = await removeBackground(workBlob, {
        ...BG_REMOVAL_CONFIG,
        ...(att.publicPath ? { publicPath: att.publicPath } : {}),
        model,
        progress: (key, current, total) => onProgress?.(describeProgress(key, current, total)),
      });
      workingAttempt = att.name;
      const fgBitmap = await createImageBitmap(fg);
      const mask = alphaToMask(fgBitmap, original.width, original.height);
      fgBitmap.close?.();
      return { original, mask };
    } catch (e) {
      console.warn(`فشلت محاولة القص (${att.name})`, e);
      errors.push(`${att.name}: ${e?.message || e}`);
    }
  }
  throw new Error('تعذّر تشغيل محرك القص — ' + errors.join(' | '));
}

/**
 * إزالة الخلفية مع تحسين الحواف.
 * @returns {Promise<{blob: Blob, maskUrl: string}>}
 */
async function removeImageBackgroundDetailed(input, onProgress, params = DEFAULT_REFINE) {
  const { original, mask } = await aiMask(input, onProgress);
  onProgress?.({ phase: 'finish', label: 'تحسين الحواف وإزالة الهالة…', percent: 100 });
  const out = refineCutout(original, mask, params, 1);
  const blob = await trimTransparent(await canvasToBlob(out));
  const maskUrl = URL.createObjectURL(await canvasToBlob(mask));
  return { blob, maskUrl };
}

/** واجهة مبسّطة (للتوافق): تُرجع Blob للصورة المفرّغة فقط */
async function removeImageBackground(input, onProgress) {
  return (await removeImageBackgroundDetailed(input, onProgress)).blob;
}

// ===== lib/exportImage.js =====
// ─────────────────────────────────────────────────────────────
// الخطوة 5: تصدير الغلاف كصورة PNG عالية الدقة (pixelRatio: 2)
// ─────────────────────────────────────────────────────────────


/**
 * تصدير لوحة Konva بدقة ثابتة بغض النظر عن حجم المعاينة على الشاشة.
 * المعاينة مصغّرة بمعامل displayScale، لذلك نقسم عليه:
 *   1000×1500 (منطقي) × 2 = 2000×3000 بكسل دائماً.
 */
function exportStageToBlob(stage, { pixelRatio = EXPORT_PIXEL_RATIO, mimeType = 'image/png' } = {}) {
  const displayScale = stage.scaleX() || 1;
  const effectiveRatio = pixelRatio / displayScale;
  return new Promise((resolve, reject) => {
    try {
      stage.toBlob({
        mimeType,
        quality: 1,
        pixelRatio: effectiveRatio,
        callback: (blob) => (blob ? resolve(blob) : reject(new Error('فشل إنشاء الصورة'))),
      });
    } catch (err) {
      reject(err);
    }
  });
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(',')[1] || '');
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
}

/** داخل تطبيق أندرويد: نرسل الملف على أجزاء إلى الكود الأصلي ليحفظه في الصور/التنزيلات */
async function saveViaAndroid(blob, filename) {
  const bridge = window.AndroidBridge;
  const b64 = await blobToBase64(blob);
  const id = bridge.beginFile(filename, blob.type || 'application/octet-stream');
  const CHUNK = 512 * 1024; // مضاعف 4 حتى يُفك كل جزء مستقلاً
  for (let i = 0; i < b64.length; i += CHUNK) bridge.appendChunk(id, b64.slice(i, i + CHUNK));
  bridge.finishFile(id);
}

function isAndroidApp() {
  return typeof window !== 'undefined' && !!window.AndroidBridge;
}

function downloadBlob(blob, filename = 'book-cover.png') {
  if (isAndroidApp()) return saveViaAndroid(blob, filename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

/**
 * بديل HTML → Image لأي عنصر DOM (مثلاً لو بُنيت المعاينة بعناصر HTML بدل الكانفاس).
 * ننتظر الخطوط أولاً حتى لا تُصدَّر النصوص بخط بديل.
 */
async function exportDomNodeToPNG(node, filename = 'book-cover.png', pixelRatio = EXPORT_PIXEL_RATIO) {
  const { toBlob } = await import('https://esm.sh/html-to-image@1.11.11');
  await document.fonts.ready;
  const blob = await toBlob(node, { pixelRatio, cacheBust: true, backgroundColor: '#000' });
  downloadBlob(blob, filename);
  return blob;
}

function coverFileName(title) {
  const safe = (title || 'غلاف').replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 60) || 'غلاف';
  return `${safe}.png`;
}

// ===== lib/overlays.js =====
// ─────────────────────────────────────────────────────────────
// نظام الطبقات والمؤثرات (Overlays & Textures)
// ─────────────────────────────────────────────────────────────
// كل طبقة تُولَّد برمجياً على Canvas مستقل (بدون ملفات صور خارجية)،
// باستخدام مولّد أرقام عشوائية ثابت البذرة حتى تبقى النتيجة نفسها بين الجلسات.
// تُرسم الطبقة فوق التصميم في Konva مع وضع دمج (blend) وشفافية يتحكم بها المستخدم.
// لاستبدال أي طبقة بصورة PNG حقيقية: غيّر draw لترسم الصورة عبر ctx.drawImage.



// ───────── أدوات ─────────
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

function softDot(ctx, x, y, radius, color0, color1 = 'rgba(0,0,0,0)') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color0);
  g.addColorStop(1, color1);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

function organicBlob(ctx, x, y, radius, r) {
  const p1 = r() * TAU, p2 = r() * TAU, k1 = 2 + Math.floor(r() * 3), k2 = 5 + Math.floor(r() * 4);
  ctx.beginPath();
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * TAU;
    const rr = radius * (1 + 0.12 * Math.sin(k1 * a + p1) + 0.06 * Math.sin(k2 * a + p2));
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}

// ═════════ الطقس ═════════
function drawRain(ctx, w, h, r) {
  ctx.fillStyle = 'rgba(140,160,185,0.08)';
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = 'round';
  for (let i = 0; i < 1700; i++) {
    const depth = r();
    const x = r() * w * 1.3 - w * 0.15;
    const y = r() * h * 1.1 - h * 0.05;
    const len = 16 + depth * 64;
    ctx.strokeStyle = `rgba(215,228,242,${0.07 + depth * 0.42})`;
    ctx.lineWidth = 0.4 + depth * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.22, y + len);
    ctx.stroke();
  }
  // رذاذ على الأرض
  for (let i = 0; i < 260; i++) {
    softDot(ctx, r() * w, h * (0.86 + r() * 0.14), 1 + r() * 3, 'rgba(230,240,250,0.35)');
  }
}

function drawSnow(ctx, w, h, r) {
  for (let i = 0; i < 1200; i++) {
    const s = r();
    const radius = 0.6 + s * s * s * 7;
    softDot(ctx, r() * w, r() * h, radius, `rgba(255,255,255,${0.45 + s * 0.55})`);
  }
}

function drawDust(ctx, w, h, r) {
  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, 'rgba(195,145,85,0.5)');
  g.addColorStop(0.45, 'rgba(175,125,75,0.16)');
  g.addColorStop(1, 'rgba(150,110,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // سحب غبار أفقية
  for (let i = 0; i < 45; i++) {
    ctx.save();
    ctx.translate(r() * w, h * (0.3 + r() * 0.75));
    ctx.scale(1, 0.12 + r() * 0.1);
    softDot(ctx, 0, 0, 200 + r() * 320, 'rgba(205,160,110,0.12)');
    ctx.restore();
  }
  for (let i = 0; i < 5500; i++) {
    const size = 0.3 + r() ** 2 * 2.4;
    ctx.fillStyle = `rgba(238,208,165,${0.1 + r() * 0.5})`;
    ctx.fillRect(r() * w, r() * h, size, size);
  }
}

function drawSmokeFog(ctx, w, h, r) {
  for (let i = 0; i < 80; i++) {
    const y = h * (0.2 + r() * 0.9);
    const shade = 190 + Math.floor(r() * 40);
    softDot(ctx, r() * w, y, 120 + r() * 400, `rgba(${shade},${shade},${shade + 5},${0.07 + r() * 0.09})`);
  }
  const g = ctx.createLinearGradient(0, h, 0, h * 0.4);
  g.addColorStop(0, 'rgba(210,210,215,0.35)');
  g.addColorStop(1, 'rgba(210,210,215,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// ═════════ التكتشر ═════════
function drawFilmGrain(ctx, w, h, r) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  const img = ctx.createImageData(cw, ch);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 128 + (r() - 0.5) * 150;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // شوائب وشعيرات الفيلم
  for (let i = 0; i < 30; i++) {
    ctx.strokeStyle = r() > 0.5 ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 0.6 + r();
    const x = r() * w, y = r() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40, x + (r() - 0.5) * 40, y + (r() - 0.5) * 40, x + (r() - 0.5) * 50, y + (r() - 0.5) * 50);
    ctx.stroke();
  }
}

function drawGlassScratches(ctx, w, h, r) {
  ctx.lineCap = 'round';
  for (let i = 0; i < 280; i++) {
    const biased = r() < 0.7;
    const ang = biased ? -0.6 + (r() - 0.5) * 0.7 : r() * Math.PI;
    const len = 20 + r() ** 2 * 480;
    const x = r() * w, y = r() * h;
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.35})`;
    ctx.lineWidth = 0.3 + r() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + ex) / 2 + (r() - 0.5) * 50, (y + ey) / 2 + (r() - 0.5) * 50, ex, ey);
    ctx.stroke();
  }
  for (let i = 0; i < 120; i++) softDot(ctx, r() * w, r() * h, 1 + r() * 3, 'rgba(255,255,255,0.5)');
}

function drawStains(ctx, w, h, r) {
  for (let i = 0; i < 24; i++) {
    const x = r() * w, y = r() * h, radius = 40 + r() * 230;
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.15);
    g.addColorStop(0, 'rgba(95,62,30,0.10)');
    g.addColorStop(0.75, 'rgba(95,62,30,0.18)');
    g.addColorStop(0.86, 'rgba(60,36,15,0.55)'); // حلقة القهوة
    g.addColorStop(1, 'rgba(60,36,15,0)');
    ctx.fillStyle = g;
    organicBlob(ctx, x, y, radius, r);
    ctx.fill();
  }
  for (let i = 0; i < 160; i++) softDot(ctx, r() * w, r() * h, 2 + r() * 10, 'rgba(70,42,18,0.45)');
}

function drawBurntPaper(ctx, w, h, r) {
  ctx.fillStyle = 'rgba(140,95,50,0.16)';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1000; i++) {
    const side = Math.floor(r() * 4), t = r(), inward = r() ** 2.2 * 150;
    const x = side === 0 ? t * w : side === 1 ? w - inward : side === 2 ? t * w : inward;
    const y = side === 0 ? inward : side === 1 ? t * h : side === 2 ? h - inward : t * h;
    const radius = 25 + r() * 95;
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(14,5,0,0.75)');
    g.addColorStop(0.6, 'rgba(60,25,5,0.32)');
    g.addColorStop(1, 'rgba(60,25,5,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  // ثقوب احتراق بحافة جمرية
  for (let i = 0; i < 4; i++) {
    const x = w * (0.1 + r() * 0.8), y = h * (0.1 + r() * 0.8), radius = 18 + r() * 50;
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.65, 'rgba(15,6,0,0.9)');
    g.addColorStop(0.8, 'rgba(190,85,20,0.55)');
    g.addColorStop(1, 'rgba(90,40,10,0)');
    ctx.fillStyle = g;
    organicBlob(ctx, x, y, radius, r);
    ctx.fill();
  }
}

function drawConcrete(ctx, w, h, r) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  const layerNoise = (div, contrast, alpha) => {
    const small = document.createElement('canvas');
    small.width = Math.ceil(cw / div);
    small.height = Math.ceil(ch / div);
    const sctx = small.getContext('2d');
    const si = sctx.createImageData(small.width, small.height);
    for (let i = 0; i < si.data.length; i += 4) {
      const v = 128 + (r() - 0.5) * contrast;
      si.data[i] = si.data[i + 1] = si.data[i + 2] = v;
      si.data[i + 3] = 255;
    }
    sctx.putImageData(si, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(small, 0, 0, cw, ch);
    ctx.restore();
  };
  layerNoise(14, 130, 1);
  layerNoise(4, 80, 0.5);
  // ضجيج دقيق
  const img = ctx.getImageData(0, 0, cw, ch);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 55;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
  // مسامات وتشققات
  for (let i = 0; i < 700; i++) softDot(ctx, r() * w, r() * h, 0.8 + r() * 2.5, 'rgba(40,40,40,0.8)');
  ctx.strokeStyle = 'rgba(30,30,30,0.6)';
  for (let c = 0; c < 7; c++) {
    let x = r() * w, y = r() * h;
    ctx.lineWidth = 0.6 + r() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    let ang = r() * TAU;
    for (let s = 0; s < 40; s++) {
      ang += (r() - 0.5) * 0.9;
      x += Math.cos(ang) * 9;
      y += Math.sin(ang) * 9;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// ═════════ الإضاءة والظلال ═════════
function drawVignette(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h * 0.47, h * 0.22, w / 2, h * 0.47, h * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawLightLeak(ctx, w, h) {
  softDot(ctx, -60, h * 0.15, 780, 'rgba(255,110,30,0.85)');
  softDot(ctx, w * 0.12, -90, 520, 'rgba(255,205,95,0.7)');
  softDot(ctx, w + 70, h * 0.68, 680, 'rgba(232,40,72,0.55)');
  softDot(ctx, w * 0.9, h * 0.97, 420, 'rgba(255,150,60,0.42)');
}

function drawLightRays(ctx, w, h, r) {
  const ox = w * 0.78, oy = -h * 0.08, len = h * 1.45;
  ctx.filter = 'blur(6px)';
  for (let i = 0; i < 17; i++) {
    const a = Math.PI / 2 - 0.12 + r() * 0.85;
    const wd = 0.012 + r() * 0.045;
    const k = 0.5 + r() * 0.5;
    const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
    g.addColorStop(0, `rgba(255,236,192,${0.5 * k})`);
    g.addColorStop(0.55, `rgba(255,225,170,${0.13 * k})`);
    g.addColorStop(1, 'rgba(255,225,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(a - wd) * len, oy + Math.sin(a - wd) * len);
    ctx.lineTo(ox + Math.cos(a + wd) * len, oy + Math.sin(a + wd) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.filter = 'none';
  softDot(ctx, ox, 0, 360, 'rgba(255,230,180,0.45)');
}

function drawWindowShadow(ctx, w, h) {
  const span = Math.hypot(w, h) * 1.2;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.32);
  ctx.filter = 'blur(6px)';
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  for (let y = -span / 2; y < span / 2; y += 66) ctx.fillRect(-span / 2, y, span, 32); // شرائح الستارة
  ctx.fillRect(-span * 0.06, -span / 2, 30, span); // قوائم النافذة
  ctx.fillRect(span * 0.2, -span / 2, 30, span);
  ctx.restore();
  ctx.filter = 'none';
}

// ═════════ هندسية وتكتيكية ═════════
function drawRandomLines(ctx, w, h, r) {
  const edgePoint = () => {
    const s = Math.floor(r() * 4), t = r();
    return s === 0 ? [t * w, 0] : s === 1 ? [w, t * h] : s === 2 ? [t * w, h] : [0, t * h];
  };
  for (let i = 0; i < 70; i++) {
    const [x1, y1] = edgePoint();
    const [x2, y2] = edgePoint();
    ctx.strokeStyle = `rgba(228,208,168,${0.08 + r() * 0.38})`;
    ctx.lineWidth = 0.5 + r() * 1.4;
    ctx.setLineDash(r() < 0.3 ? [4 + r() * 12, 4 + r() * 10] : []);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    if (r() < 0.15) {
      const len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
      ctx.setLineDash([]);
      for (let d = 0; d < len; d += 40) {
        const px = x1 + ((x2 - x1) * d) / len, py = y1 + ((y2 - y1) * d) / len;
        ctx.beginPath();
        ctx.moveTo(px - nx * 5, py - ny * 5);
        ctx.lineTo(px + nx * 5, py + ny * 5);
        ctx.stroke();
      }
    }
  }
  ctx.setLineDash([]);
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `rgba(228,208,168,${0.15 + r() * 0.25})`;
    ctx.beginPath();
    ctx.arc(r() * w, r() * h, 40 + r() * 260, r() * TAU, r() * TAU + 1 + r() * 3);
    ctx.stroke();
  }
}

function drawGrid(ctx, w, h) {
  const minor = 50, major = 250;
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(190,215,195,0.09)';
  ctx.beginPath();
  for (let x = 0; x <= w; x += minor) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 0; y <= h; y += minor) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,215,195,0.3)';
  ctx.beginPath();
  for (let x = 0; x <= w; x += major) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 0; y <= h; y += major) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(190,215,195,0.6)';
  ctx.font = '13px ui-monospace, monospace';
  if ('direction' in ctx) ctx.direction = 'ltr';
  for (let i = 0, x = 0; x < w; x += major, i++) ctx.fillText(String.fromCharCode(65 + i), x + 6, 18);
  for (let i = 1, y = major; y < h; y += major, i++) ctx.fillText(String(i).padStart(2, '0'), 6, y - 6);
  // شبكة تصويب
  const cx = w * 0.66, cy = h * 0.4;
  ctx.strokeStyle = 'rgba(210,235,215,0.45)';
  ctx.lineWidth = 1.2;
  [36, 70].forEach((rad) => { ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.stroke(); });
  ctx.beginPath();
  ctx.moveTo(cx - 100, cy); ctx.lineTo(cx - 20, cy); ctx.moveTo(cx + 20, cy); ctx.lineTo(cx + 100, cy);
  ctx.moveTo(cx, cy - 100); ctx.lineTo(cx, cy - 20); ctx.moveTo(cx, cy + 20); ctx.lineTo(cx, cy + 100);
  ctx.stroke();
  ctx.fillText('N 33°30′ / E 36°18′', cx + 78, cy - 78);
}

function drawScanlines(ctx, w, h, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.6);
  for (let i = 0; i < 3; i++) {
    const y = r() * h, bh = 50 + r() * 120;
    const g = ctx.createLinearGradient(0, y, 0, y + bh);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, w, bh);
  }
}

// خطوط كنتورية حقيقية عبر خوارزمية Marching Squares على حقل تضاريس
const MS_SEGMENTS = {
  1: [[3, 2]], 2: [[2, 1]], 3: [[3, 1]], 4: [[0, 1]], 5: [[0, 1], [3, 2]], 6: [[0, 2]], 7: [[3, 0]],
  8: [[3, 0]], 9: [[0, 2]], 10: [[0, 3], [1, 2]], 11: [[0, 1]], 12: [[3, 1]], 13: [[1, 2]], 14: [[3, 2]],
};
function drawTopographic(ctx, w, h, r) {
  const hills = Array.from({ length: 10 }, () => ({ x: r() * w, y: r() * h, s: 110 + r() * 260, a: r() * 1.7 - 0.5 }));
  const field = (x, y) => {
    let v = 0;
    for (const hl of hills) {
      const dx = x - hl.x, dy = y - hl.y;
      v += hl.a * Math.exp(-(dx * dx + dy * dy) / (2 * hl.s * hl.s));
    }
    return v + 0.06 * Math.sin(x * 0.011 + y * 0.007);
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
    const t = min + ((max - min) * (L + 0.5)) / levels;
    const index = L % 5 === 0;
    ctx.strokeStyle = index ? 'rgba(215,192,150,0.48)' : 'rgba(215,192,150,0.22)';
    ctx.lineWidth = index ? 1.6 : 0.8;
    ctx.beginPath();
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = vals[j * cols + i], b = vals[j * cols + i + 1];
      const c = vals[(j + 1) * cols + i + 1], d = vals[(j + 1) * cols + i];
      const code = (a > t ? 8 : 0) | (b > t ? 4 : 0) | (c > t ? 2 : 0) | (d > t ? 1 : 0);
      const segs = MS_SEGMENTS[code];
      if (!segs) continue;
      const x0 = i * step, y0 = j * step;
      const pt = (e) =>
        e === 0 ? [x0 + ((t - a) / (b - a)) * step, y0]
        : e === 1 ? [x0 + step, y0 + ((t - b) / (c - b)) * step]
        : e === 2 ? [x0 + ((t - d) / (c - d)) * step, y0 + step]
        : [x0, y0 + ((t - a) / (d - a)) * step];
      for (const [e1, e2] of segs) {
        const p = pt(e1), q = pt(e2);
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
      }
    }
    ctx.stroke();
  }
}

// ═════════ زخرفية ═════════
function drawIslamicPattern(ctx, w, h) {
  const cell = 140;
  ctx.strokeStyle = 'rgba(215,180,105,0.55)';
  ctx.lineWidth = 1.3;
  const rubElHizb = (cx, cy, R) => {
    for (const rot of [0, Math.PI / 4]) {
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = rot + k * (Math.PI / 2) + Math.PI / 4;
        const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  };
  const star83 = (cx, cy, R) => {
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = ((k * 3) % 8) * (TAU / 8) + Math.PI / 8;
      const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  };
  for (let y = 0; y <= h + cell; y += cell) {
    for (let x = 0; x <= w + cell; x += cell) {
      rubElHizb(x, y, cell * 0.44);
      star83(x, y, cell * 0.3);
      ctx.beginPath();
      ctx.arc(x, y, cell * 0.12, 0, TAU);
      ctx.stroke();
      rubElHizb(x + cell / 2, y + cell / 2, cell * 0.18);
    }
  }
  // الشبكة القُطرية الرابطة
  ctx.strokeStyle = 'rgba(215,180,105,0.2)';
  ctx.beginPath();
  for (let d = -h; d < w + h; d += cell) {
    ctx.moveTo(d, 0); ctx.lineTo(d + h, h);
    ctx.moveTo(d + h, 0); ctx.lineTo(d, h);
  }
  ctx.stroke();
}

function drawClassicFrame(ctx, w, h) {
  const gold = 'rgba(218,184,112,0.92)';
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(52, 52, w - 104, h - 104);
  ctx.strokeRect(62, 62, w - 124, h - 124);
  const diamond = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y);
    ctx.closePath();
    ctx.fillStyle = gold;
    ctx.fill();
  };
  const corners = [[62, 62, 1, 1], [w - 62, 62, -1, 1], [62, h - 62, 1, -1], [w - 62, h - 62, -1, -1]];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 54, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, TAU);
    ctx.stroke();
    diamond(cx, cy, 14);
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.arc(cx + sx * (54 + k * 22), cy, 3, 0, TAU);
      ctx.arc(cx, cy + sy * (54 + k * 22), 3, 0, TAU);
      ctx.fill();
    }
  }
  diamond(w / 2, 36, 12);
  diamond(w / 2, h - 36, 12);
  diamond(36, h / 2, 12);
  diamond(w - 36, h / 2, 12);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 140, 80); ctx.lineTo(w / 2 + 140, 80);
  ctx.moveTo(w / 2 - 140, h - 80); ctx.lineTo(w / 2 + 140, h - 80);
  ctx.stroke();
}

function drawEmbers(ctx, w, h, r) {
  for (let i = 0; i < 420; i++) {
    const x = r() * w, y = h * (0.2 + r() * 0.85), s = r();
    const rad = 0.8 + s * s * 3.5;
    softDot(ctx, x, y, rad * 5, `rgba(255,${110 + Math.floor(r() * 80)},30,${0.12 + s * 0.25})`);
    ctx.fillStyle = `rgba(255,${200 + Math.floor(r() * 55)},150,${0.5 + s * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = h * (0.3 + r() * 0.7), len = 10 + r() * 45;
    ctx.strokeStyle = `rgba(255,170,70,${0.2 + r() * 0.3})`;
    ctx.lineWidth = 0.8 + r() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (r() - 0.5) * 20, y - len / 2, x + (r() - 0.5) * 16, y - len);
    ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, h, 0, h * 0.5);
  g.addColorStop(0, 'rgba(255,90,20,0.35)');
  g.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawBokeh(ctx, w, h, r) {
  const palette = [[255, 190, 110], [255, 140, 60], [120, 180, 255], [255, 230, 180], [200, 120, 255]];
  for (let i = 0; i < 90; i++) {
    const [cr, cg, cb] = palette[Math.floor(r() * palette.length)];
    const x = r() * w, y = r() * h, rad = 10 + r() ** 2 * 70, a = 0.06 + r() * 0.2;
    ctx.fillStyle = `rgba(${cr},${cg},${cb},${a})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(${cr},${cg},${cb},${a * 1.4})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawSpotlight(ctx, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.save();
  ctx.translate(w / 2, h * 0.5);
  ctx.scale(1, 1.35);
  const R = w * 0.48;
  const g = ctx.createRadialGradient(0, 0, R * 0.25, 0, 0, R);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

function drawClouds(ctx, w, h, r) {
  for (let c = 0; c < 26; c++) {
    const cx = r() * w * 1.2 - w * 0.1, cy = h * (r() * 0.65), spread = 120 + r() * 220;
    for (let i = 0; i < 28; i++) {
      const shade = 200 + Math.floor(r() * 50);
      softDot(ctx, cx + (r() - 0.5) * spread * 2, cy + (r() - 0.5) * spread * 0.6, 50 + r() * 130, `rgba(${shade},${shade},${shade + 6},${0.05 + r() * 0.07})`);
    }
  }
}

function drawLensFlare(ctx, w, h) {
  const sx = w * 0.82, sy = h * 0.1;
  softDot(ctx, sx, sy, 380, 'rgba(255,220,170,0.55)');
  softDot(ctx, sx, sy, 90, 'rgba(255,255,240,0.95)');
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(6, 0.08);
  softDot(ctx, 0, 0, 120, 'rgba(255,230,200,0.9)');
  ctx.restore();
  const tx = w - sx, ty = h - sy;
  const ghosts = [[0.25, 40, 'rgba(120,200,255,0.25)'], [0.45, 70, 'rgba(255,170,90,0.18)'], [0.6, 25, 'rgba(180,255,180,0.3)'], [0.8, 110, 'rgba(255,120,200,0.12)'], [1.0, 55, 'rgba(120,160,255,0.2)']];
  for (const [t, rad, col] of ghosts) {
    const x = sx + (tx - sx) * t, y = sy + (ty - sy) * t;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }
}

function drawTornEdges(ctx, w, h, r) {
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
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  ctx.fillStyle = '#0a0908';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-out';
  trace();
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  // ظل داخلي يعطي عمق الورق الممزق
  ctx.save();
  trace();
  ctx.clip();
  ctx.shadowColor = 'rgba(0,0,0,0.95)';
  ctx.shadowBlur = 34;
  ctx.lineWidth = 24;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  trace();
  ctx.stroke();
  ctx.restore();
  // ألياف الورق على الحافة
  ctx.strokeStyle = 'rgba(225,212,190,0.35)';
  ctx.lineWidth = 1.4;
  trace();
  ctx.stroke();
}

function drawThinFrame(ctx, w, h) {
  ctx.strokeStyle = 'rgba(235,225,205,0.8)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(40, 40, w - 80, h - 80);
}


// ═════════ مؤثرات إضافية ═════════
function drawLightning(ctx, w, h, r) {
  const bolt = (x, y, len, ang, width, depth) => {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    let cx = x, cy = y;
    const steps = 14;
    for (let i = 0; i < steps; i++) {
      cx += Math.cos(ang) * (len / steps) + (r() - 0.5) * 34;
      cy += Math.sin(ang) * (len / steps) + (r() - 0.5) * 10;
      ctx.lineTo(cx, cy);
      if (depth < 2 && r() < 0.22) {
        ctx.stroke();
        bolt(cx, cy, len * 0.4, ang + (r() - 0.5) * 1.4, width * 0.5, depth + 1);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
      }
    }
    ctx.stroke();
  };
  softDot(ctx, w * 0.62, h * 0.05, 520, 'rgba(170,190,255,0.35)');
  ctx.strokeStyle = 'rgba(225,235,255,0.95)';
  ctx.shadowColor = 'rgba(150,180,255,1)';
  ctx.shadowBlur = 25;
  ctx.lineCap = 'round';
  bolt(w * 0.62, -10, h * 0.75, Math.PI / 2 + 0.15, 4, 0);
  bolt(w * 0.2, -10, h * 0.45, Math.PI / 2 - 0.2, 2.5, 1);
  ctx.shadowBlur = 0;
}

function drawStars(ctx, w, h, r) {
  for (let i = 0; i < 900; i++) {
    const s = r();
    const x = r() * w, y = r() * h * 0.75;
    ctx.fillStyle = `rgba(255,${235 + Math.floor(r() * 20)},${210 + Math.floor(r() * 45)},${0.3 + s * 0.7})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.4 + s * s * 1.8, 0, TAU);
    ctx.fill();
  }
  for (let i = 0; i < 18; i++) {
    const x = r() * w, y = r() * h * 0.7, L = 8 + r() * 18;
    softDot(ctx, x, y, L, 'rgba(255,250,235,0.6)');
    ctx.strokeStyle = 'rgba(255,250,235,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - L, y); ctx.lineTo(x + L, y);
    ctx.moveTo(x, y - L); ctx.lineTo(x, y + L);
    ctx.stroke();
  }
  // درب التبانة
  ctx.save();
  ctx.translate(w / 2, h * 0.3);
  ctx.rotate(-0.5);
  ctx.scale(1, 0.18);
  softDot(ctx, 0, 0, w * 0.8, 'rgba(200,190,255,0.12)');
  ctx.restore();
}

function drawFlames(ctx, w, h, r) {
  const g = ctx.createLinearGradient(0, h, 0, h * 0.45);
  g.addColorStop(0, 'rgba(255,120,20,0.85)');
  g.addColorStop(0.4, 'rgba(255,60,10,0.35)');
  g.addColorStop(1, 'rgba(255,40,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h * 0.45, w, h * 0.55);
  for (let i = 0; i < 60; i++) {
    const x = r() * w, fh = 120 + r() * 380, fw = 30 + r() * 70;
    const fg = ctx.createLinearGradient(0, h, 0, h - fh);
    fg.addColorStop(0, 'rgba(255,230,120,0.55)');
    fg.addColorStop(0.5, 'rgba(255,120,30,0.35)');
    fg.addColorStop(1, 'rgba(200,30,0,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(x - fw, h);
    ctx.bezierCurveTo(x - fw, h - fh * 0.5, x + (r() - 0.5) * fw, h - fh * 0.7, x + (r() - 0.5) * fw * 0.6, h - fh);
    ctx.bezierCurveTo(x + fw * 0.4, h - fh * 0.6, x + fw, h - fh * 0.4, x + fw, h);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHalftone(ctx, w, h) {
  const step = 14;
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  for (let y = 0; y < h; y += step) {
    for (let x = (y / step) % 2 ? step / 2 : 0; x < w; x += step) {
      const t = Math.min(1, Math.hypot(x - w / 2, y - h * 0.45) / (h * 0.7));
      const rad = 0.5 + t * t * step * 0.55;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, TAU);
      ctx.fill();
    }
  }
}

function drawOldPaper(ctx, w, h, r) {
  ctx.fillStyle = 'rgba(214,190,145,0.55)';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) softDot(ctx, r() * w, r() * h, 60 + r() * 220, `rgba(150,110,60,${0.05 + r() * 0.1})`);
  for (let i = 0; i < 3500; i++) {
    ctx.fillStyle = `rgba(90,60,30,${r() * 0.25})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.8);
  g.addColorStop(0, 'rgba(120,80,40,0)');
  g.addColorStop(1, 'rgba(90,55,25,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawGrunge(ctx, w, h, r) {
  for (let i = 0; i < 160; i++) {
    const x = r() * w, y = r() * h, rad = 4 + r() ** 2 * 70;
    ctx.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.5})`;
    organicBlob(ctx, x, y, rad, r);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = `rgba(0,0,0,${0.2 + r() * 0.4})`;
    ctx.lineWidth = 1 + r() * 5;
    const x = r() * w, y = r() * h, a = r() * TAU, L = 20 + r() * 160;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + 0.5) * L * 0.5, y + Math.sin(a + 0.5) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L);
    ctx.stroke();
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = `rgba(0,0,0,${r() * 0.35})`;
    ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
  }
}

function drawGlitch(ctx, w, h, r) {
  for (let i = 0; i < 26; i++) {
    const y = r() * h, bh = 3 + r() ** 2 * 40, off = (r() - 0.5) * 80;
    const colors = ['rgba(255,0,80,0.45)', 'rgba(0,255,230,0.45)', 'rgba(255,255,255,0.25)'];
    ctx.fillStyle = colors[Math.floor(r() * colors.length)];
    ctx.fillRect(off + r() * w * 0.4, y, w * (0.2 + r() * 0.7), bh);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(${r() < 0.5 ? '255,0,90' : '0,240,255'},${0.3 + r() * 0.4})`;
    ctx.fillRect(r() * w, r() * h, 4 + r() * 40, 2 + r() * 6);
  }
}

function drawSunburst(ctx, w, h) {
  const cx = w / 2, cy = h * 0.42, R = Math.hypot(w, h);
  const n = 36;
  for (let i = 0; i < n; i++) {
    if (i % 2) continue;
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.7);
    g.addColorStop(0, 'rgba(255,225,160,0.4)');
    g.addColorStop(1, 'rgba(255,225,160,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
    ctx.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
    ctx.closePath();
    ctx.fill();
  }
  softDot(ctx, cx, cy, 260, 'rgba(255,235,190,0.5)');
}

function drawSparkles(ctx, w, h, r) {
  const sparkle = (x, y, s, a) => {
    ctx.fillStyle = `rgba(255,245,215,${a})`;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s * 0.28, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s * 0.28, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.7, y);
    ctx.quadraticCurveTo(x, y, x, y + s * 0.2);
    ctx.quadraticCurveTo(x, y, x + s * 0.7, y);
    ctx.quadraticCurveTo(x, y, x, y - s * 0.2);
    ctx.quadraticCurveTo(x, y, x - s * 0.7, y);
    ctx.fill();
  };
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = r() * h, s = 5 + r() ** 2 * 28;
    softDot(ctx, x, y, s * 1.6, 'rgba(255,220,150,0.25)');
    sparkle(x, y, s, 0.6 + r() * 0.4);
  }
  for (let i = 0; i < 500; i++) softDot(ctx, r() * w, r() * h, 1 + r() * 2.5, 'rgba(255,235,190,0.8)');
}

function drawGroundFog(ctx, w, h, r) {
  for (let i = 0; i < 70; i++) {
    ctx.save();
    ctx.translate(r() * w, h * (0.72 + r() * 0.3));
    ctx.scale(1, 0.25);
    softDot(ctx, 0, 0, 180 + r() * 260, `rgba(225,225,230,${0.08 + r() * 0.1})`);
    ctx.restore();
  }
  const g = ctx.createLinearGradient(0, h, 0, h * 0.6);
  g.addColorStop(0, 'rgba(220,220,228,0.55)');
  g.addColorStop(1, 'rgba(220,220,228,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawCrackedGlass(ctx, w, h, r) {
  const cx = w * (0.3 + r() * 0.4), cy = h * (0.3 + r() * 0.4);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineCap = 'round';
  const rays = 18;
  for (let i = 0; i < rays; i++) {
    let a = (i / rays) * TAU + r() * 0.2, x = cx, y = cy;
    ctx.lineWidth = 1 + r() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const L = 300 + r() * 900;
    for (let d = 0; d < L; d += 25) {
      a += (r() - 0.5) * 0.25;
      x += Math.cos(a) * 25;
      y += Math.sin(a) * 25;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let ring = 1; ring <= 4; ring++) {
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i <= rays; i++) {
      const a = (i / rays) * TAU, rr = ring * (45 + r() * 25);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  softDot(ctx, cx, cy, 40, 'rgba(255,255,255,0.6)');
}

// ───────── السجل ─────────
// blend: وضع الدمج في Konva/Canvas (source-over | screen | multiply | overlay | soft-light)
const OVERLAY_GROUPS = [
  {
    id: 'weather',
    label: 'الطقس',
    items: [
      { id: 'rain', label: 'مطر', blend: 'screen', opacity: 0.6, draw: drawRain },
      { id: 'snow', label: 'ثلج', blend: 'screen', opacity: 0.7, draw: drawSnow },
      { id: 'dust', label: 'غبار', blend: 'screen', opacity: 0.55, draw: drawDust },
      { id: 'smoke', label: 'ضباب دخاني', blend: 'screen', opacity: 0.6, draw: drawSmokeFog },
      { id: 'clouds', label: 'غيوم', blend: 'screen', opacity: 0.55, draw: drawClouds },
      { id: 'embers', label: 'جمر متطاير', blend: 'screen', opacity: 0.7, draw: drawEmbers },
      { id: 'lightning', label: 'برق', blend: 'screen', opacity: 0.85, draw: drawLightning },
      { id: 'stars', label: 'سماء نجوم', blend: 'screen', opacity: 0.8, draw: drawStars },
      { id: 'flames', label: 'لهب', blend: 'screen', opacity: 0.7, draw: drawFlames },
      { id: 'groundfog', label: 'ضباب أرضي', blend: 'screen', opacity: 0.6, draw: drawGroundFog },
    ],
  },
  {
    id: 'texture',
    label: 'التكتشر',
    items: [
      { id: 'grain', label: 'حبيبات فيلم', blend: 'overlay', opacity: 0.35, draw: drawFilmGrain },
      { id: 'scratches', label: 'خدوش زجاج', blend: 'screen', opacity: 0.5, draw: drawGlassScratches },
      { id: 'stains', label: 'بقع', blend: 'multiply', opacity: 0.7, draw: drawStains },
      { id: 'burnt', label: 'ورق محروق', blend: 'source-over', opacity: 0.8, draw: drawBurntPaper },
      { id: 'concrete', label: 'جدار خرساني', blend: 'overlay', opacity: 0.45, draw: drawConcrete },
      { id: 'oldpaper', label: 'ورق قديم', blend: 'multiply', opacity: 0.6, draw: drawOldPaper },
      { id: 'grunge', label: 'تآكل (Grunge)', blend: 'multiply', opacity: 0.55, draw: drawGrunge },
      { id: 'halftone', label: 'نقاط طباعة', blend: 'multiply', opacity: 0.35, draw: drawHalftone },
      { id: 'cracked', label: 'زجاج مكسور', blend: 'screen', opacity: 0.55, draw: drawCrackedGlass },
    ],
  },
  {
    id: 'lighting',
    label: 'الإضاءة والظلال',
    items: [
      { id: 'vignette', label: 'تظليل الأطراف', blend: 'source-over', opacity: 0.8, draw: drawVignette },
      { id: 'leak', label: 'تسريب ضوئي', blend: 'screen', opacity: 0.45, draw: drawLightLeak },
      { id: 'rays', label: 'أشعة ضوء', blend: 'screen', opacity: 0.55, draw: drawLightRays },
      { id: 'window', label: 'ظل نافذة', blend: 'multiply', opacity: 0.6, draw: drawWindowShadow },
      { id: 'spotlight', label: 'بقعة ضوء', blend: 'source-over', opacity: 0.7, draw: drawSpotlight },
      { id: 'bokeh', label: 'بوكيه', blend: 'screen', opacity: 0.5, draw: drawBokeh },
      { id: 'flare', label: 'وهج عدسة', blend: 'screen', opacity: 0.6, draw: drawLensFlare },
      { id: 'sunburst', label: 'أشعة دائرية', blend: 'screen', opacity: 0.45, draw: drawSunburst },
      { id: 'sparkles', label: 'لمعان', blend: 'screen', opacity: 0.7, draw: drawSparkles },
    ],
  },
  {
    id: 'tactical',
    label: 'هندسية وتكتيكية',
    items: [
      { id: 'lines', label: 'خطوط عشوائية', blend: 'screen', opacity: 0.5, draw: drawRandomLines },
      { id: 'grid', label: 'شبكة إحداثيات', blend: 'screen', opacity: 0.55, draw: drawGrid },
      { id: 'glitch', label: 'تشويش رقمي', blend: 'screen', opacity: 0.6, draw: drawGlitch },
      { id: 'scanlines', label: 'خطوط مسح', blend: 'source-over', opacity: 0.5, draw: drawScanlines },
      { id: 'topo', label: 'خريطة طبوغرافية', blend: 'screen', opacity: 0.45, draw: drawTopographic },
    ],
  },
  {
    id: 'decor',
    label: 'زخارف وإطارات',
    items: [
      { id: 'islamic', label: 'زخارف إسلامية', blend: 'screen', opacity: 0.35, draw: drawIslamicPattern },
      { id: 'frame', label: 'إطار كلاسيكي', blend: 'source-over', opacity: 0.85, draw: drawClassicFrame },
      { id: 'thinframe', label: 'إطار رفيع', blend: 'source-over', opacity: 0.8, draw: drawThinFrame },
      { id: 'torn', label: 'حواف ممزقة', blend: 'source-over', opacity: 1, draw: drawTornEdges },
    ],
  },
];

const ALL_OVERLAYS = OVERLAY_GROUPS.flatMap((g) => g.items);

const canvasCache = new Map();

/** يولّد الطبقة مرة واحدة ويخزّنها — الاستدعاءات التالية فورية */
function getOverlayCanvas(id) {
  if (canvasCache.has(id)) return canvasCache.get(id);
  const def = ALL_OVERLAYS.find((o) => o.id === id);
  if (!def) return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(COVER_W * OVERLAY_SCALE);
  canvas.height = Math.round(COVER_H * OVERLAY_SCALE);
  const ctx = canvas.getContext('2d', { willReadFrequently: id === 'concrete' });
  ctx.scale(OVERLAY_SCALE, OVERLAY_SCALE);
  const seed = [...id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7);
  def.draw(ctx, COVER_W, COVER_H, rng(seed));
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

// ===== lib/textEffects.js =====
// ─────────────────────────────────────────────────────────────
// تأثيرات النص الاحترافية
// ─────────────────────────────────────────────────────────────
// كل تأثير = طبقات: under (خلف النص) + main (النص نفسه) + over (لمعة/إضاءة فوقه).
// الطبقات خصائص Konva.Text عادية، ويُرسم بها أيضاً معاينة مصغّرة في معرض التأثيرات.

const TEXT_EFFECTS = [
  { id: 'none', label: 'بدون', group: 'basic' },
  { id: 'cinematic', label: 'سينمائي', group: 'basic', needs: [] },
  { id: 'gold', label: 'ذهب فاخر', group: 'metal' },
  { id: 'goldFoil', label: 'رقائق ذهب', group: 'metal' },
  { id: 'chrome', label: 'كروم', group: 'metal' },
  { id: 'silver', label: 'فضّي', group: 'metal' },
  { id: 'bronze', label: 'نحاسي', group: 'metal' },
  { id: 'embossed', label: 'بارز', group: 'relief' },
  { id: 'engraved', label: 'محفور', group: 'relief' },
  { id: 'extrude', label: 'ثلاثي الأبعاد', group: 'relief', needs: ['color2'] },
  { id: 'longShadow', label: 'ظل طويل', group: 'relief' },
  { id: 'glow', label: 'توهّج ناعم', group: 'light', needs: ['glowColor'] },
  { id: 'neon', label: 'نيون', group: 'light', needs: ['glowColor'] },
  { id: 'fire', label: 'ناري', group: 'light' },
  { id: 'ice', label: 'جليدي', group: 'light' },
  { id: 'blood', label: 'رعب دموي', group: 'light' },
  { id: 'retro', label: 'ريترو', group: 'style', needs: ['color2'] },
  { id: 'glitch', label: 'تشويش رقمي', group: 'style' },
  { id: 'glass', label: 'زجاجي', group: 'style' },
  { id: 'gradient', label: 'تدرّج لوني', group: 'style', needs: ['color2'] },
  { id: 'outline', label: 'مفرّغ', group: 'style', needs: ['stroke'] },
  { id: 'double', label: 'حدّ مزدوج', group: 'style', needs: ['stroke', 'color2'] },
];

const EFFECT_GROUPS = [
  { id: 'basic', label: 'أساسي' },
  { id: 'metal', label: 'معادن' },
  { id: 'relief', label: 'عمق وبروز' },
  { id: 'light', label: 'ضوء' },
  { id: 'style', label: 'أنماط' },
];

/** التأثيرات التي تحتاج تدرّجاً لكل سطر على حدة حتى يبدو المعدن صحيحاً */
const PER_LINE_EFFECTS = new Set(['gold', 'goldFoil', 'chrome', 'silver', 'bronze', 'fire', 'ice', 'blood', 'gradient', 'cinematic', 'glass', 'embossed', 'engraved', 'extrude']);
const needsPerLine = (effect) => PER_LINE_EFFECTS.has(effect);

const TEXT_BACKGROUNDS = [
  { id: 'none', label: 'بدون' },
  { id: 'bars', label: 'شريط لكل سطر' },
  { id: 'box', label: 'صندوق' },
  { id: 'glass', label: 'زجاج مضبّب' },
  { id: 'fade', label: 'شريط متلاشٍ' },
  { id: 'brush', label: 'ضربة فرشاة' },
  { id: 'ribbon', label: 'شريط معقود' },
  { id: 'plaque', label: 'لوحة زخرفية' },
  { id: 'frame', label: 'إطار مزدوج' },
  { id: 'corners', label: 'زوايا' },
  { id: 'ornament', label: 'خطّان ومعيّن' },
  { id: 'pill', label: 'إطار بيضاوي' },
  { id: 'stamp', label: 'ختم دائري' },
  { id: 'torn', label: 'ورقة ممزقة' },
  { id: 'tag', label: 'لوحة معدنية' },
  { id: 'arch', label: 'قوس' },
  { id: 'halo', label: 'هالة ضوئية' },
  { id: 'underline', label: 'خط سفلي' },
];

const TEXT_EFFECT_DEFAULTS = {
  visible: true,
  letterSpacing: 0,
  secondColor: '',
  bg: 'none',
  bgColor: '#7a1c1c',
  bgOpacity: 0.85,
  bgPadding: 18,
  bgRadius: 4,
  bgStroke: '#d4af6a',
  effect: 'none',
  color2: '#9c7426',
  glowColor: '#d4af6a',
  strokeColor: '#000000',
  strokeWidth: 5,
  outlineOnly: false,
  // حدّ ملوّن حول النص (مستقل عن التأثير)
  ring: false,
  ringStyle: 'solid',
  ringColor: '#000000',
  ringWidth: 6,
  ring2: false,
  ring2Color: '#d4af6a',
  ring2Width: 4,
};

// ── أدوات الألوان ──
function hexRgb(hex) {
  let h = String(hex || '#000').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
const lighten = (c, t) => mixHex(c, '#ffffff', t);
const darken = (c, t) => mixHex(c, '#000000', t);
function rgbaHex(hex, a) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

const GOLD = [0, '#fff7d6', 0.2, '#f5d77e', 0.44, '#c28f2c', 0.5, '#7d5413', 0.56, '#d8a948', 0.78, '#f8e199', 1, '#946a20'];
const GOLD_FOIL = [0, '#8a6420', 0.12, '#f9e7a4', 0.24, '#b98b30', 0.38, '#fff3c4', 0.5, '#a8792a', 0.64, '#f1d27c', 0.8, '#946a22', 0.92, '#f6df98', 1, '#7a5418'];
const CHROME = [0, '#ffffff', 0.3, '#d6e6f5', 0.48, '#7ea6cc', 0.5, '#1a2433', 0.53, '#4a3a2a', 0.72, '#cdb391', 0.9, '#f5ead8', 1, '#ffffff'];
const SILVER = [0, '#ffffff', 0.28, '#dfe3e9', 0.48, '#8a909a', 0.52, '#5f656f', 0.6, '#eef1f5', 0.85, '#a7aeb8', 1, '#5b616a'];
const BRONZE = [0, '#ffe2c4', 0.25, '#e09a62', 0.48, '#8a4a22', 0.52, '#5a2a12', 0.6, '#c87a44', 0.85, '#f0b07a', 1, '#6a3618'];

/**
 * @param t خصائص النص
 * @param box { lh: ارتفاع السطر, lines: عدد الأسطر داخل هذه القطعة, w: عرض الصندوق }
 */
function buildTextLayers(t, box = {}) {
  const s = t.size || 60;
  const lh = box.lh || s * (t.lineHeight || 1.2);
  const nLines = box.lines || Math.max(1, String(t.text || '').split('\n').length);
  const w = box.w || t.width || 600;
  // حدود التدرّج: سطر واحد → حول جسم الحروف، عدة أسطر → كامل الكتلة
  const gTop = nLines === 1 ? lh / 2 - s * 0.52 : 0;
  const gBot = nLines === 1 ? lh / 2 + s * 0.46 : nLines * lh;
  const grad = (stops, diagonal) => ({
    fillPriority: 'linear-gradient',
    fillLinearGradientStartPoint: { x: diagonal ? w * 0.2 : 0, y: gTop },
    fillLinearGradientEndPoint: { x: diagonal ? w * 0.8 : 0, y: gBot },
    fillLinearGradientColorStops: stops,
  });
  const noShadow = { shadowEnabled: false };
  const dropShadow = t.shadow
    ? { shadowEnabled: true, shadowColor: '#000', shadowBlur: s * 0.45, shadowOpacity: 0.85, shadowOffsetX: 0, shadowOffsetY: s * 0.08 }
    : noShadow;
  const glowOf = (color, blur, extra = {}) => ({
    fill: color,
    shadowEnabled: true,
    shadowColor: color,
    shadowBlur: blur,
    shadowOpacity: 1,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    ...extra,
  });
  // لمعة علوية ناعمة فوق الحروف
  const gloss = (a = 0.5) => ({
    fillPriority: 'linear-gradient',
    fillLinearGradientStartPoint: { x: 0, y: gTop },
    fillLinearGradientEndPoint: { x: 0, y: gTop + (gBot - gTop) * 0.55 },
    fillLinearGradientColorStops: [0, `rgba(255,255,255,${a})`, 0.6, `rgba(255,255,255,${a * 0.25})`, 1, 'rgba(255,255,255,0)'],
    ...noShadow,
  });
  // قاعدة داكنة رفيعة تفصل المعدن عن الخلفية
  const metalBase = (edge) => ({
    fill: edge,
    stroke: edge,
    strokeWidth: Math.max(2, s * 0.05),
    lineJoin: 'round',
    dy: s * 0.015,
    ...(t.shadow
      ? { shadowEnabled: true, shadowColor: '#000', shadowBlur: s * 0.35, shadowOpacity: 0.9, shadowOffsetY: s * 0.07, shadowOffsetX: 0 }
      : { shadowEnabled: true, shadowColor: '#000', shadowBlur: s * 0.12, shadowOpacity: 0.6, shadowOffsetY: s * 0.03, shadowOffsetX: 0 }),
  });
  const metal = (stops, edge, diagonal) => ({
    under: [metalBase(edge)],
    main: { ...grad(stops, diagonal), stroke: lighten(edge, 0.35), strokeWidth: Math.max(0.8, s * 0.008), ...noShadow },
    over: [gloss(0.38)],
  });

  switch (t.effect) {
    case 'gold':
      return metal(GOLD, '#3d2706');
    case 'goldFoil':
      return metal(GOLD_FOIL, '#3a2405', true);
    case 'chrome':
      return metal(CHROME, '#0d131c');
    case 'silver':
      return metal(SILVER, '#1f2329');
    case 'bronze':
      return metal(BRONZE, '#2a1206');

    case 'cinematic':
      return {
        under: [
          glowOf(rgbaHex(t.color, 0.55), s * 0.9, { fill: rgbaHex(t.color, 0.35) }),
          { fill: '#000', shadowEnabled: true, shadowColor: '#000', shadowBlur: s * 0.5, shadowOpacity: 0.9, shadowOffsetY: s * 0.1, shadowOffsetX: 0, opacity: 0.9 },
        ],
        main: { ...grad([0, lighten(t.color, 0.55), 0.5, t.color, 1, darken(t.color, 0.3)]), ...noShadow },
        over: [gloss(0.18)],
      };

    case 'embossed': {
      const d = Math.max(1.5, s * 0.025);
      return {
        under: [
          { fill: 'rgba(0,0,0,0.65)', dx: d, dy: d, shadowEnabled: true, shadowColor: '#000', shadowBlur: d * 3, shadowOpacity: 0.6 },
          { fill: rgbaHex(lighten(t.color, 0.7), 0.85), dx: -d * 0.7, dy: -d * 0.7 },
        ],
        main: { ...grad([0, lighten(t.color, 0.2), 1, darken(t.color, 0.15)]), ...noShadow },
        over: [gloss(0.25)],
      };
    }
    case 'engraved': {
      const d = Math.max(1.5, s * 0.022);
      return {
        under: [{ fill: 'rgba(255,255,255,0.32)', dy: d, dx: d * 0.3 }],
        main: { ...grad([0, darken(t.color, 0.45), 0.45, darken(t.color, 0.1), 1, t.color]), ...noShadow },
        over: [
          {
            fillPriority: 'linear-gradient',
            fillLinearGradientStartPoint: { x: 0, y: gTop },
            fillLinearGradientEndPoint: { x: 0, y: gTop + (gBot - gTop) * 0.4 },
            fillLinearGradientColorStops: [0, 'rgba(0,0,0,0.55)', 1, 'rgba(0,0,0,0)'],
            ...noShadow,
          },
        ],
      };
    }
    case 'extrude': {
      const depth = Math.max(5, s * 0.1);
      const steps = 14;
      const under = [];
      for (let i = steps; i >= 1; i--) {
        const k = i / steps;
        under.push({
          fill: mixHex(t.color2, '#000000', 0.15 + k * 0.45),
          dx: depth * k * 0.6,
          dy: depth * k,
          ...(i === steps
            ? { shadowEnabled: true, shadowColor: '#000', shadowBlur: depth * 2.4, shadowOpacity: 0.85, shadowOffsetY: depth * 0.8, shadowOffsetX: depth * 0.3 }
            : noShadow),
        });
      }
      return {
        under,
        main: { ...grad([0, lighten(t.color, 0.35), 1, t.color]), stroke: lighten(t.color, 0.6), strokeWidth: Math.max(1, s * 0.01), ...noShadow },
        over: [gloss(0.3)],
      };
    }
    case 'longShadow': {
      const n = 26;
      const len = s * 0.9;
      const under = [];
      for (let i = n; i >= 1; i--) under.push({ fill: `rgba(0,0,0,${0.09 * (1 - i / (n + 4))})`, dx: (len * i) / n, dy: (len * i) / n });
      return { under, main: { fill: t.color, ...noShadow }, over: [] };
    }

    case 'glow':
      return {
        under: [
          glowOf(t.glowColor, s * 1.2, { opacity: 0.55 }),
          glowOf(t.glowColor, s * 0.5, { opacity: 0.8 }),
        ],
        main: { fill: t.color, shadowEnabled: true, shadowColor: t.glowColor, shadowBlur: s * 0.15, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 },
        over: [],
      };
    case 'neon': {
      const g = t.glowColor;
      return {
        under: [
          { fill: 'rgba(0,0,0,0)', stroke: g, strokeWidth: Math.max(3, s * 0.09), lineJoin: 'round', shadowEnabled: true, shadowColor: g, shadowBlur: s * 1.3, shadowOpacity: 1, opacity: 0.55 },
          { fill: 'rgba(0,0,0,0)', stroke: g, strokeWidth: Math.max(2, s * 0.05), lineJoin: 'round', shadowEnabled: true, shadowColor: g, shadowBlur: s * 0.45, shadowOpacity: 1 },
        ],
        main: { fill: lighten(g, 0.82), stroke: lighten(g, 0.35), strokeWidth: Math.max(1, s * 0.018), lineJoin: 'round', shadowEnabled: true, shadowColor: g, shadowBlur: s * 0.12, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 },
        over: [],
      };
    }
    case 'fire':
      return {
        under: [glowOf('#ff3c00', s * 1.1, { opacity: 0.6, dy: -s * 0.05 }), glowOf('#ff9a00', s * 0.4, { opacity: 0.85 })],
        main: { ...grad([0, '#fff8c8', 0.35, '#ffd447', 0.65, '#ff7a00', 1, '#c41e00']), ...noShadow },
        over: [gloss(0.2)],
      };
    case 'ice':
      return {
        under: [
          { fill: '#04121c', stroke: '#04121c', strokeWidth: Math.max(2, s * 0.04), lineJoin: 'round', shadowEnabled: true, shadowColor: '#000', shadowBlur: s * 0.3, shadowOpacity: 0.7, shadowOffsetY: s * 0.05 },
          glowOf('#7fdcff', s * 0.5, { opacity: 0.7 }),
        ],
        main: { ...grad([0, '#ffffff', 0.45, '#cdf3ff', 0.55, '#8fd6f5', 1, '#3d8fc4']), stroke: '#f2fcff', strokeWidth: Math.max(1, s * 0.01), ...noShadow },
        over: [gloss(0.45)],
      };
    case 'blood':
      return {
        under: [
          { fill: '#000', shadowEnabled: true, shadowColor: '#000', shadowBlur: s * 0.4, shadowOpacity: 1, shadowOffsetY: s * 0.06, shadowOffsetX: 0 },
          glowOf('#8a0000', s * 0.7, { opacity: 0.6 }),
        ],
        main: { ...grad([0, '#ff7060', 0.4, '#d81b1b', 1, '#5c0000']), stroke: '#1a0000', strokeWidth: Math.max(1, s * 0.012), ...noShadow },
        over: [gloss(0.15)],
      };

    case 'retro': {
      const o = s * 0.065;
      return {
        under: [
          { fill: '#111', stroke: '#111', strokeWidth: Math.max(2, s * 0.04), lineJoin: 'round', dx: o, dy: o },
          { fill: t.color2, stroke: t.color2, strokeWidth: Math.max(2, s * 0.03), lineJoin: 'round', dx: o, dy: o },
          { fill: '#111', stroke: '#111', strokeWidth: Math.max(2, s * 0.045), lineJoin: 'round' },
        ],
        main: { fill: t.color, ...noShadow },
        over: [],
      };
    }
    case 'glitch': {
      const o = Math.max(2, s * 0.035);
      return {
        under: [
          { fill: '#00e5ff', dx: -o, dy: -o * 0.3, opacity: 0.9 },
          { fill: '#ff2a6d', dx: o, dy: o * 0.3, opacity: 0.9 },
        ],
        main: { fill: t.color, ...dropShadow },
        over: [],
      };
    }
    case 'glass':
      return {
        under: [{ fill: 'rgba(0,0,0,0.35)', shadowEnabled: true, shadowColor: '#000', shadowBlur: s * 0.3, shadowOpacity: 0.7, shadowOffsetY: s * 0.05, shadowOffsetX: 0, opacity: 0.8 }],
        main: { ...grad([0, rgbaHex(t.color, 0.55), 1, rgbaHex(t.color, 0.15)]), stroke: 'rgba(255,255,255,0.85)', strokeWidth: Math.max(1, s * 0.014), ...noShadow },
        over: [gloss(0.55)],
      };

    case 'double':
      return {
        under: [{ fill: t.color2, stroke: t.color2, strokeWidth: t.strokeWidth * 3.4, lineJoin: 'round', ...dropShadow }],
        main: { fill: t.color, stroke: t.strokeColor, strokeWidth: t.strokeWidth, fillAfterStrokeEnabled: true, lineJoin: 'round' },
        over: [],
      };
    case 'gradient':
      return { under: [], main: { ...grad([0, t.color, 1, t.color2]), ...dropShadow }, over: [] };
    case 'outline':
      return {
        under: [],
        main: {
          fill: t.outlineOnly ? 'rgba(0,0,0,0)' : t.color,
          stroke: t.strokeColor,
          strokeWidth: t.strokeWidth,
          fillAfterStrokeEnabled: !t.outlineOnly,
          lineJoin: 'round',
          ...dropShadow,
        },
        over: [],
      };
    default:
      return { under: [], main: { fill: t.color, ...dropShadow }, over: [] };
  }
}

/** الحدّ الملوّن حول النص — يُرسم خلف كل شيء ويعمل مع أي تأثير */
function buildRingLayers(t) {
  const out = [];
  if (!t.ring) return out;
  const w1 = Math.max(1, t.ringWidth || 6);
  const soft = t.ringStyle === 'soft';
  if (t.ring2) {
    const w2 = w1 + Math.max(1, t.ring2Width || 4);
    out.push({
      fill: t.ring2Color,
      stroke: t.ring2Color,
      strokeWidth: w2 * 2,
      lineJoin: 'round',
      ...(soft ? { shadowEnabled: true, shadowColor: t.ring2Color, shadowBlur: w2 * 1.5, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 } : { shadowEnabled: false }),
    });
  }
  out.push({
    fill: t.ringColor,
    stroke: t.ringColor,
    strokeWidth: w1 * 2,
    lineJoin: 'round',
    ...(soft ? { shadowEnabled: true, shadowColor: t.ringColor, shadowBlur: w1 * 2, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 } : { shadowEnabled: false }),
  });
  return out;
}

// ─────────────────────────────────────────────
// معاينة مصغّرة لأي تأثير بلوحة 2D عادية (لمعرض التأثيرات)
// ─────────────────────────────────────────────
function paintLayer(ctx, L, text, cx, top, lh, boxX) {
  if (L.opacity === 0) return;
  ctx.save();
  ctx.globalAlpha = L.opacity ?? 1;
  const x = cx + (L.dx || 0);
  const y = top + lh / 2 + (L.dy || 0);
  let fill = L.fill;
  if (L.fillPriority === 'linear-gradient' && L.fillLinearGradientColorStops) {
    const a = L.fillLinearGradientStartPoint, b = L.fillLinearGradientEndPoint;
    const g = ctx.createLinearGradient(boxX + a.x + (L.dx || 0), top + a.y + (L.dy || 0), boxX + b.x + (L.dx || 0), top + b.y + (L.dy || 0));
    const st = L.fillLinearGradientColorStops;
    for (let i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]);
    fill = g;
  }
  if (L.shadowEnabled) {
    ctx.shadowColor = L.shadowColor || '#000';
    ctx.shadowBlur = L.shadowBlur || 0;
    ctx.shadowOffsetX = L.shadowOffsetX || 0;
    ctx.shadowOffsetY = L.shadowOffsetY || 0;
  }
  ctx.lineJoin = L.lineJoin || 'miter';
  const doStroke = () => {
    if (L.stroke && L.strokeWidth) {
      ctx.strokeStyle = L.stroke;
      ctx.lineWidth = L.strokeWidth;
      ctx.strokeText(text, x, y);
    }
  };
  if (L.fillAfterStrokeEnabled) doStroke();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }
  if (!L.fillAfterStrokeEnabled) {
    ctx.shadowColor = 'transparent';
    doStroke();
  }
  ctx.restore();
}

function paintEffectPreview(canvas, t, text) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const size = Math.round(H * 0.5);
  const tt = { ...TEXT_EFFECT_DEFAULTS, ...t, size, lineHeight: 1.2, width: W, text };
  const lh = size * 1.2;
  const top = (H - lh) / 2;
  ctx.font = `${t.weight || 700} ${size}px "${t.font}", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  const { under, main, over } = buildTextLayers(tt, { lh, lines: 1, w: W });
  [...buildRingLayers(tt), ...under, main, ...over].forEach((L) => paintLayer(ctx, L, text, W / 2, top, lh, 0));
}

// ===== lib/imageFilters.js =====
// ─────────────────────────────────────────────────────────────
// مرشحات الصور المفرَّغة (Konva Filters)
// ─────────────────────────────────────────────────────────────



const FILTER_PRESETS = [
  { id: 'none', label: 'بدون' },
  { id: 'bw', label: 'أبيض وأسود' },
  { id: 'cinematic', label: 'تباين سينمائي' },
  { id: 'sepia', label: 'بنّي قديم' },
  { id: 'warm', label: 'دافئ' },
  { id: 'cold', label: 'بارد' },
  { id: 'mosaic', label: 'فسيفساء' },
];

const DEFAULT_FX = { preset: 'none', brightness: 0, contrast: 0, saturation: 0, tint: 0, tintColor: '#d4af6a', pixelSize: 0, blur: 0 };

function buildImageFilters(fx) {
  if (!fx) return { filters: [], attrs: {} };
  const filters = [];
  const attrs = {};
  let { brightness = 0, contrast = 0, saturation = 0, tint = 0, tintColor = '#d4af6a' } = fx;

  switch (fx.preset) {
    case 'bw':
      filters.push(Konva.Filters.Grayscale);
      break;
    case 'sepia':
      filters.push(Konva.Filters.Sepia);
      break;
    case 'cinematic':
      contrast += 30;
      saturation -= 0.6;
      brightness -= 0.04;
      break;
    case 'warm':
      if (!tint) { tint = 0.18; tintColor = '#ff9a3c'; }
      break;
    case 'cold':
      if (!tint) { tint = 0.18; tintColor = '#3c8cff'; }
      break;
    default:
  }

  if (brightness) { filters.push(Konva.Filters.Brighten); attrs.brightness = brightness; }
  if (contrast) { filters.push(Konva.Filters.Contrast); attrs.contrast = contrast; }
  if (saturation && fx.preset !== 'bw') {
    filters.push(Konva.Filters.HSL);
    Object.assign(attrs, { saturation, hue: 0, luminance: 0 });
  }
  if (tint > 0) {
    // دمج لون (مثل لون الخلفية) فوق الصورة حتى تبدو جزءاً من المشهد
    const { r, g, b } = hexToRgb(tintColor);
    filters.push(Konva.Filters.RGBA);
    Object.assign(attrs, { red: r, green: g, blue: b, alpha: tint });
  }
  const pixel = fx.pixelSize || (fx.preset === 'mosaic' ? 12 : 0);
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

// ===== lib/templates.js =====
// ─────────────────────────────────────────────────────────────
// قوالب جاهزة حسب التصنيف — نقرة واحدة تضبط الخطوط والألوان والطبقات
// (تحتفظ بنصوص المستخدم وصوره وشعاره)
// ─────────────────────────────────────────────────────────────




const TEMPLATE_CATEGORIES = [
  { id: 'all', label: 'الكل' },
  { id: 'horror', label: 'رعب' },
  { id: 'history', label: 'تاريخ' },
  { id: 'religious', label: 'ديني' },
  { id: 'selfdev', label: 'تطوير ذات' },
  { id: 'kids', label: 'أطفال' },
  { id: 'essay', label: 'مقالات وفكر' },
  { id: 'novel', label: 'روايات' },
  { id: 'poetry', label: 'شعر وأدب' },
  { id: 'security', label: 'أمني وعسكري' },
  { id: 'research', label: 'أبحاث وعلوم' },
  { id: 'formal', label: 'رسمية كلاسيكية' },
  { id: 'calm', label: 'هادئة' },
];

const TEMPLATES = [
  // ── رعب ──
  {
    id: 'horror-whisper', category: 'horror', name: 'همس الظلام', sample: 'همس الظلام',
    paletteId: 'burgundy',
    title: { font: 'Reem Kufi', weight: 700, size: 140, color: '#e6ddd0', effect: 'glow', glowColor: '#b3001b', y: 140, shadow: false },
    subtitle: { font: 'Tajawal', weight: 400, size: 42, color: '#a1968a', y: 1270 },
    layers: { vignette: 0.9, grain: 0.4, smoke: 0.5, scratches: 0.4 },
  },
  {
    id: 'horror-house', category: 'horror', name: 'المنزل الأخير', sample: 'المنزل الأخير',
    paletteId: 'ink-night',
    title: { font: 'Lalezar', weight: 400, size: 150, color: '#ebe4d8', effect: 'outline', strokeColor: '#5c0b0b', strokeWidth: 7, y: 150, shadow: true },
    subtitle: { font: 'Cairo', weight: 400, size: 40, color: '#9a948b', y: 1280 },
    layers: { rain: 0.55, vignette: 0.85, grain: 0.35, window: 0.5 },
    textAboveLayers: true,
  },
  // ── تاريخ ──
  {
    id: 'history-kingdoms', category: 'history', name: 'سجلّ الممالك', sample: 'سجلّ الممالك',
    paletteId: 'old-copper',
    title: { font: 'Aref Ruqaa', weight: 700, size: 135, effect: 'gold', y: 150, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 46, color: '#dcc79c', y: 1240 },
    layers: { burnt: 0.6, stains: 0.5, vignette: 0.7, frame: 0.8 },
  },
  {
    id: 'history-siege', category: 'history', name: 'الحصار', sample: 'الحصار',
    paletteId: 'sand-fog',
    title: { font: 'Amiri', weight: 700, size: 160, color: '#2b2218', effect: 'engraved', y: 160, shadow: false },
    subtitle: { font: 'Almarai', weight: 700, size: 40, color: '#2e261c', y: 1270, shadow: false },
    layers: { concrete: 0.45, dust: 0.5, vignette: 0.6, topo: 0.3 },
  },
  // ── ديني ──
  {
    id: 'religious-noor', category: 'religious', name: 'نور اليقين', sample: 'نور اليقين',
    paletteId: 'moss',
    title: { font: 'Aref Ruqaa', weight: 700, size: 140, effect: 'gold', y: 170, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 46, color: '#e3d3a8', y: 1230 },
    layers: { islamic: 0.3, frame: 0.85, vignette: 0.6, rays: 0.4 },
  },
  {
    id: 'religious-madarij', category: 'religious', name: 'مدارج', sample: 'مدارج السالكين',
    paletteId: 'charcoal-gold',
    title: { font: 'Amiri', weight: 700, size: 130, color: '#f2e5c2', effect: 'glow', glowColor: '#d4af6a', y: 180, shadow: false },
    subtitle: { font: 'Tajawal', weight: 500, size: 42, color: '#cbb78c', y: 1250 },
    layers: { islamic: 0.22, leak: 0.25, vignette: 0.75, grain: 0.2 },
  },
  // ── تطوير ذات ──
  {
    id: 'selfdev-start', category: 'selfdev', name: 'ابدأ الآن', sample: 'ابدأ الآن',
    paletteId: 'steel-blue',
    title: { font: 'Cairo', weight: 900, size: 160, color: '#ffffff', color2: '#d4af6a', effect: 'gradient', y: 160, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 44, color: '#c9d4df', y: 1260 },
    layers: { rays: 0.35, grain: 0.2, vignette: 0.5 },
  },
  {
    id: 'selfdev-habits', category: 'selfdev', name: 'عادات النخبة', sample: 'عادات النخبة',
    paletteId: 'slate',
    title: { font: 'Almarai', weight: 800, size: 135, color: '#f5efe3', effect: 'none', y: 170, shadow: true },
    subtitle: { font: 'Almarai', weight: 400, size: 40, color: '#b9b5ae', y: 1270 },
    layers: { lines: 0.3, grid: 0.25, vignette: 0.5 },
  },
  // ── أطفال ──
  {
    id: 'kids-adventure', category: 'kids', name: 'مغامرات سنان', sample: 'مغامرات سنان',
    customPalette: { name: 'سماء مرحة', type: 'radial', colors: ['#2f7fd1', '#86d6ff', '#1b4f9a'] },
    title: { font: 'Lalezar', weight: 400, size: 150, color: '#fff6d5', effect: 'outline', strokeColor: '#e0562b', strokeWidth: 12, y: 130, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 44, color: '#ffffff', y: 1280 },
    layers: { vignette: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 'kids-garden', category: 'kids', name: 'حديقة الألوان', sample: 'حديقة الألوان',
    customPalette: { name: 'ربيع', type: 'linear', colors: ['#3fae6a', '#a6e891', '#1f6e45'] },
    title: { font: 'Reem Kufi', weight: 700, size: 140, color: '#fff27a', color2: '#ff8a3d', effect: 'gradient', y: 140, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 44, color: '#fffbe8', y: 1280 },
    layers: { leak: 0.25 },
    textAboveLayers: true,
  },
  // ── مستوحاة من أنماط التصميم: لوحة خلف العنوان، أشرطة ملونة، محراب، حواف ممزقة، إطار رفيع ──
  // ── قوالب سينمائية ──
  {
    id: 'cinema-teal', category: 'horror', name: 'ملصق سينمائي', sample: 'الليلة الأخيرة',
    paletteId: 'steel-blue',
    title: { font: 'Lalezar', weight: 400, size: 160, color: '#f4efe6', color2: '#7a1d10', effect: 'extrude', y: 120, shadow: false },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#e6d9c4', y: 1290, shadow: true },
    layers: { smoke: 0.5, embers: 0.6, vignette: 0.8, grain: 0.3 },
    grade: 'tealOrange', gradeAmount: 0.7,
    textAboveLayers: true,
  },
  {
    id: 'neon-noir', category: 'horror', name: 'نيون الليل', sample: 'مدينة بلا نوم',
    paletteId: 'night-violet',
    title: { font: 'Reem Kufi', weight: 700, size: 140, color: '#fff3f8', glowColor: '#ff2d75', effect: 'neon', y: 160, shadow: false },
    subtitle: { font: 'Tajawal', weight: 500, size: 42, color: '#c9b8e8', y: 1280 },
    layers: { rain: 0.5, bokeh: 0.5, vignette: 0.7, grain: 0.25 },
    grade: 'cold', gradeAmount: 0.45,
    textAboveLayers: true,
  },
  {
    id: 'silver-history', category: 'history', name: 'الفضّي العريق', sample: 'تاريخ الأندلس',
    paletteId: 'slate',
    title: { font: 'Amiri', weight: 700, size: 150, effect: 'silver', y: 150, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 46, color: '#d9dde3', y: 1250 },
    layers: { clouds: 0.4, spotlight: 0.5, grain: 0.3, frame: 0.6 },
    grade: 'bleach', gradeAmount: 0.5,
  },
  {
    id: 'double-kids', category: 'kids', name: 'المغامر الصغير', sample: 'رحلة إلى القمر',
    customPalette: { name: 'ليل مرح', type: 'radial', colors: ['#24307a', '#4a63d6', '#141b4d'] },
    title: { font: 'Lalezar', weight: 400, size: 150, color: '#ffe04a', strokeColor: '#c2410c', color2: '#ffffff', strokeWidth: 6, effect: 'double', y: 120, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 44, color: '#ffffff', y: 1290 },
    layers: { bokeh: 0.45, flare: 0.4 },
    textAboveLayers: true,
  },

  // ── الإصدار 6: خطوط جديدة + زخارف + مؤثرات ──
  {
    id: 'gilded-quran', category: 'religious', name: 'المذهّب', sample: 'رياض الصالحين',
    customPalette: { name: 'أخضر ملكي', type: 'radial', colors: ['#0b2a20', '#14513d', '#04140e'] },
    title: { font: 'Amiri Quran', weight: 400, size: 128, effect: 'gold', y: 210, shadow: true },
    subtitle: { font: 'Scheherazade New', weight: 700, size: 50, color: '#e8d9a8', y: 1180 },
    shapes: [
      { kind: 'ornateFrame', x: 500, y: 750, width: 840, height: 1340, stroke: '#d4af6a', strokeWidth: 3, fill: '#d4af6a' },
      { kind: 'starDivider', x: 500, y: 430, width: 520, height: 56 },
      { kind: 'rosette', x: 500, y: 800, width: 380, height: 380, opacity: 0.35, behind: true },
    ],
    layers: { islamic: 0.18, vignette: 0.6, grain: 0.2 },
    grade: 'warm', gradeAmount: 0.3,
  },
  {
    id: 'mihrab-gold', category: 'religious', name: 'أنوار المحراب', sample: 'أنوار الهدى',
    paletteId: 'moss',
    title: { font: 'Reem Kufi Ink', weight: 400, size: 140, color: '#f5e6b8', effect: 'glow', glowColor: '#d4af6a', y: 140, shadow: false },
    subtitle: { font: 'El Messiri', weight: 700, size: 44, color: '#e9dcb8', y: 1290 },
    shapes: [
      { kind: 'mihrabFrame', x: 500, y: 820, width: 620, height: 900, strokeWidth: 5 },
      { kind: 'star8', x: 500, y: 400, width: 90, height: 90 },
    ],
    layers: { rays: 0.45, islamic: 0.18, vignette: 0.6 },
  },
  {
    id: 'nastaliq-poetry', category: 'poetry', name: 'ديوان النستعليق', sample: 'قصائد الحنين',
    paletteId: 'night-violet',
    title: { font: 'Noto Nastaliq Urdu', weight: 700, size: 104, color: '#f3e6c8', effect: 'glow', glowColor: '#c9a2ff', y: 200, shadow: false, lineHeight: 1.6 },
    subtitle: { font: 'Markazi Text', weight: 400, size: 48, color: '#d9cfe8', y: 1280 },
    shapes: [
      { kind: 'flourish', x: 500, y: 520, width: 520, height: 90, fill: '#f3e6c8', stroke: '#f3e6c8' },
      { kind: 'crescent', x: 770, y: 1000, width: 220, height: 220, fill: '#f3e6c8', opacity: 0.85, rotation: -30 },
    ],
    layers: { stars: 0.8, groundfog: 0.4, vignette: 0.6 },
    textAboveLayers: true,
  },
  {
    id: 'poetry-night', category: 'poetry', name: 'هلال الغربة', sample: 'قصائد الغربة',
    paletteId: 'night-dunes',
    title: { font: 'Gulzar', weight: 400, size: 128, color: '#f0dfb5', effect: 'none', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 46, color: '#e2d2ad', y: 1290 },
    shapes: [
      { kind: 'crescent', x: 300, y: 320, width: 200, height: 200, fill: '#f0dfb5', rotation: 20 },
      { kind: 'flourish', x: 500, y: 830, width: 460, height: 80, fill: '#f0dfb5', stroke: '#f0dfb5' },
    ],
    layers: { stars: 0.8, groundfog: 0.5, vignette: 0.5 },
    textAboveLayers: true,
  },
  {
    id: 'lightning-horror', category: 'horror', name: 'ليلة العاصفة', sample: 'ليلة العاصفة',
    paletteId: 'ink-night',
    title: { font: 'Blaka', weight: 400, size: 170, color: '#e6e9f5', effect: 'glow', glowColor: '#7f9cff', y: 130, shadow: false },
    subtitle: { font: 'Changa', weight: 700, size: 42, color: '#b8c2e0', y: 1290 },
    layers: { lightning: 0.9, rain: 0.6, vignette: 0.8, groundfog: 0.4 },
    grade: 'cold', gradeAmount: 0.5,
    textAboveLayers: true,
  },
  {
    id: 'jomhuria-poster', category: 'novel', name: 'المطاردة', sample: 'المطاردة',
    paletteId: 'burgundy',
    title: { font: 'Jomhuria', weight: 400, size: 240, color: '#f4efe6', color2: '#2a0508', effect: 'extrude', y: 90, shadow: false, lineHeight: 0.95 },
    subtitle: { font: 'Changa', weight: 700, size: 44, color: '#f0d6d6', y: 1290 },
    layers: { spotlight: 0.6, grain: 0.35, cracked: 0.4 },
    grade: 'crimson', gradeAmount: 0.5,
    textAboveLayers: true,
  },
  {
    id: 'neon-scifi', category: 'novel', name: 'مدار الصفر', sample: 'مدار الصفر',
    paletteId: 'steel-blue',
    title: { font: 'Changa', weight: 800, size: 140, color: '#eafcff', glowColor: '#00e5ff', effect: 'neon', y: 150, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 400, size: 42, color: '#bfe9f2', y: 1290 },
    shapes: [{ kind: 'ring', x: 500, y: 820, width: 520, height: 520, stroke: '#00e5ff', strokeWidth: 3, opacity: 0.7 }],
    layers: { stars: 0.6, glitch: 0.35, scanlines: 0.3, flare: 0.35 },
    grade: 'tealOrange', gradeAmount: 0.4,
    textAboveLayers: true,
  },
  {
    id: 'brush-title', category: 'novel', name: 'ضربة الفرشاة', sample: 'صرخة الصمت',
    paletteId: 'charcoal-gold',
    title: { font: 'Lalezar', weight: 400, size: 120, color: '#ffffff', effect: 'none', y: 175, shadow: true },
    subtitle: { font: 'Tajawal', weight: 700, size: 42, color: '#e8e2d8', y: 1290 },
    shapes: [{ kind: 'brush', x: 500, y: 255, width: 860, height: 220, fill: '#8a1c1c' }],
    layers: { grunge: 0.45, vignette: 0.7, grain: 0.3 },
  },
  {
    id: 'fire-epic', category: 'history', name: 'نار الفتوح', sample: 'نار الفتوح',
    paletteId: 'rust',
    title: { font: 'Rakkas', weight: 400, size: 170, color: '#ffd27a', color2: '#5a1a00', effect: 'extrude', y: 120, shadow: false },
    subtitle: { font: 'El Messiri', weight: 700, size: 46, color: '#ffe2b5', y: 1280 },
    layers: { flames: 0.7, embers: 0.7, vignette: 0.7, smoke: 0.3 },
    grade: 'warm', gradeAmount: 0.5,
    textAboveLayers: true,
  },
  {
    id: 'old-manuscript', category: 'history', name: 'المخطوطة', sample: 'المخطوطة',
    customPalette: { name: 'رق قديم', type: 'radial', colors: ['#c9a974', '#e3cc9a', '#7a5a30'] },
    title: { font: 'Aref Ruqaa Ink', weight: 700, size: 150, color: '#3a2410', effect: 'none', y: 220, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 48, color: '#4a3018', y: 1200, shadow: false },
    shapes: [
      { kind: 'doubleFrame', x: 500, y: 750, width: 840, height: 1340, stroke: '#5a3a18', strokeWidth: 3 },
      { kind: 'divider', x: 500, y: 460, width: 480, height: 36, fill: '#5a3a18', stroke: '#5a3a18' },
      { kind: 'corner', x: 165, y: 165, width: 150, height: 150, fill: '#5a3a18', stroke: '#5a3a18', rotation: 0 },
      { kind: 'corner', x: 835, y: 165, width: 150, height: 150, fill: '#5a3a18', stroke: '#5a3a18', rotation: 90 },
      { kind: 'corner', x: 835, y: 1335, width: 150, height: 150, fill: '#5a3a18', stroke: '#5a3a18', rotation: 180 },
      { kind: 'corner', x: 165, y: 1335, width: 150, height: 150, fill: '#5a3a18', stroke: '#5a3a18', rotation: 270 },
    ],
    layers: { oldpaper: 0.7, stains: 0.5, burnt: 0.5 },
  },
  {
    id: 'qahiri-heritage', category: 'history', name: 'تراث الأمة', sample: 'تراث الأمة',
    paletteId: 'old-copper',
    title: { font: 'Qahiri', weight: 400, size: 150, effect: 'gold', y: 200, shadow: true },
    subtitle: { font: 'El Messiri', weight: 400, size: 46, color: '#ead8b0', y: 1240 },
    shapes: [
      { kind: 'ornateFrame', x: 500, y: 750, width: 840, height: 1340, stroke: '#d4af6a', fill: '#d4af6a', strokeWidth: 3 },
      { kind: 'starDivider', x: 500, y: 430, width: 500, height: 56 },
    ],
    layers: { concrete: 0.3, vignette: 0.6, sparkles: 0.3 },
  },
  {
    id: 'kufi-modern', category: 'essay', name: 'كتلة حمراء', sample: 'الخط الحديث',
    paletteId: 'slate',
    title: { font: 'Kufam', weight: 900, size: 120, color: '#ffffff', effect: 'none', y: 200, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 400, size: 40, color: '#d6d9dd', y: 520 },
    shapes: [
      { kind: 'rect', x: 500, y: 300, width: 1000, height: 380, fill: '#b3121f', behind: true },
      { kind: 'line', x: 500, y: 600, width: 260, height: 20, stroke: '#ffffff', strokeWidth: 4 },
    ],
    layers: { grain: 0.25, halftone: 0.2 },
  },
  {
    id: 'halftone-pop', category: 'essay', name: 'بوب آرت', sample: 'جدل',
    customPalette: { name: 'أصفر', type: 'linear', colors: ['#f2c230', '#ffe066', '#d99a00'] },
    title: { font: 'Lalezar', weight: 400, size: 220, color: '#111111', effect: 'none', y: 180, shadow: false },
    subtitle: { font: 'Cairo', weight: 900, size: 46, color: '#111111', y: 1290, shadow: false },
    shapes: [{ kind: 'circle', x: 500, y: 780, width: 640, height: 640, fill: '#e63946', behind: true }],
    layers: { halftone: 0.35, grain: 0.2 },
  },
  {
    id: 'gold-seal-self', category: 'selfdev', name: 'الختم الذهبي', sample: 'قواعد النجاح',
    paletteId: 'ink-night',
    title: { font: 'Noto Kufi Arabic', weight: 900, size: 130, color: '#ffffff', color2: '#d4af6a', effect: 'gradient', y: 180, shadow: true },
    subtitle: { font: 'Noto Kufi Arabic', weight: 400, size: 40, color: '#cfc6b4', y: 1300 },
    shapes: [
      { kind: 'line', x: 500, y: 500, width: 200, height: 20, stroke: '#d4af6a', strokeWidth: 5 },
      { kind: 'seal', x: 790, y: 1120, width: 240, height: 240, fill: '#d4af6a' },
    ],
    layers: { sunburst: 0.35, grain: 0.2 },
    grade: 'warm', gradeAmount: 0.3,
  },
  {
    id: 'business-band', category: 'selfdev', name: 'الشريط الأنيق', sample: 'إدارة الوقت',
    customPalette: { name: 'كحلي', type: 'linear', colors: ['#0f2a44', '#1d4f7a', '#071624'] },
    title: { font: 'IBM Plex Sans Arabic', weight: 700, size: 130, color: '#ffffff', effect: 'none', y: 200, shadow: true },
    subtitle: { font: 'IBM Plex Sans Arabic', weight: 700, size: 44, color: '#0f2a44', y: 1255, shadow: false },
    shapes: [{ kind: 'rect', x: 500, y: 1290, width: 1000, height: 170, fill: '#d4af6a' }],
    layers: { lines: 0.25, grid: 0.2 },
  },
  {
    id: 'ribbon-kids', category: 'kids', name: 'حكايات جدّتي', sample: 'حكايات جدّتي',
    customPalette: { name: 'برتقالي دافئ', type: 'radial', colors: ['#ff9a5a', '#ffd38a', '#e0603a'] },
    title: { font: 'Lemonada', weight: 700, size: 100, color: '#ffffff', strokeColor: '#7a2e10', strokeWidth: 7, effect: 'outline', y: 175, shadow: true },
    subtitle: { font: 'Baloo Bhaijaan 2', weight: 700, size: 46, color: '#ffffff', y: 1290 },
    shapes: [
      { kind: 'ribbon', x: 500, y: 250, width: 900, height: 220, fill: '#c2410c' },
      { kind: 'star5', x: 140, y: 520, width: 110, height: 110, fill: '#fff3b0', rotation: -12 },
      { kind: 'star5', x: 860, y: 560, width: 80, height: 80, fill: '#fff3b0', rotation: 15 },
    ],
    layers: { sparkles: 0.5 },
    textAboveLayers: true,
  },
  {
    id: 'marhey-kids', category: 'kids', name: 'الأرنب الشجاع', sample: 'الأرنب الشجاع',
    customPalette: { name: 'بنفسجي مرح', type: 'radial', colors: ['#5b3fd0', '#9b8cff', '#2c1e7a'] },
    title: { font: 'Marhey', weight: 700, size: 130, color: '#fff27a', strokeColor: '#3a1fa0', color2: '#ffffff', strokeWidth: 6, effect: 'double', y: 130, shadow: true },
    subtitle: { font: 'Baloo Bhaijaan 2', weight: 700, size: 44, color: '#ffffff', y: 1290 },
    layers: { stars: 0.6, bokeh: 0.4 },
    textAboveLayers: true,
  },

  // ── الإصدار 2.3: قوالب على خلفيات جاهزة وأنماط جديدة ──
  {
    id: 'scene-mountains', category: 'novel', name: 'جبال الغروب', sample: 'الطريق إلى القمة',
    paletteId: 'crimson-dusk', background: { scene: 'mountains', dim: 0.1 },
    title: { font: 'El Messiri', weight: 700, size: 130, color: '#fff3e0', effect: 'none', y: 150, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 44, color: '#ffe2c4', y: 1300 },
    layers: { grain: 0.2, flare: 0.35 },
  },
  {
    id: 'scene-dunes', category: 'poetry', name: 'كثبان القمر', sample: 'ليالي الصحراء',
    paletteId: 'night-dunes', background: { scene: 'dunes', dim: 0.05 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 140, color: '#f3ead2', effect: 'glow', glowColor: '#c9b98a', y: 470, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 46, color: '#e6dcc0', y: 1300 },
    shapes: [{ kind: 'flourish', x: 500, y: 700, width: 440, height: 70, fill: '#f3ead2', stroke: '#f3ead2', opacity: 0.85 }],
    layers: { grain: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 'scene-city', category: 'novel', name: 'أضواء المدينة', sample: 'مدينة لا تنام',
    paletteId: 'ink-blue', background: { scene: 'city', dim: 0.1 },
    title: { font: 'Changa', weight: 800, size: 140, color: '#ffffff', glowColor: '#ff7a3d', effect: 'neon', y: 140, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 400, size: 42, color: '#ffd9b8', y: 520 },
    layers: { rain: 0.4, bokeh: 0.35, grain: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 'scene-sea', category: 'novel', name: 'البحر الهائج', sample: 'رحلة السفينة',
    paletteId: 'steel-blue', background: { scene: 'sea', dim: 0.1 },
    title: { font: 'Lalezar', weight: 400, size: 150, color: '#e9f2f7', color2: '#0b1621', effect: 'extrude', y: 150, shadow: false },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#d6e4ee', y: 1300 },
    layers: { lightning: 0.6, rain: 0.5, vignette: 0.6 },
    grade: 'cold', gradeAmount: 0.4,
    textAboveLayers: true,
  },
  {
    id: 'scene-forest', category: 'horror', name: 'الغابة الصامتة', sample: 'الغابة الصامتة',
    paletteId: 'smoke-gray', background: { scene: 'forest', dim: 0.2 },
    title: { font: 'Blaka', weight: 400, size: 160, color: '#1a2422', effect: 'none', y: 140, shadow: false },
    subtitle: { font: 'Tajawal', weight: 700, size: 42, color: '#1a2422', y: 1320, shadow: false },
    layers: { groundfog: 0.6, grain: 0.35, vignette: 0.5 },
    grade: 'noir', gradeAmount: 0.4,
  },
  {
    id: 'scene-galaxy', category: 'novel', name: 'المجرّة', sample: 'ما وراء النجوم',
    paletteId: 'night-violet', background: { scene: 'galaxy', dim: 0 },
    title: { font: 'Kufam', weight: 900, size: 140, color: '#ffffff', color2: '#b49bff', effect: 'gradient', y: 160, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 400, size: 42, color: '#d6ccff', y: 1300 },
    shapes: [{ kind: 'ring', x: 500, y: 760, width: 560, height: 560, stroke: '#b49bff', strokeWidth: 2, opacity: 0.6 }],
    layers: { sparkles: 0.4, flare: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 'scene-mosques', category: 'religious', name: 'مآذن الغروب', sample: 'نفحات إيمانية',
    paletteId: 'desert-gold', background: { scene: 'mosques', dim: 0.05 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 140, effect: 'gold', y: 150, shadow: true },
    subtitle: { font: 'Scheherazade New', weight: 700, size: 50, color: '#fff1d6', y: 470 },
    shapes: [{ kind: 'starDivider', x: 500, y: 420, width: 420, height: 50, fill: '#f0d27a', stroke: '#f0d27a' }],
    layers: { rays: 0.3, grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'scene-oldcity', category: 'history', name: 'المدينة القديمة', sample: 'أسوار دمشق',
    paletteId: 'royal-navy', background: { scene: 'oldcity', dim: 0.05 },
    title: { font: 'Qahiri', weight: 400, size: 150, color: '#efe3c3', effect: 'engraved', y: 1060, shadow: false },
    subtitle: { font: 'Amiri', weight: 700, size: 46, color: '#efe3c3', y: 1290 },
    layers: { stars: 0.4, grain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 'scene-marble', category: 'essay', name: 'الرخام الأسود', sample: 'فلسفة الجمال',
    paletteId: 'charcoal-gold', background: { scene: 'marble', dim: 0 },
    title: { font: 'Noto Kufi Arabic', weight: 900, size: 120, effect: 'gold', y: 230, shadow: true },
    subtitle: { font: 'Noto Kufi Arabic', weight: 400, size: 40, color: '#d8d2c4', y: 1300 },
    shapes: [
      { kind: 'doubleFrame', x: 500, y: 750, width: 860, height: 1360, stroke: '#d4af6a', strokeWidth: 2 },
      { kind: 'line', x: 500, y: 480, width: 220, height: 20, stroke: '#d4af6a', strokeWidth: 3 },
    ],
    layers: { vignette: 0.4 },
  },
  {
    id: 'scene-goldmarble', category: 'selfdev', name: 'رخام فاخر', sample: 'عادات الأثرياء',
    paletteId: 'ivory', background: { scene: 'goldMarble', dim: 0 },
    title: { font: 'Mada', weight: 900, size: 140, color: '#1a1714', effect: 'none', y: 220, shadow: false },
    subtitle: { font: 'Mada', weight: 400, size: 44, color: '#4a453e', y: 1300, shadow: false },
    shapes: [{ kind: 'rect', x: 500, y: 520, width: 160, height: 10, fill: '#b8914a' }],
    layers: {},
  },
  {
    id: 'scene-wood', category: 'history', name: 'الخشب العتيق', sample: 'حكايات الأجداد',
    paletteId: 'coffee', background: { scene: 'wood', dim: 0.1 },
    title: { font: 'Aref Ruqaa Ink', weight: 700, size: 140, color: '#f2dcb0', effect: 'engraved', y: 200, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 48, color: '#e8cfa0', y: 1260 },
    shapes: [{ kind: 'scroll', x: 500, y: 290, width: 860, height: 230, fill: '#c9a974', stroke: '#5a3a18', strokeWidth: 3 }],
    layers: { vignette: 0.6, grain: 0.25 },
  },
  {
    id: 'scene-leather', category: 'religious', name: 'الجلد المذهّب', sample: 'صحيح الأحاديث',
    paletteId: 'burnt-clay', background: { scene: 'leather', dim: 0 },
    title: { font: 'Amiri Quran', weight: 400, size: 130, effect: 'gold', y: 260, shadow: true },
    subtitle: { font: 'Amiri', weight: 700, size: 48, color: '#e8c58a', y: 1220 },
    shapes: [
      { kind: 'rosette', x: 500, y: 760, width: 360, height: 360, stroke: '#d4af6a', strokeWidth: 4 },
      { kind: 'corner', x: 140, y: 140, width: 120, height: 120, fill: '#d4af6a', stroke: '#d4af6a', rotation: 0 },
      { kind: 'corner', x: 860, y: 140, width: 120, height: 120, fill: '#d4af6a', stroke: '#d4af6a', rotation: 90 },
      { kind: 'corner', x: 860, y: 1360, width: 120, height: 120, fill: '#d4af6a', stroke: '#d4af6a', rotation: 180 },
      { kind: 'corner', x: 140, y: 1360, width: 120, height: 120, fill: '#d4af6a', stroke: '#d4af6a', rotation: 270 },
    ],
    layers: {},
  },
  {
    id: 'scene-tiles', category: 'religious', name: 'البلاط الأندلسي', sample: 'أيام الأندلس',
    paletteId: 'teal-depth', background: { scene: 'tiles', dim: 0.35 },
    title: { font: 'Reem Kufi', weight: 700, size: 130, color: '#ffffff', effect: 'none', bg: 'box', bgColor: '#0d3b4a', bgOpacity: 0.92, bgPadding: 30, bgRadius: 6, y: 250, shadow: false },
    subtitle: { font: 'El Messiri', weight: 700, size: 46, color: '#ffffff', bg: 'box', bgColor: '#9c2f2f', bgOpacity: 1, bgPadding: 14, y: 520 },
    layers: { vignette: 0.5 },
  },
  {
    id: 'scene-hex', category: 'selfdev', name: 'الشبكة الذكية', sample: 'عقلية التقنية',
    paletteId: 'midnight-teal', background: { scene: 'hexagons', dim: 0 },
    title: { font: 'IBM Plex Sans Arabic', weight: 700, size: 130, color: '#ffffff', glowColor: '#4fd1ff', effect: 'glow', y: 200, shadow: false },
    subtitle: { font: 'IBM Plex Sans Arabic', weight: 400, size: 40, color: '#a8d8ea', y: 1300 },
    layers: { scanlines: 0.2, grain: 0.15 },
  },
  {
    id: 'scene-watercolor', category: 'kids', name: 'الألوان المائية', sample: 'فراشة في الحديقة',
    paletteId: 'ivory', background: { scene: 'watercolor', dim: 0 },
    title: { font: 'Lemonada', weight: 700, size: 110, color: '#5a2a6e', effect: 'none', y: 200, shadow: false },
    subtitle: { font: 'Baloo Bhaijaan 2', weight: 700, size: 46, color: '#5a2a6e', y: 1300, shadow: false },
    shapes: [{ kind: 'flower', x: 820, y: 1120, width: 150, height: 150, fill: '#e46a8a', opacity: 0.9 }],
    layers: {},
  },
  {
    id: 'scene-mesh', category: 'selfdev', name: 'التدرّج العصري', sample: 'ابدأ بنفسك',
    paletteId: 'plum', background: { scene: 'mesh', dim: 0 },
    title: { font: 'Readex Pro', weight: 700, size: 150, color: '#ffffff', effect: 'none', y: 220, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 400, size: 44, color: '#ffffff', y: 1300 },
    shapes: [{ kind: 'roundFrame', x: 500, y: 330, width: 820, height: 330, stroke: '#ffffff', strokeWidth: 3, opacity: 0.7 }],
    layers: { grain: 0.2 },
  },
  {
    id: 'scene-waves', category: 'essay', name: 'الأمواج الذهبية', sample: 'تأملات بحرية',
    paletteId: 'sapphire', background: { scene: 'abstractWaves', dim: 0 },
    title: { font: 'Markazi Text', weight: 700, size: 150, color: '#f0dfb5', effect: 'none', y: 200, shadow: true },
    subtitle: { font: 'Markazi Text', weight: 400, size: 50, color: '#d9c58c', y: 470 },
    layers: { grain: 0.15 },
  },
  {
    id: 'scene-velvet', category: 'poetry', name: 'المخمل الأحمر', sample: 'رسائل الحب',
    paletteId: 'ruby', background: { scene: 'velvet', dim: 0 },
    title: { font: 'Noto Nastaliq Urdu', weight: 700, size: 104, effect: 'gold', y: 300, shadow: true, lineHeight: 1.6 },
    subtitle: { font: 'Markazi Text', weight: 400, size: 48, color: '#f0d6c0', y: 1290 },
    shapes: [
      { kind: 'heart', x: 500, y: 820, width: 160, height: 150, fill: '#d4af6a', opacity: 0.85 },
      { kind: 'flourish', x: 500, y: 650, width: 420, height: 70, fill: '#d4af6a', stroke: '#d4af6a' },
    ],
    layers: { sparkles: 0.35, vignette: 0.5 },
  },
  {
    id: 'spot-royal', category: 'history', name: 'الإضاءة الملكية', sample: 'سيرة السلاطين',
    paletteId: 'royal-navy',
    title: { font: 'Amiri', weight: 700, size: 150, effect: 'silver', y: 170, shadow: true },
    subtitle: { font: 'El Messiri', weight: 400, size: 46, color: '#c9d6ec', y: 1270 },
    shapes: [
      { kind: 'ornateFrame', x: 500, y: 750, width: 840, height: 1340, stroke: '#c9d6ec', fill: '#c9d6ec', strokeWidth: 2 },
      { kind: 'star8', x: 500, y: 760, width: 140, height: 140, fill: '#c9d6ec', opacity: 0.8 },
    ],
    layers: { rays: 0.35, grain: 0.2 },
  },
  {
    id: 'horizon-dawn', category: 'selfdev', name: 'فجر جديد', sample: 'غداً أجمل',
    paletteId: 'sunset-pink',
    title: { font: 'Marhey', weight: 700, size: 150, color: '#ffffff', effect: 'none', y: 230, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 44, color: '#ffe6ee', y: 1300 },
    shapes: [{ kind: 'sun', x: 500, y: 920, width: 360, height: 360, fill: '#ffd1a8', opacity: 0.9, behind: true }],
    layers: { sunburst: 0.3, grain: 0.15 },
  },
  // ── الإصدار 2.4: قوالب على الخلفيات الجديدة ──
  {
    id: 'scene-library', category: 'essay', name: 'المكتبة العتيقة', sample: 'في صحبة الكتب',
    frame: { style: 'gold', color: '#d4af6a', width: 5, margin: 34 },
    paletteId: 'coffee', background: { scene: 'library', dim: 0.35 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 140, color: '#f0dfb5', effect: 'gold', y: 520, shadow: true, bg: 'plaque', bgColor: '#120b06', bgStroke: '#d4af6a', bgOpacity: 0.85, bgPadding: 34 },
    subtitle: { font: 'Amiri', weight: 400, size: 46, color: '#e6c98a', y: 1300 },
    layers: { grain: 0.3, vignette: 0.5 },
    textAboveLayers: true,
  },
  {
    id: 'scene-candle', category: 'poetry', name: 'ضوء الشمعة', sample: 'خواطر الليل',
    paletteId: 'amber', background: { scene: 'candle', dim: 0 },
    title: { font: 'Noto Nastaliq Urdu', weight: 700, size: 120, color: '#ffe2a8', effect: 'glow', glowColor: '#ff9a3a', y: 170, shadow: false },
    subtitle: { font: 'Tajawal', weight: 400, size: 40, color: '#c9a77a', y: 1360 },
    layers: { grain: 0.25, embers: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 'scene-ruins', category: 'history', name: 'أطلال الحضارة', sample: 'ممالك منسية',
    paletteId: 'burnt-clay', background: { scene: 'ruins', dim: 0.05 },
    title: { font: 'Reem Kufi', weight: 700, size: 140, color: '#fff0d8', color2: '#3a1a0e', effect: 'extrude', y: 1000, shadow: false },
    subtitle: { font: 'Cairo', weight: 600, size: 42, color: '#ffd9b0', y: 1320 },
    layers: { dust: 0.5, grain: 0.3, rays: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 'scene-oasis', category: 'novel', name: 'واحة الغروب', sample: 'سرّ الواحة',
    paletteId: 'desert-gold', background: { scene: 'oasis', dim: 0.05 },
    title: { font: 'Lalezar', weight: 400, size: 150, color: '#fff2d6', effect: 'none', y: 140, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 42, color: '#ffe0b0', y: 1340 },
    layers: { grain: 0.2, flare: 0.3 },
  },
  {
    id: 'scene-snow', category: 'novel', name: 'قمم الثلج', sample: 'شتاء طويل',
    paletteId: 'arctic', background: { scene: 'snowpeaks', dim: 0.05 },
    title: { font: 'El Messiri', weight: 700, size: 140, color: '#ffffff', effect: 'silver', y: 140, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 400, size: 40, color: '#1a2a40', y: 1350, shadow: false },
    layers: { snow: 0.5, grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'scene-sunrise', category: 'selfdev', name: 'فجر جديد', sample: 'ابدأ من جديد',
    paletteId: 'sunset-pink', background: { scene: 'seaSunrise', dim: 0 },
    title: { font: 'Cairo', weight: 800, size: 150, color: '#ffffff', effect: 'none', y: 170, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 44, color: '#ffe6cc', y: 470 },
    layers: { flare: 0.45, grain: 0.15 },
  },
  {
    id: 'scene-rainwindow', category: 'poetry', name: 'خلف النافذة', sample: 'مطرٌ وحنين',
    paletteId: 'ink-blue', background: { scene: 'rainyWindow', dim: 0.1 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 145, color: '#f0f4ff', effect: 'glow', glowColor: '#7aa8ff', y: 560, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 44, color: '#c8d4ee', y: 1320 },
    layers: { rain: 0.35, grain: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 'scene-fog', category: 'horror', name: 'طريق الضباب', sample: 'لا عودة',
    paletteId: 'smoke-gray', background: { scene: 'foggyRoad', dim: 0.1 },
    title: { font: 'Blaka', weight: 400, size: 170, color: '#e8e8e8', effect: 'none', y: 130, shadow: true },
    subtitle: { font: 'Tajawal', weight: 700, size: 40, color: '#d0d0d0', y: 1350 },
    layers: { groundfog: 0.7, grain: 0.4, scratches: 0.3, vignette: 0.6 },
    grade: 'noir', gradeAmount: 0.5,
    textAboveLayers: true,
  },
  {
    id: 'scene-lanterns', category: 'religious', name: 'ليالي رمضان', sample: 'رمضانيات',
    paletteId: 'night-violet', background: { scene: 'lanterns', dim: 0 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 150, color: '#f6d58a', effect: 'gold', y: 820, shadow: true },
    subtitle: { font: 'Amiri', weight: 700, size: 44, color: '#e6d6ff', y: 1320 },
    shapes: [{ kind: 'flourish', x: 500, y: 1040, width: 420, height: 64, fill: '#f6d58a', stroke: '#f6d58a', opacity: 0.85 }],
    layers: { sparkles: 0.4, grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'scene-arabesque', category: 'religious', name: 'زخرفة أرابيسك', sample: 'أصول الفقه',
    frame: { style: 'islamic', color: '#d4af6a', width: 5, margin: 30 },
    paletteId: 'emerald-night', background: { scene: 'arabesque', dim: 0.1 },
    title: { font: 'Amiri', weight: 700, size: 130, color: '#f0dfb5', effect: 'gold', y: 560, shadow: true, bg: 'plaque', bgColor: '#0d1a1a', bgStroke: '#d4af6a', bgOpacity: 0.95, bgPadding: 40 },
    subtitle: { font: 'Amiri', weight: 400, size: 44, color: '#e6c98a', y: 1300 },
    layers: { grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'scene-caravan', category: 'history', name: 'القافلة', sample: 'طريق الحرير',
    paletteId: 'desert-dusk', background: { scene: 'caravan', dim: 0 },
    title: { font: 'Reem Kufi', weight: 700, size: 145, color: '#3a1408', effect: 'none', y: 150, shadow: false },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#fff0d0', y: 1340 },
    layers: { dust: 0.4, grain: 0.25 },
  },
  {
    id: 'scene-aurora', category: 'novel', name: 'الشفق', sample: 'أضواء الشمال',
    paletteId: 'midnight-teal', background: { scene: 'aurora', dim: 0 },
    title: { font: 'Changa', weight: 700, size: 145, color: '#d8fff0', effect: 'neon', glowColor: '#3affb0', y: 640, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 400, size: 40, color: '#b8e8ff', y: 1320 },
    layers: { stars: 0.3, grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'scene-ink', category: 'essay', name: 'بقعة حبر', sample: 'الكتابة',
    frame: { style: 'film', color: '#efe6d4', color2: '#0d0b0a', width: 6, margin: 0 },
    paletteId: 'ivory', background: { scene: 'inkSplash', dim: 0 },
    title: { font: 'Lalezar', weight: 400, size: 160, color: '#0d0b0a', effect: 'none', y: 110, shadow: false },
    subtitle: { font: 'Tajawal', weight: 700, size: 44, color: '#0d0b0a', y: 1360, shadow: false },
    layers: { grain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 'scene-goldfoil', category: 'selfdev', name: 'الذهب', sample: 'عقلية الثراء',
    paletteId: 'charcoal-gold', background: { scene: 'goldFoil', dim: 0.15 },
    title: { font: 'Cairo', weight: 900, size: 150, color: '#120c04', effect: 'none', y: 560, shadow: false, bg: 'box', bgColor: '#f6e6b8', bgOpacity: 0.92, bgPadding: 30, bgRadius: 6 },
    subtitle: { font: 'Tajawal', weight: 700, size: 42, color: '#1a1206', y: 1340, shadow: false },
    layers: { sparkles: 0.3 },
  },
  {
    id: 'scene-deco', category: 'novel', name: 'آرت ديكو', sample: 'غاتسبي',
    frame: { style: 'deco', color: '#d4af6a', width: 4, margin: 36 },
    paletteId: 'charcoal-gold', background: { scene: 'artDeco', dim: 0.1 },
    title: { font: 'Reem Kufi', weight: 700, size: 140, color: '#e6c98a', effect: 'gold', y: 600, shadow: true },
    subtitle: { font: 'Tajawal', weight: 400, size: 40, color: '#d4af6a', y: 1340 },
    shapes: [{ kind: 'flourish', x: 500, y: 520, width: 440, height: 60, fill: '#d4af6a', stroke: '#d4af6a', opacity: 0.85 }],
    textAboveLayers: true,
  },
  {
    id: 'scene-storm-blue', category: 'horror', name: 'العاصفة', sample: 'ليلة العاصفة',
    paletteId: 'gunmetal', background: { scene: 'stormSky', dim: 0.05 },
    title: { font: 'Lalezar', weight: 400, size: 160, color: '#e6eeff', effect: 'glow', glowColor: '#9fbaff', y: 1000, shadow: false },
    subtitle: { font: 'Cairo', weight: 700, size: 40, color: '#c0ccee', y: 1340 },
    layers: { rain: 0.55, vignette: 0.5, grain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 'scene-mountains-night', category: 'poetry', name: 'جبال زرقاء', sample: 'قصائد المساء',
    paletteId: 'royal-navy', background: { scene: 'mountains', dim: 0.05, hue: 170, sat: 0.9 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 140, color: '#eaf2ff', effect: 'glow', glowColor: '#8ab4ff', y: 160, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 44, color: '#d0dcf5', y: 1300 },
    layers: { stars: 0.4, grain: 0.15 },
  },
  {
    id: 'scene-bokeh', category: 'selfdev', name: 'أضواء النجاح', sample: 'لحظة التألّق',
    paletteId: 'amber', background: { scene: 'bokeh', dim: 0.1 },
    title: { font: 'El Messiri', weight: 700, size: 150, color: '#ffe8b0', effect: 'gold', y: 560, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 42, color: '#ffd890', y: 1330 },
    textAboveLayers: true,
  },
  // ── الإصدار 2.5: أمني وعسكري وبحثي ──
  {
    id: 'sec-radar', category: 'security', name: 'الرادار', sample: 'عين لا تنام',
    frame: { style: 'tactical', color: '#3cff9a', width: 3, margin: 34, opacity: 0.8 },
    paletteId: 'midnight-teal', background: { scene: 'radar', dim: 0.05 },
    title: { font: 'Changa', weight: 800, size: 140, color: '#d8ffe6', effect: 'glow', glowColor: '#3cff9a', y: 120, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 500, size: 38, color: '#9effc6', y: 1360, bg: 'corners', bgColor: '#021008', bgStroke: '#3cff9a', bgOpacity: 0.8, bgPadding: 20 },
    layers: { grain: 0.25, vignette: 0.5 },
    textAboveLayers: true,
  },
  {
    id: 'sec-dossier', category: 'security', name: 'الملف السري', sample: 'وثائق محظورة',
    frame: { style: 'classified', color: '#b31414', color2: '#f5efe2', width: 6, margin: 0 },
    paletteId: 'burnt-clay', background: { scene: 'dossier', dim: 0 },
    title: { font: 'Lalezar', weight: 400, size: 150, color: '#f5efe2', effect: 'none', y: 470, shadow: false, bg: 'tag', bgColor: '#2a2a2a', bgOpacity: 1, bgPadding: 26 },
    subtitle: { font: 'Cairo', weight: 800, size: 46, color: '#b31414', y: 1300, shadow: false, bg: 'stamp', bgColor: '#c9a66b', bgStroke: '#b31414', bgOpacity: 0.9, bgPadding: 26 },
    layers: { grain: 0.35, scratches: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 'sec-camo', category: 'security', name: 'العمليات الخاصة', sample: 'القوات الخاصة',
    frame: { style: 'hazard', color: '#e8c21a', color2: '#111111', width: 6, margin: 0 },
    paletteId: 'gunmetal', background: { scene: 'camoWood', dim: 0.35 },
    title: { font: 'Blaka', weight: 400, size: 170, color: '#e9e4cf', effect: 'embossed', y: 520, shadow: true, ring: true, ringColor: '#14170d', ringWidth: 8 },
    subtitle: { font: 'Cairo', weight: 800, size: 44, color: '#1c1f14', y: 1320, shadow: false, bg: 'ribbon', bgColor: '#c8b88a', bgStroke: '#1c1f14', bgOpacity: 0.95, bgPadding: 18 },
    layers: { grain: 0.3, vignette: 0.6 },
    textAboveLayers: true,
  },
  {
    id: 'sec-desert', category: 'security', name: 'عاصفة الصحراء', sample: 'حرب الرمال',
    paletteId: 'desert-gold', background: { scene: 'camoDesert', dim: 0.15 },
    title: { font: 'Reem Kufi', weight: 700, size: 150, color: '#3a2a12', effect: 'none', y: 560, shadow: false, bg: 'torn', bgColor: '#efe3c4', bgOpacity: 0.95, bgPadding: 30 },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#2a1d0c', y: 1330, shadow: false },
    layers: { dust: 0.5, grain: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 'sec-hud', category: 'security', name: 'المهمة', sample: 'المهمة صفر',
    frame: { style: 'tactical', color: '#7fdcff', width: 4, margin: 40 },
    paletteId: 'royal-navy', background: { scene: 'hud', dim: 0 },
    title: { font: 'Changa', weight: 800, size: 150, color: '#e8fbff', effect: 'chrome', y: 600, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 500, size: 38, color: '#7fdcff', y: 1300, bg: 'glass', bgColor: '#0a3a5a', bgOpacity: 0.7, bgPadding: 22 },
    layers: { grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'sec-cyber', category: 'security', name: 'الاختراق', sample: 'الحرب السيبرانية',
    paletteId: 'emerald-night', background: { scene: 'cyber', dim: 0 },
    title: { font: 'Changa', weight: 800, size: 140, color: '#eafff2', effect: 'glitch', y: 900, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 500, size: 38, color: '#3cff9a', y: 1330 },
    layers: { grain: 0.2, scratches: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'sec-night', category: 'security', name: 'عين الليل', sample: 'المراقبة',
    paletteId: 'emerald-night', background: { scene: 'nightVision', dim: 0 },
    title: { font: 'Blaka', weight: 400, size: 160, color: '#d9ffcc', effect: 'neon', glowColor: '#6cff4a', y: 130, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 500, size: 38, color: '#b8ffa8', y: 1350 },
    layers: { grain: 0.4 },
    textAboveLayers: true,
  },
  {
    id: 'sec-battle', category: 'security', name: 'خط النار', sample: 'معركة المدينة',
    paletteId: 'burnt-clay', background: { scene: 'battlefield', dim: 0 },
    title: { font: 'Lalezar', weight: 400, size: 170, color: '#ffe6c8', effect: 'fire', y: 150, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#ffd0a0', y: 1350 },
    layers: { embers: 0.5, smoke: 0.3, grain: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 'sec-map', category: 'security', name: 'الخريطة', sample: 'خطة الهجوم',
    paletteId: 'gunmetal', background: { scene: 'tacticalMap', dim: 0 },
    title: { font: 'Reem Kufi', weight: 700, size: 150, color: '#f2ecd2', effect: 'bronze', y: 560, shadow: true, bg: 'fade', bgColor: '#0e130c', bgOpacity: 0.85, bgPadding: 26 },
    subtitle: { font: 'Cairo', weight: 600, size: 40, color: '#d9d4b0', y: 1340 },
    layers: { grain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 'sec-satellite', category: 'security', name: 'من السماء', sample: 'رصد',
    paletteId: 'smoke-gray', background: { scene: 'satellite', dim: 0.2 },
    title: { font: 'Changa', weight: 800, size: 170, color: '#ffffff', effect: 'longShadow', y: 160, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 600, size: 40, color: '#ffffff', y: 1340, bg: 'bars', bgColor: '#b31414', bgOpacity: 0.95, bgPadding: 14 },
    layers: { grain: 0.3, vignette: 0.5 },
    textAboveLayers: true,
  },
  {
    id: 'res-evidence', category: 'research', name: 'لوحة التحقيق', sample: 'القضية المفتوحة',
    paletteId: 'coffee', background: { scene: 'evidenceBoard', dim: 0.1 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 140, color: '#1a1206', effect: 'none', y: 560, shadow: false, bg: 'torn', bgColor: '#f3ead2', bgOpacity: 1, bgPadding: 30 },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#ffffff', y: 1330, bg: 'bars', bgColor: '#b31414', bgOpacity: 0.95, bgPadding: 14 },
    layers: { grain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 'res-print', category: 'research', name: 'البصمة', sample: 'علم الأدلة الجنائية',
    paletteId: 'ink-blue', background: { scene: 'fingerprint', dim: 0 },
    title: { font: 'El Messiri', weight: 700, size: 135, color: '#e6f8ff', effect: 'ice', y: 130, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 400, size: 38, color: '#9fdcff', y: 1350 },
    layers: { grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'res-dna', category: 'research', name: 'الشيفرة', sample: 'أسرار الجينات',
    paletteId: 'royal-navy', background: { scene: 'dna', dim: 0 },
    title: { font: 'Readex Pro', weight: 700, size: 140, color: '#ffffff', effect: 'glass', y: 600, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 400, size: 38, color: '#bcd8ff', y: 1340, bg: 'ornament', bgColor: '#06173a', bgStroke: '#7fb4ff', bgOpacity: 0.9, bgPadding: 22 },
    layers: { grain: 0.1 },
    textAboveLayers: true,
  },
  {
    id: 'res-network', category: 'research', name: 'الشبكة', sample: 'الذكاء الاصطناعي',
    paletteId: 'royal-navy', background: { scene: 'network', dim: 0 },
    title: { font: 'Changa', weight: 700, size: 145, color: '#9fd0ff', effect: 'cinematic', y: 560, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 400, size: 38, color: '#d6e8ff', y: 1340 },
    textAboveLayers: true,
  },
  {
    id: 'res-blueprint', category: 'research', name: 'المخطط', sample: 'هندسة المستقبل',
    frame: { style: 'double', color: '#e6f3ff', width: 4, margin: 34 },
    paletteId: 'royal-navy', background: { scene: 'blueprint', dim: 0 },
    title: { font: 'Reem Kufi', weight: 700, size: 140, color: '#ffffff', effect: 'outline', strokeColor: '#ffffff', strokeWidth: 3, outlineOnly: true, y: 120, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 500, size: 38, color: '#e6f3ff', y: 1290, bg: 'frame', bgColor: '#0d3a6e', bgStroke: '#e6f3ff', bgOpacity: 0.9, bgPadding: 20 },
    textAboveLayers: true,
  },
  {
    id: 'res-circuit', category: 'research', name: 'الدائرة', sample: 'عالم الإلكترونيات',
    paletteId: 'emerald-night', background: { scene: 'circuit', dim: 0 },
    title: { font: 'Changa', weight: 800, size: 140, color: '#d8ffef', effect: 'goldFoil', y: 130, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 500, size: 38, color: '#78ffc8', y: 1350 },
    layers: { grain: 0.15 },
    textAboveLayers: true,
  },
  // ── الإصدار 2.6 ──
  {
    id: 'v26-deep', category: 'novel', name: 'الأعماق', sample: 'في قاع المحيط',
    paletteId: 'deep-sea', background: { scene: 'underwater', dim: 0 },
    title: { font: 'Alexandria', weight: 900, size: 140, color: '#e6fbff', effect: 'ice', y: 150, shadow: true },
    subtitle: { font: 'Alexandria', weight: 400, size: 40, color: '#bfefff', y: 1340 },
    layers: { grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'v26-volcano', category: 'horror', name: 'الثوران', sample: 'يوم الرماد',
    paletteId: 'charcoal-red', background: { scene: 'volcano', dim: 0 },
    title: { font: 'Blaka Ink', weight: 400, size: 170, color: '#ffe0c0', effect: 'fire', y: 120, shadow: true },
    subtitle: { font: 'Zain', weight: 700, size: 44, color: '#ffc8a0', y: 1350 },
    layers: { embers: 0.5, grain: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 'v26-lighthouse', category: 'novel', name: 'المنارة', sample: 'ضوء أخير',
    paletteId: 'steel-blue', background: { scene: 'lighthouse', dim: 0 },
    title: { font: 'Beiruti', weight: 900, size: 150, color: '#fff3d0', effect: 'glow', glowColor: '#ffd890', y: 980, shadow: false },
    subtitle: { font: 'Beiruti', weight: 400, size: 40, color: '#d8e4f0', y: 1350 },
    layers: { rain: 0.3, grain: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 'v26-tree', category: 'poetry', name: 'الشجرة الوحيدة', sample: 'وحيدٌ كالشجر',
    paletteId: 'twilight', background: { scene: 'loneTree', dim: 0 },
    title: { font: 'Ruwudu', weight: 700, size: 130, color: '#fff2e0', effect: 'cinematic', y: 200, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 44, color: '#ffe0c8', y: 1360 },
    layers: { stars: 0.3, grain: 0.15 },
  },
  {
    id: 'v26-space', category: 'research', name: 'الكوكب الأزرق', sample: 'رحلة إلى المدار',
    paletteId: 'cosmic', background: { scene: 'earthSpace', dim: 0 },
    title: { font: 'Vazirmatn', weight: 900, size: 140, color: '#ffffff', effect: 'chrome', y: 170, shadow: true },
    subtitle: { font: 'Vazirmatn', weight: 400, size: 40, color: '#cfe6ff', y: 560 },
  },
  {
    id: 'v26-blackhole', category: 'research', name: 'الثقب الأسود', sample: 'ما وراء الأفق',
    paletteId: 'amber-night', background: { scene: 'blackHole', dim: 0 },
    title: { font: 'Handjet', weight: 700, size: 150, color: '#ffe2b0', effect: 'goldFoil', y: 1020, shadow: true },
    subtitle: { font: 'Rubik', weight: 400, size: 40, color: '#ffd8a0', y: 1350 },
    frame: { style: 'line', color: '#d9a048', width: 3, margin: 40, opacity: 0.8 },
  },
  {
    id: 'v26-skyline', category: 'selfdev', name: 'مدينة الطموح', sample: 'ابنِ مستقبلك',
    paletteId: 'teal-orange', background: { scene: 'skylineDawn', dim: 0 },
    title: { font: 'Noto Sans Arabic', weight: 900, size: 145, color: '#ffffff', effect: 'longShadow', y: 150, shadow: false },
    subtitle: { font: 'Noto Sans Arabic', weight: 400, size: 42, color: '#fff0e0', y: 1360 },
  },
  {
    id: 'v26-zellige', category: 'religious', name: 'الزليج', sample: 'من تراث الأندلس',
    paletteId: 'paper-cream', background: { scene: 'pZellige', dim: 0.15 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 135, color: '#1a2a3a', effect: 'none', y: 560, shadow: false, bg: 'plaque', bgColor: '#f6eedc', bgStroke: '#1f6a6a', bgOpacity: 0.97, bgPadding: 40 },
    subtitle: { font: 'Amiri', weight: 700, size: 44, color: '#1a2a3a', y: 1320, shadow: false, bg: 'box', bgColor: '#f6eedc', bgOpacity: 0.95, bgPadding: 16, bgRadius: 6 },
    frame: { style: 'islamic', color: '#1f6a6a', width: 5, margin: 26 },
  },
  {
    id: 'v26-memphis', category: 'kids', name: 'ألوان مرحة', sample: 'لنتعلّم معاً',
    paletteId: 'sunny', background: { scene: 'pMemphis', dim: 0 },
    title: { font: 'Playpen Sans Arabic', weight: 700, size: 140, color: '#ffffff', effect: 'retro', color2: '#ff5a5f', y: 520, shadow: false },
    subtitle: { font: 'Playpen Sans Arabic', weight: 400, size: 42, color: '#111111', y: 1330, shadow: false },
  },
  {
    id: 'v26-kufi', category: 'essay', name: 'الكوفي المربّع', sample: 'أصول الحكمة',
    paletteId: 'jade', background: { scene: 'pKufi', dim: 0.35 },
    title: { font: 'Cairo Play', weight: 900, size: 140, color: '#f0dfb5', effect: 'gold', y: 560, shadow: true, bg: 'fade', bgColor: '#0d1414', bgOpacity: 0.9, bgPadding: 30 },
    subtitle: { font: 'Cairo Play', weight: 400, size: 42, color: '#d4af6a', y: 1330 },
  },
  {
    id: 'v26-autumn', category: 'poetry', name: 'خريف', sample: 'أوراق متساقطة',
    paletteId: 'copper', background: { scene: 'autumnForest', dim: 0.1 },
    title: { font: 'Aref Ruqaa Ink', weight: 700, size: 140, color: '#fff0d8', effect: 'embossed', y: 160, shadow: true },
    subtitle: { font: 'Zain', weight: 400, size: 44, color: '#ffe0b8', y: 1350 },
    layers: { grain: 0.2 },
  },
  {
    id: 'v26-road', category: 'selfdev', name: 'الطريق', sample: 'الرحلة أهم من الوصول',
    paletteId: 'sand-light', background: { scene: 'desertRoad', dim: 0 },
    title: { font: 'Zain', weight: 900, size: 150, color: '#1a1206', effect: 'none', y: 150, shadow: false },
    subtitle: { font: 'Zain', weight: 700, size: 44, color: '#ffffff', y: 1350, bg: 'bars', bgColor: '#1a1206', bgOpacity: 0.9, bgPadding: 14 },
  },
  // ── الإصدار 2.8 ──
  {
    id: 'v28-damascus', category: 'history', name: 'حارات الشام', sample: 'ذاكرة الياسمين',
    paletteId: 'coffee', background: { scene: 'damascusAlley', dim: 0 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 145, color: '#ffe8c0', effect: 'gold', y: 110, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 44, color: '#f0d8b0', y: 1350 },
    layers: { grain: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 'v28-pyramids', category: 'history', name: 'الأهرامات', sample: 'أسرار الفراعنة',
    paletteId: 'desert-dusk', background: { scene: 'pyramids', dim: 0 },
    title: { font: 'Reem Kufi', weight: 700, size: 150, color: '#ffe6b8', effect: 'bronze', y: 300, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 42, color: '#ffd9a0', y: 1350 },
    layers: { stars: 0.2, grain: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 'v28-neon', category: 'novel', name: 'مدينة النيون', sample: 'منتصف الليل',
    paletteId: 'neon-violet', background: { scene: 'neonCity', dim: 0 },
    title: { font: 'Changa', weight: 800, size: 150, color: '#ffffff', effect: 'neon', glowColor: '#ff3cc8', y: 140, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 400, size: 40, color: '#9fe8ff', y: 1350 },
    layers: { rain: 0.3, grain: 0.15 },
    textAboveLayers: true,
  },
  {
    id: 'v28-castle', category: 'novel', name: 'القلعة', sample: 'حارس القلعة',
    paletteId: 'twilight', background: { scene: 'castle', dim: 0 },
    title: { font: 'El Messiri', weight: 700, size: 125, color: '#fff0dc', effect: 'silver', y: 90, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 42, color: '#ffe0c8', y: 1350 },
    frame: { style: 'double', color: '#e8d0b0', width: 3, margin: 36, opacity: 0.8 },
    textAboveLayers: true,
  },
  {
    id: 'v28-air', category: 'security', name: 'سلاح الجو', sample: 'معركة السماء',
    paletteId: 'steel-blue', background: { scene: 'warplanes', dim: 0 },
    title: { font: 'Noto Kufi Arabic', weight: 900, size: 140, color: '#ffffff', effect: 'chrome', y: 110, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 40, color: '#14181f', y: 1360, shadow: false },
    frame: { style: 'tactical', color: '#14181f', width: 3, margin: 34, opacity: 0.7 },
  },
  {
    id: 'v28-arches', category: 'selfdev', name: 'أقواس ملوّنة', sample: 'أبواب الفرص',
    paletteId: 'paper-cream', background: { scene: 'pArches', dim: 0 },
    title: { font: 'Zain', weight: 900, size: 140, color: '#1a1206', effect: 'none', y: 560, shadow: false, bg: 'box', bgColor: '#f4ecdc', bgOpacity: 0.96, bgPadding: 26, bgRadius: 8 },
    subtitle: { font: 'Zain', weight: 700, size: 42, color: '#1a1206', y: 1340, shadow: false, bg: 'box', bgColor: '#f4ecdc', bgOpacity: 0.95, bgPadding: 14, bgRadius: 6 },
  },
  // ── الإصدار 2.9: أكاديمي وصحافة ──
  {
    id: 'v29-manuscript', category: 'religious', name: 'المخطوطة', sample: 'تحقيق المخطوطات',
    paletteId: 'paper-cream', background: { scene: 'manuscript', dim: 0.1 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 135, color: '#7a1c1c', effect: 'none', y: 560, shadow: false, bg: 'plaque', bgColor: '#efe0b8', bgStroke: '#7a1c1c', bgOpacity: 0.97, bgPadding: 40 },
    subtitle: { font: 'Amiri', weight: 700, size: 44, color: '#3a2410', y: 1320, shadow: false },
  },
  {
    id: 'v29-chalk', category: 'research', name: 'السبّورة', sample: 'مدخل إلى الفيزياء',
    paletteId: 'pine', background: { scene: 'chalkboard', dim: 0.2 },
    title: { font: 'Marhey', weight: 700, size: 140, color: '#f4f4ea', effect: 'none', y: 540, shadow: false, bg: 'fade', bgColor: '#132a1f', bgOpacity: 0.9, bgPadding: 30 },
    subtitle: { font: 'Tajawal', weight: 500, size: 42, color: '#e8e8dc', y: 1330 },
  },
  {
    id: 'v29-typewriter', category: 'essay', name: 'الآلة الكاتبة', sample: 'مذكرات كاتب',
    paletteId: 'coffee', background: { scene: 'typewriter', dim: 0 },
    title: { font: 'Markazi Text', weight: 700, size: 80, color: '#1e1812', effect: 'none', y: 110, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#e6d6b8', y: 1360 },
    layers: { grain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 'v29-grad', category: 'research', name: 'رسالة جامعية', sample: 'رسالة ماجستير',
    paletteId: 'royal-navy', background: { scene: 'graduation', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 130, color: '#f0dfb5', effect: 'gold', y: 140, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#e6d6b0', y: 1300, bg: 'ornament', bgColor: '#0d1a33', bgStroke: '#d4af6a', bgOpacity: 0.9, bgPadding: 20 },
    frame: { style: 'double', color: '#d4af6a', width: 4, margin: 34 },
  },

  // ── الإصدار 3.0: رسمية كلاسيكية، أمني وعسكري، هادئة ──
  {
    id: 'f-navy', category: 'formal', name: 'كحلي رسمي', sample: 'التقرير السنوي',
    paletteId: 'royal-navy',
    title: { font: 'Amiri', weight: 700, size: 125, color: '#f0dfb5', effect: 'gold', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#d8c8a0', y: 1300 },
    frame: { style: 'double', color: '#d4af6a', width: 4, margin: 46 },
    shapes: [{ kind: 'starDivider', x: 500, y: 470, width: 460, height: 50, fill: '#d4af6a', stroke: '#d4af6a' }, { kind: 'starDivider', x: 500, y: 900, width: 460, height: 50, fill: '#d4af6a', stroke: '#d4af6a' }],
    textAboveLayers: true,
  },
  {
    id: 'f-burgundy', category: 'formal', name: 'عنّابي ملكي', sample: 'الأعمال الكاملة',
    paletteId: 'burgundy', background: { scene: 'leather', dim: 0.25 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 140, color: '#f6e2b0', effect: 'goldFoil', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 700, size: 44, color: '#e8d0a0', y: 1300 },
    frame: { style: 'gold', color: '#d4af6a', width: 5, margin: 40 },
    shapes: [{ kind: 'corner', x: 150, y: 150, width: 130, height: 130, fill: '#d4af6a', stroke: '#d4af6a', rotation: 0 }, { kind: 'corner', x: 850, y: 150, width: 130, height: 130, fill: '#d4af6a', stroke: '#d4af6a', rotation: 90 }, { kind: 'corner', x: 850, y: 1350, width: 130, height: 130, fill: '#d4af6a', stroke: '#d4af6a', rotation: 180 }, { kind: 'corner', x: 150, y: 1350, width: 130, height: 130, fill: '#d4af6a', stroke: '#d4af6a', rotation: 270 }],
    textAboveLayers: true,
  },
  {
    id: 'f-green', category: 'formal', name: 'أخضر رسمي', sample: 'النظام الداخلي',
    paletteId: 'emerald-night',
    title: { font: 'Reem Kufi', weight: 700, size: 125, color: '#f2e6c8', effect: 'embossed', y: 540, shadow: true },
    subtitle: { font: 'Tajawal', weight: 500, size: 40, color: '#cfe6d8', y: 1320 },
    frame: { style: 'line', color: '#d4af6a', width: 3, margin: 50 },
    shapes: [{ kind: 'seal', x: 500, y: 330, width: 170, height: 170, fill: '#d4af6a', stroke: '#d4af6a', opacity: 0.9 }, { kind: 'line', x: 500, y: 880, width: 420, height: 20, stroke: '#d4af6a', strokeWidth: 3 }],
    textAboveLayers: true,
  },
  {
    id: 'f-ivory', category: 'formal', name: 'عاجي كلاسيكي', sample: 'مبادئ القانون',
    paletteId: 'ivory',
    title: { font: 'Amiri', weight: 700, size: 125, color: '#1e2a3a', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#3a3a3a', y: 1300, shadow: false },
    frame: { style: 'double', color: '#7a1c1c', width: 4, margin: 46 },
    shapes: [{ kind: 'divider', x: 500, y: 470, width: 420, height: 40, fill: '#7a1c1c', stroke: '#7a1c1c' }, { kind: 'divider', x: 500, y: 880, width: 420, height: 40, fill: '#7a1c1c', stroke: '#7a1c1c' }],
    textAboveLayers: true,
  },
  {
    id: 'f-report', category: 'formal', name: 'تقرير رسمي', sample: 'تقرير الأداء',
    paletteId: 'slate',
    title: { font: 'IBM Plex Sans Arabic', weight: 700, size: 120, color: '#ffffff', effect: 'none', y: 600, shadow: false },
    subtitle: { font: 'IBM Plex Sans Arabic', weight: 400, size: 40, color: '#c8d0d8', y: 1320 },
    shapes: [{ kind: 'rect', x: 500, y: 470, width: 1000, height: 10, fill: '#d4af6a' }, { kind: 'rect', x: 70, y: 750, width: 14, height: 1500, fill: '#d4af6a', behind: true }],
    textAboveLayers: true,
  },
  {
    id: 'f-legal', category: 'formal', name: 'مجلد قانوني', sample: 'المجموعة التشريعية',
    paletteId: 'coffee', background: { scene: 'leather', dim: 0.25 },
    title: { font: 'El Messiri', weight: 700, size: 120, color: '#f2d89a', effect: 'gold', y: 520, shadow: true },
    subtitle: { font: 'El Messiri', weight: 400, size: 42, color: '#e6caa0', y: 1330 },
    frame: { style: 'deco', color: '#d4af6a', width: 4, margin: 40 },
    shapes: [{ kind: 'rect', x: 500, y: 300, width: 1000, height: 6, fill: '#d4af6a' }, { kind: 'rect', x: 500, y: 1200, width: 1000, height: 6, fill: '#d4af6a' }],
    textAboveLayers: true,
  },
  {
    id: 'f-academic', category: 'formal', name: 'كتاب أكاديمي', sample: 'مقدمة في الاقتصاد',
    paletteId: 'ink-blue',
    title: { font: 'Markazi Text', weight: 700, size: 130, color: '#ffffff', effect: 'none', y: 300, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 400, size: 40, color: '#d6e2ff', y: 1330 },
    shapes: [{ kind: 'rect', x: 500, y: 1050, width: 1000, height: 520, fill: '#f4efe4', behind: true }, { kind: 'openBook', x: 500, y: 1050, width: 220, height: 150, fill: '#203f7a', stroke: '#203f7a' }],
    textAboveLayers: true,
  },
  {
    id: 'f-thesis', category: 'formal', name: 'رسالة جامعية', sample: 'أطروحة دكتوراه',
    paletteId: 'ivory',
    title: { font: 'Amiri', weight: 700, size: 110, color: '#0a1a33', effect: 'none', y: 600, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#2a2a2a', y: 1250, shadow: false },
    frame: { style: 'line', color: '#0a1a33', width: 3, margin: 60 },
    shapes: [{ kind: 'starDivider', x: 500, y: 480, width: 420, height: 50, fill: '#0a1a33', stroke: '#0a1a33' }, { kind: 'starDivider', x: 500, y: 860, width: 420, height: 50, fill: '#0a1a33', stroke: '#0a1a33' }],
    textAboveLayers: true,
  },
  {
    id: 'f-islamic', category: 'formal', name: 'إسلامي رسمي', sample: 'الفتاوى المعاصرة',
    paletteId: 'jade', background: { scene: 'arabesque', dim: 0.25 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 135, color: '#f6e6b8', effect: 'gold', y: 560, shadow: true, bg: 'plaque', bgColor: '#06241c', bgStroke: '#d4af6a', bgOpacity: 0.95, bgPadding: 40 },
    subtitle: { font: 'Amiri', weight: 700, size: 44, color: '#f0dfb5', y: 1310 },
    frame: { style: 'islamic', color: '#d4af6a', width: 5, margin: 26 },
    textAboveLayers: true,
  },
  {
    id: 'f-black-gold', category: 'formal', name: 'أسود وذهبي', sample: 'كتاب الحكمة',
    paletteId: 'charcoal-gold', background: { scene: 'marble', dim: 0.25 },
    title: { font: 'El Messiri', weight: 700, size: 130, color: '#f0dfb5', effect: 'gold', y: 580, shadow: true },
    subtitle: { font: 'El Messiri', weight: 400, size: 40, color: '#d4af6a', y: 1320 },
    frame: { style: 'gold', color: '#d4af6a', width: 4, margin: 50 },
    shapes: [{ kind: 'flourish', x: 500, y: 480, width: 420, height: 60, fill: '#d4af6a', stroke: '#d4af6a' }, { kind: 'flourish', x: 500, y: 900, width: 420, height: 60, fill: '#d4af6a', stroke: '#d4af6a', rotation: 180 }],
    textAboveLayers: true,
  },
  {
    id: 'f-cream-red', category: 'formal', name: 'كريمي وأحمر', sample: 'دليل الإجراءات',
    paletteId: 'paper-cream',
    title: { font: 'Noto Kufi Arabic', weight: 800, size: 115, color: '#7a1c1c', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Tajawal', weight: 500, size: 40, color: '#3a3a3a', y: 1320, shadow: false },
    frame: { style: 'inset', color: '#7a1c1c', width: 4, margin: 50 },
    shapes: [{ kind: 'rect', x: 500, y: 450, width: 300, height: 8, fill: '#7a1c1c' }],
    textAboveLayers: true,
  },
  {
    id: 'f-official-seal', category: 'formal', name: 'وثيقة رسمية', sample: 'اللائحة التنفيذية',
    paletteId: 'sand-light', background: { scene: 'oldPaper', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 120, color: '#2a1a0a', effect: 'none', y: 500, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#3a2a1a', y: 1240, shadow: false },
    frame: { style: 'double', color: '#5a3a18', width: 4, margin: 44 },
    shapes: [{ kind: 'seal', x: 500, y: 1000, width: 200, height: 200, fill: '#7a1c1c', stroke: '#7a1c1c', opacity: 0.85 }],
    textAboveLayers: true,
  },
  {
    id: 'f-blue-white', category: 'formal', name: 'أزرق وأبيض', sample: 'الخطة الاستراتيجية',
    paletteId: 'ice-light',
    title: { font: 'Cairo', weight: 800, size: 120, color: '#0a2a5a', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Cairo', weight: 400, size: 40, color: '#2a4a7a', y: 1330, shadow: false },
    shapes: [{ kind: 'rect', x: 500, y: 60, width: 1000, height: 120, fill: '#0a2a5a' }, { kind: 'rect', x: 500, y: 1440, width: 1000, height: 120, fill: '#0a2a5a' }, { kind: 'rect', x: 500, y: 470, width: 260, height: 8, fill: '#c9a04a' }],
    textAboveLayers: true,
  },
  {
    id: 'f-octagon', category: 'formal', name: 'الإطار الثماني', sample: 'مختارات أدبية',
    paletteId: 'night-dunes',
    title: { font: 'Aref Ruqaa', weight: 700, size: 125, color: '#f2dcae', effect: 'embossed', y: 600, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#e0c89a', y: 1320 },
    shapes: [{ kind: 'octagonFrame', x: 500, y: 720, width: 760, height: 760, stroke: '#d4af6a', strokeWidth: 4 }],
    textAboveLayers: true,
  },
  // ── الإصدار 3.2: قوالب رسمية كلاسيكية على الخلفيات الجديدة ──
  {
    id: 'c32-navy-cloth', category: 'formal', name: 'تجليد كحلي', sample: 'أصول الفقه',
    paletteId: 'royal-navy', background: { scene: 'clothNavy', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 125, color: '#eadcb8', effect: 'gold', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#cfc4a8', y: 1290 },
    shapes: [{ kind: 'starDivider', x: 500, y: 470, width: 420, height: 46, fill: '#cfb27a', stroke: '#cfb27a' }, { kind: 'starDivider', x: 500, y: 890, width: 420, height: 46, fill: '#cfb27a', stroke: '#cfb27a' }],
    textAboveLayers: true,
  },
  {
    id: 'c32-burgundy-cloth', category: 'formal', name: 'تجليد عنّابي', sample: 'ديوان العرب',
    paletteId: 'burgundy', background: { scene: 'clothBurgundy', dim: 0 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 135, color: '#f4dea8', effect: 'goldFoil', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 700, size: 44, color: '#efd9a8', y: 1280 },
    shapes: [{ kind: 'divider', x: 500, y: 470, width: 400, height: 40, fill: '#cfa65a', stroke: '#cfa65a' }, { kind: 'divider', x: 500, y: 900, width: 400, height: 40, fill: '#cfa65a', stroke: '#cfa65a' }],
    textAboveLayers: true,
  },
  {
    id: 'c32-green-cloth', category: 'formal', name: 'تجليد أخضر', sample: 'تاريخ الأمم',
    paletteId: 'emerald-night', background: { scene: 'clothGreen', dim: 0 },
    title: { font: 'El Messiri', weight: 700, size: 125, color: '#f0dcae', effect: 'gold', y: 560, shadow: true },
    subtitle: { font: 'El Messiri', weight: 400, size: 42, color: '#e2d4ae', y: 1230 },
    shapes: [{ kind: 'seal', x: 500, y: 360, width: 150, height: 150, fill: '#c9a45c', stroke: '#c9a45c', opacity: 0.9 }],
    textAboveLayers: true,
  },
  {
    id: 'c32-leather', category: 'formal', name: 'جلد مذهّب', sample: 'كنوز التراث',
    paletteId: 'coffee', background: { scene: 'leatherGilt', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 130, color: '#f6e2b0', effect: 'goldFoil', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 700, size: 44, color: '#ead2a0', y: 1270 },
    shapes: [{ kind: 'starDivider', x: 500, y: 900, width: 380, height: 46, fill: '#d2aa5e', stroke: '#d2aa5e' }],
    textAboveLayers: true,
  },
  {
    id: 'c32-ebru', category: 'formal', name: 'ورق مجزّع', sample: 'رسائل الأدباء',
    paletteId: 'paper-cream', background: { scene: 'ebru', dim: 0.12 },
    title: { font: 'Amiri', weight: 700, size: 115, color: '#1c2440', effect: 'none', y: 580, shadow: false, bg: 'plaque', bgColor: '#f3ead6', bgStroke: '#7a5a20', bgOpacity: 0.97, bgPadding: 40 },
    subtitle: { font: 'Amiri', weight: 700, size: 40, color: '#1c2440', y: 1290, shadow: false, bg: 'box', bgColor: '#f3ead6', bgOpacity: 0.95, bgPadding: 18, bgRadius: 4 },
    textAboveLayers: true,
  },
  {
    id: 'c32-damask', category: 'formal', name: 'داماسك', sample: 'قصائد مختارة',
    paletteId: 'wine', background: { scene: 'damask', dim: 0.1 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 140, color: '#f2d9a0', effect: 'gold', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 44, color: '#ecd0b0', y: 1290 },
    frame: { style: 'double', color: '#d4af6a', width: 4, margin: 44 },
    textAboveLayers: true,
  },
  {
    id: 'c32-guilloche', category: 'formal', name: 'نقش الشهادات', sample: 'دليل الموظف',
    paletteId: 'mint-light', background: { scene: 'guilloche', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 115, color: '#123d30', effect: 'none', y: 600, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#2a4a3e', y: 1130, shadow: false },
    textAboveLayers: true,
  },
  {
    id: 'c32-certificate', category: 'formal', name: 'إطار شهادة', sample: 'وثيقة التأسيس',
    paletteId: 'paper-cream', background: { scene: 'certificate', dim: 0 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 125, color: '#5a3a10', effect: 'none', y: 500, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#4a3a20', y: 1210, shadow: false },
    shapes: [{ kind: 'starDivider', x: 500, y: 420, width: 400, height: 46, fill: '#8a6a2a', stroke: '#8a6a2a' }, { kind: 'starDivider', x: 500, y: 800, width: 400, height: 46, fill: '#8a6a2a', stroke: '#8a6a2a' }, { kind: 'seal', x: 500, y: 1020, width: 150, height: 150, fill: '#8a6a2a', stroke: '#8a6a2a', opacity: 0.85 }],
    textAboveLayers: true,
  },
  {
    id: 'c32-pinstripe', category: 'formal', name: 'قماش مقلّم', sample: 'الإدارة التنفيذية',
    paletteId: 'gunmetal', background: { scene: 'pinstripe', dim: 0.1 },
    title: { font: 'IBM Plex Sans Arabic', weight: 700, size: 115, color: '#ffffff', effect: 'none', y: 580, shadow: true },
    subtitle: { font: 'IBM Plex Sans Arabic', weight: 400, size: 40, color: '#c8ccd2', y: 1300 },
    shapes: [{ kind: 'rect', x: 500, y: 490, width: 260, height: 6, fill: '#c9a45c' }],
    textAboveLayers: true,
  },
  {
    id: 'c32-tweed', category: 'formal', name: 'تويد صوفي', sample: 'مذكرات رحالة',
    paletteId: 'mocha', background: { scene: 'tweed', dim: 0 },
    title: { font: 'Markazi Text', weight: 700, size: 120, color: '#f3e8d2', effect: 'none', y: 580, shadow: false, bg: 'plaque', bgColor: '#2a2018', bgStroke: '#c9a45c', bgOpacity: 0.93, bgPadding: 36 },
    subtitle: { font: 'Markazi Text', weight: 400, size: 42, color: '#efe2c8', y: 1300, shadow: false, bg: 'box', bgColor: '#2a2018', bgOpacity: 0.88, bgPadding: 16, bgRadius: 4 },
    textAboveLayers: true,
  },
  {
    id: 'c32-mahogany', category: 'formal', name: 'خشب ماهوجني', sample: 'سجل العائلة',
    paletteId: 'burnt-clay', background: { scene: 'mahogany', dim: 0 },
    title: { font: 'El Messiri', weight: 700, size: 120, color: '#f2d89a', effect: 'gold', y: 600, shadow: true },
    subtitle: { font: 'El Messiri', weight: 400, size: 42, color: '#ead2a8', y: 1240 },
    shapes: [{ kind: 'divider', x: 500, y: 510, width: 380, height: 40, fill: '#d4af6a', stroke: '#d4af6a' }],
    textAboveLayers: true,
  },
  {
    id: 'c32-moire', category: 'formal', name: 'حرير مموّج', sample: 'خطب ومحاضرات',
    paletteId: 'steel-mist', background: { scene: 'moire', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 125, color: '#e8eef8', effect: 'silver', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#d8dee8', y: 1290 },
    shapes: [{ kind: 'starDivider', x: 500, y: 470, width: 420, height: 46, fill: '#c8d0dc', stroke: '#c8d0dc' }, { kind: 'starDivider', x: 500, y: 890, width: 420, height: 46, fill: '#c8d0dc', stroke: '#c8d0dc' }],
    textAboveLayers: true,
  },
  {
    id: 'c32-laid', category: 'formal', name: 'ورق فاخر', sample: 'مقالات في الفكر',
    paletteId: 'ivory', background: { scene: 'laidPaper', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 120, color: '#1e2a3a', effect: 'none', y: 520, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#3a3a3a', y: 1270, shadow: false },
    frame: { style: 'line', color: '#1e2a3a', width: 2, margin: 70 },
    shapes: [{ kind: 'divider', x: 500, y: 440, width: 380, height: 36, fill: '#1e2a3a', stroke: '#1e2a3a' }, { kind: 'divider', x: 500, y: 820, width: 380, height: 36, fill: '#1e2a3a', stroke: '#1e2a3a' }],
    textAboveLayers: true,
  },
  {
    id: 'c32-wax', category: 'formal', name: 'ختم شمعي', sample: 'العهد والميثاق',
    paletteId: 'paper-cream', background: { scene: 'waxSeal', dim: 0 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 130, color: '#3a1010', effect: 'none', y: 360, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#3a2a20', y: 780, shadow: false },
    shapes: [{ kind: 'divider', x: 500, y: 700, width: 360, height: 36, fill: '#7a1c1c', stroke: '#7a1c1c' }],
    textAboveLayers: true,
  },
  {
    id: 'c32-acanthus', category: 'formal', name: 'زخرفة نباتية', sample: 'روائع الأدب',
    paletteId: 'pine', background: { scene: 'acanthus', dim: 0 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 130, color: '#f0d9a0', effect: 'gold', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#e0c890', y: 1000 },
    textAboveLayers: true,
  },
  {
    id: 'c32-bands', category: 'formal', name: 'أشرطة كلاسيكية', sample: 'كلاسيكيات الرواية',
    paletteId: 'paper-cream', background: { scene: 'classicBands', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 115, color: '#3a0d10', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Amiri', weight: 700, size: 42, color: '#f3e6cf', y: 1280, shadow: false },
    textAboveLayers: true,
  },
  {
    id: 'c32-navy-gold', category: 'formal', name: 'كحلي وخطوط ذهبية', sample: 'التقرير السنوي',
    paletteId: 'royal-navy', background: { scene: 'navyGoldRule', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 125, color: '#f0dfb5', effect: 'gold', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#d8c8a0', y: 1240 },
    textAboveLayers: true,
  },
  {
    id: 'c32-stone', category: 'formal', name: 'حجر منقوش', sample: 'نقوش الحضارة',
    paletteId: 'sand-light', background: { scene: 'stoneEngraved', dim: 0 },
    title: { font: 'Amiri', weight: 700, size: 95, color: '#3a342a', effect: 'engraved', y: 580, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#4a4236', y: 1220, shadow: false },
    textAboveLayers: true,
  },

  {
    id: 's-topsecret', category: 'security', name: 'سري للغاية', sample: 'تقرير استخباراتي',
    paletteId: 'slate', background: { scene: 'dossier', dim: 0.25 },
    title: { font: 'Changa', weight: 800, size: 130, color: '#ffffff', effect: 'none', y: 500, shadow: false, bg: 'box', bgColor: '#1a1a1a', bgOpacity: 0.92, bgPadding: 28, bgRadius: 2 },
    subtitle: { font: 'Cairo', weight: 800, size: 44, color: '#b31414', y: 1320, shadow: false, bg: 'stamp', bgColor: '#c9a66b', bgStroke: '#b31414', bgOpacity: 0.9, bgPadding: 26 },
    frame: { style: 'classified', color: '#b31414', color2: '#f5efe2', width: 6, margin: 0 },
    layers: { grain: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 's-command', category: 'security', name: 'مركز القيادة', sample: 'غرفة العمليات',
    paletteId: 'midnight-teal', background: { scene: 'hud', dim: 0 },
    title: { font: 'Alexandria', weight: 900, size: 135, color: '#e8fbff', effect: 'chrome', y: 150, shadow: true },
    subtitle: { font: 'Readex Pro', weight: 500, size: 38, color: '#7fdcff', y: 1350 },
    frame: { style: 'tactical', color: '#7fdcff', width: 3, margin: 40 },
    layers: { scanlines: 0.12 },
    textAboveLayers: true,
  },
  {
    id: 's-border', category: 'security', name: 'حرس الحدود', sample: 'خطوط التماس',
    paletteId: 'army-olive', background: { scene: 'barbedWire', dim: 0.25 },
    title: { font: 'Lalezar', weight: 400, size: 160, color: '#f2ecd2', effect: 'embossed', y: 500, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#e8e2cc', y: 1340 },
    frame: { style: 'hazard', color: '#e8c21a', color2: '#111111', width: 6, margin: 0 },
    layers: { grain: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 's-cyberwar', category: 'security', name: 'الحرب الإلكترونية', sample: 'الأمن السيبراني',
    paletteId: 'cyber-green', background: { scene: 'terminal', dim: 0 },
    title: { font: 'Handjet', weight: 700, size: 150, color: '#eafff2', effect: 'neon', glowColor: '#3aff9a', y: 560, shadow: false },
    subtitle: { font: 'Readex Pro', weight: 500, size: 38, color: '#3cff9a', y: 1340 },
    frame: { style: 'corners', color: '#3cff9a', width: 4, margin: 40 },
    textAboveLayers: true,
  },
  {
    id: 's-airdefense', category: 'security', name: 'الدفاع الجوي', sample: 'درع السماء',
    paletteId: 'steel-mist', background: { scene: 'searchlights', dim: 0 },
    title: { font: 'Noto Kufi Arabic', weight: 900, size: 140, color: '#eaf2ff', effect: 'silver', y: 140, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 40, color: '#cfd8e6', y: 1360 },
    layers: { grain: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 's-recon', category: 'security', name: 'الاستطلاع', sample: 'عين الصقر',
    paletteId: 'army-olive', background: { scene: 'scope', dim: 0 },
    title: { font: 'Changa', weight: 800, size: 135, color: '#e9f2d8', effect: 'none', y: 90, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 40, color: '#d8e0c8', y: 1380 },
    layers: { grain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 's-armor', category: 'security', name: 'سلاح المدرّعات', sample: 'الفرقة المدرعة',
    paletteId: 'rust', background: { scene: 'tanks', dim: 0 },
    title: { font: 'Lalezar', weight: 400, size: 165, color: '#ffe6c8', effect: 'bronze', y: 150, shadow: true },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#ffd8b0', y: 1360 },
    frame: { style: 'line', color: '#ffd8b0', width: 3, margin: 36, opacity: 0.7 },
    layers: { embers: 0.3, grain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 's-special', category: 'security', name: 'الوحدة الخاصة', sample: 'نخبة النخبة',
    paletteId: 'gunmetal', background: { scene: 'camoDigital', dim: 0.25 },
    title: { font: 'Blaka', weight: 400, size: 170, color: '#f0f0e8', effect: 'engraved', y: 560, shadow: true, bg: 'tag', bgColor: '#3a3f30', bgOpacity: 0.95, bgPadding: 30 },
    subtitle: { font: 'Cairo', weight: 800, size: 42, color: '#f0f0e8', y: 1330, bg: 'bars', bgColor: '#1c1f14', bgOpacity: 0.9, bgPadding: 14 },
    frame: { style: 'tactical', color: '#e9e4cf', width: 3, margin: 34, opacity: 0.8 },
    layers: { grain: 0.3 },
    textAboveLayers: true,
  },
  {
    id: 's-intel', category: 'security', name: 'الاستخبارات', sample: 'ملفات مفتوحة',
    paletteId: 'ink-night', background: { scene: 'evidenceBoard', dim: 0.25 },
    title: { font: 'Noto Kufi Arabic', weight: 900, size: 130, color: '#ffffff', effect: 'none', y: 560, shadow: false, bg: 'bars', bgColor: '#111111', bgOpacity: 0.9, bgPadding: 20 },
    subtitle: { font: 'Cairo', weight: 700, size: 42, color: '#ffffff', y: 1330, bg: 'bars', bgColor: '#b31414', bgOpacity: 0.95, bgPadding: 14 },
    textAboveLayers: true,
  },
  {
    id: 's-navy', category: 'security', name: 'القوات البحرية', sample: 'حرّاس البحر',
    paletteId: 'deep-sea', background: { scene: 'lighthouse', dim: 0 },
    title: { font: 'Alexandria', weight: 900, size: 140, color: '#eaf6ff', effect: 'chrome', y: 980, shadow: true },
    subtitle: { font: 'Alexandria', weight: 400, size: 40, color: '#cfe6ff', y: 1360 },
    frame: { style: 'double', color: '#cfe6ff', width: 3, margin: 36, opacity: 0.7 },
    layers: { rain: 0.25 },
    textAboveLayers: true,
  },
  {
    id: 's-strategy', category: 'security', name: 'الاستراتيجية العسكرية', sample: 'فن الحرب',
    paletteId: 'military-olive', background: { scene: 'tacticalMap', dim: 0.25 },
    title: { font: 'Reem Kufi', weight: 700, size: 140, color: '#f2ecd2', effect: 'gold', y: 560, shadow: true, bg: 'fade', bgColor: '#0e130c', bgOpacity: 0.85, bgPadding: 28 },
    subtitle: { font: 'Amiri', weight: 700, size: 44, color: '#e6dcb8', y: 1330 },
    frame: { style: 'gold', color: '#d4af6a', width: 4, margin: 40 },
    textAboveLayers: true,
  },
  {
    id: 'c-sage', category: 'calm', name: 'مريمية', sample: 'دفتر الأفكار',
    paletteId: 'sage-light',
    title: { font: 'Tajawal', weight: 700, size: 110, color: '#2f3d2a', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Tajawal', weight: 400, size: 38, color: '#4a5a44', y: 1340, shadow: false },
    frame: { style: 'line', color: '#4a5a44', width: 2, margin: 60, opacity: 0.6 },
    textAboveLayers: true,
  },
  {
    id: 'c-lavender', category: 'calm', name: 'خزامى', sample: 'همسات',
    paletteId: 'lavender-light', background: { scene: 'watercolor', dim: 0 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 125, color: '#3a2a5a', effect: 'none', y: 520, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#4a3a6a', y: 1340, shadow: false },
    shapes: [{ kind: 'flourish', x: 500, y: 440, width: 320, height: 50, fill: '#6a5a8a', stroke: '#6a5a8a', opacity: 0.7 }],
    textAboveLayers: true,
  },
  {
    id: 'c-sand', category: 'calm', name: 'رملي هادئ', sample: 'تأملات',
    paletteId: 'sand-light',
    title: { font: 'Amiri', weight: 700, size: 120, color: '#3a2a14', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#5a4628', y: 1340, shadow: false },
    shapes: [{ kind: 'line', x: 500, y: 470, width: 200, height: 20, stroke: '#8a6a3a', strokeWidth: 3 }, { kind: 'line', x: 500, y: 880, width: 200, height: 20, stroke: '#8a6a3a', strokeWidth: 3 }],
    textAboveLayers: true,
  },
  {
    id: 'c-mist', category: 'calm', name: 'ضباب الصباح', sample: 'صباح جديد',
    paletteId: 'ice-light', background: { scene: 'mountainLake', dim: 0 },
    title: { font: 'Alexandria', weight: 400, size: 110, color: '#1a2a3a', effect: 'none', y: 130, shadow: false },
    subtitle: { font: 'Alexandria', weight: 400, size: 36, color: '#e8f2fa', y: 1360, shadow: false },
    textAboveLayers: true,
  },
  {
    id: 'c-paper', category: 'calm', name: 'ورقة بيضاء', sample: 'يوميات',
    paletteId: 'ivory', background: { scene: 'marbleWhite', dim: 0 },
    title: { font: 'Markazi Text', weight: 700, size: 125, color: '#2a2622', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Markazi Text', weight: 400, size: 42, color: '#4a4440', y: 1330, shadow: false },
    frame: { style: 'inset', color: '#b8a888', width: 2, margin: 60 },
    textAboveLayers: true,
  },
  {
    id: 'c-sea', category: 'calm', name: 'موج هادئ', sample: 'على الشاطئ',
    paletteId: 'ice-light', background: { scene: 'paperLayers', dim: 0 },
    title: { font: 'Beiruti', weight: 700, size: 120, color: '#ffffff', effect: 'none', y: 170, shadow: true },
    subtitle: { font: 'Beiruti', weight: 400, size: 40, color: '#0e3a4a', y: 1360, shadow: false },
    textAboveLayers: true,
  },
  {
    id: 'c-clouds', category: 'calm', name: 'غيوم ذهبية', sample: 'سكينة',
    paletteId: 'peach', background: { scene: 'goldenClouds', dim: 0 },
    title: { font: 'Ruwudu', weight: 700, size: 130, color: '#fff8ec', effect: 'cinematic', y: 560, shadow: true },
    subtitle: { font: 'Amiri', weight: 400, size: 42, color: '#fff2e0', y: 1340 },
    textAboveLayers: true,
  },
  {
    id: 'c-mint', category: 'calm', name: 'نعناعي', sample: 'خواطر',
    paletteId: 'mint-light',
    title: { font: 'Zain', weight: 700, size: 125, color: '#1e3a2e', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Zain', weight: 400, size: 40, color: '#2e5a46', y: 1340, shadow: false },
    shapes: [{ kind: 'circle', x: 500, y: 620, width: 640, height: 640, fill: '#ffffff', opacity: 0.55, behind: true }],
    textAboveLayers: true,
  },
  {
    id: 'c-rose', category: 'calm', name: 'وردي ناعم', sample: 'رسائل',
    paletteId: 'rose-light',
    title: { font: 'Aref Ruqaa Ink', weight: 700, size: 125, color: '#5a2030', effect: 'none', y: 560, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#6a3040', y: 1340, shadow: false },
    frame: { style: 'double', color: '#b8707e', width: 2, margin: 56, opacity: 0.7 },
    textAboveLayers: true,
  },
  {
    id: 'c-notebook', category: 'calm', name: 'دفتر مسطّر', sample: 'ملاحظاتي',
    paletteId: 'paper-cream', background: { scene: 'linedNotebook', dim: 0 },
    title: { font: 'Playpen Sans Arabic', weight: 700, size: 110, color: '#1e3a6e', effect: 'none', y: 110, shadow: false },
    subtitle: { font: 'Playpen Sans Arabic', weight: 400, size: 38, color: '#1e3a6e', y: 1370, shadow: false },
    textAboveLayers: true,
  },
  {
    id: 'c-night', category: 'calm', name: 'ليل هادئ', sample: 'قبل النوم',
    paletteId: 'night-violet', background: { scene: 'moonLake', dim: 0 },
    title: { font: 'Aref Ruqaa', weight: 700, size: 130, color: '#f0ecff', effect: 'glow', glowColor: '#b8a8ff', y: 1000, shadow: false },
    subtitle: { font: 'Amiri', weight: 400, size: 40, color: '#d8d0f0', y: 1360 },
    layers: { stars: 0.2 },
    textAboveLayers: true,
  },
  {
    id: 'c-minimal', category: 'calm', name: 'بساطة هادئة', sample: 'العيش ببساطة',
    paletteId: 'ivory',
    title: { font: 'Noto Sans Arabic', weight: 400, size: 105, color: '#2a2a2a', effect: 'none', y: 620, shadow: false },
    subtitle: { font: 'Noto Sans Arabic', weight: 400, size: 34, color: '#6a6a6a', y: 1380, shadow: false },
    shapes: [{ kind: 'rect', x: 500, y: 560, width: 80, height: 6, fill: '#c9a04a' }],
    textAboveLayers: true,
  },
];

const STYLE_RESET = { effect: 'none', bg: 'none', secondColor: '', rotation: 0, letterSpacing: 0, ring: false, ring2: false };

/** تطبيق القالب على المستند مع الاحتفاظ بنص المستخدم وصوره */
function applyTemplateToDoc(doc, tpl) {
  return fitTemplateDoc(doc, buildTemplateDoc(doc, tpl), tpl);
}

// نصوص ثانوية يضيفها القالب (وسم، ناشر، تاريخ): تُخفى عند الانتقال لقالب لا يستخدمها
const TEMPLATE_SLOTS = ['tag', 'publisher', 'date'];

function fitTemplateDoc(prev, next, tpl) {
  const texts = { ...next.texts };
  for (const k of TEMPLATE_SLOTS) {
    if (!texts[k]) continue;
    if (tpl[k]) texts[k] = { ...texts[k], fromTemplate: true };
    else if (prev.texts[k]?.fromTemplate) texts[k] = { ...texts[k], visible: false, fromTemplate: false };
  }
  // العنوان الطويل لا يخرج من أسفل الغلاف: يُرفع حتى يتسع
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
    layers[o.id] = v !== undefined ? { enabled: true, opacity: v } : { ...doc.layers[o.id], enabled: false };
  }
  return {
    ...doc,
    paletteId: tpl.customPalette ? 'custom' : tpl.paletteId,
    frame: tpl.frame ? { ...tpl.frame, fromTemplate: true } : doc.frame?.fromTemplate ? null : doc.frame,
    customPalette: tpl.customPalette || doc.customPalette,
    texts: Object.fromEntries(
      Object.entries(doc.texts).map(([k, t]) => {
        const style = tpl[k];
        if (!style) return [k, k === 'title' || k === 'subtitle' ? { ...t, ...STYLE_RESET } : t];
        const { text, ...rest } = style;
        const base = k === 'title' || k === 'subtitle' ? { ...t, ...STYLE_RESET, x: t.x } : t;
        return [k, { ...base, ...rest, ...(text && k !== 'title' ? { text } : {}) }];
      })
    ),
    shapes: [
      ...(doc.shapes || []).filter((sh) => !sh.fromTemplate),
      ...(tpl.shapes || []).map((sp) => createShape(sp.kind, { ...sp, fromTemplate: true })),
    ],
    background: tpl.background
      ? {
          src: getSceneUrl(tpl.background.scene),
          scene: tpl.background.scene,
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          opacity: 1,
          dim: tpl.background.dim ?? 0.12,
          paletteMix: tpl.background.paletteMix ?? 0,
          blend: tpl.background.blend || 'soft-light',
          hue: tpl.background.hue || 0,
          sat: tpl.background.sat ?? 1,
          bright: tpl.background.bright ?? 1,
          fromTemplate: true,
        }
      : doc.background?.fromTemplate
      ? null
      : doc.background,
    images: tpl.imageStyle
      ? doc.images.map((img) => ({ ...img, ...tpl.imageStyle, backdrop: { ...(img.backdrop || {}), ...(tpl.imageStyle.backdrop || {}) } }))
      : doc.images,
    layers,
    textAboveLayers: !!tpl.textAboveLayers,
    grade: tpl.grade ? { preset: tpl.grade, amount: tpl.gradeAmount ?? 0.6 } : { preset: 'none', amount: doc.grade?.amount ?? 0.6 },
  };
}

/** رسالة خطأ مفهومة بالعربية (انقطاع الشبكة يظهر بالإنجليزية من المتصفح) */
function friendlyError(err) {
  const m = String((err && err.message) || err || '');
  if (/Failed to fetch|NetworkError|Load failed|network|ERR_/i.test(m)) return 'لا يوجد اتصال بالإنترنت أو الخدمة غير متاحة الآن. تحقق من الاتصال وأعد المحاولة';
  return m || 'حدث خطأ غير متوقع';
}

// ===== lib/aiBackground.js =====
// ─────────────────────────────────────────────────────────────
// توليد خلفية من وصف نصي — عبر Pollinations.ai (مجاني، بدون مفتاح)
// ─────────────────────────────────────────────────────────────
// ملاحظات:
// • هذه الميزة الوحيدة التي تتصل بخدمة خارجية (التوليد يحتاج خوادم GPU).
//   إزالة الخلفية ما زالت تتم داخل المتصفح بالكامل.
// • المستوى المجاني محدود بطلب واحد كل ~15 ثانية تقريباً.
// • الوصف بالإنجليزية يعطي نتائج أدق؛ لذلك القوالب السريعة تُرسل وصفاً إنجليزياً.

const AI_STYLE_SUFFIX =
  'cinematic dark moody book cover background art, dramatic lighting, atmospheric, film grain, highly detailed, vertical composition, empty space at top for title, no text, no letters, no watermark';

const AI_PRESETS = [
  { label: 'مدينة مدمّرة تحت المطر ليلاً', prompt: 'ruined destroyed city at night under heavy rain, wet reflective streets, smoke' },
  { label: 'صحراء وقمر', prompt: 'vast desert dunes under a huge full moon, lone traveler silhouette, night' },
  { label: 'مسجد قديم عند الفجر', prompt: 'ancient mosque with minaret at dawn, golden mist, sun rays' },
  { label: 'غابة مظلمة وضباب', prompt: 'dark haunted forest with thick fog, twisted trees, faint light' },
  { label: 'قلعة على جبل', prompt: 'medieval fortress on a mountain cliff, stormy sky, eagles' },
  { label: 'ساحة معركة قديمة', prompt: 'ancient battlefield with banners and dust, horsemen silhouettes, sunset' },
  { label: 'بحر هائج وسفينة', prompt: 'stormy ocean with a lonely old sailing ship, lightning, giant waves' },
  { label: 'مكتبة قديمة', prompt: 'old abandoned library with dusty books, candle light, cobwebs' },
  { label: 'شارع ممطر بأضواء نيون', prompt: 'rainy narrow alley at night with neon lights, lone figure with umbrella, noir' },
  { label: 'فضاء وكواكب', prompt: 'deep space nebula with a giant planet, stars, lone astronaut' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * @returns {Promise<string>} رابط blob: للصورة المولَّدة (آمن للتصدير من الكانفاس)
 */
async function generateAIBackground(prompt, { seed = Math.floor(Math.random() * 1e9), width = 1000, height = 1500, enhanceStyle = true } = {}) {
  const text = (prompt || '').trim();
  if (!text) throw new Error('اكتب وصفاً للخلفية أولاً');
  const full = enhanceStyle ? `${text}, ${AI_STYLE_SUFFIX}` : text;
  const url =
    `https://image.pollinations.ai/prompt/${encodeURIComponent(full)}` +
    `?width=${width}&height=${height}&seed=${seed}&nologo=true`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 150000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.status === 429 && attempt === 0) {
        await sleep(16000); // انتظر حد الاستخدام المجاني ثم أعد المحاولة مرة واحدة
        continue;
      }
      if (!res.ok) throw new Error(res.status === 429 ? 'الخدمة مشغولة — انتظر 15 ثانية وأعد المحاولة' : `فشل التوليد (رمز ${res.status})`);
      const blob = await res.blob();
      if (!blob.type.startsWith('image/')) throw new Error('الخدمة لم تُرجع صورة، أعد المحاولة');
      return URL.createObjectURL(blob);
    } catch (err) {
      if (err.name === 'AbortError') throw new Error('انتهت مهلة التوليد، أعد المحاولة');
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('الخدمة مشغولة — أعد المحاولة بعد قليل');
}

// ===== lib/assetLibrary.js =====
// ─────────────────────────────────────────────────────────────
// مكتبة العناصر المجانية مفتوحة المصدر
// ─────────────────────────────────────────────────────────────
// • الأيقونات: Iconify — أكثر من 200 ألف أيقونة من مجموعات مفتوحة المصدر
//   (Material, Tabler, Phosphor, Game Icons…). تُحوَّل إلى PNG شفاف بأي لون.
// • صور PNG: ويكيميديا كومنز — ملفات PNG بتراخيص حرة (CC / ملكية عامة).
//   بعض التراخيص تتطلب ذكر صاحب العمل؛ يظهر الترخيص والمؤلف على كل صورة.



const ICON_SUGGESTIONS = [
  ['سيف', 'sword'], ['هلال', 'crescent'], ['مسجد', 'mosque'], ['كتاب', 'book'], ['تاج', 'crown'],
  ['جمجمة', 'skull'], ['طائر', 'bird'], ['شجرة', 'tree'], ['نجمة', 'star'], ['ريشة', 'feather'],
  ['درع', 'shield'], ['مفتاح', 'key'], ['عين', 'eye'], ['نار', 'fire'], ['قمر', 'moon'], ['حصان', 'horse'],
];

const PNG_SUGGESTIONS = [
  ['أسد', 'lion'], ['حصان', 'horse'], ['نسر', 'eagle'], ['شجرة', 'tree'], ['قلعة', 'castle'], ['فارس', 'knight'],
  ['سيف', 'sword'], ['ساعة', 'clock'], ['وردة', 'rose'], ['غراب', 'crow'], ['فانوس', 'lantern'], ['ذئب', 'wolf'],
];

/** يحوّل كلمة عربية معروفة إلى ما يقابلها بالإنجليزية (محركات البحث هذه تفهم الإنجليزية) */
function translateQuery(q, table) {
  const t = q.trim();
  const hit = table.find(([ar]) => ar === t);
  return hit ? hit[1] : t;
}

// ───────── Iconify ─────────
async function searchIcons(query, limit = 64) {
  const res = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(query)}&limit=${limit}`);
  if (!res.ok) throw new Error('تعذّر البحث في الأيقونات');
  const json = await res.json();
  return json.icons || [];
}

function iconSvgUrl(name, color = '#d4af6a') {
  const [prefix, icon] = name.split(':');
  return `https://api.iconify.design/${prefix}/${icon}.svg?height=512&color=${encodeURIComponent(color)}`;
}

/** يحوّل الأيقونة إلى PNG شفاف بدقة عالية (حتى تُصدَّر بوضوح) */
async function iconToPngUrl(name, color, size = 1024) {
  const svgText = await (await fetch(iconSvgUrl(name, color))).text();
  const svgUrl = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
  try {
    const img = await loadImage(svgUrl);
    const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(ratio >= 1 ? size : size * ratio);
    canvas.height = Math.round(ratio >= 1 ? size / ratio : size);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    return URL.createObjectURL(blob);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

// ───────── ويكيميديا كومنز ─────────
const stripHtml = (s) => (s || '').replace(/<[^>]*>/g, '').trim();

async function searchCommonsPNG(query, limit = 50, hintTransparent = true) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${query}${hintTransparent ? ' transparent' : ''} filemime:image/png`,
    gsrlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '330',
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`);
  if (!res.ok) throw new Error('تعذّر البحث في ويكيميديا');
  const json = await res.json();
  return Object.values(json.query?.pages || {})
    .map((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii || ii.mime !== 'image/png') return null;
      return {
        id: p.pageid,
        title: p.title.replace(/^File:/, '').replace(/\.png$/i, ''),
        thumb: ii.thumburl || ii.url,
        full: ii.url,
        width: ii.width,
        license: stripHtml(ii.extmetadata?.LicenseShortName?.value) || 'ترخيص حر',
        artist: stripHtml(ii.extmetadata?.Artist?.value).slice(0, 60),
        page: ii.descriptionurl,
      };
    })
    .filter(Boolean);
}

/** يفحص الصورة المصغّرة: هل فيها شفافية حقيقية حول الأطراف؟ (نريد صور PNG مفرّغة فقط) */
function hasTransparency(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const S = 48;
        const c = document.createElement('canvas');
        c.width = S;
        c.height = S;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, S, S);
        const d = ctx.getImageData(0, 0, S, S).data;
        let edge = 0, clear = 0;
        for (let y = 0; y < S; y++) {
          for (let x = 0; x < S; x++) {
            if (x > 3 && x < S - 4 && y > 3 && y < S - 4) continue; // الأطراف فقط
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

/** بحث + إبقاء الصور الشفافة فقط */
async function searchTransparentPNG(query, onProgress) {
  const [a, b] = await Promise.all([
    searchCommonsPNG(query, 50, true),
    searchCommonsPNG(query, 50, false).catch(() => []),
  ]);
  const seen = new Set();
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

/** ينزّل نسخة مناسبة الحجم من الصورة كرابط blob: محلي */
async function fetchCommonsImage(item) {
  const candidates = [];
  if (item.width > 1280 && item.thumb) candidates.push(item.thumb.replace(/\/\d+px-/, '/1280px-'));
  candidates.push(item.full);
  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      return URL.createObjectURL(await res.blob());
    } catch {
      /* جرّب الرابط التالي */
    }
  }
  throw new Error('تعذّر تنزيل الصورة');
}

// ===== lib/project.js =====
// ─────────────────────────────────────────────────────────────
// حفظ المشروع وفتحه لاحقاً (ملف .cover.json يحتوي كل شيء بما فيه الصور)
// ─────────────────────────────────────────────────────────────

const APP_ID = 'cover-studio';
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
  if (!src || src.startsWith('data:')) return src;
  return blobToDataURL(await (await fetch(src)).blob());
}

async function toObjectURL(src) {
  if (!src || !src.startsWith('data:')) return src;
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
  return JSON.stringify({ app: APP_ID, version: VERSION, savedAt: new Date().toISOString(), doc: embedded });
}

/** يقرأ ملف المشروع ويدمجه مع القيم الافتراضية (لتوافق الملفات القديمة) */
async function parseProject(file, defaults) {
  let json;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new Error('الملف ليس مشروع غلاف صالحاً');
  }
  if (json.app !== APP_ID || !json.doc) throw new Error('هذا الملف ليس من استوديو الأغلفة');
  const d = json.doc;
  const merged = {
    ...defaults,
    ...d,
    texts: Object.fromEntries(
      Object.keys(defaults.texts).map((k) => [k, { ...defaults.texts[k], ...(d.texts?.[k] || {}) }])
    ),
    layers: { ...defaults.layers, ...(d.layers || {}) },
    images: d.images || [],
  };
  return mapSources(merged, toObjectURL);
}

function projectFileName(title) {
  const safe = (title || 'غلاف').replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 50) || 'غلاف';
  return `${safe}.cover.json`;
}

// ===== lib/grading.js =====
// ─────────────────────────────────────────────────────────────
// التدرّج اللوني السينمائي (Color Grading) لكامل الغلاف
// طبقات ألوان بأوضاع دمج تُرسم فوق التصميم — مثل LUT مبسّط
// ─────────────────────────────────────────────────────────────

const GRADES = [
  { id: 'none', label: 'بدون', swatch: ['#333', '#333'] },
  { id: 'tealOrange', label: 'سينمائي', swatch: ['#00808a', '#ff8a2a'] },
  { id: 'cold', label: 'بارد', swatch: ['#1b3a6b', '#6aa0ff'] },
  { id: 'warm', label: 'ذهبي دافئ', swatch: ['#5a2e00', '#ffb347'] },
  { id: 'noir', label: 'أبيض وأسود', swatch: ['#111', '#ddd'] },
  { id: 'bleach', label: 'باهت', swatch: ['#6d6a63', '#d8d0c0'] },
  { id: 'crimson', label: 'قرمزي', swatch: ['#3a0008', '#e0102e'] },
  { id: 'emerald', label: 'زمردي', swatch: ['#06321f', '#2fbf8a'] },
  { id: 'sepia', label: 'عتيق', swatch: ['#3b2412', '#c89a5e'] },
];

const DEFAULT_GRADE = { preset: 'none', amount: 0.6 };

function gradeLayers(grade, W, H) {
  const a = grade?.amount ?? 0.6;
  const vertical = (stops) => ({
    fillLinearGradientStartPoint: { x: 0, y: 0 },
    fillLinearGradientEndPoint: { x: 0, y: H },
    fillLinearGradientColorStops: stops,
  });
  switch (grade?.preset) {
    case 'tealOrange':
      return [
        { ...vertical([0, '#00808a', 0.55, '#1b3a4b', 1, '#ff8a2a']), blend: 'soft-light', opacity: a * 0.9 },
        { fill: '#ff9a40', blend: 'overlay', opacity: a * 0.08 },
      ];
    case 'cold':
      return [
        { fill: '#2a6cff', blend: 'soft-light', opacity: a * 0.6 },
        { fill: '#808080', blend: 'saturation', opacity: a * 0.3 },
      ];
    case 'warm':
      return [
        { fill: '#ffb347', blend: 'soft-light', opacity: a * 0.65 },
        { fill: '#5a2e00', blend: 'multiply', opacity: a * 0.12 },
      ];
    case 'noir':
      return [
        { fill: '#808080', blend: 'saturation', opacity: Math.min(1, a * 1.4) },
        { ...vertical([0, '#ffffff', 1, '#000000']), blend: 'soft-light', opacity: a * 0.35 },
      ];
    case 'bleach':
      return [
        { fill: '#808080', blend: 'saturation', opacity: a * 0.6 },
        { fill: '#d8d0c0', blend: 'soft-light', opacity: a * 0.45 },
      ];
    case 'crimson':
      return [
        { fill: '#b0001e', blend: 'soft-light', opacity: a * 0.75 },
        { fill: '#808080', blend: 'saturation', opacity: a * 0.25 },
      ];
    case 'emerald':
      return [{ fill: '#0f8a5f', blend: 'soft-light', opacity: a * 0.75 }];
    case 'sepia':
      return [
        { fill: '#808080', blend: 'saturation', opacity: a * 0.85 },
        { fill: '#c08040', blend: 'soft-light', opacity: a * 0.7 },
      ];
    default:
      return [];
  }
}

// ===== lib/decorShapes.js =====
// ─────────────────────────────────────────────────────────────
// عناصر زخرفية قابلة للتلوين: خطوط وفواصل، إطارات وزوايا، أشكال، زخارف ورموز
// كل شكل يُرسم حول (0,0) داخل صندوق w×h، ثم ctx.fillStrokeShape(shape)
// (يعمل مع سياق Konva ومع سياق Canvas العادي للمعاينات المصغّرة)
// ─────────────────────────────────────────────────────────────


const D_TAU = Math.PI * 2;
const D_K = 0.5522847498;

function dEllipse(ctx, rx, ry, cx = 0, cy = 0) {
  ctx.moveTo(cx + rx, cy);
  ctx.bezierCurveTo(cx + rx, cy + ry * D_K, cx + rx * D_K, cy + ry, cx, cy + ry);
  ctx.bezierCurveTo(cx - rx * D_K, cy + ry, cx - rx, cy + ry * D_K, cx - rx, cy);
  ctx.bezierCurveTo(cx - rx, cy - ry * D_K, cx - rx * D_K, cy - ry, cx, cy - ry);
  ctx.bezierCurveTo(cx + rx * D_K, cy - ry, cx + rx, cy - ry * D_K, cx + rx, cy);
}

function dPoly(ctx, pts) {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function dStarPts(n, R, r, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const rr = i % 2 ? r : R;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return pts;
}

function dRoundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function dSeeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHAPE_CATEGORIES = [
  { id: 'lines', label: 'خطوط وفواصل' },
  { id: 'frames', label: 'إطارات وزوايا' },
  { id: 'shapes', label: 'أشكال' },
  { id: 'ornaments', label: 'زخارف ورموز' },
];

const D_GOLD = '#d4af6a';
const D_NONE = 'rgba(0,0,0,0)';

// fill/stroke/strokeWidth: القيم الافتراضية — المستخدم يغيّرها
const SHAPE_LIBRARY = [
  // ── خطوط وفواصل ──
  {
    id: 'line', label: 'خط', cat: 'lines', w: 500, h: 20, fill: D_NONE, stroke: D_GOLD, strokeWidth: 4,
    draw(ctx, w, h, s) { ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.fillStrokeShape(s); },
  },
  {
    id: 'doubleLine', label: 'خط مزدوج', cat: 'lines', w: 500, h: 24, fill: D_NONE, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h * 0.3); ctx.lineTo(w / 2, -h * 0.3);
      ctx.moveTo(-w / 2, h * 0.3); ctx.lineTo(w / 2, h * 0.3);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'dots', label: 'نقاط', cat: 'lines', w: 500, h: 16, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      const n = Math.max(3, Math.round(w / (h * 2.2)));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + h / 2 + (i * (w - h)) / (n - 1);
        dEllipse(ctx, h / 2, h / 2, x, 0);
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'divider', label: 'فاصل بمعيّن', cat: 'lines', w: 560, h: 40, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 2.5,
    draw(ctx, w, h, s) {
      const d = h / 2;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0); ctx.lineTo(-d * 2.2, 0);
      ctx.moveTo(d * 2.2, 0); ctx.lineTo(w / 2, 0);
      dPoly(ctx, [[0, -d], [d, 0], [0, d], [-d, 0]]);
      dEllipse(ctx, d * 0.32, d * 0.32, -d * 1.6, 0);
      dEllipse(ctx, d * 0.32, d * 0.32, d * 1.6, 0);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'starDivider', label: 'فاصل بنجمة', cat: 'lines', w: 560, h: 60, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 2,
    draw(ctx, w, h, s) {
      const R = h / 2;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0); ctx.lineTo(-R * 1.4, 0);
      ctx.moveTo(R * 1.4, 0); ctx.lineTo(w / 2, 0);
      ctx.moveTo(-w / 2 + 20, -6); ctx.lineTo(-R * 2, -6);
      ctx.moveTo(R * 2, 6); ctx.lineTo(w / 2 - 20, 6);
      dPoly(ctx, dStarPts(8, R, R * 0.55, -Math.PI / 2));
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'wave', label: 'خط متموّج', cat: 'lines', w: 500, h: 30, fill: D_NONE, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      const n = 6, seg = w / n;
      ctx.moveTo(-w / 2, 0);
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + i * seg;
        ctx.bezierCurveTo(x0 + seg * 0.25, (i % 2 ? 1 : -1) * h / 2, x0 + seg * 0.75, (i % 2 ? 1 : -1) * h / 2, x0 + seg, 0);
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'brush', label: 'ضربة فرشاة', cat: 'lines', w: 640, h: 120, fill: '#8a1c1c', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const r = dSeeded(7);
      ctx.beginPath();
      const n = 24;
      for (let i = 0; i <= n; i++) {
        const x = -w / 2 + (w * i) / n;
        const y = -h / 2 + (r() - 0.5) * h * 0.18 + (i === 0 || i === n ? h * 0.2 : 0);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x + w * 0.02, y);
      }
      ctx.lineTo(w / 2 + w * 0.02, 0);
      for (let i = n; i >= 0; i--) {
        const x = -w / 2 + (w * i) / n;
        ctx.lineTo(x, h / 2 + (r() - 0.5) * h * 0.18 - (i === 0 || i === n ? h * 0.2 : 0));
      }
      ctx.lineTo(-w / 2 - w * 0.03, h * 0.05);
      ctx.closePath();
      ctx.fillStrokeShape(s);
    },
  },

  // ── إطارات وزوايا ──
  {
    id: 'frame', label: 'إطار', cat: 'frames', w: 820, h: 1300, fill: D_NONE, stroke: D_GOLD, strokeWidth: 4,
    draw(ctx, w, h, s) { ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fillStrokeShape(s); },
  },
  {
    id: 'doubleFrame', label: 'إطار مزدوج', cat: 'frames', w: 820, h: 1300, fill: D_NONE, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, h);
      ctx.rect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'roundFrame', label: 'إطار مستدير', cat: 'frames', w: 700, h: 300, fill: D_NONE, stroke: D_GOLD, strokeWidth: 4,
    draw(ctx, w, h, s) { ctx.beginPath(); dRoundRect(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.25); ctx.fillStrokeShape(s); },
  },
  {
    id: 'ornateFrame', label: 'إطار مزخرف', cat: 'frames', w: 820, h: 1300, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2, c = Math.min(w, h) * 0.06;
      ctx.beginPath();
      ctx.moveTo(-hw + c, -hh); ctx.lineTo(hw - c, -hh);
      ctx.moveTo(hw, -hh + c); ctx.lineTo(hw, hh - c);
      ctx.moveTo(hw - c, hh); ctx.lineTo(-hw + c, hh);
      ctx.moveTo(-hw, hh - c); ctx.lineTo(-hw, -hh + c);
      for (const [x, y] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) dPoly(ctx, [[x, y - c], [x + c, y], [x, y + c], [x - c, y]]);
      for (const [x, y] of [[0, -hh], [0, hh], [-hw, 0], [hw, 0]]) dPoly(ctx, [[x, y - c * 0.6], [x + c * 0.6, y], [x, y + c * 0.6], [x - c * 0.6, y]]);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'mihrabFrame', label: 'إطار محراب', cat: 'frames', w: 600, h: 820, fill: D_NONE, stroke: D_GOLD, strokeWidth: 5,
    draw(ctx, w, h, s) { traceBackdrop(ctx, 'mihrab', w, h); ctx.fillStrokeShape(s); },
  },
  {
    id: 'archFrame', label: 'إطار قوس', cat: 'frames', w: 600, h: 820, fill: D_NONE, stroke: D_GOLD, strokeWidth: 5,
    draw(ctx, w, h, s) { traceBackdrop(ctx, 'arch', w, h); ctx.fillStrokeShape(s); },
  },
  {
    id: 'ring', label: 'حلقة', cat: 'frames', w: 500, h: 500, fill: D_NONE, stroke: D_GOLD, strokeWidth: 5,
    draw(ctx, w, h, s) { ctx.beginPath(); dEllipse(ctx, w / 2, h / 2); ctx.fillStrokeShape(s); },
  },
  {
    id: 'corner', label: 'زاوية مزخرفة', cat: 'frames', w: 180, h: 180, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 4,
    draw(ctx, w, h, s) {
      const x0 = -w / 2, y0 = -h / 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + h); ctx.lineTo(x0, y0); ctx.lineTo(x0 + w, y0);
      ctx.moveTo(x0 + w * 0.18, y0 + h * 0.75); ctx.lineTo(x0 + w * 0.18, y0 + h * 0.18); ctx.lineTo(x0 + w * 0.75, y0 + h * 0.18);
      ctx.moveTo(x0 + w * 0.18, y0 + h * 0.42);
      ctx.quadraticCurveTo(x0 + w * 0.42, y0 + h * 0.42, x0 + w * 0.42, y0 + h * 0.18);
      dEllipse(ctx, w * 0.05, w * 0.05, x0 + w * 0.06 + w * 0.03, y0 + h * 0.09);
      dPoly(ctx, [[x0 + w * 0.3, y0 + h * 0.24], [x0 + w * 0.36, y0 + h * 0.3], [x0 + w * 0.3, y0 + h * 0.36], [x0 + w * 0.24, y0 + h * 0.3]]);
      ctx.fillStrokeShape(s);
    },
  },

  // ── أشكال ──
  {
    id: 'rect', label: 'مستطيل', cat: 'shapes', w: 500, h: 160, fill: '#8a1c1c', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) { ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fillStrokeShape(s); },
  },
  {
    id: 'roundRect', label: 'مستطيل مستدير', cat: 'shapes', w: 500, h: 160, fill: '#2c7a5e', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) { ctx.beginPath(); dRoundRect(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.3); ctx.fillStrokeShape(s); },
  },
  {
    id: 'circle', label: 'دائرة', cat: 'shapes', w: 400, h: 400, fill: '#b3121f', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) { ctx.beginPath(); dEllipse(ctx, w / 2, h / 2); ctx.fillStrokeShape(s); },
  },
  {
    id: 'triangle', label: 'مثلث', cat: 'shapes', w: 400, h: 350, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) { ctx.beginPath(); dPoly(ctx, [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]); ctx.fillStrokeShape(s); },
  },
  {
    id: 'diamond', label: 'معيّن', cat: 'shapes', w: 300, h: 400, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) { ctx.beginPath(); dPoly(ctx, [[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]]); ctx.fillStrokeShape(s); },
  },
  {
    id: 'hexagon', label: 'سداسي', cat: 'shapes', w: 400, h: 360, fill: '#1e4f7a', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      dPoly(ctx, Array.from({ length: 6 }, (_, i) => [Math.cos((i * D_TAU) / 6) * w / 2, Math.sin((i * D_TAU) / 6) * h / 2]));
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'ribbon', label: 'شريط لافتة', cat: 'shapes', w: 640, h: 110, fill: '#8a1c1c', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2, n = h * 0.45;
      ctx.beginPath();
      dPoly(ctx, [[-hw, -hh], [hw, -hh], [hw - n, 0], [hw, hh], [-hw, hh], [-hw + n, 0]]);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'arrow', label: 'سهم', cat: 'shapes', w: 400, h: 160, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2, head = Math.min(w * 0.35, h);
      ctx.beginPath();
      dPoly(ctx, [[-hw, -hh * 0.35], [hw - head, -hh * 0.35], [hw - head, -hh], [hw, 0], [hw - head, hh], [hw - head, hh * 0.35], [-hw, hh * 0.35]]);
      ctx.fillStrokeShape(s);
    },
  },

  // ── زخارف ورموز ──
  {
    id: 'star8', label: 'نجمة ثمانية', cat: 'ornaments', w: 300, h: 300, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      for (const rot of [0, Math.PI / 4]) {
        dPoly(ctx, [0, 1, 2, 3].map((k) => {
          const a = rot + k * (Math.PI / 2) + Math.PI / 4;
          return [(Math.cos(a) * w) / 2, (Math.sin(a) * h) / 2];
        }));
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'rosette', label: 'وردة إسلامية', cat: 'ornaments', w: 320, h: 320, fill: D_NONE, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      const R = Math.min(w, h) / 2;
      ctx.beginPath();
      for (const rot of [0, Math.PI / 4]) {
        dPoly(ctx, [0, 1, 2, 3].map((k) => {
          const a = rot + k * (Math.PI / 2) + Math.PI / 4;
          return [Math.cos(a) * R, Math.sin(a) * R];
        }));
      }
      dEllipse(ctx, R * 0.45, R * 0.45);
      dEllipse(ctx, R * 0.2, R * 0.2);
      dPoly(ctx, Array.from({ length: 8 }, (_, i) => {
        const a = (((i * 3) % 8) * D_TAU) / 8 + Math.PI / 8;
        return [Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72];
      }));
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'star5', label: 'نجمة', cat: 'ornaments', w: 300, h: 300, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) { ctx.beginPath(); dPoly(ctx, dStarPts(5, Math.min(w, h) / 2, Math.min(w, h) * 0.2)); ctx.fillStrokeShape(s); },
  },
  {
    id: 'seal', label: 'ختم مسنّن', cat: 'ornaments', w: 320, h: 320, fill: '#b3121f', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) { ctx.beginPath(); dPoly(ctx, dStarPts(18, Math.min(w, h) / 2, Math.min(w, h) * 0.43)); ctx.fillStrokeShape(s); },
  },
  {
    id: 'crescent', label: 'هلال', cat: 'ornaments', w: 300, h: 300, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const R = Math.min(w, h) / 2, d = R * 0.38, r = R * 0.86;
      const x = (R * R - r * r + d * d) / (2 * d);
      const y = Math.sqrt(Math.max(0, R * R - x * x));
      const t1 = Math.atan2(y, x);
      ctx.beginPath();
      ctx.arc(0, 0, R, t1, D_TAU - t1, false);
      ctx.arc(d, 0, r, Math.atan2(-y, x - d), Math.atan2(y, x - d), true);
      ctx.closePath();
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'flourish', label: 'زخرفة منحنية', cat: 'ornaments', w: 520, h: 90, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      for (const sgn of [-1, 1]) {
        ctx.moveTo(sgn * hh * 0.6, 0);
        ctx.bezierCurveTo(sgn * hw * 0.3, -hh, sgn * hw * 0.55, hh, sgn * hw * 0.8, 0);
        ctx.quadraticCurveTo(sgn * hw * 0.9, -hh * 0.6, sgn * hw, -hh * 0.1);
      }
      dPoly(ctx, [[0, -hh * 0.5], [hh * 0.5, 0], [0, hh * 0.5], [-hh * 0.5, 0]]);
      ctx.fillStrokeShape(s);
    },
  },

  // ═════════ زخارف إضافية ═════════
  // ── خطوط ──
  {
    id: 'dashed', label: 'خط متقطّع', cat: 'lines', w: 500, h: 10, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      const seg = h * 3, gap = h * 1.6;
      for (let x = -w / 2; x < w / 2; x += seg + gap) ctx.rect(x, -h / 2, Math.min(seg, w / 2 - x), h);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'zigzag', label: 'خط متعرّج', cat: 'lines', w: 500, h: 30, fill: D_NONE, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const x = -w / 2 + (w * i) / n, y = i % 2 ? h / 2 : -h / 2;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'arrowLine', label: 'خط بسهمين', cat: 'lines', w: 500, h: 40, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      const a = h / 2;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + a, 0); ctx.lineTo(w / 2 - a, 0);
      dPoly(ctx, [[w / 2, 0], [w / 2 - a * 1.6, -a], [w / 2 - a * 1.6, a]]);
      dPoly(ctx, [[-w / 2, 0], [-w / 2 + a * 1.6, -a], [-w / 2 + a * 1.6, a]]);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'swash', label: 'خط خطّاطي', cat: 'lines', w: 560, h: 70, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      ctx.moveTo(-hw, hh * 0.2);
      ctx.bezierCurveTo(-hw * 0.4, -hh * 0.9, hw * 0.3, hh * 0.9, hw, -hh * 0.6);
      ctx.bezierCurveTo(hw * 0.3, hh * 0.4, -hw * 0.4, -hh * 0.3, -hw, hh * 0.2);
      ctx.closePath();
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'beadDivider', label: 'فاصل خرز', cat: 'lines', w: 560, h: 34, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 2,
    draw(ctx, w, h, s) {
      const r = h / 2;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0);
      for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
        const x = k * r * 3.2, rr = k === 0 ? r : r * (0.75 - Math.abs(k) * 0.12);
        if (k === 0) dPoly(ctx, [[x, -rr], [x + rr, 0], [x, rr], [x - rr, 0]]);
        else dEllipse(ctx, rr, rr, x, 0);
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'triDots', label: 'ثلاث نقاط', cat: 'lines', w: 120, h: 40, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const r = Math.min(h / 2, w / 7);
      ctx.beginPath();
      dEllipse(ctx, r, r, -w / 3, 0); dEllipse(ctx, r, r, 0, 0); dEllipse(ctx, r, r, w / 3, 0);
      ctx.fillStrokeShape(s);
    },
  },
  // ── إطارات ──
  {
    id: 'bracketFrame', label: 'إطار زوايا', cat: 'frames', w: 820, h: 1300, fill: D_NONE, stroke: D_GOLD, strokeWidth: 5,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2, L = Math.min(w, h) * 0.15;
      ctx.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.moveTo(sx * hw, sy * hh + -sy * L); ctx.lineTo(sx * hw, sy * hh); ctx.lineTo(sx * hw - sx * L, sy * hh);
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'octagonFrame', label: 'إطار ثماني', cat: 'frames', w: 600, h: 600, fill: D_NONE, stroke: D_GOLD, strokeWidth: 5,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      dPoly(ctx, Array.from({ length: 8 }, (_, i) => [Math.cos(((i + 0.5) * D_TAU) / 8) * w / 2, Math.sin(((i + 0.5) * D_TAU) / 8) * h / 2]));
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'scallopFrame', label: 'إطار مموّج', cat: 'frames', w: 800, h: 1200, fill: D_NONE, stroke: D_GOLD, strokeWidth: 4,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2, r = 22;
      ctx.beginPath();
      const edge = (x0, y0, x1, y1) => {
        const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / (r * 2)));
        for (let i = 0; i < n; i++) {
          const ax = x0 + ((x1 - x0) * i) / n, ay = y0 + ((y1 - y0) * i) / n;
          const bx = x0 + ((x1 - x0) * (i + 1)) / n, by = y0 + ((y1 - y0) * (i + 1)) / n;
          const nx = -(by - ay), ny = bx - ax;
          ctx.quadraticCurveTo((ax + bx) / 2 + nx * 0.6, (ay + by) / 2 + ny * 0.6, bx, by);
        }
      };
      ctx.moveTo(-hw, -hh);
      edge(-hw, -hh, hw, -hh); edge(hw, -hh, hw, hh); edge(hw, hh, -hw, hh); edge(-hw, hh, -hw, -hh);
      ctx.closePath();
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'dotRing', label: 'حلقة منقّطة', cat: 'frames', w: 500, h: 500, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      dEllipse(ctx, w / 2, h / 2);
      for (let i = 0; i < 36; i++) {
        const a = (i * D_TAU) / 36;
        dEllipse(ctx, 5, 5, Math.cos(a) * (w / 2 - 18), Math.sin(a) * (h / 2 - 18));
      }
      ctx.moveTo(w / 2 - 34, 0);
      dEllipse(ctx, w / 2 - 34, h / 2 - 34);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'shieldFrame', label: 'درع', cat: 'frames', w: 420, h: 520, fill: D_NONE, stroke: D_GOLD, strokeWidth: 5,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw, -hh);
      ctx.lineTo(hw, -hh * 0.1);
      ctx.bezierCurveTo(hw, hh * 0.5, hw * 0.4, hh * 0.8, 0, hh);
      ctx.bezierCurveTo(-hw * 0.4, hh * 0.8, -hw, hh * 0.5, -hw, -hh * 0.1);
      ctx.closePath();
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'cornerLeaf', label: 'زاوية نباتية', cat: 'frames', w: 200, h: 200, fill: D_GOLD, stroke: D_GOLD, strokeWidth: 3,
    draw(ctx, w, h, s) {
      const x0 = -w / 2, y0 = -h / 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + h * 0.9);
      ctx.quadraticCurveTo(x0, y0, x0 + w * 0.9, y0);
      for (const t of [0.3, 0.55, 0.8]) {
        const lx = x0 + w * t * 0.25, ly = y0 + h * (1 - t) * 0.9;
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + w * 0.14, ly - h * 0.02, lx + w * 0.16, ly - h * 0.12);
        ctx.quadraticCurveTo(lx + w * 0.02, ly - h * 0.1, lx, ly);
        const tx = x0 + w * (1 - t) * 0.9, ty = y0 + h * t * 0.25;
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx - w * 0.02, ty + h * 0.14, tx - w * 0.12, ty + h * 0.16);
        ctx.quadraticCurveTo(tx - w * 0.1, ty + h * 0.02, tx, ty);
      }
      dEllipse(ctx, w * 0.05, w * 0.05, x0 + w * 0.12, y0 + h * 0.12);
      ctx.fillStrokeShape(s);
    },
  },
  // ── أشكال ──
  {
    id: 'heart', label: 'قلب', cat: 'shapes', w: 320, h: 300, fill: '#c8102e', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      ctx.moveTo(0, hh);
      ctx.bezierCurveTo(-hw * 1.1, hh * 0.1, -hw * 0.9, -hh * 1.1, 0, -hh * 0.45);
      ctx.bezierCurveTo(hw * 0.9, -hh * 1.1, hw * 1.1, hh * 0.1, 0, hh);
      ctx.closePath();
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'cloud', label: 'غيمة', cat: 'shapes', w: 480, h: 260, fill: '#f0ede8', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      dEllipse(ctx, hw * 0.42, hh * 0.55, -hw * 0.45, hh * 0.25);
      dEllipse(ctx, hw * 0.5, hh * 0.8, -hw * 0.05, -hh * 0.1);
      dEllipse(ctx, hw * 0.4, hh * 0.6, hw * 0.45, hh * 0.2);
      ctx.rect(-hw * 0.75, hh * 0.1, hw * 1.5, hh * 0.7);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'speech', label: 'فقاعة كلام', cat: 'shapes', w: 460, h: 300, fill: '#f0ede8', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2, bh = hh * 0.7;
      ctx.beginPath();
      dRoundRect(ctx, -hw, -hh, w, bh * 2, bh * 0.5);
      dPoly(ctx, [[-hw * 0.35, -hh + bh * 2 - 2], [-hw * 0.6, hh], [-hw * 0.05, -hh + bh * 2 - 2]]);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'scroll', label: 'لفافة', cat: 'shapes', w: 680, h: 160, fill: '#c9a974', stroke: '#5a3a18', strokeWidth: 3,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2, r = hh * 0.55;
      ctx.beginPath();
      ctx.rect(-hw + r, -hh * 0.7, w - r * 2, hh * 1.4);
      dEllipse(ctx, r * 0.8, hh * 0.85, -hw + r, 0);
      dEllipse(ctx, r * 0.8, hh * 0.85, hw - r, 0);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'semicircle', label: 'نصف دائرة', cat: 'shapes', w: 600, h: 300, fill: '#1e4f7a', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      ctx.beginPath();
      ctx.moveTo(-w / 2, h / 2);
      ctx.bezierCurveTo(-w / 2, -h * 0.85, w / 2, -h * 0.85, w / 2, h / 2);
      ctx.closePath();
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'drop', label: 'قطرة', cat: 'shapes', w: 220, h: 320, fill: '#2a7fd1', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      ctx.moveTo(0, -hh);
      ctx.bezierCurveTo(hw * 0.3, -hh * 0.4, hw, 0, hw, hh * 0.35);
      ctx.bezierCurveTo(hw, hh * 1.05, -hw, hh * 1.05, -hw, hh * 0.35);
      ctx.bezierCurveTo(-hw, 0, -hw * 0.3, -hh * 0.4, 0, -hh);
      ctx.fillStrokeShape(s);
    },
  },
  // ── زخارف ورموز ──
  {
    id: 'star12', label: 'نجمة اثنا عشرية', cat: 'ornaments', w: 320, h: 320, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) { ctx.beginPath(); dPoly(ctx, dStarPts(12, Math.min(w, h) / 2, Math.min(w, h) * 0.34)); ctx.fillStrokeShape(s); },
  },
  {
    id: 'lantern', label: 'فانوس', cat: 'ornaments', w: 180, h: 360, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      dEllipse(ctx, hw * 0.18, hw * 0.18, 0, -hh + hw * 0.18);
      dPoly(ctx, [[-hw * 0.5, -hh * 0.72], [hw * 0.5, -hh * 0.72], [hw * 0.75, -hh * 0.5], [-hw * 0.75, -hh * 0.5]]);
      dPoly(ctx, [[-hw * 0.75, -hh * 0.46], [hw * 0.75, -hh * 0.46], [hw, hh * 0.2], [hw * 0.55, hh * 0.62], [-hw * 0.55, hh * 0.62], [-hw, hh * 0.2]]);
      dPoly(ctx, [[-hw * 0.45, hh * 0.66], [hw * 0.45, hh * 0.66], [hw * 0.2, hh], [-hw * 0.2, hh]]);
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'mosque', label: 'مسجد', cat: 'ornaments', w: 520, h: 360, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      // القبة
      ctx.moveTo(-hw * 0.45, hh * 0.05);
      ctx.bezierCurveTo(-hw * 0.5, -hh * 0.75, hw * 0.5, -hh * 0.75, hw * 0.45, hh * 0.05);
      ctx.closePath();
      dPoly(ctx, [[-hw * 0.03, -hh * 0.62], [hw * 0.03, -hh * 0.62], [hw * 0.02, -hh * 0.85], [-hw * 0.02, -hh * 0.85]]);
      // المبنى
      ctx.rect(-hw * 0.6, hh * 0.05, hw * 1.2, hh * 0.95);
      // المئذنتان
      for (const sx of [-1, 1]) {
        ctx.rect(sx * hw * 0.82 - hw * 0.06, -hh * 0.6, hw * 0.12, hh * 1.6);
        dPoly(ctx, [[sx * hw * 0.82 - hw * 0.08, -hh * 0.6], [sx * hw * 0.82 + hw * 0.08, -hh * 0.6], [sx * hw * 0.82, -hh * 0.95]]);
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'moonStar', label: 'هلال ونجمة', cat: 'ornaments', w: 320, h: 300, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const R = Math.min(w, h) / 2, d = R * 0.38, r = R * 0.86;
      const x = (R * R - r * r + d * d) / (2 * d);
      const y = Math.sqrt(Math.max(0, R * R - x * x));
      const t1 = Math.atan2(y, x);
      ctx.beginPath();
      ctx.arc(-R * 0.15, 0, R, t1, D_TAU - t1, false);
      ctx.arc(d - R * 0.15, 0, r, Math.atan2(-y, x - d), Math.atan2(y, x - d), true);
      ctx.closePath();
      ctx.save && ctx.save();
      const pts = dStarPts(5, R * 0.3, R * 0.12).map(([px, py]) => [px + R * 0.55, py - R * 0.05]);
      dPoly(ctx, pts);
      ctx.restore && ctx.restore();
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'sun', label: 'شمس', cat: 'ornaments', w: 320, h: 320, fill: '#ffb347', stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const R = Math.min(w, h) / 2;
      ctx.beginPath();
      dEllipse(ctx, R * 0.5, R * 0.5);
      for (let i = 0; i < 12; i++) {
        const a = (i * D_TAU) / 12, b = a + 0.13, c = a - 0.13;
        dPoly(ctx, [[Math.cos(c) * R * 0.6, Math.sin(c) * R * 0.6], [Math.cos(a) * R, Math.sin(a) * R], [Math.cos(b) * R * 0.6, Math.sin(b) * R * 0.6]]);
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'openBook', label: 'كتاب مفتوح', cat: 'ornaments', w: 420, h: 260, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      for (const sx of [-1, 1]) {
        ctx.moveTo(sx * hw * 0.04, -hh * 0.75);
        ctx.quadraticCurveTo(sx * hw * 0.5, -hh, sx * hw, -hh * 0.8);
        ctx.lineTo(sx * hw, hh * 0.75);
        ctx.quadraticCurveTo(sx * hw * 0.5, hh * 0.55, sx * hw * 0.04, hh);
        ctx.closePath();
      }
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'quill', label: 'ريشة قلم', cat: 'ornaments', w: 160, h: 420, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const hw = w / 2, hh = h / 2;
      ctx.beginPath();
      ctx.moveTo(0, hh);
      ctx.quadraticCurveTo(-hw * 0.2, hh * 0.3, -hw, -hh * 0.4);
      ctx.quadraticCurveTo(-hw * 0.4, -hh, hw * 0.3, -hh);
      ctx.quadraticCurveTo(hw * 0.6, -hh * 0.2, 0, hh);
      ctx.closePath();
      ctx.fillStrokeShape(s);
    },
  },
  {
    id: 'flower', label: 'زهرة', cat: 'ornaments', w: 300, h: 300, fill: D_GOLD, stroke: D_NONE, strokeWidth: 0,
    draw(ctx, w, h, s) {
      const R = Math.min(w, h) / 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * D_TAU) / 8;
        const cx = Math.cos(a) * R * 0.55, cy = Math.sin(a) * R * 0.55;
        dEllipse(ctx, R * 0.32, R * 0.32, cx, cy);
      }
      ctx.fillStrokeShape(s);
    },
  },
];

const getShapeDef = (kind) => SHAPE_LIBRARY.find((s) => s.id === kind) || SHAPE_LIBRARY[0];

/** رسم معاينة مصغّرة على Canvas عادي */
function drawShapePreview(canvas, kind, colors = {}) {
  const def = getShapeDef(kind);
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const pad = 6;
  const sc = Math.min((W - pad * 2) / def.w, (H - pad * 2) / def.h);
  const fill = colors.fill ?? def.fill;
  const stroke = colors.stroke ?? def.stroke;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(sc, sc);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(def.strokeWidth, 1.5 / sc);
  ctx.lineJoin = 'round';
  ctx.fillStrokeShape = () => {
    if (fill && fill !== D_NONE) ctx.fill();
    if (stroke && stroke !== D_NONE && def.strokeWidth > 0) ctx.stroke();
  };
  def.draw(ctx, def.w, def.h, null);
  ctx.restore();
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
    ...overrides,
  };
}

const TRANSPARENT = D_NONE;

// ===== lib/scenes.js =====
// ─────────────────────────────────────────────────────────────
// خلفيات جاهزة مرسومة برمجياً (مشاهد وأنسجة) — بدون صور خارجية
// كل مشهد يُرسم بأي مقاس (معاينة صغيرة أو 1000×1500 للغلاف)
// ─────────────────────────────────────────────────────────────

function sceneRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const S_TAU = Math.PI * 2;

function vGrad(ctx, w, h, stops, y0 = 0, y1 = h) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, S_TAU);
  ctx.fill();
}

/** سلسلة جبال/كثبان: خط أفق متعرّج مملوء حتى الأسفل */
function ridge(ctx, w, h, baseY, amp, rough, color, r, smooth = false) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  const n = smooth ? 6 : 40;
  let y = baseY;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    y = baseY + (r() - 0.5) * amp + Math.sin(i * rough) * amp * 0.35;
    pts.push([(w * i) / n, y]);
  }
  ctx.lineTo(pts[0][0], pts[0][1]);
  if (smooth) {
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i - 1], [x, yy] = pts[i];
      ctx.quadraticCurveTo(px + (x - px) * 0.5, py, (px + x) / 2, (py + yy) / 2);
    }
    ctx.lineTo(w, pts[pts.length - 1][1]);
  } else {
    pts.forEach(([x, yy]) => ctx.lineTo(x, yy));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function stars(ctx, w, h, r, count, maxY) {
  for (let i = 0; i < count; i++) {
    const s = r();
    ctx.fillStyle = `rgba(255,250,235,${0.3 + s * 0.7})`;
    ctx.beginPath();
    ctx.arc(r() * w, r() * maxY, (0.4 + s * s * 1.6) * (w / 1000), 0, S_TAU);
    ctx.fill();
  }
}

function moon(ctx, x, y, R, color = '#f3ead2') {
  glow(ctx, x, y, R * 3.2, 'rgba(255,240,210,0.25)');
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, S_TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(150,140,120,0.18)';
  [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.35, 0.12]].forEach(([dx, dy, rr]) => {
    ctx.beginPath();
    ctx.arc(x + dx * R, y + dy * R, rr * R, 0, S_TAU);
    ctx.fill();
  });
}

/** نقش تمويه بقع عضوية بأربعة ألوان */
function camo(ctx, w, h, r, cols) {
  ctx.fillStyle = cols[0];
  ctx.fillRect(0, 0, w, h);
  for (let c = 1; c < cols.length; c++) {
    ctx.fillStyle = cols[c];
    for (let i = 0; i < 38; i++) {
      const cx = r() * w, cy = r() * h, R = w * (0.04 + r() * 0.08);
      const n = 14, pts = [];
      for (let j = 0; j < n; j++) {
        const a = (j / n) * S_TAU;
        const rr = R * (0.55 + r() * 0.75);
        pts.push([cx + Math.cos(a) * rr * 1.6, cy + Math.sin(a) * rr]);
      }
      ctx.beginPath();
      pts.forEach(([x, y], j) => {
        const [nx, ny] = pts[(j + 1) % n];
        j ? ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2) : ctx.moveTo((x + nx) / 2, (y + ny) / 2);
      });
      ctx.closePath();
      ctx.fill();
    }
  }
}

// ── أدوات الخلفيات الرسمية الكلاسيكية (3.2) ──
function clSpeck(ctx, w, h, r, density, rgb, maxA, size = 1.4) {
  const k = w / 1000, n = Math.round(density * (w / 1000) * (h / 1500));
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(${rgb},${r() * maxA})`;
    ctx.fillRect(r() * w, r() * h, size * k + 0.5, size * k + 0.5);
  }
}

function clVignette(ctx, w, h, a = 0.5, inner = 0.3) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * inner, w / 2, h / 2, h * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** نسيج قماش التجليد: خيوط أفقية وعمودية دقيقة */
function clCloth(ctx, w, h, r, base, dark, light) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const step = Math.max(1.5, 3 * (w / 1000));
  for (let y = 0; y < h; y += step) {
    ctx.fillStyle = r() < 0.5 ? `rgba(${dark},${0.08 + r() * 0.14})` : `rgba(${light},${0.03 + r() * 0.06})`;
    ctx.fillRect(0, y, w, step * 0.5);
  }
  for (let x = 0; x < w; x += step) {
    ctx.fillStyle = r() < 0.5 ? `rgba(${dark},${0.06 + r() * 0.1})` : `rgba(${light},${0.02 + r() * 0.05})`;
    ctx.fillRect(x, 0, step * 0.5, h);
  }
  for (let i = 0; i < 40; i++) glow(ctx, r() * w, r() * h, w * (0.08 + r() * 0.2), `rgba(${r() < 0.5 ? dark : light},0.06)`);
  clSpeck(ctx, w, h, r, 5000, dark, 0.25);
}

/** تأطير غائر بلا لون (ضغط أعمى) */
function clBlind(ctx, w, h, m, k, dark, light) {
  ctx.lineWidth = 2.5 * k;
  ctx.strokeStyle = `rgba(${dark},0.55)`;
  ctx.strokeRect(m + 1.5 * k, m + 1.5 * k, w - 2 * m, h - 2 * m);
  ctx.strokeStyle = `rgba(${light},0.22)`;
  ctx.strokeRect(m - 1.5 * k, m - 1.5 * k, w - 2 * m, h - 2 * m);
}

/** زخرفة زاوية صغيرة (ورقة وحلزونان) تتجه للداخل */
function clFleuron(ctx, x, y, s, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(s * 0.4, s * 0.08, s * 0.6, s * 0.35, s * 0.62, s * 0.62);
  ctx.bezierCurveTo(s * 0.35, s * 0.6, s * 0.08, s * 0.4, 0, 0);
  ctx.fill();
  [[1, 0], [0, 1]].forEach(([ax, ay]) => {
    const ex = ax * s * 0.78 + ay * s * 0.12, ey = ay * s * 0.78 + ax * s * 0.12;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(ax * s * 0.5 - ay * s * 0.04, ay * s * 0.5 - ax * s * 0.04, ex, ey);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex + ay * s * 0.07, ey + ax * s * 0.07, s * 0.08, 0, S_TAU);
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.arc(s * 0.72, s * 0.72, s * 0.05, 0, S_TAU);
  ctx.fill();
  ctx.restore();
}

/** إطار مذهّب مزدوج مع زخارف الزوايا */
function clGiltFrame(ctx, w, h, k, color, m, fleuron = 60) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5 * k;
  ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
  ctx.lineWidth = 1.4 * k;
  const i = m + 14 * k;
  ctx.strokeRect(i, i, w - 2 * i, h - 2 * i);
  if (!fleuron) return;
  const s = fleuron * k, j = i + 8 * k;
  clFleuron(ctx, j, j, s, 0, color);
  clFleuron(ctx, w - j, j, s, Math.PI / 2, color);
  clFleuron(ctx, w - j, h - j, s, Math.PI, color);
  clFleuron(ctx, j, h - j, s, -Math.PI / 2, color);
}

/** حافة مشطوفة: بارزة (raised) أو غائرة */
function clBevel(ctx, x, y, w, h, d, raised, lightA = 0.18, darkA = 0.4) {
  const L = `rgba(255,255,255,${lightA})`, D = `rgba(0,0,0,${darkA})`;
  const quad = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([a, b], n) => (n ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); };
  quad([[x, y], [x + w, y], [x + w - d, y + d], [x + d, y + d]], raised ? L : D);
  quad([[x, y], [x + d, y + d], [x + d, y + h - d], [x, y + h]], raised ? L : D);
  quad([[x, y + h], [x + d, y + h - d], [x + w - d, y + h - d], [x + w, y + h]], raised ? D : L);
  quad([[x + w, y], [x + w, y + h], [x + w - d, y + h - d], [x + w - d, y + d]], raised ? D : L);
}

/** شريط ورق كريمي بحبيبات خفيفة */
function clPaper(ctx, w, h, r, top, bottom) {
  vGrad(ctx, w, h, [[0, top], [1, bottom]]);
  for (let i = 0; i < 30; i++) glow(ctx, r() * w, r() * h, w * (0.1 + r() * 0.25), `rgba(${r() < 0.5 ? '120,90,40' : '255,255,245'},0.05)`);
  clSpeck(ctx, w, h, r, 2500, '90,70,40', 0.18, 1.2);
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(110,80,30,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** حلزون ذهبي للزخرفة النباتية */
function clSpiral(ctx, cx, cy, R, dir, turns = 1.6) {
  ctx.beginPath();
  for (let t = 0; t <= 1; t += 0.02) {
    const a = dir * t * turns * S_TAU, rr = R * (1 - t * 0.85);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
}

const SCENES = [
  {
    id: 'mountains', label: 'جبال الغروب',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1b1030'], [0.35, '#6b2c4a'], [0.55, '#e0794a'], [0.7, '#f3b36a']]);
      glow(ctx, w * 0.5, h * 0.62, w * 0.35, 'rgba(255,200,120,0.7)');
      ridge(ctx, w, h, h * 0.6, h * 0.08, 0.7, '#5a2a45', r);
      ridge(ctx, w, h, h * 0.68, h * 0.07, 1.1, '#3a1a33', r);
      ridge(ctx, w, h, h * 0.76, h * 0.06, 1.7, '#22101f', r);
      ridge(ctx, w, h, h * 0.86, h * 0.04, 2.3, '#120810', r);
    },
  },
  {
    id: 'dunes', label: 'كثبان تحت القمر',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#070b1a'], [0.5, '#1c2547'], [0.75, '#3b3a5a']]);
      stars(ctx, w, h, r, 500, h * 0.55);
      moon(ctx, w * 0.7, h * 0.2, w * 0.09);
      ridge(ctx, w, h, h * 0.66, h * 0.1, 0.8, '#5a4636', r, true);
      ridge(ctx, w, h, h * 0.75, h * 0.08, 1.3, '#3d2e22', r, true);
      ridge(ctx, w, h, h * 0.86, h * 0.06, 1.9, '#211810', r, true);
    },
  },
  {
    id: 'city', label: 'مدينة ليلية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#05070f'], [0.6, '#16203d'], [0.85, '#3b2a4a']]);
      stars(ctx, w, h, r, 260, h * 0.45);
      glow(ctx, w * 0.5, h * 0.85, w * 0.7, 'rgba(255,140,80,0.25)');
      for (let layer = 0; layer < 3; layer++) {
        const shade = ['#141a2e', '#0d1122', '#070912'][layer];
        let x = -20;
        while (x < w) {
          const bw = (40 + r() * 90) * (w / 1000);
          const bh = h * (0.18 + r() * 0.32) * (1 - layer * 0.18);
          const top = h - bh - layer * h * 0.02;
          ctx.fillStyle = shade;
          ctx.fillRect(x, top, bw, h - top);
          if (layer > 0) {
            for (let wy = top + 10; wy < h - 10; wy += 14 * (w / 1000)) {
              for (let wx = x + 6; wx < x + bw - 6; wx += 11 * (w / 1000)) {
                if (r() < 0.32) {
                  ctx.fillStyle = r() < 0.8 ? 'rgba(255,210,140,0.85)' : 'rgba(160,210,255,0.8)';
                  ctx.fillRect(wx, wy, 4 * (w / 1000), 6 * (w / 1000));
                }
              }
            }
          }
          x += bw + 2;
        }
      }
    },
  },
  {
    id: 'sea', label: 'بحر هائج',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0b1621'], [0.45, '#2a3e52'], [0.55, '#5d7387']]);
      glow(ctx, w * 0.3, h * 0.3, w * 0.5, 'rgba(200,220,235,0.25)');
      for (let i = 0; i < 9; i++) {
        const y = h * (0.5 + i * 0.06);
        const c = 40 - i * 3;
        ctx.fillStyle = `rgb(${c - 20},${c + 15},${c + 30})`;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, y);
        const n = 10;
        for (let k = 0; k < n; k++) {
          const x0 = (w * k) / n, x1 = (w * (k + 1)) / n;
          ctx.quadraticCurveTo((x0 + x1) / 2, y - (20 + r() * 50) * (w / 1000) * (1 + i * 0.2), x1, y + (r() - 0.5) * 10);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(220,235,245,0.18)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    },
  },
  {
    id: 'forest', label: 'غابة ضبابية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#cfd6d4'], [0.5, '#8fa09c'], [1, '#2c3a36']]);
      const tree = (x, base, th, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        const tw = th * 0.32;
        ctx.moveTo(x, base - th);
        for (let k = 1; k <= 4; k++) {
          ctx.lineTo(x + (tw * k) / 4, base - th + (th * k) / 4.3);
          ctx.lineTo(x + (tw * k) / 8, base - th + (th * k) / 4.3);
        }
        ctx.lineTo(x + tw * 0.1, base);
        ctx.lineTo(x - tw * 0.1, base);
        for (let k = 4; k >= 1; k--) {
          ctx.lineTo(x - (tw * k) / 8, base - th + (th * k) / 4.3);
          ctx.lineTo(x - (tw * k) / 4, base - th + (th * k) / 4.3);
        }
        ctx.closePath();
        ctx.fill();
      };
      const layers = ['rgba(110,128,124,0.6)', 'rgba(70,88,84,0.8)', '#2f3f3b', '#1a2422'];
      layers.forEach((col, li) => {
        const base = h * (0.62 + li * 0.11);
        for (let i = 0; i < 18; i++) tree(r() * w * 1.1 - w * 0.05, base + r() * 20, h * (0.18 + li * 0.07) * (0.7 + r() * 0.6), col);
        const g = ctx.createLinearGradient(0, base - h * 0.15, 0, base + h * 0.05);
        g.addColorStop(0, 'rgba(210,218,216,0)');
        g.addColorStop(1, 'rgba(210,218,216,0.35)');
        ctx.fillStyle = g;
        ctx.fillRect(0, base - h * 0.15, w, h * 0.2);
      });
    },
  },
  {
    id: 'galaxy', label: 'مجرّة ونجوم',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#04030a'], [0.5, '#0d0a24'], [1, '#05030c']]);
      ctx.save();
      ctx.translate(w / 2, h * 0.45);
      ctx.rotate(-0.6);
      ctx.scale(1, 0.32);
      glow(ctx, 0, 0, w * 0.75, 'rgba(120,90,200,0.35)');
      glow(ctx, w * 0.1, 0, w * 0.45, 'rgba(230,140,200,0.25)');
      glow(ctx, -w * 0.15, 0, w * 0.3, 'rgba(120,200,255,0.25)');
      ctx.restore();
      stars(ctx, w, h, r, 1600, h);
      for (let i = 0; i < 25; i++) glow(ctx, r() * w, r() * h, (6 + r() * 14) * (w / 1000), 'rgba(255,250,240,0.8)');
    },
  },
  {
    id: 'mosques', label: 'مآذن وقباب',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0f1a33'], [0.45, '#3a3a6a'], [0.7, '#c9734a'], [0.8, '#f2b462']]);
      glow(ctx, w * 0.5, h * 0.74, w * 0.45, 'rgba(255,190,110,0.6)');
      moon(ctx, w * 0.78, h * 0.16, w * 0.05);
      const base = h * 0.8, sil = '#120d14';
      ctx.fillStyle = sil;
      ctx.fillRect(0, base, w, h - base);
      const dome = (cx, R) => {
        ctx.beginPath();
        ctx.moveTo(cx - R, base);
        ctx.bezierCurveTo(cx - R * 1.1, base - R * 1.5, cx + R * 1.1, base - R * 1.5, cx + R, base);
        ctx.fill();
        ctx.fillRect(cx - R * 0.04, base - R * 1.45, R * 0.08, R * 0.3);
      };
      const minaret = (x, mh, mw) => {
        ctx.fillRect(x - mw / 2, base - mh, mw, mh);
        ctx.fillRect(x - mw * 0.8, base - mh * 0.7, mw * 1.6, mw * 0.35);
        ctx.beginPath();
        ctx.moveTo(x - mw * 0.6, base - mh);
        ctx.lineTo(x, base - mh - mw * 2.2);
        ctx.lineTo(x + mw * 0.6, base - mh);
        ctx.fill();
      };
      const k = w / 1000;
      dome(w * 0.5, 170 * k);
      dome(w * 0.28, 90 * k);
      dome(w * 0.72, 90 * k);
      ctx.fillRect(w * 0.18, base - 70 * k, w * 0.64, 70 * k);
      minaret(w * 0.12, 420 * k, 34 * k);
      minaret(w * 0.88, 420 * k, 34 * k);
      minaret(w * 0.36, 300 * k, 26 * k);
      minaret(w * 0.64, 300 * k, 26 * k);
      stars(ctx, w, h, r, 160, h * 0.4);
    },
  },
  {
    id: 'oldcity', label: 'قمر فوق مدينة قديمة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#050913'], [0.6, '#1d2a3e'], [1, '#2b3346']]);
      moon(ctx, w * 0.5, h * 0.33, w * 0.24, '#efe3c3');
      stars(ctx, w, h, r, 300, h * 0.5);
      const base = h * 0.83, k = w / 1000;
      ctx.fillStyle = '#0a0d14';
      let x = 0;
      while (x < w) {
        const bw = (60 + r() * 120) * k, bh = (90 + r() * 200) * k;
        ctx.fillRect(x, base - bh, bw, h);
        if (r() < 0.35) {
          ctx.beginPath();
          ctx.moveTo(x, base - bh);
          ctx.bezierCurveTo(x, base - bh - bw * 0.7, x + bw, base - bh - bw * 0.7, x + bw, base - bh);
          ctx.fill();
        }
        if (r() < 0.25) ctx.fillRect(x + bw * 0.4, base - bh - 120 * k, bw * 0.2, 120 * k);
        x += bw;
      }
    },
  },
  {
    id: 'marble', label: 'رخام أسود',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#141416'], [1, '#0a0a0b']]);
      for (let i = 0; i < 40; i++) glow(ctx, r() * w, r() * h, (100 + r() * 300) * (w / 1000), 'rgba(60,60,66,0.25)');
      const vein = (alpha, width) => {
        let x = r() * w, y = -20, a = Math.PI / 2 + (r() - 0.5);
        ctx.strokeStyle = `rgba(220,215,200,${alpha})`;
        ctx.lineWidth = width * (w / 1000);
        ctx.beginPath();
        ctx.moveTo(x, y);
        while (y < h + 20 && x > -50 && x < w + 50) {
          a += (r() - 0.5) * 0.5;
          x += Math.cos(a) * 14 * (w / 1000);
          y += Math.abs(Math.sin(a)) * 14 * (w / 1000) + 2;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      for (let i = 0; i < 8; i++) vein(0.25 + r() * 0.3, 1 + r() * 2.5);
      for (let i = 0; i < 16; i++) vein(0.08 + r() * 0.12, 0.6);
      for (let i = 0; i < 3; i++) vein(0.35, 1.5);
    },
  },
  {
    id: 'goldMarble', label: 'رخام بعروق ذهبية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#ece7df'], [1, '#d9d2c6']]);
      for (let i = 0; i < 30; i++) glow(ctx, r() * w, r() * h, (120 + r() * 280) * (w / 1000), 'rgba(180,170,160,0.18)');
      const vein = (color, width) => {
        let x = r() * w, y = -20, a = Math.PI / 2 + (r() - 0.5) * 1.2;
        ctx.strokeStyle = color;
        ctx.lineWidth = width * (w / 1000);
        ctx.beginPath();
        ctx.moveTo(x, y);
        while (y < h + 20 && x > -60 && x < w + 60) {
          a += (r() - 0.5) * 0.45;
          x += Math.cos(a) * 16 * (w / 1000);
          y += Math.abs(Math.sin(a)) * 16 * (w / 1000) + 2;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      for (let i = 0; i < 5; i++) vein('rgba(196,150,60,0.85)', 2 + r() * 2.5);
      for (let i = 0; i < 12; i++) vein('rgba(120,110,100,0.25)', 0.8);
    },
  },
  {
    id: 'wood', label: 'خشب داكن',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#3a2414'], [1, '#24160c']]);
      const k = w / 1000;
      for (let i = 0; i < 160; i++) {
        const x = r() * w;
        ctx.strokeStyle = `rgba(${r() < 0.5 ? '20,10,4' : '110,70,40'},${0.1 + r() * 0.25})`;
        ctx.lineWidth = (0.6 + r() * 2.5) * k;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 0; y <= h; y += 40 * k) ctx.lineTo(x + Math.sin(y * 0.004 + i) * 14 * k + (r() - 0.5) * 3, y);
        ctx.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const cx = r() * w, cy = r() * h;
        for (let rr = 6; rr < 50; rr += 5) {
          ctx.strokeStyle = 'rgba(20,10,4,0.35)';
          ctx.lineWidth = 1.2 * k;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rr * 0.5 * k, rr * 1.6 * k, 0, 0, S_TAU);
          ctx.stroke();
        }
      }
      for (let px = w / 4; px < w; px += w / 4) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(px, 0, 3 * k, h);
      }
    },
  },
  {
    id: 'leather', label: 'جلد عتيق',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#5a2e1a'], [1, '#3a1c10']]);
      for (let i = 0; i < 60; i++) glow(ctx, r() * w, r() * h, (80 + r() * 200) * (w / 1000), `rgba(${r() < 0.5 ? '30,12,4' : '120,70,40'},0.2)`);
      for (let i = 0; i < 9000 * (w / 1000) ** 2; i++) {
        ctx.fillStyle = `rgba(0,0,0,${r() * 0.22})`;
        ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
      }
      const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const k = w / 1000;
      ctx.strokeStyle = 'rgba(200,150,90,0.55)';
      ctx.setLineDash([10 * k, 8 * k]);
      ctx.lineWidth = 2 * k;
      ctx.strokeRect(40 * k, 40 * k, w - 80 * k, h - 80 * k);
      ctx.setLineDash([]);
    },
  },
  {
    id: 'tiles', label: 'بلاط إسلامي',
    draw(ctx, w, h) {
      ctx.fillStyle = '#0d3b4a';
      ctx.fillRect(0, 0, w, h);
      const cell = 125 * (w / 1000);
      const star = (cx, cy, R, rot, fill) => {
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = rot + (i * Math.PI) / 8;
          const rr = i % 2 ? R * 0.62 : R;
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = 'rgba(240,230,200,0.85)';
        ctx.lineWidth = 2 * (w / 1000);
        ctx.stroke();
      };
      for (let y = 0; y <= h + cell; y += cell) {
        for (let x = 0; x <= w + cell; x += cell) {
          star(x, y, cell * 0.46, Math.PI / 8, '#1d6f86');
          star(x, y, cell * 0.22, 0, '#e2b14f');
          ctx.fillStyle = '#9c2f2f';
          ctx.beginPath();
          ctx.arc(x + cell / 2, y + cell / 2, cell * 0.12, 0, S_TAU);
          ctx.fill();
        }
      }
    },
  },
  {
    id: 'hexagons', label: 'خلايا سداسية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0b0f14'], [1, '#141c26']]);
      const R = 46 * (w / 1000), dx = R * Math.sqrt(3), dy = R * 1.5;
      for (let row = -1, y = 0; y < h + R; row++, y = row * dy) {
        for (let x = row % 2 ? dx / 2 : 0; x < w + dx; x += dx) {
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = Math.PI / 6 + (i * S_TAU) / 6;
            ctx.lineTo(x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.92);
          }
          ctx.closePath();
          const lit = r();
          ctx.fillStyle = lit > 0.93 ? 'rgba(212,175,106,0.55)' : `rgba(40,60,80,${0.15 + lit * 0.25})`;
          ctx.fill();
          ctx.strokeStyle = 'rgba(120,160,200,0.18)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      glow(ctx, w * 0.5, h * 0.45, w * 0.6, 'rgba(60,120,200,0.18)');
    },
  },
  {
    id: 'watercolor', label: 'ألوان مائية',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#f4efe6';
      ctx.fillRect(0, 0, w, h);
      const cols = ['200,90,110', '90,140,200', '230,170,80', '120,180,150', '160,110,200'];
      for (let i = 0; i < 26; i++) {
        const c = cols[Math.floor(r() * cols.length)];
        const x = r() * w, y = r() * h, rad = (120 + r() * 260) * (w / 1000);
        for (let k = 0; k < 5; k++) glow(ctx, x + (r() - 0.5) * rad * 0.5, y + (r() - 0.5) * rad * 0.5, rad * (0.6 + r() * 0.5), `rgba(${c},0.12)`);
      }
      for (let i = 0; i < 6000 * (w / 1000) ** 2; i++) {
        ctx.fillStyle = `rgba(120,100,80,${r() * 0.08})`;
        ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
      }
    },
  },
  {
    id: 'mesh', label: 'تدرّج عصري',
    draw(ctx, w, h) {
      ctx.fillStyle = '#120d2a';
      ctx.fillRect(0, 0, w, h);
      glow(ctx, w * 0.15, h * 0.2, w * 0.8, 'rgba(255,80,140,0.75)');
      glow(ctx, w * 0.9, h * 0.35, w * 0.8, 'rgba(90,110,255,0.7)');
      glow(ctx, w * 0.4, h * 0.85, w * 0.9, 'rgba(255,170,60,0.6)');
      glow(ctx, w * 0.75, h * 0.95, w * 0.5, 'rgba(60,220,200,0.45)');
    },
  },
  {
    id: 'abstractWaves', label: 'أمواج تجريدية',
    draw(ctx, w, h) {
      vGrad(ctx, w, h, [[0, '#0b2140'], [1, '#04101f']]);
      const cols = ['#103a6b', '#1a5590', '#2a74b5', '#d4af6a', '#f0dfb5'];
      cols.forEach((c, i) => {
        const y0 = h * (0.45 + i * 0.1);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, y0);
        ctx.bezierCurveTo(w * 0.3, y0 - h * 0.12, w * 0.6, y0 + h * 0.1, w, y0 - h * 0.05);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.globalAlpha = i >= 3 ? 0.9 : 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    },
  },
  {
    id: 'velvet', label: 'مخمل أحمر',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#3a0610'], [1, '#1a0207']]);
      const k = w / 1000;
      for (let i = 0; i < 14; i++) {
        const x = (w * i) / 13 + (r() - 0.5) * 20;
        const g = ctx.createLinearGradient(x - 40 * k, 0, x + 40 * k, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, `rgba(${150 + r() * 60},20,40,0.35)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 40 * k, 0, 80 * k, h);
      }
      glow(ctx, w * 0.5, h * 0.25, w * 0.6, 'rgba(255,190,120,0.18)');
    },
  },
  // ═════════════ مشاهد جديدة ═════════════
  {
    id: 'library', label: 'مكتبة قديمة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#120b06'], [0.5, '#24160c'], [1, '#0b0704']]);
      const k = w / 1000;
      const shelfH = 150 * k;
      for (let y = 40 * k, row = 0; y < h; y += shelfH, row++) {
        let x = 20 * k;
        while (x < w - 20 * k) {
          const bw = (16 + r() * 26) * k;
          const bh = shelfH * (0.62 + r() * 0.28);
          const hue = [18, 28, 8, 40, 0, 200, 120][Math.floor(r() * 7)];
          const l = 12 + r() * 18;
          ctx.fillStyle = `hsl(${hue},${30 + r() * 35}%,${l}%)`;
          const tilt = r() < 0.06;
          ctx.save();
          ctx.translate(x, y + shelfH - 12 * k);
          if (tilt) ctx.rotate(-0.12);
          ctx.fillRect(0, -bh, bw, bh);
          ctx.fillStyle = `rgba(212,175,106,${0.25 + r() * 0.35})`;
          ctx.fillRect(bw * 0.15, -bh * 0.82, bw * 0.7, 2 * k);
          ctx.fillRect(bw * 0.15, -bh * 0.2, bw * 0.7, 2 * k);
          ctx.restore();
          x += bw + (tilt ? 10 : 1.5) * k;
        }
        ctx.fillStyle = '#2a170b';
        ctx.fillRect(0, y + shelfH - 12 * k, w, 12 * k);
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, y + shelfH, w, 6 * k);
      }
      glow(ctx, w * 0.5, h * 0.42, w * 0.9, 'rgba(255,170,80,0.28)');
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'candle', label: 'شمعة في الظلام',
    draw(ctx, w, h) {
      ctx.fillStyle = '#050302';
      ctx.fillRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.6;
      glow(ctx, cx, cy - w * 0.08, w * 0.85, 'rgba(255,150,50,0.32)');
      glow(ctx, cx, cy - w * 0.08, w * 0.3, 'rgba(255,190,90,0.4)');
      const cw = w * 0.11, ch = h * 0.3;
      const g = ctx.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
      g.addColorStop(0, '#3a2a1a'); g.addColorStop(0.35, '#e9d9b8'); g.addColorStop(1, '#4a3420');
      ctx.fillStyle = g;
      ctx.fillRect(cx - cw / 2, cy, cw, ch);
      ctx.strokeStyle = '#111'; ctx.lineWidth = w * 0.004;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - w * 0.025); ctx.stroke();
      const fy = cy - w * 0.07;
      const fl = ctx.createRadialGradient(cx, fy + w * 0.02, 0, cx, fy, w * 0.06);
      fl.addColorStop(0, '#fffbe8'); fl.addColorStop(0.4, '#ffd27a'); fl.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.ellipse(cx, fy, w * 0.022, w * 0.055, 0, 0, S_TAU);
      ctx.fill();
      const fg = ctx.createLinearGradient(0, cy + ch, 0, h);
      fg.addColorStop(0, '#1a0f07'); fg.addColorStop(1, '#030201');
      ctx.fillStyle = fg;
      ctx.fillRect(0, cy + ch, w, h - cy - ch);
    },
  },
  {
    id: 'ruins', label: 'أعمدة أثرية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1a1426'], [0.45, '#7a3b2e'], [0.7, '#d98a4a'], [1, '#2a170e']]);
      glow(ctx, w * 0.5, h * 0.66, w * 0.5, 'rgba(255,190,110,0.55)');
      const k = w / 1000;
      const base = h * 0.8;
      ctx.fillStyle = '#1a0e09';
      const cols = [[0.08, 0.5], [0.24, 0.42], [0.4, 0.3], [0.6, 0.33], [0.76, 0.47], [0.92, 0.25]];
      cols.forEach(([fx, top]) => {
        const cx = w * fx, cw = 62 * k, ty = h * top + r() * 40 * k;
        ctx.fillRect(cx - cw / 2, ty, cw, base - ty);
        ctx.fillRect(cx - cw * 0.75, ty - 14 * k, cw * 1.5, 18 * k);
        ctx.fillRect(cx - cw * 0.75, base - 16 * k, cw * 1.5, 16 * k);
      });
      ctx.fillRect(w * 0.36, h * 0.28, w * 0.28, 26 * k);
      ctx.fillRect(0, base, w, h - base);
      ridge(ctx, w, h, base + 20 * k, 20 * k, 2, '#0d0705', r);
    },
  },
  {
    id: 'oasis', label: 'واحة نخيل',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#2a1838'], [0.4, '#b0503e'], [0.6, '#f0a35a'], [0.62, '#5a3a2a'], [1, '#1a0f0a']]);
      glow(ctx, w * 0.62, h * 0.58, w * 0.3, 'rgba(255,220,150,0.8)');
      // ماء مع انعكاس
      ctx.fillStyle = 'rgba(255,190,120,0.25)';
      for (let i = 0; i < 40; i++) ctx.fillRect(w * (0.45 + r() * 0.35), h * (0.63 + r() * 0.1), w * (0.03 + r() * 0.1), 2 * (w / 1000));
      ridge(ctx, w, h, h * 0.78, h * 0.05, 1, '#1a0d08', r, true);
      const palm = (x, y, s, lean) => {
        ctx.strokeStyle = '#0c0604'; ctx.fillStyle = '#0c0604';
        ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
        const tx = x + lean * 120 * s, ty = y - 330 * s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 20 * s, y - 180 * s, tx, ty); ctx.stroke();
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.42 + (r() - 0.5) * 0.2;
          const len = (130 + r() * 50) * s;
          const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.6 + len * 0.45;
          ctx.lineWidth = 3 * s;
          ctx.beginPath(); ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(tx + Math.cos(a) * len * 0.6, ty + Math.sin(a) * len * 0.6 - 30 * s, ex, ey);
          ctx.stroke();
          for (let j = 1; j < 10; j++) {
            const t = j / 10;
            const px = tx + (ex - tx) * t, py = ty + (ey - ty) * t - Math.sin(t * Math.PI) * 30 * s;
            ctx.lineWidth = 2 * s;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 14 * s * Math.cos(a + 1.2), py + 22 * s); ctx.stroke();
          }
        }
      };
      const k = w / 1000;
      palm(w * 0.18, h * 0.84, 1.15 * k, 0.25);
      palm(w * 0.32, h * 0.82, 0.8 * k, -0.15);
      palm(w * 0.88, h * 0.86, 1.0 * k, -0.3);
    },
  },
  {
    id: 'snowpeaks', label: 'جبال مثلجة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#060b18'], [0.5, '#1d3354'], [0.8, '#6b86a8']]);
      stars(ctx, w, h, r, 350, h * 0.45);
      const peak = (bx, by, pw, ph, col, snow) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(bx - pw, h); ctx.lineTo(bx - pw * 0.4, by + ph * 0.5); ctx.lineTo(bx, by); ctx.lineTo(bx + pw * 0.35, by + ph * 0.4); ctx.lineTo(bx + pw, h); ctx.fill();
        ctx.fillStyle = snow;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - pw * 0.22, by + ph * 0.28); ctx.lineTo(bx - pw * 0.08, by + ph * 0.22); ctx.lineTo(bx + pw * 0.05, by + ph * 0.3); ctx.lineTo(bx + pw * 0.2, by + ph * 0.24); ctx.closePath(); ctx.fill();
      };
      peak(w * 0.25, h * 0.42, w * 0.55, h * 0.5, '#2c3e5c', '#dfe9f5');
      peak(w * 0.75, h * 0.36, w * 0.6, h * 0.55, '#22324d', '#f2f6fb');
      peak(w * 0.5, h * 0.55, w * 0.45, h * 0.4, '#18253b', '#c8d6e8');
      ridge(ctx, w, h, h * 0.86, h * 0.03, 1.4, '#e9f0f8', r, true);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 260; i++) { ctx.beginPath(); ctx.arc(r() * w, r() * h, r() * 2.2 * (w / 1000), 0, S_TAU); ctx.fill(); }
    },
  },
  {
    id: 'seaSunrise', label: 'شروق على البحر',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#14203a'], [0.3, '#5a4a7a'], [0.5, '#f29a6a'], [0.56, '#ffd6a0'], [0.56, '#3a3550'], [1, '#0a0c18']]);
      glow(ctx, w * 0.5, h * 0.56, w * 0.45, 'rgba(255,200,120,0.6)');
      ctx.fillStyle = '#fff1c8';
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.56, w * 0.09, Math.PI, 0); ctx.fill();
      for (let i = 0; i < 70; i++) {
        const y = h * 0.565 + Math.pow(r(), 1.6) * h * 0.42;
        const spread = (y - h * 0.56) / (h * 0.44);
        const len = w * (0.02 + r() * 0.12) * (1 + spread);
        ctx.fillStyle = `rgba(255,${190 + r() * 50},${120 + r() * 60},${0.5 - spread * 0.35})`;
        ctx.fillRect(w * 0.5 + (r() - 0.5) * w * (0.15 + spread * 0.6) - len / 2, y, len, (1.5 + spread * 3) * (w / 1000));
      }
    },
  },
  {
    id: 'rainyWindow', label: 'نافذة ممطرة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0b1220'], [1, '#1b2232']]);
      const cols = ['255,170,80', '255,120,90', '120,190,255', '255,220,140', '200,120,255'];
      for (let i = 0; i < 70; i++) {
        const c = cols[Math.floor(r() * cols.length)];
        glow(ctx, r() * w, h * (0.25 + r() * 0.7), w * (0.03 + r() * 0.09), `rgba(${c},${0.18 + r() * 0.3})`);
      }
      ctx.fillStyle = 'rgba(10,16,28,0.35)';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        const x = r() * w, y = r() * h, s = (1 + r() * r() * 7) * (w / 1000);
        ctx.fillStyle = 'rgba(200,220,255,0.18)';
        ctx.beginPath(); ctx.ellipse(x, y, s, s * 1.25, 0, 0, S_TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.4, s * 0.3, 0, S_TAU); ctx.fill();
        if (s > 4 * (w / 1000) && r() < 0.5) {
          ctx.strokeStyle = 'rgba(200,220,255,0.12)'; ctx.lineWidth = s * 0.6;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 10, y + h * (0.05 + r() * 0.15)); ctx.stroke();
        }
      }
    },
  },
  {
    id: 'goldenClouds', label: 'غيوم ذهبية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#2a1a2e'], [0.5, '#a0583a'], [1, '#f2c27a']]);
      glow(ctx, w * 0.55, h * 0.75, w * 0.6, 'rgba(255,230,160,0.6)');
      for (let layer = 0; layer < 5; layer++) {
        const y0 = h * (0.15 + layer * 0.17);
        const tone = 40 + layer * 30;
        for (let i = 0; i < 34; i++) {
          const x = r() * w * 1.2 - w * 0.1, y = y0 + (r() - 0.5) * h * 0.08, R = w * (0.06 + r() * 0.1);
          const g = ctx.createRadialGradient(x, y - R * 0.3, 0, x, y, R);
          g.addColorStop(0, `rgba(255,${180 + layer * 12},${tone + 60},0.3)`);
          g.addColorStop(0.7, `rgba(${150 + layer * 20},${70 + layer * 25},${tone},0.25)`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.save(); ctx.translate(x, y); ctx.scale(2.2, 0.8); ctx.translate(-x, -y);
          ctx.beginPath(); ctx.arc(x, y, R, 0, S_TAU); ctx.fill();
          ctx.restore();
        }
      }
    },
  },
  {
    id: 'foggyRoad', label: 'طريق في الضباب',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#5d6670'], [0.45, '#9aa3a8'], [1, '#1b1e22']]);
      const vy = h * 0.46;
      ctx.fillStyle = '#26292d';
      ctx.beginPath(); ctx.moveTo(w * 0.48, vy); ctx.lineTo(w * 0.52, vy); ctx.lineTo(w * 0.95, h); ctx.lineTo(w * 0.05, h); ctx.fill();
      ctx.fillStyle = 'rgba(230,220,180,0.55)';
      for (let i = 0; i < 12; i++) {
        const t0 = Math.pow(i / 12, 1.8), t1 = Math.pow((i + 0.5) / 12, 1.8);
        const y0 = vy + (h - vy) * t0, y1 = vy + (h - vy) * t1;
        const hw0 = w * 0.004 * (1 + t0 * 4), hw1 = w * 0.004 * (1 + t1 * 4);
        ctx.beginPath(); ctx.moveTo(w / 2 - hw0, y0); ctx.lineTo(w / 2 + hw0, y0); ctx.lineTo(w / 2 + hw1, y1); ctx.lineTo(w / 2 - hw1, y1); ctx.fill();
      }
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 9; i++) {
          const t = Math.pow((i + 1) / 9, 1.6);
          const x = w / 2 + side * (w * 0.06 + t * w * 0.55);
          const y = vy + (h - vy) * t * 0.9;
          const th = h * (0.06 + t * 0.55);
          const a = 0.25 + t * 0.7;
          ctx.fillStyle = `rgba(20,24,26,${a})`;
          ctx.fillRect(x - 3 * t * (w / 300), y - th, 6 * t * (w / 300) + 2, th);
          ctx.beginPath(); ctx.moveTo(x, y - th * 1.1); ctx.lineTo(x - th * 0.18, y - th * 0.35); ctx.lineTo(x + th * 0.18, y - th * 0.35); ctx.fill();
        }
      }
      const f = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.7);
      f.addColorStop(0, 'rgba(170,178,184,0)'); f.addColorStop(0.5, 'rgba(170,178,184,0.55)'); f.addColorStop(1, 'rgba(170,178,184,0)');
      ctx.fillStyle = f; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'goldFoil', label: 'رقائق ذهبية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#6b4a1a'], [0.5, '#c9a04a'], [1, '#5a3c12']]);
      for (let i = 0; i < 380; i++) {
        const x = r() * w, y = r() * h, s = w * (0.02 + r() * 0.08);
        const l = r();
        ctx.fillStyle = l > 0.6 ? `rgba(255,236,170,${0.15 + r() * 0.3})` : `rgba(70,45,10,${0.1 + r() * 0.25})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let j = 0; j < 4; j++) ctx.lineTo(x + (r() - 0.5) * s * 2, y + (r() - 0.5) * s * 2);
        ctx.closePath(); ctx.fill();
      }
      glow(ctx, w * 0.3, h * 0.25, w * 0.5, 'rgba(255,240,190,0.35)');
    },
  },
  {
    id: 'artDeco', label: 'آرت ديكو',
    draw(ctx, w, h) {
      ctx.fillStyle = '#0b0b0d'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000;
      const R = 110 * k;
      ctx.strokeStyle = 'rgba(222,188,120,0.9)'; ctx.lineWidth = 2.4 * k;
      for (let row = 0; row * R * 0.5 < h + R; row++) {
        const y = row * R * 0.5;
        for (let col = -1; col * R < w + R; col++) {
          const x = col * R + (row % 2 ? R / 2 : 0);
          for (let ring = 1; ring <= 4; ring++) {
            ctx.beginPath(); ctx.arc(x, y, (R / 2) * (ring / 4), Math.PI, 0); ctx.stroke();
          }
          ctx.fillStyle = '#0b0b0d';
        }
      }
      const v = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.7);
      v.addColorStop(0, 'rgba(11,11,13,0.55)'); v.addColorStop(0.5, 'rgba(11,11,13,0.05)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'smoke', label: 'دخان ملوّن',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#060508'; ctx.fillRect(0, 0, w, h);
      const cols = ['180,60,255', '255,80,140', '60,160,255', '255,150,60'];
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 4; s++) {
        const c = cols[s];
        let x = w * (0.2 + r() * 0.6), y = h;
        for (let i = 0; i < 90; i++) {
          x += (r() - 0.5) * w * 0.06 + Math.sin(i * 0.15 + s) * w * 0.012;
          y -= h * 0.011;
          glow(ctx, x, y, w * (0.04 + i * 0.0018), `rgba(${c},${0.05})`);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  },
  {
    id: 'papyrus', label: 'ورق بردي',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#c9a96a'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const x = r() * w;
        ctx.fillStyle = `rgba(${r() < 0.5 ? '120,85,35' : '235,210,150'},${0.08 + r() * 0.12})`;
        ctx.fillRect(x, 0, (2 + r() * 10) * (w / 1000), h);
      }
      for (let i = 0; i < 160; i++) {
        const y = r() * h;
        ctx.fillStyle = `rgba(${r() < 0.5 ? '120,85,35' : '235,210,150'},${0.05 + r() * 0.08})`;
        ctx.fillRect(0, y, w, (2 + r() * 8) * (w / 1000));
      }
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(70,40,10,0.65)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'arabesque', label: 'أرابيسك كامل',
    draw(ctx, w, h) {
      ctx.fillStyle = '#0d1a1a'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000, S = 125 * k;
      ctx.strokeStyle = 'rgba(222,188,120,0.85)'; ctx.lineWidth = 2.6 * k;
      const star = (cx, cy, R) => {
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const a = (i * Math.PI) / 8 - Math.PI / 2;
          const rr = i % 2 ? R * 0.62 : R;
          const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.stroke();
      };
      for (let y = 0; y < h + S; y += S) {
        for (let x = 0; x < w + S; x += S) {
          star(x, y, S * 0.48);
          star(x, y, S * 0.28);
          ctx.beginPath(); ctx.moveTo(x + S * 0.48, y); ctx.lineTo(x + S * 0.52, y); ctx.stroke();
          ctx.save(); ctx.translate(x + S / 2, y + S / 2); ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-S * 0.14, -S * 0.14, S * 0.28, S * 0.28); ctx.restore();
        }
      }
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.15, w / 2, h / 2, h * 0.7);
      v.addColorStop(0, 'rgba(13,26,26,0.5)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'grainGradient', label: 'تدرّج حبيبي',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1b1446'], [0.5, '#c2416b'], [1, '#f6a457']]);
      glow(ctx, w * 0.2, h * 0.3, w * 0.7, 'rgba(90,60,255,0.45)');
      glow(ctx, w * 0.85, h * 0.8, w * 0.6, 'rgba(255,210,120,0.4)');
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (r() - 0.5) * 38;
        d[i] += n; d[i + 1] += n; d[i + 2] += n;
      }
      ctx.putImageData(img, 0, 0);
    },
  },
  {
    id: 'stormSky', label: 'سماء عاصفة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#07090f'], [0.6, '#1d2433'], [1, '#0a0c12']]);
      for (let i = 0; i < 90; i++) {
        const x = r() * w, y = r() * h * 0.7, R = w * (0.08 + r() * 0.15);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${60 + r() * 40},${70 + r() * 40},${95 + r() * 40},0.35)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, S_TAU); ctx.fill();
      }
      const bolt = (x, y, len, width, depth) => {
        ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x, y);
        let cx = x, cy = y;
        const steps = 14;
        for (let i = 0; i < steps; i++) {
          cx += (r() - 0.5) * w * 0.06; cy += len / steps;
          ctx.lineTo(cx, cy);
          if (depth < 2 && r() < 0.15) { ctx.stroke(); bolt(cx, cy, len * 0.4, width * 0.5, depth + 1); ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(cx, cy); }
        }
        ctx.stroke();
      };
      glow(ctx, w * 0.62, h * 0.35, w * 0.45, 'rgba(160,190,255,0.25)');
      ctx.strokeStyle = 'rgba(225,235,255,0.95)'; ctx.shadowColor = '#9fbaff'; ctx.shadowBlur = 25 * (w / 1000);
      bolt(w * 0.6, h * 0.12, h * 0.6, 4 * (w / 1000), 0);
      ctx.shadowBlur = 0;
      ridge(ctx, w, h, h * 0.88, h * 0.04, 1.5, '#040508', r);
    },
  },
  {
    id: 'lanterns', label: 'فوانيس رمضان',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0a0718'], [0.7, '#24153a'], [1, '#120a1c']]);
      stars(ctx, w, h, r, 200, h);
      const k = w / 1000;
      const lantern = (x, len, s) => {
        ctx.strokeStyle = 'rgba(212,175,106,0.6)'; ctx.lineWidth = 1.5 * k;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, len); ctx.stroke();
        const y = len;
        glow(ctx, x, y + 70 * s, 200 * s, 'rgba(255,170,60,0.35)');
        ctx.fillStyle = '#b8914a';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 26 * s, y + 30 * s); ctx.lineTo(x + 26 * s, y + 30 * s); ctx.fill();
        const body = ctx.createLinearGradient(x - 34 * s, 0, x + 34 * s, 0);
        body.addColorStop(0, '#7a3a10'); body.addColorStop(0.5, '#ffcf6a'); body.addColorStop(1, '#7a3a10');
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.moveTo(x - 26 * s, y + 30 * s); ctx.lineTo(x - 36 * s, y + 80 * s); ctx.lineTo(x - 22 * s, y + 125 * s); ctx.lineTo(x + 22 * s, y + 125 * s); ctx.lineTo(x + 36 * s, y + 80 * s); ctx.lineTo(x + 26 * s, y + 30 * s); ctx.fill();
        ctx.strokeStyle = '#5a3a12'; ctx.lineWidth = 2 * s;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 14 * s, y + 32 * s); ctx.lineTo(x + i * 12 * s, y + 123 * s); ctx.stroke(); }
        ctx.fillStyle = '#b8914a';
        ctx.beginPath(); ctx.moveTo(x - 22 * s, y + 125 * s); ctx.lineTo(x, y + 150 * s); ctx.lineTo(x + 22 * s, y + 125 * s); ctx.fill();
      };
      lantern(w * 0.2, h * 0.12, 1.1 * k);
      lantern(w * 0.45, h * 0.04, 0.8 * k);
      lantern(w * 0.7, h * 0.18, 1.3 * k);
      lantern(w * 0.9, h * 0.06, 0.7 * k);
      ctx.fillStyle = '#f3ead2';
      ctx.beginPath(); ctx.arc(w * 0.82, h * 0.72, w * 0.1, 0, S_TAU); ctx.fill();
      ctx.fillStyle = '#1b1030';
      ctx.beginPath(); ctx.arc(w * 0.86, h * 0.7, w * 0.09, 0, S_TAU); ctx.fill();
    },
  },
  {
    id: 'aurora', label: 'شفق قطبي',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#020611'], [0.7, '#0a1a2a'], [1, '#02050a']]);
      stars(ctx, w, h, r, 450, h * 0.7);
      ctx.globalCompositeOperation = 'lighter';
      for (let band = 0; band < 3; band++) {
        const col = ['60,255,170', '90,200,255', '170,90,255'][band];
        for (let i = 0; i < 120; i++) {
          const t = i / 120;
          const x = t * w;
          const y = h * (0.28 + band * 0.07) + Math.sin(t * 5 + band) * h * 0.07;
          const g = ctx.createLinearGradient(x, y - h * 0.22, x, y);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${col},${0.05 + r() * 0.04})`);
          ctx.fillStyle = g;
          ctx.fillRect(x, y - h * 0.22, w / 100, h * 0.22 + 4);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ridge(ctx, w, h, h * 0.78, h * 0.08, 1.2, '#050a10', r);
      ridge(ctx, w, h, h * 0.88, h * 0.04, 2, '#020406', r);
    },
  },
  {
    id: 'oldPaper', label: 'ورق عتيق',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#e4d3b0'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) glow(ctx, r() * w, r() * h, w * (0.05 + r() * 0.18), `rgba(150,105,50,${0.06 + r() * 0.1})`);
      const img = ctx.getImageData(0, 0, w, h); const d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      ctx.putImageData(img, 0, 0);
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, h * 0.72);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(90,55,15,0.6)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'bokeh', label: 'أضواء ذهبية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0a0805'], [1, '#1a120a']]);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 110; i++) {
        const x = r() * w, y = r() * h, R = w * (0.015 + r() * r() * 0.08);
        const a = 0.08 + r() * 0.25;
        ctx.fillStyle = `rgba(255,${170 + r() * 60},${70 + r() * 60},${a})`;
        ctx.beginPath(); ctx.arc(x, y, R, 0, S_TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255,220,150,${a * 0.8})`; ctx.lineWidth = 1.5 * (w / 1000);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  },
  {
    id: 'caravan', label: 'قافلة في الصحراء',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#3a1a20'], [0.45, '#d0603a'], [0.62, '#ffc070'], [1, '#ffd890']]);
      glow(ctx, w * 0.3, h * 0.6, w * 0.3, 'rgba(255,240,190,0.9)');
      ridge(ctx, w, h, h * 0.7, h * 0.07, 0.9, '#7a3a20', r, true);
      ridge(ctx, w, h, h * 0.8, h * 0.05, 1.4, '#3a180c', r, true);
      const k = w / 1000;
      const camel = (x, y, s) => {
        ctx.fillStyle = '#1a0a05'; ctx.strokeStyle = '#1a0a05'; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.ellipse(x, y, 42 * s, 20 * s, 0, 0, S_TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + 2 * s, y - 18 * s, 18 * s, 16 * s, 0, 0, S_TAU); ctx.fill();
        ctx.lineWidth = 8 * s;
        ctx.beginPath(); ctx.moveTo(x - 36 * s, y - 5 * s); ctx.quadraticCurveTo(x - 60 * s, y - 20 * s, x - 62 * s, y - 45 * s); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x - 68 * s, y - 46 * s, 12 * s, 6 * s, -0.2, 0, S_TAU); ctx.fill();
        ctx.lineWidth = 5 * s;
        [-28, -18, 22, 32].forEach((dx) => { ctx.beginPath(); ctx.moveTo(x + dx * s, y + 10 * s); ctx.lineTo(x + dx * s + 2 * s, y + 58 * s); ctx.stroke(); });
        ctx.lineWidth = 6 * s;
        ctx.beginPath(); ctx.moveTo(x + 2 * s, y - 34 * s); ctx.lineTo(x + 2 * s, y - 62 * s); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + 2 * s, y - 68 * s, 7 * s, 0, S_TAU); ctx.fill();
      };
      [[0.3, 0.73, 1], [0.48, 0.725, 0.9], [0.64, 0.72, 0.8], [0.78, 0.716, 0.7]].forEach(([fx, fy, s]) => camel(w * fx, h * fy, s * k));
    },
  },
  {
    id: 'inkSplash', label: 'حبر على ورق',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#efe6d4'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0d0b0a';
      const blob = (cx, cy, R, n) => {
        const ph = [r() * 6, r() * 6, r() * 6];
        const pts = [];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * S_TAU;
          const rr = R * (0.82 + 0.12 * Math.sin(a * 3 + ph[0]) + 0.08 * Math.sin(a * 7 + ph[1]) + 0.05 * Math.sin(a * 13 + ph[2]));
          pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
        ctx.beginPath();
        pts.forEach(([x, y], i) => {
          const [nx, ny] = pts[(i + 1) % n];
          if (i === 0) ctx.moveTo((x + nx) / 2, (y + ny) / 2);
          else ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
        });
        ctx.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
        ctx.closePath(); ctx.fill();
      };
      blob(w * 0.55, h * 0.62, w * 0.32, 60);
      for (let i = 0; i < 70; i++) {
        const a = r() * S_TAU, d = w * (0.3 + r() * 0.35);
        blob(w * 0.55 + Math.cos(a) * d, h * 0.62 + Math.sin(a) * d, w * (0.004 + r() * r() * 0.03), 12);
      }
    },
  },
  // ═════════════ أمنية وعسكرية وبحثية ═════════════
  {
    id: 'radar', label: 'شاشة رادار', cat: 'security',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#020a05'; ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h * 0.5, R = w * 0.46, k = w / 1000;
      ctx.strokeStyle = 'rgba(60,255,140,0.07)'; ctx.lineWidth = 1 * k;
      for (let x = 0; x < w; x += 40 * k) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 40 * k) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      glow(ctx, cx, cy, R * 1.1, 'rgba(30,200,100,0.12)');
      ctx.strokeStyle = 'rgba(80,255,150,0.45)'; ctx.lineWidth = 2 * k;
      for (let i = 1; i <= 5; i++) { ctx.beginPath(); ctx.arc(cx, cy, (R * i) / 5, 0, S_TAU); ctx.stroke(); }
      ctx.lineWidth = 1 * k;
      for (let a = 0; a < 12; a++) { const t = (a * Math.PI) / 6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R); ctx.stroke(); }
      for (let a = 0; a < 72; a++) { const t = (a * Math.PI) / 36, l = a % 6 ? 10 : 22; ctx.beginPath(); ctx.moveTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R); ctx.lineTo(cx + Math.cos(t) * (R - l * k), cy + Math.sin(t) * (R - l * k)); ctx.stroke(); }
      const sweep = -0.6;
      for (let i = 0; i < 60; i++) {
        const a0 = sweep - (i * 0.9) / 60;
        ctx.fillStyle = `rgba(60,255,140,${0.22 * (1 - i / 60)})`;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0 - 0.016, a0); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(160,255,200,0.9)'; ctx.lineWidth = 2.5 * k;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R); ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const a = r() * S_TAU, d = R * (0.2 + r() * 0.75);
        glow(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 14 * k, 'rgba(120,255,170,0.9)');
      }
    },
  },
  {
    id: 'tacticalMap', label: 'خريطة تكتيكية', cat: 'security',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1c2418'], [1, '#0e130c']]);
      const k = w / 1000;
      // خطوط كنتور: منحنيات مغلقة مشوّهة حول عدة قمم
      const peaks = [[0.3, 0.3], [0.72, 0.55], [0.4, 0.8]].map(([x, y]) => [x * w, y * h]);
      peaks.forEach(([px, py], pi) => {
        const ph = r() * 10;
        for (let ring = 1; ring < 16; ring++) {
          const base = ring * 34 * k;
          ctx.strokeStyle = ring % 5 === 0 ? 'rgba(190,200,140,0.45)' : 'rgba(170,185,120,0.2)';
          ctx.lineWidth = (ring % 5 === 0 ? 2 : 1) * k;
          ctx.beginPath();
          for (let i = 0; i <= 90; i++) {
            const a = (i / 90) * S_TAU;
            const rr = base * (1 + 0.18 * Math.sin(a * 3 + ph + pi) + 0.1 * Math.sin(a * 5 + ring * 0.3));
            const x = px + Math.cos(a) * rr * 1.2, y = py + Math.sin(a) * rr;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
      });
      ctx.strokeStyle = 'rgba(220,220,180,0.18)'; ctx.lineWidth = 1 * k;
      for (let x = 0; x < w; x += 125 * k) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 125 * k) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // مسار وأهداف
      ctx.strokeStyle = 'rgba(255,90,60,0.85)'; ctx.lineWidth = 4 * k; ctx.setLineDash([18 * k, 12 * k]);
      ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.9); ctx.bezierCurveTo(w * 0.3, h * 0.6, w * 0.6, h * 0.75, w * 0.7, h * 0.45); ctx.stroke();
      ctx.setLineDash([]);
      [[0.7, 0.45], [0.3, 0.3]].forEach(([x, y]) => {
        ctx.strokeStyle = 'rgba(255,90,60,0.95)'; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.arc(x * w, y * h, 26 * k, 0, S_TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x * w - 40 * k, y * h); ctx.lineTo(x * w + 40 * k, y * h); ctx.moveTo(x * w, y * h - 40 * k); ctx.lineTo(x * w, y * h + 40 * k); ctx.stroke();
      });
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'camoWood', label: 'تمويه غابي', cat: 'military',
    draw(ctx, w, h, r) { camo(ctx, w, h, r, ['#4b5320', '#2f3a1e', '#6b5a3a', '#1c1f14']); },
  },
  {
    id: 'camoDesert', label: 'تمويه صحراوي', cat: 'military',
    draw(ctx, w, h, r) { camo(ctx, w, h, r, ['#c2a878', '#a68a5b', '#8a6f45', '#d9c49a']); },
  },
  {
    id: 'camoDigital', label: 'تمويه رقمي', cat: 'military',
    draw(ctx, w, h, r) {
      const cols = ['#5b6340', '#3d452b', '#7a7656', '#272b1c'];
      const px = Math.round(w / 90);
      ctx.fillStyle = cols[0]; ctx.fillRect(0, 0, w, h);
      for (let c = 1; c < 4; c++) {
        for (let i = 0; i < 160; i++) {
          let x = Math.floor((r() * w) / px) * px, y = Math.floor((r() * h) / px) * px;
          ctx.fillStyle = cols[c];
          for (let j = 0; j < 14; j++) {
            ctx.fillRect(x, y, px * (1 + Math.floor(r() * 3)), px * (1 + Math.floor(r() * 2)));
            x += (Math.floor(r() * 3) - 1) * px; y += (Math.floor(r() * 3) - 1) * px;
          }
        }
      }
    },
  },
  {
    id: 'hud', label: 'واجهة تكتيكية', cat: 'security',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#03101a'], [1, '#061c2a']]);
      const k = w / 1000, c = 'rgba(90,220,255,';
      glow(ctx, w / 2, h / 2, w * 0.6, 'rgba(40,160,220,0.18)');
      ctx.strokeStyle = c + '0.6)'; ctx.lineWidth = 2 * k;
      const cx = w / 2, cy = h * 0.5;
      ctx.beginPath(); ctx.arc(cx, cy, w * 0.22, 0, S_TAU); ctx.stroke();
      ctx.setLineDash([6 * k, 8 * k]); ctx.beginPath(); ctx.arc(cx, cy, w * 0.3, 0, S_TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.lineWidth = 3 * k;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx, cy, w * 0.36, (i * Math.PI) / 2 + 0.25, (i * Math.PI) / 2 + 1.3); ctx.stroke(); }
      ctx.lineWidth = 1.5 * k;
      ctx.beginPath(); ctx.moveTo(cx - w * 0.45, cy); ctx.lineTo(cx - w * 0.08, cy); ctx.moveTo(cx + w * 0.08, cy); ctx.lineTo(cx + w * 0.45, cy);
      ctx.moveTo(cx, cy - w * 0.45); ctx.lineTo(cx, cy - w * 0.08); ctx.moveTo(cx, cy + w * 0.08); ctx.lineTo(cx, cy + w * 0.45); ctx.stroke();
      // أقواس الزوايا
      const m = 50 * k, L = 120 * k;
      ctx.lineWidth = 4 * k; ctx.strokeStyle = c + '0.8)';
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.beginPath(); ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y); ctx.stroke();
      });
      // مسطرة بوصلة
      ctx.lineWidth = 1.5 * k; ctx.strokeStyle = c + '0.55)';
      for (let i = 0; i <= 40; i++) { const x = w * 0.2 + (w * 0.6 * i) / 40, l = i % 5 ? 10 : 22; ctx.beginPath(); ctx.moveTo(x, h * 0.08); ctx.lineTo(x, h * 0.08 + l * k); ctx.stroke(); }
      // أعمدة بيانات
      for (let i = 0; i < 18; i++) { ctx.fillStyle = c + (0.2 + r() * 0.5) + ')'; ctx.fillRect(w * 0.06 + i * 14 * k, h * 0.9 - r() * 90 * k, 8 * k, 4 * k + r() * 90 * k); }
      for (let i = 0; i < 6; i++) { ctx.fillStyle = c + '0.35)'; ctx.fillRect(w * 0.7, h * (0.82 + i * 0.022), w * (0.08 + r() * 0.16), 6 * k); }
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let y = 0; y < h; y += 4 * k) ctx.fillRect(0, y, w, 1.5 * k);
    },
  },
  {
    id: 'dossier', label: 'ملف سرّي', cat: 'security',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#c9a66b'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 20; i++) glow(ctx, r() * w, r() * h, w * (0.1 + r() * 0.2), `rgba(120,80,30,${0.05 + r() * 0.08})`);
      const k = w / 1000;
      // ورقة داخلية بخطوط محجوبة
      ctx.save(); ctx.translate(w * 0.5, h * 0.55); ctx.rotate(-0.03);
      ctx.fillStyle = '#efe8d8'; ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 20 * k;
      ctx.fillRect(-w * 0.38, -h * 0.36, w * 0.76, h * 0.72); ctx.shadowBlur = 0;
      for (let y = -h * 0.3; y < h * 0.32; y += 34 * k) {
        let x = -w * 0.33;
        while (x < w * 0.32) {
          const len = (40 + r() * 140) * k;
          ctx.fillStyle = r() < 0.35 ? '#111' : 'rgba(60,55,50,0.35)';
          ctx.fillRect(x, y, Math.min(len, w * 0.33 - x), r() < 0.35 ? 20 * k : 6 * k);
          x += len + 14 * k;
        }
      }
      ctx.restore();
      // ختم أحمر وشريط
      ctx.save(); ctx.translate(w * 0.7, h * 0.22); ctx.rotate(-0.25);
      ctx.strokeStyle = 'rgba(180,20,20,0.75)'; ctx.lineWidth = 8 * k;
      ctx.strokeRect(-150 * k, -55 * k, 300 * k, 110 * k); ctx.lineWidth = 3 * k; ctx.strokeRect(-135 * k, -42 * k, 270 * k, 84 * k);
      ctx.restore();
      ctx.fillStyle = '#9a7b45'; ctx.fillRect(0, h * 0.07, w * 0.35, 40 * k);
    },
  },
  {
    id: 'fingerprint', label: 'بصمة', cat: 'research',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#04080e'], [1, '#0a1622']]);
      const k = w / 1000, cx = w * 0.5, cy = h * 0.52;
      ctx.strokeStyle = 'rgba(80,200,255,0.55)'; ctx.lineCap = 'round';
      for (let i = 1; i < 42; i++) {
        const rr = i * 9 * k;
        ctx.lineWidth = 3 * k;
        ctx.beginPath();
        let started = false;
        for (let a = 0; a <= S_TAU; a += 0.04) {
          if (Math.sin(a * 3 + i * 0.7) > 0.93 && r() < 0.5) { started = false; continue; } // انقطاعات طبيعية
          const x = cx + Math.cos(a) * rr * 0.78 * (1 + 0.05 * Math.sin(a * 2 + i * 0.2));
          const y = cy + Math.sin(a) * rr * (1 + 0.08 * Math.cos(a * 3));
          if (y > cy + h * 0.32) { started = false; continue; }
          started ? ctx.lineTo(x, y) : ctx.moveTo(x, y); started = true;
        }
        ctx.stroke();
      }
      const sy = cy - h * 0.05;
      const g = ctx.createLinearGradient(0, sy - 60 * k, 0, sy + 6 * k);
      g.addColorStop(0, 'rgba(80,220,255,0)'); g.addColorStop(1, 'rgba(120,240,255,0.55)');
      ctx.fillStyle = g; ctx.fillRect(0, sy - 60 * k, w, 66 * k);
      ctx.fillStyle = 'rgba(180,250,255,0.9)'; ctx.fillRect(0, sy, w, 3 * k);
    },
  },
  {
    id: 'nightVision', label: 'رؤية ليلية', cat: 'security',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0b2a0b'], [0.6, '#123d12'], [1, '#061806']]);
      const k = w / 1000;
      // مبانٍ ضبابية
      for (let i = 0; i < 9; i++) { ctx.fillStyle = `rgba(20,${60 + r() * 40},20,0.8)`; const bw = w * (0.08 + r() * 0.12); ctx.fillRect(r() * w, h * (0.45 + r() * 0.2), bw, h); }
      glow(ctx, w * 0.6, h * 0.45, w * 0.5, 'rgba(160,255,140,0.25)');
      const img = ctx.getImageData(0, 0, w, h); const d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 60; d[i] += n * 0.4; d[i + 1] += n; d[i + 2] += n * 0.3; }
      ctx.putImageData(img, 0, 0);
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.62);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.95)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(190,255,170,0.7)'; ctx.lineWidth = 2 * k;
      ctx.beginPath(); ctx.moveTo(w / 2 - 60 * k, h / 2); ctx.lineTo(w / 2 + 60 * k, h / 2); ctx.moveTo(w / 2, h / 2 - 60 * k); ctx.lineTo(w / 2, h / 2 + 60 * k); ctx.stroke();
      ctx.fillStyle = 'rgba(255,60,40,0.9)'; ctx.beginPath(); ctx.arc(w * 0.1, h * 0.06, 12 * k, 0, S_TAU); ctx.fill();
    },
  },
  {
    id: 'cyber', label: 'أمن سيبراني', cat: 'security',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#020806'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000, fs = 22 * k;
      ctx.font = `${fs}px monospace`; ctx.textAlign = 'center';
      for (let x = fs / 2; x < w; x += fs * 1.1) {
        const len = 8 + r() * 50, y0 = r() * h;
        for (let j = 0; j < len; j++) {
          const a = j / len;
          ctx.fillStyle = j === Math.floor(len) - 1 ? 'rgba(200,255,220,0.95)' : `rgba(40,255,120,${0.05 + a * 0.5})`;
          ctx.fillText(r() < 0.5 ? '0' : '1', x, (y0 + j * fs) % h);
        }
      }
      glow(ctx, w / 2, h * 0.45, w * 0.45, 'rgba(0,0,0,0.75)');
      // قفل
      const cx = w / 2, cy = h * 0.45;
      ctx.strokeStyle = 'rgba(80,255,160,0.95)'; ctx.lineWidth = 14 * k; ctx.shadowColor = '#3cff9a'; ctx.shadowBlur = 30 * k;
      ctx.beginPath(); ctx.arc(cx, cy - 50 * k, 70 * k, Math.PI, 0); ctx.stroke();
      ctx.strokeRect(cx - 105 * k, cy - 50 * k, 210 * k, 170 * k);
      ctx.beginPath(); ctx.arc(cx, cy + 20 * k, 16 * k, 0, S_TAU); ctx.moveTo(cx, cy + 36 * k); ctx.lineTo(cx, cy + 75 * k); ctx.stroke();
      ctx.shadowBlur = 0;
    },
  },
  {
    id: 'circuit', label: 'دائرة إلكترونية', cat: 'research',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#04140f'], [1, '#021009']]);
      const k = w / 1000, step = 40 * k;
      ctx.lineCap = 'round';
      for (let n = 0; n < 70; n++) {
        let x = Math.round((r() * w) / step) * step, y = Math.round((r() * h) / step) * step;
        const a = 0.25 + r() * 0.55;
        ctx.strokeStyle = `rgba(70,230,170,${a})`; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.moveTo(x, y);
        let dir = Math.floor(r() * 4);
        for (let s = 0; s < 4 + r() * 8; s++) {
          const len = step * (1 + Math.floor(r() * 4));
          const dx = [1, 0, -1, 0][dir], dy = [0, 1, 0, -1][dir];
          if (r() < 0.5) { x += dx * len; y += dy * len; } else { x += dx * len * 0.7 + (dir % 2 ? len * 0.7 : 0); y += dy * len * 0.7 + (dir % 2 ? 0 : len * 0.7); }
          ctx.lineTo(x, y);
          dir = (dir + (r() < 0.5 ? 1 : 3)) % 4;
        }
        ctx.stroke();
        ctx.fillStyle = `rgba(120,255,200,${a + 0.2})`;
        ctx.beginPath(); ctx.arc(x, y, 7 * k, 0, S_TAU); ctx.fill();
        ctx.fillStyle = '#021009'; ctx.beginPath(); ctx.arc(x, y, 3 * k, 0, S_TAU); ctx.fill();
      }
      ctx.fillStyle = '#0b2a20'; ctx.strokeStyle = 'rgba(120,255,200,0.8)'; ctx.lineWidth = 3 * k;
      ctx.fillRect(w * 0.35, h * 0.42, w * 0.3, w * 0.3); ctx.strokeRect(w * 0.35, h * 0.42, w * 0.3, w * 0.3);
      glow(ctx, w * 0.5, h * 0.42 + w * 0.15, w * 0.35, 'rgba(60,255,170,0.18)');
    },
  },
  {
    id: 'evidenceBoard', label: 'لوحة التحقيق', cat: 'research',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#7a5532'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '40,25,10' : '200,160,110'},${0.15 + r() * 0.2})`; ctx.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
      const k = w / 1000;
      const pins = [];
      for (let i = 0; i < 9; i++) {
        const x = w * (0.12 + (i % 3) * 0.36) + (r() - 0.5) * 80 * k, y = h * (0.12 + Math.floor(i / 3) * 0.32) + (r() - 0.5) * 80 * k;
        const pw = (150 + r() * 70) * k, ph = (r() < 0.5 ? 1.2 : 0.8) * pw;
        ctx.save(); ctx.translate(x, y); ctx.rotate((r() - 0.5) * 0.25);
        ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14 * k; ctx.shadowOffsetY = 6 * k;
        ctx.fillStyle = r() < 0.4 ? '#e9e2cf' : r() < 0.5 ? '#3a3a3a' : '#f3e7a0'; ctx.fillRect(-pw / 2, 0, pw, ph);
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        for (let l = 0; l < 5; l++) ctx.fillRect(-pw * 0.38, ph * (0.2 + l * 0.14), pw * (0.4 + r() * 0.35), 4 * k);
        ctx.restore();
        pins.push([x, y + 10 * k]);
      }
      ctx.strokeStyle = 'rgba(200,20,20,0.9)'; ctx.lineWidth = 3.5 * k;
      [[0, 4], [4, 8], [1, 4], [4, 6], [2, 5], [3, 7]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...pins[a]); ctx.quadraticCurveTo((pins[a][0] + pins[b][0]) / 2, (pins[a][1] + pins[b][1]) / 2 + 30 * k, ...pins[b]); ctx.stroke(); });
      pins.forEach(([x, y]) => { ctx.fillStyle = '#c0161a'; ctx.beginPath(); ctx.arc(x, y, 10 * k, 0, S_TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(x - 3 * k, y - 3 * k, 3 * k, 0, S_TAU); ctx.fill(); });
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'battlefield', label: 'ساحة معركة', cat: 'military',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1a0f0c'], [0.45, '#7a2f12'], [0.7, '#d0672a'], [1, '#1a0b05']]);
      for (let i = 0; i < 70; i++) {
        const x = r() * w, y = h * (0.15 + r() * 0.55), R = w * (0.06 + r() * 0.16);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${30 + r() * 30},${20 + r() * 20},${15 + r() * 15},0.45)`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, S_TAU); ctx.fill();
      }
      glow(ctx, w * 0.35, h * 0.68, w * 0.25, 'rgba(255,170,60,0.55)');
      // مبانٍ مدمّرة
      const base = h * 0.78, k = w / 1000;
      ctx.fillStyle = '#0c0705';
      let x = 0;
      while (x < w) {
        const bw = (60 + r() * 140) * k, bh = (80 + r() * 260) * k;
        ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base - bh);
        for (let j = 1; j <= 5; j++) ctx.lineTo(x + (bw * j) / 5, base - bh + (r() - 0.3) * bh * 0.35);
        ctx.lineTo(x + bw, base); ctx.closePath(); ctx.fill();
        x += bw + r() * 30 * k;
      }
      ctx.fillRect(0, base, w, h - base);
      ctx.fillStyle = 'rgba(255,180,90,0.8)';
      for (let i = 0; i < 160; i++) { ctx.globalAlpha = r(); ctx.fillRect(r() * w, r() * h * 0.85, 2 * k, 2 * k + r() * 5 * k); }
      ctx.globalAlpha = 1;
    },
  },
  {
    id: 'dna', label: 'حمض نووي', cat: 'research',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#020818'], [1, '#06173a']]);
      for (let i = 0; i < 40; i++) glow(ctx, r() * w, r() * h, w * (0.01 + r() * 0.05), `rgba(80,150,255,${0.08 + r() * 0.15})`);
      const k = w / 1000, cx = w * 0.5, amp = w * 0.2;
      ctx.save(); ctx.translate(cx, h / 2); ctx.rotate(-0.35); ctx.translate(-cx, -h / 2);
      const N = 46;
      for (let i = 0; i < N; i++) {
        const y = -h * 0.1 + (h * 1.2 * i) / N, ph = i * 0.42;
        const x1 = cx + Math.sin(ph) * amp, x2 = cx - Math.sin(ph) * amp;
        const front = Math.cos(ph);
        ctx.strokeStyle = `rgba(140,200,255,${0.25 + 0.3 * Math.abs(front)})`; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
        [[x1, front], [x2, -front]].forEach(([x, f]) => {
          const R = (9 + 6 * f) * k;
          glow(ctx, x, y, R * 3, `rgba(90,180,255,${0.25 + 0.25 * f})`);
          ctx.fillStyle = f > 0 ? '#cfe6ff' : '#4d7fc0';
          ctx.beginPath(); ctx.arc(x, y, R, 0, S_TAU); ctx.fill();
        });
      }
      ctx.restore();
    },
  },
  {
    id: 'network', label: 'شبكة بيانات', cat: 'research',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#050a1a'], [1, '#0a1430']]);
      const k = w / 1000;
      const pts = Array.from({ length: 70 }, () => [r() * w, r() * h, r()]);
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < 190 * k) { ctx.strokeStyle = `rgba(110,170,255,${0.7 * (1 - d / (190 * k))})`; ctx.lineWidth = 1.5 * k; ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke(); }
      }
      pts.forEach(([x, y, s]) => { glow(ctx, x, y, (10 + s * 26) * k, 'rgba(120,190,255,0.5)'); ctx.fillStyle = '#d6e8ff'; ctx.beginPath(); ctx.arc(x, y, (2 + s * 4) * k, 0, S_TAU); ctx.fill(); });
    },
  },
  {
    id: 'blueprint', label: 'مخطط هندسي', cat: 'research',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#0d3a6e'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000;
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1 * k;
      for (let x = 0; x < w; x += 25 * k) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 25 * k) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      for (let x = 0; x < w; x += 125 * k) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 125 * k) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(230,245,255,0.7)'; ctx.lineWidth = 2.5 * k;
      const cx = w * 0.5, cy = h * 0.5;
      ctx.beginPath(); ctx.arc(cx, cy, w * 0.28, 0, S_TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, w * 0.12, 0, S_TAU); ctx.stroke();
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ctx.save(); ctx.translate(cx + Math.cos(a) * w * 0.28, cy + Math.sin(a) * w * 0.28); ctx.rotate(a); ctx.strokeRect(-14 * k, -24 * k, 28 * k, 48 * k); ctx.restore(); }
      ctx.setLineDash([12 * k, 8 * k, 3 * k, 8 * k]); ctx.lineWidth = 1.5 * k;
      ctx.beginPath(); ctx.moveTo(cx - w * 0.4, cy); ctx.lineTo(cx + w * 0.4, cy); ctx.moveTo(cx, cy - w * 0.4); ctx.lineTo(cx, cy + w * 0.4); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(cx - w * 0.28, cy + w * 0.36); ctx.lineTo(cx + w * 0.28, cy + w * 0.36); ctx.stroke();
      [-1, 1].forEach((s) => { ctx.beginPath(); ctx.moveTo(cx + s * w * 0.28, cy + w * 0.33); ctx.lineTo(cx + s * w * 0.28, cy + w * 0.39); ctx.stroke(); });
      ctx.strokeRect(w * 0.08, h * 0.82, w * 0.84, h * 0.12);
      ctx.beginPath(); ctx.moveTo(w * 0.6, h * 0.82); ctx.lineTo(w * 0.6, h * 0.94); ctx.stroke();
    },
  },
  {
    id: 'satellite', label: 'صورة أقمار صناعية', cat: 'security',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#3a3a30'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(${90 + r() * 60},${85 + r() * 50},${60 + r() * 40},0.35)`; ctx.fillRect(r() * w, r() * h, r() * 80, r() * 80); }
      const k = w / 1000;
      // شوارع ومبانٍ من الأعلى
      ctx.strokeStyle = 'rgba(200,195,170,0.5)'; ctx.lineWidth = 14 * k;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, r() * h); ctx.lineTo(w, r() * h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(r() * w, 0); ctx.lineTo(r() * w, h); ctx.stroke(); }
      for (let i = 0; i < 160; i++) { ctx.fillStyle = `rgba(${40 + r() * 40},${40 + r() * 40},${40 + r() * 30},0.85)`; ctx.fillRect(r() * w, r() * h, (20 + r() * 50) * k, (20 + r() * 50) * k); }
      ctx.fillStyle = 'rgba(0,30,10,0.25)'; ctx.fillRect(0, 0, w, h);
      // تحديد هدف
      ctx.strokeStyle = 'rgba(255,60,40,0.95)'; ctx.lineWidth = 4 * k;
      ctx.strokeRect(w * 0.42, h * 0.4, w * 0.18, w * 0.14);
      ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(w * 0.6, h * 0.4); ctx.lineTo(w * 0.78, h * 0.3); ctx.lineTo(w * 0.95, h * 0.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1 * k;
      ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    },
  },
  // ═════════════ الإصدار 2.6: مشاهد جديدة ═════════════
  {
    id: 'underwater', label: 'أعماق البحر',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0f5a6e'], [0.45, '#06303f'], [1, '#010a10']]);
      const k = w / 1000;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) {
        const x = w * (0.1 + r() * 0.8), sw = (30 + r() * 90) * k;
        const g = ctx.createLinearGradient(0, 0, 0, h * 0.8);
        g.addColorStop(0, 'rgba(150,230,255,0.16)'); g.addColorStop(1, 'rgba(150,230,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x - sw * 0.3, 0); ctx.lineTo(x + sw * 0.3, 0); ctx.lineTo(x + sw * 2 + (r() - 0.5) * 200 * k, h * 0.8); ctx.lineTo(x - sw * 2 + (r() - 0.5) * 200 * k, h * 0.8); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 90; i++) {
        const R = (2 + r() * r() * 14) * k;
        ctx.strokeStyle = `rgba(200,245,255,${0.15 + r() * 0.35})`; ctx.lineWidth = 1.5 * k;
        ctx.beginPath(); ctx.arc(r() * w, r() * h * 0.85, R, 0, S_TAU); ctx.stroke();
      }
      ridge(ctx, w, h, h * 0.9, h * 0.04, 1.3, '#020c12', r, true);
      for (let i = 0; i < 9; i++) {
        const x = r() * w, y0 = h * 0.92, len = h * (0.1 + r() * 0.2);
        ctx.strokeStyle = 'rgba(10,40,30,0.95)'; ctx.lineWidth = (6 + r() * 8) * k; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y0);
        for (let j = 1; j <= 8; j++) ctx.lineTo(x + Math.sin(j * 0.9 + i) * 26 * k, y0 - (len * j) / 8);
        ctx.stroke();
      }
    },
  },
  {
    id: 'volcano', label: 'بركان ثائر',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#120606'], [0.5, '#3a0e08'], [0.75, '#7a2408'], [1, '#1a0603']]);
      const cx = w * 0.5, top = h * 0.5;
      for (let i = 0; i < 60; i++) {
        const x = cx + (r() - 0.5) * w * 0.4 * (1 + i / 30), y = top - h * (0.05 + i * 0.006), R = w * (0.06 + r() * 0.08);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${40 + r() * 30},${25 + r() * 15},${20 + r() * 10},0.55)`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, S_TAU); ctx.fill();
      }
      glow(ctx, cx, top, w * 0.35, 'rgba(255,110,20,0.55)');
      ctx.fillStyle = '#0d0403';
      ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w * 0.1, h * 0.85); ctx.lineTo(cx - w * 0.08, top); ctx.lineTo(cx + w * 0.08, top); ctx.lineTo(w * 0.92, h * 0.82); ctx.lineTo(w, h); ctx.fill();
      ctx.strokeStyle = 'rgba(255,120,30,0.9)'; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        let x = cx + (r() - 0.5) * w * 0.1, y = top;
        ctx.lineWidth = (4 + r() * 6) * (w / 1000);
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let j = 0; j < 14; j++) { x += (r() - 0.5 + (i - 2) * 0.25) * w * 0.03; y += h * 0.028; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,170,60,0.9)';
      for (let i = 0; i < 120; i++) { const a = r(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(cx + (r() - 0.5) * w * 0.6, top - r() * h * 0.45, (1 + r() * 3) * (w / 1000), 0, S_TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    },
  },
  {
    id: 'lighthouse', label: 'منارة في العاصفة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#05080f'], [0.6, '#132033'], [1, '#03060b']]);
      const k = w / 1000, lx = w * 0.7, ly = h * 0.38;
      ctx.globalCompositeOperation = 'lighter';
      const beam = ctx.createLinearGradient(lx, ly, 0, ly - h * 0.1);
      beam.addColorStop(0, 'rgba(255,240,190,0.55)'); beam.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(0, ly - h * 0.2); ctx.lineTo(0, ly + h * 0.02); ctx.fill();
      glow(ctx, lx, ly, 90 * k, 'rgba(255,235,170,0.9)');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0a0d12';
      ctx.beginPath(); ctx.moveTo(lx - 28 * k, ly + 20 * k); ctx.lineTo(lx + 28 * k, ly + 20 * k); ctx.lineTo(lx + 50 * k, h * 0.72); ctx.lineTo(lx - 50 * k, h * 0.72); ctx.fill();
      ctx.fillRect(lx - 36 * k, ly - 4 * k, 72 * k, 26 * k);
      ctx.beginPath(); ctx.moveTo(lx - 34 * k, ly - 4 * k); ctx.lineTo(lx, ly - 46 * k); ctx.lineTo(lx + 34 * k, ly - 4 * k); ctx.fill();
      ctx.fillStyle = 'rgba(160,40,30,0.8)';
      for (let i = 0; i < 3; i++) ctx.fillRect(lx - (34 + i * 6) * k, ly + (70 + i * 90) * k, (68 + i * 12) * k, 24 * k);
      ridge(ctx, w, h, h * 0.73, h * 0.03, 2, '#06080b', r);
      for (let i = 0; i < 6; i++) ridge(ctx, w, h, h * (0.78 + i * 0.04), h * 0.03, 0.6 + i * 0.2, `rgba(${10 + i * 4},${20 + i * 6},${32 + i * 8},0.9)`, r, true);
      ctx.strokeStyle = 'rgba(190,210,235,0.22)'; ctx.lineWidth = 1.2 * k;
      for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8 * k, y + 26 * k); ctx.stroke(); }
    },
  },
  {
    id: 'loneTree', label: 'شجرة وحيدة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0a0f24'], [0.55, '#2c2a55'], [0.75, '#a0577a'], [0.82, '#f0a36a']]);
      stars(ctx, w, h, r, 300, h * 0.5);
      glow(ctx, w * 0.5, h * 0.8, w * 0.5, 'rgba(255,170,110,0.35)');
      ridge(ctx, w, h, h * 0.82, h * 0.015, 1, '#07060c', r, true);
      const k = w / 1000;
      const branch = (x, y, len, ang, wd, depth) => {
        const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
        ctx.strokeStyle = '#07060c'; ctx.lineWidth = wd; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        if (depth <= 0) return;
        const n = depth > 6 ? 2 : 2 + (r() < 0.4 ? 1 : 0);
        for (let i = 0; i < n; i++) branch(x2, y2, len * (0.66 + r() * 0.12), ang + (r() - 0.5) * 1.1 + (i - (n - 1) / 2) * 0.45, wd * 0.68, depth - 1);
      };
      branch(w * 0.5, h * 0.83, 170 * k, -Math.PI / 2, 26 * k, 9);
    },
  },
  {
    id: 'cave', label: 'ضوء في كهف',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#050403'; ctx.fillRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.42;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.42);
      g.addColorStop(0, '#fff6dc'); g.addColorStop(0.25, '#e8b878'); g.addColorStop(0.6, '#5a3a20'); g.addColorStop(1, '#050403');
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * S_TAU, rr = w * (0.3 + 0.05 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 11) + (r() - 0.5) * 0.02);
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 1.35;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const beam = ctx.createLinearGradient(0, cy, 0, h);
      beam.addColorStop(0, 'rgba(255,230,180,0.3)'); beam.addColorStop(1, 'rgba(255,230,180,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(cx - w * 0.15, cy); ctx.lineTo(cx + w * 0.15, cy); ctx.lineTo(cx + w * 0.45, h); ctx.lineTo(cx - w * 0.45, h); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ridge(ctx, w, h, h * 0.86, h * 0.05, 2.2, '#070504', r);
      ctx.fillStyle = '#0a0705';
      ctx.fillRect(cx - 8 * (w / 1000), h * 0.72, 16 * (w / 1000), h * 0.14);
      ctx.beginPath(); ctx.arc(cx, h * 0.71, 12 * (w / 1000), 0, S_TAU); ctx.fill();
    },
  },
  {
    id: 'earthSpace', label: 'الأرض من الفضاء',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#01030a'; ctx.fillRect(0, 0, w, h);
      stars(ctx, w, h, r, 600, h);
      const cx = w * 0.5, cy = h * 1.32, R = w * 1.05;
      glow(ctx, cx, cy, R * 1.12, 'rgba(90,170,255,0.45)');
      const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.6, R * 0.1, cx, cy, R);
      g.addColorStop(0, '#5fa8e8'); g.addColorStop(0.5, '#1a4f8a'); g.addColorStop(1, '#04121f');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, S_TAU); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, S_TAU); ctx.clip();
      for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(60,110,60,${0.3 + r() * 0.3})`; ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * R * 1.4, cy - R + r() * R * 0.5, R * (0.04 + r() * 0.12), R * (0.02 + r() * 0.05), r() * 3, 0, S_TAU); ctx.fill(); }
      for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.3})`; ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * R * 1.6, cy - R + r() * R * 0.4, R * (0.05 + r() * 0.15), R * 0.012, r() * 0.4 - 0.2, 0, S_TAU); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = 'rgba(140,210,255,0.8)'; ctx.lineWidth = 3 * (w / 1000);
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      glow(ctx, w * 0.12, h * 0.6, w * 0.12, 'rgba(255,250,230,0.8)');
    },
  },
  {
    id: 'moonLake', label: 'بحيرة القمر',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#040814'], [0.55, '#17284a'], [0.56, '#0a1426'], [1, '#02050c']]);
      stars(ctx, w, h, r, 260, h * 0.45);
      moon(ctx, w * 0.5, h * 0.24, w * 0.09);
      ridge(ctx, w, h, h * 0.52, h * 0.06, 1.6, '#050a16', r);
      ctx.fillStyle = '#060c18'; ctx.fillRect(0, h * 0.555, w, h);
      for (let i = 0; i < 70; i++) {
        const y = h * 0.57 + r() * h * 0.4, spread = (y - h * 0.56) / (h * 0.44), len = w * (0.02 + r() * 0.08) * (1 + spread);
        ctx.fillStyle = `rgba(240,232,205,${0.55 - spread * 0.4})`;
        ctx.fillRect(w * 0.5 + (r() - 0.5) * w * (0.08 + spread * 0.3) - len / 2, y, len, (1.5 + spread * 2) * (w / 1000));
      }
      const k = w / 1000;
      ctx.fillStyle = '#030509';
      ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.78); ctx.quadraticCurveTo(w * 0.36, h * 0.8, w * 0.44, h * 0.78); ctx.lineTo(w * 0.42, h * 0.775); ctx.lineTo(w * 0.32, h * 0.775); ctx.fill();
      ctx.fillRect(w * 0.37, h * 0.74, 5 * k, h * 0.035);
    },
  },
  {
    id: 'skylineDawn', label: 'أفق مدينة حديثة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1a2a4a'], [0.45, '#e08a6a'], [0.62, '#ffd2a0'], [1, '#0a0e18']]);
      glow(ctx, w * 0.45, h * 0.62, w * 0.35, 'rgba(255,220,160,0.7)');
      const k = w / 1000, base = h * 0.78;
      const layer = (col, minH, maxH, lit) => {
        let x = -20 * k;
        while (x < w) {
          const bw = (40 + r() * 90) * k, bh = (minH + r() * (maxH - minH)) * h;
          ctx.fillStyle = col; ctx.fillRect(x, base - bh, bw, bh + h);
          if (r() < 0.25) { ctx.fillRect(x + bw * 0.45, base - bh - 60 * k, 4 * k, 60 * k); }
          if (lit) for (let wy = base - bh + 12 * k; wy < base; wy += 18 * k) for (let wx = x + 8 * k; wx < x + bw - 8 * k; wx += 14 * k) if (r() < 0.18) { ctx.fillStyle = 'rgba(255,215,140,0.8)'; ctx.fillRect(wx, wy, 6 * k, 8 * k); ctx.fillStyle = col; }
          x += bw + r() * 10 * k;
        }
      };
      layer('rgba(70,60,90,0.8)', 0.2, 0.45, false);
      layer('#141826', 0.1, 0.32, true);
      ctx.fillStyle = '#0a0e18'; ctx.fillRect(0, base, w, h - base);
      for (let i = 0; i < 50; i++) { ctx.fillStyle = `rgba(255,200,140,${0.1 + r() * 0.25})`; ctx.fillRect(r() * w, base + r() * (h - base), (20 + r() * 80) * k, 2 * k); }
    },
  },
  {
    id: 'wheatField', label: 'حقل قمح',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#2a3a6a'], [0.4, '#e9a25a'], [0.55, '#ffd890']]);
      glow(ctx, w * 0.6, h * 0.52, w * 0.3, 'rgba(255,240,190,0.9)');
      ctx.fillStyle = '#b8782a'; ctx.fillRect(0, h * 0.56, w, h);
      const k = w / 1000;
      for (let i = 0; i < 1800; i++) {
        const y = h * 0.56 + Math.pow(r(), 0.7) * h * 0.46, d = (y - h * 0.56) / (h * 0.44);
        const x = r() * w, len = (8 + d * 70) * k;
        ctx.strokeStyle = `rgba(${200 + r() * 55},${140 + r() * 60},${50 + r() * 40},${0.5 + d * 0.5})`;
        ctx.lineWidth = (0.6 + d * 2.4) * k;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.3) * len * 0.3, y - len); ctx.stroke();
      }
      const v = ctx.createLinearGradient(0, h * 0.7, 0, h);
      v.addColorStop(0, 'rgba(60,25,5,0)'); v.addColorStop(1, 'rgba(40,15,3,0.75)');
      ctx.fillStyle = v; ctx.fillRect(0, h * 0.7, w, h * 0.3);
    },
  },
  {
    id: 'blackHole', label: 'ثقب أسود',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#010104'; ctx.fillRect(0, 0, w, h);
      stars(ctx, w, h, r, 700, h);
      const cx = w * 0.5, cy = h * 0.45, R = w * 0.16;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 240; i++) {
        const t = i / 240, rr = R * (1.3 + t * 1.6);
        ctx.strokeStyle = `rgba(255,${150 + 80 * (1 - t)},${60 + 60 * (1 - t)},${0.05 * (1 - t) + 0.01})`;
        ctx.lineWidth = 6 * (w / 1000);
        ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * 0.22, -0.18, 0, S_TAU); ctx.stroke();
      }
      glow(ctx, cx, cy, R * 2.2, 'rgba(255,170,80,0.35)');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, S_TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,150,0.9)'; ctx.lineWidth = 3 * (w / 1000);
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.02, 0, S_TAU); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,200,120,0.5)'; ctx.lineWidth = 10 * (w / 1000);
      ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.9, R * 0.35, -0.18, Math.PI * 0.02, Math.PI * 0.98); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    },
  },
  {
    id: 'autumnForest', label: 'غابة الخريف',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#f2c27a'], [0.5, '#b0502a'], [1, '#2a0f08']]);
      glow(ctx, w * 0.5, h * 0.35, w * 0.5, 'rgba(255,230,170,0.6)');
      const k = w / 1000;
      for (let layer = 0; layer < 4; layer++) {
        const a = 0.35 + layer * 0.2;
        for (let i = 0; i < 9; i++) {
          const x = r() * w, tw = (10 + layer * 10) * k;
          ctx.fillStyle = `rgba(${40 - layer * 8},${18 - layer * 3},${10 - layer * 2},${a})`;
          ctx.fillRect(x, 0, tw, h);
        }
        for (let i = 0; i < 70; i++) {
          const cols = ['230,120,40', '200,60,30', '240,180,60', '160,50,20'];
          glow(ctx, r() * w, r() * h * 0.6, (40 + r() * 90) * k * (1 + layer * 0.3), `rgba(${cols[Math.floor(r() * 4)]},${0.18 + layer * 0.1})`);
        }
      }
      ctx.fillStyle = 'rgba(190,80,30,0.9)';
      for (let i = 0; i < 160; i++) { ctx.save(); ctx.translate(r() * w, h * 0.6 + r() * h * 0.4); ctx.rotate(r() * 3); ctx.beginPath(); ctx.ellipse(0, 0, 10 * k, 5 * k, 0, 0, S_TAU); ctx.fill(); ctx.restore(); }
      const v = ctx.createLinearGradient(0, h * 0.6, 0, h);
      v.addColorStop(0, 'rgba(30,10,4,0)'); v.addColorStop(1, 'rgba(30,10,4,0.8)');
      ctx.fillStyle = v; ctx.fillRect(0, h * 0.6, w, h * 0.4);
    },
  },
  {
    id: 'desertRoad', label: 'طريق صحراوي',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#4a7ab0'], [0.4, '#a9c6de'], [0.46, '#f2d4a8']]);
      const vy = h * 0.46;
      ctx.fillStyle = '#d6a868'; ctx.fillRect(0, vy, w, h);
      ridge(ctx, w, h, vy, h * 0.03, 0.9, '#9a6a42', r, true);
      ctx.fillStyle = '#d6a868'; ctx.fillRect(0, vy + h * 0.025, w, h);
      ctx.fillStyle = '#2a2420';
      ctx.beginPath(); ctx.moveTo(w * 0.49, vy + h * 0.02); ctx.lineTo(w * 0.51, vy + h * 0.02); ctx.lineTo(w * 0.85, h); ctx.lineTo(w * 0.15, h); ctx.fill();
      ctx.fillStyle = '#f2e6b0';
      for (let i = 0; i < 14; i++) {
        const t0 = Math.pow(i / 14, 1.8), t1 = Math.pow((i + 0.45) / 14, 1.8);
        const y0 = vy + h * 0.02 + (h - vy) * t0, y1 = vy + h * 0.02 + (h - vy) * t1;
        const a = w * 0.002 * (1 + t0 * 5), b = w * 0.002 * (1 + t1 * 5);
        ctx.beginPath(); ctx.moveTo(w / 2 - a, y0); ctx.lineTo(w / 2 + a, y0); ctx.lineTo(w / 2 + b, y1); ctx.lineTo(w / 2 - b, y1); ctx.fill();
      }
      for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '160,110,60' : '240,210,160'},0.3)`; ctx.fillRect(r() * w, vy + r() * (h - vy), 3, 2); }
    },
  },

  // ═════════════ أنماط هندسية ═════════════
  {
    id: 'pChevron', label: 'متعرّج', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#14201f'; ctx.fillRect(0, 0, w, h);
      const s = w / 10;
      ctx.lineWidth = s * 0.22; ctx.lineJoin = 'miter';
      for (let row = -1; row * s * 0.6 < h + s; row++) {
        ctx.strokeStyle = row % 2 ? '#c9a04a' : '#2a4440';
        ctx.beginPath();
        for (let x = -s, i = 0; x <= w + s; x += s / 2, i++) ctx.lineTo(x, row * s * 0.6 + (i % 2 ? s * 0.25 : 0));
        ctx.stroke();
      }
    },
  },
  {
    id: 'pParquet', label: 'باركيه خشبي', cat: 'pattern',
    draw(ctx, w, h, r) {
      const S = w / 6, t = S / 3;
      const cols = ['#5a3a22', '#6a4628', '#4e321d', '#734c2c', '#634024'];
      for (let j = 0; j * S < h; j++) for (let i = 0; i * S < w; i++) {
        for (let p = 0; p < 3; p++) {
          const horiz = (i + j) % 2 === 0;
          const x = i * S + (horiz ? 0 : p * t), y = j * S + (horiz ? p * t : 0), pw = horiz ? S : t, ph = horiz ? t : S;
          ctx.fillStyle = cols[Math.floor(r() * cols.length)];
          ctx.fillRect(x, y, pw, ph);
          ctx.strokeStyle = 'rgba(30,15,5,0.35)'; ctx.lineWidth = 1;
          for (let g = 0; g < 4; g++) {
            ctx.beginPath();
            if (horiz) { const yy = y + ph * (0.2 + r() * 0.6); ctx.moveTo(x, yy); ctx.lineTo(x + pw, yy + (r() - 0.5) * 3); }
            else { const xx = x + pw * (0.2 + r() * 0.6); ctx.moveTo(xx, y); ctx.lineTo(xx + (r() - 0.5) * 3, y + ph); }
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(15,8,3,0.8)'; ctx.lineWidth = Math.max(1, w / 500); ctx.strokeRect(x, y, pw, ph);
        }
      }
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, 'rgba(255,220,170,0.08)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'pTerrazzo', label: 'تيرازو', cat: 'pattern',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#ece6dc'; ctx.fillRect(0, 0, w, h);
      const cols = ['#c9703a', '#2f4a5a', '#d9b45a', '#8a9a8a', '#b84a4a', '#3a3a3a'];
      for (let i = 0; i < 520; i++) {
        const x = r() * w, y = r() * h, s = w * (0.004 + r() * r() * 0.03);
        ctx.fillStyle = cols[Math.floor(r() * cols.length)];
        ctx.beginPath();
        const n = 5 + Math.floor(r() * 3);
        for (let j = 0; j < n; j++) { const a = (j / n) * S_TAU + r() * 0.5, rr = s * (0.6 + r() * 0.6); j ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
      }
    },
  },
  {
    id: 'pHalftone', label: 'نقاط متدرّجة', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#0e0e14'; ctx.fillRect(0, 0, w, h);
      const s = w / 40;
      for (let y = 0; y < h + s; y += s) for (let x = 0; x < w + s; x += s) {
        const d = Math.hypot(x - w * 0.8, y - h * 0.2) / (h * 1.1);
        const R = s * 0.48 * Math.max(0, 1 - d);
        if (R < 0.4) continue;
        ctx.fillStyle = `hsl(${350 - d * 60},80%,${55 - d * 15}%)`;
        ctx.beginPath(); ctx.arc(x + ((y / s) % 2 ? s / 2 : 0), y, R, 0, S_TAU); ctx.fill();
      }
    },
  },
  {
    id: 'pStripes', label: 'خطوط قطرية', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#0f1a2a'; ctx.fillRect(0, 0, w, h);
      const s = w / 14;
      ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 4);
      const D = Math.hypot(w, h);
      for (let x = -D, i = 0; x < D; x += s, i++) { ctx.fillStyle = ['#1c2f4a', '#0f1a2a', '#c9a04a', '#0f1a2a'][i % 4]; ctx.fillRect(x, -D, i % 4 === 2 ? s * 0.25 : s, D * 2); }
      ctx.restore();
    },
  },
  {
    id: 'pPolka', label: 'نقاط', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#7a1c2a'; ctx.fillRect(0, 0, w, h);
      const s = w / 9;
      ctx.fillStyle = '#f2e3c8';
      for (let y = 0, row = 0; y < h + s; y += s * 0.866, row++) for (let x = row % 2 ? s / 2 : 0; x < w + s; x += s) { ctx.beginPath(); ctx.arc(x, y, s * 0.16, 0, S_TAU); ctx.fill(); }
    },
  },
  {
    id: 'pZellige', label: 'زليج مغربي', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#f1eadb'; ctx.fillRect(0, 0, w, h);
      const S = w / 5, k = w / 1000;
      const star = (cx, cy, R, fill) => {
        ctx.beginPath();
        for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 - Math.PI / 8, rr = i % 2 ? R * 0.7 : R; i ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#1a2a3a'; ctx.lineWidth = 3 * k; ctx.stroke();
      };
      for (let y = 0; y < h + S; y += S) for (let x = 0; x < w + S; x += S) {
        star(x, y, S * 0.42, '#1f6a6a');
        star(x, y, S * 0.2, '#e0b040');
        ctx.save(); ctx.translate(x + S / 2, y + S / 2); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#a8322a'; ctx.fillRect(-S * 0.12, -S * 0.12, S * 0.24, S * 0.24); ctx.strokeStyle = '#1a2a3a'; ctx.lineWidth = 3 * k; ctx.strokeRect(-S * 0.12, -S * 0.12, S * 0.24, S * 0.24);
        ctx.restore();
      }
    },
  },
  {
    id: 'pKufi', label: 'كوفي مربّع', cat: 'pattern',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#0d1414'; ctx.fillRect(0, 0, w, h);
      const s = w / 24;
      const cols = Math.ceil(w / s), rows = Math.ceil(h / s);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const bx = Math.floor(x / 6), by = Math.floor(y / 6), lx = x % 6, ly = y % 6;
        const ring = Math.min(lx, ly, 5 - lx, 5 - ly);
        const on = ring === 0 ? !((lx === 2 || lx === 3) && ly === 0 && (bx + by) % 2) : ring === 1 ? (lx + ly + bx) % 3 !== 0 : ring === 2;
        if (!on) continue;
        ctx.fillStyle = ring === 2 ? '#d4af6a' : ring === 1 ? '#2a5a55' : '#1d3c3a';
        ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      }
    },
  },
  {
    id: 'pScales', label: 'حراشف يابانية', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#0d1a33'; ctx.fillRect(0, 0, w, h);
      const R = w / 10, k = w / 1000;
      for (let row = 0, y = -R; y < h + R * 2; y += R / 2, row++) {
        for (let x = row % 2 ? R : 0; x < w + R * 2; x += R * 2) {
          for (let i = 4; i >= 1; i--) {
            ctx.fillStyle = i % 2 ? '#1d3a66' : '#e8ddc4';
            ctx.beginPath(); ctx.arc(x, y, (R * i) / 4, Math.PI, 0); ctx.closePath(); ctx.fill();
          }
          ctx.strokeStyle = '#0d1a33'; ctx.lineWidth = 2 * k;
          ctx.beginPath(); ctx.arc(x, y, R, Math.PI, 0); ctx.stroke();
        }
      }
    },
  },
  {
    id: 'pLowPoly', label: 'مثلثات', cat: 'pattern',
    draw(ctx, w, h, r) {
      const s = w / 7, pts = [];
      for (let y = -1; y <= Math.ceil(h / s) + 1; y++) { const row = []; for (let x = -1; x <= 8; x++) row.push([x * s + (r() - 0.5) * s * 0.6, y * s + (r() - 0.5) * s * 0.6]); pts.push(row); }
      const col = (x, y) => { const t = Math.min(1, Math.max(0, y / h)); return `hsl(${220 + t * 50 + (r() - 0.5) * 12},${45 + r() * 15}%,${10 + t * 18 + r() * 8}%)`; };
      for (let y = 0; y < pts.length - 1; y++) for (let x = 0; x < pts[y].length - 1; x++) {
        const a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x], d = pts[y + 1][x + 1];
        [[a, b, d], [a, d, c]].forEach((tr) => {
          const cx = (tr[0][0] + tr[1][0] + tr[2][0]) / 3, cy = (tr[0][1] + tr[1][1] + tr[2][1]) / 3;
          ctx.fillStyle = col(cx, cy); ctx.beginPath(); ctx.moveTo(...tr[0]); ctx.lineTo(...tr[1]); ctx.lineTo(...tr[2]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.stroke();
        });
      }
    },
  },
  {
    id: 'pPlaid', label: 'مربعات اسكتلندية', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#8a1c24'; ctx.fillRect(0, 0, w, h);
      const s = w / 4;
      const bands = [[0, 0.32, 'rgba(12,40,26,0.55)'], [0.4, 0.05, 'rgba(230,190,90,0.7)'], [0.52, 0.28, 'rgba(10,20,45,0.5)'], [0.88, 0.03, 'rgba(245,235,215,0.6)']];
      for (let o = 0; o < Math.max(w, h) + s; o += s) bands.forEach(([p, t, c]) => { ctx.fillStyle = c; ctx.fillRect(o + p * s, 0, t * s, h); ctx.fillRect(0, o + p * s, w, t * s); });
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1;
      for (let i = -h; i < w; i += 4) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke(); }
    },
  },
  {
    id: 'pMemphis', label: 'ممفيس عصري', cat: 'pattern',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#f6efe0'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000, cols = ['#ff5a5f', '#2ec4b6', '#ffbf47', '#3d5a80', '#111111'];
      for (let i = 0; i < 70; i++) {
        const x = r() * w, y = r() * h, c = cols[Math.floor(r() * cols.length)], s = (18 + r() * 36) * k;
        ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 6 * k; ctx.lineCap = 'round';
        const t = Math.floor(r() * 5);
        ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 3);
        if (t === 0) { ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0, S_TAU); ctx.fill(); }
        else if (t === 1) { ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s, s); ctx.lineTo(-s, s); ctx.closePath(); ctx.stroke(); }
        else if (t === 2) { ctx.beginPath(); for (let j = 0; j < 5; j++) ctx.lineTo(-s + j * s * 0.5, j % 2 ? -s * 0.3 : s * 0.3); ctx.stroke(); }
        else if (t === 3) { ctx.fillRect(-s * 0.5, -s * 0.5, s, s); }
        else { for (let j = 0; j < 3; j++) for (let m = 0; m < 3; m++) { ctx.beginPath(); ctx.arc(j * 12 * k, m * 12 * k, 3 * k, 0, S_TAU); ctx.fill(); } }
        ctx.restore();
      }
    },
  },
  // ═════════════ الإصدار 2.8: مشاهد جديدة ═════════════
  {
    id: 'damascusAlley', label: 'زقاق دمشقي',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1a1210'], [0.5, '#3a2618'], [1, '#120c08']]);
      const k = w / 1000;
      // جدران حجرية على الجانبين بطبقات أبلق
      for (let side = -1; side <= 1; side += 2) {
        const x0 = side < 0 ? 0 : w * 0.72, x1 = side < 0 ? w * 0.28 : w;
        for (let y = 0; y < h; y += 36 * k) {
          ctx.fillStyle = (y / (36 * k)) % 2 < 1 ? '#5a4632' : '#2a1f16';
          ctx.fillRect(x0, y, x1 - x0, 36 * k);
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5 * k;
          for (let x = x0 + ((y / (36 * k)) % 2 ? 0 : 30 * k); x < x1; x += 60 * k) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 36 * k); ctx.stroke(); }
        }
      }
      // أقواس متتالية نحو العمق
      for (let i = 0; i < 5; i++) {
        const t = i / 5, aw = w * (0.44 - t * 0.28), cx = w / 2, top = h * (0.18 + t * 0.12), bot = h * (0.95 - t * 0.12);
        ctx.fillStyle = `rgba(${20 - i * 2},${14 - i},${10},1)`;
        ctx.beginPath(); ctx.rect(cx - aw / 2 - 40 * k * (1 - t), top - 40 * k, aw + 80 * k * (1 - t), bot - top + 40 * k);
        ctx.moveTo(cx + aw / 2, bot); ctx.lineTo(cx + aw / 2, top + aw / 2); ctx.arc(cx, top + aw / 2, aw / 2, 0, Math.PI, true); ctx.lineTo(cx - aw / 2, bot); ctx.closePath();
        ctx.fill('evenodd');
      }
      glow(ctx, w / 2, h * 0.55, w * 0.25, 'rgba(255,190,110,0.5)');
      [[0.34, 0.3], [0.66, 0.38]].forEach(([fx, fy]) => {
        const x = w * fx, y = h * fy;
        ctx.strokeStyle = '#1a120a'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(x, y - 80 * k); ctx.lineTo(x, y); ctx.stroke();
        glow(ctx, x, y + 30 * k, 110 * k, 'rgba(255,170,70,0.45)');
        ctx.fillStyle = '#ffc870'; ctx.beginPath(); ctx.moveTo(x - 16 * k, y); ctx.lineTo(x + 16 * k, y); ctx.lineTo(x + 22 * k, y + 40 * k); ctx.lineTo(x, y + 62 * k); ctx.lineTo(x - 22 * k, y + 40 * k); ctx.fill();
      });
      const g = ctx.createLinearGradient(0, h * 0.8, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.7)');
      ctx.fillStyle = g; ctx.fillRect(0, h * 0.8, w, h * 0.2);
    },
  },
  {
    id: 'pyramids', label: 'أهرامات تحت النجوم',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#060a1c'], [0.55, '#1e2a52'], [0.68, '#c07a4a'], [0.7, '#5a3420'], [1, '#1a0e08']]);
      stars(ctx, w, h, r, 420, h * 0.6);
      moon(ctx, w * 0.78, h * 0.18, w * 0.05);
      const base = h * 0.72;
      const pyr = (cx, pw, ph, lit, dark) => {
        ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(cx - pw / 2, base); ctx.lineTo(cx, base - ph); ctx.lineTo(cx + pw / 2, base); ctx.fill();
        ctx.fillStyle = lit; ctx.beginPath(); ctx.moveTo(cx - pw / 2, base); ctx.lineTo(cx, base - ph); ctx.lineTo(cx + pw * 0.08, base); ctx.fill();
      };
      pyr(w * 0.78, w * 0.32, h * 0.13, '#3a2618', '#1e1209');
      pyr(w * 0.3, w * 0.62, h * 0.27, '#4a301c', '#24160c');
      pyr(w * 0.6, w * 0.46, h * 0.2, '#42291a', '#1f130a');
      ctx.fillStyle = '#140a05'; ctx.fillRect(0, base, w, h - base);
      ridge(ctx, w, h, base + h * 0.03, h * 0.02, 0.8, '#0e0704', r, true);
    },
  },
  {
    id: 'waterfall', label: 'شلال',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0e2a24'], [0.5, '#173c30'], [1, '#06120e']]);
      const k = w / 1000;
      ctx.fillStyle = '#0a1a14';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(w * 0.38, h * 0.7); ctx.lineTo(0, h); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.64, 0); ctx.lineTo(w * 0.62, h * 0.7); ctx.lineTo(w, h); ctx.fill();
      for (let i = 0; i < 260; i++) {
        const x = w * (0.38 + r() * 0.24), len = h * (0.2 + r() * 0.5);
        const y0 = r() * h * 0.3;
        const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
        g.addColorStop(0, 'rgba(220,245,255,0)'); g.addColorStop(0.5, `rgba(220,245,255,${0.15 + r() * 0.3})`); g.addColorStop(1, 'rgba(220,245,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = (1 + r() * 3) * k;
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + (r() - 0.5) * 8 * k, y0 + len); ctx.stroke();
      }
      for (let i = 0; i < 30; i++) glow(ctx, w * (0.3 + r() * 0.4), h * (0.72 + r() * 0.1), w * (0.06 + r() * 0.08), 'rgba(230,250,255,0.22)');
      ctx.fillStyle = '#0c2a2a'; ctx.fillRect(0, h * 0.8, w, h * 0.2);
      for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(200,240,255,${0.08 + r() * 0.15})`; ctx.fillRect(r() * w, h * (0.8 + r() * 0.2), (20 + r() * 80) * k, 2 * k); }
      for (let i = 0; i < 70; i++) glow(ctx, r() < 0.5 ? r() * w * 0.32 : w - r() * w * 0.32, r() * h * 0.75, (40 + r() * 90) * k, `rgba(${30 + r() * 30},${70 + r() * 50},${40 + r() * 20},0.35)`);
    },
  },
  {
    id: 'beachSunset', label: 'شاطئ وغروب',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#2a1a4a'], [0.35, '#d0507a'], [0.52, '#ffb070'], [0.55, '#e88a5a'], [0.72, '#3a2a5a'], [0.74, '#e6c898'], [1, '#c9a878']]);
      glow(ctx, w * 0.5, h * 0.52, w * 0.2, 'rgba(255,230,170,0.9)');
      ctx.fillStyle = '#fff0c8'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.52, w * 0.07, Math.PI, 0); ctx.fill();
      for (let i = 0; i < 50; i++) { const y = h * (0.555 + r() * 0.17), s = (y - h * 0.55) / (h * 0.17); ctx.fillStyle = `rgba(255,200,150,${0.5 - s * 0.35})`; const len = w * (0.03 + r() * 0.1); ctx.fillRect(w / 2 + (r() - 0.5) * w * (0.1 + s * 0.5) - len / 2, y, len, 2 * (w / 1000)); }
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3 * (w / 1000);
      ctx.beginPath(); for (let x = 0; x <= w; x += 20) ctx.lineTo(x, h * 0.745 + Math.sin(x / 60) * 6); ctx.stroke();
      const k = w / 1000;
      const palm = (x, y, s, lean) => {
        ctx.strokeStyle = '#1a0e14'; ctx.lineCap = 'round'; ctx.lineWidth = 12 * s;
        const tx = x + lean * 160 * s, ty = y - 520 * s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 20 * s, y - 260 * s, tx, ty); ctx.stroke();
        ctx.fillStyle = '#1a0e14';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * S_TAU, len = 200 * s;
          ctx.beginPath(); ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(tx + Math.cos(a) * len * 0.5, ty + Math.sin(a) * len * 0.3 - 60 * s, tx + Math.cos(a) * len, ty + Math.abs(Math.sin(a)) * len * 0.3 + 50 * s);
          ctx.quadraticCurveTo(tx + Math.cos(a) * len * 0.5, ty + Math.sin(a) * len * 0.3 - 30 * s, tx, ty); ctx.fill();
        }
      };
      palm(w * 0.12, h, 1.1 * k, 0.5);
      palm(w * 0.9, h, 0.9 * k, -0.45);
    },
  },
  {
    id: 'mountainLake', label: 'بحيرة جبلية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#7aa6cf'], [0.45, '#e9d6c2']]);
      const peaks = (base, amp, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, base); for (let i = 0; i <= 12; i++) ctx.lineTo((w * i) / 12, base - amp * (0.4 + r() * 0.6)); ctx.lineTo(w, h * 0.55); ctx.lineTo(0, h * 0.55); ctx.fill(); };
      peaks(h * 0.4, h * 0.2, '#8b9bb5'); peaks(h * 0.47, h * 0.15, '#5f708c'); peaks(h * 0.53, h * 0.1, '#2f4a46');
      const img = ctx.getImageData(0, 0, w, Math.floor(h * 0.55));
      ctx.save(); ctx.translate(0, h * 1.1); ctx.scale(1, -1);
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = Math.floor(h * 0.55); tmp.getContext('2d').putImageData(img, 0, 0);
      ctx.globalAlpha = 0.55; ctx.drawImage(tmp, 0, 0); ctx.restore(); ctx.globalAlpha = 1;
      const g = ctx.createLinearGradient(0, h * 0.55, 0, h); g.addColorStop(0, 'rgba(30,60,80,0.35)'); g.addColorStop(1, 'rgba(10,25,35,0.85)');
      ctx.fillStyle = g; ctx.fillRect(0, h * 0.55, w, h * 0.45);
      for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(r() * w, h * (0.56 + r() * 0.4), (20 + r() * 80) * (w / 1000), 2 * (w / 1000)); }
    },
  },
  {
    id: 'neonCity', label: 'مدينة نيون ممطرة',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0a0418'], [0.6, '#24103a'], [1, '#05020a']]);
      const k = w / 1000, base = h * 0.7;
      const neon = ['255,40,180', '40,220,255', '180,90,255', '255,170,40'];
      let x = 0;
      while (x < w) {
        const bw = (60 + r() * 120) * k, bh = h * (0.25 + r() * 0.4);
        ctx.fillStyle = '#0d0618'; ctx.fillRect(x, base - bh, bw, bh);
        if (r() < 0.6) { const c = neon[Math.floor(r() * 4)]; ctx.shadowColor = `rgb(${c})`; ctx.shadowBlur = 20 * k; ctx.fillStyle = `rgb(${c})`; ctx.fillRect(x + bw * 0.2, base - bh + r() * bh * 0.6, bw * 0.6, 8 * k); ctx.shadowBlur = 0; }
        for (let wy = base - bh + 14 * k; wy < base; wy += 20 * k) for (let wx = x + 8 * k; wx < x + bw - 8 * k; wx += 16 * k) if (r() < 0.15) { ctx.fillStyle = `rgba(${neon[Math.floor(r() * 4)]},0.6)`; ctx.fillRect(wx, wy, 6 * k, 8 * k); }
        x += bw + 4 * k;
      }
      ctx.fillStyle = '#07030d'; ctx.fillRect(0, base, w, h - base);
      for (let i = 0; i < 40; i++) { const c = neon[Math.floor(r() * 4)]; ctx.fillStyle = `rgba(${c},${0.1 + r() * 0.25})`; ctx.fillRect(r() * w, base + r() * (h - base), 4 * k, (40 + r() * 160) * k); }
      ctx.strokeStyle = 'rgba(200,200,255,0.2)'; ctx.lineWidth = 1.2 * k;
      for (let i = 0; i < 500; i++) { const x0 = r() * w, y0 = r() * h; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - 6 * k, y0 + 24 * k); ctx.stroke(); }
    },
  },
  {
    id: 'canyon', label: 'وادٍ صخري',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#f2c48a'], [0.35, '#e08a4a']]);
      glow(ctx, w * 0.5, h * 0.25, w * 0.4, 'rgba(255,240,200,0.7)');
      const layers = [['#b8582a', 0.32], ['#9a4422', 0.42], ['#7a3018', 0.55], ['#5a2010', 0.7], ['#3a140a', 0.85]];
      layers.forEach(([col, y], li) => {
        ctx.fillStyle = col;
        for (let side = -1; side <= 1; side += 2) {
          ctx.beginPath();
          const edge = side < 0 ? 0 : w, inner = w / 2 + side * w * (0.08 + li * 0.06);
          ctx.moveTo(edge, h); ctx.lineTo(edge, h * y);
          for (let i = 0; i <= 8; i++) { const t = i / 8; ctx.lineTo(edge + (inner - edge) * t, h * y + (r() - 0.3) * h * 0.04 + t * t * h * 0.08); }
          ctx.lineTo(inner, h); ctx.fill();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        for (let s = 0; s < 18; s++) ctx.fillRect(r() * w, h * y + r() * h * 0.15, (40 + r() * 140) * (w / 1000), 3 * (w / 1000));
      });
    },
  },
  {
    id: 'starTrails', label: 'مسارات النجوم',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#02040c'], [0.8, '#0e1630'], [1, '#05060c']]);
      const cx = w * 0.5, cy = h * 0.2;
      for (let i = 0; i < 420; i++) {
        const R = r() * h * 0.95, a0 = r() * S_TAU, len = 0.25 + r() * 0.35;
        ctx.strokeStyle = `rgba(${200 + r() * 55},${210 + r() * 45},255,${0.15 + r() * 0.5})`;
        ctx.lineWidth = (0.6 + r() * 1.6) * (w / 1000);
        ctx.beginPath(); ctx.arc(cx, cy, R, a0, a0 + len); ctx.stroke();
      }
      ridge(ctx, w, h, h * 0.82, h * 0.05, 1.5, '#03040a', r);
      ctx.fillStyle = '#03040a';
      const tx = w * 0.7, ty = h * 0.82;
      ctx.beginPath(); ctx.moveTo(tx - 50, ty); ctx.lineTo(tx, ty - h * 0.2); ctx.lineTo(tx + 50, ty); ctx.fill();
    },
  },
  {
    id: 'castle', label: 'قلعة على تل',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#141a30'], [0.6, '#6a4a6a'], [0.75, '#e0905a']]);
      glow(ctx, w * 0.3, h * 0.7, w * 0.35, 'rgba(255,190,130,0.5)');
      const k = w / 1000, cx = w * 0.55, base = h * 0.55;
      ridge(ctx, w, h, h * 0.62, h * 0.04, 1, '#2a1a28', r, true);
      ctx.fillStyle = '#120a14';
      ctx.beginPath(); ctx.moveTo(w * 0.2, h); ctx.quadraticCurveTo(cx, base - h * 0.02, w * 0.95, h); ctx.fill();
      const tower = (x, tw, th) => {
        ctx.fillRect(x - tw / 2, base - th, tw, th + 40 * k);
        for (let i = 0; i < 4; i++) ctx.fillRect(x - tw / 2 + (i * tw) / 3.5, base - th - 18 * k, tw / 7, 18 * k);
      };
      ctx.fillRect(cx - 160 * k, base - 120 * k, 320 * k, 160 * k);
      for (let i = 0; i < 9; i++) ctx.fillRect(cx - 160 * k + i * 38 * k, base - 140 * k, 20 * k, 20 * k);
      tower(cx - 170 * k, 70 * k, 220 * k); tower(cx + 170 * k, 70 * k, 240 * k); tower(cx, 90 * k, 330 * k);
      ctx.beginPath(); ctx.moveTo(cx - 55 * k, base - 330 * k); ctx.lineTo(cx, base - 420 * k); ctx.lineTo(cx + 55 * k, base - 330 * k); ctx.fill();
      ctx.fillStyle = 'rgba(255,200,110,0.85)';
      [[cx, base - 250 * k], [cx - 170 * k, base - 160 * k], [cx + 170 * k, base - 180 * k]].forEach(([x, y]) => ctx.fillRect(x - 6 * k, y, 12 * k, 22 * k));
      stars(ctx, w, h, r, 150, h * 0.35);
    },
  },
  {
    id: 'sandstorm', label: 'عاصفة رملية',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#8a5a2a'], [0.5, '#c8904a'], [1, '#6a3e18']]);
      for (let i = 0; i < 70; i++) {
        const x = r() * w * 1.2 - w * 0.1, y = r() * h, R = w * (0.1 + r() * 0.25);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${200 + r() * 40},${150 + r() * 40},${90 + r() * 30},0.3)`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.save(); ctx.translate(x, y); ctx.scale(2.5, 0.7); ctx.beginPath(); ctx.arc(0, 0, R, 0, S_TAU); ctx.fill(); ctx.restore();
      }
      ridge(ctx, w, h, h * 0.82, h * 0.05, 0.7, 'rgba(90,50,20,0.7)', r, true);
      const k = w / 1000;
      ctx.fillStyle = 'rgba(50,25,10,0.55)';
      [[0.3, 1], [0.36, 0.85], [0.41, 0.75]].forEach(([fx, s]) => {
        const x = w * fx, y = h * 0.8;
        ctx.beginPath(); ctx.ellipse(x, y - 60 * k * s, 14 * k * s, 16 * k * s, 0, 0, S_TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 30 * k * s, y + 40 * k * s); ctx.lineTo(x - 18 * k * s, y - 44 * k * s); ctx.lineTo(x + 18 * k * s, y - 44 * k * s); ctx.lineTo(x + 34 * k * s, y + 40 * k * s); ctx.fill();
      });
      ctx.strokeStyle = 'rgba(255,220,170,0.25)'; ctx.lineWidth = 1.5 * k;
      for (let i = 0; i < 400; i++) { const x = r() * w, y = r() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40 * k, y + 6 * k); ctx.stroke(); }
    },
  },
  {
    id: 'warplanes', label: 'طائرات فوق الغيوم', cat: 'military',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1a2436'], [0.55, '#7a8aa0'], [0.7, '#d8c8b0']]);
      for (let i = 0; i < 50; i++) { const x = r() * w, y = h * (0.6 + r() * 0.4), R = w * (0.1 + r() * 0.15); glow(ctx, x, y, R, 'rgba(240,240,245,0.5)'); }
      const k = w / 1000;
      const jet = (x, y, s) => {
        ctx.fillStyle = '#14181f';
        ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35); ctx.scale(s, s);
        ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(80, -4); ctx.lineTo(100, 0); ctx.lineTo(80, 4); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-50, -70); ctx.lineTo(-30, -70); ctx.lineTo(25, -2); ctx.lineTo(25, 2); ctx.lineTo(-30, 70); ctx.lineTo(-50, 70); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(-100, -28); ctx.lineTo(-88, -28); ctx.lineTo(-65, 0); ctx.lineTo(-88, 28); ctx.lineTo(-100, 28); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.moveTo(x - 80 * s * Math.cos(0.35), y + 80 * s * Math.sin(0.35)); ctx.lineTo(x - w * 0.6 * Math.cos(0.35), y + w * 0.6 * Math.sin(0.35)); ctx.stroke();
      };
      jet(w * 0.62, h * 0.3, 1.2 * k); jet(w * 0.45, h * 0.42, 0.9 * k); jet(w * 0.78, h * 0.45, 0.8 * k);
    },
  },
  {
    id: 'tanks', label: 'مدرّعات عند الغروب', cat: 'military',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#2a1a1a'], [0.5, '#a04a2a'], [0.7, '#e8904a'], [0.72, '#4a2a18'], [1, '#140a06']]);
      glow(ctx, w * 0.55, h * 0.68, w * 0.3, 'rgba(255,200,120,0.6)');
      for (let i = 0; i < 30; i++) glow(ctx, r() * w, h * (0.4 + r() * 0.3), w * (0.08 + r() * 0.1), 'rgba(40,25,20,0.35)');
      const k = w / 1000, gy = h * 0.74;
      ctx.fillStyle = '#100805'; ctx.fillRect(0, gy, w, h);
      const tank = (x, s, flip) => {
        ctx.save(); ctx.translate(x, gy); ctx.scale(s * flip, s); ctx.fillStyle = '#100805';
        ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(-130, -30); ctx.lineTo(130, -30); ctx.lineTo(120, 0); ctx.closePath(); ctx.fill();
        ctx.fillRect(-110, -60, 210, 32);
        ctx.beginPath(); ctx.moveTo(-60, -60); ctx.lineTo(-40, -100); ctx.lineTo(50, -100); ctx.lineTo(70, -60); ctx.fill();
        ctx.fillRect(50, -88, 160, 10);
        ctx.restore();
      };
      tank(w * 0.3, 1.1 * k, 1); tank(w * 0.75, 0.8 * k, -1);
      ctx.fillStyle = 'rgba(255,170,90,0.7)';
      for (let i = 0; i < 80; i++) { ctx.globalAlpha = r(); ctx.fillRect(r() * w, r() * h * 0.7, 2 * k, 2 * k); }
      ctx.globalAlpha = 1;
    },
  },
  {
    id: 'barbedWire', label: 'أسلاك شائكة', cat: 'security',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#6a7580'], [0.6, '#3a424c'], [1, '#14171b']]);
      glow(ctx, w * 0.7, h * 0.2, w * 0.6, 'rgba(255,240,220,0.35)');
      const k = w / 1000;
      const wire = (y, amp, s) => {
        ctx.strokeStyle = '#0a0b0d'; ctx.lineWidth = 4 * k * s;
        ctx.beginPath(); for (let x = -20; x <= w + 20; x += 10) ctx.lineTo(x, y + Math.sin(x / (90 * s)) * amp); ctx.stroke();
        ctx.strokeStyle = 'rgba(210,215,220,0.6)'; ctx.lineWidth = 1.4 * k * s;
        ctx.beginPath(); for (let x = -20; x <= w + 20; x += 10) ctx.lineTo(x, y - 1.5 * k + Math.sin(x / (90 * s)) * amp); ctx.stroke();
        for (let x = 30 * k; x < w; x += 70 * k * s) {
          const yy = y + Math.sin(x / (90 * s)) * amp;
          ctx.strokeStyle = '#0a0b0d'; ctx.lineWidth = 3 * k * s;
          ctx.beginPath(); ctx.moveTo(x - 14 * k * s, yy - 14 * k * s); ctx.lineTo(x + 14 * k * s, yy + 14 * k * s); ctx.moveTo(x + 14 * k * s, yy - 14 * k * s); ctx.lineTo(x - 14 * k * s, yy + 14 * k * s); ctx.stroke();
        }
      };
      wire(h * 0.3, 18 * k, 0.8); wire(h * 0.62, 26 * k, 1.2); wire(h * 0.86, 34 * k, 1.6);
    },
  },
  {
    id: 'terminal', label: 'شاشة أوامر', cat: 'security',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#030805'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000, fs = 20 * k;
      ctx.font = `${fs}px monospace`;
      const chars = '0123456789ABCDEF';
      for (let y = fs * 2; y < h; y += fs * 1.5) {
        let line = '';
        const n = Math.floor(10 + r() * 34);
        for (let i = 0; i < n; i++) line += r() < 0.15 ? ' ' : chars[Math.floor(r() * 16)];
        ctx.fillStyle = r() < 0.08 ? 'rgba(255,80,80,0.8)' : `rgba(60,255,140,${0.25 + r() * 0.45})`;
        ctx.fillText('> ' + line, 40 * k, y);
      }
      glow(ctx, w / 2, h / 2, w * 0.6, 'rgba(40,255,120,0.08)');
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let y = 0; y < h; y += 4 * k) ctx.fillRect(0, y, w, 1.6 * k);
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.7);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.8)'); ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'searchlights', label: 'كشافات ليلية', cat: 'security',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#03050c'], [1, '#121a2a']]);
      stars(ctx, w, h, r, 200, h * 0.6);
      ctx.globalCompositeOperation = 'lighter';
      [[0.2, -0.35], [0.5, 0.15], [0.82, 0.45]].forEach(([fx, a]) => {
        const x = w * fx, y = h * 0.88;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, 0, -h);
        g.addColorStop(0, 'rgba(220,235,255,0.45)'); g.addColorStop(1, 'rgba(220,235,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(w * 0.12, -h); ctx.lineTo(-w * 0.12, -h); ctx.fill();
        ctx.restore();
      });
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#02030a'; ctx.fillRect(0, h * 0.88, w, h);
      const k = w / 1000;
      for (let x = 0; x < w; x += 40 * k) ctx.fillRect(x, h * 0.84, 4 * k, h * 0.05);
      ctx.fillRect(0, h * 0.85, w, 3 * k);
    },
  },
  {
    id: 'scope', label: 'منظار مراقبة', cat: 'security',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#3a4a3a'], [0.6, '#5a6a50'], [1, '#2a3022']]);
      const k = w / 1000;
      for (let i = 0; i < 12; i++) { ctx.fillStyle = `rgba(${30 + r() * 30},${40 + r() * 30},${30 + r() * 20},0.8)`; const bw = w * (0.05 + r() * 0.1); ctx.fillRect(r() * w, h * (0.5 + r() * 0.2), bw, h); }
      const cx = w / 2, cy = h * 0.5, R = w * 0.42;
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.moveTo(cx + R, cy); ctx.arc(cx, cy, R, 0, S_TAU, true); ctx.fill();
      const v = ctx.createRadialGradient(cx, cy, R * 0.7, cx, cy, R); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = v; ctx.beginPath(); ctx.arc(cx, cy, R, 0, S_TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(10,10,10,0.9)'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx - 30 * k, cy); ctx.moveTo(cx + 30 * k, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy - 30 * k); ctx.moveTo(cx, cy + 30 * k); ctx.lineTo(cx, cy + R); ctx.stroke();
      ctx.lineWidth = 2 * k;
      for (let i = 1; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 50 * k, cy - 8 * k); ctx.lineTo(cx + i * 50 * k, cy + 8 * k); ctx.moveTo(cx - i * 50 * k, cy - 8 * k); ctx.lineTo(cx - i * 50 * k, cy + 8 * k); ctx.moveTo(cx - 8 * k, cy + i * 50 * k); ctx.lineTo(cx + 8 * k, cy + i * 50 * k); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,40,30,0.9)'; ctx.beginPath(); ctx.arc(cx, cy, 5 * k, 0, S_TAU); ctx.fill();
    },
  },
  {
    id: 'marbleWhite', label: 'رخام أبيض',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#efece6'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) glow(ctx, r() * w, r() * h, w * (0.15 + r() * 0.3), 'rgba(200,195,185,0.18)');
      const k = w / 1000;
      for (let v = 0; v < 14; v++) {
        let x = r() * w, y = -20;
        const dx = (r() - 0.5) * 2.2;
        ctx.strokeStyle = r() < 0.25 ? 'rgba(190,150,80,0.55)' : `rgba(90,90,95,${0.12 + r() * 0.25})`;
        ctx.lineWidth = (0.6 + r() * 2.4) * k;
        ctx.beginPath(); ctx.moveTo(x, y);
        while (y < h + 20) { x += dx * 18 * k + (r() - 0.5) * 30 * k; y += (14 + r() * 26) * k; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    },
  },
  {
    id: 'concreteWall', label: 'جدار إسمنتي',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#6e6c68'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) glow(ctx, r() * w, r() * h, w * (0.08 + r() * 0.2), `rgba(${r() < 0.5 ? '40,40,40' : '170,168,160'},0.15)`);
      const img = ctx.getImageData(0, 0, w, h), d = img.data;
      for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 34; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      ctx.putImageData(img, 0, 0);
      const k = w / 1000;
      ctx.strokeStyle = 'rgba(30,30,30,0.5)'; ctx.lineWidth = 2 * k;
      for (let y = h / 3; y < h; y += h / 3) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      for (let x = w / 2; x < w; x += w / 2) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      ctx.fillStyle = 'rgba(30,30,30,0.55)';
      [[0.25, 1 / 6], [0.75, 1 / 6], [0.25, 0.5], [0.75, 0.5], [0.25, 5 / 6], [0.75, 5 / 6]].forEach(([fx, fy]) => { ctx.beginPath(); ctx.arc(w * fx, h * fy, 8 * k, 0, S_TAU); ctx.fill(); });
    },
  },
  {
    id: 'goldBrush', label: 'ضربات فرشاة ذهبية',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#0e0c0a'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000;
      for (let s = 0; s < 4; s++) {
        const y0 = h * (0.15 + s * 0.22 + r() * 0.05), len = w * (0.6 + r() * 0.5), x0 = r() * w * 0.3 - w * 0.1, thick = (50 + r() * 90) * k;
        for (let i = 0; i < 90; i++) {
          const off = (r() - 0.5) * thick;
          const g = ctx.createLinearGradient(x0, 0, x0 + len, 0);
          g.addColorStop(0, 'rgba(240,200,110,0)'); g.addColorStop(0.15, `rgba(${230 + r() * 25},${180 + r() * 40},${80 + r() * 50},${0.2 + r() * 0.3})`); g.addColorStop(0.85, `rgba(${200 + r() * 40},${150 + r() * 40},60,${0.15 + r() * 0.3})`); g.addColorStop(1, 'rgba(240,200,110,0)');
          ctx.strokeStyle = g; ctx.lineWidth = (1 + r() * 4) * k;
          ctx.beginPath(); ctx.moveTo(x0, y0 + off); ctx.bezierCurveTo(x0 + len * 0.3, y0 + off - 20 * k, x0 + len * 0.7, y0 + off + 25 * k, x0 + len, y0 + off - 10 * k); ctx.stroke();
        }
      }
    },
  },
  {
    id: 'paperLayers', label: 'طبقات ورقية',
    draw(ctx, w, h, r) {
      const cols = ['#0e3a4a', '#155a6a', '#1e7a80', '#4aa89a', '#a8d8c8', '#f2ead6'];
      ctx.fillStyle = cols[0]; ctx.fillRect(0, 0, w, h);
      cols.slice(1).forEach((c, i) => {
        const base = h * (0.35 + i * 0.13), amp = h * 0.05, ph = r() * 6;
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 30 * (w / 1000); ctx.shadowOffsetY = -6 * (w / 1000);
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 10) ctx.lineTo(x, base + Math.sin(x / (w / 2.4) + ph) * amp + Math.sin(x / (w / 7) + ph) * amp * 0.3);
        ctx.lineTo(w, h); ctx.fill();
      });
      ctx.shadowColor = 'transparent';
      glow(ctx, w * 0.7, h * 0.18, w * 0.12, 'rgba(255,240,200,0.9)');
    },
  },
  {
    id: 'fluid', label: 'سائل لوني',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#120820'; ctx.fillRect(0, 0, w, h);
      const cols = ['255,90,140', '120,80,255', '40,200,220', '255,180,80'];
      for (let b = 0; b < 7; b++) {
        const c = cols[b % 4], cx = r() * w, cy = r() * h;
        ctx.fillStyle = `rgba(${c},0.5)`;
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) { const a = (i / 64) * S_TAU, rr = w * (0.25 + 0.08 * Math.sin(a * 3 + b) + 0.05 * Math.sin(a * 5 + b * 2)); i ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.3) : ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.3); }
        ctx.fill();
      }
      ctx.filter = 'blur(40px)';
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; tmp.getContext('2d').drawImage(ctx.canvas, 0, 0);
      ctx.clearRect(0, 0, w, h); ctx.drawImage(tmp, 0, 0); ctx.filter = 'none';
    },
  },
  {
    id: 'pMashrabiya', label: 'مشربية', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#f0c070'; ctx.fillRect(0, 0, w, h);
      const S = w / 8;
      ctx.fillStyle = '#3a2210';
      for (let y = 0; y < h + S; y += S) for (let x = 0; x < w + S; x += S) {
        ctx.save(); ctx.translate(x, y);
        ctx.beginPath(); ctx.rect(-S / 2, -S / 2, S, S);
        ctx.moveTo(0, -S * 0.36); ctx.lineTo(S * 0.36, 0); ctx.lineTo(0, S * 0.36); ctx.lineTo(-S * 0.36, 0); ctx.closePath();
        ctx.fill('evenodd');
        ctx.beginPath(); ctx.arc(0, 0, S * 0.1, 0, S_TAU); ctx.fill();
        ctx.restore();
      }
      const v = ctx.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, h * 0.8);
      v.addColorStop(0, 'rgba(255,230,160,0.25)'); v.addColorStop(1, 'rgba(20,10,0,0.7)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'pGirih', label: 'نجوم متشابكة', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#0c1a2e'; ctx.fillRect(0, 0, w, h);
      const S = w / 4, k = w / 1000;
      ctx.lineWidth = 6 * k; ctx.strokeStyle = '#d4af6a'; ctx.lineJoin = 'round';
      const star = (cx, cy, R, n) => { ctx.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = (i * Math.PI) / n, rr = i % 2 ? R * 0.55 : R; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); };
      for (let y = 0; y < h + S; y += S) for (let x = 0; x < w + S; x += S) {
        star(x, y, S * 0.46, 8); ctx.fillStyle = '#16304e'; ctx.fill(); ctx.stroke();
        star(x, y, S * 0.2, 8); ctx.fillStyle = '#d4af6a'; ctx.fill();
        star(x + S / 2, y + S / 2, S * 0.2, 4); ctx.fillStyle = '#7a1c2a'; ctx.fill(); ctx.stroke();
      }
    },
  },
  {
    id: 'pWaves', label: 'موجات خطية', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#0d0d12'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000;
      for (let i = 0; i < 70; i++) {
        const y0 = (h / 70) * i;
        ctx.strokeStyle = `hsla(${20 + i * 2.2},80%,${45 + (i % 5) * 5}%,0.85)`; ctx.lineWidth = 3 * k;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y0 + Math.sin(x / (w / 3) + i * 0.15) * 40 * k + Math.sin(x / (w / 9) + i * 0.3) * 10 * k);
        ctx.stroke();
      }
    },
  },
  {
    id: 'pArches', label: 'أقواس متكررة', cat: 'pattern',
    draw(ctx, w, h) {
      ctx.fillStyle = '#e9dcc4'; ctx.fillRect(0, 0, w, h);
      const cw = w / 4, ch = cw * 1.6, k = w / 1000;
      const cols = ['#1f4a5a', '#c0623a', '#d9a648', '#2f6a4a'];
      for (let row = 0, y = 0; y < h + ch; y += ch, row++) for (let col = 0, x = 0; x < w; x += cw, col++) {
        const c = cols[(row + col) % 4], aw = cw * 0.7, ax = x + (cw - aw) / 2, ay = y + ch * 0.15;
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(ax, y + ch * 0.92); ctx.lineTo(ax, ay + aw / 2); ctx.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0); ctx.lineTo(ax + aw, y + ch * 0.92); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#e9dcc4'; ctx.lineWidth = 6 * k;
        ctx.beginPath(); ctx.moveTo(ax + aw * 0.2, y + ch * 0.92); ctx.lineTo(ax + aw * 0.2, ay + aw / 2 + aw * 0.05); ctx.arc(ax + aw / 2, ay + aw / 2 + aw * 0.05, aw * 0.3, Math.PI, 0); ctx.lineTo(ax + aw * 0.8, y + ch * 0.92); ctx.stroke();
      }
    },
  },
  // ═════════════ أكاديمي وصحافة وكتابة ═════════════
  {
    id: 'newspaper', label: 'صفحة صحيفة', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#e9e2d2'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000, m = 50 * k;
      ctx.fillStyle = '#1a1714';
      ctx.fillRect(m, 60 * k, w - m * 2, 90 * k);
      ctx.fillRect(m, 165 * k, w - m * 2, 4 * k); ctx.fillRect(m, 178 * k, w - m * 2, 1.5 * k);
      const cols = 4, gap = 22 * k, cw = (w - m * 2 - gap * (cols - 1)) / cols;
      let y0 = 210 * k;
      // صورة رئيسية
      ctx.fillStyle = '#9a948a'; ctx.fillRect(m, y0, cw * 2 + gap, 300 * k);
      for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(30,28,25,${r() * 0.25})`; ctx.fillRect(m + r() * (cw * 2 + gap), y0 + r() * 300 * k, 3 * k, 3 * k); }
      for (let c = 0; c < cols; c++) {
        const x = w - m - (c + 1) * cw - c * gap;
        let y = c < 2 ? y0 : y0 + 320 * k;
        if (c >= 2) { ctx.fillStyle = '#1a1714'; ctx.fillRect(x, y0, cw, 34 * k); y = y0 + 50 * k; }
        while (y < h - m) {
          if (r() < 0.06) { ctx.fillStyle = '#1a1714'; ctx.fillRect(x, y, cw * (0.5 + r() * 0.5), 18 * k); y += 34 * k; continue; }
          const len = r() < 0.12 ? cw * (0.3 + r() * 0.4) : cw;
          ctx.fillStyle = 'rgba(40,36,32,0.55)'; ctx.fillRect(x + cw - len, y, len, 5 * k);
          y += 13 * k;
        }
        if (c < cols - 1) { ctx.fillStyle = 'rgba(26,23,20,0.4)'; ctx.fillRect(x - gap / 2, y0, 1.2 * k, h - y0 - m); }
      }
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(90,70,40,0.45)'); ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'journalPage', label: 'مجلة علمية', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000, m = 70 * k;
      ctx.fillStyle = '#1d3a5f'; ctx.fillRect(0, 0, w, 26 * k);
      ctx.fillStyle = 'rgba(30,30,35,0.8)';
      ctx.fillRect(m + 120 * k, 90 * k, w - m * 2 - 240 * k, 22 * k); ctx.fillRect(m + 200 * k, 126 * k, w - m * 2 - 400 * k, 22 * k);
      ctx.fillStyle = 'rgba(30,30,35,0.45)'; ctx.fillRect(m + 300 * k, 175 * k, w - m * 2 - 600 * k, 9 * k);
      ctx.fillStyle = '#eef1f5'; ctx.fillRect(m, 215 * k, w - m * 2, 170 * k);
      for (let y = 235 * k; y < 370 * k; y += 14 * k) { ctx.fillStyle = 'rgba(40,40,50,0.45)'; ctx.fillRect(m + 20 * k, y, w - m * 2 - 40 * k, 5 * k); }
      const cw = (w - m * 3) / 2;
      for (let c = 0; c < 2; c++) {
        const x = m + c * (cw + m);
        let y = 420 * k;
        while (y < h - m) {
          if (c === 0 && y > 700 * k && y < 720 * k) {
            ctx.strokeStyle = '#1d3a5f'; ctx.lineWidth = 2 * k; ctx.strokeRect(x, y, cw, 260 * k);
            ctx.beginPath(); ctx.moveTo(x + 20 * k, y + 230 * k); for (let i = 0; i <= 10; i++) ctx.lineTo(x + 20 * k + (cw - 40 * k) * (i / 10), y + 230 * k - (i * i * 1.8 + r() * 20) * k); ctx.stroke();
            ctx.fillStyle = 'rgba(29,58,95,0.25)'; for (let i = 0; i < 7; i++) ctx.fillRect(x + 30 * k + i * (cw / 8), y + 230 * k - (40 + r() * 120) * k, 18 * k, (40 + r() * 120) * k * 0 + 1);
            y += 290 * k; continue;
          }
          if (r() < 0.05) { ctx.fillStyle = 'rgba(29,58,95,0.9)'; ctx.fillRect(x + cw * 0.4, y, cw * 0.6, 9 * k); y += 26 * k; continue; }
          ctx.fillStyle = 'rgba(40,40,50,0.4)'; ctx.fillRect(x + (r() < 0.1 ? cw * 0.3 : 0), y, r() < 0.1 ? cw * 0.7 : cw, 5 * k);
          y += 13 * k;
        }
      }
    },
  },
  {
    id: 'typewriter', label: 'آلة كاتبة', cat: 'academic',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#2a1d14'], [1, '#120c08']]);
      glow(ctx, w * 0.5, h * 0.35, w * 0.7, 'rgba(255,200,130,0.2)');
      const k = w / 1000;
      // ورقة
      ctx.save(); ctx.translate(w * 0.5, h * 0.36); ctx.rotate(-0.03);
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40 * k;
      ctx.fillStyle = '#f2ead8'; ctx.fillRect(-w * 0.3, -h * 0.38, w * 0.6, h * 0.5); ctx.shadowBlur = 0;
      ctx.font = `${24 * k}px "Courier New", monospace`; ctx.fillStyle = 'rgba(30,25,20,0.75)';
      for (let i = 0; i < 5; i++) { let line = ''; const n = 16 + Math.floor(r() * 12); for (let j = 0; j < n; j++) line += r() < 0.18 ? ' ' : String.fromCharCode(97 + Math.floor(r() * 26)); ctx.fillText(line, -w * 0.25, -h * 0.1 + i * 34 * k); }
      ctx.restore();
      // جسم الآلة
      ctx.fillStyle = '#0e0d0c';
      ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.95); ctx.lineTo(w * 0.15, h * 0.55); ctx.lineTo(w * 0.85, h * 0.55); ctx.lineTo(w * 0.9, h * 0.95); ctx.fill();
      ctx.fillStyle = '#1e1c1a'; ctx.fillRect(w * 0.12, h * 0.48, w * 0.76, h * 0.07);
      const g = ctx.createLinearGradient(0, h * 0.48, 0, h * 0.55); g.addColorStop(0, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(w * 0.12, h * 0.48, w * 0.76, h * 0.07);
      for (let row = 0; row < 4; row++) for (let i = 0; i < 10 - (row % 2); i++) {
        const x = w * (0.22 + row * 0.015) + i * w * 0.062, y = h * (0.64 + row * 0.07);
        ctx.fillStyle = '#2b2825'; ctx.beginPath(); ctx.arc(x, y, w * 0.024, 0, S_TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(210,180,120,0.6)'; ctx.lineWidth = 2 * k; ctx.stroke();
        ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.arc(x, y, w * 0.016, 0, S_TAU); ctx.fill();
      }
    },
  },
  {
    id: 'linedNotebook', label: 'دفتر مسطّر', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#fbf8ef'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000;
      ctx.strokeStyle = 'rgba(90,140,200,0.45)'; ctx.lineWidth = 2 * k;
      for (let y = 150 * k; y < h; y += 46 * k) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(220,70,70,0.6)'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(w - 120 * k, 0); ctx.lineTo(w - 120 * k, h); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,50,110,0.55)'; ctx.lineWidth = 3 * k; ctx.lineCap = 'round';
      for (let line = 0; line < 9; line++) {
        const y = 150 * k + (line + 4) * 46 * k - 10 * k;
        let x = w - 160 * k; const end = 120 * k + r() * 300 * k;
        ctx.beginPath(); ctx.moveTo(x, y);
        while (x > end) { const step = (8 + r() * 16) * k; x -= step; ctx.lineTo(x, y - (r() * 14) * k * (r() < 0.3 ? 1.6 : 1)); }
        ctx.stroke();
      }
      ctx.fillStyle = '#2a2622';
      for (let y = 60 * k; y < h; y += 90 * k) { ctx.beginPath(); ctx.arc(w - 50 * k, y, 14 * k, 0, S_TAU); ctx.fill(); }
    },
  },
  {
    id: 'chalkboard', label: 'سبّورة ومعادلات', cat: 'academic',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#1f3a2c'], [1, '#132a1f']]);
      for (let i = 0; i < 30; i++) glow(ctx, r() * w, r() * h, w * (0.1 + r() * 0.2), 'rgba(220,230,220,0.05)');
      const k = w / 1000;
      const eqs = ['E = mc²', '∫ f(x) dx', 'a² + b² = c²', 'Σ n = n(n+1)/2', 'F = ma', 'π ≈ 3.1416', 'Δx · Δp ≥ ħ/2', 'lim x→∞', 'sin²θ + cos²θ = 1', 'PV = nRT'];
      for (let i = 0; i < 16; i++) {
        ctx.save(); ctx.translate(r() * w * 0.8 + w * 0.05, r() * h * 0.9 + h * 0.05); ctx.rotate((r() - 0.5) * 0.15);
        ctx.font = `${(30 + r() * 30) * k}px Georgia, serif`; ctx.fillStyle = `rgba(240,240,230,${0.35 + r() * 0.45})`;
        ctx.fillText(eqs[Math.floor(r() * eqs.length)], 0, 0); ctx.restore();
      }
      ctx.strokeStyle = 'rgba(240,240,230,0.4)'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.arc(w * 0.7, h * 0.7, w * 0.12, 0, S_TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.58, h * 0.7); ctx.lineTo(w * 0.82, h * 0.7); ctx.moveTo(w * 0.7, h * 0.7); ctx.lineTo(w * 0.78, h * 0.62); ctx.stroke();
      ctx.fillStyle = '#5a3a20'; ctx.fillRect(0, h - 40 * k, w, 40 * k); ctx.fillRect(0, 0, w, 24 * k);
    },
  },
  {
    id: 'openBook', label: 'كتاب مفتوح', cat: 'academic',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#2a1c12'], [1, '#0e0905']]);
      glow(ctx, w * 0.5, h * 0.55, w * 0.7, 'rgba(255,210,150,0.25)');
      const k = w / 1000, cx = w / 2, top = h * 0.42, bot = h * 0.88, pw = w * 0.44;
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 50 * k; ctx.shadowOffsetY = 20 * k;
      ctx.fillStyle = '#4a2a16'; ctx.fillRect(cx - pw - 14 * k, top + 10 * k, pw * 2 + 28 * k, bot - top);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      for (let side = -1; side <= 1; side += 2) {
        ctx.fillStyle = '#f2e8d2';
        ctx.beginPath(); ctx.moveTo(cx, top + 20 * k); ctx.quadraticCurveTo(cx + side * pw * 0.5, top - 30 * k, cx + side * pw, top); ctx.lineTo(cx + side * pw, bot - 10 * k); ctx.quadraticCurveTo(cx + side * pw * 0.5, bot - 30 * k, cx, bot); ctx.closePath(); ctx.fill();
        const g = ctx.createLinearGradient(cx, 0, cx + side * pw * 0.25, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fill();
        for (let y = top + 50 * k; y < bot - 50 * k; y += 18 * k) { const inset = 40 * k; ctx.fillStyle = 'rgba(60,45,30,0.4)'; const len = pw - inset * 2 - (r() < 0.1 ? r() * pw * 0.4 : 0); ctx.fillRect(side < 0 ? cx - inset - len : cx + inset, y + (Math.abs(y - (top + bot) / 2) / h) * 0, len, 5 * k); }
      }
      ctx.fillStyle = 'rgba(255,240,200,0.5)';
      for (let i = 0; i < 60; i++) { ctx.globalAlpha = r() * 0.8; ctx.beginPath(); ctx.arc(cx + (r() - 0.5) * w * 0.6, top - r() * h * 0.35, (1 + r() * 3) * k, 0, S_TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    },
  },
  {
    id: 'quill', label: 'ريشة ومحبرة', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#d9c49a'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 25; i++) glow(ctx, r() * w, r() * h, w * (0.08 + r() * 0.2), `rgba(120,80,30,${0.06 + r() * 0.08})`);
      const k = w / 1000;
      ctx.strokeStyle = 'rgba(40,25,10,0.55)'; ctx.lineWidth = 3 * k; ctx.lineCap = 'round';
      for (let line = 0; line < 10; line++) { const y = h * 0.12 + line * 46 * k; let x = w * 0.88; ctx.beginPath(); ctx.moveTo(x, y); while (x > w * (0.2 + r() * 0.1)) { x -= (10 + r() * 20) * k; ctx.quadraticCurveTo(x + 6 * k, y - r() * 20 * k, x, y - r() * 6 * k); } ctx.stroke(); }
      const ix = w * 0.3, iy = h * 0.8;
      ctx.fillStyle = '#121010'; ctx.beginPath(); ctx.ellipse(ix, iy, 90 * k, 26 * k, 0, 0, S_TAU); ctx.fill();
      ctx.fillRect(ix - 90 * k, iy - 110 * k, 180 * k, 110 * k);
      ctx.beginPath(); ctx.ellipse(ix, iy - 110 * k, 90 * k, 26 * k, 0, 0, S_TAU); ctx.fillStyle = '#2a2622'; ctx.fill();
      ctx.fillStyle = '#121010'; ctx.fillRect(ix - 40 * k, iy - 150 * k, 80 * k, 40 * k);
      ctx.save(); ctx.translate(ix + 10 * k, iy - 140 * k); ctx.rotate(0.55);
      const fl = h * 0.5;
      ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(70 * k, -fl * 0.4, 30 * k, -fl); ctx.quadraticCurveTo(-30 * k, -fl * 0.5, 0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(120,100,70,0.6)'; ctx.lineWidth = 1.5 * k;
      for (let i = 0; i < 40; i++) { const t = i / 40; ctx.beginPath(); ctx.moveTo(8 * k * t, -fl * t); ctx.lineTo(40 * k * Math.sin(t * 3), -fl * t - 30 * k); ctx.stroke(); }
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.moveTo(0, 30 * k); ctx.quadraticCurveTo(20 * k, -fl * 0.5, 30 * k, -fl); ctx.stroke();
      ctx.restore();
    },
  },
  {
    id: 'graphPaper', label: 'ورق بياني ورسوم', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#f7fafc'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000;
      for (let x = 0; x < w; x += 20 * k) { ctx.strokeStyle = (Math.round(x / (20 * k)) % 5 === 0) ? 'rgba(60,140,180,0.35)' : 'rgba(60,140,180,0.15)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 20 * k) { ctx.strokeStyle = (Math.round(y / (20 * k)) % 5 === 0) ? 'rgba(60,140,180,0.35)' : 'rgba(60,140,180,0.15)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const ox = 100 * k, oy = h * 0.88;
      ctx.strokeStyle = '#1a2a3a'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(ox, h * 0.45); ctx.lineTo(ox, oy); ctx.lineTo(w - 60 * k, oy); ctx.stroke();
      const series = [['#d9534f', 0], ['#2a7ab8', 1], ['#3a9a5a', 2]];
      series.forEach(([c, s]) => {
        ctx.strokeStyle = c; ctx.lineWidth = 4 * k; ctx.beginPath();
        let y = oy - (60 + s * 40) * k;
        for (let i = 0; i <= 14; i++) { const x = ox + i * ((w - 180 * k) / 14); y -= (r() - 0.35 + s * 0.05) * 50 * k; y = Math.max(h * 0.48, Math.min(oy - 10 * k, y)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); ctx.fillStyle = c; ctx.fillRect(x - 4 * k, y - 4 * k, 8 * k, 8 * k); }
        ctx.stroke();
      });
      for (let i = 0; i < 6; i++) { const bh = (60 + r() * 220) * k; ctx.fillStyle = ['rgba(42,122,184,0.6)', 'rgba(217,83,79,0.6)'][i % 2]; ctx.fillRect(ox + 40 * k + i * 120 * k, h * 0.35 - bh, 60 * k, bh); }
      ctx.strokeStyle = '#1a2a3a'; ctx.beginPath(); ctx.moveTo(ox, h * 0.08); ctx.lineTo(ox, h * 0.35); ctx.lineTo(w - 60 * k, h * 0.35); ctx.stroke();
    },
  },
  {
    id: 'deskTop', label: 'مكتب باحث', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#5a3820'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) { ctx.strokeStyle = `rgba(${r() < 0.5 ? '40,20,8' : '150,100,60'},${0.1 + r() * 0.15})`; ctx.lineWidth = 1 + r() * 3; const y = r() * h; ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= w; x += 50) ctx.lineTo(x, y + Math.sin(x / 200 + i) * 4); ctx.stroke(); }
      const k = w / 1000;
      const paper = (x, y, pw, ph, rot, col) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24 * k; ctx.shadowOffsetY = 8 * k;
        ctx.fillStyle = col; ctx.fillRect(-pw / 2, -ph / 2, pw, ph); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        for (let yy = -ph / 2 + 40 * k; yy < ph / 2 - 30 * k; yy += 16 * k) { ctx.fillStyle = 'rgba(40,40,40,0.35)'; ctx.fillRect(-pw / 2 + 30 * k, yy, pw - 60 * k - (r() < 0.15 ? r() * pw * 0.4 : 0), 5 * k); }
        ctx.restore();
      };
      paper(w * 0.35, h * 0.3, w * 0.5, h * 0.42, -0.12, '#f4f1ea');
      paper(w * 0.62, h * 0.5, w * 0.5, h * 0.42, 0.08, '#fbfaf6');
      paper(w * 0.4, h * 0.78, w * 0.45, h * 0.35, -0.04, '#efe8d6');
      ctx.save(); ctx.translate(w * 0.8, h * 0.82); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 20 * k;
      ctx.fillStyle = '#e8e2d6'; ctx.beginPath(); ctx.arc(0, 0, 80 * k, 0, S_TAU); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#3a1e0e'; ctx.beginPath(); ctx.arc(0, 0, 64 * k, 0, S_TAU); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(w * 0.75, h * 0.25); ctx.rotate(-0.7); ctx.fillStyle = '#1a1a1c'; ctx.fillRect(-10 * k, -170 * k, 20 * k, 340 * k); ctx.fillStyle = '#c9a04a'; ctx.fillRect(-10 * k, -100 * k, 20 * k, 10 * k); ctx.restore();
      ctx.save(); ctx.translate(w * 0.15, h * 0.62); ctx.rotate(0.3); ctx.strokeStyle = '#c9a04a'; ctx.lineWidth = 6 * k; ctx.beginPath(); ctx.arc(-40 * k, 0, 36 * k, 0, S_TAU); ctx.arc(40 * k, 0, 36 * k, 0, S_TAU); ctx.stroke(); ctx.restore();
    },
  },
  {
    id: 'metalType', label: 'حروف طباعة', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000, s = 78 * k;
      const letters = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let y = 0; y < h + s; y += s) for (let x = 0; x < w + s; x += s) {
        const sh = 0.3 + r() * 0.4;
        const g = ctx.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, `rgba(${150 * sh + 60},${150 * sh + 60},${150 * sh + 60},1)`); g.addColorStop(1, `rgba(${70 * sh},${70 * sh},${70 * sh},1)`);
        ctx.fillStyle = g; ctx.fillRect(x + 3 * k, y + 3 * k, s - 6 * k, s - 6 * k);
        ctx.font = `bold ${s * 0.55}px "Amiri", serif`;
        ctx.fillStyle = r() < 0.08 ? '#c9302c' : 'rgba(20,20,20,0.85)';
        ctx.save(); ctx.translate(x + s / 2, y + s / 2); ctx.scale(-1, 1); ctx.fillText(letters[Math.floor(r() * letters.length)], 0, 0); ctx.restore();
      }
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.75)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'magazineCollage', label: 'قصاصات مجلات', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#ece4d4'; ctx.fillRect(0, 0, w, h);
      const k = w / 1000, cols = ['#c0392b', '#1f3a5f', '#e8b84a', '#2f6a4a', '#111111', '#f4f0e8', '#8a3a6a'];
      for (let i = 0; i < 26; i++) {
        const pw = (140 + r() * 260) * k, ph = (100 + r() * 300) * k;
        ctx.save(); ctx.translate(r() * w, r() * h); ctx.rotate((r() - 0.5) * 0.6);
        ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 12 * k; ctx.shadowOffsetY = 4 * k;
        const c = cols[Math.floor(r() * cols.length)]; ctx.fillStyle = c; ctx.fillRect(-pw / 2, -ph / 2, pw, ph); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        const light = c === '#f4f0e8' || c === '#e8b84a';
        ctx.fillStyle = light ? 'rgba(20,20,20,0.55)' : 'rgba(255,255,255,0.55)';
        if (r() < 0.5) ctx.fillRect(-pw / 2 + 14 * k, -ph / 2 + 14 * k, pw * 0.7, 18 * k);
        for (let yy = -ph / 2 + 44 * k; yy < ph / 2 - 10 * k; yy += 12 * k) ctx.fillRect(-pw / 2 + 14 * k, yy, pw - 28 * k, 4 * k);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(236,228,212,0.35)'; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'manuscript', label: 'مخطوطة عربية', cat: 'academic',
    draw(ctx, w, h, r) {
      ctx.fillStyle = '#d8bf8a'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) glow(ctx, r() * w, r() * h, w * (0.06 + r() * 0.2), `rgba(110,70,25,${0.05 + r() * 0.1})`);
      const k = w / 1000, m = 90 * k;
      ctx.strokeStyle = '#7a1c1c'; ctx.lineWidth = 5 * k; ctx.strokeRect(m, m, w - m * 2, h - m * 2);
      ctx.strokeStyle = '#c9a04a'; ctx.lineWidth = 2 * k; ctx.strokeRect(m + 14 * k, m + 14 * k, w - m * 2 - 28 * k, h - m * 2 - 28 * k);
      ctx.strokeStyle = 'rgba(30,18,8,0.75)'; ctx.lineCap = 'round';
      for (let line = 0; line < 22; line++) {
        const y = m + 70 * k + line * 52 * k; if (y > h - m - 40 * k) break;
        let x = w - m - 40 * k;
        ctx.lineWidth = (2.5 + r()) * k;
        ctx.beginPath(); ctx.moveTo(x, y);
        while (x > m + 40 * k) {
          const word = (40 + r() * 90) * k;
          const xe = Math.max(m + 40 * k, x - word);
          for (let xx = x; xx > xe; xx -= 10 * k) ctx.lineTo(xx, y - Math.abs(Math.sin(xx * 0.08)) * (r() < 0.2 ? 26 : 9) * k);
          ctx.stroke(); x = xe - 18 * k; ctx.beginPath(); ctx.moveTo(x, y);
          if (r() < 0.08) { ctx.fillStyle = '#7a1c1c'; ctx.beginPath(); ctx.arc(x + 9 * k, y - 8 * k, 6 * k, 0, S_TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y); }
        }
      }
      const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(70,40,10,0.6)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'graduation', label: 'قبعة التخرج', cat: 'academic',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0d1a33'], [1, '#05080f']]);
      glow(ctx, w * 0.5, h * 0.45, w * 0.55, 'rgba(212,175,106,0.25)');
      const k = w / 1000, cx = w / 2, cy = h * 0.45;
      ctx.fillStyle = '#0a0a0c';
      ctx.beginPath(); ctx.moveTo(cx - 140 * k, cy + 40 * k); ctx.lineTo(cx - 140 * k, cy + 130 * k); ctx.quadraticCurveTo(cx, cy + 190 * k, cx + 140 * k, cy + 130 * k); ctx.lineTo(cx + 140 * k, cy + 40 * k); ctx.fill();
      ctx.fillStyle = '#16161a';
      ctx.beginPath(); ctx.moveTo(cx, cy - 110 * k); ctx.lineTo(cx + 300 * k, cy); ctx.lineTo(cx, cy + 110 * k); ctx.lineTo(cx - 300 * k, cy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(212,175,106,0.5)'; ctx.lineWidth = 2 * k; ctx.stroke();
      ctx.strokeStyle = '#d4af6a'; ctx.lineWidth = 6 * k;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 180 * k, cy + 20 * k, cx + 220 * k, cy + 160 * k); ctx.stroke();
      ctx.fillStyle = '#d4af6a'; ctx.beginPath(); ctx.arc(cx, cy, 14 * k, 0, S_TAU); ctx.fill();
      for (let i = 0; i < 12; i++) ctx.fillRect(cx + 210 * k + i * 2 * k, cy + 160 * k, 2 * k, (50 + r() * 20) * k);
      for (let i = 0; i < 90; i++) { ctx.fillStyle = ['#d4af6a', '#f0e0b0', '#8ab4ff'][Math.floor(r() * 3)]; ctx.globalAlpha = 0.6; ctx.save(); ctx.translate(r() * w, r() * h); ctx.rotate(r() * 3); ctx.fillRect(0, 0, 10 * k, 4 * k); ctx.restore(); }
      ctx.globalAlpha = 1;
    },
  },
  {
    id: 'researchLab', label: 'مختبر أبحاث', cat: 'academic',
    draw(ctx, w, h, r) {
      vGrad(ctx, w, h, [[0, '#0a1a24'], [1, '#04090d']]);
      const k = w / 1000;
      glow(ctx, w * 0.5, h * 0.4, w * 0.6, 'rgba(80,200,255,0.15)');
      const flask = (x, y, s, c) => {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        ctx.strokeStyle = 'rgba(200,240,255,0.85)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-18, -160); ctx.lineTo(-18, -60); ctx.lineTo(-90, 60); ctx.quadraticCurveTo(-96, 80, -70, 80); ctx.lineTo(70, 80); ctx.quadraticCurveTo(96, 80, 90, 60); ctx.lineTo(18, -60); ctx.lineTo(18, -160); ctx.stroke();
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-62, 14); ctx.lineTo(62, 14); ctx.lineTo(90, 60); ctx.quadraticCurveTo(96, 80, 70, 80); ctx.lineTo(-70, 80); ctx.quadraticCurveTo(-96, 80, -90, 60); ctx.closePath(); ctx.fill();
        ctx.restore();
        glow(ctx, x, y + 50 * s, 120 * s, c.replace('0.75', '0.35'));
      };
      flask(w * 0.3, h * 0.7, 1.3 * k, 'rgba(60,220,170,0.75)');
      flask(w * 0.65, h * 0.72, 1.6 * k, 'rgba(80,160,255,0.75)');
      flask(w * 0.85, h * 0.76, 0.9 * k, 'rgba(255,90,140,0.75)');
      ctx.fillStyle = '#0e1a20'; ctx.fillRect(0, h * 0.82, w, h);
      ctx.strokeStyle = 'rgba(120,200,255,0.25)'; ctx.lineWidth = 2 * k;
      for (let i = 0; i < 6; i++) { const cx = r() * w, cy = r() * h * 0.45, R = (20 + r() * 40) * k; for (let j = 0; j < 6; j++) { const a = (j * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.lineTo(cx + Math.cos(a + Math.PI / 3) * R, cy + Math.sin(a + Math.PI / 3) * R); ctx.stroke(); } }
    },
  },
  // ── الإصدار 3.2: خلفيات رسمية كلاسيكية للكتب والمقالات ──
  {
    id: 'clothNavy', label: 'قماش تجليد كحلي', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      clCloth(ctx, w, h, r, '#1c2a4a', '5,10,25', '160,180,220');
      clVignette(ctx, w, h, 0.45);
      clBlind(ctx, w, h, 60 * k, k, '0,0,0', '150,170,210');
      clBlind(ctx, w, h, 78 * k, k, '0,0,0', '150,170,210');
    },
  },
  {
    id: 'clothBurgundy', label: 'قماش تجليد عنّابي', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      clCloth(ctx, w, h, r, '#5a1620', '30,3,8', '230,160,160');
      clVignette(ctx, w, h, 0.5);
      clGiltFrame(ctx, w, h, k, '#cfa65a', 52 * k, 58);
    },
  },
  {
    id: 'clothGreen', label: 'قماش تجليد أخضر', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      clCloth(ctx, w, h, r, '#1f3d2c', '4,18,10', '170,210,180');
      clVignette(ctx, w, h, 0.45);
      ctx.fillStyle = '#c9a45c';
      [100, h / k - 100].forEach((y) => {
        ctx.fillRect(0, (y - 12) * k, w, 4 * k);
        ctx.fillRect(0, (y + 8) * k, w, 4 * k);
        ctx.fillRect(0, (y - 3) * k, w, 1.5 * k);
      });
    },
  },
  {
    id: 'leatherGilt', label: 'جلد مذهّب', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#4a2418'], [1, '#2a120a']]);
      for (let i = 0; i < 70; i++) glow(ctx, r() * w, r() * h, (60 + r() * 180) * k, `rgba(${r() < 0.5 ? '20,6,2' : '120,62,36'},0.22)`);
      clSpeck(ctx, w, h, r, 14000, '0,0,0', 0.25, 1.6);
      clSpeck(ctx, w, h, r, 3000, '200,140,90', 0.08, 1.6);
      clVignette(ctx, w, h, 0.6, 0.25);
      const gold = '#d2aa5e';
      clGiltFrame(ctx, w, h, k, gold, 44 * k, 70);
      ctx.fillStyle = gold;
      const m = 34 * k;
      for (let x = 60 * k; x < w - 50 * k; x += 16 * k) { ctx.beginPath(); ctx.arc(x, m, 2.2 * k, 0, S_TAU); ctx.arc(x, h - m, 2.2 * k, 0, S_TAU); ctx.fill(); }
      for (let y = 60 * k; y < h - 50 * k; y += 16 * k) { ctx.beginPath(); ctx.arc(m, y, 2.2 * k, 0, S_TAU); ctx.arc(w - m, y, 2.2 * k, 0, S_TAU); ctx.fill(); }
      [[w / 2, 82 * k], [w / 2, h - 82 * k]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.moveTo(x, y - 14 * k); ctx.lineTo(x + 26 * k, y); ctx.lineTo(x, y + 14 * k); ctx.lineTo(x - 26 * k, y); ctx.closePath(); ctx.fill();
      });
    },
  },
  {
    id: 'ebru', label: 'ورق مجزّع (إبرو)', cat: 'classic',
    draw(ctx, w, h, r) {
      const img = ctx.createImageData(w, h), d = img.data;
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
          const c = pal[((i % 6) + 6) % 6];
          const e = f < 0.04 || f > 0.98 ? 0.7 : 0.97 - 0.1 * Math.abs(f - 0.5);
          const o = (y * w + x) * 4;
          d[o] = c[0] * e; d[o + 1] = c[1] * e; d[o + 2] = c[2] * e; d[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      clSpeck(ctx, w, h, r, 3000, '0,0,0', 0.12);
      clVignette(ctx, w, h, 0.35);
    },
  },
  {
    id: 'damask', label: 'داماسك', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#45152a'], [1, '#2a0b18']]);
      const motif = (cx, cy, s) => {
        ctx.save(); ctx.translate(cx, cy);
        [1, -1].forEach((sx) => {
          ctx.save(); ctx.scale(sx, 1);
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.bezierCurveTo(s * 0.5, -s * 0.7, s * 0.62, -s * 0.2, s * 0.25, 0);
          ctx.bezierCurveTo(s * 0.62, s * 0.2, s * 0.5, s * 0.7, 0, s);
          ctx.lineTo(0, s * 0.72);
          ctx.bezierCurveTo(s * 0.3, s * 0.5, s * 0.36, s * 0.2, s * 0.1, 0);
          ctx.bezierCurveTo(s * 0.36, -s * 0.2, s * 0.3, -s * 0.5, 0, -s * 0.72);
          ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.ellipse(s * 0.5, -s * 0.5, s * 0.18, s * 0.07, -0.8, 0, S_TAU); ctx.fill();
          ctx.beginPath(); ctx.ellipse(s * 0.5, s * 0.5, s * 0.18, s * 0.07, 0.8, 0, S_TAU); ctx.fill();
          ctx.beginPath(); ctx.ellipse(s * 0.42, 0, s * 0.14, s * 0.05, 0, 0, S_TAU); ctx.fill();
          ctx.restore();
        });
        ctx.beginPath(); ctx.moveTo(0, -s * 0.35); ctx.lineTo(s * 0.12, 0); ctx.lineTo(0, s * 0.35); ctx.lineTo(-s * 0.12, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      ctx.fillStyle = 'rgba(214,130,150,0.16)';
      const dx = 240 * k, dy = 320 * k;
      for (let row = -1, y = 0; y < h + dy; row++, y += dy / 2) {
        for (let x = row % 2 ? dx / 2 : 0; x < w + dx; x += dx) motif(x, y, (row % 2 ? 70 : 120) * k);
      }
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(255,220,230,0.08)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.2)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      clSpeck(ctx, w, h, r, 4000, '0,0,0', 0.15);
      clVignette(ctx, w, h, 0.5);
    },
  },
  {
    id: 'guilloche', label: 'نقش الشهادات', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#eef2e6'], [1, '#dde6d4']]);
      clSpeck(ctx, w, h, r, 1500, '40,70,50', 0.1);
      ctx.lineWidth = 1 * k;
      ctx.strokeStyle = 'rgba(30,90,70,0.07)';
      const cx = w / 2, cy = h * 0.47, R = 330 * k;
      for (let j = 0; j < 48; j++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((j / 48) * Math.PI);
        ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.38, 0, 0, S_TAU); ctx.stroke();
        ctx.restore();
      }
      const band = (y0, y1) => {
        const mid = (y0 + y1) / 2, A = (y1 - y0) / 2;
        for (let i = 0; i < 14; i++) {
          [0, Math.PI].forEach((p) => {
            ctx.strokeStyle = `rgba(30,90,70,${p ? 0.28 : 0.4})`;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 4 * k) {
              const y = mid + A * Math.sin((x / w) * S_TAU * 7 + p + i * 0.22) * (0.4 + i / 23);
              x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            }
            ctx.stroke();
          });
        }
        ctx.fillStyle = 'rgba(30,90,70,0.55)';
        ctx.fillRect(0, y0 - 8 * k, w, 2 * k); ctx.fillRect(0, y1 + 6 * k, w, 2 * k);
      };
      band(80 * k, 190 * k);
      band(h - 190 * k, h - 80 * k);
      ctx.strokeStyle = 'rgba(30,90,70,0.5)'; ctx.lineWidth = 2 * k;
      ctx.strokeRect(30 * k, 30 * k, w - 60 * k, h - 60 * k);
    },
  },
  {
    id: 'certificate', label: 'إطار شهادة', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      clPaper(ctx, w, h, r, '#f6eed9', '#ecdfc2');
      const col = 'rgba(122,88,32,0.8)';
      const m = 44 * k, t = 22 * k;
      ctx.strokeStyle = col; ctx.lineWidth = 1.6 * k;
      const wave = (horiz, fixed, from, to) => {
        [0, Math.PI].forEach((p) => {
          ctx.beginPath();
          for (let s = from; s <= to; s += 3 * k) {
            const o = fixed + t * 0.5 * Math.sin((s / k) * 0.12 + p);
            horiz ? (s === from ? ctx.moveTo(s, o) : ctx.lineTo(s, o)) : s === from ? ctx.moveTo(o, s) : ctx.lineTo(o, s);
          }
          ctx.stroke();
        });
      };
      wave(true, m + t / 2, m, w - m);
      wave(true, h - m - t / 2, m, w - m);
      wave(false, m + t / 2, m, h - m);
      wave(false, w - m - t / 2, m, h - m);
      ctx.lineWidth = 2.5 * k;
      ctx.strokeRect(m - 6 * k, m - 6 * k, w - 2 * m + 12 * k, h - 2 * m + 12 * k);
      ctx.lineWidth = 1.2 * k;
      ctx.strokeRect(m + t + 10 * k, m + t + 10 * k, w - 2 * (m + t + 10 * k), h - 2 * (m + t + 10 * k));
      ctx.strokeRect(m + t + 18 * k, m + t + 18 * k, w - 2 * (m + t + 18 * k), h - 2 * (m + t + 18 * k));
      const j = m + t + 30 * k;
      clFleuron(ctx, j, j, 70 * k, 0, col);
      clFleuron(ctx, w - j, j, 70 * k, Math.PI / 2, col);
      clFleuron(ctx, w - j, h - j, 70 * k, Math.PI, col);
      clFleuron(ctx, j, h - j, 70 * k, -Math.PI / 2, col);
    },
  },
  {
    id: 'pinstripe', label: 'قماش مقلّم', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#2c3036'], [1, '#1b1e22']]);
      clSpeck(ctx, w, h, r, 22000, '0,0,0', 0.3, 1.3);
      clSpeck(ctx, w, h, r, 9000, '200,205,215', 0.07, 1.3);
      ctx.lineWidth = 1.6 * k;
      for (let x = 18 * k; x < w; x += 38 * k) {
        for (let y = 0; y < h; y += 6 * k) {
          ctx.strokeStyle = `rgba(215,218,225,${0.18 + r() * 0.22})`;
          ctx.beginPath(); ctx.moveTo(x + (r() - 0.5) * k, y); ctx.lineTo(x + (r() - 0.5) * k, y + 5 * k); ctx.stroke();
        }
      }
      glow(ctx, w * 0.3, h * 0.2, w * 0.9, 'rgba(255,255,255,0.05)');
      clVignette(ctx, w, h, 0.5);
    },
  },
  {
    id: 'tweed', label: 'تويد صوفي', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      ctx.fillStyle = '#5a4a38'; ctx.fillRect(0, 0, w, h);
      const cw = 36 * k, cols = ['rgba(120,100,74,', 'rgba(70,56,40,', 'rgba(150,128,96,', 'rgba(40,32,24,'];
      ctx.lineWidth = 2.4 * k;
      for (let c = 0, x = 0; x < w; c++, x += cw) {
        const dir = c % 2 ? 1 : -1;
        for (let y = -cw; y < h + cw; y += 5 * k) {
          ctx.strokeStyle = cols[Math.floor(r() * 4)] + (0.5 + r() * 0.5) + ')';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cw, y + dir * cw * 0.55); ctx.stroke();
        }
      }
      clSpeck(ctx, w, h, r, 1200, '160,60,40', 0.5, 2);
      clSpeck(ctx, w, h, r, 900, '60,110,110', 0.45, 2);
      clVignette(ctx, w, h, 0.5);
    },
  },
  {
    id: 'mahogany', label: 'خشب ماهوجني مصقول', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#4e1c10'], [1, '#2e0e07']]);
      for (let i = 0; i < 140; i++) {
        const x0 = r() * w, f = 0.5 + r() * 2, ph = r() * 6, A = (8 + r() * 30) * k;
        ctx.strokeStyle = r() < 0.6 ? `rgba(20,4,0,${0.15 + r() * 0.25})` : `rgba(170,80,45,${0.06 + r() * 0.1})`;
        ctx.lineWidth = (0.8 + r() * 3) * k;
        ctx.beginPath();
        for (let y = 0; y <= h; y += 20 * k) {
          const x = x0 + A * Math.sin((y / h) * S_TAU * f + ph);
          y ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      const m = 90 * k;
      ctx.fillStyle = 'rgba(255,190,140,0.05)';
      ctx.fillRect(m + 20 * k, m + 20 * k, w - 2 * m - 40 * k, h - 2 * m - 40 * k);
      clBevel(ctx, m, m, w - 2 * m, h - 2 * m, 20 * k, true, 0.12, 0.45);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(255,220,190,0.1)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    },
  },
  {
    id: 'moire', label: 'حرير مموّج', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#33415c'], [1, '#1a2234']]);
      ctx.lineWidth = 3 * k;
      [[1.3, 0.05, 7], [1.7, 0.035, 7.4]].forEach(([f, sh, gap]) => {
        ctx.strokeStyle = 'rgba(220,230,250,0.05)';
        for (let i = -20; i < h / (gap * k) + 20; i++) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 10 * k) {
            const y = i * gap * k + 40 * k * Math.sin((x / w) * S_TAU * f + i * sh);
            x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
      });
      glow(ctx, w * 0.25, h * 0.2, w * 0.8, 'rgba(230,240,255,0.1)');
      clVignette(ctx, w, h, 0.5);
    },
  },
  {
    id: 'laidPaper', label: 'ورق مضلّع فاخر', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      clPaper(ctx, w, h, r, '#f5eedf', '#ece2cc');
      for (let y = 0; y < h; y += 3.2 * k) { ctx.fillStyle = `rgba(110,90,50,${0.03 + r() * 0.025})`; ctx.fillRect(0, y, w, 1 * k + 0.3); }
      for (let x = 30 * k; x < w; x += 72 * k) { ctx.fillStyle = 'rgba(110,90,50,0.07)'; ctx.fillRect(x, 0, 2 * k + 0.3, h); }
      ctx.lineWidth = 0.8 * k;
      for (let i = 0; i < 160; i++) {
        ctx.strokeStyle = `rgba(100,80,50,${0.04 + r() * 0.06})`;
        const x = r() * w, y = r() * h, L = (8 + r() * 20) * k;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L * 0.5, y + (r() - 0.5) * L, x + L, y + (r() - 0.5) * L * 0.5); ctx.stroke();
      }
    },
  },
  {
    id: 'waxSeal', label: 'ورقة وختم شمعي', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      clPaper(ctx, w, h, r, '#f4ead3', '#e7d7b6');
      ctx.strokeStyle = 'rgba(90,60,30,0.55)'; ctx.lineWidth = 2 * k;
      ctx.strokeRect(56 * k, 56 * k, w - 112 * k, h - 112 * k);
      ctx.lineWidth = 0.8 * k;
      ctx.strokeRect(66 * k, 66 * k, w - 132 * k, h - 132 * k);
      const cx = w / 2, cy = h * 0.8, R = 92 * k;
      ctx.fillStyle = '#7d0f18';
      [[-1, 0.42], [1, -0.42]].forEach(([s, a]) => {
        ctx.save(); ctx.translate(cx + s * 30 * k, cy + 40 * k); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(-26 * k, 0); ctx.lineTo(26 * k, 0); ctx.lineTo(26 * k, 210 * k); ctx.lineTo(0, 185 * k); ctx.lineTo(-26 * k, 210 * k); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-26 * k, 0, 8 * k, 205 * k); ctx.fillStyle = '#7d0f18';
        ctx.restore();
      });
      ctx.save();
      ctx.shadowColor = 'rgba(60,20,10,0.45)'; ctx.shadowBlur = 18 * k; ctx.shadowOffsetY = 6 * k;
      const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R * 1.2);
      g.addColorStop(0, '#c02a30'); g.addColorStop(1, '#5a0810');
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * S_TAU, rr = R * (1 + (i % 20 ? (r() - 0.3) * 0.16 : 0));
        i ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.moveTo(cx + rr, cy);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.lineWidth = 4 * k;
      ctx.strokeStyle = 'rgba(40,0,5,0.5)'; ctx.beginPath(); ctx.arc(cx + 1.5 * k, cy + 1.5 * k, R * 0.68, 0, S_TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,170,170,0.3)'; ctx.beginPath(); ctx.arc(cx - 1.5 * k, cy - 1.5 * k, R * 0.68, 0, S_TAU); ctx.stroke();
      ctx.lineWidth = 3 * k; ctx.strokeStyle = 'rgba(60,0,8,0.55)';
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * S_TAU - Math.PI / 2, rr = i % 2 ? R * 0.22 : R * 0.48;
        i ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.stroke();
    },
  },
  {
    id: 'acanthus', label: 'زخرفة نباتية كلاسيكية', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#142a1d'], [1, '#0a160f']]);
      clSpeck(ctx, w, h, r, 5000, '0,0,0', 0.2);
      glow(ctx, w / 2, h / 2, w * 0.7, 'rgba(120,160,120,0.08)');
      const gold = '#c9a45c';
      const vine = (y0, flip) => {
        ctx.strokeStyle = gold; ctx.fillStyle = gold; ctx.lineWidth = 3 * k;
        const A = 46 * k, L = 250 * k;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 5 * k) { const y = y0 + A * Math.sin((x / L) * S_TAU); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
        ctx.lineWidth = 2.2 * k;
        for (let x = L / 4, n = 0; x < w + L; x += L / 2, n++) {
          const s = n % 2 ? 1 : -1, cy = y0 + s * A;
          clSpiral(ctx, x, cy + s * 38 * k, 34 * k, s);
          ctx.save(); ctx.translate(x - 40 * k, cy); ctx.rotate(s * -0.6);
          ctx.beginPath(); ctx.ellipse(0, 0, 30 * k, 9 * k, 0, 0, S_TAU); ctx.fill(); ctx.restore();
          ctx.save(); ctx.translate(x + 40 * k, cy); ctx.rotate(s * 0.6);
          ctx.beginPath(); ctx.ellipse(0, 0, 30 * k, 9 * k, 0, 0, S_TAU); ctx.fill(); ctx.restore();
        }
        ctx.fillRect(0, y0 - (flip ? -1 : 1) * 110 * k, w, 3 * k);
        ctx.fillRect(0, y0 - (flip ? -1 : 1) * 120 * k, w, 1.2 * k);
      };
      vine(200 * k, false);
      vine(h - 200 * k, true);
    },
  },
  {
    id: 'classicBands', label: 'أشرطة كلاسيكية', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      clPaper(ctx, w, h, r, '#f1e7d0', '#e8dbbd');
      const top = h * 0.3, bot = h * 0.78;
      ctx.fillStyle = '#6e1a1f';
      ctx.fillRect(0, 0, w, top); ctx.fillRect(0, bot, w, h - bot);
      clSpeck(ctx, w, top, r, 2500, '0,0,0', 0.2);
      ctx.save(); ctx.translate(0, bot); clSpeck(ctx, w, h - bot, r, 2000, '0,0,0', 0.2); ctx.restore();
      ctx.fillStyle = '#e9d9b6';
      ctx.fillRect(0, top - 22 * k, w, 3 * k); ctx.fillRect(0, bot + 19 * k, w, 3 * k);
      ctx.fillStyle = 'rgba(110,26,31,0.8)';
      ctx.fillRect(0, top + 14 * k, w, 2 * k); ctx.fillRect(0, bot - 16 * k, w, 2 * k);
    },
  },
  {
    id: 'navyGoldRule', label: 'كحلي بخطوط ذهبية', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#162545'], [1, '#0b1428']]);
      clSpeck(ctx, w, h, r, 6000, '0,0,0', 0.2);
      glow(ctx, w * 0.2, h * 0.12, w * 0.9, 'rgba(160,190,255,0.08)');
      const gold = '#d4af6a';
      ctx.fillStyle = gold;
      [0.27, 0.73].forEach((f) => {
        const y = h * f;
        ctx.fillRect(w * 0.14, y - 5 * k, w * 0.72, 2.5 * k);
        ctx.fillRect(w * 0.14, y + 3 * k, w * 0.72, 1.2 * k);
        ctx.beginPath(); ctx.moveTo(w / 2, y - 14 * k); ctx.lineTo(w / 2 + 14 * k, y); ctx.lineTo(w / 2, y + 14 * k); ctx.lineTo(w / 2 - 14 * k, y); ctx.closePath(); ctx.fill();
      });
      ctx.strokeStyle = gold; ctx.lineWidth = 3 * k;
      const m = 50 * k, L = 100 * k;
      [[m, m, 1, 1], [w - m, m, -1, 1], [w - m, h - m, -1, -1], [m, h - m, 1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.beginPath(); ctx.moveTo(x + sx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * L); ctx.stroke();
      });
    },
  },
  {
    id: 'stoneEngraved', label: 'حجر منقوش', cat: 'classic',
    draw(ctx, w, h, r) {
      const k = w / 1000;
      vGrad(ctx, w, h, [[0, '#ddd6c6'], [1, '#c9c0ad']]);
      for (let i = 0; i < 80; i++) glow(ctx, r() * w, r() * h, (40 + r() * 160) * k, `rgba(${r() < 0.5 ? '120,110,90' : '250,246,236'},0.12)`);
      clSpeck(ctx, w, h, r, 16000, '80,70,55', 0.3, 1.3);
      clSpeck(ctx, w, h, r, 4000, '255,255,250', 0.25, 1.3);
      const x = 110 * k, y = 400 * k, pw = w - 220 * k, ph = 720 * k;
      clBevel(ctx, x, y, pw, ph, 16 * k, false, 0.45, 0.3);
      ctx.strokeStyle = 'rgba(70,60,45,0.4)'; ctx.lineWidth = 2 * k;
      ctx.strokeRect(x + 34 * k, y + 34 * k, pw - 68 * k, ph - 68 * k);
      ctx.strokeStyle = 'rgba(255,255,250,0.5)';
      ctx.strokeRect(x + 36 * k, y + 36 * k, pw - 68 * k, ph - 68 * k);
      clVignette(ctx, w, h, 0.25);
    },
  },
];

const sceneCache = new Map();

/** يرسم المشهد بدقة الغلاف ويعيده رابط صورة (يُخزَّن بعد أول مرة) */
function getSceneUrl(id, W = 1000, H = 1500) {
  const key = `${id}@${W}`;
  if (sceneCache.has(key)) return sceneCache.get(key);
  const scene = SCENES.find((s) => s.id === id);
  if (!scene) return null;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  scene.draw(c.getContext('2d'), W, H, sceneRng([...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 11)));
  const url = c.toDataURL('image/jpeg', 0.92);
  sceneCache.set(key, url);
  return url;
}

/** معاينة مصغّرة على canvas موجود */
function drawScenePreview(canvas, id) {
  const scene = SCENES.find((s) => s.id === id);
  if (!scene) return;
  scene.draw(canvas.getContext('2d'), canvas.width, canvas.height, sceneRng([...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 11)));
}

// ===== lib/mockup.js =====
// ─────────────────────────────────────────────────────────────
// مولّد المجسّمات: يحوّل الغلاف إلى كتاب ثلاثي الأبعاد، كتاب مسطّح،
// مجلة مفتوحة أو دفتر سلكي — رسم 2D خالص داخل الجهاز
// ─────────────────────────────────────────────────────────────

const MOCKUP_KINDS = [
  { id: 'book3d', label: 'كتاب قائم', icon: '📕' },
  { id: 'flat', label: 'كتاب مسطّح', icon: '📘' },
  { id: 'magazine', label: 'مجلة مفتوحة', icon: '📖' },
  { id: 'notebook', label: 'دفتر سلكي', icon: '📓' },
];

const MOCKUP_BACKDROPS = [
  { id: 'studio', label: 'استوديو داكن', sw: 'radial-gradient(circle,#4a4038,#0b0907)' },
  { id: 'light', label: 'فاتح', sw: 'radial-gradient(circle,#ffffff,#cfc9c0)' },
  { id: 'wood', label: 'طاولة خشب', sw: 'linear-gradient(135deg,#8a5a34,#4a2c16)' },
  { id: 'concrete', label: 'إسمنت', sw: 'linear-gradient(135deg,#9a9893,#5e5c58)' },
  { id: 'navy', label: 'كحلي', sw: 'radial-gradient(circle,#2a3a5a,#070b16)' },
  { id: 'transparent', label: 'شفاف', sw: 'repeating-conic-gradient(#555 0 25%,#333 0 50%) 0 0/12px 12px' },
];

const MW = 2400;
const MH = 1800;

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintBackdrop(ctx, W, H, kind) {
  if (kind === 'transparent') return;
  if (kind === 'light' || kind === 'studio' || kind === 'navy') {
    const [a, b] = kind === 'light' ? ['#fbfaf7', '#c9c3b9'] : kind === 'navy' ? ['#2c3c5e', '#05080f'] : ['#4a4038', '#0a0807'];
    const g = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.5, W * 0.75);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (kind === 'wood') {
    ctx.fillStyle = '#6e4526';
    ctx.fillRect(0, 0, W, H);
    const r = rand(7);
    const plank = H / 5;
    for (let p = 0; p < 6; p++) {
      const y0 = p * plank;
      ctx.fillStyle = `rgba(${p % 2 ? '40,20,8' : '150,95,50'},0.12)`;
      ctx.fillRect(0, y0, W, plank);
      for (let i = 0; i < 70; i++) {
        const y = y0 + r() * plank;
        ctx.strokeStyle = `rgba(${r() < 0.5 ? '45,22,8' : '170,110,60'},${0.08 + r() * 0.18})`;
        ctx.lineWidth = 1 + r() * 3;
        ctx.beginPath();
        ctx.moveTo(0, y);
        const ph = r() * 10, amp = 2 + r() * 6;
        for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x / (180 + r() * 40) + ph) * amp);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(20,8,2,0.55)';
      ctx.fillRect(0, y0, W, 3);
    }
    const v = ctx.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.75);
    v.addColorStop(0, 'rgba(255,220,170,0.12)');
    v.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  // إسمنت
  ctx.fillStyle = '#86847f';
  ctx.fillRect(0, 0, W, H);
  const r = rand(11);
  for (let i = 0; i < 26000; i++) {
    ctx.fillStyle = `rgba(${r() < 0.5 ? '40,40,40' : '230,230,225'},${0.04 + r() * 0.1})`;
    ctx.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 4);
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.75);
  v.addColorStop(0, 'rgba(255,255,255,0.1)');
  v.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

/** ظل ناعم لشكل دون رسم الشكل نفسه */
function softShadow(ctx, tracePath, blur, alpha, dx = 0, dy = 0) {
  const OFF = 20000;
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = OFF + dx;
  ctx.shadowOffsetY = dy;
  // الإزاحة في إحداثيات الشاشة حتى يبقى الظل صحيحاً مع الدوران
  const m = ctx.getTransform();
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e - OFF, m.f);
  ctx.beginPath();
  tracePath(ctx);
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.restore();
}

/** متوسط لون الصورة (لتلوين صفحة المجلة والكعب) */
function averageColor(img) {
  const c = mkCanvas(16, 24);
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, 16, 24);
  const d = x.getImageData(0, 0, 16, 24).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ─────────────── كتاب قائم ثلاثي الأبعاد ───────────────
function drawBook3D(ctx, img, { angle = 28 }) {
  const th = (angle * Math.PI) / 180;
  const bookH = MH * 0.74;
  const bookW = bookH * (img.width / img.height);
  const p = Math.sin(th) * 0.1; // قوة المنظور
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

  // الظل على الأرض
  softShadow(
    ctx,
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
  softShadow(ctx, (c) => { c.rect(x0, cy + nearH / 2 - 6, total, 12); }, 14, 0.9);

  // الكعب: أقصى يسار الغلاف مشدود + تظليل
  const spineSrcW = Math.max(2, img.width * 0.04);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, cy - spineFarH / 2);
  ctx.lineTo(xL, cy - nearH / 2);
  ctx.lineTo(xL, cy + nearH / 2);
  ctx.lineTo(x0, cy + spineFarH / 2);
  ctx.closePath();
  ctx.clip();
  const steps = Math.ceil(spineW);
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const h = spineFarH + (nearH - spineFarH) * t;
    ctx.drawImage(img, t * spineSrcW, 0, Math.max(1, spineSrcW / steps), img.height, x0 + i, cy - h / 2, 1.6, h);
  }
  const sg = ctx.createLinearGradient(x0, 0, xL, 0);
  sg.addColorStop(0, 'rgba(0,0,0,0.65)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0.25)');
  sg.addColorStop(0.85, 'rgba(255,255,255,0.12)');
  sg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = sg;
  ctx.fillRect(x0, 0, spineW + 1, MH);
  ctx.restore();

  // الوجه الأمامي بمنظور صحيح
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(xL, cy - nearH / 2);
  ctx.lineTo(xR, cy - farH / 2);
  ctx.lineTo(xR, cy + farH / 2);
  ctx.lineTo(xL, cy + nearH / 2);
  ctx.closePath();
  ctx.clip();
  const zL = 1 / nearH, zR = 1 / farH;
  const cols = Math.ceil(frontW);
  for (let i = 0; i < cols; i++) {
    const t = i / cols;
    const u = (t / zR) / ((1 - t) / zL + t / zR);
    const h = nearH + (farH - nearH) * t;
    const sx = Math.min(img.width - 1, u * img.width);
    ctx.drawImage(img, sx, 0, Math.max(1, img.width / cols), img.height, xL + i, cy - h / 2, 1.6, h);
  }
  // الإضاءة: مفصل الغلاف + تدرّج + لمعة قطرية
  const lg = ctx.createLinearGradient(xL, 0, xR, 0);
  lg.addColorStop(0, 'rgba(255,255,255,0.18)');
  lg.addColorStop(0.025, 'rgba(0,0,0,0.38)');
  lg.addColorStop(0.05, 'rgba(255,255,255,0.14)');
  lg.addColorStop(0.09, 'rgba(255,255,255,0)');
  lg.addColorStop(0.7, 'rgba(0,0,0,0.05)');
  lg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = lg;
  ctx.fillRect(xL, 0, frontW + 2, MH);
  const sh = ctx.createLinearGradient(xL, cy - nearH / 2, xR, cy + farH / 2);
  sh.addColorStop(0, 'rgba(255,255,255,0)');
  sh.addColorStop(0.42, 'rgba(255,255,255,0)');
  sh.addColorStop(0.5, 'rgba(255,255,255,0.13)');
  sh.addColorStop(0.58, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(xL, 0, frontW + 2, MH);
  ctx.restore();

  // حافة الأوراق السفلية الرفيعة
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xL, cy + nearH / 2);
  ctx.lineTo(xR, cy + farH / 2);
  ctx.stroke();
}

// ─────────────── كتاب مسطّح ───────────────
function drawFlatBook(ctx, img) {
  const h = MH * 0.78;
  const w = h * (img.width / img.height);
  const x = MW / 2 - w / 2 - 10;
  const y = MH / 2 - h / 2 - 10;
  const depth = 22;
  softShadow(ctx, (c) => c.rect(x + 10, y + 20, w + depth, h + depth), 70, 0.7, 30, 40);
  // كتلة الأوراق
  for (let i = depth; i > 0; i -= 2) {
    ctx.fillStyle = i % 4 ? '#ebe5d9' : '#d8d1c3';
    ctx.fillRect(x + i, y + i, w, h);
  }
  ctx.fillStyle = '#3a3128';
  ctx.fillRect(x + depth, y + depth, w, h);
  for (let i = depth - 2; i > 2; i -= 3) {
    ctx.fillStyle = i % 2 ? '#f4efe4' : '#e2dccf';
    ctx.fillRect(x + w, y + i, i, h - i + 1);
    ctx.fillRect(x + i, y + h, w - i + 1, i);
  }
  ctx.drawImage(img, x, y, w, h);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.35)');
  g.addColorStop(0.03, 'rgba(255,255,255,0.18)');
  g.addColorStop(0.05, 'rgba(0,0,0,0.25)');
  g.addColorStop(0.08, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  const sh = ctx.createLinearGradient(x, y, x + w, y + h);
  sh.addColorStop(0, 'rgba(255,255,255,0.10)');
  sh.addColorStop(0.5, 'rgba(255,255,255,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = sh;
  ctx.fillRect(x, y, w, h);
}

// ─────────────── مجلة مفتوحة ───────────────
function articlePage(img, pw, ph, title) {
  const c = mkCanvas(pw, ph);
  const x = c.getContext('2d');
  x.fillStyle = '#f7f4ee';
  x.fillRect(0, 0, pw, ph);
  const [r, g, b] = averageColor(img);
  const accent = `rgb(${Math.round(r * 0.8)},${Math.round(g * 0.8)},${Math.round(b * 0.8)})`;
  const m = pw * 0.08;
  // صورة مقصوصة من الغلاف
  const ih = ph * 0.38;
  const scale = Math.max((pw - m * 2) / img.width, ih / img.height);
  const sw = (pw - m * 2) / scale, sh = ih / scale;
  x.drawImage(img, (img.width - sw) / 2, (img.height - sh) * 0.35, sw, sh, m, m, pw - m * 2, ih);
  // عنوان المقال
  x.fillStyle = accent;
  x.fillRect(pw - m - pw * 0.25, m + ih + ph * 0.03, pw * 0.25, ph * 0.008);
  x.fillStyle = '#1a1714';
  x.textAlign = 'right';
  x.direction = 'rtl';
  x.font = `700 ${Math.round(ph * 0.045)}px "Amiri","Cairo",serif`;
  x.fillText(title || 'عنوان المقال', pw - m, m + ih + ph * 0.1);
  // أعمدة النص
  const colW = (pw - m * 2 - m * 0.6) / 2;
  const top = m + ih + ph * 0.14;
  const rr = rand(3);
  for (let col = 0; col < 2; col++) {
    const cx = pw - m - col * (colW + m * 0.6);
    for (let y = top; y < ph - m; y += ph * 0.022) {
      const len = colW * (y > ph - m - ph * 0.03 ? 0.5 : 0.82 + rr() * 0.18);
      x.fillStyle = 'rgba(40,36,32,0.45)';
      x.fillRect(cx - len, y, len, ph * 0.007);
    }
  }
  return c;
}

function drawMagazine(ctx, img, { spread = false, title }) {
  const ph = MH * 0.8;
  const pw = ph * (img.width / img.height);
  const sw = pw * 2;
  ctx.save();
  ctx.translate(MW / 2, MH / 2);
  ctx.rotate((-3 * Math.PI) / 180);
  const x0 = -sw / 2, y0 = -ph / 2;

  softShadow(ctx, (c) => c.rect(x0 + 10, y0 + 20, sw, ph), 80, 0.7, 20, 40);
  // سماكة الصفحات تحت كل صفحة
  for (let i = 10; i > 0; i -= 2) {
    ctx.fillStyle = i % 4 ? '#e6e0d4' : '#cfc8ba';
    ctx.fillRect(x0 - i * 0.6, y0 + i, pw, ph);
    ctx.fillRect(x0 + pw + i * 0.6, y0 + i, pw, ph);
  }

  let left, right;
  if (spread) {
    const full = mkCanvas(Math.round(sw), Math.round(ph));
    const fx = full.getContext('2d');
    const sc = Math.max(sw / img.width, ph / img.height);
    const dw = img.width * sc, dh = img.height * sc;
    fx.drawImage(img, (sw - dw) / 2, (ph - dh) / 2, dw, dh);
    left = { src: full, sx: 0, sw: Math.round(pw) };
    right = { src: full, sx: Math.round(pw), sw: Math.round(pw) };
  } else {
    left = { src: articlePage(img, Math.round(pw), Math.round(ph), title), sx: 0, sw: Math.round(pw) };
    right = { src: img, sx: 0, sw: img.width };
  }
  // الصفحتان مع انحناء خفيف للحافة العلوية والسفلية قرب الكعب
  const bend = ph * 0.012;
  const pagePath = (side) => {
    const xa = side < 0 ? x0 : x0 + pw, xb = side < 0 ? x0 + pw : x0 + sw;
    const gx = side < 0 ? xb : xa; // جهة الكعب
    const ox = side < 0 ? xa : xb;
    ctx.beginPath();
    ctx.moveTo(ox, y0);
    ctx.quadraticCurveTo((ox + gx) / 2, y0 - bend, gx, y0 + bend);
    ctx.lineTo(gx, y0 + ph - bend);
    ctx.quadraticCurveTo((ox + gx) / 2, y0 + ph + bend, ox, y0 + ph);
    ctx.closePath();
  };
  [[-1, left], [1, right]].forEach(([side, pg]) => {
    ctx.save();
    pagePath(side);
    ctx.clip();
    const dx = side < 0 ? x0 : x0 + pw;
    const srcH = pg.src === img ? img.height : pg.src.height;
    ctx.drawImage(pg.src, pg.sx, 0, pg.sw, srcH, dx, y0 - bend, pw, ph + bend * 2);
    // ظل الكعب وإضاءة الانحناء
    const gx = x0 + pw;
    const gg = ctx.createLinearGradient(gx, 0, gx + side * pw * 0.22, 0);
    gg.addColorStop(0, 'rgba(0,0,0,0.55)');
    gg.addColorStop(0.08, 'rgba(0,0,0,0.25)');
    gg.addColorStop(0.3, 'rgba(255,255,255,0.10)');
    gg.addColorStop(0.55, 'rgba(255,255,255,0)');
    gg.addColorStop(1, 'rgba(0,0,0,0.06)');
    ctx.fillStyle = gg;
    ctx.fillRect(x0, y0 - bend * 2, sw, ph + bend * 4);
    ctx.restore();
  });
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0 + pw, y0 + bend);
  ctx.lineTo(x0 + pw, y0 + ph - bend);
  ctx.stroke();
  ctx.restore();
}

// ─────────────── دفتر سلكي ───────────────
function drawNotebook(ctx, img, { band = true }) {
  const h = MH * 0.78;
  const w = h * (img.width / img.height);
  ctx.save();
  ctx.translate(MW / 2, MH / 2 + 30);
  ctx.rotate((2.5 * Math.PI) / 180);
  const x = -w / 2, y = -h / 2;
  const R = w * 0.035;
  softShadow(ctx, (c) => roundRectPath(c, x + 6, y + 14, w + 10, h + 10, R), 70, 0.7, 25, 40);
  // أوراق
  for (let i = 12; i > 0; i -= 3) {
    ctx.beginPath();
    roundRectPath(ctx, x + i * 0.5, y + i, w, h, R);
    ctx.fillStyle = i % 2 ? '#f2eee6' : '#ddd7cb';
    ctx.fill();
  }
  // الغلاف
  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, R);
  ctx.clip();
  ctx.drawImage(img, x, y, w, h);
  const sh = ctx.createLinearGradient(x, y, x + w, y + h);
  sh.addColorStop(0, 'rgba(255,255,255,0.12)');
  sh.addColorStop(0.5, 'rgba(255,255,255,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.15)');
  ctx.fillStyle = sh;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  // الشريط المطاطي
  if (band) {
    const bx = x + w * 0.86, bw = w * 0.035;
    softShadow(ctx, (c) => c.rect(bx, y - 6, bw, h + 12), 10, 0.6, 4, 0);
    const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    bg.addColorStop(0, '#0e0d0c');
    bg.addColorStop(0.5, '#3a3734');
    bg.addColorStop(1, '#0e0d0c');
    ctx.fillStyle = bg;
    ctx.fillRect(bx, y - 6, bw, h + 12);
  }
  // الثقوب والسلك الحلزوني في الأعلى
  const n = Math.round(w / 52);
  const step = w / (n + 1);
  for (let i = 1; i <= n; i++) {
    const hx = x + step * i, hy = y + h * 0.028;
    ctx.fillStyle = '#141210';
    ctx.beginPath();
    ctx.ellipse(hx, hy, step * 0.13, step * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 1; i <= n; i++) {
    const hx = x + step * i, hy = y + h * 0.028;
    const g = ctx.createLinearGradient(hx - step * 0.3, 0, hx + step * 0.3, 0);
    g.addColorStop(0, '#5d5e60');
    g.addColorStop(0.45, '#f0f1f3');
    g.addColorStop(1, '#4a4b4d');
    ctx.strokeStyle = g;
    ctx.lineWidth = step * 0.09;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - step * 0.12, hy);
    ctx.bezierCurveTo(hx - step * 0.22, hy - h * 0.06, hx + step * 0.28, hy - h * 0.065, hx + step * 0.12, hy + step * 0.02);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * يرسم المجسّم ويعيد لوحة 2400×1800
 * @param cover HTMLCanvasElement | HTMLImageElement للغلاف
 */
function renderMockup(cover, { kind = 'book3d', backdrop = 'studio', angle = 28, spread = false, band = true, title = '' } = {}) {
  const c = mkCanvas(MW, MH);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  paintBackdrop(ctx, MW, MH, backdrop);
  if (kind === 'flat') drawFlatBook(ctx, cover);
  else if (kind === 'magazine') drawMagazine(ctx, cover, { spread, title });
  else if (kind === 'notebook') drawNotebook(ctx, cover, { band });
  else drawBook3D(ctx, cover, { angle });
  return c;
}

// ===== hooks/useArabicFonts.js =====




/**
 * يحمّل الخطوط الأساسية عند البدء، ويحمّل أي خط آخر عند استخدامه فقط (ensureFont).
 * fontsVersion يزيد كلما اكتمل خط ← تُعاد قياسات النصوص على الكانفاس.
 */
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

// ===== hooks/useHTMLImage.js =====



/** يحوّل رابط صورة (blob: أو data:) إلى HTMLImageElement جاهز لـ Konva */
function useHTMLImage(src) {
  const [image, setImage] = useState(null);

  useEffect(() => {
    if (!src) {
      setImage(null);
      return;
    }
    let alive = true;
    const img = new window.Image();
    img.decoding = 'async';
    img.onload = () => alive && setImage(img);
    img.onerror = () => alive && setImage(null);
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);

  return image;
}

// ===== hooks/useHistory.js =====



const LIMIT = 80;
const MERGE_WINDOW = 800; // ms — تحريك منزلق أو كتابة متواصلة = خطوة تراجع واحدة

/**
 * سجل تراجع/إعادة للتصميم كاملاً.
 * set(updater, { key }) — التعديلات المتتالية بنفس key خلال 800ms تُدمج في خطوة واحدة.
 */
function useHistory(initial) {
  const [state, setState] = useState(() => ({
    past: [],
    present: typeof initial === 'function' ? initial() : initial,
    future: [],
  }));
  const last = useRef({ key: null, t: 0 });

  const set = useCallback((updater, { key = null } = {}) => {
    const now = Date.now();
    const merge = key !== null && last.current.key === key && now - last.current.t < MERGE_WINDOW;
    last.current = { key, t: now };
    setState((s) => {
      const next = typeof updater === 'function' ? updater(s.present) : updater;
      if (next === s.present) return s;
      if (merge) return { ...s, present: next, future: [] };
      return { past: [...s.past, s.present].slice(-LIMIT), present: next, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    last.current = { key: null, t: 0 };
    setState((s) =>
      s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s
    );
  }, []);

  const redo = useCallback(() => {
    last.current = { key: null, t: 0 };
    setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s));
  }, []);

  return {
    present: state.present,
    set,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}

// ===== components/ui.jsx =====



function Section({ title, hint, children, action }) {
  return (
    <section className="rounded-2xl border border-white/5 bg-ink-800/70 p-4 space-y-4">
      {(title || action) && (
        <header className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-[13px] font-bold tracking-wide text-gold-300">{title}</h3>
            {hint && <p className="mt-0.5 text-[11px] text-stone-500">{hint}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

// مجموعة خصائص قابلة للطي — تتذكر حالتها (مفتوحة/مطوية) طوال الجلسة
const GROUP_STATE = {};
function PropGroup({ id, title, icon, summary, defaultOpen = false, children }) {
  const [open, setOpen] = useState(() => (id && id in GROUP_STATE ? GROUP_STATE[id] : defaultOpen));
  const toggle = () => {
    const next = !open;
    if (id) GROUP_STATE[id] = next;
    setOpen(next);
  };
  return (
    <div className={`overflow-hidden rounded-xl border transition-colors ${open ? 'border-gold-500/20 bg-ink-900/70' : 'border-white/5 bg-ink-900/40'}`}>
      <button type="button" onClick={toggle} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-start">
        {icon && <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[14px] ${open ? 'bg-gold-400/15 text-gold-300' : 'bg-ink-800 text-stone-400'}`}>{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className={`block text-[12.5px] font-bold ${open ? 'text-gold-200' : 'text-stone-300'}`}>{title}</span>
          {!open && summary && <span className="block truncate text-[10.5px] text-stone-500">{summary}</span>}
        </span>
        <span className={`text-[10px] text-stone-500 transition-transform ${open ? '-rotate-90' : ''}`}>◀</span>
      </button>
      {open && <div className="space-y-3.5 border-t border-white/5 px-3 pb-3.5 pt-3">{children}</div>}
    </div>
  );
}

function FieldLabel({ children, value }) {
  return (
    <div className="mb-1.5 flex items-center justify-between text-[12px] text-stone-400">
      <span>{children}</span>
      {value !== undefined && <span className="tabular-nums text-stone-500" dir="ltr">{value}</span>}
    </div>
  );
}

// ———————————————————————————————————————————————
// منزلق لمسي هادئ: لا يقفز عند اللمس، لا يتأثر بالتمرير العمودي،
// السحب نسبي وبطيء للدقة، مع − / + وإدخال رقمي وإرجاع للأصل
// ———————————————————————————————————————————————
const SLIDER_SENSITIVITY = 0.35; // سحب عرض المسار كاملاً = 35% من المدى
const DRAG_START_PX = 9;

function sliderHaptic(strong) {
  try {
    if (window.AndroidBridge?.haptic) window.AndroidBridge.haptic(strong ? 1 : 0);
    else if (navigator.vibrate) navigator.vibrate(strong ? 12 : 6);
  } catch (e) {}
}

function snapToStep(v, min, max, step) {
  const n = Math.round((v - min) / step) * step + min;
  const decimals = (String(step).split('.')[1] || '').length;
  return Math.min(max, Math.max(min, parseFloat(n.toFixed(Math.min(decimals + 1, 6)))));
}

function TouchSlider({ value, min, max, step = 1, onChange, disabled, className = '' }) {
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
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: value, engaged: false, last: value, type: e.pointerType };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.engaged) {
      if (Math.abs(dy) > DRAG_START_PX && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return; }
      if (Math.abs(dx) < DRAG_START_PX || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      d.engaged = true;
      d.x = e.clientX; // ابدأ من هنا حتى لا تقفز القيمة
      try { trackRef.current?.setPointerCapture(e.pointerId); } catch (err) {}
      setActive(true);
      return;
    }
    e.preventDefault();
    const width = trackRef.current?.clientWidth || 200;
    const rtl = getComputedStyle(trackRef.current).direction === 'rtl';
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

  return (
    <div
      ref={trackRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      style={{ touchAction: 'pan-y' }}
      className={`relative h-8 select-none ${disabled ? 'opacity-35' : 'cursor-ew-resize'} ${className}`}
    >
      <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-ink-600">
        <div className="absolute inset-y-0 start-0 rounded-full bg-gradient-to-l from-gold-300 to-gold-600" style={{ width: `${pct * 100}%` }} />
      </div>
      <div
        className={`absolute top-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink-800 bg-gold-400 shadow transition-[width,height] ${
          active ? 'h-6 w-6 ring-4 ring-gold-400/25' : 'h-[18px] w-[18px]'
        }`}
        style={{ insetInlineStart: `calc(${pct * 100}% - ${active ? 12 : 9}px)` }}
      />
    </div>
  );
}

function StepButton({ dir, onStep, disabled }) {
  const st = useRef({ timer: null, repeating: false, down: false, x: 0, y: 0 });
  const clear = () => { clearTimeout(st.current.timer); clearInterval(st.current.timer); st.current.timer = null; };
  const onDown = (e) => {
    if (disabled) return;
    const s = st.current;
    s.down = true; s.repeating = false; s.x = e.clientX; s.y = e.clientY;
    clear();
    s.timer = setTimeout(() => {
      s.repeating = true;
      onStep(dir);
      s.timer = setInterval(() => onStep(dir), 80);
    }, 450);
  };
  const onUp = () => {
    const s = st.current;
    if (s.down && !s.repeating && !disabled) onStep(dir); // نقرة قصيرة = خطوة واحدة
    s.down = false;
    clear();
  };
  const onCancel = () => { st.current.down = false; clear(); };
  const onMove = (e) => {
    const s = st.current;
    if (s.down && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) onCancel(); // المستخدم يمرّر
  };
  useEffect(() => clear, []);
  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerMove={onMove}
      onPointerLeave={onCancel}
      onPointerCancel={onCancel}
      onContextMenu={(e) => e.preventDefault()}
      className="grid h-8 w-8 shrink-0 select-none place-items-center rounded-lg border border-white/10 bg-ink-900 text-[16px] leading-none text-stone-300 active:bg-gold-400/20 active:text-gold-200 disabled:opacity-30"
      style={{ touchAction: 'pan-y' }}
      aria-label={dir > 0 ? 'زيادة' : 'إنقاص'}
    >
      {dir > 0 ? '+' : '−'}
    </button>
  );
}

function RangeField({ label, value, min, max, step = 1, onChange, format, disabled, defaultValue, compact }) {
  const initial = useRef(defaultValue ?? value);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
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
    const n = parseFloat(String(draft).replace(/[^\d.\-]/g, ''));
    if (!Number.isFinite(n)) return;
    // إن كانت القيمة المعروضة نسبة مئوية لقيمة بين 0 و1
    const shown = format ? format(value) : String(value);
    const isPercentOfUnit = max <= 1 && /%/.test(String(shown));
    onChange(snapToStep(isPercentOfUnit ? n / 100 : n, min, max, step));
  };
  const changed = Math.abs((value ?? 0) - initial.current) > step / 2;

  return (
    <div className={`block ${disabled ? 'pointer-events-none' : ''}`}>
      <div className="mb-0.5 flex items-center justify-between text-[12px] text-stone-400">
        <button type="button" onClick={onLabelTap} className="flex items-center gap-1.5 text-start" title="نقرتان لإرجاع القيمة الأصلية">
          <span>{label}</span>
          {changed && !disabled && <span className="h-1.5 w-1.5 rounded-full bg-gold-400/70" />}
        </button>
        {editing ? (
          <input
            autoFocus
            dir="ltr"
            inputMode="decimal"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEditing(false); }}
            className="w-20 rounded-md border border-gold-500/50 bg-ink-950 px-2 py-0.5 text-center text-[12px] text-gold-200 outline-none"
          />
        ) : (
          <button
            type="button"
            dir="ltr"
            onClick={() => { if (disabled) return; setDraft(String(format ? format(value) : value).replace(/[^\d.\-]/g, '')); setEditing(true); }}
            className="rounded-md px-1.5 py-0.5 tabular-nums text-stone-400 hover:bg-white/5 hover:text-gold-200"
            title="اضغط لكتابة الرقم"
          >
            {format ? format(value) : value}
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        {!compact && <StepButton dir={-1} onStep={stepBy} disabled={disabled || value <= min} />}
        <TouchSlider value={value} min={min} max={max} step={step} onChange={onChange} disabled={disabled} className="flex-1" />
        {!compact && <StepButton dir={1} onStep={stepBy} disabled={disabled || value >= max} />}
      </div>
    </div>
  );
}

function SelectField({ label, value, onChange, options, styleFor }) {
  return (
    <label className="block">
      {label && <FieldLabel>{label}</FieldLabel>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-stone-200 outline-none transition focus:border-gold-500/60"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} style={styleFor?.(o)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextAreaField({ label, value, onChange, rows = 2, style, inputRef }) {
  return (
    <label className="block">
      {label && <FieldLabel>{label}</FieldLabel>}
      <textarea
        ref={inputRef}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={style}
        className="w-full resize-none rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-base leading-relaxed text-stone-100 outline-none transition focus:border-gold-500/60"
      />
    </label>
  );
}

function ColorField({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-[12px] text-stone-400">{label}</span>
      <span className="flex items-center gap-2">
        <span className="text-[11px] uppercase text-stone-500" dir="ltr">{value}</span>
        <input type="color" className="swatch" value={value} onChange={(e) => onChange(e.target.value)} />
      </span>
    </label>
  );
}

function Toggle({ checked, onChange, label, small }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 text-right"
    >
      <span
        className={`relative inline-flex shrink-0 rounded-full transition ${small ? 'h-5 w-9' : 'h-6 w-11'} ${
          checked ? 'bg-gold-500' : 'bg-ink-600'
        }`}
      >
        <span
          className={`absolute top-0.5 rounded-full bg-ink-950 shadow transition-all ${small ? 'h-4 w-4' : 'h-5 w-5'} ${
            checked ? (small ? 'right-[18px]' : 'right-[22px]') : 'right-0.5'
          }`}
        />
      </span>
      {label && <span className="text-[13px] text-stone-300">{label}</span>}
    </button>
  );
}

function Button({ children, onClick, variant = 'ghost', disabled, className = '', title }) {
  const styles = {
    primary: 'bg-gold-400 text-ink-950 hover:bg-gold-300 font-bold',
    ghost: 'border border-white/10 bg-ink-900 text-stone-300 hover:border-gold-500/50 hover:text-gold-200',
    danger: 'border border-red-900/50 bg-red-950/30 text-red-300 hover:bg-red-950/60',
  };
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl px-3 py-2 text-[13px] transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

function UploadDrop({ accept = 'image/*', onFile, disabled, title, subtitle }) {
  const inputRef = useRef(null);
  const handle = (files) => {
    const file = files?.[0];
    if (file && file.type.startsWith('image/')) onFile(file);
  };
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => e.key === 'Enter' && !disabled && inputRef.current?.click()}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!disabled) handle(e.dataTransfer.files);
      }}
      className={`group grid place-items-center rounded-2xl border border-dashed px-4 py-6 text-center transition ${
        disabled
          ? 'cursor-wait border-white/10 opacity-50'
          : 'cursor-pointer border-gold-600/40 hover:border-gold-400 hover:bg-gold-400/5'
      }`}
    >
      <div className="mb-2 grid h-10 w-10 place-items-center rounded-full bg-gold-400/10 text-xl text-gold-300">＋</div>
      <div className="text-sm font-bold text-stone-200">{title}</div>
      {subtitle && <div className="mt-1 text-[11px] text-stone-500">{subtitle}</div>}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          handle(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}

function ProgressBar({ percent, label }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[12px] text-stone-400">
        <span>{label}</span>
        <span dir="ltr">{percent}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-ink-600">
        <div className="h-full rounded-full bg-gradient-to-l from-gold-300 to-gold-600 transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

// ===== components/TransformableImage.jsx =====









/** شكل ملوّن خلف الصورة (محراب، قوس، دائرة، توهّج…) يتحرك معها */
function Backdrop({ item }) {
  const bd = item.backdrop;
  if (!bd || bd.shape === 'none') return null;
  const w = item.width * bd.width;
  const h = item.height * bd.height;
  const y = bd.offsetY * item.height;
  const scene = (ctx, shape) => {
    traceBackdrop(ctx, bd.shape, w, h);
    ctx.fillStrokeShape(shape);
  };

  let fill;
  if (bd.shape === 'glow') {
    fill = {
      fillRadialGradientStartPoint: { x: 0, y: 0 },
      fillRadialGradientEndPoint: { x: 0, y: 0 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: Math.max(w, h) / 2,
      fillRadialGradientColorStops: [0, rgba(bd.color, 1), 0.45, rgba(bd.color, 0.55), 1, rgba(bd.color, 0)],
    };
  } else if (bd.fade > 0) {
    fill = {
      fillLinearGradientStartPoint: { x: 0, y: -h / 2 },
      fillLinearGradientEndPoint: { x: 0, y: h / 2 },
      fillLinearGradientColorStops: [0, rgba(bd.color, 1), Math.max(0, 1 - bd.fade), rgba(bd.color, 1), 1, rgba(bd.color, 0)],
    };
  } else {
    fill = { fill: bd.color };
  }

  return (
    <>
      <Shape
        y={y}
        sceneFunc={scene}
        {...fill}
        opacity={bd.opacity}
        stroke={bd.stroke ? bd.strokeColor : undefined}
        strokeWidth={bd.stroke ? 4 : 0}
        strokeEnabled={!!bd.stroke}
      />
      {bd.pattern > 0 && bd.shape !== 'glow' && (
        <Shape
          y={y}
          sceneFunc={scene}
          fillPatternImage={getOverlayCanvas('islamic')}
          fillPatternRepeat="repeat"
          fillPatternScale={{ x: 0.55 / OVERLAY_SCALE, y: 0.55 / OVERLAY_SCALE }}
          opacity={bd.pattern}
          listening={false}
        />
      )}
    </>
  );
}

/**
 * عنصر صوري (صورة/شعار) داخل مجموعة قابلة للسحب والتكبير والتدوير.
 * المجموعة تضم: الشكل الخلفي + الصورة (مع المرشحات والتلاشي والظل/التوهّج).
 * الإحداثيات (x, y) تمثل مركز العنصر.
 */
function TransformableImage({ item, onSelect, onDragEnd, onOpenProps }) {
  const image = useHTMLImage(item.src);
  const imgRef = useRef(null);
  const fadeBottom = item.fadeBottom || 0;
  const fadeEdges = item.fadeEdges || 0;
  const source = useMemo(
    () => (image && (fadeBottom > 0 || fadeEdges > 0) ? makeFadedImage(image, fadeBottom, fadeEdges) : image),
    [image, fadeBottom, fadeEdges]
  );
  const { filters, attrs } = useMemo(() => buildImageFilters(item.fx), [item.fx]);

  const mode = item.shadowMode || (item.shadow ? 'ground' : 'none');
  const shadow =
    mode === 'ground'
      ? { shadowEnabled: true, shadowColor: '#000', shadowBlur: 45, shadowOpacity: 0.75, shadowOffsetX: 0, shadowOffsetY: 18 }
      : mode === 'glow'
      ? { shadowEnabled: true, shadowColor: item.glowColor || '#ffffff', shadowBlur: item.glowSize ?? 60, shadowOpacity: 1, shadowOffsetX: 0, shadowOffsetY: 0 }
      : { shadowEnabled: false };

  // المرشحات تعمل على نسخة مخزّنة (cache) — نعيد بناءها عند أي تغيير
  useEffect(() => {
    const node = imgRef.current;
    if (!node) return;
    if (filters.length) node.cache({ pixelRatio: 2 });
    else node.clearCache();
    node.getLayer()?.batchDraw();
  }, [source, filters, attrs, item.width, item.height, mode, item.glowColor, item.glowSize]);

  if (!source) return null;

  return (
    <Group
      id={item.id}
      name="element"
      x={item.x}
      y={item.y}
      rotation={item.rotation}
      scaleX={item.scale}
      scaleY={item.scale}
      opacity={item.opacity}
      visible={item.visible !== false}
      listening={!item.locked}
      draggable={!item.locked}
      onMouseDown={(e) => onSelect(item.id, e.evt?.shiftKey)}
      onTap={() => onSelect(item.id)}
      onDblClick={() => onOpenProps?.(item.id)}
      onDblTap={() => onOpenProps?.(item.id)}
      onDragEnd={onDragEnd}
    >
      <Backdrop item={item} />
      <KonvaImage
        ref={imgRef}
        image={source}
        width={item.width}
        height={item.height}
        offsetX={item.width / 2}
        offsetY={item.height / 2}
        filters={filters}
        {...attrs}
        {...shadow}
      />
    </Group>
  );
}

// ===== components/TransformableShape.jsx =====




/** عنصر زخرفي قابل للتلوين والسحب والتمديد والتدوير */
function TransformableShape({ item, onSelect, onDragEnd, onOpenProps }) {
  const def = getShapeDef(item.kind);
  const w = item.width, h = item.height;
  const hasStroke = item.strokeWidth > 0 && item.stroke && item.stroke !== 'rgba(0,0,0,0)';
  return (
    <Group
      id={item.id}
      name="element"
      shapeW={w}
      shapeH={h}
      x={item.x}
      y={item.y}
      rotation={item.rotation}
      opacity={item.opacity}
      visible={item.visible !== false}
      listening={!item.locked}
      draggable={!item.locked}
      onMouseDown={(e) => onSelect(item.id, e.evt?.shiftKey)}
      onTap={() => onSelect(item.id)}
      onDblClick={() => onOpenProps?.(item.id)}
      onDblTap={() => onOpenProps?.(item.id)}
      onDragEnd={onDragEnd}
    >
      {/* منطقة لمس شفافة حتى يسهل اختيار الخطوط الرفيعة */}
      <Rect x={-w / 2} y={-h / 2} width={w} height={h} fill="rgba(0,0,0,0.01)" />
      <Shape
        sceneFunc={(ctx, shape) => def.draw(ctx, w, h, shape)}
        fill={item.fill}
        stroke={hasStroke ? item.stroke : undefined}
        strokeWidth={hasStroke ? item.strokeWidth : 0}
        strokeEnabled={hasStroke}
        lineJoin="round"
        lineCap="round"
        shadowEnabled={!!item.shadow}
        shadowColor="#000"
        shadowBlur={item.shadow ? 20 : 0}
        shadowOpacity={item.shadow ? 0.7 : 0}
        shadowOffsetY={item.shadow ? 6 : 0}
        listening={false}
      />
    </Group>
  );
}

// ===== components/FontPicker.jsx =====




/** منتقي خطوط مرئي: كل خط يُعرض بشكله الحقيقي، مقسّماً حسب النوع */
function FontPicker({ value, onChange, sample = 'أبجد هوز' }) {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState(() => getFontMeta(value)?.category || 'calligraphy');
  const [, setTick] = useState(0);

  // تحميل خطوط النوع المعروض فقط عند فتح المنتقي
  useEffect(() => {
    if (!open) return;
    let alive = true;
    ARABIC_FONTS.filter((f) => f.category === cat).forEach((f) =>
      loadGoogleFont(f.family).then(() => alive && setTick((t) => t + 1))
    );
    return () => {
      alive = false;
    };
  }, [open, cat]);

  const current = getFontMeta(value);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-right transition ${
          open ? 'border-gold-500/60 bg-ink-900' : 'border-white/10 bg-ink-900 hover:border-gold-500/40'
        }`}
      >
        <span className="min-w-0">
          <span className="block text-[11px] text-stone-500">الخط</span>
          <span className="block truncate text-[19px] leading-tight text-stone-100" style={{ fontFamily: `"${value}"` }}>
            {current?.label || value}
          </span>
        </span>
        <span className={`text-[10px] text-stone-500 transition ${open ? 'rotate-90' : ''}`}>◀</span>
      </button>

      {open && (
        <div className="mt-2 space-y-2 rounded-xl border border-white/10 bg-ink-900 p-2">
          <div className="scroll-thin flex gap-1 overflow-x-auto pb-1">
            {FONT_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] transition ${
                  cat === c.id ? 'bg-gold-400 font-bold text-ink-950' : 'bg-ink-800 text-stone-400'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ARABIC_FONTS.filter((f) => f.category === cat).map((f) => (
              <button
                key={f.family}
                type="button"
                onClick={() => {
                  onChange(f.family);
                  setOpen(false);
                }}
                className={`rounded-lg border px-2 py-2 text-center transition ${
                  value === f.family ? 'border-gold-400 bg-gold-400/10' : 'border-white/5 bg-ink-800 hover:border-white/20'
                }`}
              >
                <span className="block truncate text-[20px] leading-snug text-stone-100" style={{ fontFamily: `"${f.family}"` }}>
                  {sample}
                </span>
                <span className="block truncate text-[10.5px] text-stone-500">{f.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ===== components/CoverCanvas.jsx =====














function paletteFill(palette) {
  const [base, light, edge] = palette.colors;
  if (palette.type === 'spot' || palette.type === 'corner') {
    const cx = palette.type === 'spot' ? COVER_W / 2 : COVER_W * 0.95;
    const cy = palette.type === 'spot' ? COVER_H * 0.08 : COVER_H * 0.05;
    return {
      fillRadialGradientStartPoint: { x: cx, y: cy },
      fillRadialGradientEndPoint: { x: cx, y: cy },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: COVER_H * (palette.type === 'spot' ? 1.0 : 1.15),
      fillRadialGradientColorStops: [0, light, 0.45, base, 1, edge],
    };
  }
  if (palette.type === 'horizon') {
    return {
      fillLinearGradientStartPoint: { x: 0, y: 0 },
      fillLinearGradientEndPoint: { x: 0, y: COVER_H },
      fillLinearGradientColorStops: [0, base, 0.62, light, 1, edge],
    };
  }
  if (palette.type === 'radial') {
    return {
      fillRadialGradientStartPoint: { x: COVER_W / 2, y: COVER_H * 0.4 },
      fillRadialGradientEndPoint: { x: COVER_W / 2, y: COVER_H * 0.4 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: COVER_H * 0.78,
      fillRadialGradientColorStops: [0, light, 0.55, base, 1, edge],
    };
  }
  return {
    fillLinearGradientStartPoint: { x: COVER_W * 0.1, y: 0 },
    fillLinearGradientEndPoint: { x: COVER_W * 0.45, y: COVER_H },
    fillLinearGradientColorStops: [0, light, 0.5, base, 1, edge],
  };
}

/** صورة الخلفية الكاملة (مرفوعة أو مولّدة بالذكاء الاصطناعي) — تملأ الغلاف بنمط cover */
/** تلوين الخلفية: تدوير الألوان + التشبّع + السطوع (يُحسب مرة لكل تغيير) */
function useRecolored(img, hue = 0, sat = 1, bright = 1) {
  return useMemo(() => {
    if (!img || (!hue && sat === 1 && bright === 1)) return img;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    if ('filter' in ctx) {
      ctx.filter = `hue-rotate(${hue}deg) saturate(${sat}) brightness(${bright})`;
      ctx.drawImage(img, 0, 0);
      return c;
    }
    // بديل يدوي للمتصفحات القديمة: مصفوفة تدوير الألوان
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    const a = (hue * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    const m = [
      0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
      0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283,
      0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
    ];
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let nr = m[0] * r + m[1] * g + m[2] * b, ng = m[3] * r + m[4] * g + m[5] * b, nb = m[6] * r + m[7] * g + m[8] * b;
      const l = 0.2126 * nr + 0.7152 * ng + 0.0722 * nb;
      nr = (l + (nr - l) * sat) * bright; ng = (l + (ng - l) * sat) * bright; nb = (l + (nb - l) * sat) * bright;
      d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
    }
    ctx.putImageData(data, 0, 0);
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
  const x = (COVER_W - w) / 2 + (bg.offsetX * (w - COVER_W)) / 2;
  const y = (COVER_H - h) / 2 + (bg.offsetY * (h - COVER_H)) / 2;
  return (
    <>
      <KonvaImage name="background" image={img} x={x} y={y} width={w} height={h} opacity={bg.opacity} />
      {bg.paletteMix > 0 && (
        <Rect
          name="background"
          width={COVER_W}
          height={COVER_H}
          {...paletteFill(palette)}
          opacity={bg.paletteMix}
          globalCompositeOperation={bg.blend || 'soft-light'}
        />
      )}
      {bg.dim > 0 && <Rect name="background" width={COVER_W} height={COVER_H} fill="#000" opacity={bg.dim} />}
    </>
  );
}

/** مولّد أرقام شبه عشوائية ثابت (حتى لا يرتجف الشكل عند كل رسم) */
function seeded(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** تفتيح/تغميق لون سداسي: amount من -1 إلى 1 */
function shade(hex, amount) {
  let h = String(hex || '#000').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16) || 0;
  const target = amount >= 0 ? 255 : 0;
  const k = Math.abs(amount);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (target - v) * k));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** شكل خلف النص: شريط لكل سطر، صندوق، إطار بيضاوي، لوحة زخرفية، هالة، خط سفلي */
function TextBackground({ t, lines, lh }) {
  const type = t.bg || 'none';
  if (type === 'none') return null;
  const pad = t.bgPadding ?? 16;
  const color = t.bgColor || '#000000';
  const op = t.bgOpacity ?? 0.85;
  const glyphH = t.size * 1.15;
  const blockW = Math.max(1, ...lines.map((l) => l.width));
  const blockH = lines.length * lh;
  const top = (lh - glyphH) / 2 - pad;
  const boxH = blockH - (lh - glyphH) + pad * 2;

  switch (type) {
    case 'bars':
      return lines.map((l, i) => (
        <Rect
          key={i}
          x={-l.width / 2 - pad}
          y={i * lh + (lh - glyphH) / 2 - pad * 0.35}
          width={l.width + pad * 2}
          height={glyphH + pad * 0.7}
          fill={color}
          opacity={op}
          cornerRadius={t.bgRadius || 0}
        />
      ));
    case 'box':
      return <Rect x={-blockW / 2 - pad} y={top} width={blockW + pad * 2} height={boxH} fill={color} opacity={op} cornerRadius={t.bgRadius || 0} />;
    case 'pill':
      return (
        <Rect
          x={-blockW / 2 - pad * 1.6}
          y={top}
          width={blockW + pad * 3.2}
          height={boxH}
          cornerRadius={boxH / 2}
          stroke={t.bgStroke || color}
          strokeWidth={Math.max(1.5, t.size * 0.025)}
          fill={rgba(color, 0.18 * op)}
          opacity={op}
        />
      );
    case 'plaque': {
      const w = blockW + pad * 2 + boxH * 0.3;
      const cy = top + boxH / 2;
      const dotX = w / 2 + boxH * 0.18 + boxH * 0.22;
      return (
        <>
          <Shape
            y={cy}
            sceneFunc={(ctx, shape) => {
              tracePlaque(ctx, w, boxH);
              ctx.fillStrokeShape(shape);
            }}
            fillLinearGradientStartPoint={{ x: 0, y: -boxH / 2 }}
            fillLinearGradientEndPoint={{ x: 0, y: boxH / 2 }}
            fillLinearGradientColorStops={[0, rgba(color, 1), 1, rgba(color, 0.82)]}
            stroke={t.bgStroke}
            strokeWidth={Math.max(2, t.size * 0.03)}
            opacity={op}
          />
          <Circle x={-dotX} y={cy} radius={boxH * 0.07} fill={t.bgStroke || color} opacity={op} />
          <Circle x={dotX} y={cy} radius={boxH * 0.07} fill={t.bgStroke || color} opacity={op} />
        </>
      );
    }
    case 'glass':
      return (
        <Rect
          x={-blockW / 2 - pad * 1.4}
          y={top}
          width={blockW + pad * 2.8}
          height={boxH}
          cornerRadius={Math.min(28, boxH * 0.22)}
          fillLinearGradientStartPoint={{ x: 0, y: 0 }}
          fillLinearGradientEndPoint={{ x: 0, y: boxH }}
          fillLinearGradientColorStops={[0, rgba(color, 0.42 * op), 0.5, rgba(color, 0.22 * op), 1, rgba(color, 0.32 * op)]}
          stroke={`rgba(255,255,255,${0.5 * op})`}
          strokeWidth={Math.max(1.5, t.size * 0.014)}
          shadowColor="#000"
          shadowBlur={t.size * 0.4}
          shadowOpacity={0.45}
          shadowOffsetY={t.size * 0.06}
          shadowForStrokeEnabled={false}
        />
      );
    case 'fade': {
      const W = blockW + pad * 10;
      return (
        <Rect
          x={-W / 2}
          y={top}
          width={W}
          height={boxH}
          fillLinearGradientStartPoint={{ x: 0, y: 0 }}
          fillLinearGradientEndPoint={{ x: W, y: 0 }}
          fillLinearGradientColorStops={[0, rgba(color, 0), 0.22, rgba(color, op * 0.9), 0.5, rgba(color, op), 0.78, rgba(color, op * 0.9), 1, rgba(color, 0)]}
        />
      );
    }
    case 'brush': {
      const W = blockW + pad * 4;
      const H = boxH * 1.05;
      const seed = (t.text || '').length * 31 + Math.round(t.size);
      return (
        <Shape
          y={top + boxH / 2}
          opacity={op}
          fill={color}
          sceneFunc={(ctx, shape) => {
            const r = seeded(seed);
            const x0 = -W / 2, x1 = W / 2;
            const steps = 26;
            ctx.beginPath();
            ctx.moveTo(x0 + W * 0.02, -H * 0.42);
            for (let i = 1; i <= steps; i++) {
              const x = x0 + (W * i) / steps;
              ctx.lineTo(x - W * 0.01, -H * (0.44 + (r() - 0.5) * 0.12) - Math.sin(i * 0.5) * H * 0.03);
            }
            // طرف خشن
            for (let j = 0; j < 7; j++) ctx.lineTo(x1 + W * (0.01 + r() * 0.05) * (j % 2 ? 1 : 0.3), -H * 0.4 + (H * 0.8 * (j + 1)) / 7);
            for (let i = steps; i >= 0; i--) {
              const x = x0 + (W * i) / steps;
              ctx.lineTo(x + W * 0.01, H * (0.46 + (r() - 0.5) * 0.14) + Math.cos(i * 0.4) * H * 0.03);
            }
            for (let j = 0; j < 7; j++) ctx.lineTo(x0 - W * (0.01 + r() * 0.06) * (j % 2 ? 1 : 0.4), H * 0.4 - (H * 0.8 * (j + 1)) / 7);
            ctx.closePath();
            ctx.fillShape(shape);
            // خطوط جافة متقطعة عند الحواف
            const native = ctx._context;
            const prevAlpha = native.globalAlpha;
            native.globalAlpha = prevAlpha * 0.55;
            for (let k = 0; k < 9; k++) {
              const yy = (r() < 0.5 ? -1 : 1) * H * (0.48 + r() * 0.08);
              const xs = x0 + r() * W * 0.7;
              ctx.beginPath();
              ctx.rect(xs, yy, W * (0.1 + r() * 0.25), Math.max(1, H * 0.02));
              ctx.fillShape(shape);
            }
            native.globalAlpha = prevAlpha;
          }}
        />
      );
    }
    case 'ribbon': {
      const W = blockW + pad * 2.4;
      const H = boxH;
      const tail = H * 0.9;
      const drop = H * 0.28;
      const dark = shade(color, -0.35);
      return (
        <>
          {[-1, 1].map((side) => (
            <Shape
              key={side}
              opacity={op}
              y={top}
              fill={shade(color, -0.12)}
              sceneFunc={(ctx, shape) => {
                const xe = side * (W / 2 - H * 0.2);
                const xo = side * (W / 2 + tail);
                ctx.beginPath();
                ctx.moveTo(xe, drop);
                ctx.lineTo(xo, drop);
                ctx.lineTo(xo - side * H * 0.32, drop + H / 2);
                ctx.lineTo(xo, drop + H);
                ctx.lineTo(xe, drop + H);
                ctx.closePath();
                ctx.fillShape(shape);
              }}
            />
          ))}
          {[-1, 1].map((side) => (
            <Shape
              key={`f${side}`}
              opacity={op}
              y={top}
              fill={dark}
              sceneFunc={(ctx, shape) => {
                const xe = side * (W / 2);
                ctx.beginPath();
                ctx.moveTo(xe, H);
                ctx.lineTo(xe - side * H * 0.2, drop + H);
                ctx.lineTo(xe - side * H * 0.2, H);
                ctx.closePath();
                ctx.fillShape(shape);
              }}
            />
          ))}
          <Rect
            x={-W / 2}
            y={top}
            width={W}
            height={H}
            opacity={op}
            fillLinearGradientStartPoint={{ x: 0, y: 0 }}
            fillLinearGradientEndPoint={{ x: 0, y: H }}
            fillLinearGradientColorStops={[0, shade(color, 0.18), 0.5, color, 1, shade(color, -0.15)]}
            shadowColor="#000"
            shadowBlur={t.size * 0.25}
            shadowOpacity={0.5}
            shadowOffsetY={t.size * 0.05}
          />
          <Rect x={-W / 2} y={top + H * 0.09} width={W} height={Math.max(1, t.size * 0.012)} fill={t.bgStroke || '#fff'} opacity={op * 0.7} />
          <Rect x={-W / 2} y={top + H * 0.91} width={W} height={Math.max(1, t.size * 0.012)} fill={t.bgStroke || '#fff'} opacity={op * 0.7} />
        </>
      );
    }
    case 'frame': {
      const W = blockW + pad * 3, sw = Math.max(1.5, t.size * 0.02), gap = Math.max(5, t.size * 0.07);
      return (
        <>
          <Rect x={-W / 2} y={top} width={W} height={boxH} fill={rgba(color, 0.55 * op)} stroke={t.bgStroke} strokeWidth={sw} />
          <Rect x={-W / 2 + gap} y={top + gap} width={W - gap * 2} height={boxH - gap * 2} stroke={t.bgStroke} strokeWidth={sw * 0.5} opacity={op} />
        </>
      );
    }
    case 'corners': {
      const W = blockW + pad * 3, L = Math.min(W, boxH) * 0.28, sw = Math.max(2, t.size * 0.028);
      const x0 = -W / 2, x1 = W / 2, y0 = top, y1 = top + boxH;
      const c = t.bgStroke || color;
      return (
        <>
          <Rect x={x0} y={y0} width={W} height={boxH} fill={rgba(color, 0.35 * op)} />
          {[
            [x0, y0 + L, x0, y0, x0 + L, y0],
            [x1 - L, y0, x1, y0, x1, y0 + L],
            [x0, y1 - L, x0, y1, x0 + L, y1],
            [x1 - L, y1, x1, y1, x1, y1 - L],
          ].map((pts, i) => (
            <Line key={i} points={pts} stroke={c} strokeWidth={sw} lineCap="square" opacity={Math.min(1, op + 0.15)} />
          ))}
        </>
      );
    }
    case 'ornament': {
      const W = blockW + pad * 6, sw = Math.max(1.2, t.size * 0.014), d = Math.max(5, t.size * 0.07);
      const c = t.bgStroke || color;
      const row = (y) => (
        <>
          <Rect
            x={-W / 2}
            y={y - sw / 2}
            width={W}
            height={sw}
            fillLinearGradientStartPoint={{ x: 0, y: 0 }}
            fillLinearGradientEndPoint={{ x: W, y: 0 }}
            fillLinearGradientColorStops={[0, rgba(c, 0), 0.3, rgba(c, op), 0.7, rgba(c, op), 1, rgba(c, 0)]}
          />
          <Rect x={0} y={y} width={d * 1.4} height={d * 1.4} offsetX={d * 0.7} offsetY={d * 0.7} rotation={45} fill={c} opacity={op} />
          <Circle x={-W * 0.36} y={y} radius={d * 0.28} fill={c} opacity={op} />
          <Circle x={W * 0.36} y={y} radius={d * 0.28} fill={c} opacity={op} />
        </>
      );
      return (
        <>
          {row(top + pad * 0.2)}
          {row(top + boxH - pad * 0.2)}
        </>
      );
    }
    case 'stamp': {
      const R = Math.max(blockW / 2, boxH / 2) + pad;
      const c = t.bgStroke || color;
      const sw = Math.max(2, t.size * 0.03);
      return (
        <Group x={0} y={top + boxH / 2} rotation={-8} opacity={op}>
          <Circle radius={R} fill={rgba(color, 0.25)} stroke={c} strokeWidth={sw} />
          <Circle radius={R - sw * 3} stroke={c} strokeWidth={sw * 0.5} dash={[sw * 1.5, sw]} />
          <Circle radius={R + sw * 2.5} stroke={c} strokeWidth={sw * 0.45} />
          {[-1, 1].map((s) => (
            <Shape
              key={s}
              x={s * (R - sw * 6)}
              fill={c}
              sceneFunc={(ctx, shape) => {
                const r1 = sw * 2.2, r2 = sw;
                ctx.beginPath();
                for (let i = 0; i < 10; i++) {
                  const a = (i * Math.PI) / 5 - Math.PI / 2;
                  const rr = i % 2 ? r2 : r1;
                  i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
                }
                ctx.closePath();
                ctx.fillShape(shape);
              }}
            />
          ))}
        </Group>
      );
    }
    case 'torn': {
      const W = blockW + pad * 3;
      const H = boxH * 1.1;
      const seed = (t.text || '').length * 17 + 7;
      return (
        <Shape
          y={top + boxH / 2}
          rotation={-1.5}
          fill={color}
          opacity={op}
          shadowColor="#000"
          shadowBlur={t.size * 0.3}
          shadowOpacity={0.55}
          shadowOffsetY={t.size * 0.06}
          sceneFunc={(ctx, shape) => {
            const r = seeded(seed);
            const n = 34;
            ctx.beginPath();
            ctx.moveTo(-W / 2, -H / 2);
            for (let i = 1; i <= n; i++) ctx.lineTo(-W / 2 + (W * i) / n, -H / 2 + (r() - 0.5) * H * 0.09);
            ctx.lineTo(W / 2 + (r() - 0.5) * 6, H / 2);
            for (let i = n - 1; i >= 0; i--) ctx.lineTo(-W / 2 + (W * i) / n, H / 2 + (r() - 0.5) * H * 0.1);
            ctx.closePath();
            ctx.fillShape(shape);
          }}
        />
      );
    }
    case 'tag': {
      const W = blockW + pad * 3.2;
      const rv = Math.max(3, t.size * 0.045);
      const inset = rv * 2.4;
      return (
        <Group opacity={op}>
          <Rect
            x={-W / 2}
            y={top}
            width={W}
            height={boxH}
            cornerRadius={rv * 1.5}
            fillLinearGradientStartPoint={{ x: 0, y: 0 }}
            fillLinearGradientEndPoint={{ x: W * 0.3, y: boxH }}
            fillLinearGradientColorStops={[0, shade(color, 0.3), 0.45, color, 0.55, shade(color, -0.2), 1, shade(color, 0.1)]}
            stroke={shade(color, -0.5)}
            strokeWidth={Math.max(1.5, t.size * 0.015)}
            shadowColor="#000"
            shadowBlur={t.size * 0.3}
            shadowOpacity={0.6}
            shadowOffsetY={t.size * 0.05}
          />
          {[
            [-W / 2 + inset, top + inset],
            [W / 2 - inset, top + inset],
            [-W / 2 + inset, top + boxH - inset],
            [W / 2 - inset, top + boxH - inset],
          ].map(([x, y], i) => (
            <Circle
              key={i}
              x={x}
              y={y}
              radius={rv}
              fillRadialGradientStartPoint={{ x: -rv * 0.3, y: -rv * 0.3 }}
              fillRadialGradientEndPoint={{ x: 0, y: 0 }}
              fillRadialGradientStartRadius={0}
              fillRadialGradientEndRadius={rv}
              fillRadialGradientColorStops={[0, '#ffffff', 0.5, shade(color, 0.2), 1, shade(color, -0.6)]}
            />
          ))}
        </Group>
      );
    }
    case 'arch': {
      const W = blockW + pad * 2.6;
      const H = boxH + W * 0.5;
      const y1 = top + boxH + pad * 0.6;
      return (
        <Shape
          opacity={op}
          fillLinearGradientStartPoint={{ x: 0, y: y1 - H }}
          fillLinearGradientEndPoint={{ x: 0, y: y1 }}
          fillLinearGradientColorStops={[0, shade(color, 0.15), 1, color]}
          stroke={t.bgStroke}
          strokeWidth={Math.max(1.5, t.size * 0.018)}
          sceneFunc={(ctx, shape) => {
            ctx.beginPath();
            ctx.moveTo(-W / 2, y1);
            ctx.lineTo(-W / 2, y1 - H + W / 2);
            ctx.arc(0, y1 - H + W / 2, W / 2, Math.PI, 0, false);
            ctx.lineTo(W / 2, y1);
            ctx.closePath();
            ctx.fillStrokeShape(shape);
          }}
        />
      );
    }
    case 'halo':
      return (
        <Ellipse
          x={0}
          y={blockH / 2}
          radiusX={blockW * 0.62 + pad * 2}
          radiusY={blockH * 0.85 + pad * 2}
          fillRadialGradientStartPoint={{ x: 0, y: 0 }}
          fillRadialGradientEndPoint={{ x: 0, y: 0 }}
          fillRadialGradientStartRadius={0}
          fillRadialGradientEndRadius={blockW * 0.62 + pad * 2}
          fillRadialGradientColorStops={[0, rgba(color, op), 0.55, rgba(color, op * 0.45), 1, rgba(color, 0)]}
          listening={false}
        />
      );
    case 'underline': {
      const y = blockH - (lh - glyphH) / 2 + pad * 0.4;
      return <Rect x={-blockW / 2} y={y} width={blockW} height={Math.max(3, t.size * 0.05)} fill={color} opacity={op} cornerRadius={2} />;
    }
    default:
      return null;
  }
}

/** مجموعة نص كاملة: الخلفية + الطبقات السفلية للتأثير + النص (أو كل سطر بلونه) */
function TextGroup({ id, t, fontsVersion, onSelect, onDragEnd, onOpenProps }) {
  const lines = useMemo(
    () => measureLines(t),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t.text, t.font, t.weight, t.size, t.width, t.letterSpacing, fontsVersion]
  );
  const lh = t.size * t.lineHeight;
  const perLine = lines.length > 1 && (!!t.secondColor || needsPerLine(t.effect));
  const pieces = perLine
    ? lines.map((l, i) => ({ text: l.text, y: i * lh, color: i > 0 && t.secondColor ? t.secondColor : t.color }))
    : [{ text: t.text, y: 0, color: t.color }];
  const k = `${id}-${t.font}-${t.weight}-${t.effect}-${perLine}-${fontsVersion}`;
  const common = {
    fontFamily: t.font,
    fontStyle: String(t.weight),
    fontSize: t.size,
    lineHeight: t.lineHeight,
    letterSpacing: t.letterSpacing || 0,
    align: 'center',
    width: t.width,
    offsetX: t.width / 2,
    x: 0,
    wrap: perLine ? 'none' : 'word',
  };

  return (
    <Group
      id={`text-${id}`}
      x={t.x}
      y={t.y}
      rotation={t.rotation || 0}
      opacity={t.opacity ?? 1}
      name="element"
      visible={t.visible !== false}
      listening={!t.locked}
      draggable={!t.locked}
      onMouseDown={(e) => onSelect(`text-${id}`, e.evt?.shiftKey)}
      onTap={() => onSelect(`text-${id}`)}
      onDblClick={() => onOpenProps?.(`text-${id}`)}
      onDblTap={() => onOpenProps?.(`text-${id}`)}
      onDragEnd={onDragEnd}
    >
      <TextBackground t={t} lines={lines} lh={lh} />
      {pieces.map((p, pi) => {
        const tp = { ...t, text: p.text, color: p.color };
        const { main, under, over } = buildTextLayers(tp, { lh, lines: perLine ? 1 : lines.length, w: t.width });
        const back = [...buildRingLayers(tp), ...under];
        return [
          ...back.map(({ dy = 0, dx = 0, ...u }, i) => (
            <Text key={`${k}-${pi}-u${i}`} {...common} text={p.text} x={dx} y={p.y + dy} {...u} listening={false} />
          )),
          <Text key={`${k}-${pi}`} {...common} text={p.text} y={p.y} {...main} />,
          ...(over || []).map(({ dy = 0, dx = 0, ...o }, i) => (
            <Text key={`${k}-${pi}-o${i}`} {...common} text={p.text} x={dx} y={p.y + dy} {...o} listening={false} />
          )),
        ];
      })}
    </Group>
  );
}

const FRAME_STYLES = [
  { id: 'none', label: 'بدون' },
  { id: 'line', label: 'خط رفيع' },
  { id: 'double', label: 'خط مزدوج' },
  { id: 'gold', label: 'ذهبي فاخر' },
  { id: 'thick', label: 'حافة عريضة' },
  { id: 'inset', label: 'إطار مستدير' },
  { id: 'corners', label: 'زوايا زخرفية' },
  { id: 'deco', label: 'آرت ديكو' },
  { id: 'islamic', label: 'نجوم إسلامية' },
  { id: 'dashed', label: 'متقطّع' },
  { id: 'tactical', label: 'تكتيكي' },
  { id: 'hazard', label: 'شريط تحذير' },
  { id: 'classified', label: 'شريط سرّي' },
  { id: 'film', label: 'شريط سينمائي' },
];

const DEFAULT_FRAME = { style: 'none', color: '#d4af6a', color2: '#111111', width: 6, margin: 36, opacity: 1 };

/** إطار حول التصميم كاملاً — فوق كل الطبقات */
function DesignFrame({ frame }) {
  const f = { ...DEFAULT_FRAME, ...(frame || {}) };
  if (!f.style || f.style === 'none') return null;
  const W = COVER_W, H = COVER_H, m = f.margin, sw = f.width, c = f.color, c2 = f.color2;
  const common = { listening: false, opacity: f.opacity };
  switch (f.style) {
    case 'line':
      return <Rect {...common} x={m} y={m} width={W - m * 2} height={H - m * 2} stroke={c} strokeWidth={sw} />;
    case 'double':
      return (
        <Group {...common}>
          <Rect x={m} y={m} width={W - m * 2} height={H - m * 2} stroke={c} strokeWidth={sw} />
          <Rect x={m + sw * 2.5} y={m + sw * 2.5} width={W - (m + sw * 2.5) * 2} height={H - (m + sw * 2.5) * 2} stroke={c} strokeWidth={Math.max(1, sw * 0.4)} />
        </Group>
      );
    case 'gold': {
      const g = { strokeLinearGradientStartPoint: { x: 0, y: 0 }, strokeLinearGradientEndPoint: { x: W, y: H }, strokeLinearGradientColorStops: [0, '#fff3c4', 0.25, '#c9972f', 0.5, '#f8e08e', 0.75, '#8a6420', 1, '#f2d27c'] };
      return (
        <Group {...common}>
          <Rect x={m} y={m} width={W - m * 2} height={H - m * 2} strokeWidth={sw * 2} {...g} shadowColor="#000" shadowBlur={sw * 2} shadowOpacity={0.6} />
          <Rect x={m + sw * 3} y={m + sw * 3} width={W - (m + sw * 3) * 2} height={H - (m + sw * 3) * 2} strokeWidth={Math.max(1, sw * 0.4)} {...g} />
        </Group>
      );
    }
    case 'thick':
      return (
        <Group {...common}>
          <Shape
            fill={c}
            fillRule="evenodd"
            sceneFunc={(ctx, shape) => {
              const b = Math.max(m, sw * 3);
              ctx.beginPath();
              ctx.rect(0, 0, W, H);
              // فتحة بعكس اتجاه الرسم — تعمل مع أي قاعدة تعبئة
              ctx.moveTo(b, b);
              ctx.lineTo(b, H - b);
              ctx.lineTo(W - b, H - b);
              ctx.lineTo(W - b, b);
              ctx.closePath();
              ctx.fillShape(shape);
            }}
          />
          <Rect x={Math.max(m, sw * 3) + sw} y={Math.max(m, sw * 3) + sw} width={W - (Math.max(m, sw * 3) + sw) * 2} height={H - (Math.max(m, sw * 3) + sw) * 2} stroke={c} strokeWidth={Math.max(1, sw * 0.35)} />
        </Group>
      );
    case 'inset':
      return <Rect {...common} x={m} y={m} width={W - m * 2} height={H - m * 2} cornerRadius={Math.min(120, m * 2.4)} stroke={c} strokeWidth={sw} />;
    case 'dashed':
      return <Rect {...common} x={m} y={m} width={W - m * 2} height={H - m * 2} stroke={c} strokeWidth={sw} dash={[sw * 4, sw * 2.5]} />;
    case 'corners': {
      const L = 160, o = sw * 2.6;
      return (
        <Group {...common}>
          {[[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].map(([cx, cy, sx, sy], i) => (
            <Group key={i}>
              <Line points={[cx, cy + sy * L, cx, cy, cx + sx * L, cy]} stroke={c} strokeWidth={sw} lineCap="square" />
              <Line points={[cx + sx * o, cy + sy * L * 0.7, cx + sx * o, cy + sy * o, cx + sx * L * 0.7, cy + sy * o]} stroke={c} strokeWidth={Math.max(1, sw * 0.4)} />
              <Rect x={cx + sx * o * 2.4} y={cy + sy * o * 2.4} width={sw * 2.6} height={sw * 2.6} offsetX={sw * 1.3} offsetY={sw * 1.3} rotation={45} fill={c} />
            </Group>
          ))}
        </Group>
      );
    }
    case 'deco': {
      const s = 34;
      const corner = (x, y, sx, sy) => [x, y + sy * s * 4, x + sx * s, y + sy * s * 4, x + sx * s, y + sy * s * 2, x + sx * s * 2, y + sy * s * 2, x + sx * s * 2, y + sy * s, x + sx * s * 4, y + sy * s, x + sx * s * 4, y];
      return (
        <Group {...common}>
          <Rect x={m} y={m} width={W - m * 2} height={H - m * 2} stroke={c} strokeWidth={Math.max(1, sw * 0.5)} />
          {[[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].map(([x, y, sx, sy], i) => (
            <Group key={i}>
              <Line points={corner(x + sx * sw * 2, y + sy * sw * 2, sx, sy)} stroke={c} strokeWidth={sw} />
              <Line points={corner(x + sx * sw * 5, y + sy * sw * 5, sx, sy).map((v) => v)} stroke={c} strokeWidth={Math.max(1, sw * 0.4)} />
            </Group>
          ))}
          <Line points={[W / 2 - 120, m, W / 2 + 120, m]} stroke={c} strokeWidth={sw * 2.2} />
          <Line points={[W / 2 - 120, H - m, W / 2 + 120, H - m]} stroke={c} strokeWidth={sw * 2.2} />
        </Group>
      );
    }
    case 'islamic': {
      const band = Math.max(28, sw * 6);
      return (
        <Group {...common}>
          <Rect x={m} y={m} width={W - m * 2} height={H - m * 2} stroke={c} strokeWidth={Math.max(1, sw * 0.4)} />
          <Rect x={m + band} y={m + band} width={W - (m + band) * 2} height={H - (m + band) * 2} stroke={c} strokeWidth={Math.max(1, sw * 0.4)} />
          <Shape
            stroke={c}
            strokeWidth={Math.max(1, sw * 0.35)}
            sceneFunc={(ctx, shape) => {
              const R = band * 0.38;
              const star = (cx, cy) => {
                ctx.moveTo(cx + R, cy);
                for (let i = 1; i <= 16; i++) {
                  const a = (i * Math.PI) / 8;
                  const rr = i % 2 ? R * 0.6 : R;
                  ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
                }
              };
              ctx.beginPath();
              const mid = m + band / 2;
              const nx = Math.floor((W - m * 2) / band), ny = Math.floor((H - m * 2) / band);
              for (let i = 0; i < nx; i++) {
                const x = m + band / 2 + (i * (W - m * 2 - band)) / (nx - 1);
                star(x, mid);
                star(x, H - mid);
              }
              for (let j = 1; j < ny - 1; j++) {
                const y = m + band / 2 + (j * (H - m * 2 - band)) / (ny - 1);
                star(mid, y);
                star(W - mid, y);
              }
              ctx.strokeShape(shape);
            }}
          />
        </Group>
      );
    }
    case 'tactical': {
      const L = 110;
      const br = [
        [m, m + L, m, m, m + L, m],
        [W - m - L, m, W - m, m, W - m, m + L],
        [m, H - m - L, m, H - m, m + L, H - m],
        [W - m - L, H - m, W - m, H - m, W - m, H - m - L],
      ];
      const ticks = [];
      for (let i = 1; i < 20; i++) {
        const y = m + ((H - m * 2) * i) / 20, l = i % 5 ? 10 : 24;
        ticks.push([m, y, m + l, y], [W - m, y, W - m - l, y]);
      }
      for (let i = 1; i < 14; i++) {
        const x = m + ((W - m * 2) * i) / 14, l = i % 7 ? 10 : 24;
        ticks.push([x, m, x, m + l], [x, H - m, x, H - m - l]);
      }
      return (
        <Group {...common}>
          {br.map((p, i) => <Line key={i} points={p} stroke={c} strokeWidth={sw} />)}
          {ticks.map((p, i) => <Line key={`t${i}`} points={p} stroke={c} strokeWidth={Math.max(1, sw * 0.3)} opacity={0.75} />)}
        </Group>
      );
    }
    case 'hazard': {
      const b = Math.max(40, sw * 7);
      const stripes = (y) => (
        <Shape
          y={y}
          sceneFunc={(ctx, shape) => {
            ctx.beginPath();
            ctx.rect(0, 0, W, b);
            ctx.closePath();
            ctx.fillStrokeShape(shape);
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, W, b);
            ctx.clip();
            ctx.beginPath();
            for (let x = -b; x < W + b; x += b * 1.2) {
              ctx.moveTo(x, b);
              ctx.lineTo(x + b * 0.6, b);
              ctx.lineTo(x + b * 0.6 + b, 0);
              ctx.lineTo(x + b, 0);
              ctx.closePath();
            }
            ctx.setAttr('fillStyle', c2);
            ctx.fill();
            ctx.restore();
          }}
          fill={c}
        />
      );
      return (
        <Group {...common}>
          {stripes(m * 0.3)}
          {stripes(H - b - m * 0.3)}
        </Group>
      );
    }
    case 'classified': {
      const b = Math.max(46, sw * 7);
      return (
        <Group {...common}>
          {[m * 0.4, H - b - m * 0.4].map((y, i) => (
            <Group key={i} y={y}>
              <Rect width={W} height={b} fill={c} />
              <Rect y={b * 0.15} width={W} height={2} fill={c2} />
              <Rect y={b * 0.85 - 2} width={W} height={2} fill={c2} />
            </Group>
          ))}
        </Group>
      );
    }
    case 'film': {
      const b = Math.max(48, sw * 8);
      const holes = [];
      const hs = b * 0.42;
      for (let y = hs; y < H - hs; y += hs * 2) holes.push(y);
      return (
        <Group {...common}>
          {[0, W - b].map((x, i) => (
            <Group key={i} x={x}>
              <Rect width={b} height={H} fill={c2} />
              {holes.map((y, j) => (
                <Rect key={j} x={b * 0.29} y={y} width={b * 0.42} height={hs * 1.1} cornerRadius={4} fill={c} />
              ))}
            </Group>
          ))}
        </Group>
      );
    }
    default:
      return null;
  }
}

const SAFE_MARGIN = 60;
const SNAP = 8;

const CoverCanvas = forwardRef(function CoverCanvas(
  { texts, images, shapes = [], logo, palette, background, layers, grade, textAboveLayers, frame, selectedIds, onSelect, onCommit, onOpenProps, fontsVersion, snapping = true, zoom = 1, onZoomChange },
  ref
) {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const layerRef = useRef(null);
  const trRef = useRef(null);
  const snapTargets = useRef(null);
  const [fit, setFit] = useState(0.4);
  const [guides, setGuides] = useState([]);
  const scale = fit * zoom;

  // ملاءمة المعاينة للمساحة المتاحة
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

  // ربط أداة التحويل بالعناصر المحددة (غير المقفلة)
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    tr.nodes(selectedIds.map(findNode).filter((n) => n && n.listening() && n.visible()));
    tr.getLayer()?.batchDraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds, images, shapes, logo, texts, fontsVersion]);

  const readPatch = (node) => {
    const id = node.id();
    const patch = { x: node.x(), y: node.y(), rotation: node.rotation() };
    if (id.startsWith('shp-')) {
      // الزخارف تتمدد بحرية: نحوّل المقياس إلى عرض/ارتفاع ثم نعيد المقياس إلى 1
      patch.width = Math.max(4, node.getAttr('shapeW') * Math.abs(node.scaleX()));
      patch.height = Math.max(2, node.getAttr('shapeH') * Math.abs(node.scaleY()));
      node.scale({ x: 1, y: 1 });
      return { id, patch };
    }
    if (!id.startsWith('text-')) patch.scale = Math.max(0.05, node.scaleX());
    return { id, patch };
  };

  const handleDragEnd = (e) => {
    setGuides([]);
    snapTargets.current = null;
    const node = e.target;
    const nodes = new Set([node]);
    if (selectedIds.includes(node.id())) selectedNodes().forEach((n) => nodes.add(n));
    onCommit([...nodes].map(readPatch));
  };

  // ── المحاذاة الذكية أثناء السحب ──
  const elementIds = [
    ...images.map((i) => i.id),
    ...shapes.filter((s) => s.visible !== false).map((s) => s.id),
    ...(logo ? ['logo'] : []),
    ...Object.keys(texts).filter((k) => texts[k].visible !== false).map((k) => `text-${k}`),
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
    if (bx) { node.x(node.x() + bx.d); g.push({ v: true, pos: bx.pos }); }
    if (by) { node.y(node.y() + by.d); g.push({ v: false, pos: by.pos }); }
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
        if (type === 'centerH') dx = COVER_W / 2 - (r.x + r.width / 2);
        if (type === 'centerV') dy = COVER_H / 2 - (r.y + r.height / 2);
        if (type === 'left') dx = SAFE_MARGIN - r.x;
        if (type === 'right') dx = COVER_W - SAFE_MARGIN - (r.x + r.width);
        if (type === 'top') dy = SAFE_MARGIN - r.y;
        if (type === 'bottom') dy = COVER_H - SAFE_MARGIN - (r.y + r.height);
        return { id: n.id(), patch: { x: n.x() + dx, y: n.y() + dy } };
      });
      if (patches.length) onCommit(patches);
    },
  }));

  const overlays = useMemo(
    () =>
      ALL_OVERLAYS.filter((o) => layers[o.id]?.enabled).map((o) => ({
        id: o.id,
        blend: o.blend,
        opacity: layers[o.id].opacity,
        canvas: getOverlayCanvas(o.id),
      })),
    [layers]
  );
  const grading = gradeLayers(grade, COVER_W, COVER_H);

  const selectedTexts = selectedIds.some((id) => id.startsWith('text-'));
  const onlyShapes = selectedIds.length > 0 && selectedIds.every((id) => id.startsWith('shp-'));
  const shapeNodes = (behind) =>
    shapes
      .filter((sh) => !!sh.behind === behind)
      .map((sh) => <TransformableShape key={sh.id} item={sh} onSelect={onSelect} onDragEnd={handleDragEnd} onOpenProps={onOpenProps} />);

  const textNodes = Object.entries(texts).map(([key, t]) => (
    <TextGroup key={key} id={key} t={t} fontsVersion={fontsVersion} onSelect={onSelect} onDragEnd={handleDragEnd} onOpenProps={onOpenProps} />
  ));

  const handleStageDown = (e) => {
    const target = e.target;
    if (target === target.getStage() || target.name() === 'background') onSelect(null);
  };

  return (
    <>
      <div ref={wrapRef} className="scroll-thin absolute inset-0 overflow-auto">
        <div className="flex min-h-full min-w-full items-center justify-center p-1 lg:p-8" style={{ width: 'max-content', height: 'max-content' }}>
          <div className="shrink-0 shadow-cover" style={{ width: COVER_W * scale, height: COVER_H * scale }}>
            <Stage
              ref={stageRef}
              width={COVER_W * scale}
              height={COVER_H * scale}
              scaleX={scale}
              scaleY={scale}
              onMouseDown={handleStageDown}
              onTouchStart={handleStageDown}
            >
              {/* طبقة واحدة حتى تعمل أوضاع الدمج على كامل التصميم */}
              <Layer ref={layerRef} onDragStart={handleDragStart} onDragMove={handleDragMove}>
                <Rect name="background" x={0} y={0} width={COVER_W} height={COVER_H} {...paletteFill(palette)} />
                {background && <BackgroundImage bg={background} palette={palette} />}

                {shapeNodes(true)}
                {images.map((img) => (
                  <TransformableImage key={img.id} item={img} onSelect={onSelect} onDragEnd={handleDragEnd} onOpenProps={onOpenProps} />
                ))}
                {logo && <TransformableImage item={logo} onSelect={onSelect} onDragEnd={handleDragEnd} onOpenProps={onOpenProps} />}

                {shapeNodes(false)}
                {!textAboveLayers && textNodes}

                {overlays.map((o) => (
                  <KonvaImage
                    key={o.id}
                    image={o.canvas}
                    x={0}
                    y={0}
                    width={COVER_W}
                    height={COVER_H}
                    opacity={o.opacity}
                    globalCompositeOperation={o.blend}
                    listening={false}
                  />
                ))}

                {grading.map(({ blend, ...g }, i) => (
                  <Rect key={`grade-${i}`} x={0} y={0} width={COVER_W} height={COVER_H} {...g} globalCompositeOperation={blend} listening={false} />
                ))}

                {textAboveLayers && textNodes}

                <DesignFrame frame={frame} />

                <Transformer
                  ref={trRef}
                  rotateEnabled
                  keepRatio={!onlyShapes}
                  enabledAnchors={
                    selectedTexts
                      ? []
                      : onlyShapes
                      ? ['top-left', 'top-center', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right']
                      : ['top-left', 'top-right', 'bottom-left', 'bottom-right']
                  }
                  anchorFill="#d4af6a"
                  anchorStroke="#0d0b09"
                  anchorSize={12}
                  anchorCornerRadius={6}
                  borderStroke="#d4af6a"
                  borderDash={[6, 4]}
                  rotateAnchorOffset={36}
                  rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
                  rotationSnapTolerance={4}
                  onTransformEnd={() => onCommit(selectedNodes().map(readPatch))}
                  boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 8 || Math.abs(newBox.height) < 4 ? oldBox : newBox)}
                />
              </Layer>

              {/* خطوط المحاذاة الذكية — لا تدخل في التصدير */}
              <Layer listening={false}>
                {guides.map((g, i) => (
                  <Line
                    key={i}
                    points={g.v ? [g.pos, 0, g.pos, COVER_H] : [0, g.pos, COVER_W, g.pos]}
                    stroke="#ff3d7f"
                    strokeWidth={1.2 / scale}
                    dash={[6 / scale, 4 / scale]}
                  />
                ))}
              </Layer>
            </Stage>
          </div>
        </div>
      </div>

    </>
  );
});


// ===== lib/templateGenerator.js =====
// ─────────────────────────────────────────────────────────────
// مولّد القوالب: يفهم وصفاً عربياً ويركّب قوالب من الخلفيات والخطوط
// والمؤثرات الموجودة، مع قواعد تصميم (منطقة هادئة للعنوان، تباين اللون، تناسق الخطوط)
// يعمل داخل الجهاز بالكامل دون إنترنت
// ─────────────────────────────────────────────────────────────

// كل سطر: جذور كلمات (تُطابق بداية الكلمة بعد حذف "ال" وحروف العطف والجر) ← وسوم
const GEN_WORDS = [
  ['رعب مرعب مخيف اشباح شبح جن موت دماء دم كابوس لعنه شيطان', 'horror dark'],
  ['غموض لغز الغاز اسرار سر غامض مجهول', 'mystery'],
  ['جريمه جرائم قاتل تحقيق بوليسي محقق قضيه جنائي', 'crime mystery'],
  ['تاريخ حضاره حضارات ممالك مملكه عثماني سلاطين سلطان فتوح خلافه قديم', 'history'],
  ['اندلس قرطبه غرناطه مغربي مغرب', 'andalus history religious'],
  ['دين فقه حديث قران تفسير سيره عقيده دعوه ايمان صلاه اذكار نبوي صحابه زهد رقائق اسلام', 'religious'],
  ['رمضان فانوس فوانيس', 'ramadan religious night'],
  ['مسجد مساجد ماذن مئذنه قبه قباب', 'mosque religious'],
  ['تطوير نجاح ذات تحفيز اداره قياده اعمال ثراء ثروه عادات انتاجيه طموح رياده', 'selfdev modern'],
  ['اطفال طفل صغار تلوين حروف مرح حيوانات', 'kids fun light'],
  ['مقال مقالات فكر فلسفه راي نقد ثقافه تاملات', 'essay'],
  ['روايه روايات قصه قصص حكايه حكايات', 'novel'],
  ['شعر قصائد قصيده ديوان خواطر ادب نثر', 'poetry'],
  ['حب غرام رومانس عشق عاطفه', 'romance'],
  ['حزن حزين فقد فراق غربه حنين وحده وحيد دموع', 'sad'],
  ['امن امني امنيه استخبارات جاسوس تجسس مخابرات سري سريه مراقبه رصد', 'security mystery'],
  ['عسكري عسكريه جيش حرب حروب معركه معارك قتال جنود جندي سلاح عمليات', 'war military'],
  ['سيبراني اختراق هاكر برمجه تقنيه تكنولوجيا رقمي حاسوب انترنت بيانات', 'tech scifi'],
  ['بحث ابحاث علم علوم علمي دراسه دراسات اكاديمي جامعه اطروحه ماجستير دكتوراه تخرج', 'research academic'],
  ['صحيفه صحف جريده جرائد صحافه صحفي اعلام خبر اخبار مجله مجلات', 'press essay'],
  ['كتابه كاتب مذكرات يوميات تحرير', 'essay'],
  ['مخطوط مخطوطات تراث', 'classic history'],
  ['طب طبي جينات وراثه احياء خليه كيمياء فيزياء', 'science research'],
  ['هندسه عماره معمار مخطط', 'engineering research'],
  ['فضاء كوكب كواكب نجوم مجره كون فلك مدار', 'space scifi night'],
  ['مستقبل روبوت', 'scifi'],
  ['صحراء رمال رمل كثبان باديه قافله بدو', 'desert'],
  ['بحر بحار محيط سفينه موج ساحل شاطئ اعماق مناره', 'sea'],
  ['مدينه مدن شوارع شارع ناطحات', 'city'],
  ['غابه غابات اشجار شجره شجر', 'forest'],
  ['جبل جبال قمم قمه', 'mountain'],
  ['ثلج ثلوج شتاء برد جليد قطبي', 'snow cold'],
  ['ليل ليلي ليله قمر ظلام', 'night'],
  ['فجر شروق صباح غروب شمس ضحي', 'dawn'],
  ['مطر ممطر امطار عاصفه عواصف برق', 'rain storm'],
  ['نار نيران لهب بركان جحيم حريق', 'fire'],
  ['خريف', 'autumn'],
  ['فاخر فخامه ذهب ذهبي ملكي ملوك اناقه انيق', 'luxury'],
  ['هادئ هدوء سكينه سلام تامل صفاء', 'calm'],
  ['عصري حديث بسيط بسيطه مودرن', 'modern minimal'],
  ['كلاسيكي عتيق تراث تراثي مخطوط', 'classic'],
  ['فاتح فاتحه ابيض مشرق ناعم', 'light'],
  ['داكن مظلم مظلمه اسود سوداء قاتم', 'dark'],
  ['مغامره مغامرات رحله سفر استكشاف طريق', 'adventure'],
  ['اثار اطلال اثري خراب دمار مدمر', 'ruins history'],
  ['نمط انماط زخرفه زخارف هندسي', 'pattern'],
].map(([w, t]) => [w.split(' '), t.split(' ')]);
const GEN_PHRASES = [
  [/(ال)?ذكاء (ال)?اصطناعي/, 'tech scifi research'],
  [/(ال)?خيال (ال)?علمي/, 'scifi'],
  [/منتصف (ال)?ليل/, 'night'],
  [/تطوير (ال)?ذات/, 'selfdev'],
].map(([p, t]) => [p, t.split(' ')]);

const genNorm = (s) =>
  String(s || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
const GEN_SUFFIX = ['', 'ه', 'ي', 'يه', 'ات', 'ين', 'ون', 'ها'];

/** صيغ الكلمة بعد حذف السوابق الشائعة */
function genForms(tok) {
  const out = new Set([tok]);
  for (const pre of ['وبال', 'وال', 'بال', 'فال', 'كال', 'لل', 'ال']) if (tok.startsWith(pre) && tok.length - pre.length >= 2) out.add(tok.slice(pre.length));
  for (const f of [...out]) if (/^[وبفلك]/.test(f) && f.length >= 4) out.add(f.slice(1));
  return out;
}

function stemMatch(form, stem) {
  // الجذور القصيرة تُطابق تماماً (مع لاحقة بسيطة) حتى لا تطابق "دين" كلمة "مدينة"
  if (stem.length <= 3) return GEN_SUFFIX.some((suf) => form === stem + suf);
  return form.startsWith(stem) && form.length - stem.length <= 3;
}

const SCENE_TAGS = {
  clothNavy: 'classic formal essay research religious minimal', clothBurgundy: 'classic formal luxury poetry history', clothGreen: 'classic formal history religious',
  leatherGilt: 'classic luxury history religious', ebru: 'classic poetry history essay', damask: 'classic luxury romance poetry', guilloche: 'formal light minimal research',
  certificate: 'formal classic light history', pinstripe: 'formal modern minimal selfdev', tweed: 'classic essay history adventure', mahogany: 'classic history luxury',
  moire: 'formal luxury calm minimal', laidPaper: 'formal light minimal essay calm', waxSeal: 'classic history light romance', acanthus: 'classic luxury poetry history',
  classicBands: 'classic light novel essay', navyGoldRule: 'formal classic minimal research', stoneEngraved: 'classic history ruins light',
  mountains: 'mountain dawn calm novel poetry', dunes: 'desert night history religious', city: 'city night modern crime novel',
  sea: 'sea storm adventure novel', forest: 'forest mystery horror', galaxy: 'space night scifi', mosques: 'mosque religious history dawn ramadan',
  oldcity: 'history night religious novel', marble: 'luxury minimal essay', goldMarble: 'luxury classic religious selfdev',
  wood: 'classic essay history', leather: 'classic history luxury', tiles: 'religious andalus pattern classic', hexagons: 'modern scifi research tech',
  watercolor: 'light calm poetry kids romance', mesh: 'modern light selfdev', abstractWaves: 'modern selfdev calm', velvet: 'luxury romance',
  library: 'classic essay history research', candle: 'poetry night calm religious sad', ruins: 'history ruins', oasis: 'desert history adventure',
  snowpeaks: 'snow mountain cold adventure', seaSunrise: 'sea dawn selfdev calm', rainyWindow: 'rain poetry sad city romance', goldenClouds: 'dawn calm religious poetry',
  foggyRoad: 'mystery horror sad', goldFoil: 'luxury selfdev', artDeco: 'luxury classic novel', smoke: 'modern mystery', papyrus: 'history classic',
  arabesque: 'religious andalus classic luxury', grainGradient: 'modern selfdev', stormSky: 'storm rain horror war', lanterns: 'religious night ramadan',
  aurora: 'night cold scifi calm snow', oldPaper: 'classic history essay light', bokeh: 'luxury night selfdev romance', caravan: 'desert history adventure',
  inkSplash: 'essay modern minimal light poetry', radar: 'security tech military', tacticalMap: 'security war military', camoWood: 'military war',
  camoDesert: 'military war desert', camoDigital: 'military war', hud: 'security scifi tech', dossier: 'security crime mystery', fingerprint: 'crime research security',
  nightVision: 'security night military', cyber: 'security tech scifi', circuit: 'research tech scifi', evidenceBoard: 'crime mystery research',
  battlefield: 'war fire history military', dna: 'research science', network: 'research tech scifi', blueprint: 'research engineering',
  satellite: 'security military', underwater: 'sea calm mystery adventure', volcano: 'fire horror', lighthouse: 'sea storm night novel',
  loneTree: 'sad poetry night calm', cave: 'mystery adventure', earthSpace: 'space scifi research', moonLake: 'night calm poetry romance',
  skylineDawn: 'city modern selfdev', wheatField: 'dawn calm selfdev', blackHole: 'space scifi', autumnForest: 'autumn sad poetry forest',
  desertRoad: 'desert selfdev adventure', newspaper: 'press essay research light', journalPage: 'research academic light essay', typewriter: 'essay novel classic press',
  linedNotebook: 'essay kids light academic', chalkboard: 'research academic science kids', openBook: 'essay classic novel religious academic', quill: 'poetry classic essay history',
  graphPaper: 'research academic science light', deskTop: 'research academic essay', metalType: 'press essay classic', magazineCollage: 'press modern essay',
  manuscript: 'religious history classic', graduation: 'academic research selfdev', researchLab: 'research science tech', damascusAlley: 'history night classic city religious', pyramids: 'history desert night ruins',
  waterfall: 'forest calm adventure', beachSunset: 'sea dawn calm romance', mountainLake: 'mountain calm light selfdev', neonCity: 'city night scifi tech crime',
  canyon: 'desert adventure mountain', starTrails: 'night space calm', castle: 'history mountain novel', sandstorm: 'desert storm adventure war',
  warplanes: 'war military', tanks: 'war military desert', barbedWire: 'war security military', terminal: 'tech security scifi', searchlights: 'war security night',
  scope: 'security military', marbleWhite: 'luxury light minimal essay', concreteWall: 'modern minimal security', goldBrush: 'luxury modern',
  paperLayers: 'sea calm modern', fluid: 'modern romance', pMashrabiya: 'pattern religious history', pGirih: 'pattern religious luxury',
  pWaves: 'pattern modern', pArches: 'pattern modern religious light', pChevron: 'pattern modern', pParquet: 'pattern classic', pTerrazzo: 'pattern modern light',
  pHalftone: 'pattern modern', pStripes: 'pattern modern classic', pPolka: 'pattern kids fun', pZellige: 'pattern andalus religious light',
  pKufi: 'pattern religious', pScales: 'pattern calm', pLowPoly: 'pattern modern scifi', pPlaid: 'pattern classic', pMemphis: 'pattern kids fun light',
};

const GEN_TITLE_FONTS = {
  luxury: ['Aref Ruqaa', 'Amiri', 'El Messiri', 'Reem Kufi', 'Markazi Text', 'Scheherazade New'],
  classic: ['Amiri', 'Markazi Text', 'El Messiri', 'Aref Ruqaa', 'Scheherazade New'],
  religious: ['Amiri', 'Aref Ruqaa', 'Scheherazade New', 'Reem Kufi', 'Noto Nastaliq Urdu', 'Ruwudu', 'Qahiri'],
  history: ['Reem Kufi', 'Aref Ruqaa', 'El Messiri', 'Kufam', 'Markazi Text'],
  horror: ['Blaka', 'Blaka Ink', 'Lalezar', 'Rakkas', 'Jomhuria'],
  mystery: ['Lalezar', 'Changa', 'Noto Kufi Arabic', 'Zain', 'Blaka'],
  security: ['Changa', 'Cairo', 'Noto Kufi Arabic', 'Zain', 'Alexandria', 'Lalezar'],
  war: ['Lalezar', 'Changa', 'Blaka', 'Noto Kufi Arabic', 'Kufam'],
  scifi: ['Handjet', 'Changa', 'Alexandria', 'Readex Pro', 'Vazirmatn', 'Rubik'],
  research: ['Alexandria', 'Readex Pro', 'IBM Plex Sans Arabic', 'Vazirmatn', 'Noto Sans Arabic'],
  modern: ['Cairo', 'Tajawal', 'Alexandria', 'Zain', 'Beiruti', 'Almarai', 'Noto Sans Arabic', 'Rubik'],
  poetry: ['Aref Ruqaa Ink', 'Gulzar', 'Noto Nastaliq Urdu', 'Ruwudu', 'Amiri', 'Lateef'],
  kids: ['Marhey', 'Lemonada', 'Playpen Sans Arabic', 'Baloo Bhaijaan 2', 'Reem Kufi Fun'],
  essay: ['Amiri', 'Markazi Text', 'Noto Naskh Arabic', 'IBM Plex Sans Arabic', 'Readex Pro'],
};

const GEN_EFFECTS = {
  luxury: ['gold', 'goldFoil', 'silver', 'embossed'],
  religious: ['gold', 'goldFoil', 'embossed', 'cinematic'],
  history: ['bronze', 'gold', 'extrude', 'engraved'],
  horror: ['blood', 'cinematic', 'glitch', 'engraved'],
  fire: ['fire', 'bronze', 'cinematic'],
  war: ['fire', 'bronze', 'chrome', 'embossed'],
  mystery: ['cinematic', 'none', 'glitch'],
  security: ['chrome', 'embossed', 'none', 'glitch'],
  scifi: ['neon', 'chrome', 'glow', 'glass'],
  research: ['glass', 'cinematic', 'none', 'chrome'],
  poetry: ['cinematic', 'glow', 'none'],
  modern: ['none', 'longShadow', 'gradient', 'cinematic'],
  kids: ['retro', 'none', 'longShadow'],
  essay: ['none', 'cinematic', 'embossed'],
};
const GEN_FRAMES = {
  luxury: ['gold', 'double', 'deco'], classic: ['double', 'gold', 'line'], religious: ['islamic', 'gold', 'double'],
  andalus: ['islamic'], security: ['tactical', 'classified', 'corners'], war: ['hazard', 'tactical'], crime: ['classified'],
  modern: ['line', 'corners', 'inset'], scifi: ['tactical', 'corners'], research: ['line', 'double', 'corners'], essay: ['line', 'film'], novel: ['line', 'corners', 'film'],
};
const GEN_GLOW = { horror: '#ff2a2a', scifi: '#4fd8ff', tech: '#3affb0', space: '#7aa8ff', fire: '#ff8a2a', romance: '#ff7ab0', calm: '#ffd890' };
const GEN_CATEGORY = [
  ['horror', 'horror'], ['security', 'security'], ['war', 'security'], ['research', 'research'], ['scifi', 'research'], ['religious', 'religious'],
  ['history', 'history'], ['selfdev', 'selfdev'], ['kids', 'kids'], ['essay', 'essay'], ['poetry', 'poetry'], ['novel', 'novel'],
];
const GEN_EXAMPLES = [
  'رواية رعب في غابة مظلمة',
  'كتاب فقه بطابع أندلسي فاخر',
  'تاريخ الدولة العثمانية',
  'تطوير الذات والنجاح بأسلوب عصري',
  'ديوان شعر حزين في الليل',
  'كتاب استخبارات وعمليات سرية',
  'بحث علمي عن الذكاء الاصطناعي',
  'قصص أطفال مرحة',
  'مغامرة في الصحراء',
  'رواية بوليسية في المدينة',
];

function genTags(text) {
  const t = genNorm(text);
  const tags = new Set();
  for (const [re, add] of GEN_PHRASES) if (re.test(t)) add.forEach((x) => tags.add(x));
  const forms = t.split(/[^\u0621-\u064A]+/).filter(Boolean).flatMap((tok) => [...genForms(tok)]);
  for (const [stems, add] of GEN_WORDS) if (stems.some((st) => forms.some((f) => stemMatch(f, st)))) add.forEach((x) => tags.add(x));
  return tags;
}

// ── تحليل الخلفية: سطوع وازدحام كل منطقة (أعلى / وسط / أسفل) ──
const sceneStatsCache = new Map();
function sceneStats(id) {
  if (sceneStatsCache.has(id)) return sceneStatsCache.get(id);
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 60;
  drawScenePreview(c, id);
  const d = c.getContext('2d').getImageData(0, 0, 40, 60).data;
  const band = (y0, y1) => {
    let sum = 0, sum2 = 0, n = 0, edges = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < 40; x++) {
      const i = (y * 40 + x) * 4;
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += l; sum2 += l * l; n++;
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
    if (mx === r) hue = ((g - b) / (mx - mn)) * 60;
    else if (mx === g) hue = (2 + (b - r) / (mx - mn)) * 60;
    else hue = (4 + (r - g) / (mx - mn)) * 60;
    if (hue < 0) hue += 360;
  }
  return { lum, hue, sat: mx ? (mx - mn) / mx : 0, light: (() => { const c = hexToRgb(p.colors[0]); return (c.r + c.g + c.b) / 765 > 0.55; })() };
}

const GEN_SETTING = new Set(['desert', 'sea', 'city', 'forest', 'mountain', 'snow', 'night', 'dawn', 'rain', 'storm', 'fire', 'autumn', 'space', 'mosque', 'ramadan', 'andalus', 'ruins']);
const GEN_WEAK = new Set(['novel', 'modern', 'calm', 'classic', 'minimal']);
const WARM_TAGS = ['desert', 'fire', 'autumn', 'dawn', 'history', 'luxury', 'war'];
const COLD_TAGS = ['sea', 'snow', 'night', 'space', 'scifi', 'tech', 'research', 'security', 'calm'];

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

/** أول قائمة تطابق أحد الوسوم بترتيب الأولوية */
function poolFor(map, tags, fallback) {
  const hits = Object.keys(map).filter((k) => tags.has(k));
  if (!hits.length) return map[fallback] || [];
  return [...new Set(hits.flatMap((k) => map[k]))];
}

function fontExists(f) {
  return ARABIC_FONTS.some((x) => x.family === f);
}

/**
 * يولّد عدداً من القوالب المتنوعة حسب الوصف
 * @returns {Array} قوالب بنفس صيغة TEMPLATES
 */
function generateTemplates(description, { count = 6, seed = Date.now(), sample = '', avoid = [] } = {}) {
  const r = sceneRng(seed);
  const descTags = genTags(description);
  const tags = descTags.size ? descTags : genTags(sample);
  const hasTags = tags.size > 0;
  const wantLight = tags.has('light') && !tags.has('dark');
  const used = new Set(avoid);
  const usedFonts = new Set();
  const out = [];

  const sceneScore = (sc) => {
    const st = (SCENE_TAGS[sc.id] || '').split(' ');
    let hits = 0;
    st.forEach((t) => {
      if (tags.has(t)) hits += GEN_SETTING.has(t) ? 2 : t === 'light' || t === 'dark' ? 0 : GEN_WEAK.has(t) ? 0.5 : 1;
    });
    let s = hasTags ? (hits ? Math.pow(1 + hits * 3, 1.5) : 0.04) : 1;
    if (!tags.has('pattern') && st.includes('pattern') && hits < 2) s *= 0.35;
    if (tags.has('light')) s *= sceneStats(sc.id).lum > 0.5 ? 2 : 0.5;
    if (tags.has('dark')) s *= sceneStats(sc.id).lum < 0.35 ? 1.6 : 0.6;
    if (used.has(sc.id)) s *= 0.05;
    return s;
  };

  for (let n = 0; n < count; n++) {
    // ١) الخلفية: مشهد مرسوم في الغالب، وأحياناً نمط لوني فقط مع طبقات
    const usePalette = !tags.has('pattern') && r() < (hasTags ? 0.18 : 0.3);
    const scene = usePalette ? null : pickWeighted(SCENES, sceneScore, r);
    if (scene) used.add(scene.id);
    const sTags = scene ? new Set((SCENE_TAGS[scene.id] || '').split(' ')) : new Set();
    const all = new Set([...tags, ...sTags]);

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
      if (all.has('horror') && (t.hue < 15 || t.hue > 340) && t.sat > 0.4) w += 3;
      if ((all.has('religious') || all.has('andalus')) && t.hue > 90 && t.hue < 180) w += 2;
      if (all.has('tech') && t.hue > 100 && t.hue < 190) w += 2;
      return w;
    }, r);

    // ٢) منطقة العنوان: الأهدأ في الخلفية، مع شيء من التنوع
    const stats = scene ? sceneStats(scene.id) : null;
    const dim = scene ? (all.has('light') ? 0 : 0.05 + r() * 0.2) : 0;
    const bands = ['top', 'center', 'bottom'];
    let zone;
    if (stats) {
      const ranked = [...bands].sort((a, b) => stats[a].busy - stats[b].busy);
      zone = r() < 0.65 ? ranked[0] : ranked[1];
    } else zone = pickWeighted(bands, (b) => (b === 'top' ? 3 : b === 'center' ? 2 : 1), r);
    const area = stats ? stats[zone] : { lum: paletteTone(palette).light ? 0.8 : 0.15, busy: 0.02 };
    const areaLum = area.lum * (1 - dim);
    const darkText = areaLum > 0.55;
    const busy = area.busy > 0.11;

    // ٣) الخطوط: عنوان حسب المزاج، وفرعي متناسق معه
    let titlePool = poolFor(GEN_TITLE_FONTS, all, 'modern').filter(fontExists);
    const fresh = titlePool.filter((f) => !usedFonts.has(f));
    const titleFont = pickOne(fresh.length ? fresh : titlePool, r);
    usedFonts.add(titleFont);
    const cat = getFontMeta(titleFont)?.category;
    const subPool = cat === 'calligraphy' || cat === 'naskh' ? ['Amiri', 'Tajawal', 'Noto Naskh Arabic', 'Markazi Text'] : cat === 'hand' ? ['Tajawal', 'Playpen Sans Arabic', 'Almarai'] : ['Tajawal', 'Readex Pro', 'IBM Plex Sans Arabic', 'Almarai', 'Noto Sans Arabic'];
    const subFont = pickOne(subPool.filter(fontExists), r);

    // ٤) اللون والمؤثر
    const lightCols = ['#fff6e6', '#f6e6c8', '#ffffff', '#f0dfb5', '#eaf2ff'];
    const darkCols = ['#1a1206', '#14202a', '#2a0f0a', '#111111', '#1a2a3a'];
    let color = darkText ? pickOne(darkCols, r) : pickOne(lightCols, r);
    let effects = poolFor(GEN_EFFECTS, all, 'modern');
    if (darkText) effects = ['none', 'none', 'extrude', 'embossed', 'retro'];
    const effect = pickOne(effects, r);
    const glowColor = Object.keys(GEN_GLOW).find((k) => all.has(k)) ? GEN_GLOW[Object.keys(GEN_GLOW).find((k) => all.has(k))] : '#ffd890';
    if (effect === 'neon') color = '#ffffff';
    const accent = palette.colors[1];

    // ٥) الحجم والموضع
    const len = String(sample || 'العنوان').replace(/\s+/g, ' ').trim().length;
    const fontScale = cat === 'calligraphy' || cat === 'naskh' ? 1.15 : 1;
    const size = Math.round(Math.max(110, Math.min(175, 190 - len * 3)) * fontScale);
    const y = zone === 'top' ? 110 + Math.round(r() * 60) : zone === 'center' ? 520 + Math.round(r() * 80) : 980 + Math.round(r() * 60);

    const title = { font: titleFont, weight: closestWeight(titleFont, 900), size, color, effect, y, shadow: !darkText, letterSpacing: 0 };
    if (effect === 'glow' || effect === 'neon') title.glowColor = glowColor;
    if (effect === 'extrude' || effect === 'retro' || effect === 'gradient') title.color2 = darkText ? '#c9a04a' : accent;

    // شكل خلف العنوان إذا كانت المنطقة مزدحمة، أو أحياناً للزينة
    if (busy || r() < 0.22) {
      const opts = darkText ? ['box', 'plaque', 'torn'] : busy ? ['fade', 'glass', 'bars', 'plaque'] : ['ornament', 'corners', 'ribbon', 'frame', 'plaque', 'fade'];
      const bg = pickOne(opts, r);
      const base = darkText ? '#f4ecdc' : scene ? '#0b0a09' : palette.colors[2];
      Object.assign(title, { bg, bgColor: bg === 'ribbon' ? accent : base, bgStroke: darkText ? '#1a1206' : '#d4af6a', bgOpacity: bg === 'glass' ? 0.6 : 0.88, bgPadding: 26, bgRadius: 6 });
    } else if (area.busy > 0.08) {
      Object.assign(title, { ring: true, ringStyle: 'soft', ringColor: darkText ? '#ffffff' : '#000000', ringWidth: 6 });
    }

    const subtitle = { font: subFont, weight: 400, size: 42, color: darkText ? '#1a1206' : '#e8dcc4', y: zone === 'bottom' ? 1365 : 1340, shadow: !darkText };

    // ٦) الطبقات والإطار
    const layers = {};
    if (r() < 0.75) layers.grain = +(0.12 + r() * 0.15).toFixed(2);
    if (!darkText && r() < 0.5) layers.vignette = 0.4;
    const L = (tag, id, v) => {
      if (all.has(tag) && r() < 0.75) layers[id] = v;
    };
    L('rain', 'rain', 0.35); L('snow', 'snow', 0.45); L('fire', 'embers', 0.4); L('war', 'embers', 0.3); L('desert', 'dust', 0.35);
    L('night', 'stars', 0.3); L('space', 'stars', 0.35); L('horror', 'scratches', 0.25); L('horror', 'groundfog', 0.35); L('mystery', 'smoke', 0.3);
    L('luxury', 'sparkles', 0.25); L('dawn', 'flare', 0.3); L('scifi', 'scanlines', 0.15);
    if (!scene) {
      const tex = all.has('classic') || all.has('history') ? 'oldpaper' : all.has('religious') ? 'islamic' : all.has('security') || all.has('war') ? 'topo' : all.has('horror') ? 'grunge' : all.has('luxury') ? 'bokeh' : all.has('modern') ? 'halftone' : 'rays';
      layers[tex] = 0.35;
    }
    let frame;
    const framePool = poolFor(GEN_FRAMES, all, '');
    if (framePool.length && r() < 0.35) frame = { style: pickOne(framePool, r), color: darkText ? '#1a1206' : pickOne(['#d4af6a', color, '#e8dcc4'], r), color2: '#111111', width: 4, margin: 34, opacity: 0.9 };
    if (frame && (frame.style === 'hazard')) frame.color = '#e8c21a';
    if (frame && frame.style === 'classified') Object.assign(frame, { color: '#b31414', color2: '#f5efe2', margin: 0 });
    if (frame && frame.style === 'film') Object.assign(frame, { color: '#efe6d4', color2: '#0d0b0a', margin: 0 });

    const category = (GEN_CATEGORY.find(([t]) => all.has(t)) || [null, 'novel'])[1];
    out.push({
      id: `gen-${seed}-${n}`,
      category,
      name: scene ? scene.label : palette.name,
      sample: sample || 'العنوان',
      paletteId: palette.id,
      background: scene ? { scene: scene.id, dim: +dim.toFixed(2) } : undefined,
      title,
      subtitle,
      layers,
      frame,
      textAboveLayers: true,
      generated: true,
    });
  }
  return out;
}

// ── قوالبي: تُحفظ في الجهاز ──
const MY_TPL_KEY = 'cover.myTemplates';
function loadMyTemplates() {
  try {
    const v = JSON.parse(localStorage.getItem(MY_TPL_KEY) || '[]');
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

/** يحوّل التصميم الحالي إلى قالب (الصور المرفوعة لا تُحفظ فيه، فقط الخلفيات الجاهزة) */
function templateFromDoc(doc, name) {
  const style = (t, keepText) => {
    if (!t) return undefined;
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
    category: 'mine',
    name: name || 'قالبي',
    sample: String(doc.texts.title?.text || 'العنوان'),
    paletteId: doc.paletteId,
    customPalette: doc.paletteId === 'custom' ? doc.customPalette : undefined,
    background: bg?.scene ? { scene: bg.scene, dim: bg.dim, paletteMix: bg.paletteMix, blend: bg.blend, hue: bg.hue, sat: bg.sat, bright: bg.bright } : undefined,
    title: style(doc.texts.title),
    subtitle: style(doc.texts.subtitle),
    layers,
    frame: doc.frame && doc.frame.style && doc.frame.style !== 'none' ? { ...doc.frame, fromTemplate: undefined } : undefined,
    shapes: (doc.shapes || []).map(({ id, fromTemplate, ...s }) => s),
    textAboveLayers: !!doc.textAboveLayers,
    grade: doc.grade?.preset && doc.grade.preset !== 'none' ? doc.grade.preset : undefined,
    gradeAmount: doc.grade?.amount,
  };
  ['tag', 'publisher', 'date'].forEach((k) => {
    if (doc.texts[k]?.visible) tpl[k] = style(doc.texts[k], true);
  });
  return tpl;
}

// ===== components/Carousel.jsx =====
/**
 * عرض دوّار أفقي: العنصر في الوسط هو المختار، وعلى جانبيه السابق والتالي.
 * السحب أفقياً أو الأسهم أو الضغط على عنصر جانبي ينقل إليه. التمرير العمودي للوحة لا يتأثر.
 * الاتجاه عربي: التالي على اليسار والسابق على اليمين.
 */
function Carousel({ items, index, onIndex, renderItem, getKey, onActivate, cardWidth = 118, cardHeight = 177, caption }) {
  const n = items.length;
  const drag = useRef(null);
  const [dx, setDx] = useState(0);
  if (!n) return null;
  const i0 = ((index % n) + n) % n;
  const go = (d) => onIndex((((i0 + d) % n) + n) % n, d);
  const offsets = n >= 5 ? [-2, -1, 0, 1, 2] : n === 4 ? [-1, 0, 1, 2] : n === 3 ? [-1, 0, 1] : n === 2 ? [0, 1] : [0];
  const step = cardWidth * 0.78;

  const onDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, moved: false };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x, my = e.clientY - d.y;
    if (!d.on) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { drag.current = null; return; }
      if (Math.abs(mx) < 8) return;
      d.on = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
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
      go(moved > 0 ? steps : -steps); // السحب يميناً يُظهر التالي القادم من اليسار
    }
    // نمنع النقرة التي تلي السحب
    const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
  };

  return (
    <div className="select-none">
      <div
        className="relative overflow-hidden"
        style={{ height: cardHeight + 14, touchAction: 'pan-y', perspective: '900px' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => { drag.current = null; setDx(0); }}
      >
        {offsets.map((d) => {
          const i = (((i0 + d) % n) + n) % n;
          const item = items[i];
          const a = Math.abs(d);
          const shift = -d * step + dx;
          const scale = d === 0 ? 1 : a === 1 ? 0.8 : 0.66;
          return (
            <div
              key={getKey(item)}
              role="button"
              tabIndex={-1}
              onClick={() => (d === 0 ? onActivate?.(item, i) : go(d))}
              className="absolute cursor-pointer overflow-hidden rounded-xl border bg-ink-900"
              style={{
                width: cardWidth,
                height: cardHeight,
                top: 6,
                left: '50%',
                marginLeft: -cardWidth / 2,
                transform: `translateX(${shift}px) scale(${scale}) rotateY(${d * 22}deg)`,
                opacity: a === 0 ? 1 : a === 1 ? 0.72 : 0.3,
                zIndex: 10 - a,
                transition: dx ? 'none' : 'transform .32s cubic-bezier(.2,.8,.2,1), opacity .32s',
                borderColor: d === 0 ? '#d4af6a' : 'rgba(255,255,255,.1)',
                boxShadow: d === 0 ? '0 10px 30px rgba(0,0,0,.55), 0 0 0 2px rgba(212,175,106,.25)' : 'none',
              }}
            >
              {renderItem(item, d === 0)}
            </div>
          );
        })}
        {n > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="السابق" style={{ right: 0, zIndex: 20 }} className="absolute top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-ink-950 text-stone-200">›</button>
            <button type="button" onClick={() => go(1)} aria-label="التالي" style={{ left: 0, zIndex: 20 }} className="absolute top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-ink-950 text-stone-200">‹</button>
          </>
        )}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[11.5px]">
        <span className="min-w-0 truncate text-stone-200">{caption ? caption(items[i0], i0) : ''}</span>
        <span className="shrink-0 tabular-nums text-stone-500" dir="ltr">{i0 + 1} / {n}</span>
      </div>
    </div>
  );
}

/** شريط اختيار أفقي بسيط (للتصنيفات) */
function ChipStrip({ items, value, onChange }) {
  return (
    <div className="scroll-thin flex gap-1.5 overflow-x-auto pb-1">
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`shrink-0 rounded-full px-3 py-1 text-[12px] transition ${value === t.id ? 'bg-gold-400 font-bold text-ink-950' : 'border border-white/10 bg-ink-900 text-stone-400'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ===== components/tabs/TemplatesTab.jsx =====








const GOLD_CSS = 'linear-gradient(180deg,#fff4c8 0%,#e6c46a 30%,#9c7426 50%,#f2d47c 62%,#b8892f 85%,#76531a 100%)';

/** خلفية المشهد داخل بطاقة القالب */
function TplScene({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) drawScenePreview(ref.current, id);
  }, [id]);
  return <canvas ref={ref} width={90} height={135} className="pointer-events-none absolute inset-0 h-full w-full" />;
}

function bgStyle(t) {
  switch (t.bg) {
    case 'bars':
    case 'box':
      return { background: t.bgColor, padding: '1px 6px', borderRadius: t.bgRadius || 0, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' };
    case 'plaque':
      return { background: t.bgColor, padding: '2px 10px', borderRadius: 6, border: `1px solid ${t.bgStroke}` };
    case 'pill':
      return { border: `1px solid ${t.bgStroke}`, padding: '1px 10px', borderRadius: 999 };
    case 'halo':
      return { textShadow: `0 0 14px ${t.bgColor}` };
    default:
      return {};
  }
}

function titleStyle(t) {
  const base = { fontFamily: `"${t.font}"`, fontWeight: t.weight, lineHeight: 1.25 };
  switch (t.effect) {
    case 'gold':
      return { ...base, backgroundImage: GOLD_CSS, WebkitBackgroundClip: 'text', color: 'transparent' };
    case 'gradient':
      return { ...base, backgroundImage: `linear-gradient(180deg,${t.color},${t.color2})`, WebkitBackgroundClip: 'text', color: 'transparent' };
    case 'glow':
      return { ...base, color: t.color, textShadow: `0 0 10px ${t.glowColor}, 0 0 22px ${t.glowColor}` };
    case 'outline':
      return { ...base, color: t.color, WebkitTextStroke: `${Math.max(1, t.strokeWidth / 5)}px ${t.strokeColor}`, paintOrder: 'stroke fill' };
    case 'engraved':
      return { ...base, color: t.color, textShadow: '0 1px 0 rgba(255,255,255,.3), 0 -1px 1px rgba(0,0,0,.8)' };
    default:
      return { ...base, color: t.color, textShadow: '0 2px 8px rgba(0,0,0,.8)' };
  }
}

/** بطاقة قالب: خلفية + عنوان بخطه ومؤثره التقريبي */
function TemplateCard({ tpl, active, onApply }) {
  const palette = tpl.customPalette ? tpl.customPalette : getPalette(tpl.paletteId);
  const category = tpl.category === 'mine' ? 'قوالبي' : TEMPLATE_CATEGORIES.find((c) => c.id === tpl.category)?.label;
  const sample = String(tpl.sample || 'العنوان');
  return (
    <button
      type="button"
      onClick={() => onApply(tpl)}
      className={`group w-full overflow-hidden rounded-xl border text-right transition ${
        active ? 'border-gold-400 ring-2 ring-gold-400/30' : 'border-white/10 hover:border-gold-500/50'
      }`}
    >
      <div
        className="relative flex aspect-[2/3] flex-col items-center justify-between overflow-hidden px-2 py-4 text-center"
        style={{ background: paletteToCss(palette), boxShadow: 'inset 0 0 50px rgba(0,0,0,.6)' }}
      >
        {tpl.background?.scene && <TplScene id={tpl.background.scene} />}
        {tpl.background?.scene && tpl.background.dim > 0 && <div className="pointer-events-none absolute inset-0" style={{ background: `rgba(0,0,0,${tpl.background.dim})` }} />}
        {tpl.layers?.frame && <div className="pointer-events-none absolute inset-2 rounded-sm border border-gold-400/60" />}
        {tpl.layers?.thinframe && <div className="pointer-events-none absolute inset-2 border border-white/50" />}
        {tpl.frame && tpl.frame.style !== 'none' && <div className="pointer-events-none absolute inset-2" style={{ border: `1px solid ${tpl.frame.color}` }} />}
        {tpl.layers?.torn && <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 0 5px #0a0908, inset 0 0 18px 8px rgba(0,0,0,.9)' }} />}
        {tpl.imageStyle?.backdrop?.shape === 'mihrab' && (
          <div className="pointer-events-none absolute bottom-0 left-1/2 h-[55%] w-[55%] -translate-x-1/2 rounded-t-[50%] opacity-80" style={{ background: `linear-gradient(${tpl.imageStyle.backdrop.color}, transparent)` }} />
        )}
        {tpl.tag?.visible && (
          <div className="absolute right-2 top-2 bg-stone-300 px-1.5 text-[8px] font-bold text-stone-900">{tpl.tag.text || 'مقال'}</div>
        )}
        <div
          className="relative z-10 whitespace-pre-line text-[20px]"
          style={{ marginTop: tpl.generated ? `${Math.max(0, Math.min(62, ((tpl.title.y || 0) / 1500) * 100 - 8))}%` : 0 }}
        >
          <span style={{ ...titleStyle({ color: '#fff', color2: '#fff', glowColor: '#fff', strokeColor: '#000', strokeWidth: 5, ...tpl.title }), ...bgStyle(tpl.title) }}>
            {tpl.title.secondColor ? (
              <>
                {sample.split('\n')[0]}
                {'\n'}
                <span style={{ color: tpl.title.secondColor }}>{sample.split('\n')[1]}</span>
              </>
            ) : (
              sample
            )}
          </span>
        </div>
        <div className="relative z-10 text-[9px] opacity-80" style={{ fontFamily: `"${tpl.subtitle.font}"`, color: tpl.subtitle.color }}>
          اسم المؤلف
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 bg-ink-900 px-2.5 py-2">
        <span className="truncate text-[12px] text-stone-200">{tpl.name}</span>
        <span className="shrink-0 text-[10px] text-stone-500">{category}</span>
      </div>
    </button>
  );
}

function useTemplateFonts(list) {
  const [, setTick] = useState(0);
  const key = list.map((t) => `${t.title?.font}|${t.subtitle?.font}`).join(',');
  useEffect(() => {
    let alive = true;
    const fonts = new Set(list.flatMap((t) => [t.title?.font, t.subtitle?.font]).filter(Boolean));
    fonts.forEach((f) => loadGoogleFont(f).then(() => alive && setTick((n) => n + 1)).catch(() => {}));
    return () => {
      alive = false;
    };
  }, [key]);
}

/** مولّد القوالب حسب الوصف */
function TemplateGenerator({ onApplyTemplate, activeTemplateId, sample, onSave }) {
  const [desc, setDesc] = useState('');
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

  return (
    <Section title="مولّد القوالب" hint="اكتب وصفاً لكتابك بكلماتك، ويركّب لك المولّد قوالب جديدة من الخلفيات والخطوط والمؤثرات. كل ضغطة تعطي اقتراحات مختلفة.">
      <textarea
        rows={2}
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        placeholder="مثال: رواية رعب في غابة مظلمة، أو كتاب فقه بطابع أندلسي فاخر"
        className="w-full resize-none rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-base leading-relaxed text-stone-100 outline-none transition focus:border-gold-500/60"
      />
      <div className="flex flex-wrap gap-1.5">
        {GEN_EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setDesc(ex)}
            className="rounded-full border border-white/10 bg-ink-900 px-2.5 py-1 text-[11px] text-stone-400 transition hover:text-stone-200"
          >
            {ex}
          </button>
        ))}
      </div>
      {desc.trim() && (
        <p className="text-[11px] text-stone-500">
          {tags.size ? `فهم المولّد ${tags.size} صفات من وصفك.` : 'لم يتعرّف المولّد على كلمات وصفك، فسيقترح تصاميم متنوعة. جرّب كلمات مثل: رعب، تاريخ، فاخر، صحراء، ليل.'}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="primary" onClick={() => generate(false)}>
          ✦ ولّد القوالب
        </Button>
        <Button onClick={() => generate(true)} disabled={!results.length}>
          اقتراحات أخرى
        </Button>
      </div>
      {results.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {results.map((tpl) => (
            <div key={tpl.id} className="space-y-2">
              <TemplateCard tpl={tpl} active={activeTemplateId === tpl.id} onApply={onApplyTemplate} />
              <button
                type="button"
                disabled={!!saved[tpl.id]}
                onClick={() => {
                  if (onSave({ ...tpl, id: `my-${Date.now()}`, category: 'mine', generated: true, name: desc.trim().slice(0, 30) || tpl.name })) setSaved((m) => ({ ...m, [tpl.id]: true }));
                }}
                className="w-full rounded-lg border border-white/10 bg-ink-900 py-1.5 text-[11.5px] text-stone-300 transition hover:text-gold-200 disabled:opacity-50"
              >
                {saved[tpl.id] ? 'حُفظ في قوالبي' : 'احفظ في قوالبي'}
              </button>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function TemplatesTab({ onApplyTemplate, activeTemplateId, sample = '', getDoc, onNotify }) {
  const [cat, setCat] = useState('all');
  const [mine, setMine] = useState(loadMyTemplates);
  const saveMine = (tpl) => {
    const next = [tpl, ...mine];
    if (!storeMyTemplates(next)) {
      onNotify?.('تعذّر الحفظ: مساحة التخزين في الجهاز ممتلئة', 'error');
      return false;
    }
    setMine(next);
    onNotify?.('حُفظ القالب في «قوالبي»');
    return true;
  };
  const removeMine = (id) => {
    const next = mine.filter((t) => t.id !== id);
    storeMyTemplates(next);
    setMine(next);
  };
  const withSample = (t) => ({ ...t, sample: t.category === 'mine' && sample ? sample : t.sample });
  const list = cat === 'mine' ? mine.map(withSample) : cat === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.category === cat);
  useTemplateFonts(list);
  const cats = [...(mine.length ? [{ id: 'mine', label: `قوالبي (${mine.length})` }] : []), ...TEMPLATE_CATEGORIES];

  return (
    <>
      <TemplateGenerator onApplyTemplate={onApplyTemplate} activeTemplateId={activeTemplateId} sample={sample} onSave={saveMine} />

      <Section title="القوالب الجاهزة" hint="نقرة واحدة تضبط الخطوط والألوان والطبقات — نصوصك وصورك تبقى كما هي، ويمكنك التراجع بزر ↶">
        {getDoc && (
          <Button onClick={() => saveMine(templateFromDoc(getDoc(), (getDoc().texts.title?.text || 'قالبي').split('\n')[0].slice(0, 30)))} className="w-full">
            ＋ احفظ تصميمي الحالي كقالب
          </Button>
        )}
        <div className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`rounded-full px-3 py-1 text-[12px] transition ${
                cat === c.id ? 'bg-gold-400 font-bold text-ink-950' : 'border border-white/10 bg-ink-900 text-stone-400 hover:text-stone-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        {cat === 'mine' && <p className="text-[11px] text-stone-500">القوالب المحفوظة تبقى في هذا الجهاز. الصور المرفوعة لا تُحفظ داخل القالب، بل الخلفيات الجاهزة والأنماط فقط.</p>}

        <div className="grid grid-cols-2 gap-3">
          {list.map((tpl) => (
            <div key={tpl.id} className="space-y-2">
              <TemplateCard tpl={tpl} active={activeTemplateId === tpl.id} onApply={onApplyTemplate} />
              {cat === 'mine' && (
                <button
                  type="button"
                  onClick={() => removeMine(tpl.id)}
                  className="w-full rounded-lg border border-red-900/50 bg-red-950/30 py-1.5 text-[11.5px] text-red-300"
                >
                  حذف من قوالبي
                </button>
              )}
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

// ===== components/tabs/TypographyTab.jsx =====










const TEXT_SLOTS = [
  { id: 'title', label: 'عنوان الكتاب', hint: 'خط زخرفي فخم: عارف رقعة، أميري، ريم كوفي' },
  { id: 'subtitle', label: 'النص الفرعي / المؤلف', hint: 'خط حديث: تجوال، القاهرة، المراعي' },
  { id: 'tag', label: 'وسم صغير', hint: 'مثل: مقال، رواية، الجزء الأول — يوضع في زاوية الغلاف' },
  { id: 'publisher', label: 'دار النشر', hint: 'أسفل الغلاف — يمكن إضافة سطر لاتيني متباعد الأحرف' },
  { id: 'date', label: 'التاريخ', hint: 'الشهر والسنة الهجرية — زاوية الغلاف السفلية' },
];

function ChipGroup({ items, value, onChange, cols = 3 }) {
  return (
    <div className={`grid gap-1.5 ${cols === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onChange(it.id)}
          className={`rounded-lg px-1.5 py-2 text-[11.5px] transition ${
            value === it.id ? 'bg-gold-400 font-bold text-ink-950' : 'bg-ink-800 text-stone-400 hover:text-stone-200'
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** معاينة حية لتأثير واحد بخط النص الحالي وألوانه */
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
      } catch (e) {}
    };
    draw();
    let alive = true;
    document.fonts?.load?.(`${t.weight || 700} 40px "${t.font}"`).then(() => alive && draw()).catch(() => {});
    return () => { alive = false; };
  }, [t.font, t.weight, t.color, t.color2, t.glowColor, t.strokeColor, t.strokeWidth, t.shadow, t.ring, t.ringColor, t.ringWidth, t.ring2, t.ring2Color, t.ring2Width, t.ringStyle, effect, sample]);
  return (
    <button
      type="button"
      onClick={() => onPick(effect)}
      className={`overflow-hidden rounded-xl border text-center transition ${active ? 'border-gold-400 ring-2 ring-gold-400/30' : 'border-white/10 hover:border-white/25'}`}
    >
      <canvas ref={ref} className="block h-16 w-full" style={{ background: 'radial-gradient(circle at 50% 40%, #2b2119, #0b0907)' }} />
      <span className={`block py-1 text-[11px] ${active ? 'bg-gold-400/15 text-gold-200' : 'bg-ink-900 text-stone-400'}`}>{label}</span>
    </button>
  );
}

function EffectGallery({ value, onPick }) {
  const current = TEXT_EFFECTS.find((e) => e.id === value.effect);
  const [group, setGroup] = useState(current?.group || 'metal');
  const sample = (String(value.text || 'العنوان').split(/\s+/)[0] || 'العنوان').slice(0, 9);
  return (
    <div className="space-y-2">
      <div className="scroll-thin flex gap-1.5 overflow-x-auto pb-0.5">
        {EFFECT_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGroup(g.id)}
            className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] ${group === g.id ? 'bg-gold-400 font-bold text-ink-950' : 'bg-ink-900 text-stone-400'}`}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {TEXT_EFFECTS.filter((e) => e.group === group).map((e) => (
          <EffectTile key={e.id} t={value} effect={e.id} label={e.label} active={value.effect === e.id} onPick={onPick} sample={sample} />
        ))}
      </div>
    </div>
  );
}

function TextBlockEditor({ slot, value, onChange, onSelect, open, onToggleOpen, focusSignal }) {
  const id = slot.id;
  const font = getFontMeta(value.font);
  const weightOptions = (font?.weights || [400]).map((w) => ({ value: String(w), label: WEIGHT_LABELS[w] || w }));
  const set = (patch) => onChange(id, patch);
  const visible = value.visible !== false;
  const boxRef = useRef(null);
  const textRef = useRef(null);

  // النقر المزدوج على النص في الغلاف ← افتح خصائصه وركّز على حقل الكتابة
  useEffect(() => {
    if (!focusSignal || !open) return;
    boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const t = setTimeout(() => {
      textRef.current?.focus();
      textRef.current?.select();
    }, 250);
    return () => clearTimeout(t);
  }, [focusSignal, open]);

  return (
    <section ref={boxRef} className={`scroll-mt-4 rounded-2xl border bg-ink-800/70 ${open ? 'border-gold-500/30' : 'border-white/5'}`}>
      <header className="flex items-center justify-between gap-2 p-3">
        <button type="button" onClick={onToggleOpen} className="flex min-w-0 flex-1 items-center gap-2 text-right">
          <span className={`text-[10px] text-stone-500 transition ${open ? 'rotate-90' : ''}`}>◀</span>
          <span className="min-w-0">
            <span className={`block text-[13px] font-bold ${visible ? 'text-gold-300' : 'text-stone-500'}`}>{slot.label}</span>
            <span className="block truncate text-[11px] text-stone-500">{value.text.replace(/\n/g, ' · ') || '—'}</span>
          </span>
        </button>
        <Toggle checked={visible} onChange={(v) => set({ visible: v })} small />
      </header>

      {open && (
        <div className="space-y-4 border-t border-white/5 p-4">
          <p className="text-[11px] text-stone-500">{slot.hint}</p>
          <TextAreaField
            inputRef={textRef}
            value={value.text}
            rows={id === 'title' || id === 'subtitle' ? 2 : 2}
            onChange={(text) => set({ text })}
            style={{ fontFamily: `"${value.font}"`, fontWeight: value.weight }}
          />
          {id === 'date' && (
            <Button onClick={() => set({ text: hijriNow() })} className="w-full text-[12px]">
              إدراج الشهر والسنة الهجرية الحالية
            </Button>
          )}

          <PropGroup id="t-font" icon="ع" title="الخط والحجم" defaultOpen summary={`${value.font} · ${value.size}px`}>
            <FontPicker
              value={value.font}
              sample={(value.text || 'أبجد').split('\n')[0].slice(0, 12) || 'أبجد'}
              onChange={(fontName) => set({ font: fontName, weight: closestWeight(fontName, value.weight) })}
            />
            <SelectField label="الوزن" value={String(value.weight)} options={weightOptions} onChange={(w) => set({ weight: Number(w) })} />
            <RangeField label="الحجم" min={12} max={260} value={value.size} onChange={(size) => set({ size })} format={(v) => `${v}px`} />
            <RangeField label="تباعد الأسطر" min={0.8} max={2.2} step={0.05} value={value.lineHeight} onChange={(lineHeight) => set({ lineHeight })} format={(v) => v.toFixed(2)} />
            <RangeField
              label="تباعد الأحرف (للاتيني فقط)"
              min={0}
              max={40}
              value={value.letterSpacing || 0}
              onChange={(letterSpacing) => set({ letterSpacing })}
            />
          </PropGroup>

          <PropGroup id="t-color" icon="◐" title="الألوان" defaultOpen summary={value.secondColor ? 'لونان' : value.color}>
            <ColorField label={value.effect === 'gradient' ? 'لون البداية' : 'اللون'} value={value.color} onChange={(color) => set({ color })} />
            <div className="flex items-center justify-between gap-3">
              <Toggle
                checked={!!value.secondColor}
                onChange={(on) => set({ secondColor: on ? '#5fb39a' : '' })}
                label="لون مختلف للسطر الثاني"
                small
              />
              {value.secondColor && (
                <input type="color" className="swatch" value={value.secondColor} onChange={(e) => set({ secondColor: e.target.value })} />
              )}
            </div>
          </PropGroup>

          <PropGroup id="t-box" icon="⬚" title="الصندوق والموضع" summary={`عرض ${value.width} · ${Math.round(value.rotation || 0)}°`}>
            <RangeField label="عرض صندوق النص" min={120} max={COVER_W} step={10} value={value.width} onChange={(width) => set({ width })} />
            <RangeField label="الموضع الأفقي" min={0} max={COVER_W} value={Math.round(value.x)} onChange={(x) => set({ x })} />
            <RangeField label="الموضع العمودي" min={0} max={COVER_H - 20} value={Math.round(value.y)} onChange={(y) => set({ y })} />
            <RangeField label="التدوير" min={-30} max={30} value={Math.round(value.rotation || 0)} onChange={(rotation) => set({ rotation })} format={(v) => `${v}°`} defaultValue={0} />
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => set({ x: COVER_W / 2, rotation: 0 })} className="text-[12px]">توسيط أفقي</Button>
              <Button onClick={() => onSelect(`text-${id}`)} className="text-[12px]">تحديد على الغلاف</Button>
            </div>
          </PropGroup>

          <PropGroup id="t-bg" icon="▭" title="شكل خلف النص" summary={TEXT_BACKGROUNDS.find((b) => b.id === (value.bg || 'none'))?.label}>
            <ChipGroup items={TEXT_BACKGROUNDS} value={value.bg || 'none'} onChange={(bg) => set({ bg })} cols={3} />
            {value.bg && value.bg !== 'none' && (
              <>
                <ColorField label="لون الشكل" value={value.bgColor} onChange={(bgColor) => set({ bgColor })} />
                {['pill', 'plaque', 'frame', 'corners', 'ornament', 'stamp', 'ribbon', 'arch'].includes(value.bg) && (
                  <ColorField label={value.bg === 'ribbon' ? 'لون الخيوط' : 'لون الإطار والزخرفة'} value={value.bgStroke} onChange={(bgStroke) => set({ bgStroke })} />
                )}
                <RangeField label="الشفافية" min={0.05} max={1} step={0.01} value={value.bgOpacity} onChange={(bgOpacity) => set({ bgOpacity })} format={(v) => `${Math.round(v * 100)}%`} />
                <RangeField label="الهامش" min={0} max={60} value={value.bgPadding} onChange={(bgPadding) => set({ bgPadding })} />
                {(value.bg === 'bars' || value.bg === 'box') && (
                  <RangeField label="استدارة الزوايا" min={0} max={40} value={value.bgRadius || 0} onChange={(bgRadius) => set({ bgRadius })} />
                )}
              </>
            )}
          </PropGroup>

          <PropGroup id="t-fx" icon="✦" title="التأثير والضوء" summary={`${TEXT_EFFECTS.find((e) => e.id === value.effect)?.label || 'بدون'}${value.shadow ? ' · ظل' : ''}`}>
            <EffectGallery value={value} onPick={(effect) => set({ effect })} />
            {value.effect === 'gradient' && <ColorField label="لون النهاية" value={value.color2} onChange={(color2) => set({ color2 })} />}
            {value.effect === 'retro' && <ColorField label="لون الظل الملوّن" value={value.color2} onChange={(color2) => set({ color2 })} />}
            {(value.effect === 'glow' || value.effect === 'neon') && (
              <ColorField label="لون التوهّج" value={value.glowColor} onChange={(glowColor) => set({ glowColor })} />
            )}
            {value.effect === 'extrude' && <ColorField label="لون العمق" value={value.color2} onChange={(color2) => set({ color2 })} />}
            {value.effect === 'double' && (
              <>
                <ColorField label="لون الحدّ الداخلي" value={value.strokeColor} onChange={(strokeColor) => set({ strokeColor })} />
                <ColorField label="لون الحدّ الخارجي" value={value.color2} onChange={(color2) => set({ color2 })} />
                <RangeField label="السماكة" min={1} max={16} value={value.strokeWidth} onChange={(strokeWidth) => set({ strokeWidth })} />
              </>
            )}
            {value.effect === 'outline' && (
              <>
                <ColorField label="لون الحدّ" value={value.strokeColor} onChange={(strokeColor) => set({ strokeColor })} />
                <RangeField label="سماكة الحدّ" min={1} max={24} value={value.strokeWidth} onChange={(strokeWidth) => set({ strokeWidth })} />
                <Toggle checked={!!value.outlineOnly} onChange={(outlineOnly) => set({ outlineOnly })} label="حدّ فقط (نص مفرغ)" small />
              </>
            )}
            {value.effect === 'engraved' && <p className="text-[11px] text-stone-500">يبدو أفضل بلون نص أغمق قليلاً من الخلفية.</p>}
            <Toggle checked={!!value.shadow} onChange={(shadow) => set({ shadow })} label="ظل سينمائي" small />
          </PropGroup>

          <PropGroup id="t-ring" icon="◎" title="حدّ ملوّن حول النص" summary={value.ring ? (value.ring2 ? 'حدّان' : 'حدّ واحد') : 'بدون'}>
            <Toggle checked={!!value.ring} onChange={(ring) => set({ ring })} label="إظهار حدّ حول الحروف" small />
            {value.ring && (
              <>
                <ChipGroup
                  items={[{ id: 'solid', label: 'حدّ صلب' }, { id: 'soft', label: 'هالة ناعمة' }]}
                  value={value.ringStyle || 'solid'}
                  onChange={(ringStyle) => set({ ringStyle })}
                  cols={2}
                />
                <ColorField label="لون الحدّ" value={value.ringColor} onChange={(ringColor) => set({ ringColor })} />
                <RangeField label="السماكة" min={1} max={30} value={value.ringWidth ?? 6} onChange={(ringWidth) => set({ ringWidth })} defaultValue={6} />
                <Toggle checked={!!value.ring2} onChange={(ring2) => set({ ring2 })} label="حدّ ثانٍ خارجي" small />
                {value.ring2 && (
                  <>
                    <ColorField label="لون الحدّ الثاني" value={value.ring2Color} onChange={(ring2Color) => set({ ring2Color })} />
                    <RangeField label="سماكة الحدّ الثاني" min={1} max={30} value={value.ring2Width ?? 4} onChange={(ring2Width) => set({ ring2Width })} defaultValue={4} />
                  </>
                )}
              </>
            )}
          </PropGroup>
        </div>
      )}
    </section>
  );
}

function TypographyTab({ texts, onChangeText, onSelect, openSlot, onOpenSlot, focusSignal }) {
  const [localOpen, setLocalOpen] = useState('title');
  const open = openSlot !== undefined ? openSlot : localOpen;
  const setOpen = onOpenSlot || setLocalOpen;
  return (
    <>
      {TEXT_SLOTS.filter((s) => texts[s.id]).map((slot) => (
        <TextBlockEditor
          key={slot.id}
          slot={slot}
          value={texts[slot.id]}
          onChange={onChangeText}
          onSelect={onSelect}
          open={open === slot.id}
          onToggleOpen={() => setOpen(open === slot.id ? null : slot.id)}
          focusSignal={open === slot.id ? focusSignal : 0}
        />
      ))}
      <Section>
        <p className="text-[11px] leading-relaxed text-stone-500">
          اسحب أي نص مباشرة على الغلاف. المفتاح بجانب كل نص يُظهره أو يخفيه. تباعد الأحرف يفكّك الحروف العربية، فاستخدمه للنص اللاتيني فقط.
        </p>
      </Section>
    </>
  );
}

// ===== components/tabs/CompositingTab.jsx =====







function FiltersEditor({ item, paletteLight, onChange }) {
  const fx = { ...DEFAULT_FX, ...(item.fx || {}) };
  const set = (patch) => onChange(item.id, { fx: { ...fx, ...patch } });
  return (
    <PropGroup id="i-fx" icon="◑" title="المرشحات والألوان" summary={FILTER_PRESETS.find((p) => p.id === fx.preset)?.label}>
      <div className="grid grid-cols-3 gap-1.5">
        {FILTER_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => set({ preset: p.id })}
            className={`rounded-lg px-2 py-2 text-[12px] transition ${
              fx.preset === p.id ? 'bg-gold-400 font-bold text-ink-950' : 'bg-ink-800 text-stone-400 hover:text-stone-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <RangeField label="السطوع" min={-0.5} max={0.5} step={0.01} value={fx.brightness} onChange={(brightness) => set({ brightness })} format={(v) => Math.round(v * 100)} />
      <RangeField label="التباين" min={-50} max={60} value={fx.contrast} onChange={(contrast) => set({ contrast })} />
      <RangeField label="التشبّع" min={-2} max={1} step={0.05} value={fx.saturation} onChange={(saturation) => set({ saturation })} format={(v) => v.toFixed(2)} />
      <RangeField label="دمج اللون" min={0} max={0.7} step={0.01} value={fx.tint} onChange={(tint) => set({ tint })} format={(v) => `${Math.round(v * 100)}%`} />
      <ColorField label="لون الدمج" value={fx.tintColor} onChange={(tintColor) => set({ tintColor })} />
      <RangeField label="فسيفساء (بكسلة)" min={0} max={40} value={fx.pixelSize || 0} onChange={(pixelSize) => set({ pixelSize })} />
      <RangeField label="ضبابية" min={0} max={30} value={fx.blur || 0} onChange={(blur) => set({ blur })} />
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => set({ tintColor: paletteLight, tint: Math.max(fx.tint, 0.25) })} className="text-[12px]">
          ✦ دمج مع لون الخلفية
        </Button>
        <Button onClick={() => onChange(item.id, { fx: { ...DEFAULT_FX } })} className="text-[12px]">
          إعادة الضبط
        </Button>
      </div>
    </PropGroup>
  );
}

function Chips({ items, value, onChange }) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onChange(it.id)}
          className={`rounded-lg px-1 py-2 text-[11.5px] transition ${
            value === it.id ? 'bg-gold-400 font-bold text-ink-950' : 'bg-ink-800 text-stone-400 hover:text-stone-200'
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

const SHADOW_MODES = [
  { id: 'none', label: 'بدون' },
  { id: 'ground', label: 'ظل أرضي' },
  { id: 'glow', label: 'توهّج خلفي' },
];

/** الظل/التوهّج + تلاشي الحواف + الشكل الملوّن خلف العنصر */
function AppearanceEditor({ item, onChange, paletteLight }) {
  const mode = item.shadowMode || (item.shadow ? 'ground' : 'none');
  const bd = { ...DEFAULT_BACKDROP, ...(item.backdrop || {}) };
  const setBd = (patch) => onChange(item.id, { backdrop: { ...bd, ...patch } });
  const pickShape = (shape) => {
    const def = BACKDROP_SHAPES.find((b) => b.id === shape);
    setBd(def && def.w ? { shape, width: def.w, height: def.h, offsetY: def.y } : { shape });
  };

  return (
    <>
      <PropGroup id="i-light" icon="☀" title="الظل والضوء والتلاشي" summary={SHADOW_MODES.find((m) => m.id === mode)?.label}>
        <div className="grid grid-cols-3 gap-1.5">
          {SHADOW_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange(item.id, { shadowMode: m.id, shadow: m.id === 'ground' })}
              className={`rounded-lg px-1 py-2 text-[12px] transition ${
                mode === m.id ? 'bg-gold-400 font-bold text-ink-950' : 'bg-ink-800 text-stone-400 hover:text-stone-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        {mode === 'glow' && (
          <>
            <ColorField label="لون التوهّج" value={item.glowColor || '#ffffff'} onChange={(glowColor) => onChange(item.id, { glowColor })} />
            <RangeField label="قوة التوهّج" min={10} max={150} value={item.glowSize ?? 60} onChange={(glowSize) => onChange(item.id, { glowSize })} />
          </>
        )}
        <RangeField label="تلاشي الأسفل (دمج مع الخلفية)" min={0} max={0.8} step={0.01} value={item.fadeBottom || 0} onChange={(fadeBottom) => onChange(item.id, { fadeBottom })} format={(v) => `${Math.round(v * 100)}%`} />
        <RangeField label="تلاشي الأطراف" min={0} max={0.9} step={0.01} value={item.fadeEdges || 0} onChange={(fadeEdges) => onChange(item.id, { fadeEdges })} format={(v) => `${Math.round(v * 100)}%`} />
      </PropGroup>

      <PropGroup id="i-backdrop" icon="◠" title="شكل ملوّن خلف العنصر" summary={BACKDROP_SHAPES.find((b) => b.id === bd.shape)?.label}>
        <Chips items={BACKDROP_SHAPES} value={bd.shape} onChange={pickShape} />
        {bd.shape !== 'none' && (
          <>
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <ColorField label="اللون" value={bd.color} onChange={(color) => setBd({ color })} />
              </div>
              <Button onClick={() => setBd({ color: paletteLight })} className="!px-2 text-[11px]">لون الخلفية</Button>
            </div>
            <RangeField label="الشفافية" min={0.05} max={1} step={0.01} value={bd.opacity} onChange={(opacity) => setBd({ opacity })} format={(v) => `${Math.round(v * 100)}%`} />
            <RangeField label="العرض" min={0.3} max={2.5} step={0.01} value={bd.width} onChange={(width) => setBd({ width })} format={(v) => `${Math.round(v * 100)}%`} />
            <RangeField label="الارتفاع" min={0.3} max={2.5} step={0.01} value={bd.height} onChange={(height) => setBd({ height })} format={(v) => `${Math.round(v * 100)}%`} />
            <RangeField label="إزاحة عمودية" min={-0.8} max={0.8} step={0.01} value={bd.offsetY} onChange={(offsetY) => setBd({ offsetY })} format={(v) => Math.round(v * 100)} />
            {bd.shape !== 'glow' && (
              <>
                <RangeField label="تلاشي الشكل من الأسفل" min={0} max={0.9} step={0.01} value={bd.fade} onChange={(fade) => setBd({ fade })} format={(v) => `${Math.round(v * 100)}%`} />
                <RangeField label="زخرفة داخل الشكل" min={0} max={1} step={0.01} value={bd.pattern} onChange={(pattern) => setBd({ pattern })} format={(v) => `${Math.round(v * 100)}%`} />
                <Toggle checked={!!bd.stroke} onChange={(stroke) => setBd({ stroke })} label="إطار ذهبي حول الشكل" small />
                {bd.stroke && <ColorField label="لون الإطار" value={bd.strokeColor} onChange={(strokeColor) => setBd({ strokeColor })} />}
              </>
            )}
          </>
        )}
      </PropGroup>
    </>
  );
}

function CompositingTab({
  images, selectedId, onSelect, onAddImage, onChangeNode, onRemoveImage, onMoveImage,
  autoColors, onToggleAutoColors, onSuggestColors, paletteLight, onOpenCutout, focusSignal,
}) {
  const [autoRemove, setAutoRemove] = useState(true);
  const [quality, setQuality] = useState(getCutQuality);
  const editorRef = useRef(null);
  const [job, setJob] = useState({ status: 'idle', label: '', percent: 0, error: null });
  const busy = job.status === 'working';
  const selected = images.find((i) => i.id === selectedId);

  // النقر المزدوج على صورة في الغلاف ← انتقل مباشرة إلى خصائصها
  useEffect(() => {
    if (focusSignal && editorRef.current) editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [focusSignal, selectedId]);

  const runRemoval = async (input) => {
    setJob({ status: 'working', label: 'تحميل محرك التفريغ…', percent: 0, error: null });
    try {
      const { blob, maskUrl } = await removeImageBackgroundDetailed(input, (p) => setJob((j) => ({ ...j, label: p.label, percent: p.percent })));
      setJob({ status: 'done', label: '', percent: 100, error: null });
      return { src: URL.createObjectURL(blob), maskSrc: maskUrl };
    } catch (err) {
      console.error(err);
      setJob({ status: 'error', label: '', percent: 0, error: err?.message || 'خطأ غير معروف' });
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

  return (
    <>
      <Section title="رفع صورة" hint="شخص، عنصر، مبنى… تُفرَّغ داخل متصفحك دون رفعها لأي خادم">
        <UploadDrop
          onFile={handleFile}
          disabled={busy}
          title={busy ? 'جارٍ المعالجة…' : 'اسحب الصورة هنا أو اضغط للاختيار'}
          subtitle="PNG · JPG · WEBP"
        />
        <Toggle checked={autoRemove} onChange={setAutoRemove} label="إزالة الخلفية تلقائياً (AI داخل المتصفح)" small />
        {autoRemove && (
          <div>
            <FieldLabel>جودة القص</FieldLabel>
            <div className="grid grid-cols-3 gap-1.5">
              {QUALITY_MODES.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setQuality(q.id);
                    setCutQuality(q.id);
                  }}
                  className={`rounded-lg py-2 text-[12px] transition ${quality === q.id ? 'bg-gold-400 font-bold text-ink-950' : 'bg-ink-800 text-stone-400 hover:text-stone-200'}`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <Toggle checked={autoColors} onChange={onToggleAutoColors} label="اقتراح الألوان تلقائياً من الصورة" small />
        {busy && <ProgressBar percent={job.percent} label={job.label} />}
        {job.status === 'error' && (
          <p className="rounded-xl border border-red-900/50 bg-red-950/30 p-3 text-[12px] text-red-300">
            تعذّر التفريغ: {job.error}. تأكد من الاتصال عند أول استخدام لتنزيل النموذج.
          </p>
        )}
        <p className="text-[11px] leading-relaxed text-stone-500">
          أول تفريغ يستغرق وقتاً أطول لتنزيل النموذج مرة واحدة، ثم يُخزَّن في المتصفح.
        </p>
      </Section>

      {images.length > 0 && (
        <Section title="العناصر على الغلاف" hint="اضغط عنصراً لتحديده، أو حدّده مباشرة على الكانفاس">
          <div className="grid grid-cols-4 gap-2">
            {images.map((img) => (
              <button
                key={img.id}
                type="button"
                title={img.credit || img.name}
                onClick={() => onSelect(img.id)}
                className={`relative aspect-square overflow-hidden rounded-xl border bg-[conic-gradient(#1f1b16_25%,#15120f_0_50%,#1f1b16_0_75%,#15120f_0)] bg-[length:12px_12px] transition ${
                  img.id === selectedId ? 'border-gold-400 ring-2 ring-gold-400/30' : 'border-white/10 hover:border-white/30'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.src} alt={img.name} className="h-full w-full object-contain p-1" />
                {img.cutout && (
                  <span className="absolute bottom-1 right-1 rounded bg-gold-500 px-1 text-[9px] font-bold text-ink-950">شفافة</span>
                )}
              </button>
            ))}
          </div>
        </Section>
      )}

      {selected && (
        <div ref={editorRef} className="scroll-mt-4">
        <Section title="تحرير العنصر المحدد" hint="نقرتان على أي صورة في الغلاف تفتح خصائصها هنا مباشرة">
          <Button variant="primary" onClick={() => onOpenCutout(selected.id)} className="w-full">
            ✂ تحسين القص يدوياً (ممحاة / استعادة / الحواف)
          </Button>
          <PropGroup id="i-size" icon="⤢" title="الحجم والدوران والشفافية" defaultOpen summary={`${Math.round(selected.scale * 100)}% · ${Math.round(selected.rotation)}°`}>
            <RangeField label="الحجم" min={0.1} max={3} step={0.01} value={selected.scale} onChange={(scale) => onChangeNode(selected.id, { scale })} format={(v) => `${Math.round(v * 100)}%`} />
            <RangeField label="التدوير" min={-180} max={180} value={Math.round(selected.rotation)} onChange={(rotation) => onChangeNode(selected.id, { rotation })} format={(v) => `${v}°`} defaultValue={0} />
            <RangeField label="الشفافية" min={0} max={1} step={0.01} value={selected.opacity} onChange={(opacity) => onChangeNode(selected.id, { opacity })} format={(v) => `${Math.round(v * 100)}%`} defaultValue={1} />
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => onMoveImage(selected.id, 1)}>⬆ إلى الأمام</Button>
              <Button onClick={() => onMoveImage(selected.id, -1)}>⬇ إلى الخلف</Button>
            </div>
          </PropGroup>
          <AppearanceEditor item={selected} onChange={onChangeNode} paletteLight={paletteLight} />

          <FiltersEditor item={selected} paletteLight={paletteLight} onChange={onChangeNode} />

          <PropGroup id="i-actions" icon="⋯" title="إجراءات أخرى" summary="ألوان من الصورة، الأصل، حذف">
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => onSuggestColors(selected.src)} className="col-span-2">
                🎨 اقتراح ألوان الغلاف من هذه الصورة
              </Button>
              {!selected.cutout && (
                <Button variant="primary" onClick={removeFromSelected} disabled={busy} className="col-span-2">
                  ✦ إزالة خلفية هذه الصورة
                </Button>
              )}
              {selected.cutout && selected.originalSrc && selected.originalSrc !== selected.src && (
                <Button onClick={() => onChangeNode(selected.id, { src: selected.originalSrc, cutout: false })} className="col-span-2">
                  استعادة الصورة الأصلية
                </Button>
              )}
              <Button variant="danger" onClick={() => onRemoveImage(selected.id)} className="col-span-2">
                حذف العنصر
              </Button>
            </div>
          </PropGroup>
          {selected.credit && <p className="text-[11px] leading-relaxed text-stone-500">المصدر: {selected.credit}</p>}
        </Section>
        </div>
      )}
    </>
  );
}

// ===== components/tabs/LibraryTab.jsx =====





function LibraryTab({ onAddImage }) {
  const [mode, setMode] = useState('icons'); // icons | png
  const [query, setQuery] = useState('');
  const [color, setColor] = useState('#d4af6a');
  const [results, setResults] = useState([]);
  const [pick, setPick] = useState(0);
  const [status, setStatus] = useState({ loading: false, error: null, adding: null });

  const suggestions = mode === 'icons' ? ICON_SUGGESTIONS : PNG_SUGGESTIONS;

  const search = async (q) => {
    const term = translateQuery(q, suggestions);
    if (!term) return;
    setStatus({ loading: true, error: null, adding: null });
    try {
      const list =
        mode === 'icons'
          ? await searchIcons(term)
          : await searchTransparentPNG(term, (done, total) => setStatus((st) => ({ ...st, progress: `فحص الشفافية ${done}/${total}` })));
      setResults(list);
      setPick(0);
      setStatus({
        loading: false,
        adding: null,
        error: list.length ? null : mode === 'icons' ? 'لا توجد نتائج — جرّب كلمة إنجليزية (مثل: sword, lion, moon)' : 'لا توجد صور PNG شفافة لهذه الكلمة — جرّب كلمة إنجليزية أخرى',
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
      await onAddImage(src, { name, cutout: true, credit: `أيقونة ${name.split(':')[0]} عبر Iconify (مفتوحة المصدر)`, suggestColors: false });
    } catch {
      setStatus((s) => ({ ...s, error: 'تعذّر إضافة الأيقونة' }));
    } finally {
      setStatus((s) => ({ ...s, adding: null }));
    }
  };

  const addPng = async (item) => {
    setStatus((s) => ({ ...s, adding: item.id }));
    try {
      const src = await fetchCommonsImage(item);
      const credit = `${item.title} — ${item.artist || 'ويكيميديا كومنز'} (${item.license})`;
      await onAddImage(src, { name: item.title, cutout: true, credit });
    } catch (err) {
      setStatus((s) => ({ ...s, error: friendlyError(err) }));
    } finally {
      setStatus((s) => ({ ...s, adding: null }));
    }
  };

  return (
    <>
      <Section title="مكتبة العناصر المجانية" hint="أيقونات وصور PNG شفافة فقط من مصادر مفتوحة">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-ink-900 p-1">
          {[['icons', 'أيقونات'], ['png', 'صور PNG']].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`rounded-lg py-2 text-[13px] transition ${mode === id ? 'bg-gold-400 font-bold text-ink-950' : 'text-stone-400'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            search(query);
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={mode === 'icons' ? 'ابحث: sword, crown, moon…' : 'ابحث: lion, castle, rose…'}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-stone-100 outline-none placeholder:text-stone-600 focus:border-gold-500/60"
          />
          <button type="submit" className="rounded-xl bg-gold-400 px-4 text-sm font-bold text-ink-950 hover:bg-gold-300">
            بحث
          </button>
        </form>

        <div className="scroll-thin flex gap-1.5 overflow-x-auto pb-1">
          {suggestions.map(([ar, en]) => (
            <button
              key={en}
              type="button"
              onClick={() => {
                setQuery(ar);
                search(en);
              }}
              className="shrink-0 rounded-full border border-white/10 bg-ink-900 px-2.5 py-1 text-[11px] text-stone-400 transition hover:border-gold-500/50 hover:text-gold-200"
            >
              {ar}
            </button>
          ))}
        </div>

        {mode === 'icons' && <ColorField label="لون الأيقونة" value={color} onChange={setColor} />}
        {status.loading && <p className="text-[12px] text-stone-400">{status.progress || 'جارٍ البحث…'}</p>}
        {status.error && <p className="text-[12px] text-red-300">{status.error}</p>}
      </Section>

      {results.length > 0 && (
        <Section title={`النتائج (${results.length})`} hint="اسحب يميناً أو يساراً للتصفّح، ثم أضف العنصر الذي في الوسط">
          <Carousel
            items={results}
            index={pick}
            onIndex={setPick}
            getKey={(it) => (mode === 'icons' ? it : it.id)}
            onActivate={(it) => (mode === 'icons' ? addIcon(it) : addPng(it))}
            cardWidth={128}
            cardHeight={128}
            renderItem={(it) => (
              <div className="grid h-full w-full place-items-center bg-[conic-gradient(#1f1b16_25%,#15120f_0_50%,#1f1b16_0_75%,#15120f_0)] bg-[length:12px_12px] p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mode === 'icons' ? iconSvgUrl(it, color) : it.thumb} alt="" draggable={false} className="h-full w-full object-contain" />
              </div>
            )}
            caption={(it) => (mode === 'icons' ? it.split(':')[1] || it : `${it.title} · ${it.license}`)}
          />
          {(() => {
            const it = results[Math.min(pick, results.length - 1)];
            const busy = status.adding === (mode === 'icons' ? it : it.id);
            return (
              <Button variant="primary" className="w-full" disabled={!!status.adding} onClick={() => (mode === 'icons' ? addIcon(it) : addPng(it))}>
                {busy ? 'جارٍ الإضافة…' : '＋ أضف إلى الغلاف'}
              </Button>
            );
          })()}
          <p className="text-[11px] leading-relaxed text-stone-500">
            {mode === 'icons'
              ? 'الأيقونات من مجموعات مفتوحة المصدر عبر Iconify، وتُضاف كـ PNG شفاف بدقة 1024px.'
              : 'الصور من ويكيميديا كومنز بتراخيص حرة. بعضها يشترط ذكر اسم المؤلف — يظهر المصدر عند تحديد العنصر.'}
          </p>
        </Section>
      )}
    </>
  );
}

// ===== components/tabs/LogoTab.jsx =====





const MARGIN = 90;
const POSITIONS = [
  ['top', 'right'], ['top', 'center'], ['top', 'left'],
  ['middle', 'right'], ['middle', 'center'], ['middle', 'left'],
  ['bottom', 'right'], ['bottom', 'center'], ['bottom', 'left'],
];

function positionFor(logo, v, hz) {
  const w = logo.width * logo.scale;
  const h = logo.height * logo.scale;
  const x = hz === 'left' ? MARGIN + w / 2 : hz === 'right' ? COVER_W - MARGIN - w / 2 : COVER_W / 2;
  const y = v === 'top' ? MARGIN + h / 2 : v === 'bottom' ? COVER_H - MARGIN - h / 2 : COVER_H / 2;
  return { x, y, rotation: 0 };
}

function LogoTab({ logo, onSetLogo, onChangeNode, onRemoveLogo, onSelect }) {
  return (
    <>
      <Section title="شعار دار النشر" hint="يُفضَّل PNG بخلفية شفافة">
        <UploadDrop
          accept="image/png,image/svg+xml,image/webp"
          onFile={(file) => onSetLogo(URL.createObjectURL(file))}
          title={logo ? 'استبدال الشعار' : 'رفع الشعار'}
          subtitle="PNG شفاف · SVG · WEBP"
        />
      </Section>

      {logo && (
        <Section
          title="الموقع والحجم"
          action={
            <Button onClick={() => onSelect('logo')} className="!px-2.5 !py-1 text-[11px]">
              تحديد على الغلاف
            </Button>
          }
        >
          <div>
            <div className="mb-2 text-[12px] text-stone-400">موضع سريع</div>
            <div className="mx-auto grid w-40 grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-ink-900 p-2" style={{ aspectRatio: '2 / 3' }}>
              {POSITIONS.map(([v, hz]) => (
                <button
                  key={`${v}-${hz}`}
                  type="button"
                  title={`${v} ${hz}`}
                  onClick={() => onChangeNode('logo', positionFor(logo, v, hz))}
                  className="grid place-items-center rounded-md bg-white/5 transition hover:bg-gold-400/30"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
                </button>
              ))}
            </div>
          </div>

          <RangeField label="الحجم" min={0.1} max={3} step={0.01} value={logo.scale} onChange={(scale) => onChangeNode('logo', { scale })} format={(v) => `${Math.round(v * 100)}%`} />
          <RangeField label="التدوير" min={-180} max={180} value={Math.round(logo.rotation)} onChange={(rotation) => onChangeNode('logo', { rotation })} format={(v) => `${v}°`} />
          <RangeField label="الشفافية" min={0} max={1} step={0.01} value={logo.opacity} onChange={(opacity) => onChangeNode('logo', { opacity })} format={(v) => `${Math.round(v * 100)}%`} />
          <AppearanceEditor item={logo} onChange={onChangeNode} paletteLight="#d4af6a" />
          <Button variant="danger" onClick={onRemoveLogo} className="w-full">
            إزالة الشعار
          </Button>
        </Section>
      )}
    </>
  );
}

// ===== components/tabs/PalettesTab.jsx =====







const TINTS = [
  { label: 'الأصل', hue: 0, sat: 1, sw: 'linear-gradient(135deg,#d98a4a,#3a1a33)' },
  { label: 'ليلي', hue: 200, sat: 0.9, sw: 'linear-gradient(135deg,#2a5a9a,#0a1a33)' },
  { label: 'زمردي', hue: 110, sat: 1, sw: 'linear-gradient(135deg,#3aa070,#0a2a1a)' },
  { label: 'بنفسجي', hue: -70, sat: 1, sw: 'linear-gradient(135deg,#8a4ad9,#1a0a33)' },
  { label: 'قرمزي', hue: -25, sat: 1.25, sw: 'linear-gradient(135deg,#d93a3a,#330a0a)' },
  { label: 'ذهبي', hue: 18, sat: 1.15, sw: 'linear-gradient(135deg,#e6c070,#3a2a0a)' },
  { label: 'رمادي', hue: 0, sat: 0, sw: 'linear-gradient(135deg,#aaa,#222)' },
  { label: 'سيبيا', hue: 25, sat: 0.35, sw: 'linear-gradient(135deg,#b89a70,#2a1e10)' },
];

const BLEND_OPTIONS = [
  { value: 'soft-light', label: 'ضوء ناعم' },
  { value: 'overlay', label: 'تراكب' },
  { value: 'multiply', label: 'تعتيم (ضرب)' },
  { value: 'color', label: 'تلوين' },
  { value: 'source-over', label: 'عادي' },
];

/** خلفيات جاهزة مرسومة داخل التطبيق — تعمل دون إنترنت */
const TEXTURE_SCENES = new Set(['marble', 'goldMarble', 'wood', 'leather', 'tiles', 'hexagons', 'watercolor', 'mesh', 'abstractWaves', 'velvet', 'goldFoil', 'artDeco', 'smoke', 'papyrus', 'arabesque', 'grainGradient', 'oldPaper', 'bokeh', 'inkSplash', 'marbleWhite', 'concreteWall', 'goldBrush', 'paperLayers', 'fluid']);
const SCENE_TABS = [
  { id: 'scenes', label: 'مشاهد' },
  { id: 'classic', label: 'رسمية كلاسيكية' },
  { id: 'security', label: 'أمني وعسكري' },
  { id: 'textures', label: 'أنسجة وفن' },
  { id: 'academic', label: 'أكاديمي وصحافة' },
  { id: 'pattern', label: 'أنماط هندسية' },
  { id: 'all', label: 'الكل' },
];

function sceneTabOf(sc) {
  if (sc.cat === 'pattern') return 'pattern';
  if (sc.cat === 'academic') return 'academic';
  if (sc.cat === 'classic') return 'classic';
  if (sc.cat) return 'security';
  return TEXTURE_SCENES.has(sc.id) ? 'textures' : 'scenes';
}

function ScenePreview({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) drawScenePreview(ref.current, id);
  }, [id]);
  return <canvas ref={ref} width={160} height={240} className="h-full w-full" />;
}

function SceneGallery({ onPick, activeScene }) {
  const [tab, setTab] = useState(() => {
    const sc = SCENES.find((x) => x.id === activeScene);
    return sc ? sceneTabOf(sc) : 'scenes';
  });
  const list = tab === 'all' ? SCENES : SCENES.filter((sc) => sceneTabOf(sc) === tab);
  const [index, setIndex] = useState(() => Math.max(0, list.findIndex((sc) => sc.id === activeScene)));
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const apply = (sc, delay = 220) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onPick(getSceneUrl(sc.id), sc.id), delay);
  };
  return (
    <Section title="خلفيات جاهزة" hint={`${SCENES.length} خلفية مرسومة داخل التطبيق. اسحب يميناً أو يساراً، والخلفية التي في الوسط تُطبَّق على الغلاف.`}>
      <ChipStrip
        items={SCENE_TABS}
        value={tab}
        onChange={(t) => {
          setTab(t);
          const l = t === 'all' ? SCENES : SCENES.filter((sc) => sceneTabOf(sc) === t);
          setIndex(Math.max(0, l.findIndex((sc) => sc.id === activeScene)));
        }}
      />
      <Carousel
        items={list}
        index={index}
        getKey={(sc) => sc.id}
        onIndex={(i) => {
          setIndex(i);
          apply(list[i]);
        }}
        onActivate={(sc) => apply(sc, 0)}
        renderItem={(sc) => <ScenePreview id={sc.id} />}
        caption={(sc) => `${sc.label}${activeScene === sc.id ? ' · مطبّقة' : ' · اضغط لتطبيقها'}`}
      />
    </Section>
  );
}

function AIGenerator({ onResult }) {
  const [prompt, setPrompt] = useState('');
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

  return (
    <Section title="✦ توليد خلفية بالذكاء الاصطناعي" hint="اكتب وصف المشهد، أو اختر فكرة جاهزة">
      <textarea
        rows={3}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="مثال: ruined city at night under heavy rain — أو بالعربية: مدينة مدمّرة تحت المطر ليلاً"
        className="w-full resize-none rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm leading-relaxed text-stone-100 outline-none placeholder:text-stone-600 focus:border-gold-500/60"
      />
      <div className="flex flex-wrap gap-1.5">
        {AI_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            disabled={state.busy}
            onClick={() => {
              setPrompt(p.prompt);
              run(p.prompt);
            }}
            className="rounded-full border border-white/10 bg-ink-900 px-2.5 py-1 text-[11px] text-stone-400 transition hover:border-gold-500/50 hover:text-gold-200 disabled:opacity-40"
          >
            {p.label}
          </button>
        ))}
      </div>
      <Toggle checked={enhance} onChange={setEnhance} label="إضافة طابع سينمائي داكن للوصف تلقائياً" small />
      <Button variant="primary" onClick={() => run(prompt)} disabled={state.busy || !prompt.trim()} className="w-full">
        {state.busy ? 'جارٍ التوليد… (قد يستغرق 15–60 ثانية)' : 'توليد الخلفية'}
      </Button>
      {state.busy && (
        <div className="h-1.5 overflow-hidden rounded-full bg-ink-600">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-gold-400" />
        </div>
      )}
      {state.error && <p className="rounded-xl border border-red-900/50 bg-red-950/30 p-3 text-[12px] text-red-300">{state.error}</p>}
      <p className="text-[11px] leading-relaxed text-stone-500">
        يتم التوليد عبر خدمة Pollinations المجانية (تحتاج إنترنت). الوصف بالإنجليزية يعطي نتائج أدق. كل ضغطة تعطي صورة مختلفة.
      </p>
    </Section>
  );
}

function PalettesTab({
  paletteId, customPalette, onChangePalette, background, onSetBackground, onChangeBackground, onRemoveBackground, onSuggestColors,
}) {
  const options = [
    ...(customPalette ? [{ value: 'custom', label: `★ ${customPalette.name || 'نمط مخصص'}` }] : []),
    ...PALETTES.map((p, i) => ({ value: p.id, label: `${i + 1}. ${p.name}` })),
  ];

  const bgSection = (
      <Section title={background ? "الخلفية الحالية — تلوين وضبط" : "صورة خلفية كاملة"} hint="ارفع صورة، أو اختر مشهداً جاهزاً ثم لوّنه من هنا">
      <UploadDrop onFile={(file) => onSetBackground(URL.createObjectURL(file))} title={background ? 'استبدال صورة الخلفية' : 'رفع صورة خلفية'} subtitle="JPG · PNG · WEBP" />
      {background && (
        <>
          <PropGroup id="bg-tint" icon="🎨" title="تلوين الخلفية" defaultOpen summary={background.hue || (background.sat ?? 1) !== 1 ? 'ملوّنة' : 'الألوان الأصلية'}>
            <div className="grid grid-cols-4 gap-1.5">
              {TINTS.map((t) => {
                const on = (background.hue || 0) === t.hue && (background.sat ?? 1) === t.sat;
                return (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => onChangeBackground({ hue: t.hue, sat: t.sat, bright: 1 })}
                    className={`overflow-hidden rounded-lg border text-[10.5px] ${on ? 'border-gold-400 text-gold-200' : 'border-white/10 text-stone-400'}`}
                  >
                    <span className="block h-6" style={{ background: t.sw }} />
                    <span className="block bg-ink-900 py-1">{t.label}</span>
                  </button>
                );
              })}
            </div>
            <RangeField label="درجة اللون" min={-180} max={180} value={background.hue || 0} onChange={(hue) => onChangeBackground({ hue })} format={(v) => `${v}°`} defaultValue={0} />
            <RangeField label="التشبّع" min={0} max={2} step={0.05} value={background.sat ?? 1} onChange={(sat) => onChangeBackground({ sat })} format={(v) => `${Math.round(v * 100)}%`} defaultValue={1} />
            <RangeField label="الإضاءة" min={0.4} max={1.6} step={0.02} value={background.bright ?? 1} onChange={(bright) => onChangeBackground({ bright })} format={(v) => `${Math.round(v * 100)}%`} defaultValue={1} />
          </PropGroup>
          <PropGroup id="bg-frame" icon="⤢" title="الإطار والتعتيم" summary={`${Math.round(background.scale * 100)}% · تعتيم ${Math.round(background.dim * 100)}%`}>
            <RangeField label="التكبير" min={1} max={3} step={0.01} value={background.scale} onChange={(scale) => onChangeBackground({ scale })} format={(v) => `${Math.round(v * 100)}%`} defaultValue={1} />
            <RangeField label="إزاحة أفقية" min={-1} max={1} step={0.01} value={background.offsetX} onChange={(offsetX) => onChangeBackground({ offsetX })} format={(v) => Math.round(v * 100)} defaultValue={0} />
            <RangeField label="إزاحة عمودية" min={-1} max={1} step={0.01} value={background.offsetY} onChange={(offsetY) => onChangeBackground({ offsetY })} format={(v) => Math.round(v * 100)} defaultValue={0} />
            <RangeField label="تعتيم الصورة" min={0} max={0.9} step={0.01} value={background.dim} onChange={(dim) => onChangeBackground({ dim })} format={(v) => `${Math.round(v * 100)}%`} />
            <RangeField label="مزج النمط اللوني فوقها" min={0} max={1} step={0.01} value={background.paletteMix} onChange={(paletteMix) => onChangeBackground({ paletteMix })} format={(v) => `${Math.round(v * 100)}%`} />
            <SelectField label="طريقة المزج" value={background.blend} options={BLEND_OPTIONS} onChange={(blend) => onChangeBackground({ blend })} />
          </PropGroup>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => onSuggestColors(background.src)} className="text-[12px]">🎨 ألوان من الخلفية</Button>
            <Button variant="danger" onClick={onRemoveBackground} className="text-[12px]">إزالة الخلفية</Button>
          </div>
        </>
      )}
    </Section>
  );

  return (
    <>
      {background && bgSection}

      <SceneGallery activeScene={background?.scene} onPick={(src, scene) => onSetBackground(src, { scene, quiet: true, historyKey: 'scene-carousel' })} />

      <AIGenerator onResult={(src) => onSetBackground(src, { generated: true })} />

      {!background && bgSection}


      <Section title="النمط اللوني" hint={`${PALETTES.length} نمطاً لونياً + النمط المقترح من صورك`}>
        <SelectField value={paletteId} onChange={onChangePalette} options={options} />
        <PaletteCarousel paletteId={paletteId} customPalette={customPalette} onChangePalette={onChangePalette} />
      </Section>
    </>
  );
}

function PaletteCarousel({ paletteId, customPalette, onChangePalette }) {
  const list = [...(customPalette ? [{ id: 'custom', ...customPalette, name: `★ ${customPalette.name || 'نمط مخصص'}` }] : []), ...PALETTES];
  const index = Math.max(0, list.findIndex((p) => p.id === paletteId));
  return (
    <Carousel
      items={list}
      index={index}
      getKey={(p) => p.id}
      onIndex={(i) => onChangePalette(list[i].id)}
      cardWidth={96}
      cardHeight={144}
      renderItem={(p) => <div className="h-full w-full" style={{ background: paletteToCss(p) }} />}
      caption={(p) => p.name}
    />
  );
}

// ===== components/tabs/LayersTab.jsx =====





/** معاينة مصغّرة لطبقة مؤثر فوق خلفية داكنة */
function OverlayPreview({ item }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, '#3a3a48');
    g.addColorStop(1, '#141418');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    const tmp = document.createElement('canvas');
    tmp.width = c.width;
    tmp.height = c.height;
    const t = tmp.getContext('2d');
    t.scale(c.width / COVER_W, c.height / COVER_H);
    try {
      item.draw(t, COVER_W, COVER_H, rng([...item.id].reduce((v, ch) => v * 31 + ch.charCodeAt(0), 7)));
    } catch (e) {}
    ctx.globalCompositeOperation = item.blend === 'source-over' ? 'source-over' : item.blend;
    ctx.globalAlpha = Math.min(1, item.opacity + 0.25);
    ctx.drawImage(tmp, 0, 0);
  }, [item]);
  return <canvas ref={ref} width={120} height={180} className="h-full w-full" />;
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

  return (
    <>
      <Section title="التدرّج اللوني السينمائي" hint="يلوّن الغلاف كاملاً كما في أفلام السينما">
        <div className="scroll-thin flex gap-2 overflow-x-auto pb-1">
          {GRADES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onChangeGrade({ preset: g.id })}
              style={{ width: 76 }}
              className={`shrink-0 overflow-hidden rounded-xl border text-center transition ${
                grade.preset === g.id ? 'border-gold-400 ring-2 ring-gold-400/30' : 'border-white/10'
              }`}
            >
              <div className="h-8" style={{ background: `linear-gradient(135deg, ${g.swatch[0]}, ${g.swatch[1]})` }} />
              <div className="truncate bg-ink-900 px-1 py-1 text-[11px] text-stone-300">{g.label}</div>
            </button>
          ))}
        </div>
        {grade.preset !== 'none' && (
          <RangeField label="قوة التدرّج" min={0.05} max={1} step={0.01} value={grade.amount} onChange={(amount) => onChangeGrade({ amount })} format={(v) => `${Math.round(v * 100)}%`} />
        )}
      </Section>

      <Section
        title="الطبقات والمؤثرات"
        hint="اسحب يميناً أو يساراً لتصفّح المؤثرات. اضغط المؤثر الذي في الوسط لتشغيله أو إيقافه."
        action={
          <Button onClick={onResetLayers} className="!px-2.5 !py-1 text-[11px]">
            إيقاف الكل
          </Button>
        }
      >
        <ChipStrip
          items={OVERLAY_GROUPS.map((g) => ({ id: g.id, label: g.label }))}
          value={group}
          onChange={(id) => {
            setGroup(id);
            setIndex(0);
          }}
        />
        <Carousel
          items={items}
          index={index}
          getKey={(o) => o.id}
          onIndex={setIndex}
          onActivate={(o) => onChangeLayer(o.id, { enabled: !layers[o.id].enabled })}
          cardWidth={104}
          cardHeight={156}
          renderItem={(o) => (
            <div className="relative h-full w-full">
              <OverlayPreview item={o} />
              {layers[o.id].enabled && <span className="absolute right-2 top-2 rounded-full bg-gold-400 px-1.5 text-[10px] font-bold text-ink-950">مفعّل</span>}
            </div>
          )}
          caption={(o) => o.label}
        />
        <div className={`rounded-xl border p-3 transition ${state.enabled ? 'border-gold-500/30 bg-gold-400/5' : 'border-white/5 bg-ink-900/60'}`}>
          <div className="flex items-center justify-between gap-3">
            <Toggle checked={state.enabled} onChange={(enabled) => onChangeLayer(current.id, { enabled })} label={current.label} small />
            <span className="text-[11px] tabular-nums text-stone-500" dir="ltr">
              {Math.round(state.opacity * 100)}%
            </span>
          </div>
          <TouchSlider className="mt-2" min={0} max={1} step={0.01} value={state.opacity} disabled={!state.enabled} onChange={(v) => onChangeLayer(current.id, { opacity: v })} />
        </div>
        {active.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-stone-500">المفعّل الآن:</span>
            {active.map((o) => (
              <button key={o.id} type="button" onClick={() => jump(o.id)} className="rounded-full border border-gold-500/40 bg-gold-400/10 px-2 py-0.5 text-[11px] text-gold-200">
                {o.label}
              </button>
            ))}
          </div>
        )}
        <Toggle checked={textAboveLayers} onChange={onToggleTextAbove} label="إبقاء النصوص فوق المؤثرات (وضوح أعلى)" small />
      </Section>
    </>
  );
}

// ===== components/tabs/ElementsTab.jsx =====





function IconBtn({ children, onClick, active, title, disabled }) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[13px] transition disabled:opacity-25 ${
        active ? 'text-gold-300' : 'text-stone-500 hover:bg-white/5 hover:text-stone-200'
      }`}
    >
      {children}
    </button>
  );
}

function Row({ selected, onClick, thumb, label, sub, visible, locked, onToggleVisible, onToggleLock, extra }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 transition ${
        selected ? 'border-gold-400/60 bg-gold-400/10' : 'border-transparent hover:bg-white/5'
      } ${visible ? '' : 'opacity-50'}`}
    >
      <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-[conic-gradient(#1f1b16_25%,#15120f_0_50%,#1f1b16_0_75%,#15120f_0)] bg-[length:10px_10px] text-[13px] text-gold-300">
        {thumb}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12.5px] text-stone-200">{label}</div>
        {sub && <div className="truncate text-[10.5px] text-stone-500">{sub}</div>}
      </div>
      {extra}
      <IconBtn onClick={onToggleLock} active={locked} title={locked ? 'فك القفل' : 'قفل (يمنع التحريك)'}>{locked ? '🔒' : '🔓'}</IconBtn>
      <IconBtn onClick={onToggleVisible} active={visible} title={visible ? 'إخفاء' : 'إظهار'}>{visible ? '👁' : '◌'}</IconBtn>
    </div>
  );
}

function ElementsTab({ texts, images, shapes = [], logo, selectedIds, onSelect, onChangeText, onChangeNode, onMoveImage, onRemoveImage, onDuplicate }) {
  const isSel = (id) => selectedIds.includes(id);
  const pick = (id, e) => onSelect(id, e?.shiftKey);
  const ordered = [...images].reverse(); // الأعلى أولاً

  return (
    <>
      <Section title="العناصر" hint="اضغط للتحديد · القفل يمنع التحريك بالخطأ · العين تُخفي العنصر">
        <div className="space-y-1">
          <div className="px-1 pb-1 text-[11px] font-bold text-stone-500">النصوص</div>
          {TEXT_SLOTS.filter((s) => texts[s.id]).map((slot) => {
            const t = texts[slot.id];
            const id = `text-${slot.id}`;
            return (
              <Row
                key={slot.id}
                selected={isSel(id)}
                onClick={(e) => t.visible !== false && pick(id, e)}
                thumb={<span style={{ fontFamily: `"${t.font}"`, color: t.color }}>أ</span>}
                label={slot.label}
                sub={t.text.replace(/\n/g, ' · ')}
                visible={t.visible !== false}
                locked={!!t.locked}
                onToggleVisible={() => onChangeText(slot.id, { visible: t.visible === false })}
                onToggleLock={() => onChangeText(slot.id, { locked: !t.locked })}
              />
            );
          })}

          {logo && (
            <>
              <div className="px-1 pb-1 pt-3 text-[11px] font-bold text-stone-500">الشعار</div>
              <Row
                selected={isSel('logo')}
                onClick={(e) => pick('logo', e)}
                // eslint-disable-next-line @next/next/no-img-element
                thumb={<img src={logo.src} alt="" className="h-full w-full object-contain p-0.5" />}
                label="الشعار"
                visible={logo.visible !== false}
                locked={!!logo.locked}
                onToggleVisible={() => onChangeNode('logo', { visible: logo.visible === false })}
                onToggleLock={() => onChangeNode('logo', { locked: !logo.locked })}
              />
            </>
          )}

          {shapes.length > 0 && (
            <>
              <div className="px-1 pb-1 pt-3 text-[11px] font-bold text-stone-500">الزخارف ({shapes.length})</div>
              {[...shapes].reverse().map((sh) => (
                <Row
                  key={sh.id}
                  selected={isSel(sh.id)}
                  onClick={(e) => pick(sh.id, e)}
                  thumb={<span style={{ color: sh.fill && sh.fill !== 'rgba(0,0,0,0)' ? sh.fill : sh.stroke }}>✤</span>}
                  label={getShapeDef(sh.kind).label}
                  sub={sh.behind ? 'خلف الصور' : 'أمام الصور'}
                  visible={sh.visible !== false}
                  locked={!!sh.locked}
                  onToggleVisible={() => onChangeNode(sh.id, { visible: sh.visible === false })}
                  onToggleLock={() => onChangeNode(sh.id, { locked: !sh.locked })}
                  extra={<IconBtn onClick={() => onDuplicate([sh.id])} title="تكرار">⧉</IconBtn>}
                />
              ))}
            </>
          )}

          <div className="px-1 pb-1 pt-3 text-[11px] font-bold text-stone-500">الصور والعناصر ({images.length})</div>
          {ordered.length === 0 && <p className="px-1 text-[11px] text-stone-600">لا توجد صور بعد — أضفها من تبويب «الصور» أو «المكتبة».</p>}
          {ordered.map((img, i) => (
            <Row
              key={img.id}
              selected={isSel(img.id)}
              onClick={(e) => pick(img.id, e)}
              // eslint-disable-next-line @next/next/no-img-element
              thumb={<img src={img.src} alt="" className="h-full w-full object-contain p-0.5" />}
              label={img.name}
              sub={img.backdrop?.shape && img.backdrop.shape !== 'none' ? 'مع شكل خلفي' : img.cutout ? 'شفافة' : 'صورة'}
              visible={img.visible !== false}
              locked={!!img.locked}
              onToggleVisible={() => onChangeNode(img.id, { visible: img.visible === false })}
              onToggleLock={() => onChangeNode(img.id, { locked: !img.locked })}
              extra={
                <>
                  <IconBtn onClick={() => onMoveImage(img.id, 1)} disabled={i === 0} title="للأمام">▲</IconBtn>
                  <IconBtn onClick={() => onMoveImage(img.id, -1)} disabled={i === ordered.length - 1} title="للخلف">▼</IconBtn>
                  <IconBtn onClick={() => onDuplicate([img.id])} title="تكرار">⧉</IconBtn>
                  <IconBtn onClick={() => onRemoveImage(img.id)} title="حذف">✕</IconBtn>
                </>
              }
            />
          ))}
        </div>
      </Section>

    </>
  );
}

// ===== components/tabs/ShapesTab.jsx =====






function Preview({ kind, fill, stroke }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) drawShapePreview(ref.current, kind, { fill, stroke });
  }, [kind, fill, stroke]);
  return <canvas ref={ref} width={120} height={72} className="h-[54px] w-full" />;
}

const SWATCHES = ['#d4af6a', '#f0ede8', '#000000', '#b3121f', '#8a1c1c', '#2c7a5e', '#1e4f7a', '#5a34c4', '#c8102e', '#ffb347'];

function Swatches({ onPick }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SWATCHES.map((c) => (
        <button key={c} type="button" onClick={() => onPick(c)} className="h-6 w-6 rounded-full border border-white/20" style={{ background: c }} />
      ))}
    </div>
  );
}

/** تبويب الزخارف: إضافة عناصر قابلة للتلوين + تحرير العنصر المحدد */
const FRAME_ICONS = { none: '∅', line: '▢', double: '⧈', gold: '✦', thick: '▣', inset: '▢', corners: '⌜', deco: '◫', islamic: '✶', dashed: '⬚', tactical: '⌖', hazard: '⚠', classified: '▤', film: '🎞' };
const TWO_COLOR_FRAMES = new Set(['hazard', 'classified', 'film']);

function FrameSection({ frame, onChange }) {
  const f = { ...DEFAULT_FRAME, ...(frame || {}) };
  const set = (patch) => onChange({ ...f, ...patch, fromTemplate: false });
  return (
    <Section title="إطار حول التصميم" hint="حافة تحيط بالغلاف كاملاً — تظهر فوق كل العناصر وفي الصورة المصدّرة">
      <div className="grid grid-cols-4 gap-1.5">
        {FRAME_STYLES.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => set({ style: st.id })}
            className={`rounded-lg border px-1 py-1.5 text-[10.5px] leading-tight ${
              f.style === st.id ? 'border-gold-400 bg-gold-400/15 text-gold-200' : 'border-white/10 bg-ink-900 text-stone-400'
            }`}
          >
            <span className="block text-[16px] leading-none">{FRAME_ICONS[st.id] || '▢'}</span>
            <span className="mt-1 block truncate">{st.label}</span>
          </button>
        ))}
      </div>
      {f.style !== 'none' && (
        <div className="space-y-3">
          <ColorField label={TWO_COLOR_FRAMES.has(f.style) ? 'اللون الأول' : 'لون الإطار'} value={f.color} onChange={(color) => set({ color })} />
          <Swatches onPick={(color) => set({ color })} />
          {TWO_COLOR_FRAMES.has(f.style) && <ColorField label="اللون الثاني" value={f.color2} onChange={(color2) => set({ color2 })} />}
          <RangeField label="السماكة" min={1} max={30} value={f.width} onChange={(width) => set({ width })} defaultValue={DEFAULT_FRAME.width} />
          <RangeField label="البعد عن الحافة" min={0} max={160} value={f.margin} onChange={(margin) => set({ margin })} defaultValue={DEFAULT_FRAME.margin} />
          <RangeField label="الشفافية" min={0.1} max={1} step={0.01} value={f.opacity} onChange={(opacity) => set({ opacity })} format={(v) => `${Math.round(v * 100)}%`} defaultValue={1} />
        </div>
      )}
    </Section>
  );
}

function ShapesTab({ shapes, selectedId, onAddShape, onChangeShape, onRemoveShape, onDuplicate, focusSignal, frame, onChangeFrame }) {
  const [cat, setCat] = useState('lines');
  const selected = shapes.find((s) => s.id === selectedId);
  const editorRef = useRef(null);

  useEffect(() => {
    if (focusSignal && selected && editorRef.current) editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSignal, selectedId]);

  const set = (patch) => selected && onChangeShape(selected.id, patch);
  const noFill = selected && (!selected.fill || selected.fill === TRANSPARENT);

  return (
    <>
      {selected && (
        <div ref={editorRef} className="scroll-mt-4">
          <Section title="تحرير الزخرفة المحددة" hint="نقرتان على أي زخرفة في الغلاف تفتح خصائصها هنا">
            <div className="rounded-xl border border-white/5 bg-ink-900 p-2">
              <Preview kind={selected.kind} fill={selected.fill} stroke={selected.stroke} />
            </div>

            <PropGroup id="s-color" icon="◐" title="الألوان والحدّ" defaultOpen summary={noFill ? 'بدون تعبئة' : selected.fill}>
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-stone-400">لون التعبئة</span>
                <Toggle checked={!noFill} onChange={(on) => set({ fill: on ? '#d4af6a' : TRANSPARENT })} label={noFill ? 'بدون' : ''} small />
              </div>
              {!noFill && (
                <>
                  <ColorField label="اللون" value={selected.fill} onChange={(fill) => set({ fill })} />
                  <Swatches onPick={(fill) => set({ fill })} />
                </>
              )}
              <RangeField label="سماكة الحدّ" min={0} max={30} step={0.5} value={selected.strokeWidth} onChange={(strokeWidth) => set({ strokeWidth, stroke: selected.stroke === TRANSPARENT ? '#d4af6a' : selected.stroke })} />
              {selected.strokeWidth > 0 && (
                <>
                  <ColorField label="لون الحدّ" value={selected.stroke === TRANSPARENT ? '#d4af6a' : selected.stroke} onChange={(stroke) => set({ stroke })} />
                  <Swatches onPick={(stroke) => set({ stroke })} />
                </>
              )}
            </PropGroup>

            <PropGroup id="s-size" icon="⤢" title="الحجم والدوران والشفافية" defaultOpen summary={`${Math.round(selected.width)}×${Math.round(selected.height)}`}>
            <RangeField label="العرض" min={10} max={1200} value={Math.round(selected.width)} onChange={(width) => set({ width })} />
            <RangeField label="الارتفاع" min={4} max={1600} value={Math.round(selected.height)} onChange={(height) => set({ height })} />
            <RangeField label="التدوير" min={-180} max={180} value={Math.round(selected.rotation)} onChange={(rotation) => set({ rotation })} format={(v) => `${v}°`} defaultValue={0} />
            <RangeField label="الشفافية" min={0.05} max={1} step={0.01} value={selected.opacity} onChange={(opacity) => set({ opacity })} format={(v) => `${Math.round(v * 100)}%`} />
            </PropGroup>
            <Toggle checked={!!selected.shadow} onChange={(shadow) => set({ shadow })} label="ظل" small />
            <Toggle checked={!!selected.behind} onChange={(behind) => set({ behind })} label="خلف الصور" small />
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => set({ x: 500 })}>توسيط أفقي</Button>
              <Button onClick={() => onDuplicate([selected.id])}>⧉ تكرار</Button>
              <Button variant="danger" onClick={() => onRemoveShape(selected.id)} className="col-span-2">حذف الزخرفة</Button>
            </div>
          </Section>
        </div>
      )}

      {onChangeFrame && <FrameSection frame={frame} onChange={onChangeFrame} />}

      <Section title="إضافة زخرفة" hint="خطوط وفواصل وإطارات وزوايا وأشكال ورموز — كلها قابلة للتلوين والتمديد">
        <div className="scroll-thin flex gap-1 overflow-x-auto pb-1">
          {SHAPE_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[12px] transition ${
                cat === c.id ? 'bg-gold-400 font-bold text-ink-950' : 'border border-white/10 bg-ink-900 text-stone-400'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {SHAPE_LIBRARY.filter((s) => s.cat === cat).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onAddShape(s.id)}
              className="rounded-xl border border-white/10 bg-ink-900 p-1.5 transition hover:border-gold-500/50"
            >
              <Preview kind={s.id} />
              <div className="mt-1 truncate text-[11px] text-stone-400">{s.label}</div>
            </button>
          ))}
        </div>
      </Section>
    </>
  );
}

// ===== components/ControlPanel.jsx =====












const PANEL_TABS = [
  { id: 'templates', label: 'القوالب', icon: '★' },
  { id: 'typography', label: 'النصوص', icon: 'ت' },
  { id: 'compositing', label: 'الصور', icon: '◐' },
  { id: 'shapes', label: 'الزخارف', icon: '✤' },
  { id: 'library', label: 'المكتبة', icon: '✚' },
  { id: 'palettes', label: 'الخلفيات', icon: '▦' },
  { id: 'layers', label: 'المؤثرات', icon: '☄' },
  { id: 'logo', label: 'الشعار', icon: '◈' },
  { id: 'elements', label: 'العناصر', icon: '❏' },
];

const PANEL_MIN = 20;
const PANEL_MAX = 78;
const PANEL_DEFAULT = 34;
const PANEL_TALL = 66;

function useIsDesktop() {
  const q = '(min-width: 1024px)';
  const [d, setD] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setD(m.matches);
    m.addEventListener?.('change', f);
    return () => m.removeEventListener?.('change', f);
  }, []);
  return d;
}

function loadPanelHeight() {
  try {
    const v = Number(localStorage.getItem('cover.panelH'));
    if (v >= PANEL_MIN && v <= PANEL_MAX) return v;
  } catch (e) {}
  return PANEL_DEFAULT;
}

function ControlPanel(props) {
  const [localTab] = useState('templates');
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
      const pct = Math.max(PANEL_MIN, Math.min(PANEL_MAX, ((box.bottom - ev.clientY) / box.height) * 100));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => props.onResize(pct));
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      props.onResizeEnd?.();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // على الهاتف: لوحة أسفل التصميم (التصميم يبقى ظاهراً في الأعلى) — على الحاسوب: مثبتة بجانبه
  return (
    <aside
      ref={asideRef}
      className={`w-full shrink-0 flex-col border-t border-white/10 bg-ink-900 lg:flex lg:h-auto lg:w-[380px] lg:border-l lg:border-t-0 lg:border-white/5 ${
        props.open ? 'flex' : 'hidden'
      }`}
      style={isDesktop ? undefined : { height: `${props.heightPct}%` }}
    >
      {/* مقبض السحب: اسحبه للأعلى أو للأسفل لتغيير مساحة التصميم */}
      <div
        className="flex shrink-0 touch-none justify-center pb-0.5 lg:hidden"
        style={{ cursor: 'row-resize', paddingTop: 6 }}
        onPointerDown={startDrag}
        title="اسحب لتغيير حجم اللوحة"
      >
        <span className="w-12 rounded-full" style={{ height: 4, background: 'rgba(255,255,255,0.25)' }} />
      </div>
      <div
        className="flex shrink-0 touch-none items-center justify-between gap-2 border-b border-white/5 px-3 pb-0.5 lg:px-4 lg:py-3"
        onPointerDown={(e) => !e.target.closest('button') && startDrag(e)}
      >
        <div className="flex items-center gap-2 text-[14px] font-bold text-gold-300 lg:text-[15px]">
          <span>{current?.icon}</span>
          {current?.label}
        </div>
        <div className="flex items-center gap-1 lg:hidden">
          <button
            type="button"
            onClick={props.onToggleTall}
            className="rounded-lg px-2.5 py-1 text-[12px] text-stone-400 hover:bg-white/5"
            title="تكبير/تصغير اللوحة"
          >
            {props.heightPct > 50 ? '⬇ تصغير' : '⬆ تكبير'}
          </button>
          <button
            type="button"
            onClick={props.onClose}
            className="rounded-lg px-2.5 py-1 text-[12px] text-stone-400 hover:bg-white/5"
            title="إغلاق اللوحة"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="scroll-thin min-h-0 flex-1 space-y-4 overflow-y-auto p-3 lg:p-4">
        {tab === 'elements' && (
          <ElementsTab
            texts={props.texts}
            images={props.images}
            shapes={props.shapes}
            logo={props.logo}
            selectedIds={props.selectedIds}
            onSelect={props.onSelect}
            onChangeText={props.onChangeText}
            onChangeNode={props.onChangeNode}
            onMoveImage={props.onMoveImage}
            onRemoveImage={props.onRemoveImage}
            onDuplicate={props.onDuplicate}
          />
        )}
        {tab === 'shapes' && (
          <ShapesTab
            shapes={props.shapes}
            selectedId={props.selectedId}
            onAddShape={props.onAddShape}
            onChangeShape={props.onChangeNode}
            onRemoveShape={props.onRemoveShape}
            onDuplicate={props.onDuplicate}
            focusSignal={props.focusSignal}
            frame={props.frame}
            onChangeFrame={props.onChangeFrame}
          />
        )}
        {tab === 'templates' && <TemplatesTab onApplyTemplate={props.onApplyTemplate} activeTemplateId={props.activeTemplateId} sample={props.titleText} getDoc={props.getDoc} onNotify={props.onNotify} />}
        {tab === 'typography' && (
          <TypographyTab
            texts={props.texts}
            onChangeText={props.onChangeText}
            onSelect={props.onSelect}
            openSlot={props.openSlot}
            onOpenSlot={props.onOpenSlot}
            focusSignal={props.focusSignal}
          />
        )}
        {tab === 'compositing' && (
          <CompositingTab
            images={props.images}
            selectedId={props.selectedId}
            onSelect={props.onSelect}
            onAddImage={props.onAddImage}
            onChangeNode={props.onChangeNode}
            onRemoveImage={props.onRemoveImage}
            onMoveImage={props.onMoveImage}
            autoColors={props.autoColors}
            onToggleAutoColors={props.onToggleAutoColors}
            onSuggestColors={props.onSuggestColors}
            paletteLight={props.paletteLight}
            onOpenCutout={props.onOpenCutout}
            focusSignal={props.focusSignal}
          />
        )}
        {tab === 'library' && <LibraryTab onAddImage={props.onAddImage} />}
        {tab === 'palettes' && (
          <PalettesTab
            paletteId={props.paletteId}
            customPalette={props.customPalette}
            onChangePalette={props.onChangePalette}
            background={props.background}
            onSetBackground={props.onSetBackground}
            onChangeBackground={props.onChangeBackground}
            onRemoveBackground={props.onRemoveBackground}
            onSuggestColors={props.onSuggestColors}
          />
        )}
        {tab === 'layers' && (
          <LayersTab
            layers={props.layers}
            onChangeLayer={props.onChangeLayer}
            onResetLayers={props.onResetLayers}
            textAboveLayers={props.textAboveLayers}
            onToggleTextAbove={props.onToggleTextAbove}
            grade={props.grade}
            onChangeGrade={props.onChangeGrade}
          />
        )}
        {tab === 'logo' && (
          <LogoTab logo={props.logo} onSetLogo={props.onSetLogo} onChangeNode={props.onChangeNode} onRemoveLogo={props.onRemoveLogo} onSelect={props.onSelect} />
        )}
      </div>
    </aside>
  );
}

// ===== components/SideRail.jsx =====



function RailButton({ icon, label, onClick, active, disabled, gold, badge }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={`relative flex w-full shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] leading-tight transition disabled:opacity-25 ${
        gold
          ? 'bg-gold-400 font-bold text-ink-950 hover:bg-gold-300'
          : active
          ? 'bg-gold-400/15 text-gold-300'
          : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
      }`}
    >
      <span className="text-[17px] leading-none">{icon}</span>
      <span className="w-full truncate px-0.5 text-center">{label}</span>
      {badge > 0 && (
        <span className="absolute left-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold-500 px-1 text-[9px] font-bold text-ink-950">{badge}</span>
      )}
    </button>
  );
}

/** العمود الجانبي الأيمن: تبويبات القوائم + الأوامر — بالطول لترك أكبر مساحة للتصميم */
function SideRail({
  tab, panelOpen, onTab, layersCount,
  onWizard, onShuffle, onUndo, onRedo, canUndo, canRedo, onPreview, onMockup, onOpen, onSave, onExport, exporting,
}) {
  return (
    <nav className="scroll-thin z-40 flex h-full w-16 shrink-0 flex-col items-center gap-1 overflow-y-auto border-l border-white/5 bg-ink-900 px-1.5 py-2">
      <div className="mb-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-600 text-lg font-bold text-ink-950" title="استوديو الأغلفة — تطوير أبو عبدالله الشامي">
        غ
      </div>

      {PANEL_TABS.map((t) => (
        <RailButton
          key={t.id}
          icon={t.icon}
          label={t.label}
          active={tab === t.id && panelOpen}
          badge={t.id === 'layers' ? layersCount : 0}
          onClick={() => onTab(t.id)}
        />
      ))}

      <div className="my-1 h-px w-8 shrink-0 bg-white/10" />

      <RailButton icon="✦" label="المعالج" onClick={onWizard} />
      <RailButton icon="🎲" label="تصميم آخر" onClick={onShuffle} />
      <RailButton icon="↶" label="تراجع" onClick={onUndo} disabled={!canUndo} />
      <RailButton icon="↷" label="إعادة" onClick={onRedo} disabled={!canRedo} />
      <RailButton icon="👁" label="مشاهدة" onClick={onPreview} />
      <RailButton icon="📖" label="مجسّم" onClick={onMockup} />
      <RailButton icon="📂" label="فتح" onClick={onOpen} />
      <RailButton icon="💾" label="حفظ" onClick={onSave} />
      <RailButton icon="⬇" label={exporting ? '…' : 'تحميل'} onClick={onExport} gold disabled={exporting} />
    </nav>
  );
}

// ===== components/TopBar.jsx =====

const ALIGN = [
  { id: 'right', icon: '⇥', title: 'محاذاة لليمين' },
  { id: 'centerH', icon: '⇔', title: 'توسيط أفقي' },
  { id: 'left', icon: '⇤', title: 'محاذاة لليسار' },
  { id: 'top', icon: '⤒', title: 'محاذاة للأعلى' },
  { id: 'centerV', icon: '⇕', title: 'توسيط عمودي' },
  { id: 'bottom', icon: '⤓', title: 'محاذاة للأسفل' },
];

function Btn({ children, onClick, title, danger, active }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`grid h-9 min-w-9 shrink-0 place-items-center rounded-lg px-1.5 text-[15px] transition ${
        danger ? 'text-red-300 hover:bg-red-950/60' : active ? 'bg-gold-400/20 text-gold-300' : 'text-stone-300 hover:bg-white/10 hover:text-gold-200'
      }`}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-white/10" />;

/**
 * شريط رفيع أعلى مساحة التصميم (لا يغطي التصميم):
 * أدوات العنصر المحدد (محاذاة، أسهم تحريك، مغناطيس، تكرار، قفل، حذف) + التكبير.
 */
function TopBar({
  count, label, onAlign, onNudge, onDuplicate, canDuplicate, onDelete, onLock, onDeselect, onOpenProps,
  snapping, onToggleSnapping, multiSelect, onToggleMulti, zoom, onZoom,
}) {
  return (
    <div className="scroll-thin flex h-12 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-white/5 bg-ink-900/90 px-2">
      {count > 0 ? (
        <>
          <button type="button" onClick={onOpenProps} className="shrink-0 whitespace-nowrap rounded-lg bg-gold-400/10 px-2.5 py-1.5 text-[12px] text-gold-300" title="فتح الخصائص">
            ✎ {count > 1 ? `${count} عناصر` : label}
          </button>
          <Sep />
          {ALIGN.map((a) => (
            <Btn key={a.id} title={a.title} onClick={() => onAlign(a.id)}>{a.icon}</Btn>
          ))}
          <Sep />
          <Btn title="تحريك للأعلى" onClick={() => onNudge(0, -4)}>↑</Btn>
          <Btn title="تحريك للأسفل" onClick={() => onNudge(0, 4)}>↓</Btn>
          <Btn title="تحريك لليمين" onClick={() => onNudge(4, 0)}>→</Btn>
          <Btn title="تحريك لليسار" onClick={() => onNudge(-4, 0)}>←</Btn>
          <Sep />
          <Btn title={snapping ? 'المحاذاة الذكية مفعّلة' : 'المحاذاة الذكية معطّلة'} onClick={onToggleSnapping} active={snapping}>🧲</Btn>
          {canDuplicate && <Btn title="تكرار" onClick={onDuplicate}>⧉</Btn>}
          <Btn title="قفل" onClick={onLock}>🔒</Btn>
          <Btn title="حذف / إخفاء" onClick={onDelete} danger>🗑</Btn>
          <Btn title="إلغاء التحديد" onClick={onDeselect}>✕</Btn>
        </>
      ) : (
        <>
          <span className="min-w-0 truncate px-1 text-[11.5px] text-stone-500">اضغط عنصراً لتحديده · نقرتان لخصائصه</span>
          <Btn title={snapping ? 'المحاذاة الذكية مفعّلة' : 'المحاذاة الذكية معطّلة'} onClick={onToggleSnapping} active={snapping}>🧲</Btn>
        </>
      )}
      <Btn title="تحديد متعدد باللمس" onClick={onToggleMulti} active={multiSelect}>⧈</Btn>

      <div className="mr-auto flex shrink-0 items-center gap-0.5 pr-2">
        <Btn title="تصغير" onClick={() => onZoom(-1)}>−</Btn>
        <button type="button" onClick={() => onZoom(0)} className="w-12 shrink-0 text-center text-[12px] tabular-nums text-stone-300" dir="ltr" title="ملاءمة">
          {Math.round(zoom * 100)}%
        </button>
        <Btn title="تكبير" onClick={() => onZoom(1)}>+</Btn>
      </div>
    </div>
  );
}

// ===== components/QuickBar.jsx =====





const QB_SELECT =
  'h-8 shrink-0 rounded-lg border border-white/10 bg-ink-950 px-2 text-[12px] text-stone-200 outline-none focus:border-gold-500/60';

function QbLabel({ children }) {
  return <span className="shrink-0 text-[10.5px] text-stone-500">{children}</span>;
}

/**
 * شريط سريع رفيع أسفل شريط الأدوات (لا يغطي التصميم):
 * للنص: الخط، الحجم، اللون، التأثير، الظل.  للصورة/الزخرفة: الحجم والشفافية.
 */
function QuickBar({ kind, value, onChange }) {
  if (!value) return null;

  if (kind === 'text') {
    const size = value.size || 40;
    const stepSize = (dir) => onChange({ size: Math.max(12, Math.min(260, size + dir * 2)) });
    return (
      <div className="scroll-thin flex h-11 shrink-0 items-center gap-2 overflow-x-auto border-b border-white/5 bg-ink-800/80 px-2">
        <select
          className={`${QB_SELECT} max-w-[128px]`}
          value={value.font}
          onChange={(e) => onChange({ font: e.target.value, weight: closestWeight(e.target.value, value.weight) })}
          style={{ fontFamily: `"${value.font}"` }}
        >
          {ARABIC_FONTS.map((f) => (
            <option key={f.family} value={f.family}>{f.label}</option>
          ))}
        </select>
        <div className="flex shrink-0 items-center gap-1">
          <StepButton dir={-1} onStep={stepSize} disabled={size <= 12} />
          <span className="w-9 text-center text-[12px] tabular-nums text-stone-200" dir="ltr">{size}</span>
          <StepButton dir={1} onStep={stepSize} disabled={size >= 260} />
        </div>
        <label className="flex shrink-0 items-center gap-1.5">
          <QbLabel>لون</QbLabel>
          <input type="color" className="h-7 w-7 cursor-pointer rounded-md border border-white/15 bg-transparent p-0" value={value.color} onChange={(e) => onChange({ color: e.target.value })} />
        </label>
        <select className={QB_SELECT} value={value.effect || 'none'} onChange={(e) => onChange({ effect: e.target.value })}>
          {TEXT_EFFECTS.map((fx) => (
            <option key={fx.id} value={fx.id}>✦ {fx.label}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onChange({ shadow: !value.shadow })}
          className={`h-8 shrink-0 rounded-lg px-2.5 text-[12px] ${value.shadow ? 'bg-gold-400/20 text-gold-200' : 'border border-white/10 text-stone-400'}`}
        >
          ظل
        </button>
      </div>
    );
  }

  // صورة / زخرفة / شعار
  const isShape = kind === 'shape';
  const scale = value.scale ?? 1;
  const opacity = value.opacity ?? 1;
  const stepScale = (dir) => {
    if (isShape) {
      const f = dir > 0 ? 1.05 : 1 / 1.05;
      onChange({ width: Math.max(10, value.width * f), height: Math.max(4, value.height * f) });
    } else onChange({ scale: Math.max(0.1, Math.min(3, Math.round((scale + dir * 0.03) * 100) / 100)) });
  };
  const stepOpacity = (dir) => onChange({ opacity: Math.max(0.05, Math.min(1, Math.round((opacity + dir * 0.05) * 100) / 100)) });
  return (
    <div className="scroll-thin flex h-11 shrink-0 items-center gap-3 overflow-x-auto border-b border-white/5 bg-ink-800/80 px-2">
      <div className="flex shrink-0 items-center gap-1">
        <QbLabel>الحجم</QbLabel>
        <StepButton dir={-1} onStep={stepScale} />
        {!isShape && <span className="w-10 text-center text-[12px] tabular-nums text-stone-200" dir="ltr">{Math.round(scale * 100)}%</span>}
        <StepButton dir={1} onStep={stepScale} />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <QbLabel>الشفافية</QbLabel>
        <StepButton dir={-1} onStep={stepOpacity} disabled={opacity <= 0.05} />
        <span className="w-10 text-center text-[12px] tabular-nums text-stone-200" dir="ltr">{Math.round(opacity * 100)}%</span>
        <StepButton dir={1} onStep={stepOpacity} disabled={opacity >= 1} />
      </div>
      <button type="button" onClick={() => onChange({ rotation: 0 })} className="h-8 shrink-0 rounded-lg border border-white/10 px-2.5 text-[12px] text-stone-400">
        تصفير الدوران
      </button>
      {isShape && (
        <label className="flex shrink-0 items-center gap-1.5">
          <QbLabel>لون</QbLabel>
          <input type="color" className="h-7 w-7 cursor-pointer rounded-md border border-white/15 bg-transparent p-0" value={value.fill && value.fill.startsWith('#') ? value.fill : '#d4af6a'} onChange={(e) => onChange({ fill: e.target.value })} />
        </label>
      )}
    </div>
  );
}

// ===== components/QuickWizard.jsx =====






/**
 * معالج الغلاف السريع: العنوان + المؤلف + النوع (+ صورة / خلفية AI اختيارية)
 * ← يصمّم الغلاف كاملاً بنقرة واحدة.
 */
function QuickWizard({ onRun, onClose }) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('horror');
  const [file, setFile] = useState(null);
  const [removeBg, setRemoveBg] = useState(true);
  const [useAI, setUseAI] = useState(false);
  const [aiPrompt, setAiPrompt] = useState(AI_PRESETS[0].prompt);
  const [progress, setProgress] = useState(null);

  const busy = !!progress;

  const run = async () => {
    setProgress({ label: 'جارٍ التصميم…', percent: 5 });
    try {
      await onRun(
        { title: title.trim(), author: author.trim(), category, file, removeBg, aiPrompt: useAI ? aiPrompt : '' },
        (label, percent) => setProgress({ label, percent: percent ?? 50 })
      );
      onClose();
    } catch (err) {
      setProgress(null);
      alert(err?.message || 'حدث خطأ');
    }
  };

  const input = 'w-full rounded-xl border border-white/10 bg-ink-900 px-4 py-3 text-[15px] text-stone-100 outline-none placeholder:text-stone-600 focus:border-gold-500/60';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="scroll-thin max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-gold-500/20 bg-ink-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gold-300">✦ المعالج السريع</h2>
            <p className="mt-1 text-[13px] text-stone-400">اكتب بيانات كتابك واختر نوعه، وسنصمّم الغلاف لك — ثم عدّل ما تشاء.</p>
          </div>
          {!busy && (
            <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-stone-500 hover:bg-white/5 hover:text-stone-200">✕</button>
          )}
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-[12px] text-stone-400">عنوان الكتاب</span>
            <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: ظلال المدينة الأخيرة" autoFocus />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12px] text-stone-400">اسم المؤلف أو العنوان الفرعي</span>
            <input className={input} value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="مثال: رواية — أحمد محمد" />
          </label>

          <div>
            <span className="mb-1.5 block text-[12px] text-stone-400">نوع الكتاب</span>
            <div className="grid grid-cols-3 gap-2">
              {TEMPLATE_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`rounded-xl py-2.5 text-[13px] transition ${
                    category === c.id ? 'bg-gold-400 font-bold text-ink-950' : 'border border-white/10 bg-ink-800 text-stone-300 hover:border-gold-500/40'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/5 bg-ink-800/60 p-4">
            <span className="mb-2 block text-[12px] text-stone-400">صورة رئيسية (اختياري) — شخص أو عنصر</span>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-gold-600/40 px-4 py-3 hover:border-gold-400">
              <span className="text-lg text-gold-300">＋</span>
              <span className="truncate text-[13px] text-stone-300">{file ? file.name : 'اختر صورة'}</span>
              <input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </label>
            {file && (
              <div className="mt-3">
                <Toggle checked={removeBg} onChange={setRemoveBg} label="إزالة خلفية الصورة تلقائياً" small />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/5 bg-ink-800/60 p-4">
            <Toggle checked={useAI} onChange={setUseAI} label="توليد خلفية بالذكاء الاصطناعي (اختياري)" small />
            {useAI && (
              <div className="mt-3 space-y-2">
                <select
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-stone-200 outline-none"
                >
                  {AI_PRESETS.map((p) => (
                    <option key={p.label} value={p.prompt}>{p.label}</option>
                  ))}
                </select>
                <p className="text-[11px] text-stone-500">يستغرق 15–60 ثانية ويحتاج إنترنت.</p>
              </div>
            )}
          </div>

          {busy ? (
            <ProgressBar percent={progress.percent} label={progress.label} />
          ) : (
            <button
              type="button"
              onClick={run}
              className="w-full rounded-2xl bg-gradient-to-l from-gold-300 to-gold-500 py-3.5 text-[15px] font-bold text-ink-950 shadow-[0_10px_40px_rgba(212,175,106,.3)] transition hover:brightness-110"
            >
              صمّم الغلاف
            </button>
          )}
          {!busy && (
            <button type="button" onClick={onClose} className="w-full text-[12px] text-stone-500 hover:text-stone-300">
              تخطَّ وابدأ بغلاف فارغ
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== components/CutoutEditor.jsx =====







const PREVIEW_MAX = 1000;
const UNDO_LIMIT = 10;
const BACKDROPS = [
  { id: 'checker', label: 'شفاف' },
  { id: '#000000', label: 'أسود' },
  { id: '#ffffff', label: 'أبيض' },
  { id: '#c8102e', label: 'أحمر' },
  { id: '#1e6bd6', label: 'أزرق' },
];

/**
 * محرر القص اليدوي: فرشاة ممحاة/استعادة + تحسين الحواف + إعادة الكشف بدقة عالية.
 * يحفظ: الصورة المفرّغة + القناع (لإعادة التحرير لاحقاً).
 */
function CutoutEditor({ item, onSave, onClose }) {
  const viewRef = useRef(null);
  const work = useRef({ original: null, base: null, edits: null, prevOriginal: null, scale: 1 });
  const undoStack = useRef([]);
  const drawing = useRef(null);
  const raf = useRef(0);

  const [status, setStatus] = useState({ loading: true, label: 'تحميل الصورة…', percent: 0, error: null });
  const [params, setParams] = useState({ ...DEFAULT_REFINE, ...(item.cutParams || {}) });
  const [tool, setTool] = useState('erase');
  const [brush, setBrush] = useState(40);
  const [softness, setSoftness] = useState(0.5);
  const [backdrop, setBackdrop] = useState('checker');
  const [showMask, setShowMask] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [cursor, setCursor] = useState(null);

  // ── رسم المعاينة (مخفّضة الدقة لسرعة الاستجابة) ──
  const render = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const w = work.current;
      const view = viewRef.current;
      if (!w.original || !view) return;
      const pw = w.prevOriginal.width, ph = w.prevOriginal.height;
      if (view.width !== pw) view.width = pw;
      if (view.height !== ph) view.height = ph;
      const ctx = view.getContext('2d');
      ctx.clearRect(0, 0, pw, ph);
      const mask = combineMask(w.base, w.edits, pw, ph);
      if (showMask) {
        ctx.drawImage(mask, 0, 0);
        return;
      }
      ctx.drawImage(refineCutout(w.prevOriginal, mask, params, w.scale), 0, 0);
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
      scale,
    };
    undoStack.current = [];
    setUndoCount(0);
  };

  const runAI = async (quality) => {
    setStatus({ loading: true, label: 'تحميل محرك التفريغ…', percent: 0, error: null });
    try {
      const { original, mask } = await aiMask(item.originalSrc || item.src, (p) => setStatus((s) => ({ ...s, label: p.label, percent: p.percent })), quality);
      setupFrom(original, mask);
      setStatus({ loading: false, label: '', percent: 100, error: null });
      render();
    } catch (err) {
      setStatus({ loading: false, label: '', percent: 0, error: err?.message || 'تعذّر الكشف' });
    }
  };

  // ── التحميل الأولي ──
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (item.maskSrc) {
          const original = toWorkCanvas(await loadImage(item.originalSrc || item.src));
          const maskImg = await loadImage(item.maskSrc);
          const base = makeCanvas(original.width, original.height);
          base.getContext('2d').drawImage(maskImg, 0, 0, base.width, base.height);
          if (!alive) return;
          setupFrom(original, base);
          setStatus({ loading: false, label: '', percent: 100, error: null });
          render();
        } else if (item.cutout && !item.originalSrc) {
          // لدينا الصورة المفرّغة فقط (من المكتبة مثلاً) — نستخدم شفافيتها كقناع
          const img = await loadImage(item.src);
          const original = toWorkCanvas(img);
          if (!alive) return;
          setupFrom(original, alphaToMask(original, original.width, original.height));
          setStatus({ loading: false, label: '', percent: 100, error: null });
          render();
        } else {
          await runAI(getCutQuality());
        }
      } catch (err) {
        if (alive) setStatus({ loading: false, label: '', percent: 0, error: err?.message || 'تعذّر تحميل الصورة' });
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── الفرشاة ──
  const toWork = (e) => {
    const rect = viewRef.current.getBoundingClientRect();
    const w = work.current.original;
    return {
      x: ((e.clientX - rect.left) / rect.width) * w.width,
      y: ((e.clientY - rect.top) / rect.height) * w.height,
      ratio: w.width / rect.width,
    };
  };

  const stamp = (x, y, radius) => {
    const ctx = work.current.edits.getContext('2d');
    const color = tool === 'erase' ? '0,0,0' : '255,255,255';
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(${color},1)`);
    g.addColorStop(Math.max(0.01, 1 - softness), `rgba(${color},1)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  const onPointerDown = (e) => {
    if (status.loading || !work.current.edits) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const ed = work.current.edits;
    undoStack.current.push(ed.getContext('2d').getImageData(0, 0, ed.width, ed.height));
    if (undoStack.current.length > UNDO_LIMIT) undoStack.current.shift();
    setUndoCount(undoStack.current.length);
    const p = toWork(e);
    drawing.current = p;
    stamp(p.x, p.y, (brush / 2) * p.ratio);
    render();
  };

  const onPointerMove = (e) => {
    const rect = viewRef.current?.getBoundingClientRect();
    if (rect) setCursor({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    if (!drawing.current) return;
    const p = toWork(e);
    const last = drawing.current;
    const radius = (brush / 2) * p.ratio;
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    const steps = Math.max(1, Math.ceil(dist / (radius * 0.3)));
    for (let i = 1; i <= steps; i++) stamp(last.x + ((p.x - last.x) * i) / steps, last.y + ((p.y - last.y) * i) / steps, radius);
    drawing.current = p;
    render();
  };

  const onPointerUp = () => {
    drawing.current = null;
  };

  const undo = () => {
    const snap = undoStack.current.pop();
    if (!snap) return;
    work.current.edits.getContext('2d').putImageData(snap, 0, 0);
    setUndoCount(undoStack.current.length);
    render();
  };

  const clearEdits = () => {
    const ed = work.current.edits;
    if (!ed) return;
    undoStack.current.push(ed.getContext('2d').getImageData(0, 0, ed.width, ed.height));
    ed.getContext('2d').clearRect(0, 0, ed.width, ed.height);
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

  const checker = 'conic-gradient(#2a2622 25%, #1b1815 0 50%, #2a2622 0 75%, #1b1815 0) 0 0 / 22px 22px';
  const setP = (patch) => setParams((p) => ({ ...p, ...patch }));

  return (
    <div className="fixed inset-0 z-50 flex flex-col-reverse bg-black/85 backdrop-blur-sm lg:flex-row">
      {/* لوحة الأدوات */}
      <aside className="scroll-thin flex h-[48%] w-full shrink-0 flex-col gap-4 overflow-y-auto border-t border-white/10 bg-ink-900 p-4 lg:h-auto lg:w-[330px] lg:border-l lg:border-t-0 lg:p-5">
        <div>
          <h2 className="text-lg font-bold text-gold-300">✂ محرر القص</h2>
          <p className="mt-1 text-[12px] leading-relaxed text-stone-400">
            امسح ما تبقّى من الخلفية بالممحاة، واسترجع ما حُذف خطأً بأداة الاستعادة.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[['erase', '⌫ ممحاة'], ['restore', '🖌 استعادة']].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTool(id)}
              className={`rounded-xl py-2.5 text-[13px] transition ${tool === id ? 'bg-gold-400 font-bold text-ink-950' : 'border border-white/10 bg-ink-800 text-stone-300'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <RangeField label="حجم الفرشاة" min={4} max={300} value={brush} onChange={setBrush} format={(v) => `${v}px`} />
        <RangeField label="نعومة الفرشاة" min={0} max={0.95} step={0.01} value={softness} onChange={setSoftness} format={(v) => `${Math.round(v * 100)}%`} />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={undo} disabled={!undoCount} className="rounded-xl border border-white/10 bg-ink-800 py-2 text-[12px] text-stone-300 disabled:opacity-30">
            ↶ تراجع ({undoCount})
          </button>
          <button type="button" onClick={clearEdits} className="rounded-xl border border-white/10 bg-ink-800 py-2 text-[12px] text-stone-300">
            مسح تعديلات الفرشاة
          </button>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/5 bg-ink-800/60 p-3">
          <div className="text-[12px] font-bold text-stone-300">تحسين الحواف</div>
          <RangeField label="حدّة الحواف" min={0} max={1} step={0.01} value={params.hardness} onChange={(hardness) => setP({ hardness })} format={(v) => `${Math.round(v * 100)}%`} />
          <RangeField label="تقليص الحواف (يزيل الهالة)" min={0} max={8} step={0.1} value={params.shrink} onChange={(shrink) => setP({ shrink })} format={(v) => `${v.toFixed(1)}px`} />
          <RangeField label="تنعيم الحافة" min={0} max={6} step={0.1} value={params.feather} onChange={(feather) => setP({ feather })} format={(v) => `${v.toFixed(1)}px`} />
          <Toggle checked={params.decontaminate} onChange={(decontaminate) => setP({ decontaminate })} label="إزالة الهالة اللونية حول الشعر والحواف" small />
          <button type="button" onClick={() => setParams({ ...DEFAULT_REFINE })} className="text-[11px] text-stone-500 hover:text-stone-300">
            إعادة القيم الافتراضية
          </button>
        </div>

        <div className="space-y-2 rounded-2xl border border-white/5 bg-ink-800/60 p-3">
          <div className="text-[12px] font-bold text-stone-300">إعادة الكشف بالذكاء الاصطناعي</div>
          <div className="grid grid-cols-3 gap-1.5">
            {QUALITY_MODES.map((q) => (
              <button
                key={q.id}
                type="button"
                disabled={status.loading}
                onClick={() => {
                  setCutQuality(q.id);
                  runAI(q.id);
                }}
                className="rounded-lg border border-white/10 bg-ink-900 py-2 text-[11.5px] text-stone-300 hover:border-gold-500/50 disabled:opacity-30"
              >
                {q.label}
              </button>
            ))}
          </div>
          <p className="text-[10.5px] text-stone-500">يُلغي تعديلات الفرشاة ويعيد الكشف من الصورة الأصلية.</p>
        </div>

        <div className="space-y-2">
          <div className="text-[12px] text-stone-400">خلفية المعاينة</div>
          <div className="flex flex-wrap gap-1.5">
            {BACKDROPS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBackdrop(b.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] ${backdrop === b.id ? 'bg-gold-400 text-ink-950' : 'border border-white/10 text-stone-400'}`}
              >
                {b.label}
              </button>
            ))}
          </div>
          <Toggle checked={showMask} onChange={setShowMask} label="عرض القناع (أبيض = يبقى)" small />
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={save}
            disabled={status.loading || saving || !!status.error}
            className="rounded-xl bg-gold-400 py-3 text-[14px] font-bold text-ink-950 hover:bg-gold-300 disabled:opacity-40"
          >
            {saving ? 'جارٍ الحفظ…' : '✓ حفظ القص'}
          </button>
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 py-3 text-[14px] text-stone-300 hover:bg-white/5">
            إلغاء
          </button>
        </div>
      </aside>

      {/* منطقة الرسم */}
      <main className="relative grid min-h-0 min-w-0 flex-1 place-items-center p-3 lg:p-6">
        {status.loading && (
          <div className="w-80 rounded-2xl border border-white/10 bg-ink-900 p-5">
            <ProgressBar percent={status.percent} label={status.label} />
          </div>
        )}
        {status.error && <div className="rounded-2xl border border-red-900/50 bg-red-950/40 p-5 text-red-200">{status.error}</div>}
        <div
          className={`relative max-h-full max-w-full ${status.loading || status.error ? 'hidden' : ''}`}
          style={{ background: backdrop === 'checker' ? checker : backdrop, lineHeight: 0 }}
        >
          <canvas
            ref={viewRef}
            className="block max-h-[calc(52dvh-24px)] max-w-full touch-none lg:max-h-[calc(100vh-48px)]"
            style={{ cursor: 'none' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={() => {
              onPointerUp();
              setCursor(null);
            }}
          />
          {cursor && work.current.original && (
            <div
              className="pointer-events-none absolute rounded-full border-2"
              style={{
                left: cursor.x,
                top: cursor.y,
                width: brush,
                height: brush,
                transform: 'translate(-50%, -50%)',
                borderColor: tool === 'erase' ? '#ff4d6d' : '#4dffa6',
                boxShadow: '0 0 0 1px rgba(0,0,0,.6)',
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}

// ===== components/MockupStudio.jsx =====






function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-xl border px-3 py-2 text-[12px] ${
        active ? 'border-gold-400 bg-gold-400/15 font-bold text-gold-200' : 'border-white/10 bg-ink-900 text-stone-300'
      }`}
    >
      {children}
    </button>
  );
}

/** شاشة المجسّمات: كتاب قائم، كتاب مسطّح، مجلة مفتوحة، دفتر — مع تحميل PNG */
function MockupStudio({ cover, title, onClose, onDone }) {
  const hostRef = useRef(null);
  const [kind, setKind] = useState('book3d');
  const [backdrop, setBackdrop] = useState('studio');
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
      c.style.borderRadius = '12px';
      if (backdrop === 'transparent') c.style.background = 'repeating-conic-gradient(#3a3a3a 0 25%,#262626 0 50%) 0 0/24px 24px';
      setShown(c);
    });
    return () => cancelAnimationFrame(id);
  }, [cover, kind, backdrop, angle, spread, band, title]);
  useFitCanvas(hostRef, shown);

  const download = async () => {
    if (!outRef.current || busy) return;
    setBusy(true);
    try {
      const blob = await new Promise((res, rej) => outRef.current.toBlob((b) => (b ? res(b) : rej(new Error('فشل إنشاء الصورة'))), 'image/png'));
      const name = `${(title || 'غلاف').replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 50)} - ${MOCKUP_KINDS.find((k) => k.id === kind)?.label}.png`;
      await downloadBlob(blob, name);
      onDone?.('تم تحميل المجسّم');
    } catch (e) {
      onDone?.('تعذّر تحميل المجسّم', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink-950">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/5 p-3">
        <button type="button" onClick={onClose} className="rounded-xl border border-white/15 px-4 py-2 text-[13px] text-stone-200">
          ✕ رجوع
        </button>
        <div className="text-[14px] font-bold text-gold-200">مجسّم التصميم</div>
        <button type="button" onClick={download} disabled={busy} className="rounded-xl bg-gold-400 px-4 py-2 text-[13px] font-bold text-ink-950 disabled:opacity-50">
          {busy ? '…' : '⬇ تحميل'}
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div ref={hostRef} className="absolute inset-0 grid place-items-center" />
      </div>

      <div className="scroll-thin max-h-[42%] shrink-0 space-y-3 overflow-y-auto border-t border-white/5 bg-ink-900/80 p-3">
        <div className="scroll-thin flex gap-2 overflow-x-auto pb-1">
          {MOCKUP_KINDS.map((k) => (
            <Chip key={k.id} active={kind === k.id} onClick={() => setKind(k.id)}>
              <span className="me-1">{k.icon}</span>
              {k.label}
            </Chip>
          ))}
        </div>
        <div className="scroll-thin flex gap-2 overflow-x-auto pb-1">
          {MOCKUP_BACKDROPS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBackdrop(b.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[12px] ${
                backdrop === b.id ? 'border-gold-400 text-gold-200' : 'border-white/10 text-stone-400'
              }`}
            >
              <span className="h-5 w-5 rounded-md border border-white/20" style={{ background: b.sw }} />
              {b.label}
            </button>
          ))}
        </div>
        {kind === 'book3d' && <RangeField label="زاوية الكتاب" min={8} max={50} value={angle} onChange={setAngle} format={(v) => `${v}°`} defaultValue={28} />}
        {kind === 'magazine' && (
          <Toggle checked={spread} onChange={setSpread} label="التصميم ممتد على الصفحتين (بدل صفحة مقال)" small />
        )}
        {kind === 'notebook' && <Toggle checked={band} onChange={setBand} label="شريط مطاطي" small />}
      </div>
    </div>
  );
}

// ===== components/App.jsx =====






























const uid = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

const DEFAULT_TEXTS = {
  title: {
    ...TEXT_EFFECT_DEFAULTS,
    text: 'ظلال المدينة الأخيرة',
    font: 'Aref Ruqaa',
    weight: 700,
    size: 128,
    lineHeight: 1.15,
    color: '#ecd9a6',
    width: 880,
    x: COVER_W / 2,
    y: 150,
    rotation: 0,
    shadow: true,
  },
  subtitle: {
    ...TEXT_EFFECT_DEFAULTS,
    text: 'رواية\nاسم المؤلف',
    font: 'Tajawal',
    weight: 500,
    size: 46,
    lineHeight: 1.6,
    color: '#cdbb95',
    width: 760,
    x: COVER_W / 2,
    y: 1250,
    rotation: 0,
    shadow: true,
  },
  tag: {
    ...TEXT_EFFECT_DEFAULTS,
    visible: false,
    text: 'رواية',
    font: 'Tajawal',
    weight: 700,
    size: 30,
    lineHeight: 1.2,
    color: '#1a1714',
    width: 220,
    x: COVER_W - 150,
    y: 62,
    rotation: 0,
    shadow: false,
    bg: 'box',
    bgColor: '#cfc6b6',
    bgOpacity: 1,
    bgPadding: 14,
    bgRadius: 2,
  },
  publisher: {
    ...TEXT_EFFECT_DEFAULTS,
    visible: false,
    text: 'اسم دار النشر',
    font: 'Amiri',
    weight: 400,
    size: 30,
    lineHeight: 1.4,
    color: '#bdb3a3',
    width: 420,
    x: COVER_W / 2,
    y: 1385,
    rotation: 0,
    shadow: true,
  },
  date: {
    ...TEXT_EFFECT_DEFAULTS,
    visible: false,
    text: hijriNow(),
    font: 'Tajawal',
    weight: 700,
    size: 40,
    lineHeight: 1.05,
    color: '#e8e1d4',
    width: 260,
    x: COVER_W - 160,
    y: 1350,
    rotation: 0,
    shadow: true,
  },
};

const createDefaultDoc = () => ({
  texts: DEFAULT_TEXTS,
  images: [],
  shapes: [],
  logo: null,
  paletteId: 'ink-night',
  customPalette: null,
  background: null,
  layers: createDefaultLayerState(),
  textAboveLayers: false,
  grade: { ...DEFAULT_GRADE },
  templateId: null,
});

const SLOT_LABELS = { title: 'العنوان', subtitle: 'النص الفرعي', tag: 'الوسم', publisher: 'دار النشر', date: 'التاريخ' };
const WIZARD_KEY = 'cover-studio-wizard-seen';

/** يعرض لوحة الرسم الجاهزة مباشرة داخل شاشة المشاهدة */
/** يضع لوحة رسم داخل حاوية ويصغّرها لتتسع كاملة (عرضاً وارتفاعاً) مهما كان حجم الشاشة */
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
    canvas.style.maxWidth = 'none';
    canvas.style.maxHeight = 'none';
    canvas.style.position = 'static';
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
    if (canvas) canvas.style.boxShadow = '0 30px 100px rgba(0,0,0,.9)';
  }, [canvas]);
  useFitCanvas(ref, canvas);
  return <div ref={ref} className="absolute inset-0 grid place-items-center" />;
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
      localStorage.setItem('cover.panelH', String(Math.round(v)));
    } catch (e) {}
  };
  const [multiSelect, setMultiSelect] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [mockupCover, setMockupCover] = useState(null);
  const [panelTab, setPanelTab] = useState('templates');
  const [openSlot, setOpenSlot] = useState('title');
  const [focusSignal, setFocusSignal] = useState(0);
  const [cutoutEditId, setCutoutEditId] = useState(null);

  const multiSelectRef = useRef(false);
  multiSelectRef.current = multiSelect;

  // تحميل أي خط مستخدم في النصوص (الخطوط غير الأساسية تُحمَّل عند الحاجة فقط)
  useEffect(() => {
    Object.values(doc.texts).forEach((t) => ensureFont(t.font));
  }, [doc.texts, ensureFont]);

  /** تحديد عنصر — additive يضيف/يزيل من التحديد المتعدد */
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

  const flash = useCallback((text, tone = 'ok') => {
    setNotice({ text, tone, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const palette = getPalette(doc.paletteId, doc.customPalette);

  // ── النصوص ──
  const updateText = useCallback(
    (key, patch) =>
      setDoc((d) => ({ ...d, texts: { ...d.texts, [key]: { ...d.texts[key], ...patch } } }), {
        key: `text:${key}:${Object.keys(patch).join(',')}`,
      }),
    [setDoc]
  );

  // ── اقتراح الألوان من صورة ──
  const suggestColors = useCallback(
    async (src, { silent = false } = {}) => {
      try {
        const s = suggestDesign(await extractColors(src));
        if (!s) return;
        setDoc((d) => ({
          ...d,
          paletteId: 'custom',
          customPalette: s.palette,
          texts: {
            ...d.texts,
            title: { ...d.texts.title, color: s.title, color2: s.titleEnd, glowColor: s.glow },
            subtitle: { ...d.texts.subtitle, color: s.subtitle },
          },
        }));
        if (!silent) flash('تم تطبيق ألوان مقترحة من الصورة');
      } catch (err) {
        console.error(err);
        if (!silent) flash('تعذّر تحليل ألوان الصورة', 'error');
      }
    },
    [setDoc, flash]
  );

  // ── الصور ──
  const addImage = useCallback(
    async (src, meta = {}) => {
      const img = await loadImage(src);
      const { width, height } = fitSize(img.naturalWidth, img.naturalHeight, COVER_W * 0.85, COVER_H * 0.6);
      const item = {
        id: uid('img'),
        src,
        name: meta.name || 'صورة',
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
        shadowMode: meta.cutout ? 'ground' : 'none',
        glowColor: '#ffffff',
        glowSize: 60,
        fadeBottom: 0,
        fadeEdges: 0,
        backdrop: { ...DEFAULT_BACKDROP },
        fx: { ...DEFAULT_FX },
      };
      setDoc((d) => ({ ...d, images: [...d.images, item] }));
      setSelection([item.id]);
      if (autoColors && meta.suggestColors !== false) suggestColors(src, { silent: true });
      return item;
    },
    [setDoc, autoColors, suggestColors]
  );

  /** تحديث موحّد لأي عنصر صوري (صورة أو شعار) — يعيد حساب الأبعاد عند تغيير المصدر */
  const changeNode = useCallback(
    async (id, patch) => {
      const key = `node:${id}:${Object.keys(patch).join(',')}`;
      let apply = (node) => ({ ...node, ...patch });
      if (patch.src) {
        const img = await loadImage(patch.src);
        apply = (node) => ({ ...node, ...patch, width: (img.naturalWidth / img.naturalHeight) * node.height });
      }
      if (id === 'logo') setDoc((d) => (d.logo ? { ...d, logo: apply(d.logo) } : d), { key });
      else if (id.startsWith('shp-')) setDoc((d) => ({ ...d, shapes: (d.shapes || []).map((n) => (n.id === id ? apply(n) : n)) }), { key });
      else setDoc((d) => ({ ...d, images: d.images.map((n) => (n.id === id ? apply(n) : n)) }), { key });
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
    (id, direction) =>
      setDoc((d) => {
        const i = d.images.findIndex((n) => n.id === id);
        const j = i + direction;
        if (i < 0 || j < 0 || j >= d.images.length) return d;
        const images = [...d.images];
        [images[i], images[j]] = [images[j], images[i]];
        return { ...d, images };
      }),
    [setDoc]
  );

  // ── الزخارف ──
  const addShape = useCallback(
    (kind) => {
      const item = createShape(kind, { x: COVER_W / 2, y: COVER_H / 2 });
      setDoc((d) => ({ ...d, shapes: [...(d.shapes || []), item] }));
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

  // ── الشعار ──
  const setLogoFromSrc = useCallback(
    async (src) => {
      const img = await loadImage(src);
      const { width, height } = fitSize(img.naturalWidth, img.naturalHeight, 180, 140);
      setDoc((d) => ({
        ...d,
        logo: { id: 'logo', src, width, height, x: COVER_W / 2, y: COVER_H - 90 - height / 2, rotation: 0, scale: 1, opacity: 0.95, shadow: false },
      }));
      setSelection(['logo']);
    },
    [setDoc]
  );

  const removeLogo = useCallback(() => {
    setDoc((d) => ({ ...d, logo: null }));
    setSelection((s) => s.filter((x) => x !== 'logo'));
  }, [setDoc]);

  // ── الخلفية ──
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
          blend: 'soft-light',
        },
        }),
        meta.historyKey ? { key: meta.historyKey } : undefined
      );
      if (autoColors && meta.suggest !== false && !meta.scene) suggestColors(src, { silent: true });
      if (!meta.quiet) flash(meta.generated ? 'تم توليد الخلفية' : meta.scene ? 'تم تطبيق الخلفية' : 'تمت إضافة صورة الخلفية');
    },
    [setDoc, autoColors, suggestColors, flash]
  );

  const changeBackground = useCallback(
    (patch) =>
      setDoc((d) => (d.background ? { ...d, background: { ...d.background, ...patch } } : d), {
        key: `bg:${Object.keys(patch).join(',')}`,
      }),
    [setDoc]
  );

  // ── الطبقات والقوالب ──
  const changeLayer = useCallback(
    (id, patch) =>
      setDoc((d) => ({ ...d, layers: { ...d.layers, [id]: { ...d.layers[id], ...patch } } }), {
        key: `layer:${id}:${Object.keys(patch).join(',')}`,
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
      if (!quiet) flash(`تم تطبيق قالب «${tpl.name}»`);
    },
    [setDoc, flash]
  );

  /** نقرتان على عنصر في الغلاف ← افتح خصائصه في لوحة التحكم مباشرة */
  const openProps = useCallback((id) => {
    if (!id) return;
    setSelection([id]);
    if (id.startsWith('text-')) {
      setPanelTab('typography');
      setOpenSlot(id.slice(5));
    } else if (id === 'logo') {
      setPanelTab('logo');
    } else if (id.startsWith('shp-')) {
      setPanelTab('shapes');
    } else {
      setPanelTab('compositing');
    }
    setPanelOpen(true);
    setFocusSignal((n) => n + 1);
  }, []);

  /** «تصميم آخر»: ينتقل للقالب التالي من نفس النوع */
  const shuffleDesign = () => {
    const current = TEMPLATES.find((t) => t.id === doc.templateId);
    const pool = current ? TEMPLATES.filter((t) => t.category === current.category) : TEMPLATES;
    const list = pool.length > 1 ? pool : TEMPLATES;
    const i = list.findIndex((t) => t.id === doc.templateId);
    applyTemplate(list[(i + 1) % list.length]);
  };

  // ── تحديثات جماعية (سحب/تحويل/محاذاة/تحريك بالأسهم) ──
  const applyPatches = useCallback(
    (patches, key = null) =>
      setDoc(
        (d) => {
          let { texts, images, logo } = d;
          let shapes = d.shapes || [];
          for (const { id, patch } of patches) {
            if (id.startsWith('text-')) {
              const k = id.slice(5);
              if (texts[k]) texts = { ...texts, [k]: { ...texts[k], ...patch } };
            } else if (id === 'logo') {
              if (logo) logo = { ...logo, ...patch };
            } else if (id.startsWith('shp-')) {
              shapes = shapes.map((n) => (n.id === id ? { ...n, ...patch } : n));
            } else {
              images = images.map((n) => (n.id === id ? { ...n, ...patch } : n));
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
      const imgCopies = imgs.map((n) => copy(n, 'img'));
      const shpCopies = shps.map((n) => copy(n, 'shp'));
      setDoc((d) => ({ ...d, images: [...d.images, ...imgCopies], shapes: [...(d.shapes || []), ...shpCopies] }));
      setSelection([...imgCopies, ...shpCopies].map((c) => c.id));
    },
    [doc.images, doc.shapes, setDoc]
  );

  const deleteSelection = () => {
    if (!selection.length) return;
    setDoc((d) => {
      const texts = { ...d.texts };
      for (const id of selection) if (id.startsWith('text-')) texts[id.slice(5)] = { ...texts[id.slice(5)], visible: false };
      return {
        ...d,
        texts,
        images: d.images.filter((n) => !selection.includes(n.id)),
        shapes: (d.shapes || []).filter((n) => !selection.includes(n.id)),
        logo: selection.includes('logo') ? null : d.logo,
      };
    });
    setSelection([]);
  };

  const lockSelection = () => {
    applyPatches(selection.map((id) => ({ id, patch: { locked: true } })));
    setSelection([]);
    flash('تم القفل — فكّه من تبويب «العناصر»');
  };

  const nudge = (dx, dy) => {
    const patches = selection
      .map((id) => {
        const node = id.startsWith('text-')
          ? doc.texts[id.slice(5)]
          : id === 'logo'
          ? doc.logo
          : id.startsWith('shp-')
          ? (doc.shapes || []).find((n) => n.id === id)
          : doc.images.find((n) => n.id === id);
        return node && !node.locked ? { id, patch: { x: node.x + dx, y: node.y + dy } } : null;
      })
      .filter(Boolean);
    if (patches.length) applyPatches(patches, 'nudge');
  };

  // ── المعالج السريع ──
  const closeWizard = () => {
    setShowWizard(false);
    try {
      localStorage.setItem(WIZARD_KEY, '1');
    } catch {
      /* التخزين غير متاح */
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
        subtitle: { ...d.texts.subtitle, text: author || d.texts.subtitle.text },
      },
    }));

    if (aiPrompt) {
      progress('توليد الخلفية بالذكاء الاصطناعي… (حتى دقيقة)', 20);
      try {
        setBackground(await generateAIBackground(aiPrompt), { generated: true, suggest: false, quiet: true });
      } catch (err) {
        flash('تعذّر توليد الخلفية: ' + friendlyError(err), 'error');
      }
    }

    if (file) {
      const original = URL.createObjectURL(file);
      let src = original;
      let maskSrc;
      if (removeBg) {
        progress('تفريغ خلفية الصورة داخل المتصفح…', 50);
        try {
          const res = await removeImageBackgroundDetailed(file, (p) => progress(p.label, 40 + Math.round(p.percent * 0.5)));
          src = URL.createObjectURL(res.blob);
          maskSrc = res.maskUrl;
        } catch {
          src = original;
        }
      }
      const item = await addImage(src, { name: file.name, cutout: removeBg && src !== original, originalSrc: original, maskSrc, suggestColors: false });
      // ثبّت الشخص أسفل الغلاف كما في الأغلفة الاحترافية
      applyPatches([{ id: item.id, patch: { y: COVER_H - item.height / 2 + 10 } }]);
    }

    progress('تطبيق التصميم…', 95);
    applyTemplate(tpl, { quiet: true });
    setSelection([]);
    flash(`تم التصميم بقالب «${tpl.name}» — جرّب «تصميم آخر» للتنويع`);
  };

  // ── حفظ / فتح المشروع ──
  const saveProject = async () => {
    try {
      const json = await serializeProject(doc);
      downloadBlob(new Blob([json], { type: 'application/json' }), projectFileName(doc.texts.title.text));
      flash('تم حفظ المشروع — يمكنك فتحه لاحقاً من زر «فتح»');
    } catch (err) {
      console.error(err);
      flash('تعذّر حفظ المشروع', 'error');
    }
  };

  const openProject = async (file) => {
    try {
      const loaded = await parseProject(file, createDefaultDoc());
      setDoc(loaded);
      setSelection([]);
      flash('تم فتح المشروع');
    } catch (err) {
      flash(friendlyError(err), 'error');
    }
  };

  // ── التصدير ──
  const handleExport = async () => {
    if (!canvasRef.current || exporting) return;
    setExporting(true);
    try {
      await document.fonts.ready;
      const blob = await canvasRef.current.exportPNG();
      downloadBlob(blob, coverFileName(doc.texts.title.text));
      flash('تم تحميل الغلاف');
    } catch (err) {
      console.error(err);
      flash('تعذّر تصدير الغلاف: ' + (err?.message || err), 'error');
    } finally {
      setExporting(false);
    }
  };

  // ── المشاهدة: عرض التصميم كاملاً بدون أدوات ──
  const openPreview = () => {
    try {
      // دقة تناسب الشاشة فقط — تظهر فوراً
      const ratio = Math.min(1.5, Math.max(0.5, (window.innerHeight * (window.devicePixelRatio || 1)) / COVER_H));
      setPreviewUrl(canvasRef.current.previewCanvas(ratio));
    } catch (err) {
      flash('تعذّر عرض التصميم', 'error');
    }
  };
  const closePreview = () => setPreviewUrl(null);

  // ── المجسّم: كتاب / مجلة / دفتر ──
  const openMockup = async () => {
    try {
      await document.fonts.ready;
      setPreviewUrl(null);
      setMockupCover(canvasRef.current.previewCanvas(1.6));
    } catch (err) {
      flash('تعذّر إنشاء المجسّم', 'error');
    }
  };

  const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
  const zoomStep = (dir) => {
    if (dir === 0) return setZoom(1);
    const next = dir > 0 ? ZOOMS.find((z) => z > zoom + 0.001) ?? ZOOMS[ZOOMS.length - 1] : [...ZOOMS].reverse().find((z) => z < zoom - 0.001) ?? ZOOMS[0];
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
    if (!selectedId) return '';
    if (selectedId.startsWith('text-')) return SLOT_LABELS[selectedId.slice(5)] || 'نص';
    if (selectedId === 'logo') return 'الشعار';
    if (selectedId.startsWith('shp-')) return 'زخرفة';
    return doc.images.find((n) => n.id === selectedId)?.name || 'صورة';
  })();

  const layersCount = Object.values(doc.layers).filter((l) => l.enabled).length;

  return (
    <div className="relative flex h-[100dvh] bg-ink-950 text-stone-200">
      {/* RTL: أول عنصر يظهر يميناً ← العمود الجانبي ثم لوحة القوائم ثم مساحة التصميم */}
      <SideRail
        tab={panelTab}
        panelOpen={panelOpen}
        onTab={onRailTab}
        layersCount={layersCount}
        onWizard={() => setShowWizard(true)}
        onShuffle={shuffleDesign}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        onPreview={openPreview}
        onMockup={openMockup}
        onOpen={() => openRef.current?.click()}
        onSave={saveProject}
        onExport={handleExport}
        exporting={exporting}
      />
      <input
        ref={openRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) openProject(f);
          e.target.value = '';
        }}
      />

      {/* الهاتف: التصميم في الأعلى ولوحة التعديل أسفله — الحاسوب: اللوحة بجانب التصميم */}
      <div className="relative flex min-w-0 flex-1 flex-col-reverse lg:flex-row">
        <ControlPanel
          open={panelOpen}
          onClose={() => setPanelOpen(false)}
          heightPct={panelH}
          onResize={setPanelH}
          onResizeEnd={() => setPanelH((v) => (savePanelH(v), v))}
          onToggleTall={() => setPanelH((v) => {
            const n = v > 50 ? PANEL_DEFAULT : PANEL_TALL;
            savePanelH(n);
            return n;
          })}
          texts={doc.texts}
          onChangeText={updateText}
          images={doc.images}
          shapes={doc.shapes || []}
          frame={doc.frame}
          onChangeFrame={(frame) => setDoc((d) => ({ ...d, frame }), { key: `frame:${frame.style}` })}
          onAddShape={addShape}
          onRemoveShape={removeShape}
          selectedId={selectedId}
          selectedIds={selection}
          onSelect={select}
          onDuplicate={duplicateImages}
          activeTab={panelTab}
          openSlot={openSlot}
          onOpenSlot={setOpenSlot}
          focusSignal={focusSignal}
          onOpenCutout={setCutoutEditId}
          grade={doc.grade || DEFAULT_GRADE}
          onChangeGrade={(patch) => setDoc((d) => ({ ...d, grade: { ...(d.grade || DEFAULT_GRADE), ...patch } }), { key: `grade:${Object.keys(patch).join(',')}` })}
          onAddImage={addImage}
          onChangeNode={changeNode}
          onRemoveImage={removeImage}
          onMoveImage={moveImage}
          autoColors={autoColors}
          onToggleAutoColors={setAutoColors}
          onSuggestColors={suggestColors}
          paletteLight={palette.colors[1]}
          logo={doc.logo}
          onSetLogo={setLogoFromSrc}
          onRemoveLogo={removeLogo}
          paletteId={doc.paletteId}
          customPalette={doc.customPalette}
          onChangePalette={(paletteId) => setDoc((d) => ({ ...d, paletteId }), { key: 'palette' })}
          background={doc.background}
          onSetBackground={setBackground}
          onChangeBackground={changeBackground}
          onRemoveBackground={() => setDoc((d) => ({ ...d, background: null }))}
          layers={doc.layers}
          onChangeLayer={changeLayer}
          onResetLayers={resetLayers}
          textAboveLayers={doc.textAboveLayers}
          onToggleTextAbove={(textAboveLayers) => setDoc((d) => ({ ...d, textAboveLayers }))}
          onApplyTemplate={applyTemplate}
          titleText={doc.texts.title?.text || ''}
          getDoc={() => doc}
          onNotify={flash}
          activeTemplateId={doc.templateId}
        />

        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <TopBar
            count={selection.length}
            label={selectionLabel}
            onOpenProps={() => selectedId && openProps(selectedId)}
            onAlign={(type) => canvasRef.current?.align(type)}
            onNudge={nudge}
            onDuplicate={() => duplicateImages(selection)}
            canDuplicate={selection.some((id) => id.startsWith('img-') || id.startsWith('shp-'))}
            onDelete={deleteSelection}
            onLock={lockSelection}
            onDeselect={() => setSelection([])}
            snapping={snapping}
            onToggleSnapping={() => setSnapping((v) => !v)}
            multiSelect={multiSelect}
            onToggleMulti={() => setMultiSelect((v) => !v)}
            zoom={zoom}
            onZoom={zoomStep}
          />
          {selection.length === 1 && (() => {
            const id = selection[0];
            if (id.startsWith('text-')) {
              const key = id.slice(5);
              return <QuickBar kind="text" value={doc.texts[key]} onChange={(patch) => updateText(key, patch)} />;
            }
            const node =
              id === 'logo' ? doc.logo : id.startsWith('shp-') ? (doc.shapes || []).find((n) => n.id === id) : doc.images.find((n) => n.id === id);
            if (!node || node.locked) return null;
            return <QuickBar kind={id.startsWith('shp-') ? 'shape' : 'image'} value={node} onChange={(patch) => changeNode(id, patch)} />;
          })()}
          <div className="stage-backdrop relative min-h-0 flex-1">
            <CoverCanvas
              ref={canvasRef}
              texts={doc.texts}
              images={doc.images}
              shapes={doc.shapes || []}
              logo={doc.logo}
              palette={palette}
              background={doc.background}
              layers={doc.layers}
              textAboveLayers={doc.textAboveLayers}
              frame={doc.frame}
              grade={doc.grade || DEFAULT_GRADE}
              selectedIds={selection}
              onSelect={select}
              onCommit={(patches) => applyPatches(patches)}
              onOpenProps={openProps}
              fontsVersion={fontsVersion}
              snapping={snapping}
              zoom={zoom}
            />
          </div>

          {notice && (
            <div
              key={notice.id}
              className={`pointer-events-none absolute left-1/2 top-14 z-30 max-w-[92%] -translate-x-1/2 rounded-2xl border px-4 py-2 text-center text-[12px] shadow-xl backdrop-blur ${
                notice.tone === 'error' ? 'border-red-900/60 bg-red-950/90 text-red-200' : 'border-gold-500/30 bg-ink-800/95 text-gold-200'
              }`}
            >
              {notice.text}
            </div>
          )}
        </main>
      </div>

      {previewUrl && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black" onClick={closePreview}>
          <div className="flex shrink-0 items-center justify-between gap-2 p-3" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={closePreview} className="rounded-xl border border-white/15 px-4 py-2 text-[13px] text-stone-200">
              ✕ رجوع للتحرير
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={openMockup} className="rounded-xl border border-gold-500/40 px-4 py-2 text-[13px] text-gold-200">
                📖 مجسّم
              </button>
              <button type="button" onClick={handleExport} className="rounded-xl bg-gold-400 px-4 py-2 text-[13px] font-bold text-ink-950">
                ⬇ تحميل الغلاف
              </button>
            </div>
          </div>
          <div className="relative min-h-0 flex-1">
            <PreviewHost canvas={previewUrl} />
          </div>
        </div>
      )}

      {mockupCover && (
        <MockupStudio
          cover={mockupCover}
          title={doc.texts.title?.text?.split('\n')[0]}
          onClose={() => setMockupCover(null)}
          onDone={(text, tone) => flash(text, tone)}
        />
      )}

      {showWizard && <QuickWizard onRun={runWizard} onClose={closeWizard} />}
      {cutoutEditId && doc.images.find((n) => n.id === cutoutEditId) && (
        <CutoutEditor
          item={doc.images.find((n) => n.id === cutoutEditId)}
          onClose={() => setCutoutEditId(null)}
          onSave={(patch) => {
            changeNode(cutoutEditId, patch);
            setCutoutEditId(null);
            flash('تم حفظ القص');
          }}
        />
      )}
    </div>
  );
}


/** شاشة خطأ واضحة بدل الشاشة السوداء — تُظهر سبب المشكلة لإرساله للمطوّر */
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
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#070605', color: '#e6c98a', fontFamily: 'Tajawal, sans-serif', padding: 24, direction: 'rtl' }}>
        <div style={{ maxWidth: 600, width: '100%' }}>
          <h2 style={{ fontSize: 20, marginBottom: 10 }}>حدث خطأ في الاستوديو</h2>
          <p style={{ color: '#a8a29e', fontSize: 13, marginBottom: 12 }}>صوّر هذه الرسالة وأرسلها للمطوّر:</p>
          <pre style={{ whiteSpace: 'pre-wrap', direction: 'ltr', textAlign: 'left', background: '#15120f', padding: 12, borderRadius: 12, fontSize: 11, color: '#fca5a5', maxHeight: '50vh', overflow: 'auto' }}>
            {String((e && (e.stack || e.message)) || e)}
          </pre>
          <button type="button" onClick={() => location.reload()} style={{ marginTop: 16, background: '#d4af6a', color: '#0d0b09', padding: '10px 22px', borderRadius: 12, fontWeight: 700 }}>
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }
}

window.__APP_STARTED__ = true;
createRoot(document.getElementById('root')).render(<ErrorBoundary><App /></ErrorBoundary>);

// داخل تطبيق أندرويد: نؤكد أن هذا الإصدار يعمل (يحمي التحديث الصامت من الإصدارات المعطوبة)
setTimeout(() => {
  if (!window.__APP_FAILED__) {
    try {
      window.AndroidBridge?.appReady?.();
    } catch (e) {
      /* خارج التطبيق */
    }
  }
}, 4000);
