// Previous Year Questions: UPSC Prelims GS Paper I and CSAT papers, year by year. Papers are played in the quiz view (#/quiz?pyq=…).
import { S } from '../store.js';
import { icon } from '../icons.js';
import { esc } from '../utils.js';
import { subjectById } from '../data.js';
import { emptyState } from '../ui.js';
import { PAPER_KINDS, papers, paperInfo, paperQuestions, subjectCounts, allQuestions } from '../pyq.js';

const MIX_COUNTS = [10, 20, 30, 50];
// Module-level so the choices survive navigating to a quiz and back.
let cfg = { kind: 'gs1', subject: '', practice: false, mix: 20 };

const attemptsOf = (id) => S().quizzes.filter((q) => q.pyq === id && !q.pyqSubject && q.total >= (paperInfo(id)?.count || 1) * 0.9);

export function mount(el, params, { setSub }) {
  if (params.kind && PAPER_KINDS[params.kind]) cfg.kind = params.kind;
  if (params.paper) return browse(el, params.paper, setSub);

  let counts = [];
  let mixTotal = 0;
  const draw = () => {
    const k = PAPER_KINDS[cfg.kind];
    const list = papers(cfg.kind);
    const ready = list.filter((p) => p.ready).length;
    const sub = cfg.subject ? subjectById(cfg.subject) : null;
    el.innerHTML = `
    <div class="seg ca-tabs" role="tablist">${Object.entries(PAPER_KINDS).map(([id, v]) => `<button role="tab" class="${cfg.kind === id ? 'on' : ''}" data-kind="${id}">${icon(id === 'csat' ? 'calc' : 'target', 15)} ${v.label}</button>`).join('')}</div>
    <section class="card vision-card">
      <span class="eyebrow">UPSC CSE Prelims · ${k.label}</span>
      <h2 class="serif" style="font-size:28px;margin:6px 0 8px">Solve the real papers</h2>
      <p class="hint">Every question from eleven Prelims papers, ${k.count} a year, 2016–2026. Take a full paper against the clock (${k.minutes / 60} hours), or practise ${cfg.kind === 'gs1' ? 'one subject at a time' : 'in short sets'}.</p>
      <div class="notice info" style="margin-top:14px">${icon('info', 18)}<div style="flex:1">Questions are taken from UPSC's official papers. UPSC removes its answer keys after two months, so <b>the answers and explanations are ours, not UPSC's</b>. Where we aren't sure of an answer, the explanation says so. If something looks wrong, check it against NCERT, Laxmikanth or government sources and <a href="#/contact" style="font-weight:700">tell us</a>.</div></div>
    </section>

    <div class="card" style="margin-top:18px">
      <div class="stack" style="gap:16px">
        ${cfg.kind === 'gs1' && counts.length ? `<div class="field"><span class="label">Subject</span><div class="subj-grid">
          <button class="chip ${!cfg.subject ? 'on' : ''}" data-subject="">All subjects</button>
          ${counts.map((s) => `<button class="chip ${cfg.subject === s.id ? 'on' : ''}" data-subject="${esc(s.id)}"><span class="dot" style="background:${s.color}"></span>${esc(s.short)} <span class="muted">${s.n}</span></button>`).join('')}</div></div>` : ''}
        <label class="row" style="cursor:pointer"><span class="switch"><input type="checkbox" id="pyqPractice" ${cfg.practice ? 'checked' : ''}><span></span></span>
          <span><b style="font-size:14px">Practice mode</b><br><span class="hint">See the answer and explanation right after each question (otherwise: exam mode, as in the real paper).</span></span></label>
        ${ready ? `<div class="offline-box">
          <div class="offline-head"><span class="mc-ico">${icon('repeat', 17)}</span><div><b>Mixed set from all years</b><span class="hint">${mixTotal} ${sub ? esc(sub.short) + ' ' : ''}questions available. Random picks from every year.</span></div></div>
          <div class="row wrap" style="gap:12px">
            <div class="seg" role="group" aria-label="Number of questions">${MIX_COUNTS.map((n) => `<button class="${cfg.mix === n ? 'on' : ''}" data-mix="${n}">${n}</button>`).join('')}</div>
            <a class="btn primary" href="./#/quiz?${new URLSearchParams({ pyq: `all-${cfg.kind}`, count: cfg.mix, practice: cfg.practice ? 1 : 0, ...(cfg.subject ? { sub: cfg.subject } : {}) })}">${icon('play', 15)} Start ${cfg.mix}-question set</a>
          </div></div>` : ''}
      </div>
    </div>

    <h3 class="serif" style="font-size:26px;margin:26px 0 12px">Year by year${sub ? ` · ${esc(sub.short)}` : ''}</h3>
    <div class="grid g-3" style="align-items:start">${list.map((p) => paperCard(p)).join('')}</div>`;
  };

  function paperCard(p) {
    const tries = attemptsOf(p.id);
    const best = tries.length ? Math.max(...tries.map((q) => q.score)) : null;
    const q = new URLSearchParams({ pyq: p.id, practice: cfg.practice ? 1 : 0, ...(cfg.subject ? { sub: cfg.subject } : {}) });
    return `<div class="card">
      <div class="row between"><span class="serif" style="font-size:30px">${p.year}</span>${p.ready ? (best !== null ? `<span class="tag" title="Best full-paper score">Best ${best} / ${p.count * (p.kind === 'csat' ? 2.5 : 2)}</span>` : '') : `<span class="tag">Coming soon</span>`}</div>
      <p class="hint" style="margin:4px 0 14px">${p.count} questions · ${p.minutes / 60} hours${tries.length ? ` · ${tries.length} attempt${tries.length > 1 ? 's' : ''}` : ''}</p>
      <div class="row wrap" style="gap:8px">
        ${p.ready ? `<a class="btn sm primary" href="./#/quiz?${q}">${icon('play', 14)} ${cfg.subject ? 'Practise' : cfg.practice ? 'Practise' : 'Take paper'}</a>
        <a class="btn sm" href="./#/pyq?paper=${p.id}">${icon('eye', 14)} Browse</a>` : ''}
        <a class="btn sm ghost" href="${p.source}" target="_blank" rel="noopener" title="${p.source.includes('web.archive.org') ? 'UPSC’s official paper (archived copy: upsc.gov.in no longer hosts it)' : 'Official question paper on upsc.gov.in'}">${icon('external', 14)} Official PDF</a>
      </div></div>`;
  }

  async function refresh() {
    counts = cfg.kind === 'gs1' ? await subjectCounts('gs1') : [];
    mixTotal = (await allQuestions(cfg.kind, cfg.subject)).length;
    if (el.isConnected) draw();
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.kind) { cfg.kind = d.kind; cfg.subject = ''; refresh(); }
    else if (d.subject !== undefined) { cfg.subject = d.subject; refresh(); }
    else if (d.mix) { cfg.mix = Number(d.mix); draw(); }
  });
  el.addEventListener('change', (e) => {
    if (e.target.id === 'pyqPractice') { cfg.practice = e.target.checked; draw(); }
  });
  draw();
  refresh();
}

/** Read a whole paper with answers (no scoring). */
function browse(el, id, setSub) {
  const info = paperInfo(id);
  if (!info) { el.innerHTML = emptyState('file', 'Paper not found', '', `<a class="btn" href="./#/pyq">Back to PYQs</a>`); return; }
  setSub(`${info.title} · all questions with answers`);
  el.innerHTML = `<div class="card"><div class="loader"><div class="orbit"></div></div></div>`;
  paperQuestions(id).then((qs) => {
    if (!el.isConnected) return;
    el.innerHTML = `
      <div class="row wrap" style="margin-bottom:14px"><a class="btn sm" href="./#/pyq?kind=${info.kind}">${icon('left', 14)} All papers</a><span class="spacer"></span>
        <a class="btn sm ghost" href="${info.source}" target="_blank" rel="noopener">${icon('external', 14)} Official PDF</a>
        ${qs.length ? `<a class="btn sm primary" href="./#/quiz?pyq=${id}&practice=0">${icon('play', 14)} Take this paper</a>` : ''}</div>
      ${qs.length ? `<div class="stack" style="gap:14px">${qs.map((q) => {
        const s = subjectById(q.subject);
        return `<div class="card">
          <div class="row between" style="margin-bottom:10px"><span class="q-num" style="font-size:18px">Q${q.n}</span><span class="tag"><span class="dot" style="background:${s.color}"></span>${esc(s.short)}</span></div>
          <div class="stack" style="gap:12px">
            ${q.passage ? `<div class="q-passage">${esc(q.passage)}</div>` : ''}
            <div class="q-stem">${esc(q.stem)}</div>
            ${q.statements.length ? `<ol class="q-statements">${q.statements.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ol>` : ''}
            ${q.ask ? `<div class="q-ask">${esc(q.ask)}</div>` : ''}
            <div class="options">${q.options.map((o, i) => `<div class="opt"><span class="ol">${'abcd'[i]}</span><span>${esc(o)}</span></div>`).join('')}</div>
            <details><summary class="btn sm ghost" style="display:inline-flex">${icon('eye', 14)} Show answer</summary>
              <div class="explain" style="margin-top:10px"><b>Answer: (${'abcd'[q.answer]}) ${esc(q.options[q.answer])}</b>${esc(q.explanation)}</div></details>
          </div></div>`;
      }).join('')}</div>` : `<div class="card">${emptyState('file', 'This paper is coming soon', 'Meanwhile, read it in the official PDF.')}</div>`}`;
  });
}
