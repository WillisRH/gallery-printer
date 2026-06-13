"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { PhotoUploader } from "./components/PhotoUploader";
import { SettingsPanel } from "./components/SettingsPanel";
import { PrintPreview } from "./components/PrintPreview";
import { PrintArea } from "./components/PrintArea";
import { PhotoEditorModal } from "./components/PhotoEditorModal";
import { Toolbar } from "./components/Toolbar";
import { Toast } from "./components/Toast";
import { useTheme } from "./components/ThemeProvider";
import type { PhotoItem, PrintSettings, ToastMessage } from "./lib/types";
import { generateId, PAPER_SIZES } from "./lib/utils";
import { extractDominantColor } from "./lib/colorExtractor";
import html2canvas from "html2canvas";
import type { Sticker } from "./lib/types";

interface HistoryEntry {
  photos: PhotoItem[];
  settings: PrintSettings;
  label: string;
  timestamp: number;
}

const MAX_HISTORY = 30;

const SETTING_LABELS: Record<string, string> = {
  paperSize: "Paper Size",
  paperType: "Paper Type",
  frameStyle: "Frame Style",
  frameColor: "Frame Color",
  frameWidth: "Frame Width",
  photosPerRow: "Grid Columns",
  spacing: "Spacing",
  padding: "Padding",
  brightness: "Brightness",
  contrast: "Contrast",
  saturation: "Saturation",
  autoAdjust: "Auto Adjust",
  backgroundColor: "Background Color",
  cornerRadius: "Corner Radius",
  showCutLines: "Cut Lines",
  photoAspectRatio: "Aspect Ratio",
  photoFilter: "Filter",
  orientation: "Orientation",
  captionEnabled: "Caption",
  captionFontSize: "Caption Size",
  captionColor: "Caption Color",
  captionAlign: "Caption Alignment",
  pictureQuality: "Print Quality",
  customFrameUrl: "Custom Frame",
  customPaddingT: "Top Padding",
  customPaddingR: "Right Padding",
  customPaddingB: "Bottom Padding",
  customPaddingL: "Left Padding",
  customFrameRatio: "Custom Frame Ratio",
  bleedMm: "Bleed Zone",
};

/* ====== SVG ICON COMPONENTS ====== */
const Icon = {
  Undo: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
    </svg>
  ),
  Redo: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10" />
    </svg>
  ),
  Sun: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  ),
  Moon: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
  Keyboard: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <line x1="6" y1="8" x2="6" y2="8" /><line x1="10" y1="8" x2="10" y2="8" />
      <line x1="14" y1="8" x2="14" y2="8" /><line x1="18" y1="8" x2="18" y2="8" />
      <line x1="8" y1="12" x2="8" y2="12" /><line x1="12" y1="12" x2="12" y2="12" />
      <line x1="16" y1="12" x2="16" y2="12" /><line x1="7" y1="16" x2="17" y2="16" />
    </svg>
  ),
  Print: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  ),
  Close: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Image: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  ),
};

/** Extract EXIF DateTimeOriginal from a JPEG file's binary data */
async function extractExifDate(file: File): Promise<Date | null> {
  try {
    const buffer = await file.arrayBuffer();
    const view = new DataView(buffer);
    // Check for JPEG SOI marker
    if (view.getUint16(0) !== 0xFFD8) return null;

    let offset = 2;
    while (offset < view.byteLength - 2) {
      const marker = view.getUint16(offset);
      if (marker === 0xFFE1) { // APP1 (EXIF)
        const length = view.getUint16(offset + 2);
        const exifData = new Uint8Array(buffer, offset + 4, length - 2);
        const text = new TextDecoder("ascii").decode(exifData);
        
        // Look for DateTimeOriginal tag pattern: "YYYY:MM:DD HH:MM:SS"
        const dateMatch = text.match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
        if (dateMatch) {
          const [, year, month, day, hour, min, sec] = dateMatch;
          return new Date(+year, +month - 1, +day, +hour, +min, +sec);
        }
        break;
      }
      if ((marker & 0xFF00) !== 0xFF00) break;
      const segLength = view.getUint16(offset + 2);
      offset += 2 + segLength;
    }
    return null;
  } catch {
    return null;
  }
}

export default function Home() {
  const { theme, toggleTheme } = useTheme();
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [settings, setSettings] = useState<PrintSettings>({
    paperSize: "A4",
    paperType: "matte",
    frameStyle: "none",
    frameColor: "#ffffff",
    frameWidth: 8,
    photosPerRow: 2,
    spacing: 8,
    padding: 16,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    autoAdjust: true,
    backgroundColor: "#ffffff",
    cornerRadius: 0,
    showCutLines: false,
    photoAspectRatio: "original",
    photoFilter: "none",
    orientation: "auto",
    captionEnabled: false,
    captionFontSize: 10,
    captionColor: "#333333",
    captionAlign: "center",
    pictureQuality: 100,
    customFrameUrl: "",
    customPaddingT: 1,
    customPaddingR: 1,
    customPaddingB: 4,
    customPaddingL: 1,
    customFrameRatio: 1,
    layoutMode: "masonry",
    boothCuts: 4,
    boothBgColor: "#ffffff",
    boothBgGradient: "",
    boothText: "",
    boothTextColor: "#333333",
    calendarYear: new Date().getFullYear(),
    calendarStartMonth: 0,
    calendarStyle: "modern",
    calendarHighlightColor: "#ff4d6a",
    bleedMm: 0,
  });
  const [activeTab, setActiveTab] = useState<"upload" | "settings" | "preview">("upload");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [selectedPhotos, setSelectedPhotos] = useState<Set<string>>(new Set());
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [activeStickerType, setActiveStickerType] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  // Undo/Redo
  const [historyData, setHistoryData] = useState<{ entries: HistoryEntry[]; index: number }>({ entries: [], index: -1 });
  const { entries: history, index: historyIndex } = historyData;

  const pushHistory = useCallback(
    (newPhotos: PhotoItem[], newSettings: PrintSettings, label: string) => {
      setHistoryData((prev) => {
        let trimmed = prev.entries.slice(0, prev.index + 1);
        const now = Date.now();

        if (trimmed.length === 0) {
          trimmed.push({ photos, settings, label: "Initial State", timestamp: now });
        }

        if (label.startsWith("Changed ") && trimmed.length > 1) {
          const last = trimmed[trimmed.length - 1];
          if (last.label === label && now - last.timestamp < 1000) {
            trimmed[trimmed.length - 1] = { photos: newPhotos, settings: newSettings, label, timestamp: now };
            return { entries: trimmed, index: trimmed.length - 1 };
          }
        }

        const next = [...trimmed, { photos: newPhotos, settings: newSettings, label, timestamp: now }];
        if (next.length > MAX_HISTORY) next.shift();
        return {
          entries: next,
          index: next.length - 1
        };
      });
    },
    [photos, settings]
  );

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const addToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "success") => {
      const id = generateId();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
    },
    []
  );

  const handleUndo = useCallback(() => {
    if (!canUndo) return;
    const entry = history[historyIndex - 1];
    setPhotos(entry.photos);
    setSettings(entry.settings);
    setHistoryData((prev) => ({ ...prev, index: prev.index - 1 }));
    addToast(`↩ Undo: ${entry.label}`, "info");
  }, [canUndo, history, historyIndex, addToast]);

  const handleRedo = useCallback(() => {
    if (!canRedo) return;
    const entry = history[historyIndex + 1];
    setPhotos(entry.photos);
    setSettings(entry.settings);
    setHistoryData((prev) => ({ ...prev, index: prev.index + 1 }));
    addToast(`↪ Redo: ${entry.label}`, "info");
  }, [canRedo, history, historyIndex, addToast]);

  // Auto-adjust for paper type
  useEffect(() => {
    if (settings.autoAdjust) {
      const adj: Record<string, Partial<PrintSettings>> = {
        glossy: { contrast: 90, saturation: 92 },
        luster: { contrast: 95, saturation: 96 },
        matte: { contrast: 100, saturation: 100, brightness: 100 },
        canvas: { contrast: 105, saturation: 95, brightness: 102 },
      };
      const a = adj[settings.paperType];
      if (a) setSettings((prev) => ({ ...prev, ...a }));
    }
  }, [settings.paperType, settings.autoAdjust]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isInput = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
      if (isInput) return;

      if (e.ctrlKey && e.key === "z" && !e.shiftKey) { e.preventDefault(); handleUndo(); }
      if ((e.ctrlKey && e.shiftKey && e.key === "Z") || (e.ctrlKey && e.key === "y")) { e.preventDefault(); handleRedo(); }
      if (e.ctrlKey && e.key === "p") { e.preventDefault(); handlePrint(); }
      if (e.key === "Delete" && selectedPhotos.size > 0) { e.preventDefault(); handleRemoveSelected(); }
      if (e.ctrlKey && e.key === "a") { e.preventDefault(); handleSelectAll(); }
      if (e.key === "Escape") {
        if (editingPhotoId) setEditingPhotoId(null);
        else if (showShortcuts) setShowShortcuts(false);
        else setSelectedPhotos(new Set());
      }
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) { e.preventDefault(); setShowShortcuts((p) => !p); }
      if (e.key === "1" && !e.ctrlKey) setActiveTab("upload");
      if (e.key === "2" && !e.ctrlKey) setActiveTab("settings");
      if (e.key === "3" && !e.ctrlKey) setActiveTab("preview");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleUndo, handleRedo, selectedPhotos, editingPhotoId, showShortcuts]);

  const handlePhotosAdded = useCallback(
    (files: File[]) => {
      const newPhotos: PhotoItem[] = [];
      let loaded = 0;
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            // Generate a small thumbnail for fast preview rendering
            const maxThumb = 400;
            const scale = Math.min(maxThumb / img.naturalWidth, maxThumb / img.naturalHeight, 1);
            let thumbUrl: string | undefined;
            if (scale < 1) {
              const tw = Math.round(img.naturalWidth * scale);
              const th = Math.round(img.naturalHeight * scale);
              const canvas = document.createElement("canvas");
              canvas.width = tw;
              canvas.height = th;
              const ctx = canvas.getContext("2d");
              if (ctx) {
                ctx.drawImage(img, 0, 0, tw, th);
                thumbUrl = canvas.toDataURL("image/jpeg", 0.8);
              }
            }

            newPhotos.push({
              id: generateId(), file, url: e.target?.result as string,
              thumbUrl,
              name: file.name, width: img.naturalWidth, height: img.naturalHeight,
              rotation: 0, scale: 100, selected: false, caption: "", overrides: {},
            });
            loaded++;
            if (loaded === files.length) {
              setPhotos((prev) => {
                const next = [...prev, ...newPhotos];
                pushHistory(next, settings, `Added ${files.length} photo(s)`);
                return next;
              });
              addToast(`📷 ${files.length} photo${files.length > 1 ? "s" : ""} added`);

              // Async: extract dominant colors and EXIF dates in background
              newPhotos.forEach((photo) => {
                extractDominantColor(photo.url).then((color) => {
                  setPhotos((prev) =>
                    prev.map((p) => p.id === photo.id ? { ...p, dominantColor: color } : p)
                  );
                });
                // Extract EXIF date from the file
                extractExifDate(photo.file).then((date) => {
                  if (date) {
                    setPhotos((prev) =>
                      prev.map((p) => p.id === photo.id ? { ...p, photoDate: date } : p)
                    );
                  }
                });
              });
            }
          };
          img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
      });
    },
    [addToast, pushHistory, settings]
  );

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const next = prev.filter((p) => p.id !== id);
      pushHistory(next, settings, "Removed photo");
      return next;
    });
    setSelectedPhotos((prev) => { const n = new Set(prev); n.delete(id); return n; });
  }, [pushHistory, settings]);

  const handleRemoveSelected = useCallback(() => {
    if (selectedPhotos.size === 0) return;
    const count = selectedPhotos.size;
    setPhotos((prev) => {
      const next = prev.filter((p) => !selectedPhotos.has(p.id));
      pushHistory(next, settings, `Removed ${count} photos`);
      return next;
    });
    addToast(`🗑 ${count} photos removed`, "info");
    setSelectedPhotos(new Set());
  }, [selectedPhotos, addToast, pushHistory, settings]);

  const handleSelectAll = useCallback(() => {
    setSelectedPhotos((prev) =>
      prev.size === photos.length ? new Set() : new Set(photos.map((p) => p.id))
    );
  }, [photos]);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedPhotos((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }, []);

  const handleRotatePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const next = prev.map((p) => p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p);
      pushHistory(next, settings, "Rotated photo");
      return next;
    });
  }, [pushHistory, settings]);

  const handleClearAll = useCallback(() => {
    pushHistory([], settings, "Cleared all");
    setPhotos([]); setSelectedPhotos(new Set());
    addToast("🗑 All photos cleared", "info");
  }, [addToast, pushHistory, settings]);

  const handleReorderPhotos = useCallback((from: number, to: number) => {
    setPhotos((prev) => {
      const u = [...prev]; const [r] = u.splice(from, 1); u.splice(to, 0, r);
      pushHistory(u, settings, "Reordered"); return u;
    });
  }, [pushHistory, settings]);

  const handlePrint = useCallback(() => {
    if (photos.length === 0) { addToast("⚠ Add photos first", "error"); return; }
    
    setIsPreparingPrint(true);
    
    const generatePrintPayload = async (printArea: HTMLElement) => {
      try {
        // Temporarily bring into viewport for html2canvas rendering accuracy
        const originalLeft = printArea.style.left;
        printArea.style.left = "0px";
        printArea.style.opacity = "0.01";

        const pages = Array.from(printArea.querySelectorAll(".print-page")) as HTMLElement[];
        if (pages.length === 0) throw new Error("No pages found");

        const dataUrls = [];
        // Give the UI a moment to smoothly animate the spinner before hitting the main thread heavily
        await new Promise((resolve) => setTimeout(resolve, 300));
        
        for (const page of pages) {
          const canvas = await html2canvas(page, { scale: 2, useCORS: true, logging: false });
          dataUrls.push(canvas.toDataURL("image/jpeg", 0.95));
          
          // Yield to the main thread between pages to prevent CSS animations (spinner) from freezing
          await new Promise((resolve) => setTimeout(resolve, 150));
        }

        // Restore PrintArea
        printArea.style.left = originalLeft;
        printArea.style.opacity = "1";

        // Create invisible iframe for printing
        const iframe = document.createElement("iframe");
        iframe.style.position = "fixed";
        iframe.style.right = "0";
        iframe.style.bottom = "0";
        iframe.style.width = "0";
        iframe.style.height = "0";
        iframe.style.border = "none";
        document.body.appendChild(iframe);

        const iframeDoc = iframe.contentWindow?.document;
        if (!iframeDoc) throw new Error("Could not access iframe document");

        // Get the actual paper dimensions including bleed for @page size
        const paperDim = PAPER_SIZES[settings.paperSize];
        const bleed = settings.bleedMm || 0;
        const pageWmm = paperDim.width + bleed * 2;
        const pageHmm = paperDim.height + bleed * 2;

        iframeDoc.open();
        iframeDoc.write(`
          <html>
            <head>
              <title>Print Gallery</title>
              <style>
                @page {
                  margin: 0;
                  size: ${pageWmm}mm ${pageHmm}mm;
                }
                * { box-sizing: border-box; }
                html, body {
                  margin: 0;
                  padding: 0;
                  background: white;
                  width: ${pageWmm}mm;
                }
                .page {
                  width: ${pageWmm}mm;
                  height: ${pageHmm}mm;
                  overflow: hidden;
                  page-break-after: always;
                  break-after: page;
                  break-inside: avoid;
                }
                .page:last-child {
                  page-break-after: auto;
                  break-after: auto;
                }
                .page img {
                  width: 100%;
                  height: 100%;
                  display: block;
                  object-fit: contain;
                }
              </style>
            </head>
            <body>
              ${dataUrls.map(url => `<div class="page"><img src="${url}" /></div>`).join("")}
            </body>
          </html>
        `);
        iframeDoc.close();

        // Wait for iframe images to load before printing
        const checkIframeReady = () => {
          const imgs = Array.from(iframeDoc.querySelectorAll("img"));
          if (imgs.every(i => i.complete)) {
            setIsPreparingPrint(false);
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
            setTimeout(() => document.body.removeChild(iframe), 60000);
          } else {
            setTimeout(checkIframeReady, 50);
          }
        };
        checkIframeReady();
      } catch (err) {
        console.error("Print generation failed:", err);
        addToast("Print generation failed", "error");
        setIsPreparingPrint(false);
      }
    };

    const checkPrintReady = () => {
      const printArea = document.getElementById("print-area");
      if (!printArea) {
        setTimeout(checkPrintReady, 100);
        return;
      }
      
      const images = Array.from(printArea.querySelectorAll("img"));
      const allLoaded = images.every(img => {
        if (img.hasAttribute("data-quality-ready")) {
          return img.complete && img.getAttribute("data-quality-ready") === "true";
        }
        return img.complete;
      });
      
      if (allLoaded) {
        // Start background generation
        generatePrintPayload(printArea);
      } else {
        setTimeout(checkPrintReady, 100);
      }
    };
    
    requestAnimationFrame(checkPrintReady);
  }, [photos, settings, addToast]);

  const handleDuplicatePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const p = prev.find((x) => x.id === id);
      if (!p) return prev;
      const dup = { ...p, id: generateId(), overrides: { ...p.overrides } };
      const i = prev.findIndex((x) => x.id === id);
      const u = [...prev]; u.splice(i + 1, 0, dup);
      pushHistory(u, settings, "Duplicated photo"); return u;
    });
  }, [pushHistory, settings]);

  const handleUpdateCaption = useCallback((id: string, caption: string) => {
    setPhotos((prev) => {
      const next = prev.map((p) => p.id === id ? { ...p, caption } : p);
      pushHistory(next, settings, "Updated caption");
      return next;
    });
  }, [pushHistory, settings]);

  const handleUpdatePhoto = useCallback((updated: PhotoItem) => {
    setPhotos((prev) => {
      const next = prev.map((p) => p.id === updated.id ? updated : p);
      pushHistory(next, settings, "Edited photo");
      return next;
    });
    addToast("✓ Photo updated", "success");
  }, [addToast, pushHistory, settings]);

  const handleEditPhoto = useCallback((id: string) => { setEditingPhotoId(id); }, []);

  // Sticker handlers
  const handleAddSticker = useCallback((sticker: Sticker) => {
    setStickers((prev) => [...prev, sticker]);
  }, []);

  const handleUpdateSticker = useCallback((id: string, updates: Partial<Sticker>) => {
    setStickers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  }, []);

  const handleRemoveSticker = useCallback((id: string) => {
    setStickers((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleClearAllStickers = useCallback(() => {
    setStickers([]);
    addToast("🗑 All stickers cleared", "info");
  }, [addToast]);

  const handleSettingsChange = useCallback((newSettings: PrintSettings) => {
    setSettings((currentSettings) => {
      const changedKey = Object.keys(newSettings).find(
        (key) => newSettings[key as keyof PrintSettings] !== currentSettings[key as keyof PrintSettings]
      );
      
      let label = "Changed Settings";
      if (changedKey && SETTING_LABELS[changedKey]) {
        label = `Changed ${SETTING_LABELS[changedKey]}`;
      }
      
      pushHistory(photos, newSettings, label);
      return newSettings;
    });
  }, [photos, pushHistory]);

  const editingPhoto = editingPhotoId ? photos.find((p) => p.id === editingPhotoId) : null;

  return (
    <main className="flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 glass border-b border-border">
        <div className="flex items-center justify-between px-5 py-2">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-purple-600 flex items-center justify-center shadow-md">
              <Icon.Image />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight">Gallery Printer</h1>
              <p className="text-[10px] text-text-muted leading-none">Smart Photo Print Studio</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5">
            {/* Undo/Redo */}
            <div className="flex items-center border border-border rounded-lg overflow-hidden">
              <button onClick={handleUndo} disabled={!canUndo}
                className="btn btn-ghost btn-icon btn-sm rounded-none border-r border-border"
                title="Undo (Ctrl+Z)"><Icon.Undo /></button>
              <button onClick={handleRedo} disabled={!canRedo}
                className="btn btn-ghost btn-icon btn-sm rounded-none"
                title="Redo (Ctrl+Shift+Z)"><Icon.Redo /></button>
            </div>

            {/* Theme toggle */}
            <button onClick={toggleTheme} className="btn btn-ghost btn-icon"
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} id="theme-toggle">
              {theme === "dark" ? <Icon.Sun /> : <Icon.Moon />}
            </button>

            {/* Shortcuts */}
            <button onClick={() => setShowShortcuts((p) => !p)}
              className="btn btn-ghost btn-icon" title="Keyboard shortcuts (?)">
              <Icon.Keyboard />
            </button>

            <div className="h-5 w-px bg-border mx-0.5" />

            <span className="badge badge-accent text-[10px]">
              📷 {photos.length}
            </span>

            <button onClick={handlePrint} disabled={photos.length === 0}
              className="btn btn-primary btn-sm" id="print-button">
              <Icon.Print /> Print
            </button>
          </div>
        </div>
      </header>

      {/* Print Preparation Overlay */}
      {isPreparingPrint && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/90 backdrop-blur-md print:hidden">
          <div className="relative w-20 h-20 mb-6">
            <div className="absolute inset-0 border-4 border-border rounded-full" />
            <div className="absolute inset-0 border-4 border-accent border-t-transparent rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-accent">
              <Icon.Print />
            </div>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Rendering Layout...</h2>
          <p className="text-text-muted mt-2 text-sm max-w-xs text-center">
            Processing high-resolution assets and calculating optimal page layout for your physical printer.
          </p>
        </div>
      )}

      {/* Tabs */}
      <Toolbar
        activeTab={activeTab} onTabChange={setActiveTab}
        photoCount={photos.length} selectedCount={selectedPhotos.size}
        onSelectAll={handleSelectAll} onRemoveSelected={handleRemoveSelected}
        onClearAll={handleClearAll}
      />

      {/* Main */}
      <div className="flex-1 overflow-hidden flex">
        <div className="w-[400px] flex-shrink-0 border-r border-border overflow-y-auto">
          {activeTab === "upload" && (
            <PhotoUploader photos={photos} selectedPhotos={selectedPhotos}
              onPhotosAdded={handlePhotosAdded} onRemovePhoto={handleRemovePhoto}
              onToggleSelect={handleToggleSelect} onRotatePhoto={handleRotatePhoto}
              onDuplicatePhoto={handleDuplicatePhoto} onReorder={handleReorderPhotos}
              captionEnabled={settings.captionEnabled} onUpdateCaption={handleUpdateCaption}
              onEditPhoto={handleEditPhoto} />
          )}
          {(activeTab === "settings" || activeTab === "preview") && (
            <SettingsPanel settings={settings} onSettingsChange={handleSettingsChange} addToast={addToast} />
          )}
        </div>

        <div className="flex-1 overflow-auto p-6" style={{ background: "var(--preview-bg)" }}>
          <PrintPreview photos={photos} settings={settings} onPrint={handlePrint} onEditPhoto={handleEditPhoto}
            stickers={stickers}
            activeStickerType={activeStickerType}
            onAddSticker={handleAddSticker}
            onUpdateSticker={handleUpdateSticker}
            onRemoveSticker={handleRemoveSticker}
            onSelectStickerType={(type) => setActiveStickerType(type as string | null)}
            onClearAllStickers={handleClearAllStickers}
          />
        </div>
      </div>

      <PrintArea ref={printRef} photos={photos} settings={settings} stickers={stickers} />

      {editingPhoto && (
        <PhotoEditorModal photo={editingPhoto} settings={settings}
          onUpdate={handleUpdatePhoto} onClose={() => setEditingPhotoId(null)} />
      )}

      {/* Shortcuts modal */}
      {showShortcuts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "var(--modal-bg)", backdropFilter: "blur(4px)" }}
          onClick={() => setShowShortcuts(false)}>
          <div className="bg-background border border-border rounded-xl shadow-lg w-[380px] p-5 animate-fade-in-scale"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold flex items-center gap-2">⌨️ Keyboard Shortcuts</h2>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowShortcuts(false)}>
                <Icon.Close />
              </button>
            </div>
            <div className="flex flex-col gap-2.5">
              {[
                ["Ctrl + Z", "Undo last action"],
                ["Ctrl + Shift + Z", "Redo action"],
                ["Ctrl + P", "Print layout"],
                ["Ctrl + A", "Select all photos"],
                ["Delete", "Remove selected"],
                ["Escape", "Close modal / Deselect"],
                ["1 / 2 / 3", "Switch tabs"],
                ["?", "Toggle shortcuts"],
              ].map(([keys, desc]) => (
                <div key={desc} className="flex items-center justify-between">
                  <span className="text-[11px] text-text-secondary">{desc}</span>
                  <div className="flex items-center gap-1">
                    {keys!.split(" + ").map((k, i) => (
                      <span key={i} className="flex items-center gap-0.5">
                        {i > 0 && <span className="text-text-muted text-[9px]">+</span>}
                        <kbd>{k}</kbd>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} />
        ))}
      </div>
    </main>
  );
}
