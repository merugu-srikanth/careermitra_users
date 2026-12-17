"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import {
  FONTS, lookFor, normalizeSettings, resolveOrder, sectionHasContent, sectionTitle, isCustomId,
  dateRange, formatMonth, formatDob, moveSection,
} from "@/utils/resume/constants";

/** A4 at 96 dpi. Everything inside is laid out at this size, then scaled by the parent. */
export const PAGE_W = 794;
export const PAGE_H = 1123;
const MM = 3.7795;

const INK = "#1f2937";
const MUTED = "#6b7280";

const clean = (html) =>
  typeof window === "undefined"
    ? ""
    : DOMPurify.sanitize(String(html || ""), { ALLOWED_TAGS: ["b", "strong", "i", "em", "u", "ul", "ol", "li", "p", "br"], ALLOWED_ATTR: [] });

const url = (v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`);

function Rich({ html }) {
  if (!String(html || "").replace(/<[^>]*>/g, "").trim()) return null;
  return <div className="rv-rich" dangerouslySetInnerHTML={{ __html: clean(html) }} />;
}

function Row({ left, right, rightColor }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "0.8em", alignItems: "baseline" }}>
      <div style={{ minWidth: 0 }}>{left}</div>
      {right ? <div style={{ whiteSpace: "nowrap", fontSize: "0.9em", color: rightColor || MUTED, flexShrink: 0 }}>{right}</div> : null}
    </div>
  );
}

/** One section's content. `tone` is "dark" when drawn on the accent-coloured sidebar. */
function SectionBody({ id, data, look, accent, inSide }) {
  const onAccent = inSide && look.tone === "accent";
  const sub = onAccent ? "rgba(255,255,255,.85)" : MUTED;
  const wrap = { breakInside: "avoid", marginBottom: "0.7em" };

  if (id === "summary") return <Rich html={data.summary} />;

  if (isCustomId(id)) {
    const c = (data.custom || []).find((x) => `custom:${x.id}` === id);
    return <Rich html={c?.content} />;
  }

  if (id === "education") {
    return (data.education || []).filter((e) => e.degree || e.institution || e.field).map((e) => (
      <div key={e.id} style={wrap}>
        <Row
          left={<b>{[e.degree, e.field].filter(Boolean).join(" — ")}</b>}
          right={[e.startYear, e.endYear].filter(Boolean).join(" – ")}
        />
        <div style={{ color: sub, fontSize: "0.95em" }}>
          {[e.institution, e.board, e.grade].filter(Boolean).join("  •  ")}
        </div>
        <Rich html={e.description} />
      </div>
    ));
  }

  if (id === "experience" || id === "internships") {
    return (data[id] || []).filter((e) => e.title || e.company).map((e) => (
      <div key={e.id} style={wrap}>
        <Row left={<b>{e.title}</b>} right={dateRange(e.startDate, e.endDate, e.current)} />
        <div style={{ color: sub, fontSize: "0.95em", fontStyle: "italic" }}>{[e.company, e.location].filter(Boolean).join(", ")}</div>
        <Rich html={e.description} />
      </div>
    ));
  }

  if (id === "projects") {
    return (data.projects || []).filter((e) => e.name || e.techStack).map((e) => (
      <div key={e.id} style={wrap}>
        <Row
          left={<><b>{e.name}</b>{e.role ? <span style={{ color: sub }}> — {e.role}</span> : null}</>}
          right={dateRange(e.startDate, e.endDate, false)}
        />
        {e.techStack ? <div style={{ color: sub, fontSize: "0.92em" }}><i>Tech:</i> {e.techStack}</div> : null}
        {e.link ? <div style={{ fontSize: "0.9em" }}><a href={url(e.link)} style={{ color: accent }}>{e.link}</a></div> : null}
        <Rich html={e.description} />
      </div>
    ));
  }

  if (id === "skills") {
    const groups = (data.skills || []).filter((g) => (g.items || []).length);
    const chips = inSide || look.layout === "sidebar";
    return groups.map((g) => (
      <div key={g.id} style={{ ...wrap, marginBottom: "0.55em" }}>
        {g.category ? <div style={{ fontWeight: 700, fontSize: "0.95em", marginBottom: chips ? "0.2em" : 0, display: chips ? "block" : "inline" }}>{g.category}{chips ? "" : ": "}</div> : null}
        {chips ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3em" }}>
            {g.items.map((s) => (
              <span key={s} style={{
                fontSize: "0.88em", padding: "0.1em 0.55em", borderRadius: 999,
                background: onAccent ? "rgba(255,255,255,.18)" : `${accent}1a`, color: onAccent ? "#fff" : INK,
                border: onAccent ? "none" : `1px solid ${accent}40`,
              }}>{s}</span>
            ))}
          </div>
        ) : <span>{g.items.join(", ")}</span>}
      </div>
    ));
  }

  if (id === "certifications") {
    return (data.certifications || []).filter((c) => c.name).map((c) => (
      <div key={c.id} style={wrap}>
        <Row left={<b>{c.name}</b>} right={formatMonth(c.date)} rightColor={sub} />
        <div style={{ color: sub, fontSize: "0.92em" }}>{c.issuer}</div>
        {c.credentialUrl ? <div style={{ fontSize: "0.88em" }}><a href={url(c.credentialUrl)} style={{ color: onAccent ? "#fff" : accent }}>{c.credentialUrl}</a></div> : null}
        <Rich html={c.description} />
      </div>
    ));
  }

  if (id === "achievements") {
    return (data.achievements || []).filter((a) => a.title).map((a) => (
      <div key={a.id} style={wrap}>
        <Row left={<b>{a.title}</b>} right={formatMonth(a.date)} rightColor={sub} />
        <Rich html={a.description} />
      </div>
    ));
  }

  if (id === "languages") {
    const langs = (data.languages || []).filter((l) => l.name);
    if (inSide || look.layout === "sidebar") {
      return langs.map((l) => (
        <div key={l.id} style={{ display: "flex", justifyContent: "space-between", gap: 6, marginBottom: "0.25em", breakInside: "avoid" }}>
          <span>{l.name}</span><span style={{ color: sub, fontSize: "0.9em" }}>{l.proficiency}</span>
        </div>
      ));
    }
    return <div>{langs.map((l) => `${l.name}${l.proficiency ? ` (${l.proficiency})` : ""}`).join("   •   ")}</div>;
  }
  return null;
}

function SectionTitle({ text, look, accent, settings, inSide }) {
  const upper = settings.uppercaseTitles ? "uppercase" : "none";
  const onAccent = inSide && look.tone === "accent";
  const base = { margin: "0 0 0.45em", fontWeight: 700, textTransform: upper, letterSpacing: settings.uppercaseTitles ? "0.06em" : 0, fontSize: "1em", lineHeight: 1.25, breakAfter: "avoid" };

  if (onAccent) return <div style={{ ...base, color: "#fff", borderBottom: "1px solid rgba(255,255,255,.45)", paddingBottom: 3 }}>{text}</div>;

  switch (look.title) {
    case "rule":     return <div style={{ ...base, color: INK, borderBottom: "1px solid #374151", paddingBottom: 2 }}>{text}</div>;
    case "caps":     return <div style={{ ...base, color: INK, letterSpacing: "0.2em", fontSize: "0.88em", fontWeight: 600 }}>{text}</div>;
    case "bar":      return <div style={{ ...base, color: accent, borderLeft: `4px solid ${accent}`, background: `${accent}14`, padding: "0.2em 0.6em" }}>{text}</div>;
    case "pill":     return <div style={{ ...base }}><span style={{ background: accent, color: "#fff", padding: "0.15em 0.8em", borderRadius: 999, display: "inline-block" }}>{text}</span></div>;
    case "centered": return (
      <div style={{ ...base, display: "flex", alignItems: "center", gap: "0.7em", color: accent }}>
        <span style={{ flex: 1, height: 1, background: `${accent}80` }} />{text}<span style={{ flex: 1, height: 1, background: `${accent}80` }} />
      </div>
    );
    case "mono":     return <div style={{ ...base, color: accent, fontFamily: FONTS.mono.stack, textTransform: "none", letterSpacing: 0 }}>{`## ${settings.uppercaseTitles ? text.toLowerCase() : text}`}</div>;
    default:         return <div style={{ ...base, color: accent, borderBottom: `2px solid ${accent}`, paddingBottom: 2 }}>{text}</div>; // underline
  }
}

function contactItems(p) {
  const place = [p.city, p.state].filter(Boolean).join(", ");
  return [
    p.email && { k: "Email", v: p.email, href: `mailto:${p.email}` },
    p.phone && { k: "Phone", v: p.phone, href: `tel:${String(p.phone).replace(/\s/g, "")}` },
    (p.address || place) && { k: "Location", v: [p.address, place].filter(Boolean).join(", ") },
    p.linkedin && { k: "LinkedIn", v: p.linkedin, href: url(p.linkedin) },
    p.github && { k: "GitHub", v: p.github, href: url(p.github) },
    p.website && { k: "Website", v: p.website, href: url(p.website) },
  ].filter(Boolean);
}

function personalDetails(p) {
  return [
    p.dob && { k: "Date of Birth", v: formatDob(p.dob) },
    p.gender && { k: "Gender", v: p.gender },
    p.maritalStatus && { k: "Marital Status", v: p.maritalStatus },
    p.nationality && { k: "Nationality", v: p.nationality },
    p.fatherName && { k: "Father's Name", v: p.fatherName },
  ].filter(Boolean);
}

/**
 * The resume itself — one component draws every template.
 *
 * editable   shows the drag handles. A section can be dragged above / below another
 *            one, and (in two-column templates) into the other column.
 * onSettingsChange({ order, side, hidden })  called with the new arrangement.
 * onSectionClick(id)  asks the editor to jump to that section's form.
 */
export default function ResumePreview({ data, settings: rawSettings, templateKey, editable = false, onSettingsChange, onSectionClick, template }) {
  const settings = useMemo(() => normalizeSettings(rawSettings, template), [rawSettings, template]);
  const look = lookFor(templateKey);
  const accent = settings.accent;
  const p = data.personal || {};
  const paperRef = useRef(null);
  const [pages, setPages] = useState(1);
  const dragId = useRef(null);
  const [drop, setDrop] = useState(null); // { id, pos } | { column }

  const order = useMemo(() => resolveOrder(settings, data), [settings, data]);
  const visible = order.filter((id) => !settings.hidden.includes(id) && sectionHasContent(id, data));
  const sideSet = new Set(look.layout === "sidebar" ? settings.side : []);
  const mainIds = visible.filter((id) => !sideSet.has(id));
  const sideIds = visible.filter((id) => sideSet.has(id));

  useEffect(() => {
    if (!paperRef.current || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setPages(Math.max(1, Math.ceil(paperRef.current.offsetHeight / PAGE_H - 0.01))));
    ro.observe(paperRef.current);
    return () => ro.disconnect();
  }, []);

  const fs = 13.5 * settings.fontScale * look.scale;
  const pad = Math.round(settings.margin * MM * (look.tight ? 0.85 : 1));
  const gap = look.tight ? "0.7em" : "1.05em";

  const commit = (move) => onSettingsChange && onSettingsChange(move);

  const handleDrop = (e, targetId, column) => {
    e.preventDefault();
    e.stopPropagation();
    const from = dragId.current;
    dragId.current = null;
    const d = drop;
    setDrop(null);
    if (!from || from === targetId) return;
    const next = moveSection(
      { order, side: settings.side }, from, targetId, d?.pos || "before",
      column || (targetId && sideSet.has(targetId) ? "side" : "main"), look.layout
    );
    commit(next);
  };

  const renderSection = (id, inSide) => {
    const title = sectionTitle(id, settings, data);
    const isTarget = drop?.id === id;
    return (
      <section
        key={id}
        data-section={id}
        className={editable ? "rv-section rv-editable" : "rv-section"}
        draggable={editable}
        onDragStart={editable ? (e) => { dragId.current = id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); } : undefined}
        onDragOver={editable ? (e) => {
          if (!dragId.current) return;
          e.preventDefault(); e.stopPropagation();
          const r = e.currentTarget.getBoundingClientRect();
          const pos = e.clientY - r.top > r.height / 2 ? "after" : "before";
          if (drop?.id !== id || drop?.pos !== pos) setDrop({ id, pos });
        } : undefined}
        onDrop={editable ? (e) => handleDrop(e, id, inSide ? "side" : "main") : undefined}
        onDragEnd={editable ? () => { dragId.current = null; setDrop(null); } : undefined}
        style={{
          marginBottom: gap, position: "relative",
          boxShadow: isTarget ? (drop.pos === "before" ? `0 -3px 0 0 ${accent}` : `0 3px 0 0 ${accent}`) : undefined,
        }}
      >
        {editable && (
          <div className="rv-ui rv-tools" contentEditable={false}>
            <span className="rv-grip" title="Drag to move this section">⠿ Drag</span>
            {onSectionClick && <button type="button" onClick={() => onSectionClick(id)} title="Edit this section">Edit</button>}
            <button type="button" onClick={() => commit({ hidden: [...settings.hidden, id] })} title="Hide this section">Hide</button>
          </div>
        )}
        <SectionTitle text={title} look={look} accent={accent} settings={settings} inSide={inSide} />
        <SectionBody id={id} data={data} look={look} accent={accent} inSide={inSide} />
      </section>
    );
  };

  // Dropping on empty column space (not on a section) appends to that column.
  const overColumn = (e, column) => { if (dragId.current) { e.preventDefault(); if (drop?.column !== column || drop?.id) setDrop({ column }); } };

  // ── Header (name / headline / contact) ──────────────────────────────────────
  const contacts = contactItems(p);
  const details = personalDetails(p);
  const center = look.header === "center";
  const band = look.header === "band";

  const nameBlock = (
    <div style={{ textAlign: center ? "center" : "left" }}>
      <div style={{ fontSize: "2.15em", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.01em", color: band ? "#fff" : look.title === "mono" ? accent : INK }}>
        {p.fullName || (editable ? "Your Name" : "")}
      </div>
      {p.headline ? <div style={{ fontSize: "1.1em", marginTop: "0.2em", color: band ? "rgba(255,255,255,.9)" : accent, fontWeight: 600 }}>{p.headline}</div> : null}
    </div>
  );

  const contactLine = (color) => (
    <div style={{ marginTop: "0.55em", fontSize: "0.92em", color, display: "flex", flexWrap: "wrap", gap: "0.15em 1em", justifyContent: center ? "center" : "flex-start" }}>
      {contacts.map((c) => (
        c.href ? <a key={c.k} href={c.href} style={{ color: "inherit", textDecoration: "none" }}>{c.v}</a> : <span key={c.k}>{c.v}</span>
      ))}
    </div>
  );
  const detailsLine = (color) => details.length ? (
    <div style={{ marginTop: "0.3em", fontSize: "0.88em", color, display: "flex", flexWrap: "wrap", gap: "0.1em 1em", justifyContent: center ? "center" : "flex-start" }}>
      {details.map((d) => <span key={d.k}><b style={{ fontWeight: 600 }}>{d.k}:</b> {d.v}</span>)}
    </div>
  ) : null;

  const sideContact = (onAccent) => {
    const col = onAccent ? "#fff" : INK;
    const sub = onAccent ? "rgba(255,255,255,.75)" : MUTED;
    return (
      <div style={{ marginBottom: gap }}>
        <SectionTitle text="Contact" look={look} accent={accent} settings={settings} inSide />
        {[...contacts, ...details].map((c) => (
          <div key={c.k} style={{ marginBottom: "0.45em", wordBreak: "break-word", breakInside: "avoid" }}>
            <div style={{ fontSize: "0.72em", textTransform: "uppercase", letterSpacing: "0.1em", color: sub }}>{c.k}</div>
            {c.href ? <a href={c.href} style={{ color: col, textDecoration: "none" }}>{c.v}</a> : <span style={{ color: col }}>{c.v}</span>}
          </div>
        ))}
      </div>
    );
  };

  const sidebarBg = look.tone === "accent" ? accent : `${accent}12`;
  const sidebarColor = look.tone === "accent" ? "#fff" : INK;
  const sidebarLeft = look.side === "left";

  const paperStyle = {
    width: PAGE_W, minHeight: PAGE_H, background: "#fff", color: INK, position: "relative",
    fontFamily: (FONTS[settings.font] || FONTS.inter).stack, fontSize: fs, lineHeight: settings.lineHeight,
    boxSizing: "border-box", overflowWrap: "anywhere",
    padding: look.layout === "sidebar" ? 0 : pad,
  };

  return (
    <div className="rv-paper-wrap">
      <div ref={paperRef} className="rv-paper" style={paperStyle}>
        {look.layout === "sidebar" ? (
          <div style={{ display: "flex", flexDirection: sidebarLeft ? "row" : "row-reverse", minHeight: PAGE_H, alignItems: "stretch" }}>
            <aside
              className="rv-col" onDragOver={editable ? (e) => overColumn(e, "side") : undefined} onDrop={editable ? (e) => handleDrop(e, null, "side") : undefined}
              style={{ width: "32%", flexShrink: 0, background: sidebarBg, color: sidebarColor, padding: pad, boxSizing: "border-box",
                outline: drop?.column === "side" ? `2px dashed ${accent}` : undefined, outlineOffset: -4 }}
            >
              {(contacts.length > 0 || details.length > 0) && sideContact(look.tone === "accent")}
              {sideIds.map((id) => renderSection(id, true))}
              {editable && sideIds.length === 0 && <div className="rv-ui rv-empty-col">Drop a section here</div>}
            </aside>
            <main
              className="rv-col" onDragOver={editable ? (e) => overColumn(e, "main") : undefined} onDrop={editable ? (e) => handleDrop(e, null, "main") : undefined}
              style={{ flex: 1, minWidth: 0, padding: pad, boxSizing: "border-box",
                outline: drop?.column === "main" ? `2px dashed ${accent}` : undefined, outlineOffset: -4 }}
            >
              <div style={{ marginBottom: "1.2em" }}>{nameBlock}</div>
              {mainIds.map((id) => renderSection(id, false))}
              {editable && mainIds.length === 0 && <div className="rv-ui rv-empty-col">Drop a section here</div>}
            </main>
          </div>
        ) : (
          <div onDragOver={editable ? (e) => overColumn(e, "main") : undefined} onDrop={editable ? (e) => handleDrop(e, null, "main") : undefined}>
            <div style={band ? { background: accent, margin: `-${pad}px -${pad}px 1.3em`, padding: `${Math.round(pad * 0.9)}px ${pad}px`, color: "#fff" } : { marginBottom: "1.2em", borderBottom: look.title === "mono" ? `2px solid ${accent}` : undefined, paddingBottom: look.title === "mono" ? "0.6em" : 0 }}>
              {nameBlock}
              {contactLine(band ? "rgba(255,255,255,.92)" : MUTED)}
              {detailsLine(band ? "rgba(255,255,255,.85)" : MUTED)}
            </div>
            {mainIds.map((id) => renderSection(id, false))}
          </div>
        )}

        {editable && Array.from({ length: pages - 1 }, (_, i) => (
          <div key={i} className="rv-ui rv-pagebreak" style={{ top: PAGE_H * (i + 1) }}>
            <span>Page {i + 2} starts here (approx.)</span>
          </div>
        ))}
      </div>
    </div>
  );
}
