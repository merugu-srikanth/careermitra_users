"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

/** "Delete permanently?" dialog. Rendered on <body> so the site navbar can never cover it. */
export default function ConfirmDelete({ open, title, busy, onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape" && !busy) onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/60 p-4" role="alertdialog" aria-modal="true" aria-label="Delete resume" onClick={() => !busy && onCancel()}>
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-2xl" aria-hidden="true">🗑️</div>
        <h3 className="text-lg font-black text-slate-800">Delete this resume permanently?</h3>
        {title && <p className="mt-1 truncate text-sm font-bold text-slate-600">“{title}”</p>}
        <p className="mt-2 text-sm text-slate-500">This cannot be undone. The resume and everything in it will be gone for good.</p>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onCancel} disabled={busy}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} autoFocus
            className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-rose-700 disabled:opacity-60">
            {busy ? "Deleting…" : "Yes, delete"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
