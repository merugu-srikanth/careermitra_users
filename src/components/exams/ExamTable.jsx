// Exam rows shared by the home page box and the /exams page.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2027-03-15" → "15 Mar 2027". Plain string work, so server and browser always agree.
export const examDate = (value) => {
  if (!value) return "—";
  const [y, m, d] = value.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

// Today in India as "YYYY-MM-DD" (the API sends dates in this form too).
export const todayIST = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

/**
 * The month an exam is listed under (home box and /exams tabs): its exam date's month.
 * Returns { key: "2026-12", label: "Dec 2026" }, or null when the exam date is missing or over.
 */
export const examMonth = (exam, today = todayIST()) => {
  const date = exam.examDate && exam.examDate >= today ? exam.examDate : null;
  if (!date) return null;
  const [y, m] = date.split("-");
  return { key: `${y}-${m}`, label: `${MONTHS[Number(m) - 1]} ${y}` };
};

// Same order as the API: nearest exam date first, then exams with no exam date, then past ones.
const sortDate = (exam, today) =>
  exam.examDate && exam.examDate >= today ? `0${exam.examDate}` : !exam.examDate ? "1" : "2";

/** Exams by nearest exam date (the API already sends them so; this keeps any list right). */
export const byExamDate = (exams, today = todayIST()) =>
  [...exams].sort((a, b) => sortDate(a, today).localeCompare(sortDate(b, today)));

const FULL_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * The month to feature: the current month (India time), or — when it has no
 * exams left — the nearest month that does. So in December only December's
 * exams show, and January's take over by themselves when January comes.
 * Returns { key: "2026-12", name: "December", exams: [...] } or null.
 */
export const featuredMonth = (exams, today = todayIST()) => {
  const current = today.slice(0, 7);
  const keyed = exams.map((exam) => ({ exam, key: examMonth(exam, today)?.key }));
  const keys = [...new Set(keyed.map((k) => k.key).filter(Boolean))].sort();
  const key = keys.includes(current) ? current : keys[0];
  if (!key) return null;
  return {
    key,
    name: FULL_MONTHS[Number(key.slice(5, 7)) - 1],
    // nearest exam date first, whatever order they came in
    exams: byExamDate(keyed.filter((k) => k.key === key).map((k) => k.exam), today),
  };
};

export function ExamTableHead({ className = "" }) {
  return (
    <thead className={`bg-orange-50 text-[10px] sm:text-xs uppercase tracking-wide text-orange-800 ${className}`}>
      <tr>
        <th scope="col" className="px-3 sm:px-4 py-3 text-left font-semibold">Exam</th>
        <th scope="col" className="px-2 sm:px-4 py-3 text-left font-semibold w-[84px] sm:w-32">Exam date</th>
      </tr>
    </thead>
  );
}

export function ExamRow({ exam, details = false, hidden = false }) {
  return (
    <tr className="border-t border-slate-100 align-top hover:bg-orange-50/40">
      <td className="px-3 sm:px-4 py-3 break-words">
        <p className="text-[13px] sm:text-sm font-semibold text-slate-800 leading-snug">{exam.title}</p>
        {details && exam.description && (
          <p className="mt-1 text-xs text-slate-500 leading-relaxed whitespace-pre-line">{exam.description}</p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{exam.category}</span>
          {exam.officialUrl && (
            <a
              href={exam.officialUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              tabIndex={hidden ? -1 : undefined}
              className="text-[11px] font-semibold text-orange-600 hover:underline"
            >
              Official website ↗
            </a>
          )}
        </div>
      </td>
      <td className="px-2 sm:px-4 py-3 text-[11px] sm:text-xs font-semibold text-rose-600 whitespace-nowrap">{examDate(exam.examDate)}</td>
    </tr>
  );
}
