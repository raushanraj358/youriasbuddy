// UPSC CSE Prelims previous year questions (PYQs): GS Paper I and CSAT (Paper II).
// One lazily-imported module per paper: ./pyq/<year>-<gs1|csat>.js, exporting
//   QUESTIONS = [{ n, t, q, s?, ask?, o, a, e, p?, d? }]
//   n: question number in the official paper (English version, Test Booklet Series as printed on upsc.gov.in)
//   t: subject id from SUBJECTS (GS Paper I; CSAT uses 'csat') · q: stem · s: numbered statements/pairs · ask: question after the statements
//   o: 4 options, or a shorthand from OPTS · a: index of the correct option (0–3) · e: explanation · p: passage (CSAT comprehension)
//   d: true when the answer is disputed or we aren't sure of it; the explanation says why (shown with an "Answer not certain" prefix).
// Questions are copied from the official papers. Answers and explanations are YourIASBuddy's: UPSC takes its official keys down after two months.
// Add a paper by creating its file and adding its id to READY.
import { subjectById } from './data.js';

const OPTS = {
  C2: ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
  C3: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
  H3: ['Only one', 'Only two', 'All three', 'None'],
  H4: ['Only one', 'Only two', 'Only three', 'All four'],
  P3: ['Only one pair', 'Only two pairs', 'All three pairs', 'None of the pairs'],
  P4: ['Only one pair', 'Only two pairs', 'Only three pairs', 'All four pairs'],
  S12: [
    'Both Statement-I and Statement-II are correct and Statement-II is the correct explanation for Statement-I',
    'Both Statement-I and Statement-II are correct and Statement-II is not the correct explanation for Statement-I',
    'Statement-I is correct but Statement-II is incorrect',
    'Statement-I is incorrect but Statement-II is correct',
  ],
};
const ASK = {
  C2: 'Which of the statements given above is/are correct?',
  C3: 'Which of the statements given above are correct?',
  H3: 'How many of the above statements are correct?',
  H4: 'How many of the above statements are correct?',
  P3: 'How many of the above pairs are correctly matched?',
  P4: 'How many of the above pairs are correctly matched?',
  S12: 'Which one of the following is correct in respect of the above statements?',
};

export const PAPER_KINDS = {
  gs1: { label: 'GS Paper I', short: 'GS I', count: 100, minutes: 120, mode: 'prelims' },
  csat: { label: 'CSAT (Paper II)', short: 'CSAT', count: 80, minutes: 120, mode: 'csat' },
};

// Official question papers on upsc.gov.in. UPSC no longer hosts the 2017 papers, so those link to the Wayback Machine's copy of UPSC's own PDFs.
const SOURCES = {
  '2026-gs1': 'https://www.upsc.gov.in/uploads/2026/07/QP_CSP_2026_GENERAL_STUDIES_PAPER-I_25052026.pdf',
  '2026-csat': 'https://www.upsc.gov.in/uploads/2026/07/QP_CSP_2026_GENERAL_STUDIES_PAPER-II_25052026.pdf',
  '2025-gs1': 'https://www.upsc.gov.in/uploads/2026/07/QP-CSP-25-GENERAL-STUDIES-PAPER-I-26052025.pdf',
  '2025-csat': 'https://www.upsc.gov.in/uploads/2026/07/QP-CSP-25-GENERAL-STUDIES-PAPER-II-26052025-1.pdf',
  '2024-gs1': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-i-4-1.pdf',
  '2024-csat': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-ii-4-1.pdf',
  '2023-gs1': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-i-6-1.pdf',
  '2023-csat': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-ii-6-1.pdf',
  '2022-gs1': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-i-7-1.pdf',
  '2022-csat': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-ii-7-1.pdf',
  '2021-gs1': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-i-9-1.pdf',
  '2021-csat': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-ii-9-1.pdf',
  '2020-gs1': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-i-11.pdf',
  '2020-csat': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-ii-11.pdf',
  '2019-gs1': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-i-13.pdf',
  '2019-csat': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-ii-13.pdf',
  '2018-gs1': 'https://www.upsc.gov.in/uploads/2026/09/QP-CSP-18-GS-I-C.pdf',
  '2018-csat': 'https://www.upsc.gov.in/uploads/2026/09/QP-CSP-18-GS-II-C.pdf',
  '2017-gs1': 'https://web.archive.org/web/2018id_/http://www.upsc.gov.in/sites/default/files/CSP-17-GS_PAPER-1-C.pdf',
  '2017-csat': 'https://web.archive.org/web/2018id_/http://www.upsc.gov.in/sites/default/files/CSP-17-GS_PAPER-II-C.pdf',
  '2016-gs1': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-i-19.pdf',
  '2016-csat': 'https://www.upsc.gov.in/uploads/2026/07/general-studies-paper-ii-19.pdf',
};

export const YEARS = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016];

// Papers whose question file exists. Update when adding one.
const READY = new Set(['2016-gs1', '2018-gs1', '2019-gs1', '2020-gs1', '2021-gs1', '2022-gs1', '2023-gs1', '2024-gs1', '2025-gs1', '2026-gs1', '2026-csat', '2025-csat', '2024-csat', '2023-csat', '2022-csat', '2021-csat', '2020-csat', '2019-csat', '2018-csat', '2016-csat', '2017-gs1', '2017-csat']);

export const paperId = (year, kind) => `${year}-${kind}`;
export function paperInfo(id) {
  const [year, kind] = String(id).split('-');
  const k = PAPER_KINDS[kind];
  if (!k || !SOURCES[id]) return null;
  return { id, year: Number(year), kind, ...k, title: `UPSC Prelims ${year} · ${k.short}`, source: SOURCES[id], ready: READY.has(id) };
}
export const papers = (kind) => YEARS.map((y) => paperInfo(paperId(y, kind)));

const cache = {};
/** Raw questions of one paper ([] if it isn't available yet). */
export function rawPaper(id) {
  if (!READY.has(id)) return Promise.resolve([]);
  return (cache[id] ||= import(`./pyq/${id}.js`).then((m) => m.QUESTIONS || []).catch(() => []));
}

function normalise(x, info) {
  const short = typeof x.o === 'string' ? x.o : '';
  const statements = x.s || [];
  return {
    passage: x.p || '',
    concept: `UPSC ${info.year} · Q${x.n}`,
    stem: x.q || (statements.length ? `Consider the following ${short[0] === 'P' ? 'pairs' : 'statements'}:` : ''),
    statements,
    ask: x.ask || (statements.length ? ASK[short] || ASK.C2 : ''),
    options: short ? OPTS[short] : x.o,
    answer: x.a,
    explanation: (x.d ? 'Answer not certain. ' : '') + (x.e || ''),
    subject: info.kind === 'csat' ? 'csat' : x.t,
    pyq: info.id,
    n: x.n,
  };
}

/** Questions of one paper in the player's format, in paper order. `only`: question numbers to keep; `subject`: keep one subject. */
export async function paperQuestions(id, { only = null, subject = '' } = {}) {
  const info = paperInfo(id);
  if (!info) return [];
  let qs = (await rawPaper(id)).map((x) => normalise(x, info));
  if (subject) qs = qs.filter((q) => q.subject === subject);
  if (only) {
    const want = new Set(only);
    qs = qs.filter((q) => want.has(q.n));
  }
  return qs;
}

/** Every available question of one kind (gs1 | csat), newest year first, optionally one subject only. */
export async function allQuestions(kind, subject = '') {
  const ids = YEARS.map((y) => paperId(y, kind)).filter((id) => READY.has(id));
  const lists = await Promise.all(ids.map((id) => paperQuestions(id, { subject })));
  return lists.flat();
}

/** Subject → question count across the available papers of a kind (for the filter chips). */
export async function subjectCounts(kind) {
  const counts = {};
  for (const q of await allQuestions(kind)) counts[q.subject] = (counts[q.subject] || 0) + 1;
  return Object.entries(counts).map(([id, n]) => ({ ...subjectById(id), n })).sort((a, b) => b.n - a.n);
}
