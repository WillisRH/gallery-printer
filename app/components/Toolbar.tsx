"use client";

interface ToolbarProps {
  activeTab: "upload" | "settings" | "preview";
  onTabChange: (tab: "upload" | "settings" | "preview") => void;
  photoCount: number;
  selectedCount: number;
  onSelectAll: () => void;
  onRemoveSelected: () => void;
  onClearAll: () => void;
}

const tabs = [
  {
    id: "upload" as const, label: "Upload", key: "1",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    id: "settings" as const, label: "Settings", key: "2",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
  {
    id: "preview" as const, label: "Preview", key: "3",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
];

export function Toolbar({
  activeTab,
  onTabChange,
  photoCount,
  selectedCount,
  onSelectAll,
  onRemoveSelected,
  onClearAll,
}: ToolbarProps) {
  return (
    <div className="flex-shrink-0 border-b border-border">
      <div className="flex items-center justify-between px-5">
        {/* Tabs */}
        <div className="flex items-center">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative px-4 py-2.5 text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? "text-accent"
                  : "text-text-muted hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-1.5">
                {tab.icon}
                {tab.label}
                <kbd className="text-[8px] opacity-40 ml-0.5">{tab.key}</kbd>
              </span>
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-2 right-2 h-[2px] bg-accent rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* Actions */}
        {activeTab === "upload" && photoCount > 0 && (
          <div className="flex items-center gap-1.5">
            <button onClick={onSelectAll} className="btn btn-ghost btn-sm text-[11px]">
              {selectedCount === photoCount ? "✓ Deselect" : "☐ Select All"}
            </button>
            {selectedCount > 0 && (
              <button onClick={onRemoveSelected} className="btn btn-danger btn-sm text-[11px]">
                🗑 Remove {selectedCount}
              </button>
            )}
            <button onClick={onClearAll} className="btn btn-ghost btn-sm text-[11px] text-text-muted">
              Clear
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
