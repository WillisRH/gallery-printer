import type {
  PaperSize,
  PaperDimensions,
  PaperType,
  PhotoFilter,
  PhotoSize,
  TemplatePreset,
  PrintSettings,
  SavedConfig,
  PhotoItem,
  ResolvedPhotoStyle,
} from "./types";

export function generateId(): string {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

export const PAPER_SIZES: Record<PaperSize, PaperDimensions> = {
  A3: { width: 297, height: 420, label: "A3 (297 × 420 mm)" },
  A4: { width: 210, height: 297, label: "A4 (210 × 297 mm)" },
  A5: { width: 148, height: 210, label: "A5 (148 × 210 mm)" },
  Letter: { width: 216, height: 279, label: "Letter (8.5 × 11 in)" },
  Legal: { width: 216, height: 356, label: "Legal (8.5 × 14 in)" },
  "4x6": { width: 102, height: 152, label: '4×6" (102 × 152 mm)' },
  "5x7": { width: 127, height: 178, label: '5×7" (127 × 178 mm)' },
  "8x10": { width: 203, height: 254, label: '8×10" (203 × 254 mm)' },
  "11x14": { width: 279, height: 356, label: '11×14" (279 × 356 mm)' },
};

/** Standard bleed zone presets per paper size (in mm) */
export const BLEED_PRESETS: { value: number; label: string; desc: string }[] = [
  { value: 0,   label: "None",     desc: "No bleed zone" },
  { value: 2,   label: "2 mm",     desc: "Minimal bleed — photo paper" },
  { value: 3,   label: "3 mm",     desc: "Standard — A4/A5/A3" },
  { value: 5,   label: "5 mm",     desc: "Wide — professional print" },
  { value: 6.35, label: "¼ inch",  desc: "US standard (Letter/Legal)" },
];

export const PAPER_TYPES: {
  value: PaperType;
  label: string;
  description: string;
  adjustments: string;
}[] = [
  {
    value: "matte",
    label: "Matte Paper",
    description: "No color shift, ideal for everyday prints",
    adjustments: "No adjustments needed",
  },
  {
    value: "glossy",
    label: "Glossy Photo Paper",
    description: "High gloss finish, colors appear more vivid",
    adjustments: "Auto-reduces contrast (-10%) & saturation (-8%)",
  },
  {
    value: "luster",
    label: "Luster / Semi-Gloss",
    description: "Subtle sheen, balanced between matte and glossy",
    adjustments: "Auto-reduces contrast (-5%) & saturation (-4%)",
  },
  {
    value: "canvas",
    label: "Canvas Paper",
    description: "Textured finish, slightly absorbs color",
    adjustments: "Auto-increases contrast (+5%), brightens (+2%)",
  },
];

export const FRAME_STYLES: {
  value: string;
  label: string;
  icon: string;
}[] = [
  { value: "none", label: "No Frame", icon: "⊘" },
  { value: "thin", label: "Thin Border", icon: "▢" },
  { value: "classic", label: "Classic", icon: "⊡" },
  { value: "bold", label: "Bold", icon: "◼" },
  { value: "shadow", label: "Shadow", icon: "◫" },
  { value: "polaroid", label: "Polaroid", icon: "📷" },
  { value: "polaroid-mini", label: "Polaroid Mini", icon: "🎞️" },
  { value: "polaroid-modern", label: "Polaroid Modern", icon: "📱" },
  { value: "polaroid-vintage", label: "Polaroid Vintage", icon: "📻" },
  { value: "polaroid-shadow", label: "Polaroid Shadow", icon: "🎴" },
  { value: "polaroid-thick", label: "Polaroid Thick", icon: "📦" },
  { value: "polaroid-random", label: "Randomized", icon: "🎲" },
  { value: "polaroid-custom", label: "Custom PNG", icon: "🖼️" },
  { value: "smart-color", label: "Smart Color", icon: "🎨" },
  { value: "rounded", label: "Rounded", icon: "◯" },
  { value: "double", label: "Double Line", icon: "⊞" },
];

export const ASPECT_RATIOS: { value: string; label: string }[] = [
  { value: "original", label: "Original" },
  { value: "1:1", label: "1:1 Square" },
  { value: "3:2", label: "3:2" },
  { value: "4:3", label: "4:3" },
  { value: "16:9", label: "16:9 Wide" },
  { value: "2:3", label: "2:3 Portrait" },
  { value: "3:4", label: "3:4 Portrait" },
];

export const PHOTO_FILTERS: {
  value: PhotoFilter;
  label: string;
  css: string;
}[] = [
  { value: "none", label: "None", css: "" },
  { value: "grayscale", label: "B&W", css: "grayscale(100%)" },
  { value: "sepia", label: "Sepia", css: "sepia(80%)" },
  {
    value: "vintage",
    label: "Vintage",
    css: "sepia(30%) contrast(90%) brightness(105%) saturate(80%)",
  },
  {
    value: "cool",
    label: "Cool",
    css: "saturate(110%) hue-rotate(15deg) brightness(102%)",
  },
  {
    value: "warm",
    label: "Warm",
    css: "saturate(120%) hue-rotate(-10deg) brightness(105%)",
  },
  {
    value: "high-contrast",
    label: "Hi-Contrast",
    css: "contrast(140%) saturate(110%)",
  },
  {
    value: "fade",
    label: "Fade",
    css: "contrast(85%) brightness(110%) saturate(70%)",
  },
];

export const OBJECT_POSITIONS: { value: string; label: string }[] = [
  { value: "center", label: "Center" },
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
  { value: "top left", label: "Top Left" },
  { value: "top right", label: "Top Right" },
  { value: "bottom left", label: "Bottom Left" },
  { value: "bottom right", label: "Bottom Right" },
];

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: "passport",
    name: "Passport Photo",
    icon: "🪪",
    description: "3.5×4.5cm passport standard, 8 per A4",
    settings: {
      paperSize: "A4",
      photosPerRow: 4,
      photoAspectRatio: "3:4",
      spacing: 4,
      padding: 12,
      frameStyle: "thin",
      frameColor: "#ffffff",
      frameWidth: 1,
      cornerRadius: 0,
    },
  },
  {
    id: "photostrip",
    name: "Photo Strip",
    icon: "🎞️",
    description: "Classic photo booth strip layout",
    settings: {
      photosPerRow: 1,
      photoAspectRatio: "4:3",
      spacing: 4,
      padding: 16,
      frameStyle: "classic",
      frameColor: "#ffffff",
      frameWidth: 6,
      cornerRadius: 0,
    },
  },
  {
    id: "grid",
    name: "Grid Gallery",
    icon: "⊞",
    description: "Clean grid layout, perfect for contact sheets",
    settings: {
      photosPerRow: 3,
      photoAspectRatio: "1:1",
      spacing: 6,
      padding: 12,
      frameStyle: "none",
      cornerRadius: 0,
    },
  },
  {
    id: "polaroid",
    name: "Polaroid Wall",
    icon: "📸",
    description: "Classic polaroid-style with bottom space",
    settings: {
      photosPerRow: 2,
      photoAspectRatio: "1:1",
      spacing: 12,
      padding: 20,
      frameStyle: "polaroid",
      frameColor: "#ffffff",
      frameWidth: 6,
      cornerRadius: 0,
      captionEnabled: true,
    },
  },
  {
    id: "idcard",
    name: "ID Card Photo",
    icon: "🆔",
    description: "3×4cm ID photos, 10 per A4",
    settings: {
      paperSize: "A4",
      photosPerRow: 5,
      photoAspectRatio: "3:4",
      spacing: 2,
      padding: 8,
      frameStyle: "thin",
      frameColor: "#ffffff",
      frameWidth: 1,
      cornerRadius: 0,
    },
  },
];

function stringToHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return hash;
}

export function getRandomPolaroidColor(photoId: string, filter: string): string {
  const hash = Math.abs(stringToHash(photoId + filter));
  const hue = hash % 360;
  const saturation = 50 + (hash % 40); // 50-90%
  const lightness = 80 + (hash % 15);  // 80-95%
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/** Resolve per-photo style: merge global settings with photo-level overrides */
export function resolvePhotoStyle(
  photo: PhotoItem,
  settings: PrintSettings
): ResolvedPhotoStyle {
  const o = photo.overrides;
  const finalFilter = o.photoFilter ?? settings.photoFilter;
  const frameStyle = o.frameStyle ?? settings.frameStyle;
  
  let frameColor = o.frameColor ?? settings.frameColor;
  if (frameStyle === "polaroid-random") {
    frameColor = getRandomPolaroidColor(photo.id, finalFilter);
  }
  if (frameStyle === "smart-color" && photo.dominantColor) {
    frameColor = photo.dominantColor;
  }

  return {
    frameStyle,
    frameColor,
    frameWidth: o.frameWidth ?? settings.frameWidth,
    cornerRadius: o.cornerRadius ?? settings.cornerRadius,
    photoFilter: finalFilter,
    brightness: o.brightness ?? settings.brightness,
    contrast: o.contrast ?? settings.contrast,
    saturation: o.saturation ?? settings.saturation,
    objectPosition: o.objectPosition ?? "center",
    captionFontSize: o.captionFontSize ?? settings.captionFontSize,
    captionColor: o.captionColor ?? settings.captionColor,
    cropZoom: o.cropZoom ?? 1,
    cropX: o.cropX ?? 0,
    cropY: o.cropY ?? 0,
    photoSize: o.photoSize ?? "global",
    customWidthCm: o.customWidthCm ?? 10,
    customHeightCm: o.customHeightCm ?? 15,
    pictureQuality: o.pictureQuality ?? settings.pictureQuality ?? 100,
    captionAlign: o.captionAlign ?? settings.captionAlign ?? "center",
    customFrameUrl: o.customFrameUrl ?? settings.customFrameUrl,
    customPaddingT: o.customPaddingT ?? settings.customPaddingT,
    customPaddingR: o.customPaddingR ?? settings.customPaddingR,
    customPaddingB: o.customPaddingB ?? settings.customPaddingB,
    customPaddingL: o.customPaddingL ?? settings.customPaddingL,
    customFrameRatio: o.customFrameRatio ?? settings.customFrameRatio,
  };
}

/** R-size photo presets (Indonesian standard sizes) */
export const PHOTO_SIZES: { value: PhotoSize; label: string; widthCm: number; heightCm: number; desc: string }[] = [
  { value: "global",  label: "Global",  widthCm: 0,    heightCm: 0,    desc: "Use global setting" },
  { value: "2R",      label: "2R",      widthCm: 6,    heightCm: 9,    desc: "6 × 9 cm" },
  { value: "3R",      label: "3R",      widthCm: 9,    heightCm: 13,   desc: "9 × 13 cm" },
  { value: "4R",      label: "4R",      widthCm: 10,   heightCm: 15,   desc: "10 × 15 cm" },
  { value: "5R",      label: "5R",      widthCm: 13,   heightCm: 18,   desc: "13 × 18 cm" },
  { value: "6R",      label: "6R",      widthCm: 15,   heightCm: 20,   desc: "15 × 20 cm" },
  { value: "8R",      label: "8R",      widthCm: 20,   heightCm: 25,   desc: "20 × 25 cm" },
  { value: "10R",     label: "10R",     widthCm: 25,   heightCm: 30,   desc: "25 × 30 cm" },
  { value: "11R",     label: "11R",     widthCm: 28,   heightCm: 36,   desc: "28 × 36 cm" },
  { value: "12R",     label: "12R",     widthCm: 30,   heightCm: 40,   desc: "30 × 40 cm" },
  { value: "custom",  label: "Custom",  widthCm: 10,   heightCm: 15,   desc: "Set custom size" },
];

/** Get aspect ratio for a specific photo based on its size override */
export function getPhotoSizeAspectRatio(
  resolved: ResolvedPhotoStyle,
  globalRatio: string,
  origW?: number,
  origH?: number
): number | undefined {
  if (resolved.frameStyle === "polaroid-custom" && resolved.customFrameRatio) {
    return resolved.customFrameRatio;
  }
  if (resolved.photoSize === "global") {
    return getAspectRatioValue(globalRatio, origW, origH);
  }
  if (resolved.photoSize === "custom") {
    return resolved.customWidthCm / resolved.customHeightCm;
  }
  const preset = PHOTO_SIZES.find((s) => s.value === resolved.photoSize);
  if (preset && preset.widthCm > 0) {
    return preset.widthCm / preset.heightCm;
  }
  return getAspectRatioValue(globalRatio, origW, origH);
}

/** Get display label for photo size */
export function getPhotoSizeLabel(resolved: ResolvedPhotoStyle): string {
  if (resolved.photoSize === "global") return "Global";
  if (resolved.photoSize === "custom") {
    return `${resolved.customWidthCm} × ${resolved.customHeightCm} cm`;
  }
  const preset = PHOTO_SIZES.find((s) => s.value === resolved.photoSize);
  return preset ? `${preset.label} (${preset.desc})` : "Global";
}

/** Check if a photo has any overrides set */
export function hasOverrides(photo: PhotoItem): boolean {
  return Object.values(photo.overrides).some((v) => v !== undefined);
}

/** Count number of active overrides */
export function countOverrides(photo: PhotoItem): number {
  return Object.values(photo.overrides).filter((v) => v !== undefined).length;
}

/** Convert mm to pixels at 96 DPI for screen preview (1mm ≈ 3.78px) */
export function mmToPx(mm: number): number {
  return Math.round(mm * 3.78);
}

/**
 * Calculate the real-world dimensions of each photo in cm.
 */
export function calculatePhotoDimensionsCm(
  settings: PrintSettings
): { widthCm: number; heightCm: number } {
  const paperDim = PAPER_SIZES[settings.paperSize];
  const paperWidthMm = paperDim.width;

  const paddingMm = settings.padding / 3.78;
  const spacingMm = settings.spacing / 3.78;
  const frameWidthMm = settings.frameWidth / 3.78;

  const availableWidth = paperWidthMm - paddingMm * 2;
  const colCount = settings.photosPerRow;
  const photoWidthMm =
    (availableWidth - (colCount - 1) * spacingMm) / colCount;

  const frameExtra = settings.frameStyle === "none" ? 0 : frameWidthMm * 2;
  const imageWidthMm = Math.max(0, photoWidthMm - frameExtra);

  const ratio = getAspectRatioValue(settings.photoAspectRatio);
  let imageHeightMm: number;
  if (ratio) {
    imageHeightMm = imageWidthMm / ratio;
  } else {
    imageHeightMm = imageWidthMm * 0.75;
  }

  return {
    widthCm: parseFloat((imageWidthMm / 10).toFixed(2)),
    heightCm: parseFloat((imageHeightMm / 10).toFixed(2)),
  };
}

/** Combine brightness/contrast/saturation with a photo filter preset */
export function getCombinedFilter(
  brightness: number,
  contrast: number,
  saturation: number,
  photoFilter: PhotoFilter
): string {
  const baseParts: string[] = [];
  if (brightness !== 100) baseParts.push(`brightness(${brightness}%)`);
  if (contrast !== 100) baseParts.push(`contrast(${contrast}%)`);
  if (saturation !== 100) baseParts.push(`saturate(${saturation}%)`);

  const filterPreset = PHOTO_FILTERS.find((f) => f.value === photoFilter);
  if (filterPreset && filterPreset.css) {
    baseParts.push(filterPreset.css);
  }

  return baseParts.length > 0 ? baseParts.join(" ") : "none";
}

/** Get frame CSS styles based on frame style */
export function getFrameStyles(
  resolved: ResolvedPhotoStyle
): React.CSSProperties {
  const base: React.CSSProperties = {};
  const width = resolved.frameWidth;
  const color = resolved.frameColor;
  const style = resolved.frameStyle;

  switch (style) {
    case "none":
      break;
    case "thin":
      base.border = `${Math.max(1, width * 0.3)}px solid ${color}`;
      break;
    case "polaroid-custom":
      base.paddingTop = `${width * (resolved.customPaddingT ?? 1)}px`;
      base.paddingRight = `${width * (resolved.customPaddingR ?? 1)}px`;
      base.paddingBottom = `${width * (resolved.customPaddingB ?? 1)}px`;
      base.paddingLeft = `${width * (resolved.customPaddingL ?? 1)}px`;
      break;
    case "classic":
      base.border = `${width}px solid ${color}`;
      break;
    case "bold":
      base.border = `${width * 1.5}px solid ${color}`;
      break;
    case "shadow":
      base.border = `${Math.max(1, width * 0.3)}px solid ${color}`;
      base.boxShadow = `4px 4px 12px rgba(0,0,0,0.3)`;
      break;
    case "polaroid":
    case "polaroid-random":
      base.paddingTop = `${width}px`;
      base.paddingLeft = `${width}px`;
      base.paddingRight = `${width}px`;
      base.paddingBottom = `${width * 4}px`;
      break;
    case "polaroid-mini":
      base.paddingTop = `${width * 0.8}px`;
      base.paddingLeft = `${width * 0.8}px`;
      base.paddingRight = `${width * 0.8}px`;
      base.paddingBottom = `${width * 3}px`;
      break;
    case "polaroid-modern":
      base.paddingTop = `${width * 0.5}px`;
      base.paddingLeft = `${width * 0.5}px`;
      base.paddingRight = `${width * 0.5}px`;
      base.paddingBottom = `${width * 3.5}px`;
      base.border = `1px solid rgba(0,0,0,0.05)`;
      break;
    case "polaroid-vintage":
      base.paddingTop = `${width * 1.2}px`;
      base.paddingLeft = `${width * 1.2}px`;
      base.paddingRight = `${width * 1.2}px`;
      base.paddingBottom = `${width * 4.5}px`;
      base.backgroundColor = "#fcf9f2"; // slightly aged paper look
      break;
    case "polaroid-shadow":
      base.paddingTop = `${width}px`;
      base.paddingLeft = `${width}px`;
      base.paddingRight = `${width}px`;
      base.paddingBottom = `${width * 4}px`;
      base.boxShadow = `0 4px 12px rgba(0,0,0,0.15)`;
      break;
    case "polaroid-thick":
      base.paddingTop = `${width * 1.5}px`;
      base.paddingLeft = `${width * 1.5}px`;
      base.paddingRight = `${width * 1.5}px`;
      base.paddingBottom = `${width * 5}px`;
      break;
    case "smart-color":
      base.paddingTop = `${width}px`;
      base.paddingLeft = `${width}px`;
      base.paddingRight = `${width}px`;
      base.paddingBottom = `${width * 4}px`;
      break;
    case "rounded":
      base.border = `${width}px solid ${color}`;
      base.borderRadius = `${resolved.cornerRadius || 12}px`;
      base.overflow = "hidden";
      break;
    case "double":
      base.border = `${Math.max(1, width * 0.3)}px solid ${color}`;
      base.outline = `${Math.max(1, width * 0.3)}px solid ${color}`;
      base.outlineOffset = `${Math.max(2, width * 0.5)}px`;
      break;
    default:
      break;
  }

  if (style !== "rounded" && resolved.cornerRadius > 0) {
    base.borderRadius = `${resolved.cornerRadius}px`;
    base.overflow = "hidden";
  }

  return base;
}

/** Get aspect ratio value */
export function getAspectRatioValue(
  ratio: string,
  originalWidth?: number,
  originalHeight?: number
): number | undefined {
  switch (ratio) {
    case "original":
      return originalWidth && originalHeight
        ? originalWidth / originalHeight
        : undefined;
    case "1:1":
      return 1;
    case "3:2":
      return 3 / 2;
    case "4:3":
      return 4 / 3;
    case "16:9":
      return 16 / 9;
    case "2:3":
      return 2 / 3;
    case "3:4":
      return 3 / 4;
    default:
      return undefined;
  }
}

/** Get CSS transform for crop zoom + pan */
export function getCropTransform(
  cropZoom: number,
  cropX: number,
  cropY: number,
  rotation: number = 0
): string {
  const parts: string[] = [];
  if (cropZoom !== 1) parts.push(`scale(${cropZoom})`);
  if (cropX !== 0 || cropY !== 0) parts.push(`translate(${cropX}%, ${cropY}%)`);
  if (rotation !== 0) parts.push(`rotate(${rotation}deg)`);
  return parts.length > 0 ? parts.join(" ") : "none";
}

/** Format file size */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

/** Save configuration to localStorage */
export function saveConfig(name: string, settings: PrintSettings): void {
  const configs = loadAllConfigs();
  configs.push({ name, timestamp: Date.now(), settings });
  localStorage.setItem("gallery-printer-configs", JSON.stringify(configs));
}

/** Load all saved configurations from localStorage */
export function loadAllConfigs(): SavedConfig[] {
  try {
    const raw = localStorage.getItem("gallery-printer-configs");
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/** Delete a saved configuration */
export function deleteConfig(timestamp: number): void {
  const configs = loadAllConfigs().filter((c) => c.timestamp !== timestamp);
  localStorage.setItem("gallery-printer-configs", JSON.stringify(configs));
}

export interface PackedPhoto {
  photo: PhotoItem;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Row-based photo packing — minimal paper waste, no distortion.
 * Photos are packed in rows of `photosPerRow`. Each photo keeps its own
 * natural height (no squishing). The next row starts after the tallest
 * photo in the current row. Pages break when a row doesn't fit.
 */
export function packPhotosMasonry(
  photos: PhotoItem[],
  settings: PrintSettings,
  availWidth: number,
  availHeight: number,
  spacing: number,
  unitScale: number // 1 for px, 1/3.78 for mm
): PackedPhoto[][] {
  const pages: PackedPhoto[][] = [];
  const cols = settings.photosPerRow;
  const colWidth = (availWidth - (cols - 1) * spacing) / cols;

  // Helper: compute a single photo's natural cell height at the given column width
  const parsePx = (val: string | number | undefined): number => {
    if (!val) return 0;
    if (typeof val === "number") return val;
    const match = val.match(/(\d+(?:\.\d+)?)px/);
    return match ? parseFloat(match[1]) : 0;
  };

  const getCellHeight = (photo: PhotoItem): number => {
    const resolved = resolvePhotoStyle(photo, settings);
    const ratio =
      getPhotoSizeAspectRatio(resolved, settings.photoAspectRatio, photo.width, photo.height) ||
      photo.width / photo.height;

    const frameCSS = getFrameStyles(resolved);
    const pt = parsePx(frameCSS.paddingTop);
    const pb = parsePx(frameCSS.paddingBottom);
    const pl = parsePx(frameCSS.paddingLeft);
    const pr = parsePx(frameCSS.paddingRight);

    const borderW =
      resolved.frameStyle !== "none" && !resolved.frameStyle.startsWith("polaroid")
        ? resolved.frameWidth
        : 0;

    const frameLeftRight = (pl + pr + borderW * 2) * unitScale;
    const frameTopBottom = (pt + pb + borderW * 2) * unitScale;

    const innerW = colWidth - frameLeftRight;
    const photoH = innerW / ratio;

    const captionH =
      settings.captionEnabled && !resolved.frameStyle.startsWith("polaroid")
        ? (settings.captionFontSize + 6) * unitScale
        : 0;

    return photoH + frameTopBottom + captionH;
  };

  // Pack photos row-by-row onto pages
  let idx = 0;
  let currentPage: PackedPhoto[] = [];
  let cursorY = 0;

  while (idx < photos.length) {
    // Build the next row (up to `cols` photos)
    const rowPhotos = photos.slice(idx, idx + cols);
    const rowHeights = rowPhotos.map((p) => getCellHeight(p));
    const maxRowHeight = Math.max(...rowHeights);

    // Space needed: spacing above if not the first row, plus the tallest cell
    const spaceNeeded = cursorY > 0 ? spacing + maxRowHeight : maxRowHeight;

    // Does this row fit on the current page?
    if (cursorY + spaceNeeded > availHeight + 0.01 && currentPage.length > 0) {
      // Flush current page and start a new one
      pages.push(currentPage);
      currentPage = [];
      cursorY = 0;
      continue; // re-try this row on the new page
    }

    const y = cursorY > 0 ? cursorY + spacing : 0;

    // Place each photo at its OWN natural height — no distortion
    rowPhotos.forEach((photo, colIdx) => {
      const x = colIdx * (colWidth + spacing);
      currentPage.push({
        photo,
        x,
        y,
        width: colWidth,
        height: rowHeights[colIdx], // each photo's own natural height
      });
    });

    // Advance cursor by the tallest cell in this row
    cursorY = y + maxRowHeight;
    idx += rowPhotos.length;
  }

  // Flush last page
  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}

/** Helper to fetch images via Canvas (bypasses some CORS restrictions for external images) */
export function loadImageViaCanvas(url: string): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("No 2d context"));
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error("Canvas toBlob failed"));
        const fileName = url.split("/").pop()?.split("?")[0] || "photo.jpg";
        resolve(new File([blob], fileName, { type: "image/jpeg" }));
      }, "image/jpeg", 0.95);
    };
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = url;
  });
}
