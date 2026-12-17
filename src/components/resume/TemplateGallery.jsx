"use client";

import useMounted from "@/utils/resume/useMounted";
import ResumePreview, { PAGE_W, PAGE_H } from "./ResumePreview";
import { SAMPLE_DATA, defaultSettings, lookFor } from "@/utils/resume/constants";

/** A small, non-interactive picture of a resume. Used for template cards and "My resumes". */
export function ResumeThumb({ data, settings, templateKey, template, width = 220, className = "" }) {
  // The renderer sanitises rich text with DOMPurify, which only exists in the browser.
  const mounted = useMounted();
  const scale = width / PAGE_W;
  return (
    <div className={`relative overflow-hidden bg-white ${className}`} style={{ width, height: Math.round(PAGE_H * scale) }}>
      {mounted && (
        <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: PAGE_W, pointerEvents: "none", userSelect: "none" }} aria-hidden="true">
          <ResumePreview data={data} settings={settings} templateKey={templateKey} template={template} />
        </div>
      )}
    </div>
  );
}

const LAYOUT_LABEL = { sidebar: "Two column", single: "Single column" };

/**
 * Grid of templates. With `data` / `settings` the thumbnails show the user's own resume in
 * each template; without them a sample resume is shown (so people can see how each looks).
 */
export default function TemplateGallery({ templates, selected, onSelect, data, settings, columns = "grid-cols-2 md:grid-cols-3 xl:grid-cols-4", busyKey, thumbWidth = 200 }) {
  return (
    <div className={`grid gap-4 ${columns}`}>
      {templates.map((t) => {
        const isSel = selected === t.key;
        const s = settings ? { ...settings, accent: settings.accent } : defaultSettings(t);
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onSelect(t)}
            disabled={!!busyKey}
            className={`group relative flex flex-col overflow-hidden rounded-2xl border-2 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 ${isSel ? "border-orange-500 ring-4 ring-orange-100" : "border-slate-200 hover:border-orange-300"}`}
          >
            <div className="flex justify-center bg-slate-100 p-3">
              <ResumeThumb
                data={data || SAMPLE_DATA} settings={s} templateKey={t.key} template={t}
                width={thumbWidth} className="rounded-md shadow-md ring-1 ring-black/5"
              />
            </div>
            <div className="flex items-start justify-between gap-2 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-slate-800">{t.name}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">{t.description}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {t.tag && <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-600">{t.tag}</span>}
                <span className="text-[10px] font-semibold text-slate-400">{LAYOUT_LABEL[lookFor(t.key).layout]}</span>
              </div>
            </div>
            {isSel && <span className="absolute right-2 top-2 rounded-full bg-orange-500 px-2.5 py-1 text-[10px] font-black text-white shadow">Selected</span>}
            {busyKey === t.key && (
              <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-bold text-orange-600">Creating…</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
