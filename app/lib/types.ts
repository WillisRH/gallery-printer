export interface PhotoOverrides {
  frameStyle?: FrameStyle;
  frameColor?: string;
  frameWidth?: number;
  cornerRadius?: number;
  photoFilter?: PhotoFilter;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  objectPosition?: string;
  captionFontSize?: number;
  captionColor?: string;
  cropZoom?: number;
  cropX?: number;
  cropY?: number;
  photoSize?: PhotoSize;       // per-photo R size or 'custom'
  customWidthCm?: number;      // custom width in cm
  customHeightCm?: number;     // custom height in cm
  pictureQuality?: number;
  captionAlign?: "left" | "center" | "right";
  customFrameUrl?: string;
  customPaddingT?: number;
  customPaddingR?: number;
  customPaddingB?: number;
  customPaddingL?: number;
  customFrameRatio?: number;
}

export interface PhotoItem {
  id: string;
  file: File;
  url: string;
  thumbUrl?: string;
  name: string;
  width: number;
  height: number;
  rotation: number;
  scale: number;
  selected: boolean;
  caption: string;
  overrides: PhotoOverrides;
  dominantColor?: string;
  photoDate?: Date;
}

export interface PrintSettings {
  paperSize: PaperSize;
  paperType: PaperType;
  frameStyle: FrameStyle;
  frameColor: string;
  frameWidth: number;
  photosPerRow: number;
  spacing: number;
  padding: number;
  brightness: number;
  contrast: number;
  saturation: number;
  autoAdjust: boolean;
  backgroundColor: string;
  cornerRadius: number;
  showCutLines: boolean;
  photoAspectRatio: AspectRatio;
  photoFilter: PhotoFilter;
  orientation: OrientationMode;
  captionEnabled: boolean;
  captionFontSize: number;
  captionColor: string;
  captionAlign: "left" | "center" | "right";
  pictureQuality: number;
  customFrameUrl: string;
  customPaddingT: number;
  customPaddingR: number;
  customPaddingB: number;
  customPaddingL: number;
  customFrameRatio: number;
  layoutMode: LayoutMode;
  boothCuts: 3 | 4;
  boothBgColor: string;
  boothBgGradient: string;
  boothText: string;
  boothTextColor: string;
  calendarYear: number;
  calendarStartMonth: number;
  calendarStyle: "minimal" | "classic" | "modern";
  calendarHighlightColor: string;
  bleedMm: number;
}

/** The resolved per-photo rendering settings (global merged with overrides) */
export interface ResolvedPhotoStyle {
  frameStyle: FrameStyle;
  frameColor: string;
  frameWidth: number;
  cornerRadius: number;
  photoFilter: PhotoFilter;
  brightness: number;
  contrast: number;
  saturation: number;
  objectPosition: string;
  captionFontSize: number;
  captionColor: string;
  cropZoom: number;
  cropX: number;
  cropY: number;
  photoSize: PhotoSize;
  customWidthCm: number;
  customHeightCm: number;
  pictureQuality: number;
  captionAlign: "left" | "center" | "right";
  customFrameUrl: string;
  customPaddingT: number;
  customPaddingR: number;
  customPaddingB: number;
  customPaddingL: number;
  customFrameRatio: number;
}

export type PaperSize =
  | "A4"
  | "A3"
  | "A5"
  | "Letter"
  | "Legal"
  | "4x6"
  | "5x7"
  | "8x10"
  | "11x14";

export type PaperType = "matte" | "glossy" | "luster" | "canvas";

export type FrameStyle =
  | "none"
  | "thin"
  | "classic"
  | "bold"
  | "shadow"
  | "polaroid"
  | "polaroid-mini"
  | "polaroid-modern"
  | "polaroid-vintage"
  | "polaroid-shadow"
  | "polaroid-thick"
  | "polaroid-random"
  | "polaroid-custom"
  | "smart-color"
  | "rounded"
  | "double";

export type AspectRatio =
  | "original"
  | "1:1"
  | "3:2"
  | "4:3"
  | "16:9"
  | "2:3"
  | "3:4";

export type PhotoFilter =
  | "none"
  | "grayscale"
  | "sepia"
  | "vintage"
  | "cool"
  | "warm"
  | "high-contrast"
  | "fade";

export type OrientationMode = "auto" | "landscape" | "portrait";

export type LayoutMode = "masonry" | "photobooth" | "calendar";

export type StickerType =
  | "washi-pink"
  | "washi-blue"
  | "washi-yellow"
  | "washi-green"
  | "pushpin"
  | "paperclip"
  | "star"
  | "heart"
  | "tape-clear";

export interface Sticker {
  id: string;
  type: StickerType;
  pageIndex: number;
  x: number;
  y: number;
  rotation: number;
  scale: number;
}

export type PhotoSize =
  | "global"    // use global aspect ratio
  | "2R"        // 6 × 9 cm
  | "3R"        // 9 × 13 cm
  | "4R"        // 10 × 15 cm
  | "5R"        // 13 × 18 cm
  | "6R"        // 15 × 20 cm
  | "8R"        // 20 × 25 cm
  | "10R"       // 25 × 30 cm
  | "11R"       // 28 × 36 cm
  | "12R"       // 30 × 40 cm
  | "custom";   // user-defined cm

export interface PaperDimensions {
  width: number; // mm
  height: number; // mm
  label: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

export interface TemplatePreset {
  id: string;
  name: string;
  icon: string;
  description: string;
  settings: Partial<PrintSettings>;
}

export interface SavedConfig {
  name: string;
  timestamp: number;
  settings: PrintSettings;
}
