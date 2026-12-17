// Shared definitions for Create Resume: sections, template looks, fonts, samples.
// The backend stores the data; this file is the single source of truth for how it is shaped on screen.

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Sections the user can order / hide / rename. Personal details are always the header. */
export const SECTIONS = {
  summary:        { label: "Professional Summary", short: "Summary" },
  education:      { label: "Education", short: "Education" },
  experience:     { label: "Work Experience", short: "Experience" },
  internships:    { label: "Internships", short: "Internships" },
  projects:       { label: "Projects", short: "Projects" },
  skills:         { label: "Technical Skills", short: "Skills" },
  certifications: { label: "Certifications", short: "Certifications" },
  achievements:   { label: "Achievements", short: "Achievements" },
  languages:      { label: "Languages Known", short: "Languages" },
};

export const DEFAULT_ORDER = ["summary", "education", "experience", "internships", "projects", "skills", "certifications", "achievements", "languages"];
export const DEFAULT_SIDE = ["skills", "languages", "certifications"];

export const isCustomId = (id) => typeof id === "string" && id.startsWith("custom:");

export const EDUCATION_LEVELS = [
  { value: "10th", label: "10th / SSC" },
  { value: "intermediate", label: "Intermediate / 12th" },
  { value: "iti", label: "ITI" },
  { value: "polytechnic", label: "Polytechnic" },
  { value: "diploma", label: "Diploma" },
  { value: "graduation", label: "Graduation" },
  { value: "second_graduation", label: "Second Graduation" },
  { value: "post_graduation", label: "Post Graduation" },
  { value: "second_post_graduation", label: "Second Post Graduation" },
  { value: "phd", label: "Ph.D" },
  { value: "other", label: "Other" },
];

export const PROFICIENCY = ["Native", "Fluent", "Professional", "Intermediate", "Basic"];
export const GENDERS = ["Male", "Female", "Other", "Prefer not to say"];
export const MARITAL = ["Single", "Married", "Other"];

export const FONTS = {
  inter:   { label: "Modern Sans",  stack: "Inter, 'Segoe UI', Roboto, Arial, sans-serif" },
  poppins: { label: "Poppins",      stack: "var(--font-poppins), 'Segoe UI', Arial, sans-serif" },
  arial:   { label: "Arial",        stack: "Arial, Helvetica, sans-serif" },
  georgia: { label: "Georgia",      stack: "Georgia, 'Times New Roman', serif" },
  times:   { label: "Times",        stack: "'Times New Roman', Times, serif" },
  mono:    { label: "Mono",         stack: "'JetBrains Mono', Consolas, 'Courier New', monospace" },
};

export const ACCENTS = ["#f97316", "#1e3a8a", "#0369a1", "#0f766e", "#16a34a", "#7c3aed", "#9f1239", "#be185d", "#334155", "#111827"];

/**
 * How each template looks. Rendering is done by ResumePreview from this config,
 * so adding a template = one more entry here (+ a record in the admin panel).
 *
 *   layout   single  — one column
 *            sidebar — main column + a side column (contact, skills, languages…)
 *   header   left | center | band (coloured block)
 *   title    how section headings look
 *   tone     sidebar background: light (tinted) | accent (solid colour, white text)
 */
export const TEMPLATE_LOOKS = {
  modern:    { layout: "sidebar", header: "left",   title: "underline", tone: "light",  side: "right", scale: 1 },
  classic:   { layout: "single",  header: "center", title: "rule",      scale: 1 },
  minimal:   { layout: "single",  header: "left",   title: "caps",      scale: 1 },
  executive: { layout: "single",  header: "band",   title: "bar",       scale: 1 },
  creative:  { layout: "sidebar", header: "left",   title: "pill",      tone: "accent", side: "left", scale: 1 },
  compact:   { layout: "single",  header: "left",   title: "underline", scale: 0.92, tight: true },
  elegant:   { layout: "single",  header: "center", title: "centered",  scale: 1 },
  tech:      { layout: "single",  header: "left",   title: "mono",      scale: 1 },
};

export const lookFor = (key) => TEMPLATE_LOOKS[key] || TEMPLATE_LOOKS.modern;

export const emptyEntry = {
  education:      () => ({ id: uid(), level: "graduation", degree: "", field: "", institution: "", board: "", startYear: "", endYear: "", grade: "", description: "" }),
  experience:     () => ({ id: uid(), title: "", company: "", location: "", startDate: "", endDate: "", current: false, description: "" }),
  internships:    () => ({ id: uid(), title: "", company: "", location: "", startDate: "", endDate: "", description: "" }),
  projects:       () => ({ id: uid(), name: "", role: "", link: "", techStack: "", startDate: "", endDate: "", description: "" }),
  skills:         () => ({ id: uid(), category: "", items: [] }),
  certifications: () => ({ id: uid(), name: "", issuer: "", date: "", credentialUrl: "", description: "" }),
  achievements:   () => ({ id: uid(), title: "", date: "", description: "" }),
  languages:      () => ({ id: uid(), name: "", proficiency: "Fluent" }),
  custom:         () => ({ id: uid(), title: "Custom Section", content: "" }),
};

export const emptyPersonal = () => ({
  fullName: "", headline: "", email: "", phone: "", dob: "", gender: "", address: "", city: "", state: "", country: "India",
  linkedin: "", github: "", website: "", fatherName: "", maritalStatus: "", nationality: "",
});

export const emptyData = () => ({
  personal: emptyPersonal(), summary: "",
  education: [], experience: [], skills: [], projects: [], internships: [], certifications: [], achievements: [], languages: [], custom: [],
});

/** Server data → complete data (every list present, personal has every key). */
export function normalizeData(data) {
  const base = emptyData();
  const d = data || {};
  const out = { ...base, ...d, personal: { ...base.personal, ...(d.personal || {}) } };
  for (const k of ["education", "experience", "skills", "projects", "internships", "certifications", "achievements", "languages", "custom"]) {
    out[k] = Array.isArray(d[k]) ? d[k].map((row) => ({ ...row, id: row.id || uid() })) : [];
  }
  out.summary = typeof d.summary === "string" ? d.summary : "";
  return out;
}

export const defaultSettings = (template) => ({
  accent: template?.default_accent || template?.defaultAccent || "#f97316",
  font: template?.default_font || template?.defaultFont || "inter",
  fontScale: 1,
  lineHeight: 1.4,
  margin: 14,
  uppercaseTitles: true,
  order: [...DEFAULT_ORDER],
  side: [...DEFAULT_SIDE],
  hidden: [],
  titles: {},
});

export function normalizeSettings(settings, template) {
  const base = defaultSettings(template);
  const s = settings || {};
  return {
    ...base, ...s,
    order: Array.isArray(s.order) && s.order.length ? s.order : base.order,
    side: Array.isArray(s.side) ? s.side : base.side,
    hidden: Array.isArray(s.hidden) ? s.hidden : [],
    titles: s.titles && typeof s.titles === "object" ? s.titles : {},
  };
}

/** Every section id that exists for this resume, in the user's order (new ones appended). */
export function resolveOrder(settings, data) {
  const customIds = (data?.custom || []).map((c) => `custom:${c.id}`);
  const known = new Set([...Object.keys(SECTIONS), ...customIds]);
  const seen = new Set();
  const out = [];
  for (const id of settings?.order || []) {
    if (known.has(id) && !seen.has(id)) { out.push(id); seen.add(id); }
  }
  for (const id of [...DEFAULT_ORDER, ...customIds]) {
    if (!seen.has(id)) { out.push(id); seen.add(id); }
  }
  return out;
}

export const stripHtml = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** Does a section have anything to show? Empty sections are left out of the resume. */
export function sectionHasContent(id, data) {
  if (!data) return false;
  if (id === "summary") return !!stripHtml(data.summary);
  if (isCustomId(id)) {
    const c = (data.custom || []).find((x) => `custom:${x.id}` === id);
    return !!(c && stripHtml(c.content));
  }
  const list = data[id];
  if (!Array.isArray(list) || !list.length) return false;
  return list.some((row) => Object.entries(row).some(([k, v]) => k !== "id" && k !== "level" && k !== "current" && (Array.isArray(v) ? v.length : !!String(v || "").trim())));
}

export function sectionTitle(id, settings, data) {
  const custom = settings?.titles?.[id];
  if (custom && custom.trim()) return custom.trim();
  if (isCustomId(id)) return (data?.custom || []).find((x) => `custom:${x.id}` === id)?.title || "Custom Section";
  return SECTIONS[id]?.label || id;
}

/** "2024-03" → "Mar 2024"; anything else is shown as typed. */
export function formatMonth(value) {
  const v = String(value || "").trim();
  const m = /^(\d{4})-(\d{2})$/.exec(v);
  if (!m) return v;
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[Number(m[2]) - 1] || ""} ${m[1]}`.trim();
}

export function dateRange(start, end, current) {
  const s = formatMonth(start);
  const e = current ? "Present" : formatMonth(end);
  if (s && e) return `${s} – ${e}`;
  return s || e || "";
}

/** DD Mon YYYY for the date of birth. */
export function formatDob(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!m) return String(value || "");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${Number(m[3])} ${names[Number(m[2]) - 1]} ${m[1]}`;
}

/** Move one section id; returns the new { order, side }. See ResumePreview for the drag behaviour. */
export function moveSection({ order, side }, dragId, targetId, position, toColumn, layout) {
  const rest = order.filter((id) => id !== dragId);
  let at = rest.length;
  if (targetId && rest.includes(targetId)) at = rest.indexOf(targetId) + (position === "after" ? 1 : 0);
  const nextOrder = [...rest.slice(0, at), dragId, ...rest.slice(at)];
  let nextSide = side.filter((id) => id !== dragId);
  if (layout === "sidebar" && toColumn === "side") nextSide = [...nextSide, dragId];
  if (layout !== "sidebar") nextSide = side;
  return { order: nextOrder, side: nextSide };
}

/** Move one item of an array (used for entries inside a section). */
export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

// ── Sample resume — template thumbnails & the "see how it looks" preview ──────
export const SAMPLE_DATA = normalizeData({
  personal: {
    fullName: "Ananya Sharma", headline: "Software Engineer", email: "ananya.sharma@email.com", phone: "+91 98765 43210",
    city: "Hyderabad", state: "Telangana", country: "India", linkedin: "linkedin.com/in/ananya", github: "github.com/ananya",
  },
  summary: "<p>Motivated engineering graduate with hands-on experience building web applications. Strong problem solver who enjoys turning ideas into clean, reliable products.</p>",
  education: [
    { id: "s1", level: "graduation", degree: "B.Tech.", field: "Computer Science", institution: "JNTU Hyderabad", startYear: "2020", endYear: "2024", grade: "8.6 CGPA", description: "" },
    { id: "s2", level: "intermediate", degree: "MPC", field: "", institution: "Narayana Junior College", startYear: "2018", endYear: "2020", grade: "96%", description: "" },
  ],
  experience: [
    { id: "s3", title: "Frontend Developer", company: "TechNova Solutions", location: "Hyderabad", startDate: "2024-06", endDate: "", current: true,
      description: "<ul><li>Built 12 reusable React components used across 4 products</li><li>Cut page load time by 35% through code splitting</li></ul>" },
  ],
  internships: [
    { id: "s4", title: "Web Development Intern", company: "CodeCraft", location: "Remote", startDate: "2023-05", endDate: "2023-07",
      description: "<ul><li>Developed a dashboard used by 200+ students</li></ul>" },
  ],
  projects: [
    { id: "s5", name: "Job Alert App", role: "Lead", link: "", techStack: "React, Node.js, MongoDB", startDate: "", endDate: "",
      description: "<ul><li>Sends personalised job alerts to 5,000+ users</li></ul>" },
  ],
  skills: [
    { id: "s6", category: "Languages", items: ["JavaScript", "Python", "SQL"] },
    { id: "s7", category: "Frameworks", items: ["React", "Next.js", "Node.js"] },
  ],
  certifications: [{ id: "s8", name: "AWS Cloud Practitioner", issuer: "Amazon Web Services", date: "2023-11", credentialUrl: "", description: "" }],
  achievements: [{ id: "s9", title: "Winner — State Level Hackathon 2023", date: "", description: "" }],
  languages: [{ id: "s10", name: "English", proficiency: "Fluent" }, { id: "s11", name: "Telugu", proficiency: "Native" }, { id: "s12", name: "Hindi", proficiency: "Professional" }],
});

export const SKILL_SUGGESTIONS = [
  "Communication", "Teamwork", "Problem Solving", "Leadership", "Time Management", "MS Office", "MS Excel", "Typing",
  "Python", "Java", "JavaScript", "SQL", "React", "HTML/CSS", "Data Analysis", "Public Speaking", "Customer Service", "Accounting", "Tally",
];
