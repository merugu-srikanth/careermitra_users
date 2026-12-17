import { stripHtml } from "./constants";

const ACTION_VERBS = /^(built|developed|designed|led|managed|created|implemented|improved|reduced|increased|launched|delivered|analy[sz]ed|optimi[sz]ed|automated|coordinated|organi[sz]ed|trained|achieved|resolved|maintained|supported|conducted|prepared|handled|achieved|established|streamlined|mentored|wrote|tested|deployed|collaborated)/i;

/** The bullet lines (<li> text) of a rich-text field, or its sentences when there are no bullets. */
function bulletsOf(html) {
  const lis = [...String(html || "").matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => stripHtml(m[1])).filter(Boolean);
  if (lis.length) return lis;
  const text = stripHtml(html);
  return text ? text.split(/(?<=[.!?])\s+/).filter(Boolean) : [];
}

/**
 * Resume strength / ATS-readiness, computed in the browser as you type.
 * Returns { score: 0-100, items: [{ id, label, ok, tip, points }] }.
 */
export function scoreResume(data) {
  const d = data || {};
  const p = d.personal || {};
  const items = [];
  const add = (id, label, ok, tip, points) => items.push({ id, label, ok: !!ok, tip, points });

  const summaryText = stripHtml(d.summary);
  const expBlocks = [...(d.experience || []), ...(d.internships || []), ...(d.projects || [])];
  const bullets = expBlocks.flatMap((e) => bulletsOf(e.description));
  const withNumbers = bullets.filter((b) => /\d/.test(b)).length;
  const withVerbs = bullets.filter((b) => ACTION_VERBS.test(b)).length;
  const skillCount = (d.skills || []).reduce((n, g) => n + (g.items?.length || 0), 0);
  const words = stripHtml([d.summary, ...expBlocks.map((e) => e.description)].join(" ")).split(" ").filter(Boolean).length;

  add("name", "Full name added", !!String(p.fullName || "").trim(), "Add your full name at the top.", 8);
  add("email", "Valid email address", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(p.email || "")), "Recruiters need a working email.", 8);
  add("phone", "Phone number added", String(p.phone || "").replace(/\D/g, "").length >= 10, "Add a 10-digit phone number.", 8);
  add("headline", "Job title / headline", !!String(p.headline || "").trim(), "A headline such as “Software Engineer” tells recruiters who you are at a glance.", 5);
  add("summary", "Summary of 40–90 words", summaryText.split(" ").filter(Boolean).length >= 25 && summaryText.split(" ").filter(Boolean).length <= 110, "Write 2–3 sentences about your strengths and goal.", 12);
  add("education", "Education listed", (d.education || []).some((e) => e.degree || e.institution), "Add at least your highest qualification.", 10);
  add("experience", "Experience, internship or project", expBlocks.some((e) => e.title || e.name || e.company), "Even one project or internship makes a big difference for freshers.", 12);
  add("bullets", "Achievements written as bullet points", bullets.length >= 3, "Use short bullet points (3–5 per role) instead of paragraphs.", 8);
  add("numbers", "Numbers that show impact", bullets.length > 0 && withNumbers >= Math.min(2, bullets.length), "Add numbers — “handled 40 customers a day”, “improved speed by 30%”.", 8);
  add("verbs", "Bullets start with action verbs", bullets.length > 0 && withVerbs >= Math.ceil(bullets.length / 2), "Start bullets with words like Built, Led, Managed, Improved.", 5);
  add("skills", "6 or more skills", skillCount >= 6, "List the tools and skills the job asks for.", 8);
  add("extras", "Certifications or achievements", (d.certifications || []).length + (d.achievements || []).length > 0, "Certificates and awards set you apart.", 4);
  add("links", "LinkedIn / GitHub / portfolio link", !!(p.linkedin || p.github || p.website), "A profile link lets recruiters see more of your work.", 4);
  add("length", "Not too long", words <= 900, "Keep it to 1–2 pages — trim older or less relevant details.", 0);

  const total = items.reduce((n, i) => n + i.points, 0);
  const got = items.reduce((n, i) => n + (i.ok ? i.points : 0), 0);
  const score = Math.round((got / total) * 100);
  const level = score >= 85 ? "Excellent" : score >= 65 ? "Good" : score >= 40 ? "Fair" : "Getting started";
  return { score, level, items };
}

/** Plain-text version of the resume (for ATS forms that ask you to paste your resume). */
export function resumeToText(data, order, titleOf, has) {
  const d = data;
  const p = d.personal || {};
  const lines = [];
  lines.push(p.fullName || "", p.headline || "");
  lines.push([p.email, p.phone, [p.city, p.state].filter(Boolean).join(", "), p.linkedin, p.github, p.website].filter(Boolean).join(" | "), "");

  const bullets = (html) => bulletsOf(html).map((b) => `- ${b}`);
  for (const id of order) {
    if (!has(id)) continue;
    lines.push(titleOf(id).toUpperCase());
    if (id === "summary") lines.push(stripHtml(d.summary));
    else if (id === "education") (d.education || []).forEach((e) => lines.push(`${[e.degree, e.field].filter(Boolean).join(" in ")} — ${e.institution || ""} ${[e.startYear, e.endYear].filter(Boolean).join("–")} ${e.grade || ""}`.trim()));
    else if (id === "experience" || id === "internships") (d[id] || []).forEach((e) => lines.push(`${e.title || ""} — ${e.company || ""} ${e.location || ""}`.trim(), ...bullets(e.description)));
    else if (id === "projects") (d.projects || []).forEach((e) => lines.push(`${e.name || ""} ${e.techStack ? `(${e.techStack})` : ""}`.trim(), ...bullets(e.description)));
    else if (id === "skills") (d.skills || []).forEach((g) => lines.push(`${g.category ? `${g.category}: ` : ""}${(g.items || []).join(", ")}`));
    else if (id === "certifications") (d.certifications || []).forEach((c) => lines.push(`${c.name || ""} — ${c.issuer || ""}`.trim()));
    else if (id === "achievements") (d.achievements || []).forEach((a) => lines.push(`- ${a.title || ""}`));
    else if (id === "languages") lines.push((d.languages || []).map((l) => `${l.name}${l.proficiency ? ` (${l.proficiency})` : ""}`).join(", "));
    else if (id.startsWith("custom:")) lines.push(stripHtml((d.custom || []).find((c) => `custom:${c.id}` === id)?.content));
    lines.push("");
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
