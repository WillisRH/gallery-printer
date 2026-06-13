"use client";

import type { ToastMessage } from "../lib/types";

interface ToastProps {
  toast: ToastMessage;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div className={`toast toast-${toast.type}`}>
      <span className="flex items-center gap-2">
        {toast.type === "success" && "✓"}
        {toast.type === "error" && "✕"}
        {toast.type === "info" && "ℹ"}
        <span>{toast.message}</span>
      </span>
    </div>
  );
}
