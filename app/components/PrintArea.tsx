"use client";

import { forwardRef, useMemo } from "react";
import type { PhotoItem, PrintSettings, Sticker } from "../lib/types";
import {
  PAPER_SIZES,
  getCombinedFilter,
  getFrameStyles,
  getAspectRatioValue,
  getPhotoSizeAspectRatio,
  resolvePhotoStyle,
  getCropTransform,
  packPhotosMasonry,
} from "../lib/utils";
import { QualityImage } from "./QualityImage";
import { PhotoBoothLayout } from "./PhotoBoothLayout";
import { CalendarLayout } from "./CalendarLayout";
import { StickerOverlay } from "./StickerOverlay";

interface PrintAreaProps {
  photos: PhotoItem[];
  settings: PrintSettings;
  stickers: Sticker[];
}

/**
 * PrintArea renders actual content for printing.
 * Uses mm units for paper-accurate sizing.
 * Layout is optimized for zero paper waste — photos pack tightly from top.
 */
export const PrintArea = forwardRef<HTMLDivElement, PrintAreaProps>(
  function PrintArea({ photos, settings, stickers }, ref) {
    const paperDim = PAPER_SIZES[settings.paperSize];
    const paperWidthMm = paperDim.width;
    const paperHeightMm = paperDim.height;
    const bleedMm = settings.bleedMm || 0;

    const paddingMm = settings.padding / 3.78;
    const spacingMm = settings.spacing / 3.78;

    // Calculate pages dynamically based on the exact height of each row in mm using Greedy Masonry
    const pages = useMemo(() => {
      if (photos.length === 0) return [];
      const availW = paperWidthMm - paddingMm * 2;
      const availH = paperHeightMm - paddingMm * 2;
      return packPhotosMasonry(photos, settings, availW, availH, spacingMm, 1 / 3.78);
    }, [
      photos, paperWidthMm, paperHeightMm, paddingMm, spacingMm,
      settings.photosPerRow, settings.photoAspectRatio, settings.captionEnabled, settings.frameStyle
    ]);

    const getRotation = (photo: PhotoItem): number => {
      if (settings.orientation === "auto") return photo.rotation;
      const isLand = photo.width > photo.height;
      if (settings.orientation === "landscape" && !isLand) return (photo.rotation + 90) % 360;
      if (settings.orientation === "portrait" && isLand) return (photo.rotation + 90) % 360;
      return photo.rotation;
    };

    if (photos.length === 0) return null;

    // Non-masonry layout modes
    if (settings.layoutMode === "photobooth") {
      return (
        <div id="print-area" ref={ref} style={{ position: "fixed", left: "-9999px", top: 0, zIndex: -1 }}>
          <PhotoBoothLayout photos={photos} settings={settings} forPrint={true} />
        </div>
      );
    }

    if (settings.layoutMode === "calendar") {
      return (
        <div id="print-area" ref={ref} style={{ position: "fixed", left: "-9999px", top: 0, zIndex: -1 }}>
          <CalendarLayout photos={photos} settings={settings} forPrint={true} />
        </div>
      );
    }

    return (
      <div
        id="print-area"
        ref={ref}
        style={{ position: "fixed", left: "-9999px", top: 0, zIndex: -1 }}
      >
        {pages.map((pagePhotos, pageIndex) => {
          const contentHMm = pagePhotos.length > 0
            ? Math.max(...pagePhotos.map(p => p.y + p.height))
            : 0;
          // Clamp content to available area so it never exceeds the paper height
          const clampedContentHMm = Math.min(contentHMm, paperHeightMm - paddingMm * 2);
          const dynamicHeightMm = clampedContentHMm + paddingMm * 2;
          
          // Bleed zone: expand the page area by bleedMm on each side
          const pageWidthMm = paperWidthMm + bleedMm * 2;
          const pageHeightMm = dynamicHeightMm + bleedMm * 2;

          return (
            <div
              key={pageIndex}
              className="print-page"
              style={{
                width: `${pageWidthMm}mm`,
                height: `${pageHeightMm}mm`,
                backgroundColor: settings.backgroundColor,
                position: "relative",
                overflow: "clip",
              }}
            >
            {settings.showCutLines && (
              <div style={{
                position: "absolute", inset: `${bleedMm}mm`,
                border: "0.5px dashed #bbb",
                margin: `${paddingMm / 2}mm`,
                pointerEvents: "none", zIndex: 10,
              }} />
            )}

            {/* Bleed trim marks — show where to cut */}
            {bleedMm > 0 && (
              <>
                {/* Corner trim marks */}
                {[[0,0],[1,0],[0,1],[1,1]].map(([cx,cy]) => (
                  <div key={`trim-${cx}-${cy}`} style={{
                    position: "absolute",
                    left: cx === 0 ? `${bleedMm}mm` : "auto",
                    right: cx === 1 ? `${bleedMm}mm` : "auto",
                    top: cy === 0 ? `${bleedMm}mm` : "auto",
                    bottom: cy === 1 ? `${bleedMm}mm` : "auto",
                    width: 0, height: 0,
                    borderLeft: cx === 0 ? "none" : "0.3px solid #999",
                    borderRight: cx === 1 ? "none" : "0.3px solid #999",
                    borderTop: cy === 0 ? "none" : "0.3px solid #999",
                    borderBottom: cy === 1 ? "none" : "0.3px solid #999",
                    zIndex: 20,
                  }}>
                    <div style={{ position: "absolute", width: `${Math.min(bleedMm + 2, 8)}mm`, height: "0.3px", background: "#999", top: 0, [cx === 0 ? "right" : "left"]: 0 }} />
                    <div style={{ position: "absolute", height: `${Math.min(bleedMm + 2, 8)}mm`, width: "0.3px", background: "#999", left: 0, [cy === 0 ? "bottom" : "top"]: 0 }} />
                  </div>
                ))}
              </>
            )}

            <StickerOverlay
              stickers={stickers}
              pageIndex={pageIndex}
              onUpdateSticker={() => {}}
              onRemoveSticker={() => {}}
              interactive={false}
            />

            {/* Use absolute positioning wrapper for masonry — offset by bleedMm */}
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
                const aspectRatio = getPhotoSizeAspectRatio(
                  resolved,
                  settings.photoAspectRatio,
                  photo.width,
                  photo.height
                );
                const rotation = getRotation(photo);
                const filter = getCombinedFilter(
                  resolved.brightness, resolved.contrast,
                  resolved.saturation, resolved.photoFilter
                );
                const isPolaroid = resolved.frameStyle.startsWith("polaroid");
                const imgTransform = getCropTransform(resolved.cropZoom, resolved.cropX, resolved.cropY, rotation);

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
                  <div key={photo.id} style={{ position: "absolute", left: `${x}mm`, top: `${y}mm`, width: `${width}mm`, height: `${height}mm`, display: "flex", flexDirection: "column" }}>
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
                      }}>
                        <QualityImage
                          originalSrc={photo.url}
                          quality={resolved.pictureQuality}
                          alt={photo.name}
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

                      {/* Polaroid caption INSIDE bottom white */}
                      {isPolaroid && settings.captionEnabled && photo.caption && (
                        <div style={{
                          position: "absolute", bottom: 0, left: 0, right: 0,
                          height: `${fwMm * 4}mm`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          padding: "0 2mm", backgroundColor: resolved.frameColor,
                        }}>
                          <p style={{
                            fontSize: `${resolved.captionFontSize}px`,
                            color: resolved.captionColor, textAlign: resolved.captionAlign,
                            lineHeight: 1.2, fontFamily: "'Caveat', cursive",
                            overflow: "hidden", textOverflow: "ellipsis",
                            whiteSpace: "nowrap", width: "100%",
                          }}>
                            {photo.caption}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Non-polaroid caption below */}
                    {!isPolaroid && settings.captionEnabled && photo.caption && (
                      <p style={{
                        fontSize: `${resolved.captionFontSize}px`,
                        color: resolved.captionColor, textAlign: resolved.captionAlign,
                        marginTop: "2mm", lineHeight: 1.3,
                      }}>
                        {photo.caption}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          );
        })}
      </div>
    );
  }
);
