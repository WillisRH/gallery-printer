"use client";

import React, { useState, useMemo } from "react";
import type { PhotoItem, PrintSettings, Sticker, StickerType } from "../lib/types";
import {
  PAPER_SIZES,
  mmToPx,
  getCombinedFilter,
  getFrameStyles,
  getAspectRatioValue,
  getPhotoSizeAspectRatio,
  calculatePhotoDimensionsCm,
  resolvePhotoStyle,
  getCropTransform,
  hasOverrides,
  packPhotosMasonry,
  generateId,
} from "../lib/utils";
import { QualityImage } from "./QualityImage";
import { StickerOverlay } from "./StickerOverlay";
import { StickerPalette } from "./StickerPalette";
import { PhotoBoothLayout } from "./PhotoBoothLayout";
import { CalendarLayout } from "./CalendarLayout";

interface PrintPreviewProps {
  photos: PhotoItem[];
  settings: PrintSettings;
  onPrint: () => void;
  onEditPhoto: (id: string) => void;
  stickers: Sticker[];
  activeStickerType: string | null;
  onAddSticker: (sticker: Sticker) => void;
  onUpdateSticker: (id: string, updates: Partial<Sticker>) => void;
  onRemoveSticker: (id: string) => void;
  onSelectStickerType: (type: StickerType | null) => void;
  onClearAllStickers: () => void;
}

export const PrintPreview = React.memo(function PrintPreview({
  photos,
  settings,
  onPrint,
  onEditPhoto,
  stickers,
  activeStickerType,
  onAddSticker,
  onUpdateSticker,
  onRemoveSticker,
  onSelectStickerType,
  onClearAllStickers,
}: PrintPreviewProps) {
  const [zoom, setZoom] = useState(100);
  const paperDim = PAPER_SIZES[settings.paperSize];

  const paperWidthMm = paperDim.width;
  const paperHeightMm = paperDim.height;
  const bleedMm = settings.bleedMm || 0;
  const paddingMm = settings.padding / 3.78;
  const spacingMm = settings.spacing / 3.78;

  const photoDimensions = useMemo(
    () => calculatePhotoDimensionsCm(settings),
    [settings]
  );

  // Calculate pages using Greedy Masonry in exact mm to match PrintArea
  const pages = useMemo(() => {
    if (photos.length === 0) return [];
    const availW = paperWidthMm - paddingMm * 2;
    const availH = paperHeightMm - paddingMm * 2;
    return packPhotosMasonry(photos, settings, availW, availH, spacingMm, 1 / 3.78);
  }, [photos, paperWidthMm, paperHeightMm, paddingMm, spacingMm, settings]);

  const baseScale = 0.85;
  const maxWidth = 600;
  const totalWidthMm = paperWidthMm + bleedMm * 2;
  const actualWidthPx = totalWidthMm * 3.78;
  const targetWidthPx = Math.min(actualWidthPx * baseScale, maxWidth);
  const fitScale = targetWidthPx / actualWidthPx;
  const displayScale = fitScale * (zoom / 100);

  const getRotation = (photo: PhotoItem): number => {
    if (settings.orientation === "auto") return photo.rotation;
    const isLandscape = photo.width > photo.height;
    if (settings.orientation === "landscape" && !isLandscape) return (photo.rotation + 90) % 360;
    if (settings.orientation === "portrait" && isLandscape) return (photo.rotation + 90) % 360;
    return photo.rotation;
  };

  if (photos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in">
        <div className="w-20 h-20 rounded-2xl bg-surface border border-border flex items-center justify-center mb-5">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
            <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
          </svg>
        </div>
        <h2 className="text-base font-semibold text-text-secondary mb-1">No Photos to Preview</h2>
        <p className="text-xs text-text-muted max-w-[250px]">
          Upload photos to see a live preview of your print layout.
        </p>
      </div>
    );
  }

  // For non-masonry layouts, delegate to specialized components
  if (settings.layoutMode === "photobooth") {
    return (
      <div className="flex flex-col items-center gap-6 animate-fade-in">
        <StickerPalette
          activeStickerType={activeStickerType}
          onSelectSticker={onSelectStickerType}
          stickerCount={stickers.length}
          onClearAll={onClearAllStickers}
        />
        <PhotoBoothLayout photos={photos} settings={settings} onEditPhoto={onEditPhoto} />
        <button onClick={onPrint} className="btn btn-primary btn-lg animate-pulse-glow" id="preview-print-button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 6 2 18 2 18 9" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" />
          </svg>
          Print Strips
        </button>
      </div>
    );
  }

  if (settings.layoutMode === "calendar") {
    return (
      <div className="flex flex-col items-center gap-6 animate-fade-in">
        <CalendarLayout photos={photos} settings={settings} onEditPhoto={onEditPhoto} />
        <button onClick={onPrint} className="btn btn-primary btn-lg animate-pulse-glow" id="preview-print-button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 6 2 18 2 18 9" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" />
          </svg>
          Print Calendar
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 animate-fade-in">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <span className="badge badge-accent text-[10px]">
            {pages.length} page{pages.length !== 1 ? "s" : ""}
          </span>
          <span>{settings.paperSize}</span>
          <span>•</span>
          <span>{settings.photosPerRow}/row</span>
          <span className="badge badge-success text-[10px]">
            {photoDimensions.widthCm} × {photoDimensions.heightCm} cm
          </span>
        </div>

        <div className="h-4 w-px bg-border" />

        {/* Zoom controls */}
        <div className="zoom-controls">
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => setZoom((z) => Math.max(50, z - 10))}
            title="Zoom out"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <span className="text-[11px] font-medium text-text-secondary w-10 text-center">
            {zoom}%
          </span>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => setZoom((z) => Math.min(200, z + 10))}
            title="Zoom in"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => setZoom(100)}
            title="Reset zoom"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
          </button>
        </div>
      </div>

      {/* Sticker Palette */}
      <StickerPalette
        activeStickerType={activeStickerType}
        onSelectSticker={onSelectStickerType}
        stickerCount={stickers.length}
        onClearAll={onClearAllStickers}
      />

      {/* Hint */}
      <p className="text-[10px] text-text-muted">
        💡 Click any photo in the preview to customize it individually
      </p>

      {/* Pages */}
      <div className="w-full overflow-hidden flex justify-center">
        <div className="flex flex-col items-center gap-8">
          {pages.map((pagePhotos, pageIndex) => {
            const contentHMm = pagePhotos.length > 0 
              ? Math.max(...pagePhotos.map(p => p.y + p.height)) 
              : 0;
            // Clamp content to available area so it never exceeds the paper height
            const clampedContentHMm = Math.min(contentHMm, paperHeightMm - paddingMm * 2);
            const dynamicHeightMm = clampedContentHMm + paddingMm * 2;
            const totalHeightMm = dynamicHeightMm + bleedMm * 2;

            const displayWidth = actualWidthPx * displayScale;
            const displayHeight = (totalHeightMm * 3.78) * displayScale;

            return (
              <div key={pageIndex} className="flex flex-col items-center gap-2">
                <span className="text-[10px] text-text-muted font-medium">
                  Page {pageIndex + 1} / {pages.length}
                  {bleedMm > 0 && <span className="ml-1 text-warning">+{bleedMm}mm bleed</span>}
                </span>
                
                {/* Layout Wrapper (reserves space in flow) */}
                <div style={{ width: displayWidth, height: displayHeight }}>
                  {/* Scaled container that is sized in actual mm */}
                  <div
                    className="relative origin-top-left"
                    style={{
                      width: `${totalWidthMm}mm`,
                      height: `${totalHeightMm}mm`,
                      transform: `scale(${displayScale})`,
                      backgroundColor: settings.backgroundColor,
                      borderRadius: 3,
                      overflow: "clip",
                      boxShadow: "0 4px 24px rgba(0,0,0,0.25), 0 0 0 1px rgba(255,255,255,0.03)",
                      contain: "content",
                    }}
                  >
                  {/* Bleed zone indicator */}
                  {bleedMm > 0 && (
                    <div
                      className="absolute pointer-events-none z-10"
                      style={{
                        inset: `${bleedMm}mm`,
                        border: "1px dashed rgba(245,158,11,0.5)",
                      }}
                    />
                  )}
                  {settings.showCutLines && (
                    <div
                      className="absolute pointer-events-none z-10"
                      style={{
                        inset: `${bleedMm}mm`,
                        border: "0.5px dashed rgba(150,150,150,0.4)",
                        margin: `${paddingMm / 2}mm`,
                      }}
                    />
                  )}

                  {/* Sticker Overlay */}
                  <StickerOverlay
                    stickers={stickers}
                    pageIndex={pageIndex}
                    onUpdateSticker={onUpdateSticker}
                    onRemoveSticker={onRemoveSticker}
                    interactive={true}
                  />

                  {/* Click to place sticker */}
                  {activeStickerType && (
                    <div
                      className="absolute inset-0 z-30 cursor-crosshair"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = ((e.clientX - rect.left) / rect.width) * 100;
                        const y = ((e.clientY - rect.top) / rect.height) * 100;
                        onAddSticker({
                          id: generateId(),
                          type: activeStickerType as StickerType,
                          pageIndex,
                          x,
                          y,
                          rotation: Math.random() * 20 - 10,
                          scale: 1,
                        });
                      }}
                    />
                  )}

                  <div
                    style={{
                      position: "relative",
                      width: `${paperWidthMm - paddingMm * 2}mm`,
                      height: `${dynamicHeightMm - paddingMm * 2}mm`,
                      margin: `${paddingMm + bleedMm}mm`,
                    }}
                  >
                    {pagePhotos.map((packed) => {
                      const { photo, x, y, width, height } = packed;
                      const resolved = resolvePhotoStyle(photo, settings);
                      const fwMm = resolved.frameWidth / 3.78;
                      const frameCSS = getFrameStyles(resolved);
                      const rotation = getRotation(photo);
                      const filter = getCombinedFilter(
                        resolved.brightness,
                        resolved.contrast,
                        resolved.saturation,
                        resolved.photoFilter
                      );
                      const imgTransform = getCropTransform(resolved.cropZoom, resolved.cropX, resolved.cropY, rotation);
                      const isPolaroid = resolved.frameStyle.startsWith("polaroid");
                      const photoHasOverrides = hasOverrides(photo);
                      
                      // Convert px frame values to mm
                      const printFrame: Record<string, string | number | undefined> = {};
                      for (const [key, value] of Object.entries(frameCSS)) {
                        if (typeof value === "string" && value.includes("px")) {
                          printFrame[key] = value.replace(
                            /(\d+(?:\.\d+)?)px/g,
                            (_, num) => `${(parseFloat(num) / 3.78).toFixed(2)}mm`
                          );
                        } else {
                          printFrame[key] = value as string;
                        }
                      }

                      return (
                        <div
                          key={photo.id}
                          className="preview-photo-clickable flex flex-col"
                          onClick={() => onEditPhoto(photo.id)}
                          title="Click to customize this photo"
                          style={{
                            position: "absolute",
                            left: `${x}mm`,
                            top: `${y}mm`,
                            width: `${width}mm`,
                            height: `${height}mm`,
                          }}
                        >
                          <div
                            style={{
                              ...printFrame,
                              height: "100%",
                              backgroundColor:
                                resolved.frameStyle !== "none" && resolved.frameStyle !== "polaroid-custom"
                                  ? resolved.frameColor
                                  : "transparent",
                              position: "relative",
                            }}
                          >
                            {resolved.frameStyle === "polaroid-custom" && resolved.customFrameUrl && (
                              <img
                                src={resolved.customFrameUrl}
                                style={{
                                  position: "absolute",
                                  top: 0, left: 0, width: "100%", height: "100%",
                                  pointerEvents: "none", zIndex: 10,
                                }}
                                alt="Custom Frame"
                              />
                            )}
                            {/* Inner clip container — keeps crop-zoom inside the frame */}
                            <div style={{
                              width: "100%",
                              height: "100%",
                              overflow: "hidden",
                              position: "relative",
                              borderRadius: printFrame.borderRadius as string,
                            }}>
                              <QualityImage
                                originalSrc={photo.thumbUrl || photo.url}
                                quality={resolved.pictureQuality}
                                alt={photo.name}
                                loading="lazy"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                  objectPosition: resolved.objectPosition,
                                  display: "block",
                                  filter,
                                  transform: imgTransform !== "none" ? imgTransform : undefined,
                                  transformOrigin: "center center",
                                }}
                              />
                            </div>

                            {/* Polaroid caption INSIDE the bottom white space */}
                            {isPolaroid && settings.captionEnabled && photo.caption && (
                              <div
                                style={{
                                  position: "absolute",
                                  bottom: 0,
                                  left: 0,
                                  right: 0,
                                  height: printFrame.paddingBottom as string || `${fwMm * 4}mm`,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: "0 2mm",
                                  backgroundColor: resolved.frameColor,
                                }}
                              >
                                <p
                                  style={{
                                    fontSize: `${resolved.captionFontSize}px`,
                                    color: resolved.captionColor,
                                    textAlign: resolved.captionAlign,
                                    lineHeight: 1.2,
                                    fontFamily: "'Caveat', 'Comic Sans MS', cursive",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                    width: "100%",
                                  }}
                                >
                                  {photo.caption}
                                </p>
                              </div>
                            )}

                            {/* Override indicator dot */}
                            {photoHasOverrides && (
                              <div
                                style={{
                                  position: "absolute",
                                  top: 3,
                                  right: 3,
                                  width: 6,
                                  height: 6,
                                  borderRadius: "50%",
                                  background: "var(--accent)",
                                  border: "1px solid white",
                                  transform: `scale(${1/displayScale})`, // keep dot visually small
                                }}
                              />
                            )}
                          </div>

                          {/* Non-polaroid caption */}
                          {!isPolaroid && settings.captionEnabled && photo.caption && (
                            <p
                              style={{
                                fontSize: `${resolved.captionFontSize}px`,
                                color: resolved.captionColor,
                                textAlign: resolved.captionAlign,
                                marginTop: "2mm",
                                lineHeight: 1.3,
                              }}
                            >
                              {photo.caption}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>

      {/* Print Button */}
      <button
        onClick={onPrint}
        className="btn btn-primary btn-lg animate-pulse-glow"
        id="preview-print-button"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
        Print {pages.length > 1 ? `All ${pages.length} Pages` : "Page"}
      </button>
    </div>
  );
});
