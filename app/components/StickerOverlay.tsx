"use client";

import React, { useRef, useCallback, useEffect } from "react";
import type { Sticker, StickerType } from "../lib/types";
import { STICKER_ASSETS } from "../lib/stickerAssets";

interface StickerOverlayProps {
  stickers: Sticker[];
  pageIndex: number;
  onUpdateSticker: (id: string, updates: Partial<Sticker>) => void;
  onRemoveSticker: (id: string) => void;
  interactive?: boolean; // false for print mode
}

export function StickerOverlay({
  stickers,
  pageIndex,
  onUpdateSticker,
  onRemoveSticker,
  interactive = true,
}: StickerOverlayProps) {
  const pageStickers = stickers.filter((s) => s.pageIndex === pageIndex);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, sticker: Sticker) => {
      if (!interactive) return;
      e.preventDefault();
      e.stopPropagation();
      dragRef.current = {
        id: sticker.id,
        startX: e.clientX,
        startY: e.clientY,
        origX: sticker.x,
        origY: sticker.y,
      };

      const handleMouseMove = (ev: MouseEvent) => {
        if (!dragRef.current || !overlayRef.current) return;
        const rect = overlayRef.current.getBoundingClientRect();
        const dx = ((ev.clientX - dragRef.current.startX) / rect.width) * 100;
        const dy = ((ev.clientY - dragRef.current.startY) / rect.height) * 100;
        onUpdateSticker(dragRef.current.id, {
          x: Math.max(0, Math.min(100, dragRef.current.origX + dx)),
          y: Math.max(0, Math.min(100, dragRef.current.origY + dy)),
        });
      };

      const handleMouseUp = () => {
        dragRef.current = null;
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [interactive, onUpdateSticker]
  );

  const lastStickerScrollTime = useRef<number>(0);
  const activeStickerId = useRef<string | null>(null);
  const stickersRef = useRef(stickers);
  const onUpdateStickerRef = useRef(onUpdateSticker);

  useEffect(() => {
    stickersRef.current = stickers;
    onUpdateStickerRef.current = onUpdateSticker;
  });

  useEffect(() => {
    if (!interactive) return;
    
    const handleNativeWheel = (e: WheelEvent) => {
      const now = Date.now();
      const target = e.target;
      
      const stickerElement = target instanceof Element ? target.closest('[data-sticker="true"]') : null;
      const stickerId = stickerElement?.getAttribute("data-sticker-id");
      
      let targetStickerId: string | null = null;
      
      if (stickerId) {
        activeStickerId.current = stickerId;
        lastStickerScrollTime.current = now;
        targetStickerId = stickerId;
      } else if (now - lastStickerScrollTime.current < 800) {
        targetStickerId = activeStickerId.current;
      } else {
        activeStickerId.current = null;
      }
      
      if (targetStickerId) {
        // Prevent browser scrolling completely
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        
        // Update scale or rotation
        const sticker = stickersRef.current.find((s) => s.id === targetStickerId);
        if (sticker) {
          const delta = e.deltaY > 0 ? -1 : 1;
          if (e.shiftKey) {
            onUpdateStickerRef.current(sticker.id, {
              rotation: (sticker.rotation + delta * 15) % 360,
            });
          } else {
            onUpdateStickerRef.current(sticker.id, {
              scale: Math.max(0.2, Math.min(3, sticker.scale + delta * 0.1)),
            });
          }
        }
      }
    };

    // Attach non-passive listener to window in capture phase to stop scrolling
    window.addEventListener("wheel", handleNativeWheel, { passive: false, capture: true });
    return () => window.removeEventListener("wheel", handleNativeWheel, true);
  }, [interactive]);

  const getAsset = (type: StickerType) => STICKER_ASSETS.find((a) => a.type === type);

  return (
    <div
      ref={overlayRef}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 40,
      }}
    >
      {pageStickers.map((sticker) => {
        const asset = getAsset(sticker.type);
        if (!asset) return null;

        return (
          <div
            key={sticker.id}
            data-sticker="true"
            data-sticker-id={sticker.id}
            style={{
              position: "absolute",
              left: `${sticker.x}%`,
              top: `${sticker.y}%`,
              transform: `translate(-50%, -50%) rotate(${sticker.rotation}deg) scale(${sticker.scale})`,
              width: `${asset.width}mm`,
              height: `${asset.height}mm`,
              cursor: interactive ? "grab" : "default",
              pointerEvents: interactive ? "auto" : "none",
              userSelect: "none",
              filter: "drop-shadow(1px 1px 2px rgba(0,0,0,0.15))",
              overscrollBehavior: "none",
            }}
            onMouseDown={(e) => handleMouseDown(e, sticker)}
            onDoubleClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onRemoveSticker(sticker.id);
            }}
            title={interactive ? "Drag: Move • Scroll: Resize • Shift+Scroll: Rotate • Double-click: Remove" : undefined}
            dangerouslySetInnerHTML={{ __html: asset.svg }}
          />
        );
      })}
    </div>
  );
}
