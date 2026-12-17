"use client";

import { useEffect, useRef } from "react";
import DOMPurify from "dompurify";

const ALLOWED = { ALLOWED_TAGS: ["b", "strong", "i", "em", "u", "ul", "ol", "li", "p", "br"], ALLOWED_ATTR: [] };

const TOOLS = [
  { cmd: "bold", label: "B", title: "Bold (Ctrl+B)", cls: "font-black" },
  { cmd: "italic", label: "I", title: "Italic (Ctrl+I)", cls: "italic" },
  { cmd: "underline", label: "U", title: "Underline (Ctrl+U)", cls: "underline" },
  { cmd: "insertUnorderedList", label: "• List", title: "Bullet list" },
  { cmd: "insertOrderedList", label: "1. List", title: "Numbered list" },
  { cmd: "removeFormat", label: "Clear", title: "Remove formatting" },
];

/**
 * Small rich-text box for resume descriptions: bold / italic / underline / bullets / numbering.
 * Output is sanitised HTML limited to those tags. Pasted text comes in as plain text so
 * stray fonts and colours from Word / websites never leak into the resume.
 */
export default function RichTextEditor({ value, onChange, placeholder = "Write here…", minHeight = 90, bulletsHint }) {
  const ref = useRef(null);
  const last = useRef(null); // last HTML we emitted — lets us tell outside changes from our own typing

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const incoming = value || "";
    if (incoming !== last.current && el.innerHTML !== incoming) {
      el.innerHTML = DOMPurify.sanitize(incoming, ALLOWED);
    }
    last.current = incoming;
  }, [value]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    let html = DOMPurify.sanitize(el.innerHTML, ALLOWED);
    if (!html.replace(/<[^>]*>/g, "").trim()) html = "";
    last.current = html;
    onChange(html);
  };

  const run = (cmd) => {
    ref.current?.focus();
    document.execCommand("defaultParagraphSeparator", false, "p");
    document.execCommand(cmd, false, null);
    emit();
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100 transition-all">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 px-2 py-1.5">
        {TOOLS.map((t) => (
          <button
            key={t.cmd}
            type="button"
            title={t.title}
            // mousedown (not click) so the editor keeps its text selection
            onMouseDown={(e) => { e.preventDefault(); run(t.cmd); }}
            className={`min-w-7 rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-orange-50 hover:text-orange-600 ${t.cls || "font-semibold"}`}
          >
            {t.label}
          </button>
        ))}
        {bulletsHint && <span className="ml-auto hidden text-[10px] text-slate-400 sm:inline">{bulletsHint}</span>}
      </div>
      <div
        ref={ref}
        className="rv-editor px-3 py-2 text-sm leading-relaxed text-slate-800"
        style={{ minHeight }}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder}
        onInput={emit}
        onBlur={emit}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
      />
    </div>
  );
}
