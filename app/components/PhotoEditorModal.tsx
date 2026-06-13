"use client";

import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import type {
  PhotoItem,
  PhotoOverrides,
  PrintSettings,
  FrameStyle,
  PhotoFilter,
  PhotoSize,
  ResolvedPhotoStyle,
} from "../lib/types";
import {
  FRAME_STYLES,
  PHOTO_FILTERS,
  PHOTO_SIZES,
  OBJECT_POSITIONS,
  resolvePhotoStyle,
  getCombinedFilter,
  getFrameStyles,
  getCropTransform,
  formatFileSize,
  countOverrides,
  getPhotoSizeAspectRatio,
} from "../lib/utils";

interface PhotoEditorModalProps {
  photo: PhotoItem;
  settings: PrintSettings;
  onUpdate: (photo: PhotoItem) => void;
  onClose: () => void;
}

/** Downscale image to a small thumbnail for fast preview rendering */
function createThumbnail(url: string, maxSize: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      } else {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

export function PhotoEditorModal({ photo, settings, onUpdate, onClose }: PhotoEditorModalProps) {
  const [localPhoto, setLocalPhoto] = useState<PhotoItem>(() => ({ ...photo }));
  const [thumbUrl, setThumbUrl] = useState<string>(photo.url);
  const imgRef = useRef<HTMLImageElement>(null);
  const rafRef = useRef<number>(0);
  const dragRef = useRef<{
    startX: number; startY: number;
    startCropX: number; startCropY: number;
    curX: number; curY: number;
  } | null>(null);

  // Generate thumbnail on mount for fast preview
  useEffect(() => {
    let cancelled = false;
    createThumbnail(photo.url, 480).then((url) => {
      if (!cancelled) setThumbUrl(url);
    });
    return () => { cancelled = true; };
  }, [photo.url]);

  const resolved = useMemo(() => resolvePhotoStyle(localPhoto, settings), [localPhoto, settings]);
  const overrideCount = useMemo(() => countOverrides(localPhoto), [localPhoto]);
  const previewFilter = useMemo(
    () => getCombinedFilter(resolved.brightness, resolved.contrast, resolved.saturation, resolved.photoFilter),
    [resolved.brightness, resolved.contrast, resolved.saturation, resolved.photoFilter]
  );
  const previewFrame = useMemo(
    () => getFrameStyles(resolved),
    [resolved]
  );
  const cropTransform = useMemo(
    () => getCropTransform(resolved.cropZoom, resolved.cropX, resolved.cropY, localPhoto.rotation),
    [resolved.cropZoom, resolved.cropX, resolved.cropY, localPhoto.rotation]
  );

  const updateOverride = useCallback(<K extends keyof PhotoOverrides>(key: K, value: PhotoOverrides[K]) => {
    setLocalPhoto((prev) => ({ ...prev, overrides: { ...prev.overrides, [key]: value } }));
  }, []);

  const clearOverride = useCallback((key: keyof PhotoOverrides) => {
    setLocalPhoto((prev) => {
      const o = { ...prev.overrides }; delete o[key];
      return { ...prev, overrides: o };
    });
  }, []);

  const clearAllOverrides = useCallback(() => {
    setLocalPhoto((prev) => ({ ...prev, overrides: {} }));
  }, []);

  const handleSave = useCallback(() => { onUpdate(localPhoto); onClose(); }, [localPhoto, onUpdate, onClose]);

  // === DIRECT DOM crop: zero re-renders during drag ===
  const applyDOMTransform = useCallback((zoom: number, cx: number, cy: number, rot: number) => {
    if (!imgRef.current) return;
    const t = getCropTransform(zoom, cx, cy, rot);
    imgRef.current.style.transform = t !== "none" ? t : "";
  }, []);

  const maxOffset = useCallback((z: number) => (z - 1) * 25, []);

  const wheelTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const wheelStateRef = useRef({ zoom: 1, x: 0, y: 0 });

  // Keep wheel state in sync when external state changes
  useEffect(() => {
    wheelStateRef.current = {
      zoom: localPhoto.overrides.cropZoom ?? 1,
      x: localPhoto.overrides.cropX ?? 0,
      y: localPhoto.overrides.cropY ?? 0,
    };
  }, [localPhoto.overrides.cropZoom, localPhoto.overrides.cropX, localPhoto.overrides.cropY]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const cur = wheelStateRef.current;
    const nz = Math.round(Math.max(1, Math.min(5, cur.zoom + (e.deltaY > 0 ? -0.1 : 0.1))) * 10) / 10;
    const mo = (nz - 1) * 25;
    const nx = Math.max(-mo, Math.min(mo, cur.x));
    const ny = Math.max(-mo, Math.min(mo, cur.y));
    
    wheelStateRef.current = { zoom: nz, x: nx, y: ny };

    // Direct DOM update (buttery smooth)
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      applyDOMTransform(nz, nx, ny, localPhoto.rotation);
    });

    // Debounce React state update (avoids lag cascade)
    if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
    wheelTimeoutRef.current = setTimeout(() => {
      setLocalPhoto((prev) => ({
        ...prev,
        overrides: { ...prev.overrides, cropZoom: nz, cropX: nx, cropY: ny }
      }));
    }, 150);
  }, [localPhoto.rotation, applyDOMTransform]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const zoom = localPhoto.overrides.cropZoom ?? 1;
    if (zoom <= 1) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    const cx = localPhoto.overrides.cropX ?? 0;
    const cy = localPhoto.overrides.cropY ?? 0;
    dragRef.current = { startX: e.clientX, startY: e.clientY, startCropX: cx, startCropY: cy, curX: cx, curY: cy };
  }, [localPhoto.overrides.cropZoom, localPhoto.overrides.cropX, localPhoto.overrides.cropY]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const zoom = localPhoto.overrides.cropZoom ?? 1;
    const mo = maxOffset(zoom);
    const sens = 0.15;
    const nx = Math.max(-mo, Math.min(mo, dragRef.current.startCropX + (e.clientX - dragRef.current.startX) * sens));
    const ny = Math.max(-mo, Math.min(mo, dragRef.current.startCropY + (e.clientY - dragRef.current.startY) * sens));
    dragRef.current.curX = Math.round(nx * 10) / 10;
    dragRef.current.curY = Math.round(ny * 10) / 10;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      applyDOMTransform(zoom, dragRef.current!.curX, dragRef.current!.curY, localPhoto.rotation);
    });
  }, [localPhoto.overrides.cropZoom, localPhoto.rotation, applyDOMTransform, maxOffset]);

  const handlePointerUp = useCallback(() => {
    if (!dragRef.current) return;
    const fx = dragRef.current.curX, fy = dragRef.current.curY;
    dragRef.current = null;
    cancelAnimationFrame(rafRef.current);
    setLocalPhoto((prev) => ({ ...prev, overrides: { ...prev.overrides, cropX: fx, cropY: fy } }));
  }, []);

  const resetCrop = useCallback(() => {
    setLocalPhoto((prev) => {
      const o = { ...prev.overrides }; delete o.cropZoom; delete o.cropX; delete o.cropY;
      return { ...prev, overrides: o };
    });
  }, []);

  const hasCrop = resolved.cropZoom !== 1 || resolved.cropX !== 0 || resolved.cropY !== 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }} onClick={onClose}>
      <div className="bg-background border border-border rounded-xl shadow-lg flex flex-col editor-modal"
        style={{ width: 880, maxWidth: "95vw", height: "88vh" }} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold">✏️ Edit Photo</h2>
            <span className="text-[11px] text-text-muted truncate max-w-[180px]">{photo.name}</span>
            {overrideCount > 0 && (
              <span className="badge badge-accent text-[10px]">{overrideCount} override{overrideCount !== 1 ? "s" : ""}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {overrideCount > 0 && (
              <button className="btn btn-ghost btn-sm text-[11px] text-warning" onClick={clearAllOverrides}>⟲ Reset</button>
            )}
            <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 flex min-h-0">
          {/* Preview */}
          <div className="flex-shrink-0 flex flex-col items-center justify-center p-5 gap-3"
            style={{ width: 320, background: "var(--preview-bg, #050507)", contain: "layout style" }}>
            <div style={{ width: "100%", maxWidth: 240 }}>
              <div
                style={{
                  ...previewFrame,
                  width: "100%",
                  backgroundColor:
                    resolved.frameStyle !== "none" && resolved.frameStyle !== "polaroid-custom"
                      ? resolved.frameColor
                      : "transparent",
                  position: "relative",
                  contain: "paint",
                  touchAction: "none",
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
                <div 
                  style={{ 
                    width: "100%", 
                    position: "relative",
                    overflow: "hidden",
                    aspectRatio: getPhotoSizeAspectRatio(resolved, settings.photoAspectRatio, localPhoto.width, localPhoto.height) || (localPhoto.width && localPhoto.height ? `${localPhoto.width}/${localPhoto.height}` : "1"),
                    cursor: resolved.cropZoom > 1 ? "grab" : "zoom-in",
                  }}
                  onWheel={handleWheel}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                >
                  <img ref={imgRef} src={thumbUrl} alt="" draggable={false}
                    style={{
                      width: "100%", height: "100%", objectFit: "cover",
                      objectPosition: resolved.objectPosition, display: "block",
                      filter: previewFilter,
                      transform: cropTransform !== "none" ? cropTransform : undefined,
                      transformOrigin: "center center",
                      pointerEvents: "none", userSelect: "none",
                      willChange: "transform, filter",
                    }} />
                </div>

                {resolved.cropZoom > 1 && (
                  <div className="absolute top-1.5 left-1.5 z-10 pointer-events-none">
                    <span className="badge badge-accent text-[9px]">🔍 {resolved.cropZoom.toFixed(1)}x</span>
                  </div>
                )}

                {resolved.frameStyle.startsWith("polaroid") && settings.captionEnabled && localPhoto.caption && (
                  <div style={{
                    position: "absolute", bottom: 0, left: 0, right: 0,
                    height: previewFrame.paddingBottom as string || `${resolved.frameWidth * 4}px`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    padding: "0 6px", backgroundColor: resolved.frameColor,
                  }}>
                    <p style={{
                      fontSize: `${resolved.captionFontSize}px`, color: resolved.captionColor,
                      textAlign: resolved.captionAlign, lineHeight: 1.2, fontFamily: "'Caveat', cursive",
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "100%",
                    }}>{localPhoto.caption}</p>
                  </div>
                )}
              </div>

              {/* Crop controls */}
              <div className="mt-2 flex flex-col gap-1.5">
                <p className="text-[10px] text-text-muted text-center">
                  🖱️ Scroll to zoom{resolved.cropZoom > 1 ? " • Drag to pan" : ""}
                </p>
                <SliderRow icon="🔍" value={resolved.cropZoom * 100} min={100} max={500} step={10}
                  display={`${resolved.cropZoom.toFixed(1)}x`}
                  onChange={(v) => {
                    const z = v / 100, mo = (z - 1) * 25;
                    setLocalPhoto((p) => ({ ...p, overrides: { ...p.overrides, cropZoom: z,
                      cropX: Math.max(-mo, Math.min(mo, p.overrides.cropX ?? 0)),
                      cropY: Math.max(-mo, Math.min(mo, p.overrides.cropY ?? 0)),
                    }}));
                  }} />
                {resolved.cropZoom > 1 && (
                  <>
                    <SliderRow icon="↔" value={resolved.cropX * 100}
                      min={-maxOffset(resolved.cropZoom) * 100} max={maxOffset(resolved.cropZoom) * 100}
                      step={1} display={`${resolved.cropX.toFixed(1)}%`}
                      onChange={(v) => updateOverride("cropX", v / 100)} />
                    <SliderRow icon="↕" value={resolved.cropY * 100}
                      min={-maxOffset(resolved.cropZoom) * 100} max={maxOffset(resolved.cropZoom) * 100}
                      step={1} display={`${resolved.cropY.toFixed(1)}%`}
                      onChange={(v) => updateOverride("cropY", v / 100)} />
                  </>
                )}
                {hasCrop && (
                  <button onClick={resetCrop} className="btn btn-ghost btn-sm text-[10px] text-warning w-full">⟲ Reset Crop</button>
                )}
              </div>
            </div>

            {!resolved.frameStyle.startsWith("polaroid") && settings.captionEnabled && localPhoto.caption && (
              <p style={{ fontSize: `${resolved.captionFontSize}px`, color: resolved.captionColor, textAlign: "center" }}>
                {localPhoto.caption}
              </p>
            )}
            <div className="text-center text-[10px] text-text-muted">
              {localPhoto.width} × {localPhoto.height}px • {formatFileSize(localPhoto.file.size)}
            </div>
          </div>

          {/* Settings */}
          <SettingsPane localPhoto={localPhoto} resolved={resolved} settings={settings}
            updateOverride={updateOverride} clearOverride={clearOverride} setLocalPhoto={setLocalPhoto} />
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-t border-border">
          <p className="text-[10px] text-text-muted">
            {overrideCount > 0 ? (<><span className="text-warning font-medium">{overrideCount} custom</span> • rest uses global</>) : "Using global defaults"}
          </p>
          <div className="flex items-center gap-2">
            <button className="btn btn-secondary btn-sm" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={handleSave}>✓ Apply</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   SLIDER ROW — uses uncontrolled input for zero-lag dragging.
   Only commits value via onChange on input event.
   ============================================================ */

function SliderRow({ icon, value, min, max, step, display, onChange }: {
  icon: string; value: number; min: number; max: number; step: number; display: string;
  onChange: (v: number) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const commitTimer = useRef<number>(0);

  // Keep input in sync when external value changes (but not during user drag)
  useEffect(() => {
    if (inputRef.current && document.activeElement !== inputRef.current) {
      inputRef.current.value = String(value);
    }
  }, [value]);

  const handleInput = useCallback((e: React.FormEvent<HTMLInputElement>) => {
    const v = parseInt((e.target as HTMLInputElement).value);
    // Debounce React state updates to every 32ms (~30fps) for sliders
    cancelAnimationFrame(commitTimer.current);
    commitTimer.current = requestAnimationFrame(() => { onChange(v); });
  }, [onChange]);

  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-text-muted w-5 text-center">{icon}</span>
      <input ref={inputRef} type="range" min={min} max={max} step={step}
        defaultValue={value} onInput={handleInput} className="flex-1" />
      <span ref={labelRef} className="text-[9px] text-text-muted w-12 text-right">{display}</span>
    </div>
  );
}

/* ============================================================
   SETTINGS PANE — isolated from preview to prevent cross-rerender
   ============================================================ */

const SettingsPane = React.memo(function SettingsPane({ localPhoto, resolved, settings, updateOverride, clearOverride, setLocalPhoto }: {
  localPhoto: PhotoItem; resolved: ResolvedPhotoStyle; settings: PrintSettings;
  updateOverride: <K extends keyof PhotoOverrides>(key: K, value: PhotoOverrides[K]) => void;
  clearOverride: (key: keyof PhotoOverrides) => void;
  setLocalPhoto: React.Dispatch<React.SetStateAction<PhotoItem>>;
}) {
  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
      {/* Photo Size */}
      <Section title="📐 Photo Size">
        <OField label="Size Preset" on={localPhoto.overrides.photoSize !== undefined}
          clear={() => { clearOverride("photoSize"); clearOverride("customWidthCm"); clearOverride("customHeightCm"); }}
          gv="Global">
          <div className="grid grid-cols-4 gap-1.5">
            {PHOTO_SIZES.filter(s => s.value !== "custom").map((s) => (
              <button key={s.value}
                onClick={() => updateOverride("photoSize", s.value as PhotoSize)}
                className={`py-1.5 rounded-lg border text-[10px] font-medium text-center ${
                  resolved.photoSize === s.value ? "border-accent bg-accent/10 text-accent" : "border-border text-text-secondary hover:border-border-hover"
                }`}
                title={s.desc}>
                {s.label}
                {s.widthCm > 0 && <span className="block text-[8px] opacity-60">{s.desc}</span>}
              </button>
            ))}
            <button
              onClick={() => updateOverride("photoSize", "custom" as PhotoSize)}
              className={`py-1.5 rounded-lg border text-[10px] font-medium ${
                resolved.photoSize === "custom" ? "border-accent bg-accent/10 text-accent" : "border-border text-text-secondary hover:border-border-hover"
              }`}>
              ✏️
              <span className="block text-[8px] opacity-60">Custom</span>
            </button>
          </div>
        </OField>

        {resolved.photoSize === "custom" && (
          <div className="flex gap-2">
            <OField label="Width (cm)" on={true} clear={() => clearOverride("customWidthCm")} gv="10">
              <input type="number" className="input text-xs" min="1" max="100" step="0.5"
                value={resolved.customWidthCm}
                onChange={(e) => updateOverride("customWidthCm", parseFloat(e.target.value) || 10)} />
            </OField>
            <OField label="Height (cm)" on={true} clear={() => clearOverride("customHeightCm")} gv="15">
              <input type="number" className="input text-xs" min="1" max="100" step="0.5"
                value={resolved.customHeightCm}
                onChange={(e) => updateOverride("customHeightCm", parseFloat(e.target.value) || 15)} />
            </OField>
          </div>
        )}

        {resolved.photoSize !== "global" && (
          <p className="text-[9px] text-accent font-medium">
            📏 This photo: {resolved.photoSize === "custom"
              ? `${resolved.customWidthCm} × ${resolved.customHeightCm} cm`
              : `${PHOTO_SIZES.find(s => s.value === resolved.photoSize)?.desc}`
            }
          </p>
        )}
      </Section>

      {/* Caption */}
      <Section title="✏️ Caption">
        <input type="text" className="input text-xs" placeholder="Enter caption..."
          value={localPhoto.caption}
          onChange={(e) => setLocalPhoto((p) => ({ ...p, caption: e.target.value }))} />
        {settings.captionEnabled && (
          <div className="flex gap-3 items-end">
            <OField label="Font Size" on={localPhoto.overrides.captionFontSize !== undefined}
              clear={() => clearOverride("captionFontSize")} gv={`${settings.captionFontSize}px`}>
              <div className="flex items-center gap-2">
                <input type="range" min="6" max="24" value={resolved.captionFontSize}
                  onChange={(e) => updateOverride("captionFontSize", parseInt(e.target.value))} className="flex-1" />
                <span className="text-[10px] text-text-muted w-6">{resolved.captionFontSize}</span>
              </div>
            </OField>
            <OField label="Color" on={localPhoto.overrides.captionColor !== undefined}
              clear={() => clearOverride("captionColor")} gv={settings.captionColor}>
              <input type="color" value={resolved.captionColor}
                onChange={(e) => updateOverride("captionColor", e.target.value)}
                className="w-7 h-7 rounded border border-border cursor-pointer" />
            </OField>
          </div>
        )}
      </Section>

      <Section title="🔄 Transform">
        <div className="grid grid-cols-4 gap-1.5">
          {([0, 90, 180, 270] as const).map((deg) => (
            <button key={deg} onClick={() => setLocalPhoto((p) => ({ ...p, rotation: deg }))}
              className={`py-1.5 rounded-lg border text-xs font-medium ${
                localPhoto.rotation === deg ? "border-accent bg-accent/10 text-accent" : "border-border text-text-secondary hover:border-border-hover"
              }`}>{deg}°</button>
          ))}
        </div>
        <OField label="Crop Position" on={localPhoto.overrides.objectPosition !== undefined}
          clear={() => clearOverride("objectPosition")} gv="Center">
          <div className="grid grid-cols-3 gap-1">
            {OBJECT_POSITIONS.map((pos) => (
              <button key={pos.value} onClick={() => updateOverride("objectPosition", pos.value)}
                className={`py-1 rounded border text-[10px] font-medium ${
                  resolved.objectPosition === pos.value ? "border-accent bg-accent/10 text-accent" : "border-border text-text-secondary hover:border-border-hover"
                }`}>{pos.label}</button>
            ))}
          </div>
        </OField>
      </Section>

      <Section title="🖼️ Frame Style">
        <OField label="Style" on={localPhoto.overrides.frameStyle !== undefined}
          clear={() => clearOverride("frameStyle")}
          gv={FRAME_STYLES.find((f) => f.value === settings.frameStyle)?.label || "None"}>
          <div className="grid grid-cols-4 gap-1.5">
            {FRAME_STYLES.map((fs) => (
              <button key={fs.value} onClick={() => updateOverride("frameStyle", fs.value as FrameStyle)}
                className={`flex flex-col items-center gap-0.5 p-1.5 rounded-lg border ${
                  resolved.frameStyle === fs.value ? "border-accent bg-accent/10 text-accent" : "border-border hover:border-border-hover text-text-secondary"
                }`}>
                <span className="text-sm">{fs.icon}</span>
                <span className="text-[8px] font-medium leading-tight">{fs.label}</span>
              </button>
            ))}
          </div>
        </OField>
        {resolved.frameStyle !== "none" && (
          <>
            <OField label="Frame Color" on={localPhoto.overrides.frameColor !== undefined}
              clear={() => clearOverride("frameColor")} gv={settings.frameColor}>
              <div className="flex items-center gap-2">
                <input type="color" value={resolved.frameColor}
                  onChange={(e) => updateOverride("frameColor", e.target.value)}
                  className="w-7 h-7 rounded border border-border cursor-pointer" />
                <input type="text" className="input flex-1 text-xs" value={resolved.frameColor}
                  onChange={(e) => updateOverride("frameColor", e.target.value)} />
                <div className="flex gap-1">
                  {["#fff", "#000", "#f5f0e8", "#2c2c2c"].map((c) => (
                    <button key={c} onClick={() => updateOverride("frameColor", c)}
                      className="w-4 h-4 rounded-full border border-border hover:scale-110" style={{ background: c }} />
                  ))}
                </div>
              </div>
            </OField>
            <OField label={`Width: ${resolved.frameWidth}px`} on={localPhoto.overrides.frameWidth !== undefined}
              clear={() => clearOverride("frameWidth")} gv={`${settings.frameWidth}px`}>
              <input type="range" min="1" max="24" value={resolved.frameWidth}
                onChange={(e) => updateOverride("frameWidth", parseInt(e.target.value))} />
            </OField>
          </>
        )}
        <OField label={`Corners: ${resolved.cornerRadius}px`} on={localPhoto.overrides.cornerRadius !== undefined}
          clear={() => clearOverride("cornerRadius")} gv={`${settings.cornerRadius}px`}>
          <input type="range" min="0" max="24" value={resolved.cornerRadius}
            onChange={(e) => updateOverride("cornerRadius", parseInt(e.target.value))} />
        </OField>
      </Section>

      <Section title="🎭 Photo Filter">
        <OField label="Filter" on={localPhoto.overrides.photoFilter !== undefined}
          clear={() => clearOverride("photoFilter")}
          gv={PHOTO_FILTERS.find((f) => f.value === settings.photoFilter)?.label || "None"}>
          <div className="grid grid-cols-4 gap-1.5">
            {PHOTO_FILTERS.map((f) => (
              <button key={f.value} onClick={() => updateOverride("photoFilter", f.value as PhotoFilter)}
                className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border ${
                  resolved.photoFilter === f.value ? "border-accent bg-accent/10 text-accent" : "border-border hover:border-border-hover text-text-secondary"
                }`}>
                <div className="w-6 h-6 rounded bg-gradient-to-br from-pink-400 via-purple-400 to-blue-400"
                  style={{ filter: f.css || "none" }} />
                <span className="text-[8px] font-medium">{f.label}</span>
              </button>
            ))}
          </div>
        </OField>
      </Section>

      <Section title="🎨 Color Adjustments">
        {(["brightness", "contrast", "saturation"] as const).map((key) => (
          <OField key={key} label={`${key.charAt(0).toUpperCase() + key.slice(1)}: ${resolved[key]}%`}
            on={localPhoto.overrides[key] !== undefined} clear={() => clearOverride(key)} gv={`${settings[key]}%`}>
            <input type="range" min="50" max="150" value={resolved[key]}
              onChange={(e) => updateOverride(key, parseInt(e.target.value))} />
          </OField>
        ))}
      </Section>
    </div>
  );
});

/* === Tiny helpers === */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <h4 className="text-[11px] font-semibold mb-2.5">{title}</h4>
      <div className="flex flex-col gap-2.5">{children}</div>
    </div>
  );
}

function OField({ label, on, clear, gv, children }: {
  label: string; on: boolean; clear: () => void; gv: string; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium text-text-secondary">{label}</span>
        {on ? (
          <button onClick={clear} className="text-[9px] text-warning hover:text-foreground">⟲ Custom</button>
        ) : (
          <span className="text-[9px] text-text-muted">Global: {gv}</span>
        )}
      </div>
      {children}
    </div>
  );
}
