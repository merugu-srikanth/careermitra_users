"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { resumeApi, errorText } from "@/utils/resume/api";
import { normalizeData, normalizeSettings } from "@/utils/resume/constants";
import { scrollWithin } from "@/utils/resume/dom";
import TemplateGallery, { ResumeThumb } from "./TemplateGallery";
import ConfirmDelete from "./ConfirmDelete";

function timeAgo(iso) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * "Create Resume" page shown inside the student dashboard:
 *   • pick a template (blank, or pre-filled from the user's profile) to start a new resume
 *   • every resume the user has made — unlimited — to edit, download, duplicate or delete
 */
export default function ResumeHub({ token }) {
  const router = useRouter();
  const [access, setAccess] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [resumes, setResumes] = useState(null);
  const [deleting, setDeleting] = useState(null); // resume waiting for delete confirmation
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [pending, setPending] = useState(null); // template waiting for "from profile / from scratch"
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const galleryRef = useRef(null);

  useEffect(() => {
    if (!token) return undefined;
    let live = true;
    (async () => {
      try {
        const a = await resumeApi.access(token);
        if (!live) return;
        setAccess(a);
        if (!a.allowed) return;
        const [t, r] = await Promise.all([resumeApi.templates(), resumeApi.list(token)]);
        if (!live) return;
        setTemplates(t);
        setResumes(r);
      } catch (e) {
        if (live) setError(errorText(e, "Couldn't load Create Resume. Please try again."));
      }
    })();
    return () => { live = false; };
  }, [token]);

  const startWith = async (tpl, fromProfile) => {
    setPending(null);
    setBusyKey(tpl.key);
    try {
      const r = await resumeApi.create(token, { templateKey: tpl.key, fromProfile });
      router.push(`/create-resume/${r.id}`);
    } catch (e) {
      toast.error(errorText(e));
      setBusyKey("");
    }
  };

  const goToTemplates = () => scrollWithin(galleryRef.current);

  const duplicate = async (r) => {
    try {
      const copy = await resumeApi.duplicate(token, r.id);
      setResumes((list) => [copy, ...list]);
      toast.success("Copy created");
    } catch (e) { toast.error(errorText(e)); }
  };

  const confirmRemove = async () => {
    const r = deleting;
    if (!r) return;
    setDeleteBusy(true);
    try {
      await resumeApi.remove(token, r.id);
      setResumes((list) => list.filter((x) => x.id !== r.id));
      try { localStorage.removeItem(`rv-backup:${r.id}`); } catch { /* ignore */ }
      toast.success("Resume deleted permanently");
      setDeleting(null);
    } catch (e) { toast.error(errorText(e)); }
    finally { setDeleteBusy(false); }
  };

  if (error) return <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-700">{error}</div>;
  if (!access) return <div className="flex justify-center py-20"><div className="h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-orange-500" /></div>;

  if (!access.allowed) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-2xl">📄</div>
        <p className="text-lg font-black text-slate-800">Create Resume isn’t available yet</p>
        <p className="mt-1 text-sm text-slate-500">{access.message}</p>
      </div>
    );
  }

  const tplByKey = Object.fromEntries(templates.map((t) => [t.key, t]));

  return (
    <div className="space-y-8 pb-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-300">Resume builder</p>
            <h2 className="mt-1 text-2xl font-black sm:text-3xl">Create a professional resume in minutes</h2>
            <p className="mt-2 text-sm text-slate-300">Pick a design, fill simple fields, watch it update live, then download a PDF. Make as many resumes as you like — one for every kind of job.</p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
            <button type="button" onClick={goToTemplates}
              className="rounded-2xl bg-orange-500 px-5 py-3 text-sm font-black text-white shadow-lg shadow-orange-900/30 transition hover:bg-orange-600">
              ✨ Create Resume Using My Profile
            </button>
            <button type="button" onClick={goToTemplates}
              className="rounded-2xl border border-white/20 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">
              Start from scratch
            </button>
          </div>
        </div>
      </div>

      {/* My resumes */}
      {resumes && resumes.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="text-lg font-black text-slate-800">My resumes <span className="text-sm font-bold text-slate-400">({resumes.length})</span></h3>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {resumes.map((r) => {
              const tpl = tplByKey[r.template_key];
              return (
                <article key={r.id} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md">
                  <button type="button" onClick={() => router.push(`/create-resume/${r.id}`)} className="shrink-0 overflow-hidden rounded-lg ring-1 ring-slate-200 transition hover:ring-orange-400" aria-label={`Edit ${r.title}`}>
                    <ResumeThumb data={normalizeData(r.data)} settings={normalizeSettings(r.settings, tpl)} templateKey={r.template_key} template={tpl} width={104} />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="truncate text-sm font-extrabold text-slate-800">{r.title}</p>
                    <p className="truncate text-[11px] text-slate-500">{tpl?.name || r.template_key} · {timeAgo(r.updated_at)}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-orange-500" style={{ width: `${r.completion}%` }} /></div>
                      <span className="text-[10px] font-bold text-slate-500">{r.completion}%</span>
                    </div>
                    <span className={`mt-1.5 w-fit rounded-full px-2 py-0.5 text-[10px] font-bold ${r.status === "completed" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
                      {r.status === "completed" ? "Completed" : "Draft"}
                    </span>
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                      <button type="button" onClick={() => router.push(`/create-resume/${r.id}`)} className="rounded-lg bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-orange-600">Edit</button>
                      <button type="button" onClick={() => router.push(`/create-resume/${r.id}?download=1`)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50">PDF</button>
                      <button type="button" onClick={() => duplicate(r)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50">Copy</button>
                      <button type="button" onClick={() => setDeleting(r)} className="rounded-lg px-2 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-50">Delete</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Templates */}
      <section ref={galleryRef} className="scroll-mt-4">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-slate-800">{resumes?.length ? "Start a new resume" : "Choose a template"}</h3>
            <p className="text-xs text-slate-500">You can switch templates any time without losing what you’ve typed.</p>
          </div>
        </div>
        {templates.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">No templates are available right now. Please check back soon.</p>
        ) : (
          <TemplateGallery templates={templates} onSelect={setPending} busyKey={busyKey} />
        )}
      </section>
      <ConfirmDelete open={!!deleting} title={deleting?.title} busy={deleteBusy} onConfirm={confirmRemove} onCancel={() => setDeleting(null)} />

      {pending && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true" aria-label="How do you want to start?" onClick={() => setPending(null)}>
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-500">{pending.name} template</p>
            <h3 className="mt-1 text-xl font-black text-slate-800">How would you like to start?</h3>
            <div className="mt-5 space-y-3">
              <button type="button" onClick={() => startWith(pending, true)}
                className="w-full rounded-2xl bg-orange-500 px-5 py-4 text-left text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600">
                <span className="block text-sm font-black">✨ Create Resume Using My Profile</span>
                <span className="mt-0.5 block text-xs text-orange-50">We fill in your name, contact, education and certifications. You add the rest.{!access.profile_completed ? " Your profile isn’t complete, so some fields will be empty." : ""}</span>
              </button>
              <button type="button" onClick={() => startWith(pending, false)}
                className="w-full rounded-2xl border-2 border-slate-200 px-5 py-4 text-left transition hover:border-orange-300 hover:bg-orange-50/40">
                <span className="block text-sm font-black text-slate-800">Start from scratch</span>
                <span className="mt-0.5 block text-xs text-slate-500">An empty resume — type everything yourself.</span>
              </button>
            </div>
            <button type="button" onClick={() => setPending(null)} className="mt-4 w-full text-center text-xs font-bold text-slate-400 hover:text-slate-600">Cancel</button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
