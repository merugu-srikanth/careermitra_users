"use client";

import { useRef, useState } from "react";
import {
  ACCENTS, FONTS, SECTIONS, lookFor, moveItem, resolveOrder, sectionHasContent, sectionTitle, isCustomId, defaultSettings,
} from "@/utils/resume/constants";

const Range = ({ label, value, min, max, step, onChange, format }) => (
  <div>
    <div className="mb-1 flex items-center justify-between">
      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</span>
      <span className="text-xs font-semibold text-slate-600">{format ? format(value) : value}</span>
    </div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-orange-500" />
  </div>
);

/* ───────────── Design: colour, font, spacing ───────────── */
export function DesignPanel({ settings, onChange, template, onPickTemplate, templateName }) {
  const reset = () => onChange({ ...defaultSettings(template), order: settings.order, side: settings.side, hidden: settings.hidden, titles: settings.titles });
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-2xl border border-orange-100 bg-orange-50/60 p-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-orange-600">Template</p>
          <p className="text-sm font-extrabold text-slate-800">{templateName}</p>
        </div>
        <button type="button" onClick={onPickTemplate} className="rounded-xl bg-orange-500 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-orange-600">Change template</button>
      </div>
      <p className="-mt-2 text-[11px] text-slate-400">Switching template never changes what you have written.</p>

      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">Accent colour</p>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENTS.map((c) => (
            <button
              key={c} type="button" onClick={() => onChange({ accent: c })} aria-label={`Use colour ${c}`}
              className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${settings.accent.toLowerCase() === c ? "border-slate-800 ring-2 ring-white ring-offset-1" : "border-white shadow"}`}
              style={{ background: c }}
            />
          ))}
          <label className="relative flex h-8 cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-600">
            Custom
            <input type="color" value={settings.accent} onChange={(e) => onChange({ accent: e.target.value })} className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0" />
          </label>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">Font</p>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(FONTS).map(([key, f]) => (
            <button
              key={key} type="button" onClick={() => onChange({ font: key })}
              className={`rounded-xl border px-3 py-2 text-left text-sm transition-all ${settings.font === key ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 text-slate-700 hover:border-orange-300"}`}
              style={{ fontFamily: f.stack }}
            >{f.label}<span className="block text-[10px] opacity-60">Aa Bb Cc 123</span></button>
          ))}
        </div>
      </div>

      <Range label="Text size" min={0.85} max={1.2} step={0.01} value={settings.fontScale} onChange={(v) => onChange({ fontScale: v })} format={(v) => `${Math.round(v * 100)}%`} />
      <Range label="Line spacing" min={1.15} max={1.8} step={0.05} value={settings.lineHeight} onChange={(v) => onChange({ lineHeight: v })} format={(v) => v.toFixed(2)} />
      <Range label="Page margin" min={8} max={24} step={1} value={settings.margin} onChange={(v) => onChange({ margin: v })} format={(v) => `${v} mm`} />

      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5">
        <span className="text-sm font-semibold text-slate-700">UPPERCASE section headings</span>
        <input type="checkbox" checked={settings.uppercaseTitles} onChange={(e) => onChange({ uppercaseTitles: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-orange-500" />
      </label>

      <button type="button" onClick={reset} className="text-xs font-bold text-slate-500 underline underline-offset-2 hover:text-orange-600">Reset design to template defaults</button>
    </div>
  );
}

/* ───────────── Sections: drag to re-order, hide, rename, move to sidebar ───────────── */
export function SectionsPanel({ data, settings, templateKey, onChange }) {
  const look = lookFor(templateKey);
  const order = resolveOrder(settings, data);
  const dragIdx = useRef(null);
  const [drag, setDrag] = useState({ from: null, over: null }); // for highlighting only
  const hidden = new Set(settings.hidden);
  const side = new Set(settings.side);

  const toggleHidden = (id) => onChange({ hidden: hidden.has(id) ? settings.hidden.filter((x) => x !== id) : [...settings.hidden, id] });
  const toggleSide = (id) => onChange({ side: side.has(id) ? settings.side.filter((x) => x !== id) : [...settings.side, id] });
  const rename = (id, value) => onChange({ titles: { ...settings.titles, [id]: value } });
  const reorder = (from, to) => onChange({ order: moveItem(order, from, to) });

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-slate-500">
        Drag sections to change their order on the resume — or drag them <b>directly on the preview</b>. Hide what you don’t need, or give a section your own heading.
      </p>
      <ul className="space-y-1.5">
        {order.map((id, i) => {
          const has = sectionHasContent(id, data);
          const isHidden = hidden.has(id);
          return (
            <li
              key={id}
              onDragOver={(e) => { if (dragIdx.current !== null) { e.preventDefault(); if (drag.over !== i) setDrag((d) => ({ ...d, over: i })); } }}
              onDrop={(e) => { e.preventDefault(); reorder(dragIdx.current, i); dragIdx.current = null; setDrag({ from: null, over: null }); }}
              className={`rounded-xl border bg-white p-2 transition-all ${drag.over === i && drag.from !== i ? "border-orange-400 ring-2 ring-orange-100" : "border-slate-200"} ${isHidden ? "opacity-60" : ""}`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  draggable onDragStart={(e) => { dragIdx.current = i; e.dataTransfer.effectAllowed = "move"; setTimeout(() => setDrag({ from: i, over: null }), 0); }}
                  onDragEnd={() => { dragIdx.current = null; setDrag({ from: null, over: null }); }}
                  className="cursor-grab select-none rounded-md px-1.5 py-1 text-slate-400 hover:bg-slate-100 active:cursor-grabbing" title="Drag to re-order"
                >⠿</span>
                <input
                  value={settings.titles[id] ?? ""} onChange={(e) => rename(id, e.target.value)}
                  placeholder={isCustomId(id) ? sectionTitle(id, {}, data) : SECTIONS[id].label}
                  className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-700 placeholder:text-slate-700 hover:border-slate-200 focus:border-orange-400 focus:bg-white focus:outline-none"
                  aria-label="Section heading"
                />
                {!has && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-400">empty</span>}
                <button type="button" disabled={i === 0} onClick={() => reorder(i, i - 1)} className="rounded-md px-1.5 py-1 text-xs text-slate-400 hover:bg-slate-100 disabled:opacity-30" title="Move up">↑</button>
                <button type="button" disabled={i === order.length - 1} onClick={() => reorder(i, i + 1)} className="rounded-md px-1.5 py-1 text-xs text-slate-400 hover:bg-slate-100 disabled:opacity-30" title="Move down">↓</button>
                <button type="button" onClick={() => toggleHidden(id)} className={`rounded-md px-2 py-1 text-[11px] font-bold ${isHidden ? "bg-slate-200 text-slate-600" : "text-slate-500 hover:bg-slate-100"}`} title={isHidden ? "Show on resume" : "Hide from resume"}>
                  {isHidden ? "Hidden" : "Shown"}
                </button>
              </div>
              {look.layout === "sidebar" && (
                <label className="ml-8 mt-1 flex cursor-pointer items-center gap-2 text-[11px] text-slate-500">
                  <input type="checkbox" checked={side.has(id)} onChange={() => toggleSide(id)} className="h-3.5 w-3.5 rounded border-slate-300 text-orange-500" />
                  Show in the side column
                </label>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => onChange({ order: resolveOrder(defaultSettings(), data), side: defaultSettings().side, hidden: [], titles: {} })}
        className="text-xs font-bold text-slate-500 underline underline-offset-2 hover:text-orange-600">Reset order, headings & visibility</button>
    </div>
  );
}

/* ───────────── Score: how strong / ATS-ready the resume is ───────────── */
export function ScorePanel({ result, onJump }) {
  const { score, level, items } = result;
  const color = score >= 85 ? "#16a34a" : score >= 65 ? "#65a30d" : score >= 40 ? "#f59e0b" : "#ef4444";
  const R = 42;
  const C = 2 * Math.PI * R;
  const todo = items.filter((i) => !i.ok);
  const done = items.filter((i) => i.ok);
  const jump = { name: "personal", email: "personal", phone: "personal", headline: "personal", links: "personal", summary: "summary", education: "education", experience: "experience", bullets: "experience", numbers: "experience", verbs: "experience", skills: "skills", extras: "certifications" };
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4">
        <svg width="104" height="104" viewBox="0 0 104 104" className="shrink-0">
          <circle cx="52" cy="52" r={R} fill="none" stroke="#e2e8f0" strokeWidth="9" />
          <circle cx="52" cy="52" r={R} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - score / 100)} transform="rotate(-90 52 52)" style={{ transition: "stroke-dashoffset .5s" }} />
          <text x="52" y="58" textAnchor="middle" fontSize="24" fontWeight="800" fill="#0f172a">{score}</text>
        </svg>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Resume strength</p>
          <p className="text-xl font-black" style={{ color }}>{level}</p>
          <p className="mt-1 text-xs leading-snug text-slate-500">Updates as you type. Recruiters and ATS software look for exactly these things.</p>
        </div>
      </div>

      {todo.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">To improve</p>
          <ul className="space-y-1.5">
            {todo.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => onJump(jump[i.id] || "personal")} className="w-full rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 text-left hover:bg-amber-50">
                  <p className="text-sm font-bold text-slate-800">{i.label}</p>
                  <p className="text-xs text-slate-500">{i.tip}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {done.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">Looking good</p>
          <ul className="space-y-1">
            {done.map((i) => <li key={i.id} className="flex items-center gap-2 text-sm text-slate-600"><span className="text-emerald-500">✓</span>{i.label}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
