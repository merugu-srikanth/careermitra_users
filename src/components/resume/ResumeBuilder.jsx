"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { API_BASE_URL } from "@/utils/api";
import { resumeApi, errorText } from "@/utils/resume/api";
import useMounted from "@/utils/resume/useMounted";
import { scrollWithin } from "@/utils/resume/dom";
import {
  normalizeData, normalizeSettings, resolveOrder, sectionHasContent, sectionTitle,
} from "@/utils/resume/constants";
import { scoreResume, resumeToText } from "@/utils/resume/score";
import ResumePreview, { PAGE_W } from "./ResumePreview";
import ResumeForm from "./ResumeForm";
import TemplateGallery from "./TemplateGallery";
import { DesignPanel, SectionsPanel, ScorePanel } from "./ResumePanels";
import SyncProfileDialog from "./SyncProfileDialog";
import ConfirmDelete from "./ConfirmDelete";

const TABS = [
  { id: "content", label: "Content" },
  { id: "sections", label: "Sections" },
  { id: "design", label: "Design" },
  { id: "score", label: "Score" },
];

const ZOOMS = [0.5, 0.65, 0.8, 1, 1.25];

const Btn = ({ children, className = "", ...p }) => (
  <button type="button" {...p} className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all disabled:opacity-40 ${className}`}>{children}</button>
);

function Builder({ id }) {
  const { token } = useAuth();
  const router = useRouter();

  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [errorMsg, setErrorMsg] = useState("");
  const [templates, setTemplates] = useState([]);
  const [doc, setDoc] = useState(null); // { title, templateKey, data, settings }
  const [meta, setMeta] = useState({ status: "draft", completion: 0 });
  const [saveState, setSaveState] = useState("saved"); // saved | saving | unsaved | error
  const [savedAt, setSavedAt] = useState(null);
  const [tab, setTab] = useState("content");
  const [view, setView] = useState("edit"); // mobile: edit | preview
  const [openId, setOpenId] = useState("personal");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [zoom, setZoom] = useState("fit");
  const [restore, setRestore] = useState(null);
  const mounted = useMounted();
  const [canUndo, setCanUndo] = useState({ undo: false, redo: false });

  const docRef = useRef(null);
  const hist = useRef({ past: [], future: [] });
  const lastPush = useRef(0);
  const dirty = useRef(false);
  const saving = useRef(false);
  const timer = useRef(null);
  const flushRef = useRef(() => {}); // lets flush() schedule itself again without referring to its own name


  /* ───────────── load ───────────── */
  // While the builder is open the page behind it must not scroll.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.scrollTo(0, 0);
    return () => { document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    if (!token) return;
    let live = true;
    (async () => {
      try {
        const [tpls, r] = await Promise.all([resumeApi.templates(), resumeApi.get(token, id)]);
        if (!live) return;
        const tpl = tpls.find((t) => t.key === r.template_key);
        const loaded = { title: r.title, templateKey: r.template_key, data: normalizeData(r.data), settings: normalizeSettings(r.settings, tpl) };
        docRef.current = loaded;
        setTemplates(tpls);
        setDoc(loaded);
        setMeta({ status: r.status, completion: r.completion });
        setSavedAt(new Date(r.updated_at));
        setStatus("ready");

        // Changes typed on this device that never reached the server (closed tab, lost connection)?
        try {
          const raw = localStorage.getItem(`rv-backup:${id}`);
          const b = raw ? JSON.parse(raw) : null;
          if (b && b.ts > new Date(r.updated_at).getTime() + 1500 && JSON.stringify(b.data) !== JSON.stringify(loaded.data)) setRestore(b);
        } catch { /* ignore a corrupt backup */ }
      } catch (e) {
        if (!live) return;
        setErrorMsg(e?.response?.status === 404 ? "We couldn't find this resume. It may have been deleted." : errorText(e));
        setStatus("error");
      }
    })();
    return () => { live = false; };
  }, [token, id]);

  /* ───────────── autosave ───────────── */
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (saving.current || !dirty.current || !docRef.current) return;
    saving.current = true;
    dirty.current = false;
    setSaveState("saving");
    const d = docRef.current;
    try {
      const r = await resumeApi.save(token, id, { title: d.title, templateKey: d.templateKey, data: d.data, settings: d.settings });
      setSavedAt(new Date());
      setMeta((m) => ({ ...m, completion: r.completion, status: r.status }));
      if (dirty.current) { setSaveState("unsaved"); timer.current = setTimeout(() => flushRef.current(), 300); }
      else { setSaveState("saved"); try { localStorage.removeItem(`rv-backup:${id}`); } catch { /* storage full / blocked */ } }
    } catch {
      dirty.current = true;
      setSaveState("error");
      timer.current = setTimeout(() => flushRef.current(), 6000);
    } finally {
      saving.current = false;
    }
  }, [token, id]);
  useEffect(() => { flushRef.current = flush; }, [flush]);

  const syncHistory = () => setCanUndo({ undo: hist.current.past.length > 0, redo: hist.current.future.length > 0 });

  const markDirty = useCallback(() => {
    dirty.current = true;
    setSaveState((s) => (s === "saving" ? s : "unsaved"));
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 1200);
    try {
      const d = docRef.current;
      localStorage.setItem(`rv-backup:${id}`, JSON.stringify({ ts: Date.now(), title: d.title, templateKey: d.templateKey, data: d.data, settings: d.settings }));
    } catch { /* ignore */ }
  }, [flush, id]);

  // Save when leaving: tab hidden / closed (keepalive request) or the page is unmounted.
  useEffect(() => {
    const onHide = () => {
      if (!dirty.current || !docRef.current || !token) return;
      const d = docRef.current;
      try {
        fetch(`${API_BASE_URL}/user/resumes/${id}`, {
          method: "PUT", keepalive: true,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ title: d.title, templateKey: d.templateKey, data: d.data, settings: d.settings }),
        });
      } catch { /* the local backup still has it */ }
    };
    const onVis = () => { if (document.visibilityState === "hidden") onHide(); };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVis);
      clearTimeout(timer.current);
      if (dirty.current) flush();
    };
  }, [token, id, flush]);

  /* ───────────── editing + undo / redo ───────────── */
  const change = useCallback((fn) => {
    const prev = docRef.current;
    if (!prev) return;
    const next = fn(prev);
    if (!next || next === prev) return;
    const now = Date.now();
    if (now - lastPush.current > 800) { // typing bursts collapse into a single undo step
      hist.current.past.push(prev);
      if (hist.current.past.length > 100) hist.current.past.shift();
    }
    lastPush.current = now;
    hist.current.future = [];
    docRef.current = next;
    setDoc(next);
    syncHistory();
    markDirty();
  }, [markDirty]);

  const undo = useCallback(() => {
    const h = hist.current;
    if (!h.past.length) return;
    h.future.push(docRef.current);
    docRef.current = h.past.pop();
    lastPush.current = 0;
    setDoc(docRef.current);
    syncHistory();
    markDirty();
  }, [markDirty]);

  const redo = useCallback(() => {
    const h = hist.current;
    if (!h.future.length) return;
    h.past.push(docRef.current);
    docRef.current = h.future.pop();
    lastPush.current = 0;
    setDoc(docRef.current);
    syncHistory();
    markDirty();
  }, [markDirty]);

  useEffect(() => {
    const onKey = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      if (k === "s") { e.preventDefault(); flush(); toast.info("Saved", { autoClose: 1000 }); return; }
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if (typing) return; // let the browser undo text inside fields
      if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flush, undo, redo]);

  const setData = useCallback((fn) => change((d) => ({ ...d, data: fn(d.data) })), [change]);
  const patchSettings = useCallback((patch) => change((d) => ({ ...d, settings: { ...d.settings, ...patch } })), [change]);

  const template = useMemo(() => templates.find((t) => t.key === doc?.templateKey), [templates, doc?.templateKey]);

  const pickTemplate = (t) => {
    change((d) => {
      const prev = templates.find((x) => x.key === d.templateKey);
      const s = { ...d.settings };
      // Keep the user's own colour / font if they changed them; otherwise adopt the new template's.
      if (!prev || String(s.accent).toLowerCase() === String(prev.default_accent).toLowerCase()) s.accent = t.default_accent;
      if (!prev || s.font === prev.default_font) s.font = t.default_font;
      return { ...d, templateKey: t.key, settings: s };
    });
    setPickerOpen(false);
    toast.success(`Switched to ${t.name} — your details are unchanged`, { autoClose: 1800 });
  };

  /* ───────────── derived ───────────── */
  const score = useMemo(() => (doc ? scoreResume(doc.data) : null), [doc]);

  const jumpTo = (sectionId) => {
    const form = sectionId.startsWith("custom:") ? "custom" : sectionId;
    setTab("content"); setView("edit"); setOpenId(form);
    setTimeout(() => scrollWithin(document.getElementById(`rf-${form}`)), 60);
  };

  /* ───────────── preview sizing ───────────── */
  const boxRef = useRef(null);
  const innerRef = useRef(null);
  const [boxW, setBoxW] = useState(600);
  const [innerH, setInnerH] = useState(1123);
  useEffect(() => {
    if (status !== "ready" || typeof ResizeObserver === "undefined") return undefined;
    const a = new ResizeObserver(([e]) => setBoxW(e.contentRect.width));
    const b = new ResizeObserver(([e]) => setInnerH(e.contentRect.height));
    if (boxRef.current) a.observe(boxRef.current);
    if (innerRef.current) b.observe(innerRef.current);
    return () => { a.disconnect(); b.disconnect(); };
  }, [status, view]);
  const fit = Math.min(1.1, Math.max(0.3, (boxW - 40) / PAGE_W));
  const scale = zoom === "fit" ? fit : zoom;

  /* ───────────── actions ───────────── */
  const download = useCallback(() => {
    if (!docRef.current) return;
    const name = `${(docRef.current.data.personal.fullName || "My").trim().replace(/\s+/g, "-")}-Resume`;
    const prevTitle = document.title;
    document.title = name; // becomes the default PDF file name
    document.body.classList.add("rv-printing");
    const done = () => { document.body.classList.remove("rv-printing"); document.title = prevTitle; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    toast.info("In the print window choose “Save as PDF” as the destination.", { autoClose: 4000 });
    setTimeout(() => window.print(), 250);
  }, []);

  // Opened from "Download" on the My Resumes list.
  const autoDownloaded = useRef(false);
  useEffect(() => {
    if (status !== "ready" || autoDownloaded.current) return;
    if (new URLSearchParams(window.location.search).get("download") === "1") {
      autoDownloaded.current = true;
      window.history.replaceState(null, "", window.location.pathname);
      setTimeout(download, 900);
    }
  }, [status, download]);

  const setResumeStatus = async (next) => {
    await flush();
    try {
      await resumeApi.save(token, id, { status: next });
      setMeta((m) => ({ ...m, status: next }));
      return true;
    } catch (e) { toast.error(errorText(e)); return false; }
  };

  const finish = async () => {
    if (await setResumeStatus("completed")) {
      toast.success("Resume saved as completed");
      setSyncOpen(true);
    }
  };

  const copyText = async () => {
    const d = doc;
    const ids = resolveOrder(d.settings, d.data).filter((x) => !d.settings.hidden.includes(x));
    const text = resumeToText(d.data, ids, (x) => sectionTitle(x, d.settings, d.data), (x) => sectionHasContent(x, d.data));
    try { await navigator.clipboard.writeText(text); toast.success("Plain-text resume copied — paste it into any application form"); }
    catch { toast.error("Couldn't copy. Please allow clipboard access."); }
  };

  const duplicate = async () => {
    await flush();
    try {
      const copy = await resumeApi.duplicate(token, id);
      toast.success("Copy created");
      router.push(`/create-resume/${copy.id}`);
    } catch (e) { toast.error(errorText(e)); }
  };

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const remove = () => setDeleteOpen(true);
  const confirmRemove = async () => {
    setDeleteBusy(true);
    dirty.current = false;
    try {
      await resumeApi.remove(token, id);
      try { localStorage.removeItem(`rv-backup:${id}`); } catch { /* ignore */ }
      toast.success("Resume deleted permanently");
      router.push("/user-dashboard?tab=resume");
    } catch (e) { toast.error(errorText(e)); setDeleteBusy(false); setDeleteOpen(false); }
  };

  const runMenu = (action) => {
    setMenuOpen(false);
    if (action === "sync") setSyncOpen(true);
    else if (action === "copy") copyText();
    else if (action === "duplicate") duplicate();
    else if (action === "status") setResumeStatus(meta.status === "completed" ? "draft" : "completed");
    else if (action === "delete") remove();
  };

  const back = async () => { await flush(); router.push("/user-dashboard?tab=resume"); };

  /* ───────────── render ───────────── */
  if (status === "loading") {
    return <div className="mt-20 flex h-[60vh] items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-orange-500" /></div>;
  }
  if (status === "error") {
    return (
      <div className="mt-20 flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-lg font-bold text-slate-800">{errorMsg}</p>
        <Btn onClick={() => router.push("/user-dashboard?tab=resume")} className="bg-orange-500 text-white hover:bg-orange-600">Back to my resumes</Btn>
      </div>
    );
  }

  const stateLabel = { saved: "All changes saved", saving: "Saving…", unsaved: "Unsaved changes…", error: "Couldn't save — retrying" }[saveState];
  const stateColor = { saved: "text-emerald-600", saving: "text-slate-500", unsaved: "text-amber-600", error: "text-rose-600" }[saveState];

  return (
    // Covers the viewport (under the site navbar, which stays on top at z-50) and keeps 96px of
    // room for the navbar + ticker, so the page itself never scrolls — only the form and preview do.
    <div className="fixed inset-0 z-40 bg-slate-100 pt-24">
      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Top bar ── */}
        <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
          <Btn onClick={back} className="border border-slate-200 text-slate-600 hover:bg-slate-50">← My resumes</Btn>
          <input
            value={doc.title} maxLength={120} aria-label="Resume name"
            onChange={(e) => change((d) => ({ ...d, title: e.target.value }))}
            onBlur={() => { if (!doc.title.trim()) change((d) => ({ ...d, title: "My Resume" })); }}
            className="min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1.5 text-sm font-extrabold text-slate-800 hover:border-slate-200 focus:border-orange-400 focus:outline-none sm:max-w-xs"
          />
          <span className={`hidden text-[11px] font-semibold md:inline ${stateColor}`} aria-live="polite">
            {stateLabel}{saveState === "saved" && savedAt ? ` · ${savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <Btn onClick={undo} disabled={!canUndo.undo} title="Undo (Ctrl+Z)" className="border border-slate-200 text-slate-600 hover:bg-slate-50">↶<span className="hidden xl:inline">Undo</span></Btn>
            <Btn onClick={redo} disabled={!canUndo.redo} title="Redo (Ctrl+Y)" className="border border-slate-200 text-slate-600 hover:bg-slate-50">↷<span className="hidden xl:inline">Redo</span></Btn>
            <Btn onClick={download} className="bg-slate-900 text-white hover:bg-slate-700">⬇ <span>Download PDF</span></Btn>
            <Btn onClick={finish} className="bg-orange-500 text-white shadow-sm hover:bg-orange-600">{meta.status === "completed" ? "Save to profile" : "Finish"}</Btn>
            <div className="relative">
              <Btn onClick={() => setMenuOpen((v) => !v)} onBlur={() => setTimeout(() => setMenuOpen(false), 150)} aria-label="More" className="border border-slate-200 text-slate-600 hover:bg-slate-50">⋯</Btn>
              {menuOpen && (
                <div className="absolute right-0 top-full z-40 mt-1 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  {[
                    ["sync", "Save details to my profile…"],
                    ["copy", "Copy as plain text (for ATS forms)"],
                    ["duplicate", "Duplicate this resume"],
                    ["status", meta.status === "completed" ? "Mark as draft" : "Mark as completed"],
                    ["delete", "Delete resume"],
                  ].map(([action, label], i, arr) => (
                    <button key={action} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => runMenu(action)}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 ${i === arr.length - 1 ? "text-rose-600" : "text-slate-700"}`}>{label}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex w-full gap-1 lg:hidden">
            {["edit", "preview"].map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${view === v ? "bg-orange-500 text-white" : "bg-slate-100 text-slate-600"}`}>{v === "edit" ? "✎ Edit" : "👁 Preview"}</button>
            ))}
          </div>
        </header>

        {restore && (
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
            <span className="font-semibold">We found newer changes saved on this device that didn’t reach your account.</span>
            <Btn className="bg-amber-500 text-white hover:bg-amber-600" onClick={() => {
              change(() => ({ title: restore.title, templateKey: restore.templateKey, data: normalizeData(restore.data), settings: normalizeSettings(restore.settings, template) }));
              setRestore(null);
            }}>Restore them</Btn>
            <Btn className="border border-amber-300 hover:bg-amber-100" onClick={() => { try { localStorage.removeItem(`rv-backup:${id}`); } catch { /* ignore */ } setRestore(null); }}>Discard</Btn>
          </div>
        )}

        {/* ── Editor | Preview ── */}
        <div className="flex min-h-0 flex-1">
          <aside className={`${view === "edit" ? "flex" : "hidden"} w-full min-w-0 flex-col border-r border-slate-200 bg-slate-50 lg:flex lg:w-[44%] xl:w-[40%]`}>
            <div className="flex shrink-0 gap-1 border-b border-slate-200 bg-white px-2 pt-2">
              {TABS.map((t) => (
                <button key={t.id} type="button" onClick={() => setTab(t.id)}
                  className={`rounded-t-lg px-3.5 py-2 text-xs font-extrabold transition-colors ${tab === t.id ? "bg-orange-500 text-white" : "text-slate-500 hover:bg-slate-100"}`}>
                  {t.label}{t.id === "score" && score ? <span className={`ml-1.5 rounded-full px-1.5 py-px text-[10px] ${tab === t.id ? "bg-white/25" : "bg-orange-100 text-orange-600"}`}>{score.score}</span> : null}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4" style={{ scrollbarWidth: "thin" }}>
              {tab === "content" && <ResumeForm data={doc.data} onData={setData} openId={openId} onOpen={setOpenId} />}
              {tab === "sections" && <SectionsPanel data={doc.data} settings={doc.settings} templateKey={doc.templateKey} onChange={patchSettings} />}
              {tab === "design" && <DesignPanel settings={doc.settings} onChange={patchSettings} template={template} templateName={template?.name || doc.templateKey} onPickTemplate={() => setPickerOpen(true)} />}
              {tab === "score" && <ScorePanel result={score} onJump={jumpTo} />}
            </div>
          </aside>

          <section className={`${view === "preview" ? "flex" : "hidden"} min-w-0 flex-1 flex-col bg-slate-200/70 lg:flex`}>
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white/80 px-3 py-1.5">
              <Btn onClick={() => setPickerOpen(true)} className="bg-orange-50 text-orange-700 hover:bg-orange-100">▦ {template?.name || "Template"} · Change</Btn>
              <span className="hidden text-[11px] text-slate-500 xl:inline">Tip: drag any section on the resume to move it</span>
              <div className="ml-auto flex items-center gap-1">
                <Btn onClick={() => setZoom("fit")} className={zoom === "fit" ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"}>Fit</Btn>
                {ZOOMS.map((z) => (
                  <Btn key={z} onClick={() => setZoom(z)} className={zoom === z ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"}>{Math.round(z * 100)}%</Btn>
                ))}
              </div>
            </div>
            <div ref={boxRef} className="min-h-0 flex-1 overflow-auto p-5" style={{ scrollbarWidth: "thin" }}>
              <div className="mx-auto shadow-xl ring-1 ring-black/10" style={{ width: PAGE_W * scale, height: innerH * scale }}>
                <div ref={innerRef} style={{ width: PAGE_W, transform: `scale(${scale})`, transformOrigin: "top left" }}>
                  <ResumePreview
                    data={doc.data} settings={doc.settings} templateKey={doc.templateKey} template={template} editable
                    onSettingsChange={patchSettings} onSectionClick={jumpTo}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ── Template picker ── */}
      {pickerOpen && mounted && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Choose a template">
          <div className="flex max-h-full w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <p className="text-lg font-black text-slate-800">Choose a template</p>
                <p className="text-xs text-slate-500">Your resume is shown in each one. Nothing you wrote will be lost.</p>
              </div>
              <Btn onClick={() => setPickerOpen(false)} className="border border-slate-200 text-slate-600 hover:bg-slate-50">✕ Close</Btn>
            </div>
            <div className="overflow-y-auto bg-slate-50 p-4 sm:p-6">
              <TemplateGallery
                templates={templates} selected={doc.templateKey} onSelect={pickTemplate}
                data={doc.data} settings={doc.settings} thumbWidth={190}
              />
            </div>
          </div>
        </div>,
        document.body
      )}

      <ConfirmDelete open={deleteOpen} title={doc?.title} busy={deleteBusy} onConfirm={confirmRemove} onCancel={() => setDeleteOpen(false)} />

      <SyncProfileDialog open={syncOpen} onClose={() => setSyncOpen(false)} token={token} resumeId={id} />

      {/* Print-only copy of the resume — see the print rules in globals.css */}
      {mounted && createPortal(
        <div id="resume-print-root">
          <ResumePreview data={doc.data} settings={doc.settings} templateKey={doc.templateKey} template={template} />
        </div>,
        document.body
      )}
    </div>
  );
}

export default function ResumeBuilder({ id }) {
  return (
    <ProtectedRoute>
      <Builder id={id} />
    </ProtectedRoute>
  );
}
