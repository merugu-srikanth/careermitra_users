"use client";

import { useRef, useState } from "react";
import RichTextEditor from "./RichTextEditor";
import {
  EDUCATION_LEVELS, PROFICIENCY, GENDERS, MARITAL, SKILL_SUGGESTIONS, emptyEntry, moveItem,
} from "@/utils/resume/constants";

/* ───────────── small building blocks ───────────── */

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 transition-all focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100";

export function Field({ label, hint, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

function Input({ value, onChange, ...rest }) {
  return <input className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

function Select({ value, onChange, options, placeholder }) {
  return (
    <select className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => {
        const v = typeof o === "string" ? o : o.value;
        const l = typeof o === "string" ? o : o.label;
        return <option key={v} value={v}>{l}</option>;
      })}
    </select>
  );
}

const Chevron = ({ open }) => (
  <svg className={`h-4 w-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="currentColor"><path d="M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z" /></svg>
);

/** One collapsible section of the form. */
export function Accordion({ id, title, badge, open, onToggle, children, accent = "bg-orange-500" }) {
  return (
    <section id={`rf-${id}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm scroll-mt-4">
      <button type="button" onClick={() => onToggle(open ? null : id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
        <span className={`h-5 w-1.5 rounded-full ${accent}`} />
        <span className="flex-1 text-sm font-extrabold text-slate-800">{title}</span>
        {badge ? <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-black text-orange-600">{badge}</span> : null}
        <Chevron open={open} />
      </button>
      {open && <div className="space-y-3 border-t border-slate-100 p-4">{children}</div>}
    </section>
  );
}

/**
 * A list of entry cards (education, experience, …) with add / delete, up-down buttons
 * and drag-and-drop to re-order. `renderBody(entry, patch)` draws the fields of one entry.
 */
function EntryList({ items, onChange, make, title, addLabel, renderBody, hint }) {
  const [open, setOpen] = useState(() => new Set(items.length === 1 ? [items[0].id] : []));
  const dragIdx = useRef(null);
  const [drag, setDrag] = useState({ from: null, over: null }); // for highlighting only

  const patch = (id, p) => onChange(items.map((it) => (it.id === id ? { ...it, ...p } : it)));
  const toggle = (id) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const add = () => { const e = make(); onChange([...items, e]); setOpen((s) => new Set(s).add(e.id)); };

  return (
    <div className="space-y-2.5">
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      {items.map((it, i) => {
        const isOpen = open.has(it.id);
        const label = title(it) || "New entry";
        return (
          <div
            key={it.id}
            onDragOver={(e) => { if (dragIdx.current !== null) { e.preventDefault(); if (drag.over !== i) setDrag((d) => ({ ...d, over: i })); } }}
            onDrop={(e) => { e.preventDefault(); onChange(moveItem(items, dragIdx.current, i)); dragIdx.current = null; setDrag({ from: null, over: null }); }}
            className={`rounded-xl border bg-slate-50/60 transition-all ${drag.over === i && drag.from !== i ? "border-orange-400 ring-2 ring-orange-100" : "border-slate-200"}`}
          >
            <div className="flex items-center gap-1.5 px-2 py-1.5">
              <span
                draggable
                onDragStart={(e) => {
                  dragIdx.current = i;
                  e.dataTransfer.effectAllowed = "move";
                  const card = e.currentTarget.closest("div[class*='rounded-xl']");
                  if (card) e.dataTransfer.setDragImage(card, 12, 12);
                  setTimeout(() => setDrag({ from: i, over: null }), 0); // after the browser has captured the drag image
                }}
                onDragEnd={() => { dragIdx.current = null; setDrag({ from: null, over: null }); }}
                title="Drag to re-order"
                className="cursor-grab select-none rounded-md px-1.5 py-1 text-slate-400 hover:bg-white hover:text-slate-600 active:cursor-grabbing"
              >⠿</span>
              <button type="button" onClick={() => toggle(it.id)} className="flex-1 truncate text-left text-sm font-semibold text-slate-700">
                {label}
              </button>
              <button type="button" disabled={i === 0} onClick={() => onChange(moveItem(items, i, i - 1))} title="Move up" className="rounded-md px-1.5 py-1 text-xs text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30">↑</button>
              <button type="button" disabled={i === items.length - 1} onClick={() => onChange(moveItem(items, i, i + 1))} title="Move down" className="rounded-md px-1.5 py-1 text-xs text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30">↓</button>
              <button type="button" onClick={() => onChange(items.filter((x) => x.id !== it.id))} title="Delete" className="rounded-md px-1.5 py-1 text-xs text-rose-400 hover:bg-rose-50 hover:text-rose-600">✕</button>
              <button type="button" onClick={() => toggle(it.id)} className="rounded-md px-1 py-1"><Chevron open={isOpen} /></button>
            </div>
            {isOpen && <div className="space-y-3 border-t border-slate-200 p-3">{renderBody(it, (p) => patch(it.id, p))}</div>}
          </div>
        );
      })}
      <button type="button" onClick={add} className="w-full rounded-xl border-2 border-dashed border-orange-200 py-2 text-sm font-bold text-orange-600 transition-colors hover:border-orange-400 hover:bg-orange-50">
        + {addLabel}
      </button>
    </div>
  );
}

const Grid = ({ children }) => <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>;

/* chips: type a skill and press Enter or comma */
function ChipInput({ items, onChange }) {
  const [text, setText] = useState("");
  const add = (raw) => {
    const parts = String(raw).split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...items];
    parts.forEach((p) => { if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p.slice(0, 60)); });
    onChange(next);
    setText("");
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
      <div className="flex flex-wrap gap-1.5">
        {items.map((s) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
            {s}
            <button type="button" onClick={() => onChange(items.filter((x) => x !== s))} className="text-orange-400 hover:text-orange-700" aria-label={`Remove ${s}`}>×</button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "Tab") { if (text.trim()) { e.preventDefault(); add(text); } }
            else if (e.key === "Backspace" && !text && items.length) onChange(items.slice(0, -1));
          }}
          onBlur={() => add(text)}
          onPaste={(e) => { const t = e.clipboardData.getData("text"); if (t.includes(",") || t.includes("\n")) { e.preventDefault(); add(t); } }}
          placeholder={items.length ? "Add more…" : "Type a skill and press Enter"}
          className="min-w-[8rem] flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-slate-400"
        />
      </div>
    </div>
  );
}

const DEGREES = ["B.Tech.", "B.E.", "B.Sc", "B.Com", "B.A.", "BBA", "BCA", "M.Tech.", "M.Sc", "M.Com", "M.A.", "MBA", "MCA", "Diploma", "ITI", "Intermediate (MPC)", "Intermediate (BiPC)", "Intermediate (CEC)", "SSC (10th)"];

/* ───────────── the form ───────────── */

export default function ResumeForm({ data, onData, openId, onOpen }) {
  const set = (patch) => onData((d) => ({ ...d, ...patch }));
  const setP = (key, val) => onData((d) => ({ ...d, personal: { ...d.personal, [key]: val } }));
  const p = data.personal;
  const acc = (id, title, count, body, color) => (
    <Accordion key={id} id={id} title={title} badge={count ? String(count) : null} open={openId === id} onToggle={onOpen} accent={color}>{body}</Accordion>
  );

  const [skillMore, setSkillMore] = useState(false);
  const allSkills = new Set(data.skills.flatMap((g) => g.items.map((s) => s.toLowerCase())));
  const suggestions = SKILL_SUGGESTIONS.filter((s) => !allSkills.has(s.toLowerCase())).slice(0, skillMore ? 30 : 8);

  return (
    <div className="space-y-3">
      <datalist id="rf-degrees">{DEGREES.map((d) => <option key={d} value={d} />)}</datalist>

      {acc("personal", "Personal & Contact Details", null, (
        <>
          <Grid>
            <Field label="Full name"><Input value={p.fullName} onChange={(v) => setP("fullName", v)} placeholder="Ananya Sharma" maxLength={120} /></Field>
            <Field label="Job title / headline" hint="e.g. Software Engineer, Fresher – B.Com Graduate"><Input value={p.headline} onChange={(v) => setP("headline", v)} placeholder="Your target role" maxLength={160} /></Field>
            <Field label="Email"><Input type="email" value={p.email} onChange={(v) => setP("email", v)} placeholder="you@email.com" /></Field>
            <Field label="Phone"><Input type="tel" value={p.phone} onChange={(v) => setP("phone", v)} placeholder="+91 98765 43210" maxLength={30} /></Field>
            <Field label="City"><Input value={p.city} onChange={(v) => setP("city", v)} placeholder="Hyderabad" /></Field>
            <Field label="State"><Input value={p.state} onChange={(v) => setP("state", v)} placeholder="Telangana" /></Field>
            <Field label="Full address (optional)" className="sm:col-span-2"><Input value={p.address} onChange={(v) => setP("address", v)} placeholder="Street, area, PIN" maxLength={240} /></Field>
            <Field label="LinkedIn"><Input value={p.linkedin} onChange={(v) => setP("linkedin", v)} placeholder="linkedin.com/in/username" /></Field>
            <Field label="GitHub / Portfolio"><Input value={p.github} onChange={(v) => setP("github", v)} placeholder="github.com/username" /></Field>
            <Field label="Website (optional)" className="sm:col-span-2"><Input value={p.website} onChange={(v) => setP("website", v)} placeholder="yourwebsite.com" /></Field>
          </Grid>
          <details className="rounded-xl bg-slate-50 p-3">
            <summary className="cursor-pointer text-xs font-bold text-slate-600">More personal details (date of birth, gender, …) — optional</summary>
            <p className="mt-2 text-[11px] text-slate-400">Common in Indian government-job resumes. Leave blank to keep them off your resume.</p>
            <div className="mt-3"><Grid>
              <Field label="Date of birth"><Input type="date" value={p.dob} onChange={(v) => setP("dob", v)} /></Field>
              <Field label="Gender"><Select value={p.gender} onChange={(v) => setP("gender", v)} options={GENDERS} placeholder="Select" /></Field>
              <Field label="Marital status"><Select value={p.maritalStatus} onChange={(v) => setP("maritalStatus", v)} options={MARITAL} placeholder="Select" /></Field>
              <Field label="Nationality"><Input value={p.nationality} onChange={(v) => setP("nationality", v)} placeholder="Indian" /></Field>
              <Field label="Father's name" className="sm:col-span-2"><Input value={p.fatherName} onChange={(v) => setP("fatherName", v)} /></Field>
            </Grid></div>
          </details>
        </>
      ), "bg-orange-500")}

      {acc("summary", "Career Objective / Professional Summary", null, (
        <>
          <RichTextEditor value={data.summary} onChange={(v) => set({ summary: v })} minHeight={110}
            placeholder="2–3 sentences: who you are, what you are good at, and the role you want." />
          <p className="text-[11px] text-slate-400">Tip: freshers can write a career objective; experienced candidates, a summary of achievements.</p>
        </>
      ), "bg-sky-500")}

      {acc("education", "Educational Qualifications", data.education.length, (
        <EntryList
          items={data.education} onChange={(education) => set({ education })} make={emptyEntry.education} addLabel="Add education"
          title={(e) => [e.degree, e.institution].filter(Boolean).join(" — ")}
          renderBody={(e, up) => (
            <>
              <Grid>
                <Field label="Level"><Select value={e.level} onChange={(v) => up({ level: v })} options={EDUCATION_LEVELS} /></Field>
                <Field label="Degree / course"><Input list="rf-degrees" value={e.degree} onChange={(v) => up({ degree: v })} placeholder="B.Tech." /></Field>
                <Field label="Branch / specialization"><Input value={e.field} onChange={(v) => up({ field: v })} placeholder="Computer Science" /></Field>
                <Field label="College / school"><Input value={e.institution} onChange={(v) => up({ institution: v })} /></Field>
                <Field label="Board / university"><Input value={e.board} onChange={(v) => up({ board: v })} placeholder="JNTU / CBSE" /></Field>
                <Field label="Grade / percentage"><Input value={e.grade} onChange={(v) => up({ grade: v })} placeholder="8.6 CGPA / 82%" /></Field>
                <Field label="Start year"><Input value={e.startYear} onChange={(v) => up({ startYear: v })} placeholder="2020" maxLength={20} /></Field>
                <Field label="End year"><Input value={e.endYear} onChange={(v) => up({ endYear: v })} placeholder="2024 or Present" maxLength={20} /></Field>
              </Grid>
              <Field label="Details (optional)"><RichTextEditor value={e.description} onChange={(v) => up({ description: v })} minHeight={60} placeholder="Relevant coursework, honours…" /></Field>
            </>
          )}
        />
      ), "bg-indigo-500")}

      {acc("experience", "Work Experience", data.experience.length, (
        <EntryList
          items={data.experience} onChange={(experience) => set({ experience })} make={emptyEntry.experience} addLabel="Add work experience"
          title={(e) => [e.title, e.company].filter(Boolean).join(" at ")}
          renderBody={(e, up) => (
            <>
              <Grid>
                <Field label="Job title"><Input value={e.title} onChange={(v) => up({ title: v })} /></Field>
                <Field label="Company"><Input value={e.company} onChange={(v) => up({ company: v })} /></Field>
                <Field label="Location"><Input value={e.location} onChange={(v) => up({ location: v })} /></Field>
                <div />
                <Field label="Start date"><Input type="month" value={e.startDate} onChange={(v) => up({ startDate: v })} /></Field>
                <Field label="End date"><Input type="month" value={e.endDate} disabled={e.current} onChange={(v) => up({ endDate: v })} /></Field>
              </Grid>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={!!e.current} onChange={(ev) => up({ current: ev.target.checked })} className="h-4 w-4 rounded border-slate-300 text-orange-500" />
                I currently work here
              </label>
              <Field label="What you did"><RichTextEditor value={e.description} onChange={(v) => up({ description: v })} bulletsHint="Use bullets · start with action verbs · add numbers"
                placeholder="• Managed a team of 5…&#10;• Increased sales by 20%…" /></Field>
            </>
          )}
        />
      ), "bg-emerald-500")}

      {acc("internships", "Internships", data.internships.length, (
        <EntryList
          items={data.internships} onChange={(internships) => set({ internships })} make={emptyEntry.internships} addLabel="Add internship"
          title={(e) => [e.title, e.company].filter(Boolean).join(" at ")}
          renderBody={(e, up) => (
            <>
              <Grid>
                <Field label="Role"><Input value={e.title} onChange={(v) => up({ title: v })} /></Field>
                <Field label="Company / organisation"><Input value={e.company} onChange={(v) => up({ company: v })} /></Field>
                <Field label="Location"><Input value={e.location} onChange={(v) => up({ location: v })} /></Field>
                <div />
                <Field label="Start date"><Input type="month" value={e.startDate} onChange={(v) => up({ startDate: v })} /></Field>
                <Field label="End date"><Input type="month" value={e.endDate} onChange={(v) => up({ endDate: v })} /></Field>
              </Grid>
              <Field label="What you did"><RichTextEditor value={e.description} onChange={(v) => up({ description: v })} minHeight={70} /></Field>
            </>
          )}
        />
      ), "bg-teal-500")}

      {acc("projects", "Projects", data.projects.length, (
        <EntryList
          items={data.projects} onChange={(projects) => set({ projects })} make={emptyEntry.projects} addLabel="Add project"
          title={(e) => e.name}
          renderBody={(e, up) => (
            <>
              <Grid>
                <Field label="Project name"><Input value={e.name} onChange={(v) => up({ name: v })} /></Field>
                <Field label="Your role"><Input value={e.role} onChange={(v) => up({ role: v })} placeholder="Team lead" /></Field>
                <Field label="Technologies used"><Input value={e.techStack} onChange={(v) => up({ techStack: v })} placeholder="React, Node.js" /></Field>
                <Field label="Link (optional)"><Input value={e.link} onChange={(v) => up({ link: v })} placeholder="github.com/you/project" /></Field>
                <Field label="Start"><Input type="month" value={e.startDate} onChange={(v) => up({ startDate: v })} /></Field>
                <Field label="End"><Input type="month" value={e.endDate} onChange={(v) => up({ endDate: v })} /></Field>
              </Grid>
              <Field label="Description"><RichTextEditor value={e.description} onChange={(v) => up({ description: v })} minHeight={70} /></Field>
            </>
          )}
        />
      ), "bg-violet-500")}

      {acc("skills", "Technical Skills", data.skills.reduce((n, g) => n + g.items.length, 0), (
        <>
          <EntryList
            items={data.skills} onChange={(skills) => set({ skills })} make={emptyEntry.skills} addLabel="Add skill group"
            title={(g) => g.category ? `${g.category} (${g.items.length})` : g.items.slice(0, 3).join(", ")}
            hint="Group skills (e.g. Languages, Tools, Soft skills) or keep one group."
            renderBody={(g, up) => (
              <>
                <Field label="Group name (optional)"><Input value={g.category} onChange={(v) => up({ category: v })} placeholder="Languages" maxLength={80} /></Field>
                <Field label="Skills" hint="Press Enter or comma after each skill"><ChipInput items={g.items} onChange={(items) => up({ items })} /></Field>
                {suggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-400">Quick add:</span>
                    {suggestions.map((s) => (
                      <button key={s} type="button" onClick={() => up({ items: [...g.items, s] })} className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 hover:border-orange-300 hover:bg-orange-50">+ {s}</button>
                    ))}
                    <button type="button" onClick={() => setSkillMore((v) => !v)} className="text-[11px] font-bold text-orange-600">{skillMore ? "less" : "more"}</button>
                  </div>
                )}
              </>
            )}
          />
        </>
      ), "bg-pink-500")}

      {acc("certifications", "Certifications", data.certifications.length, (
        <EntryList
          items={data.certifications} onChange={(certifications) => set({ certifications })} make={emptyEntry.certifications} addLabel="Add certification"
          title={(c) => c.name}
          renderBody={(c, up) => (
            <Grid>
              <Field label="Certificate name" className="sm:col-span-2"><Input value={c.name} onChange={(v) => up({ name: v })} /></Field>
              <Field label="Issued by"><Input value={c.issuer} onChange={(v) => up({ issuer: v })} /></Field>
              <Field label="Date"><Input type="month" value={c.date} onChange={(v) => up({ date: v })} /></Field>
              <Field label="Credential link (optional)" className="sm:col-span-2"><Input value={c.credentialUrl} onChange={(v) => up({ credentialUrl: v })} /></Field>
            </Grid>
          )}
        />
      ), "bg-amber-500")}

      {acc("achievements", "Achievements", data.achievements.length, (
        <EntryList
          items={data.achievements} onChange={(achievements) => set({ achievements })} make={emptyEntry.achievements} addLabel="Add achievement"
          title={(a) => a.title}
          renderBody={(a, up) => (
            <>
              <Grid>
                <Field label="Achievement / award"><Input value={a.title} onChange={(v) => up({ title: v })} /></Field>
                <Field label="Date"><Input type="month" value={a.date} onChange={(v) => up({ date: v })} /></Field>
              </Grid>
              <Field label="Details (optional)"><RichTextEditor value={a.description} onChange={(v) => up({ description: v })} minHeight={50} /></Field>
            </>
          )}
        />
      ), "bg-yellow-500")}

      {acc("languages", "Languages Known", data.languages.length, (
        <EntryList
          items={data.languages} onChange={(languages) => set({ languages })} make={emptyEntry.languages} addLabel="Add language"
          title={(l) => (l.name ? `${l.name}${l.proficiency ? ` — ${l.proficiency}` : ""}` : "")}
          renderBody={(l, up) => (
            <Grid>
              <Field label="Language"><Input value={l.name} onChange={(v) => up({ name: v })} placeholder="Telugu" /></Field>
              <Field label="Proficiency"><Select value={l.proficiency} onChange={(v) => up({ proficiency: v })} options={PROFICIENCY} placeholder="Select" /></Field>
            </Grid>
          )}
        />
      ), "bg-cyan-500")}

      {acc("custom", "Custom Sections", data.custom.length, (
        <EntryList
          items={data.custom} onChange={(custom) => set({ custom })} make={emptyEntry.custom} addLabel="Add custom section"
          hint="Add anything else — Hobbies, Volunteering, Publications, References, Declaration…"
          title={(c) => c.title}
          renderBody={(c, up) => (
            <>
              <Field label="Section heading"><Input value={c.title} onChange={(v) => up({ title: v })} maxLength={80} /></Field>
              <Field label="Content"><RichTextEditor value={c.content} onChange={(v) => up({ content: v })} minHeight={80} /></Field>
            </>
          )}
        />
      ), "bg-slate-500")}
    </div>
  );
}

