"use client";

import React from "react";
import type { PhotoItem, PrintSettings } from "../lib/types";
import {
  resolvePhotoStyle,
  getCombinedFilter,
  getCropTransform,
} from "../lib/utils";
import { QualityImage } from "./QualityImage";

interface PhotoBoothLayoutProps {
  photos: PhotoItem[];
  settings: PrintSettings;
  displayScale?: number;
  onEditPhoto?: (id: string) => void;
  forPrint?: boolean;
}

/**
 * Korean Photo Booth Strip Layout (Life4Cuts / Photoism style)
 * Renders photos in vertical strips of 3 or 4 photos.
 * Real dimensions: ~51mm × 152mm (4-cut) or ~51mm × 127mm (3-cut)
 */
export function PhotoBoothLayout({
  photos,
  settings,
  displayScale = 1,
  onEditPhoto,
  forPrint = false,
}: PhotoBoothLayoutProps) {
  const cuts = settings.boothCuts;
  const stripWidthMm = 51;
  const photoHeightMm = 30;
  const photoSpacing = 2; // mm between photos
  const topPad = 4;
  const bottomPad = cuts === 4 ? 18 : 14; // extra space for text at bottom
  const sidePad = 4;
  const stripHeightMm =
    topPad + cuts * photoHeightMm + (cuts - 1) * photoSpacing + bottomPad;

  // Group photos into strips
  const strips: PhotoItem[][] = [];
  for (let i = 0; i < photos.length; i += cuts) {
    const chunk = photos.slice(i, i + cuts);
    if (chunk.length > 0) strips.push(chunk);
  }

  if (strips.length === 0) return null;

  const bgStyle: React.CSSProperties = settings.boothBgGradient
    ? { background: settings.boothBgGradient }
    : { backgroundColor: settings.boothBgColor };

  const renderStrip = (stripPhotos: PhotoItem[], stripIndex: number) => (
    <div
      key={stripIndex}
      className={forPrint ? "print-page" : ""}
      style={{
        width: `${stripWidthMm}mm`,
        height: `${stripHeightMm}mm`,
        ...bgStyle,
        borderRadius: forPrint ? 0 : 4,
        overflow: "hidden",
        position: "relative",
        flexShrink: 0,
        boxShadow: forPrint
          ? undefined
          : "0 4px 24px rgba(0,0,0,0.25), 0 0 0 1px rgba(255,255,255,0.03)",
      }}
    >
      {/* Photos */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: `${photoSpacing}mm`,
          padding: `${topPad}mm ${sidePad}mm 0 ${sidePad}mm`,
        }}
      >
        {stripPhotos.map((photo, idx) => {
          const resolved = resolvePhotoStyle(photo, settings);
          const filter = getCombinedFilter(
            resolved.brightness,
            resolved.contrast,
            resolved.saturation,
            resolved.photoFilter
          );
          const rotation =
            settings.orientation === "auto"
              ? photo.rotation
              : settings.orientation === "landscape" && photo.width <= photo.height
              ? (photo.rotation + 90) % 360
              : settings.orientation === "portrait" && photo.width > photo.height
              ? (photo.rotation + 90) % 360
              : photo.rotation;
          const imgTransform = getCropTransform(
            resolved.cropZoom,
            resolved.cropX,
            resolved.cropY,
            rotation
          );

          return (
            <div
              key={photo.id}
              onClick={() => onEditPhoto?.(photo.id)}
              style={{
                width: `${stripWidthMm - sidePad * 2}mm`,
                height: `${photoHeightMm}mm`,
                borderRadius: "2mm",
                overflow: "hidden",
                cursor: onEditPhoto ? "pointer" : "default",
                flexShrink: 0,
              }}
            >
              <QualityImage
                originalSrc={forPrint ? photo.url : (photo.thumbUrl || photo.url)}
                quality={resolved.pictureQuality}
                alt={photo.name}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                  filter,
                  transform: imgTransform !== "none" ? imgTransform : undefined,
                  transformOrigin: "center center",
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Bottom text area */}
      {settings.boothText && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: `${bottomPad - 2}mm`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 3mm",
          }}
        >
          <p
            style={{
              fontSize: "8px",
              color: settings.boothTextColor,
              textAlign: "center",
              fontFamily: "'Caveat', 'Comic Sans MS', cursive",
              letterSpacing: "0.5px",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              width: "100%",
            }}
          >
            {settings.boothText}
          </p>
        </div>
      )}

      {/* Strip number label (preview only) */}
      {!forPrint && strips.length > 1 && (
        <div
          style={{
            position: "absolute",
            top: 1,
            right: 2,
            fontSize: 8,
            color: "rgba(0,0,0,0.3)",
            fontWeight: 600,
          }}
        >
          #{stripIndex + 1}
        </div>
      )}
    </div>
  );

  if (forPrint) {
    return <>{strips.map((s, i) => renderStrip(s, i))}</>;
  }

  return (
    <div className="flex flex-col items-center gap-6 animate-fade-in">
      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <span className="badge badge-accent text-[10px]">
          {strips.length} strip{strips.length !== 1 ? "s" : ""}
        </span>
        <span>{cuts}-Cut</span>
        <span>•</span>
        <span>{stripWidthMm} × {stripHeightMm} mm</span>
      </div>

      <p className="text-[10px] text-text-muted">
        💡 Click any photo to customize it individually
      </p>

      <div
        className="flex flex-wrap justify-center gap-6"
        style={{ transform: `scale(${displayScale})`, transformOrigin: "top center" }}
      >
        {strips.map((s, i) => renderStrip(s, i))}
      </div>
    </div>
  );
}
