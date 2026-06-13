"use client";

import React, { useState, useMemo, useEffect } from "react";
import type {
  PrintSettings,
  PaperSize,
  PaperType,
  FrameStyle,
  AspectRatio,
  PhotoFilter,
  OrientationMode,
  LayoutMode,
  SavedConfig,
} from "../lib/types";
import {
  PAPER_SIZES,
  PAPER_TYPES,
  FRAME_STYLES,
  ASPECT_RATIOS,
  PHOTO_FILTERS,
  TEMPLATE_PRESETS,
  BLEED_PRESETS,
  calculatePhotoDimensionsCm,
  saveConfig,
  loadAllConfigs,
  deleteConfig,
} from "../lib/utils";

interface SettingsPanelProps {
  settings: PrintSettings;
  onSettingsChange: (settings: PrintSettings) => void;
  addToast: (message: string, type?: "success" | "error" | "info") => void;
}

export const SettingsPanel = React.memo(function SettingsPanel({
  settings,
  onSettingsChange,
  addToast,
}: SettingsPanelProps) {
  const [savedConfigs, setSavedConfigs] = useState<SavedConfig[]>([]);
  const [configName, setConfigName] = useState("");
  const [showSaveInput, setShowSaveInput] = useState(false);

  useEffect(() => {
    setSavedConfigs(loadAllConfigs());
  }, []);

  const update = <K extends keyof PrintSettings>(
    key: K,
    value: PrintSettings[K]
  ) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  const photoDimensions = useMemo(
    () => calculatePhotoDimensionsCm(settings),
    [settings]
  );

  const handleSaveConfig = () => {
    if (!configName.trim()) return;
    saveConfig(configName.trim(), settings);
    setSavedConfigs(loadAllConfigs());
    setConfigName("");
    setShowSaveInput(false);
    addToast(`Saved "${configName.trim()}"`);
  };

  const handleLoadConfig = (config: SavedConfig) => {
    onSettingsChange(config.settings);
    addToast(`Loaded "${config.name}"`);
  };

  const handleDeleteConfig = (timestamp: number) => {
    deleteConfig(timestamp);
    setSavedConfigs(loadAllConfigs());
    addToast("Config deleted", "info");
  };

  const handleApplyTemplate = (templateId: string) => {
    const tpl = TEMPLATE_PRESETS.find((t) => t.id === templateId);
    if (tpl) {
      onSettingsChange({ ...settings, ...tpl.settings });
      addToast(`Applied "${tpl.name}"`);
    }
  };

  return (
    <div className="p-3 flex flex-col gap-2 animate-fade-in">
      {/* Templates */}
      <CollapsibleSection title="Quick Templates" icon="⚡" defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          {TEMPLATE_PRESETS.map((tpl) => (
            <button
              key={tpl.id}
              onClick={() => handleApplyTemplate(tpl.id)}
              className="flex items-start gap-2 p-2.5 rounded-lg border border-border hover:border-accent hover:bg-accent/5 transition-all text-left group"
              id={`template-${tpl.id}`}
            >
              <span className="text-lg group-hover:scale-110 transition-transform">
                {tpl.icon}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold group-hover:text-accent transition-colors">
                  {tpl.name}
                </p>
                <p className="text-[9px] text-text-muted mt-0.5 leading-tight">
                  {tpl.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </CollapsibleSection>

      {/* Layout Mode */}
      <CollapsibleSection title="Layout Mode" icon="🧩" defaultOpen>
        <div className="grid grid-cols-3 gap-1.5">
          {(["masonry", "photobooth", "calendar"] as LayoutMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => update("layoutMode", mode)}
              className={`p-2 rounded-lg border text-center transition-all text-[11px] font-medium ${
                settings.layoutMode === mode
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border hover:border-accent/50"
              }`}
            >
              {mode === "masonry" && "📐 Grid"}
              {mode === "photobooth" && "📸 Photo Booth"}
              {mode === "calendar" && "📅 Calendar"}
            </button>
          ))}
        </div>

        {/* Photo Booth Settings */}
        {settings.layoutMode === "photobooth" && (
          <div className="flex flex-col gap-2 mt-2 p-2 rounded-lg border border-border bg-surface">
            <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Photo Booth Settings</span>
            <Field label="Cuts per strip">
              <div className="flex gap-1.5">
                {([3, 4] as const).map((n) => (
                  <button
                    key={n}
                    onClick={() => update("boothCuts", n)}
                    className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${
                      settings.boothCuts === n
                        ? "bg-accent text-white"
                        : "bg-surface-hover text-text-secondary hover:bg-accent/10"
                    }`}
                  >
                    {n}-Cut
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Background">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  className="w-8 h-8 rounded cursor-pointer border border-border"
                  value={settings.boothBgColor}
                  onChange={(e) => update("boothBgColor", e.target.value)}
                />
                <input
                  type="text"
                  className="input text-xs flex-1"
                  placeholder="CSS gradient (optional)"
                  value={settings.boothBgGradient}
                  onChange={(e) => update("boothBgGradient", e.target.value)}
                />
              </div>
            </Field>
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: "Pink", val: "linear-gradient(135deg, #fce4ec, #f8bbd0)" },
                { label: "Blue", val: "linear-gradient(135deg, #e3f2fd, #bbdefb)" },
                { label: "Mint", val: "linear-gradient(135deg, #e0f2f1, #b2dfdb)" },
                { label: "Peach", val: "linear-gradient(135deg, #fff3e0, #ffe0b2)" },
              ].map((g) => (
                <button
                  key={g.label}
                  onClick={() => update("boothBgGradient", g.val)}
                  className="text-[9px] py-1 rounded border border-border hover:border-accent transition-colors"
                  style={{ background: g.val }}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <Field label="Bottom text">
              <input
                type="text"
                className="input text-xs"
                placeholder="e.g. 2026.06.04 ♡"
                value={settings.boothText}
                onChange={(e) => update("boothText", e.target.value)}
              />
            </Field>
            <Field label="Text color">
              <input
                type="color"
                className="w-8 h-8 rounded cursor-pointer border border-border"
                value={settings.boothTextColor}
                onChange={(e) => update("boothTextColor", e.target.value)}
              />
            </Field>
          </div>
        )}

        {/* Calendar Settings */}
        {settings.layoutMode === "calendar" && (
          <div className="flex flex-col gap-2 mt-2 p-2 rounded-lg border border-border bg-surface">
            <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">Calendar Settings</span>
            <Field label="Year">
              <input
                type="number"
                className="input text-xs"
                value={settings.calendarYear}
                onChange={(e) => update("calendarYear", parseInt(e.target.value) || new Date().getFullYear())}
              />
            </Field>
            <Field label="Start month">
              <select
                className="select"
                value={settings.calendarStartMonth}
                onChange={(e) => update("calendarStartMonth", parseInt(e.target.value))}
              >
                {["January","February","March","April","May","June","July","August","September","October","November","December"].map((m, i) => (
                  <option key={i} value={i}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Style">
              <div className="flex gap-1.5">
                {(["minimal", "classic", "modern"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => update("calendarStyle", s)}
                    className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all capitalize ${
                      settings.calendarStyle === s
                        ? "bg-accent text-white"
                        : "bg-surface-hover text-text-secondary hover:bg-accent/10"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Highlight color">
              <input
                type="color"
                className="w-8 h-8 rounded cursor-pointer border border-border"
                value={settings.calendarHighlightColor}
                onChange={(e) => update("calendarHighlightColor", e.target.value)}
              />
            </Field>
          </div>
        )}
      </CollapsibleSection>

      {/* Paper */}
      <CollapsibleSection title="Paper" icon="📄" defaultOpen>
        <Field label="Size">
          <select
            className="select"
            value={settings.paperSize}
            onChange={(e) => update("paperSize", e.target.value as PaperSize)}
          >
            {Object.entries(PAPER_SIZES).map(([key, dim]) => (
              <option key={key} value={key}>{dim.label}</option>
            ))}
          </select>
        </Field>

        <Field label="Type">
          <div className="grid grid-cols-2 gap-1.5">
            {PAPER_TYPES.map((pt) => (
              <button
                key={pt.value}
                onClick={() => update("paperType", pt.value as PaperType)}
                className={`p-2 rounded-lg border text-left transition-all ${
                  settings.paperType === pt.value
                    ? "border-accent bg-accent/5"
                    : "border-border hover:border-border-hover"
                }`}
              >
                <p className="text-[11px] font-medium">{pt.label}</p>
                <p className="text-[9px] text-text-muted mt-0.5">{pt.description}</p>
              </button>
            ))}
          </div>
        </Field>

        <Field label="Background">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={settings.backgroundColor}
              onChange={(e) => update("backgroundColor", e.target.value)}
              className="w-7 h-7 rounded border border-border cursor-pointer"
            />
            <input
              type="text"
              className="input flex-1 text-xs"
              value={settings.backgroundColor}
              onChange={(e) => update("backgroundColor", e.target.value)}
            />
          </div>
        </Field>

        <Field label="Bleed Zone">
          <div className="grid grid-cols-5 gap-1">
            {BLEED_PRESETS.map((bp) => (
              <button
                key={bp.value}
                onClick={() => update("bleedMm", bp.value)}
                className={`py-1.5 rounded-md border text-[10px] font-medium transition-all ${
                  settings.bleedMm === bp.value
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border hover:border-border-hover text-text-secondary"
                }`}
                title={bp.desc}
              >
                {bp.label}
              </button>
            ))}
          </div>
          {settings.bleedMm > 0 && (
            <div className="flex items-center justify-between p-2 rounded-lg bg-warning/5 border border-warning/15 mt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs">🔲</span>
                <span className="text-[10px] text-warning font-medium">Bleed: {settings.bleedMm} mm per side</span>
              </div>
              <span className="text-[9px] text-text-muted">
                {(PAPER_SIZES[settings.paperSize].width + settings.bleedMm * 2).toFixed(1)} × {(PAPER_SIZES[settings.paperSize].height + settings.bleedMm * 2).toFixed(1)} mm total
              </span>
            </div>
          )}
        </Field>
      </CollapsibleSection>

      {/* Layout */}
      <CollapsibleSection title="Layout" icon="📐" defaultOpen>
        <Field label={`Photos/Row: ${settings.photosPerRow}`}>
          <input
            type="range"
            min="1"
            max="6"
            value={settings.photosPerRow}
            onChange={(e) => update("photosPerRow", parseInt(e.target.value))}
          />
        </Field>

        {/* Live photo size */}
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-accent/5 border border-accent/15">
          <div className="flex items-center gap-2">
            <span className="text-xs text-accent font-medium">📐 Print Size</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">{photoDimensions.widthCm}</span>
            <span className="text-text-muted text-xs">×</span>
            <span className="text-sm font-bold">{photoDimensions.heightCm}</span>
            <span className="text-[10px] text-text-muted">cm</span>
          </div>
        </div>

        <Field label="Aspect Ratio">
          <select
            className="select"
            value={settings.photoAspectRatio}
            onChange={(e) =>
              update("photoAspectRatio", e.target.value as AspectRatio)
            }
          >
            {ASPECT_RATIOS.map((ar) => (
              <option key={ar.value} value={ar.value}>{ar.label}</option>
            ))}
          </select>
        </Field>

        <Field label="Orientation">
          <div className="grid grid-cols-3 gap-1.5">
            {([
              { value: "auto", label: "Auto", icon: "🔄" },
              { value: "landscape", label: "Landscape", icon: "🖼" },
              { value: "portrait", label: "Portrait", icon: "📱" },
            ] as const).map((opt) => (
              <button
                key={opt.value}
                onClick={() => update("orientation", opt.value as OrientationMode)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-lg border text-[10px] transition-all ${
                  settings.orientation === opt.value
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border text-text-secondary hover:border-border-hover"
                }`}
              >
                <span>{opt.icon}</span>
                <span className="font-medium">{opt.label}</span>
              </button>
            ))}
          </div>
        </Field>

        <Field label={`Spacing: ${settings.spacing}px`}>
          <input type="range" min="0" max="32" value={settings.spacing}
            onChange={(e) => update("spacing", parseInt(e.target.value))} />
        </Field>

        <Field label={`Padding: ${settings.padding}px`}>
          <input type="range" min="0" max="48" value={settings.padding}
            onChange={(e) => update("padding", parseInt(e.target.value))} />
        </Field>

        <label className="flex items-center gap-2 cursor-pointer">
          <Checkbox
            checked={settings.showCutLines}
            onChange={() => update("showCutLines", !settings.showCutLines)}
          />
          <span className="text-xs">Show cut lines</span>
        </label>
      </CollapsibleSection>

      {/* Frame */}
      <CollapsibleSection title="Frame / Border" icon="🖼️">
        <Field label="Style">
          <div className="grid grid-cols-4 gap-1.5">
            {FRAME_STYLES.filter(fs => !fs.value.startsWith("polaroid") || fs.value === "polaroid").map((fs) => {
              const isPolaroidActive = settings.frameStyle.startsWith("polaroid");
              const isActive = fs.value === "polaroid" ? isPolaroidActive : settings.frameStyle === fs.value;
              return (
                <button
                  key={fs.value}
                  onClick={() => update("frameStyle", fs.value as FrameStyle)}
                  className={`flex flex-col items-center gap-0.5 p-2 rounded-lg border text-[10px] transition-all ${
                    isActive
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border hover:border-border-hover text-text-secondary"
                  }`}
                >
                  <span className="text-base">{fs.icon}</span>
                  <span className="font-medium">{fs.label}</span>
                </button>
              );
            })}
          </div>
        </Field>

        {settings.frameStyle.startsWith("polaroid") && (
          <div className="mt-2 p-2 bg-surface-2 rounded-lg border border-border">
            <span className="text-[10px] font-medium text-text-muted mb-1.5 block">Polaroid Variant</span>
            <div className="grid grid-cols-3 gap-1.5">
              {FRAME_STYLES.filter(fs => fs.value.startsWith("polaroid")).map((fs) => (
                <button
                  key={fs.value}
                  onClick={() => update("frameStyle", fs.value as FrameStyle)}
                  className={`flex flex-col items-center gap-0.5 p-1.5 rounded-md border text-[9px] transition-all ${
                    settings.frameStyle === fs.value
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border hover:border-border-hover text-text-secondary bg-surface"
                  }`}
                >
                  <span className="text-[14px]">{fs.icon}</span>
                  <span className="font-medium text-center leading-tight px-1">
                    {fs.value === "polaroid" ? "Classic" : fs.label.replace("Polaroid ", "")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {settings.frameStyle !== "none" && (
          <>
            <Field label="Color">
              <div className="flex items-center gap-2">
                <input type="color" value={settings.frameColor}
                  onChange={(e) => update("frameColor", e.target.value)}
                  className="w-7 h-7 rounded border border-border cursor-pointer" />
                <input type="text" className="input flex-1 text-xs"
                  value={settings.frameColor}
                  onChange={(e) => update("frameColor", e.target.value)} />
                <div className="flex gap-1">
                  {["#ffffff", "#000000", "#f5f0e8", "#2c2c2c"].map((c) => (
                    <button key={c} onClick={() => update("frameColor", c)}
                      className="w-5 h-5 rounded-full border border-border hover:scale-110 transition-transform"
                      style={{ background: c }} />
                  ))}
                </div>
              </div>
            </Field>
            <Field label={`Width: ${settings.frameWidth}px`}>
              <input type="range" min="1" max="24" value={settings.frameWidth}
                onChange={(e) => update("frameWidth", parseInt(e.target.value))} />
            </Field>
          </>
        )}

        {settings.frameStyle === "polaroid-custom" && (
          <div className="mt-2 p-2 bg-surface-2 rounded-lg border border-border">
            <span className="text-[10px] font-medium text-text-muted mb-1.5 block">Custom PNG Frame</span>
            <div className="flex flex-col gap-2">
              <input
                type="file"
                accept="image/png"
                className="text-[10px]"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (e2) => {
                    const dataUrl = e2.target?.result as string;
                    const img = new Image();
                    img.onload = () => {
                      onSettingsChange({
                        ...settings,
                        customFrameUrl: dataUrl,
                        customFrameRatio: img.naturalWidth / img.naturalHeight
                      });
                    };
                    img.src = dataUrl;
                  };
                  reader.readAsDataURL(file);
                }}
              />
              <div className="grid grid-cols-2 gap-1.5">
                <Field label={`Top Pad: ${settings.customPaddingT}x`}><input type="range" min="0" max="10" step="0.5" value={settings.customPaddingT} onChange={e => update("customPaddingT", parseFloat(e.target.value))} /></Field>
                <Field label={`Right Pad: ${settings.customPaddingR}x`}><input type="range" min="0" max="10" step="0.5" value={settings.customPaddingR} onChange={e => update("customPaddingR", parseFloat(e.target.value))} /></Field>
                <Field label={`Bottom Pad: ${settings.customPaddingB}x`}><input type="range" min="0" max="10" step="0.5" value={settings.customPaddingB} onChange={e => update("customPaddingB", parseFloat(e.target.value))} /></Field>
                <Field label={`Left Pad: ${settings.customPaddingL}x`}><input type="range" min="0" max="10" step="0.5" value={settings.customPaddingL} onChange={e => update("customPaddingL", parseFloat(e.target.value))} /></Field>
              </div>
            </div>
          </div>
        )}

        <Field label={`Corners: ${settings.cornerRadius}px`}>
          <input type="range" min="0" max="24" value={settings.cornerRadius}
            onChange={(e) => update("cornerRadius", parseInt(e.target.value))} />
        </Field>
      </CollapsibleSection>

      {/* Photo Filters */}
      <CollapsibleSection title="Photo Filters" icon="🎭">
        <div className="grid grid-cols-4 gap-1.5">
          {PHOTO_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => update("photoFilter", f.value as PhotoFilter)}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-all ${
                settings.photoFilter === f.value
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border hover:border-border-hover text-text-secondary"
              }`}
            >
              <div
                className="w-7 h-7 rounded bg-gradient-to-br from-pink-400 via-purple-400 to-blue-400"
                style={{ filter: f.css || "none" }}
              />
              <span className="text-[9px] font-medium">{f.label}</span>
            </button>
          ))}
        </div>
      </CollapsibleSection>

      {/* Captions */}
      <CollapsibleSection title="Captions" icon="✏️">
        <label className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={settings.captionEnabled}
              onChange={() => update("captionEnabled", !settings.captionEnabled)}
            />
            <span className="text-xs font-medium">Enable captions</span>
          </div>
          {settings.captionEnabled && <span className="badge badge-success text-[9px]">On</span>}
        </label>

        {settings.captionEnabled && (
          <>
            <p className="text-[10px] text-text-muted">
              Add captions per photo in the Upload tab or click on preview photos.
            </p>
            <Field label={`Size: ${settings.captionFontSize}px`}>
              <input type="range" min="6" max="20" value={settings.captionFontSize}
                onChange={(e) => update("captionFontSize", parseInt(e.target.value))} />
            </Field>
            <Field label="Color">
              <div className="flex items-center gap-2">
                <input type="color" value={settings.captionColor}
                  onChange={(e) => update("captionColor", e.target.value)}
                  className="w-7 h-7 rounded border border-border cursor-pointer" />
                <input type="text" className="input flex-1 text-xs"
                  value={settings.captionColor}
                  onChange={(e) => update("captionColor", e.target.value)} />
              </div>
            </Field>
            <Field label="Alignment">
              <div className="flex bg-surface-2 rounded-lg p-1 border border-border">
                {(["left", "center", "right"] as const).map((align) => (
                  <button
                    key={align}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors capitalize ${
                      settings.captionAlign === align
                        ? "bg-surface shadow-sm text-text"
                        : "text-text-muted hover:text-text"
                    }`}
                    onClick={() => update("captionAlign", align)}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </Field>
          </>
        )}
      </CollapsibleSection>

      {/* Color */}
      <CollapsibleSection title="Color Adjustments" icon="🎨">
        <label className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={settings.autoAdjust}
              onChange={() => update("autoAdjust", !settings.autoAdjust)}
            />
            <span className="text-xs font-medium">Auto-adjust for paper</span>
          </div>
          {settings.autoAdjust && <span className="badge badge-success text-[9px]">Active</span>}
        </label>

        {settings.autoAdjust && (
          <div className="p-2 rounded-lg bg-accent-2/5 border border-accent-2/15">
            <p className="text-[10px] text-accent-2">
              Colors auto-adjusted for {PAPER_TYPES.find((p) => p.value === settings.paperType)?.label}
            </p>
          </div>
        )}

        <Field label={`Brightness: ${settings.brightness}%`}>
          <input type="range" min="50" max="150" value={settings.brightness}
            onChange={(e) => update("brightness", parseInt(e.target.value))}
            disabled={settings.autoAdjust} />
        </Field>
        <Field label={`Contrast: ${settings.contrast}%`}>
          <input type="range" min="50" max="150" value={settings.contrast}
            onChange={(e) => update("contrast", parseInt(e.target.value))}
            disabled={settings.autoAdjust} />
        </Field>
        <Field label={`Saturation: ${settings.saturation}%`}>
          <input type="range" min="50" max="150" value={settings.saturation}
            onChange={(e) => update("saturation", parseInt(e.target.value))}
            disabled={settings.autoAdjust} />
        </Field>
        
        <Field label={`Picture Quality: ${settings.pictureQuality}%`}>
          <input type="range" min="10" max="100" step="5" value={settings.pictureQuality}
            onChange={(e) => update("pictureQuality", parseInt(e.target.value))} />
        </Field>

        {!settings.autoAdjust && (
          <button
            className="btn btn-secondary btn-sm w-full text-xs"
            onClick={() =>
              onSettingsChange({ ...settings, brightness: 100, contrast: 100, saturation: 100 })
            }
          >
            Reset
          </button>
        )}
      </CollapsibleSection>

      {/* Save / Load */}
      <CollapsibleSection title="Save / Load" icon="💾">
        {!showSaveInput ? (
          <button
            className="btn btn-primary btn-sm w-full text-xs"
            onClick={() => setShowSaveInput(true)}
          >
            💾 Save Current Settings
          </button>
        ) : (
          <div className="flex gap-1.5">
            <input
              type="text"
              className="input flex-1 text-xs"
              placeholder="Config name..."
              value={configName}
              onChange={(e) => setConfigName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSaveConfig()}
              autoFocus
            />
            <button className="btn btn-primary btn-sm" onClick={handleSaveConfig}
              disabled={!configName.trim()}>Save</button>
            <button className="btn btn-ghost btn-sm"
              onClick={() => { setShowSaveInput(false); setConfigName(""); }}>✕</button>
          </div>
        )}

        {savedConfigs.length > 0 && (
          <div className="flex flex-col gap-1.5 mt-1">
            {savedConfigs.map((cfg) => (
              <div
                key={cfg.timestamp}
                className="flex items-center justify-between p-2 rounded-lg border border-border hover:border-border-hover transition-all group"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium truncate">{cfg.name}</p>
                  <p className="text-[9px] text-text-muted">
                    {new Date(cfg.timestamp).toLocaleDateString("id-ID", {
                      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button className="btn btn-ghost btn-sm text-[11px] text-accent"
                    onClick={() => handleLoadConfig(cfg)}>Load</button>
                  <button
                    className="btn btn-ghost btn-icon btn-sm text-danger opacity-0 group-hover:opacity-100"
                    onClick={() => handleDeleteConfig(cfg.timestamp)}
                  >✕</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {savedConfigs.length === 0 && (
          <p className="text-[10px] text-text-muted text-center py-1">
            No saved configurations yet.
          </p>
        )}
      </CollapsibleSection>
    </div>
  );
});

/* === Helper Components === */

function CollapsibleSection({
  title,
  icon,
  defaultOpen = false,
  children,
}: {
  title: string;
  icon: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="card overflow-hidden">
      <button
        className="section-header flex items-center justify-between w-full p-3"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm">{icon}</span>
          <span className="text-xs font-semibold">{title}</span>
        </div>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`section-chevron text-text-muted ${open ? "open" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div className="px-3 pb-3 flex flex-col gap-3 animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-text-secondary">{label}</label>
      {children}
    </div>
  );
}

function Checkbox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div
      className={`checkbox-custom ${checked ? "checked" : ""}`}
      onClick={onChange}
    >
      {checked && (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
          <polyline points="20 6 9 17 4 12" stroke="white" strokeWidth="3" />
        </svg>
      )}
    </div>
  );
}
