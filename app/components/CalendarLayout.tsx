"use client";

import React from "react";
import type { PhotoItem, PrintSettings } from "../lib/types";
import {
  resolvePhotoStyle,
  getCombinedFilter,
  getCropTransform,
  PAPER_SIZES,
} from "../lib/utils";
import { QualityImage } from "./QualityImage";

interface CalendarLayoutProps {
  photos: PhotoItem[];
  settings: PrintSettings;
  displayScale?: number;
  onEditPhoto?: (id: string) => void;
  forPrint?: boolean;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  // Returns 0=Monday ... 6=Sunday
  const d = new Date(year, month, 1).getDay();
  return d === 0 ? 6 : d - 1;
}

/**
 * Assign photos to months. If photo has EXIF date, use that month.
 * Otherwise fill sequentially. Recycle if not enough photos.
 */
function assignPhotosToMonths(
  photos: PhotoItem[],
  year: number,
  startMonth: number
): (PhotoItem | null)[] {
  const months: (PhotoItem | null)[] = new Array(12).fill(null);

  // First pass: assign photos with matching EXIF dates
  const unassigned: PhotoItem[] = [];
  for (const photo of photos) {
    if (photo.photoDate) {
      const pYear = photo.photoDate.getFullYear();
      const pMonth = photo.photoDate.getMonth();
      if (pYear === year && months[pMonth] === null) {
        months[pMonth] = photo;
        continue;
      }
    }
    unassigned.push(photo);
  }

  // Second pass: fill remaining months sequentially
  let idx = 0;
  for (let m = 0; m < 12; m++) {
    const monthIdx = (startMonth + m) % 12;
    if (months[monthIdx] === null && unassigned.length > 0) {
      months[monthIdx] = unassigned[idx % unassigned.length];
      idx++;
    }
  }

  return months;
}

export function CalendarLayout({
  photos,
  settings,
  displayScale = 1,
  onEditPhoto,
  forPrint = false,
}: CalendarLayoutProps) {
  const year = settings.calendarYear;
  const startMonth = settings.calendarStartMonth;
  const style = settings.calendarStyle;
  const highlightColor = settings.calendarHighlightColor;
  const paperDim = PAPER_SIZES[settings.paperSize];
  const pageWidthMm = paperDim.width;
  const pageHeightMm = paperDim.height;

  const monthPhotos = assignPhotosToMonths(photos, year, startMonth);

  // Generate 12 month pages
  const monthPages: { month: number; photo: PhotoItem | null }[] = [];
  for (let i = 0; i < 12; i++) {
    const m = (startMonth + i) % 12;
    monthPages.push({ month: m, photo: monthPhotos[m] });
  }

  const renderMonthPage = (monthIdx: number, photo: PhotoItem | null, pageNum: number) => {
    const daysInMonth = getDaysInMonth(year, monthIdx);
    const firstDay = getFirstDayOfWeek(year, monthIdx);
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);

    const rows: (number | null)[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      rows.push(days.slice(i, i + 7));
    }
    // Pad last row
    while (rows.length > 0 && rows[rows.length - 1].length < 7) {
      rows[rows.length - 1].push(null);
    }

    const photoHeightPct = 58;
    const calendarHeightPct = 42;

    // Resolve photo style if we have a photo
    let filter = "none";
    let imgTransform: string | undefined;
    if (photo) {
      const resolved = resolvePhotoStyle(photo, settings);
      filter = getCombinedFilter(resolved.brightness, resolved.contrast, resolved.saturation, resolved.photoFilter);
      const rotation = settings.orientation === "auto" ? photo.rotation : photo.rotation;
      imgTransform = getCropTransform(resolved.cropZoom, resolved.cropX, resolved.cropY, rotation);
      if (imgTransform === "none") imgTransform = undefined;
    }

    const isModern = style === "modern";
    const isMinimal = style === "minimal";

    return (
      <div
        key={monthIdx}
        className={forPrint ? "print-page" : ""}
        style={{
          width: `${pageWidthMm}mm`,
          height: `${pageHeightMm}mm`,
          backgroundColor: "#ffffff",
          position: "relative",
          overflow: "hidden",
          borderRadius: forPrint ? 0 : 3,
          boxShadow: forPrint ? undefined : "0 4px 24px rgba(0,0,0,0.25)",
          flexShrink: 0,
        }}
      >
        {/* Photo section (top) */}
        <div
          style={{
            width: "100%",
            height: `${photoHeightPct}%`,
            overflow: "hidden",
            position: "relative",
            cursor: photo && onEditPhoto ? "pointer" : "default",
          }}
          onClick={() => photo && onEditPhoto?.(photo.id)}
        >
          {photo ? (
            <QualityImage
              originalSrc={forPrint ? photo.url : (photo.thumbUrl || photo.url)}
              quality={settings.pictureQuality}
              alt={photo.name}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
                filter,
                transform: imgTransform,
                transformOrigin: "center center",
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background: "linear-gradient(135deg, #f0f0f0, #e0e0e0)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#bbb",
                fontSize: "14px",
              }}
            >
              No photo
            </div>
          )}
        </div>

        {/* Calendar grid section (bottom) */}
        <div
          style={{
            width: "100%",
            height: `${calendarHeightPct}%`,
            padding: "3mm 5mm 4mm 5mm",
            display: "flex",
            flexDirection: "column",
            fontFamily: isModern
              ? "'Inter', 'Segoe UI', sans-serif"
              : isMinimal
              ? "'Georgia', serif"
              : "'Arial', sans-serif",
          }}
        >
          {/* Month + Year header */}
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: isModern ? "flex-start" : "center",
              gap: "2mm",
              marginBottom: "2mm",
            }}
          >
            <span
              style={{
                fontSize: isModern ? "16px" : "14px",
                fontWeight: isModern ? 700 : 600,
                color: isModern ? highlightColor : "#333",
                letterSpacing: isModern ? "1px" : "0.5px",
                textTransform: isModern ? "uppercase" : "none",
              }}
            >
              {MONTH_NAMES[monthIdx]}
            </span>
            <span
              style={{
                fontSize: "11px",
                color: "#999",
                fontWeight: 400,
              }}
            >
              {year}
            </span>
          </div>

          {/* Day headers */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: "0",
              marginBottom: "1mm",
            }}
          >
            {DAY_HEADERS.map((day, i) => (
              <div
                key={day}
                style={{
                  textAlign: "center",
                  fontSize: "7px",
                  fontWeight: 600,
                  color: i === 6 ? highlightColor : "#999",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  padding: "0.5mm 0",
                }}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {rows.map((row, ri) => (
              <div
                key={ri}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7, 1fr)",
                  flex: 1,
                }}
              >
                {row.map((day, ci) => {
                  const isSunday = ci === 6;
                  const isToday =
                    day !== null &&
                    monthIdx === new Date().getMonth() &&
                    year === new Date().getFullYear() &&
                    day === new Date().getDate();

                  return (
                    <div
                      key={ci}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "9px",
                        fontWeight: isToday ? 700 : 400,
                        color: day === null
                          ? "transparent"
                          : isSunday
                          ? highlightColor
                          : "#444",
                        position: "relative",
                      }}
                    >
                      {isToday && (
                        <div
                          style={{
                            position: "absolute",
                            width: "5mm",
                            height: "5mm",
                            borderRadius: "50%",
                            backgroundColor: highlightColor,
                            opacity: 0.15,
                          }}
                        />
                      )}
                      {day}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Page number (preview only) */}
        {!forPrint && (
          <div
            style={{
              position: "absolute",
              bottom: 2,
              right: 4,
              fontSize: 7,
              color: "rgba(0,0,0,0.2)",
            }}
          >
            {pageNum + 1}/12
          </div>
        )}
      </div>
    );
  };

  if (forPrint) {
    return <>{monthPages.map((mp, i) => renderMonthPage(mp.month, mp.photo, i))}</>;
  }

  return (
    <div className="flex flex-col items-center gap-6 animate-fade-in">
      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <span className="badge badge-accent text-[10px]">12 pages</span>
        <span>Calendar {year}</span>
        <span>•</span>
        <span>{settings.paperSize}</span>
      </div>

      <p className="text-[10px] text-text-muted">
        💡 Click any photo to customize it. Photos with EXIF dates are auto-assigned to matching months.
      </p>

      <div className="flex flex-col items-center gap-8">
        {monthPages.map((mp, i) => {
          const actualWidthPx = pageWidthMm * 3.78;
          const maxWidth = 500;
          const fitScale = Math.min(maxWidth / actualWidthPx, 1) * displayScale;
          const displayWidth = actualWidthPx * fitScale;
          const displayHeight = (pageHeightMm * 3.78) * fitScale;

          return (
            <div key={i} className="flex flex-col items-center gap-2">
              <span className="text-[10px] text-text-muted font-medium">
                {MONTH_NAMES[mp.month]} {year}
              </span>
              <div style={{ width: displayWidth, height: displayHeight }}>
                <div
                  style={{
                    width: `${pageWidthMm}mm`,
                    height: `${pageHeightMm}mm`,
                    transform: `scale(${fitScale})`,
                    transformOrigin: "top left",
                  }}
                >
                  {renderMonthPage(mp.month, mp.photo, i)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
