// Landing page for first-time visitors (and anyone who opens #/home): what the app offers, a real UPSC question to try, then a sign-up-free start.
// Numbers here are real counts of the bundled content: update them when content grows.
import { S, daysToExam } from '../store.js';
import { icon } from '../icons.js';
import { esc, fmtDate } from '../utils.js';
import { toast } from '../ui.js';
import { paperQuestions, papers } from '../pyq.js';
import { subjectById } from '../data.js';
import { cloudConfigured } from '../config.js';

const STATS = [
  ['1,980', 'real UPSC Prelims questions', 'GS I + CSAT, every year 2016–2026'],
  ['3,780', 'practice MCQs', '30 for every syllabus topic'],
  ['126', 'syllabus topics', 'with crisp key notes'],
  ['₹0', 'forever free', 'start without an account'],
];

const FEATURES = [
  ['pyq', 'bookmark', 'Previous year papers', 'Eleven years of Prelims GS I and CSAT (2016–2026), with answers and clear explanations. Take a full timed paper or practise by subject.', 'var(--accent-soft)', 'var(--accent)'],
  ['syllabus', 'book', 'Full syllabus with notes', 'Every GS topic, laid out the UPSC way, with key facts, Prelims angles, Mains angles and common traps.', 'var(--info-soft)', 'var(--info)'],
  ['quiz', 'sparkles', 'Quizzes, offline and AI', 'Thirty ready questions per topic that work without internet, plus free AI quizzes and Mains answer practice.', 'var(--good-soft)', 'var(--good)'],
  ['study', 'timer', 'Focus timer & analytics', 'Pomodoro or stopwatch by subject. See your hours, streaks and weekly trend at a glance.', 'var(--warn-soft)', 'var(--warn)'],
  ['tracker', 'tracker', 'Daily planner & habits', 'Plan the day, tick off tasks and build the newspaper, revision and answer-writing habits.', 'var(--accent-soft)', 'var(--accent)'],
  ['notes', 'revise', 'Notes with spaced revision', 'Write notes by subject. The app tells you when each one is due for revision, so nothing fades.', 'var(--info-soft)', 'var(--info)'],
  ['news', 'globe', 'Daily current affairs', 'Trusted daily sources and monthly magazines in one place, with your reading tracked.', 'var(--good-soft)', 'var(--good)'],
  ['reminders', 'bell', 'Gentle reminders', 'Nudges for your routine: newspaper at 7, revision at 9, answer writing on Sundays.', 'var(--warn-soft)', 'var(--warn)'],
];

const STEPS = [
  ['Set your target', 'Add your Prelims date and daily study hours. The countdown and plan adjust to you.'],
  ['Study topic by topic', 'Read key notes, mark topics done and log focused hours against each subject.'],
  ['Practise and revise', 'Solve PYQs and topic quizzes, review mistakes, and revise notes when they fall due.'],
];

const FAQ = [
  ['Is YourIASBuddy really free?', 'Yes. Everything is free, including the PYQs, notes and quizzes. AI quizzes have a small daily allowance so the service stays free for everyone.'],
  ['Do I need to create an account?', 'No. Open the app and start: your progress is saved on this device. Sign in (free) to back it up and sync it across your phone, tablet and laptop, so clearing your browser won’t lose it.'],
  ['Are the PYQ answers official?', 'The questions are copied exactly from UPSC’s official papers. The answers and explanations are ours, and any we are unsure of are clearly marked.'],
  ['Does it work in Hindi?', 'AI quizzes and answers can be generated in Hindi. The static notes and question banks are in English for now.'],
];

// A real GS I question that changes every day: same for everyone on a given date, so it's worth coming back for.
async function questionOfTheDay() {
  const list = papers('gs1').filter((p) => p.ready);
  const day = Math.floor((Date.now() + 5.5 * 3600e3) / 864e5); // IST day number
  for (let tries = 0; tries < 4; tries++) {
    const paper = list[(day + tries) % list.length];
    const qs = (await paperQuestions(paper.id)).filter((q) => !q.passage && !q.explanation.startsWith('Answer not certain') && (q.stem + q.statements.join(' ')).length < 520);
    if (qs.length) return { q: qs[(day * 7919) % qs.length], paper };
  }
  return null;
}

export function mount(el) {
  const p = S().profile;
  const days = daysToExam();
  const examYear = new Date(p.examDate).getFullYear() || 2027;
  let qotd = null;
  let picked = null;

  el.innerHTML = `
  <div class="lp">
    <section class="lp-hero">
      <div class="lp-hero-main">
        <div class="lp-pill"><span class="lp-dot"></span>Free · Start without signing up · Built for UPSC CSE</div>
        <h1>Your UPSC preparation, <br>finally in <em>one calm place.</em></h1>
        <p class="lead">Eleven years of real Prelims papers, notes for every syllabus topic, thousands of practice MCQs and a planner that keeps you consistent. Everything an aspirant needs, at zero cost.</p>
        <div class="lp-cta">
          <button class="btn accent lg" data-start>${icon('arrow', 18)} Start preparing free</button>
          <a class="btn lg lp-btn-ghost" href="#lp-try" data-scroll="lp-try">${icon('target', 18)} Try today’s real PYQ</a>
        </div>
        <ul class="lp-trust">
          <li>${icon('check', 15)} Progress saved on your device</li>
          <li>${icon('check', 15)} Your data stays private</li>
          <li>${icon('check', 15)} Phone, tablet and laptop</li>
        </ul>
      </div>
      <aside class="lp-count" aria-label="Countdown to Prelims">
        <div class="l">Prelims ${examYear} in</div>
        <div class="n">${days}</div>
        <div class="d">days · ${esc(fmtDate(p.examDate, { day: 'numeric', month: 'long', year: 'numeric' }))}</div>
        <div class="lp-count-note">${days > 300 ? 'Enough time to cover the syllabus twice, if you start now.' : days > 120 ? 'The right time to move from reading to practice.' : 'Every PYQ you solve now counts.'}</div>
      </aside>
    </section>

    <section class="lp-stats">
      ${STATS.map(([n, l, s]) => `<div class="lp-stat"><b>${n}</b><span>${l}</span><small>${s}</small></div>`).join('')}
    </section>

    <section class="lp-section lp-try" id="lp-try">
      <div class="lp-head">
        <div class="eyebrow">Question of the day</div>
        <h3>Can you crack this real UPSC question?</h3>
        <p class="muted">A new question from an actual Prelims paper every day. Pick an answer to see the explanation.</p>
      </div>
      <div class="card lp-q" id="lpQ"><div class="lp-skel"></div><div class="lp-skel short"></div><div class="lp-skel"></div></div>
    </section>

    <section class="lp-section">
      <div class="lp-head">
        <div class="eyebrow">Everything in one app</div>
        <h3>Stop juggling ten tabs and five apps.</h3>
        <p class="muted">Study material, practice, planning and revision, designed together for the UPSC journey.</p>
      </div>
      <div class="lp-features">
        ${FEATURES.map(([r, ic, t, d, bg, c]) => `
          <a class="lp-feature" href="#/${r}">
            <span class="ql-ico" style="background:${bg};color:${c}">${icon(ic, 20)}</span>
            <b>${t}</b><span>${d}</span>
            <em>Open ${icon('right', 14)}</em>
          </a>`).join('')}
      </div>
    </section>

    <section class="lp-section">
      <div class="lp-head">
        <div class="eyebrow">How it works</div>
        <h3>Three steps to a steady routine.</h3>
      </div>
      <ol class="lp-steps">
        ${STEPS.map(([t, d], i) => `<li><span class="lp-step-n">${i + 1}</span><b>${t}</b><span>${d}</span></li>`).join('')}
      </ol>
    </section>

    <section class="lp-section lp-split">
      <div class="lp-head">
        <div class="eyebrow">Questions aspirants ask</div>
        <h3>Good to know.</h3>
        <p class="muted">More answers about the app and the exam in <a href="#/faq">FAQs</a>.</p>
      </div>
      <div class="lp-faq">
        ${FAQ.map(([q, a], i) => `<details ${i === 0 ? 'open' : ''}><summary>${q}${icon('plus', 16)}</summary><p>${a}</p></details>`).join('')}
      </div>
    </section>

    <section class="lp-final">
      <div>
        <h3>Start today. Your future self will thank you.</h3>
        <p>It takes ten seconds and you can start without an account. ${cloudConfigured() ? 'Sign in free any time to back up your progress.' : ''}</p>
      </div>
      <div class="lp-cta">
        <button class="btn accent lg" data-start>${icon('arrow', 18)} Start preparing free</button>
        <button class="btn lg lp-btn-ghost" data-share>${icon('link', 17)} Share with your study group</button>
      </div>
    </section>
  </div>`;

  function drawQ() {
    const box = el.querySelector('#lpQ');
    if (!box) return;
    if (!qotd) {
      box.innerHTML = `<p class="muted">Today’s question couldn’t load. <a href="#/pyq">Browse all previous year papers</a> instead.</p>`;
      return;
    }
    const { q, paper } = qotd;
    const done = picked !== null;
    const sub = subjectById(q.subject);
    box.innerHTML = `
      <div class="lp-q-meta"><span class="tag">UPSC Prelims ${paper.year} · Q${q.n}</span><span class="tag" style="color:${sub.color}">${esc(sub.short)}</span></div>
      ${q.stem ? `<p class="lp-q-stem">${esc(q.stem)}</p>` : ''}
      ${q.statements.length ? `<ol class="lp-q-st">${q.statements.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
      ${q.ask ? `<p class="lp-q-stem">${esc(q.ask)}</p>` : ''}
      <div class="lp-opts">
        ${q.options.map((o, i) => `<button class="lp-opt ${done ? (i === q.answer ? 'right' : i === picked ? 'wrong' : 'dim') : ''}" data-opt="${i}" ${done ? 'disabled' : ''}>
          <span class="lp-opt-k">${'abcd'[i]}</span><span>${esc(o)}</span>${done && i === q.answer ? icon('check', 16) : done && i === picked ? icon('x', 16) : ''}</button>`).join('')}
      </div>
      ${done ? `
        <div class="lp-q-exp ${picked === q.answer ? 'good' : 'bad'}">
          <b>${picked === q.answer ? 'Correct! Well done.' : `Not quite. The answer is (${'abcd'[q.answer]}).`}</b>
          <p>${esc(q.explanation)}</p>
        </div>
        <div class="lp-cta">
          <a class="btn accent" href="#/quiz?pyq=${paper.id}&practice=1">${icon('play', 16)} Solve the full ${paper.year} paper</a>
          <a class="btn ghost" href="#/pyq">All eleven years ${icon('right', 15)}</a>
        </div>` : `<p class="hint" style="margin-top:12px">Answer key by YourIASBuddy, from the official UPSC paper.</p>`}`;
  }

  el.addEventListener('click', async (e) => {
    const opt = e.target.closest('[data-opt]');
    if (opt && picked === null) {
      picked = Number(opt.dataset.opt);
      drawQ();
      return;
    }
    if (e.target.closest('[data-start]')) {
      window.dispatchEvent(new Event('yib:onboard'));
      return;
    }
    const sc = e.target.closest('[data-scroll]');
    if (sc) {
      e.preventDefault(); // a plain #id would be read as a route
      el.querySelector('#' + sc.dataset.scroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (e.target.closest('[data-share]')) {
      const url = location.origin + location.pathname;
      const text = 'YourIASBuddy: free UPSC PYQs, notes, quizzes and a study planner, all in one place.';
      try {
        if (navigator.share) await navigator.share({ title: 'YourIASBuddy', text, url });
        else {
          await navigator.clipboard.writeText(`${text} ${url}`);
          toast('Link copied', 'good', 'Paste it in your study group.');
        }
      } catch { /* share sheet closed */ }
    }
  });

  questionOfTheDay()
    .then((r) => { qotd = r; })
    .catch(() => {})
    .finally(() => el.isConnected && drawQ());
}
