"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "react-toastify";
import { resumeApi, errorText } from "@/utils/resume/api";

const GROUPS = [
  { id: "personal", label: "Personal details", hint: "Name, phone, gender, date of birth, state, location" },
  { id: "education", label: "Education", hint: "Course, college and board — only into empty profile fields" },
  { id: "certifications", label: "Certifications", hint: "Your certificate names" },
];

const FIELD_LABELS = {
  name: "Name", phone: "Phone", gender: "Gender", date_of_birth: "Date of birth", state: "State", current_location: "Location",
  technical_certification_details: "Certifications", has_technical_certification: "Has certification",
};
const label = (key) => FIELD_LABELS[key] || key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/**
 * "Would you like to save these details to your CareerMitra profile as well?"
 *
 * Nothing is written until the user presses Yes. The list of what will change is fetched
 * from the server first (preview) so they can see — and untick — every part.
 */
export default function SyncProfileDialog({ open, onClose, token, resumeId, onSynced }) {
  const [groups, setGroups] = useState(["personal", "education", "certifications"]);
  const [overwrite, setOverwrite] = useState(false);
  const [result, setResult] = useState(null); // { key, data } — the preview for one choice of groups / overwrite
  const [saving, setSaving] = useState(false);
  const key = `${groups.join(",")}|${overwrite}`;

  useEffect(() => {
    if (!open || !groups.length) return undefined;
    let live = true;
    resumeApi.syncToProfile(token, resumeId, { groups, overwrite, preview: true })
      .then((r) => live && setResult({ key, data: r }))
      .catch((e) => { if (live) { toast.error(errorText(e)); setResult({ key, data: { changes: [] } }); } });
    return () => { live = false; };
  }, [open, groups, overwrite, token, resumeId, key]);

  const loading = groups.length > 0 && result?.key !== key;
  const preview = groups.length === 0 ? { changes: [] } : result?.key === key ? result.data : null;

  if (!open) return null;

  const toggle = (id) => setGroups((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
  const changes = preview?.changes || [];

  const save = async () => {
    setSaving(true);
    try {
      const r = await resumeApi.syncToProfile(token, resumeId, { groups, overwrite });
      toast.success(r.applied ? `Profile updated (${r.updated_fields} field${r.updated_fields === 1 ? "" : "s"})` : "Your profile already has these details");
      onSynced?.(r);
      onClose();
    } catch (e) {
      toast.error(errorText(e));
    } finally { setSaving(false); }
  };

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Save details to profile">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="border-b border-slate-100 bg-gradient-to-r from-orange-500 to-amber-500 p-5 text-white">
          <p className="text-lg font-black leading-snug">Would you like to save these details to your CareerMitra profile as well?</p>
          <p className="mt-1 text-sm text-orange-50">This keeps your profile up to date, so you get better job matches. It’s your choice — your resume stays the same either way.</p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="space-y-2">
            {GROUPS.map((g) => (
              <label key={g.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:border-orange-300">
                <input type="checkbox" checked={groups.includes(g.id)} onChange={() => toggle(g.id)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-orange-500" />
                <span>
                  <span className="block text-sm font-bold text-slate-800">{g.label}</span>
                  <span className="block text-xs text-slate-500">{g.hint}</span>
                </span>
              </label>
            ))}
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-3">
            <input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-orange-500" />
            <span>
              <span className="block text-sm font-bold text-slate-800">Replace details already in my profile</span>
              <span className="block text-xs text-slate-500">Off: only empty profile fields are filled. On: personal details in your profile are replaced by the ones in this resume.</span>
            </span>
          </label>

          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">What will change in your profile</p>
            {loading ? (
              <p className="text-sm text-slate-400">Checking…</p>
            ) : changes.length === 0 ? (
              <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">Nothing new to save — your profile already has these details.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {changes.map((c) => (
                  <li key={`${c.group}-${c.field}`} className="p-2.5 text-sm">
                    <span className="font-bold text-slate-700">{label(c.field)}</span>
                    <span className="block text-xs text-slate-500">
                      {c.from ? <><s className="text-slate-400">{c.from}</s> → </> : <span className="text-emerald-600">new → </span>}
                      <b className="text-slate-700">{c.to}</b>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 p-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">
            No, keep it only in my resume
          </button>
          <button type="button" onClick={save} disabled={saving || loading || changes.length === 0}
            className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-black text-white shadow-sm hover:bg-orange-600 disabled:opacity-50">
            {saving ? "Saving…" : "Yes, update my profile"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
