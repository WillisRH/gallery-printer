import type { StickerType } from "./types";

export interface StickerAsset {
  type: StickerType;
  label: string;
  emoji: string;
  width: number;   // default width in mm
  height: number;  // default height in mm
  svg: string;     // inline SVG markup
}

export const STICKER_ASSETS: StickerAsset[] = [
  {
    type: "washi-pink",
    label: "Washi Pink",
    emoji: "🎀",
    width: 40, height: 12,
    svg: `<svg viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="wp" patternUnits="userSpaceOnUse" width="20" height="20">
        <circle cx="10" cy="10" r="3" fill="rgba(255,255,255,0.3)"/>
      </pattern></defs>
      <rect width="200" height="60" fill="#f8a4b8" rx="2"/>
      <rect width="200" height="60" fill="url(#wp)" rx="2"/>
      <line x1="0" y1="2" x2="200" y2="2" stroke="rgba(255,255,255,0.2)" stroke-width="1" stroke-dasharray="4,4"/>
      <line x1="0" y1="58" x2="200" y2="58" stroke="rgba(255,255,255,0.2)" stroke-width="1" stroke-dasharray="4,4"/>
    </svg>`,
  },
  {
    type: "washi-blue",
    label: "Washi Blue",
    emoji: "💙",
    width: 40, height: 12,
    svg: `<svg viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="wb" patternUnits="userSpaceOnUse" width="16" height="16">
        <rect width="8" height="8" fill="rgba(255,255,255,0.15)"/>
        <rect x="8" y="8" width="8" height="8" fill="rgba(255,255,255,0.15)"/>
      </pattern></defs>
      <rect width="200" height="60" fill="#7ec8e3" rx="2"/>
      <rect width="200" height="60" fill="url(#wb)" rx="2"/>
    </svg>`,
  },
  {
    type: "washi-yellow",
    label: "Washi Yellow",
    emoji: "💛",
    width: 40, height: 12,
    svg: `<svg viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="wy" patternUnits="userSpaceOnUse" width="12" height="12">
        <line x1="0" y1="12" x2="12" y2="0" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
      </pattern></defs>
      <rect width="200" height="60" fill="#ffd966" rx="2"/>
      <rect width="200" height="60" fill="url(#wy)" rx="2"/>
    </svg>`,
  },
  {
    type: "washi-green",
    label: "Washi Green",
    emoji: "💚",
    width: 40, height: 12,
    svg: `<svg viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="wg" patternUnits="userSpaceOnUse" width="10" height="10">
        <circle cx="5" cy="5" r="2" fill="rgba(255,255,255,0.2)"/>
      </pattern></defs>
      <rect width="200" height="60" fill="#7bc47f" rx="2"/>
      <rect width="200" height="60" fill="url(#wg)" rx="2"/>
    </svg>`,
  },
  {
    type: "pushpin",
    label: "Push Pin",
    emoji: "📌",
    width: 8, height: 12,
    svg: `<svg viewBox="0 0 40 60" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="16" r="12" fill="#e74c3c" stroke="#c0392b" stroke-width="2"/>
      <circle cx="20" cy="16" r="4" fill="#ffffff" opacity="0.4"/>
      <line x1="20" y1="28" x2="20" y2="55" stroke="#888" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  },
  {
    type: "paperclip",
    label: "Paper Clip",
    emoji: "📎",
    width: 8, height: 20,
    svg: `<svg viewBox="0 0 40 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 95 L12 25 Q12 8 20 8 Q28 8 28 25 L28 70 Q28 82 20 82 Q12 82 12 70 L12 30"
        fill="none" stroke="#b0b0b0" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  },
  {
    type: "star",
    label: "Star",
    emoji: "⭐",
    width: 12, height: 12,
    svg: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
      <polygon points="30,2 37,22 58,22 41,36 47,56 30,44 13,56 19,36 2,22 23,22"
        fill="#ffd700" stroke="#e6ac00" stroke-width="1.5"/>
    </svg>`,
  },
  {
    type: "heart",
    label: "Heart",
    emoji: "❤️",
    width: 12, height: 11,
    svg: `<svg viewBox="0 0 60 55" xmlns="http://www.w3.org/2000/svg">
      <path d="M30 50 C10 35 0 20 0 14 Q0 0 15 0 Q25 0 30 12 Q35 0 45 0 Q60 0 60 14 C60 20 50 35 30 50Z"
        fill="#e74c3c"/>
    </svg>`,
  },
  {
    type: "tape-clear",
    label: "Clear Tape",
    emoji: "📋",
    width: 35, height: 10,
    svg: `<svg viewBox="0 0 200 50" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="50" fill="rgba(255,255,200,0.35)" rx="1"/>
      <line x1="0" y1="1" x2="200" y2="1" stroke="rgba(0,0,0,0.08)" stroke-width="1"/>
      <line x1="0" y1="49" x2="200" y2="49" stroke="rgba(0,0,0,0.08)" stroke-width="1"/>
    </svg>`,
  },
];
