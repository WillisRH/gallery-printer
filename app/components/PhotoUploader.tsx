"use client";

import React, { useCallback, useRef, useState } from "react";
import type { PhotoItem } from "../lib/types";
import { formatFileSize, hasOverrides, countOverrides } from "../lib/utils";

interface PhotoUploaderProps {
  photos: PhotoItem[];
  selectedPhotos: Set<string>;
  onPhotosAdded: (files: File[]) => void;
  onRemovePhoto: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onRotatePhoto: (id: string) => void;
  onDuplicatePhoto: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  captionEnabled: boolean;
  onUpdateCaption: (id: string, caption: string) => void;
  onEditPhoto: (id: string) => void;
}

export const PhotoUploader = React.memo(function PhotoUploader({
  photos,
  selectedPhotos,
  onPhotosAdded,
  onRemovePhoto,
  onToggleSelect,
  onRotatePhoto,
  onDuplicatePhoto,
  onReorder,
  captionEnabled,
  onUpdateCaption,
  onEditPhoto,
}: PhotoUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [showUrlImport, setShowUrlImport] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState("");
  const [inlineCaptionId, setInlineCaptionId] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/")
      );
      if (files.length > 0) onPhotosAdded(files);
    },
    [onPhotosAdded]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) onPhotosAdded(files);
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [onPhotosAdded]
  );

  const handleItemDragStart = useCallback(
    (e: React.DragEvent, index: number) => {
      setDragIndex(index);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", index.toString());
    },
    []
  );

  const handleItemDragOver = useCallback(
    (e: React.DragEvent, index: number) => {
      e.preventDefault();
      setDragOverIndex(index);
    },
    []
  );

  const handleItemDrop = useCallback(
    (e: React.DragEvent, toIndex: number) => {
      e.preventDefault();
      if (dragIndex !== null && dragIndex !== toIndex) {
        onReorder(dragIndex, toIndex);
      }
      setDragIndex(null);
      setDragOverIndex(null);
    },
    [dragIndex, onReorder]
  );

  const handleItemDragEnd = useCallback(() => {
    setDragIndex(null);
    setDragOverIndex(null);
  }, []);

  const handleUrlImport = useCallback(async () => {
    const urls = urlInput
      .split("\n")
      .map((u) => u.trim())
      .filter((u) => u.length > 0 && (u.startsWith("http://") || u.startsWith("https://")));

    if (urls.length === 0) {
      setUrlError("Please enter valid image URLs (one per line)");
      return;
    }

    setUrlLoading(true);
    setUrlError("");
    let hasAddedAny = false;
    let errorMsg = "";

    for (const url of urls) {
      try {
        // 1. Scrape the URL to find all actual images (supports Google Photos albums)
        const scrapeRes = await fetch(`/api/scrape-urls?url=${encodeURIComponent(url)}`);
        if (!scrapeRes.ok) {
           throw new Error(await scrapeRes.text() || "Failed to scrape URL");
        }
        
        const scrapeData = await scrapeRes.json();
        if (!scrapeData.urls || scrapeData.urls.length === 0) {
          throw new Error("No images found on this page");
        }

        // 2. Fetch each extracted image
        for (let i = 0; i < scrapeData.urls.length; i++) {
          const imgUrl = scrapeData.urls[i];
          try {
            const imgRes = await fetch(`/api/fetch-image?url=${encodeURIComponent(imgUrl)}`);
            if (!imgRes.ok) throw new Error("Fetch failed");
            
            const blob = await imgRes.blob();
            if (!blob.type.startsWith("image/")) continue;
            
            // Generate a filename
            let fileName = imgUrl.split("/").pop()?.split("?")[0] || `photo-${i+1}.jpg`;
            if (!fileName.endsWith(".jpg") && !fileName.endsWith(".png") && !fileName.endsWith(".webp")) {
              fileName = `${fileName}.jpg`;
            }
            
            const file = new File([blob], fileName, { type: blob.type });
            // Add immediately so user sees them pop in one by one
            onPhotosAdded([file]);
            hasAddedAny = true;
          } catch (err) {
            console.error("Failed to load extracted image:", imgUrl);
          }
        }
      } catch (err) {
        errorMsg += (errorMsg ? "\n" : "") + `❌ Could not load: ${url.slice(0, 40)}...`;
      }
    }

    if (errorMsg) {
      setUrlError(errorMsg);
    }

    if (hasAddedAny) {
      setUrlInput("");
      setShowUrlImport(false);
      if (!errorMsg) setUrlError("");
    }
    setUrlLoading(false);
  }, [urlInput, onPhotosAdded]);

  return (
    <div className="p-4 flex flex-col gap-4">
      {/* Drop Zone */}
      <div
        className={`drop-zone ${isDragging ? "dragging" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        id="upload-zone"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
          id="file-input"
        />
        <div className="relative z-10 flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-surface-2 border border-border flex items-center justify-center animate-bounce-subtle">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-accent">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              Drop photos here or click to browse
            </p>
            <p className="text-xs text-text-muted mt-1">
              Supports JPG, PNG, WebP • Multiple files
            </p>
          </div>
        </div>
      </div>

      {/* URL Import */}
      <div>
        <button
          onClick={() => setShowUrlImport((p) => !p)}
          className="btn btn-ghost btn-sm w-full justify-center gap-2 text-[11px]"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
          {showUrlImport ? "Hide URL Import" : "Import from URL / Google Photos"}
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
            style={{ transform: showUrlImport ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {showUrlImport && (
          <div className="mt-2 rounded-lg border border-border p-3 flex flex-col gap-2 animate-fade-in">
            <div className="flex items-center gap-2 text-[10px] text-text-muted">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              Paste direct image URLs — one per line. Works with Google Photos shared links, Imgur, etc.
            </div>

            <textarea
              className="input text-xs"
              rows={3}
              placeholder={"https://photos.google.com/share/...\nhttps://i.imgur.com/example.jpg\nhttps://example.com/photo.png"}
              value={urlInput}
              onChange={(e) => { setUrlInput(e.target.value); setUrlError(""); }}
              style={{ resize: "vertical", minHeight: 60 }}
            />

            {urlError && (
              <p className="text-[10px] text-danger">{urlError}</p>
            )}

            <button
              onClick={handleUrlImport}
              disabled={urlLoading || !urlInput.trim()}
              className="btn btn-primary btn-sm w-full"
            >
              {urlLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Loading...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Import {urlInput.split("\n").filter((l) => l.trim().startsWith("http")).length} URL(s)
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Photo Grid */}
      {photos.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider">
              Photos ({photos.length})
            </h3>
            <p className="text-[11px] text-text-muted">
              Click ✎ to edit • Drag to reorder
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 stagger-children">
            {photos.map((photo, index) => {
              const photoHasOverrides = hasOverrides(photo);
              const overrideNum = countOverrides(photo);

              return (
                <div
                  key={photo.id}
                  className="flex flex-col gap-1"
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <div
                    draggable
                    onDragStart={(e) => handleItemDragStart(e, index)}
                    onDragOver={(e) => handleItemDragOver(e, index)}
                    onDrop={(e) => handleItemDrop(e, index)}
                    onDragEnd={handleItemDragEnd}
                    className={`photo-thumb group ${
                      selectedPhotos.has(photo.id) ? "border-accent" : ""
                    } ${
                      dragOverIndex === index
                        ? "border-accent-2 scale-105"
                        : ""
                    } ${dragIndex === index ? "opacity-40" : ""}`}
                  >
                    <img
                      src={photo.url}
                      alt={photo.name}
                      style={{
                        transform: `rotate(${photo.rotation}deg)`,
                        objectPosition:
                          photo.overrides.objectPosition || "center",
                      }}
                    />

                    {/* Override badge */}
                    {photoHasOverrides && (
                      <div className="absolute top-1.5 right-1.5 z-10">
                        <span className="badge badge-warning text-[8px] px-1 py-0">
                          ✎{overrideNum}
                        </span>
                      </div>
                    )}

                    {/* Selection checkbox */}
                    <div
                      className="absolute top-1.5 left-1.5 z-10"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(photo.id);
                      }}
                    >
                      <div
                        className={`checkbox-custom ${
                          selectedPhotos.has(photo.id) ? "checked" : ""
                        }`}
                      >
                        {selectedPhotos.has(photo.id) && (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="white"
                          >
                            <polyline
                              points="20 6 9 17 4 12"
                              stroke="white"
                              strokeWidth="3"
                              fill="none"
                            />
                          </svg>
                        )}
                      </div>
                    </div>

                    {/* Overlay actions */}
                    <div className="overlay">
                      {/* Edit button — most prominent */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditPhoto(photo.id);
                        }}
                        className="btn btn-icon btn-sm"
                        style={{
                          background: "rgba(124,92,252,0.8)",
                          border: "none",
                        }}
                        title="Edit photo settings"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="white"
                          strokeWidth="2"
                        >
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRotatePhoto(photo.id);
                        }}
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Rotate"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="white"
                          strokeWidth="2"
                        >
                          <polyline points="1 4 1 10 7 10" />
                          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicatePhoto(photo.id);
                        }}
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Duplicate"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="white"
                          strokeWidth="2"
                        >
                          <rect
                            x="9"
                            y="9"
                            width="13"
                            height="13"
                            rx="2"
                            ry="2"
                          />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemovePhoto(photo.id);
                        }}
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Remove"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#ff4d6a"
                          strokeWidth="2"
                        >
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>


                  </div>

                  {/* Inline caption input */}
                  {captionEnabled && inlineCaptionId === photo.id && (
                    <input
                      type="text"
                      className="input text-xs py-1.5 px-2"
                      placeholder="Add caption..."
                      value={photo.caption}
                      onChange={(e) =>
                        onUpdateCaption(photo.id, e.target.value)
                      }
                      onBlur={() => setInlineCaptionId(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setInlineCaptionId(null);
                      }}
                      autoFocus
                    />
                  )}

                  {/* Caption badge — click to edit inline */}
                  {captionEnabled &&
                    inlineCaptionId !== photo.id && (
                      <p
                        className={`text-[10px] truncate cursor-pointer hover:text-accent transition-colors ${
                          photo.caption ? "text-text-muted" : "text-text-muted/50"
                        }`}
                        onClick={() => setInlineCaptionId(photo.id)}
                        title={photo.caption || "Click to add caption"}
                      >
                        {photo.caption ? `✏️ ${photo.caption}` : "➕ Add caption..."}
                      </p>
                    )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {photos.length === 0 && (
        <div className="text-center py-8 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-surface-2 border border-border flex items-center justify-center mx-auto mb-4">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-text-muted"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </div>
          <p className="text-sm text-text-muted">
            No photos yet. Upload some to get started!
          </p>
        </div>
      )}
    </div>
  );
});
