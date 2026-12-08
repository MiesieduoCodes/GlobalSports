// Gallery + video helpers shared by the About page, Videos pages and the admin.
//
// Source of truth is Firestore (`gallery`, `videos`), managed in /admin. The local file lists below
// are only what /admin → Gallery → "Import local media" uploads when those files are present
// (public/gallery from the photo converter, public/videos) — both have been imported already.

export const GALLERY_PAGE_SIZE = 14;

// Converted match photos (public/gallery is git-ignored; see .gitignore). Each entry:
// { slug, source, width, height, orientation }
export const LOCAL_GALLERY_MANIFEST = "/gallery/manifest.json";

export const localGalleryItem = (entry, order) => ({
  id: entry.slug,
  thumb: `/gallery/thumb/${entry.slug}.webp`,
  full: `/gallery/full/${entry.slug}.webp`,
  orientation: entry.orientation,
  caption: "",
  order
});

export const fromFirestoreGallery = (id, d) => ({
  id,
  thumb: d.thumb || d.full || "",
  full: d.full || d.thumb || "",
  orientation: d.orientation || "square",
  caption: d.caption || "",
  order: Number(d.order) || 0,
  storagePaths: d.storagePaths || []
});

// ---- Brick layout ----------------------------------------------------------------------------
// Photos are laid like a running-bond brick wall: rows alternate between 3 full bricks and
// half + full + full + half, so every other row is offset by half a brick. A page of 14 = 3+4+3+4.
const ROW_SHAPES = [
  ["full", "full", "full"],
  ["half", "full", "full", "half"]
];
const FITS = { full: ["landscape", "square"], half: ["portrait", "square"] };

// Split a page's photos into brick rows, putting portrait shots in the narrow half-bricks and
// landscape shots in full bricks where possible. `index` is the photo's position within the page.
export function layoutBricks(items) {
  const remaining = items.map((item, index) => ({ item, index }));
  const rows = [];
  while (remaining.length) {
    const shape = ROW_SHAPES[rows.length % ROW_SHAPES.length].slice(0, remaining.length);
    rows.push(
      shape.map((size) => {
        let i = remaining.findIndex((r) => FITS[size].includes(r.item.orientation));
        if (i === -1) i = 0;
        const [brick] = remaining.splice(i, 1);
        return { ...brick, size };
      })
    );
  }
  return rows;
}

// ---- Videos ----------------------------------------------------------------------------------
// Training clips in public/videos. Imported into the `videos` collection (same shape the admin
// Videos tab edits); titles can be renamed there afterwards.
const VIDEO_FILES = [
  ["VID-20250219-WA0072", "2025-02-19"],
  ["VID-20250219-WA0078", "2025-02-19"],
  ["VID-20250219-WA0082", "2025-02-19"],
  ["VID-20250219-WA0083", "2025-02-19"],
  ["VID-20250219-WA0118", "2025-02-19"],
  ["VID-20250219-WA0119", "2025-02-19"],
  ["VID-20250219-WA0121", "2025-02-19"],
  ["VID-20250220-WA0014", "2025-02-20"]
];
export const LOCAL_VIDEOS = VIDEO_FILES.map(([file, date], i) => ({
  id: file.toLowerCase(),
  src: `/videos/${file}.mp4`,
  thumbnail: "",
  title: { en: `Training session — clip ${i + 1}`, ru: `Тренировка — видео ${i + 1}`, fr: "", es: "" },
  description: { en: "", ru: "", fr: "", es: "" },
  category: "Training",
  link: "",
  date
}));

export const fromFirestoreVideo = (id, d) => ({
  id,
  src: d.src || "",
  thumbnail: d.thumbnail || "",
  title: d.title || { en: "Untitled video" },
  description: d.description || { en: "" },
  category: d.category || "",
  link: d.link || "",
  date: d.date || "",
  duration: Number(d.duration) || 0
});

// Newest first
export async function loadVideos() {
  const { collection, getDocs } = await import("firebase/firestore");
  const { db } = await import("@/lib/firebase");
  try {
    const snap = await getDocs(collection(db, "videos"));
    if (!snap.empty) {
      return snap.docs
        .map((d) => fromFirestoreVideo(d.id, d.data()))
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    }
  } catch (err) {
    console.error("Error fetching videos:", err);
  }
  return [];
}

export const localized = (text, language) =>
  (text && (text[language] || text.en)) || "";

export const formatDuration = (seconds) => {
  if (!seconds) return "";
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export const formatDate = (iso, language) => {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(language === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
};
