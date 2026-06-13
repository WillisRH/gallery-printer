"use client";

import React from "react";
import type { StickerType } from "../lib/types";
import { STICKER_ASSETS } from "../lib/stickerAssets";

interface StickerPaletteProps {
  activeStickerType: string | null;
  onSelectSticker: (type: StickerType | null) => void;
  stickerCount: number;
  onClearAll: () => void;
}

export function StickerPalette({
  activeStickerType,
  onSelectSticker,
  stickerCount,
  onClearAll,
}: StickerPaletteProps) {
  return (
    <div className="flex flex-col gap-2 p-3 border border-border rounded-lg bg-surface">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-text-secondary flex items-center gap-1">
          🎨 Stickers
          {stickerCount > 0 && (
            <span className="badge badge-accent text-[9px]">{stickerCount}</span>
          )}
        </span>
        {stickerCount > 0 && (
          <button
            onClick={onClearAll}
            className="text-[10px] text-red-400 hover:text-red-300 transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {STICKER_ASSETS.map((asset) => (
          <button
            key={asset.type}
            onClick={() =>
              onSelectSticker(
                activeStickerType === asset.type ? null : asset.type
              )
            }
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-md transition-all text-[10px] ${
              activeStickerType === asset.type
                ? "bg-accent/20 ring-1 ring-accent"
                : "hover:bg-surface-hover"
            }`}
            title={`${asset.label} — Click to place on preview`}
          >
            <span className="text-base">{asset.emoji}</span>
            <span className="text-text-muted leading-none truncate w-full text-center">
              {asset.label.split(" ")[1] || asset.label}
            </span>
          </button>
        ))}
      </div>

      {activeStickerType && (
        <p className="text-[10px] text-accent animate-pulse">
          ✨ Click anywhere on the preview to place the sticker
        </p>
      )}
    </div>
  );
}
