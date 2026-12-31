import { S, commit, subscribe, daysToExam, journeyProgress, notesDue, isBlank } from './store.js';
import { icon } from './icons.js';
import { $, esc, fmtClock, fmtDate, dateKey } from './utils.js';
import { openModal, toast } from './ui.js';
import * as timer from './timer.js';
import { checkReminders } from './reminders-engine.js';
import { subjectById } from './data.js';

import * as home from './views/home.js';
import * as dashboard from './views/dashboard.js';
import * as tracker from './views/tracker.js';
import * as study from './views/study.js';
import * as quiz from './views/quiz.js';
import * as pyq from './views/pyq.js';
import * as notes from './views/notes.js';
import * as resources from './views/resources.js';
import * as reminders from './views/reminders.js';
import * as settings from './views/settings.js';
import * as profile from './views/profile.js';
import * as syllabus from './views/syllabus.js';
import * as news from './views/news.js';
import * as magazines from './views/magazines.js';
import * as faq from './views/faq.js';
import * as contact from './views/contact.js';
import { initCloud, cloud, onCloudChange } from './cloud.js';

const ROUTES = {
  home: { title: 'Welcome', icon: 'home', view: home, hidden: true }, // landing page, not in the nav
  dashboard: { title: 'Dashboard', icon: 'home', view: dashboard, group: 'Plan', tab: 'Home' },
  tracker: { title: 'Daily Tracker', icon: 'tracker', view: tracker, group: 'Plan', tab: 'Tracker', sub: 'Plan the day, build habits, review consistency' },
  study: { title: 'Study Hours', icon: 'timer', view: study, group: 'Plan', tab: 'Timer', sub: 'Focus timer, logs and analytics' },
  reminders: { title: 'Reminders', icon: 'bell', view: reminders, group: 'Plan', sub: 'Never miss your routine' },
  news: { title: 'Current Affairs', icon: 'globe', view: news, group: 'Learn', tab: 'News', sub: 'Today\'s UPSC-relevant news, from trusted sources' },
  magazines: { title: 'Magazines', icon: 'file', view: magazines, group: 'Learn', sub: 'Monthly current affairs magazines' },
  syllabus: { title: 'Study Material', icon: 'book', view: syllabus, group: 'Learn', tab: 'Study', sub: 'The UPSC CSE syllabus, topic by topic, with study notes' },
  quiz: { title: 'Quiz', icon: 'sparkles', view: quiz, group: 'Learn', tab: 'Quiz', sub: 'UPSC Prelims & Mains practice: AI-generated on any topic, or offline sets for every syllabus topic' },
  pyq: { title: 'Previous Year Papers', icon: 'bookmark', view: pyq, group: 'Learn', sub: 'UPSC Prelims GS Paper I and CSAT, 2016 and 2018–2026, as MCQs' },
  notes: { title: 'Notes', icon: 'notes', view: notes, group: 'Learn', tab: 'Notes', sub: 'Your notebook with spaced revision' },
  resources: { title: 'Resources', icon: 'library', view: resources, group: 'Learn', sub: 'Curated sources and your own reading list' },
  profile: { title: 'Profile', icon: 'user', view: profile, group: 'You', sub: 'Your account, goal and journey so far' },
  settings: { title: 'Settings', icon: 'settings', view: settings, group: 'You', sub: 'AI, appearance and data' },
  contact: { title: 'Contact', icon: 'mail', view: contact, group: 'You', sub: 'Feedback, issues and ideas: we read every message' },
  faq: { title: 'FAQs', icon: 'info', view: faq, group: 'You', sub: 'Answers about the app, your data and the UPSC exam' },
};

/* ---------- Navigation ---------- */
function renderNav() {
  const due = notesDue().length;
  let html = '';
  let group = '';
  for (const [k, r] of Object.entries(ROUTES)) {
    if (r.hidden) continue;
    if (r.group !== group) {
      group = r.group;
      html += `<div class="nav-label">${group}</div>`;
    }
    const badge = k === 'notes' && due ? `<span class="badge" title="Notes due for revision">${due}</span>` : '';
    html += `<a href="#/${k}" data-route="${k}">${icon(r.icon, 19)}<span>${r.title}</span>${badge}</a>`;
  }
  $('#nav').innerHTML = html;
  $('#tabbar').innerHTML = Object.entries(ROUTES)
    .filter(([, r]) => r.tab)
    .map(([k, r]) => `<a href="#/${k}" data-route="${k}">${icon(r.icon, 20)}<span>${r.tab}</span></a>`)
    .join('');
  $('#settingsBtn').innerHTML = icon('settings', 18);
  $('#remBtn').innerHTML = icon('bell', 18);
  markActive();
}
function markActive() {
  const cur = parseHash().route;
  const tabOf = { magazines: 'news', pyq: 'quiz', home: 'dashboard' }[cur] || cur; // magazines lives under the News tab on mobile, PYQs under Quiz
  document.querySelectorAll('[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === cur || (a.closest('#tabbar') && a.dataset.route === tabOf)));
}

function renderCountdown() {
  const d = daysToExam();
  const p = journeyProgress();
  $('#countdownCard').innerHTML = `
    <div class="lbl">Days to Prelims</div>
    <div class="big">${d}</div>
    <div class="sub">${fmtDate(S().profile.examDate, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
    <div class="bar"><i style="width:${(p * 100).toFixed(1)}%"></i></div>`;
}

function renderAccountBtn() {
  const btn = $('#accountBtn');
  const c = cloud();
  const u = c.user;
  btn.dataset.sync = u ? c.status : '';
  const name = S().profile.name || u?.user_metadata?.full_name || u?.email || '';
  if (u?.user_metadata?.avatar_url) btn.innerHTML = `<img src="${esc(u.user_metadata.avatar_url)}" alt="" referrerpolicy="no-referrer">`;
  else if (u) btn.innerHTML = `<span class="avatar">${esc((name[0] || '?').toUpperCase())}</span>`;
  else btn.innerHTML = icon('user', 18);
  btn.title = u ? `Profile · ${u.email || 'signed in'}` : 'Profile · sign in to save your progress';
}

function renderThemeBtn() {
  const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  $('#themeBtn').innerHTML = icon(dark ? 'sun' : 'moon', 18);
}
export function applyTheme() {
  const t = S().settings.theme;
  if (t === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  renderThemeBtn();
}
$('#themeBtn').addEventListener('click', () => {
  const isDark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  S().settings.theme = isDark ? 'light' : 'dark';
  commit();
  applyTheme();
});

/* ---------- Timer chip ---------- */
function renderTimerChip() {
  const t = S().timer;
  const chip = $('#timerChip');
  if (!t) {
    chip.hidden = true;
    return;
  }
  chip.hidden = false;
  chip.classList.toggle('paused', !t.running);
  const ms = t.mode === 'pomodoro' ? timer.phaseLength(t) - timer.elapsed(t) : timer.elapsed(t);
  const label = t.phase === 'break' ? 'Break' : subjectById(t.subject).short;
  chip.innerHTML = `<span class="pulse"></span>${fmtClock(ms)}<span style="opacity:.6;font-family:var(--font);font-size:12px">${esc(label)}</span>`;
}

/* ---------- Backup prompt for guests ---------- */
// Guests' progress lives only in this browser. Once they have something worth keeping, suggest a free sign-in.
// "Not now" snoozes it for 7 days on this device (localStorage, not synced: it only matters while signed out).
const NUDGE_KEY = 'yib:nudge';
const NUDGE_SNOOZE = 7 * 864e5;
function worthBackingUp() {
  const st = S();
  const mins = (st.sessions || []).reduce((a, x) => a + (x.minutes || 0), 0);
  const tasks = Object.values(st.tasks || {}).reduce((a, l) => a + (l?.length || 0), 0);
  return mins >= 60 || (st.quizzes || []).length >= 1 || (st.notes || []).length >= 1 || tasks >= 1 || Object.keys(st.syllabus?.status || {}).length >= 3;
}
function renderNudge() {
  const box = $('#nudge');
  const c = cloud();
  const snoozed = Date.now() - Number(localStorage.getItem(NUDGE_KEY) || 0) < NUDGE_SNOOZE;
  const show = c.configured && !c.user && !snoozed && parseHash().route !== 'home' && parseHash().route !== 'profile' && worthBackingUp();
  if (!show) {
    box.innerHTML = '';
    return;
  }
  if (box.firstChild) return; // already showing
  box.innerHTML = `
    <div class="nudge" role="status">
      <span class="nudge-ico">${icon('cloud', 18)}</span>
      <div class="nudge-text"><b>Back up your progress? Sign in free.</b><span>Right now it's saved only in this browser. Signing in keeps it safe and synced across your phone, tablet and laptop.</span></div>
      <a class="btn sm accent" href="#/profile">Sign in free</a>
      <button class="btn sm ghost" data-nudge-later>Not now</button>
    </div>`;
  box.querySelector('[data-nudge-later]').addEventListener('click', () => {
    localStorage.setItem(NUDGE_KEY, String(Date.now()));
    renderNudge();
  });
}

/* ---------- Router ---------- */
let unmount = null;
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, q = ''] = h.split('?');
  // The bare site URL shows the landing page to first-time visitors and the dashboard to everyone else.
  const route = ROUTES[path] ? path : !path && firstVisit() ? 'home' : 'dashboard';
  return { route, params: Object.fromEntries(new URLSearchParams(q)) };
}
const firstVisit = () => !S().profile.onboarded && isBlank();
const LANDING_TITLE = 'YourIASBuddy · Free UPSC preparation: PYQs, notes, quizzes and study planner';
function navigate() {
  const { route, params } = parseHash();
  const r = ROUTES[route];
  if (typeof unmount === 'function') unmount();
  unmount = null;
  const viewEl = $('#view');
  const fresh = viewEl.cloneNode(false); // drop old listeners
  viewEl.replaceWith(fresh);
  document.title = route === 'home' ? LANDING_TITLE : `${r.title} · YourIASBuddy`;
  $('#app').classList.toggle('is-landing', route === 'home');
  $('#pageTitle').textContent = route === 'home' ? '' : r.title; // the landing page's own h1 is its heading
  $('#pageSub').textContent = r.sub || '';
  markActive();
  renderNudge();
  unmount = r.view.mount(fresh, params, { setSub: (t) => ($('#pageSub').textContent = t) });
  window.scrollTo({ top: 0 });
}
window.addEventListener('hashchange', navigate);

/* ---------- Onboarding ---------- */
function onboarding() {
  const p = S().profile;
  openModal({
    title: 'Welcome',
    body: `
      <div class="onboard-hero"><div class="brand onboard-brand"><img class="brand-mark" src="assets/img/logo-mark.png" alt="" width="64" height="64"><span class="brand-text"><span class="brand-name">Your<b>IAS</b>Buddy<i>.com</i></span><span class="brand-tag">Prepare · Learn · Revise · Crack UPSC</span></span></div><h3>Your UPSC journey, organised.</h3>
      <p class="muted" style="margin:6px 0 18px">Tracker, focus timer, reminders, notes, resources and AI quizzes — all in one calm place. ${cloud().configured ? 'Already have an account? Sign in to bring back your progress.' : 'Your data stays on this device.'}</p></div>
      <div class="stack">
        <div class="field"><label for="obName">What should we call you?</label><input class="input" id="obName" placeholder="Your name" value="${esc(p.name)}"></div>
        <div class="grid g-2" style="gap:12px">
          <div class="field"><label for="obExam">Prelims date</label><input class="input" type="date" id="obExam" value="${p.examDate}"></div>
          <div class="field"><label for="obTarget">Daily study target (hours)</label><input class="input" type="number" min="1" max="16" id="obTarget" value="${p.dailyTarget}"></div>
        </div>
        <p class="hint">CSE Prelims 2027 is pre-filled as 23 May 2027 — update it once UPSC publishes the official calendar.</p>
      </div>`,
    foot: `${cloud().configured && !cloud().user ? `<a class="btn ghost lg" href="#/profile" data-close>Sign in</a>` : ''}<button class="btn accent lg block" id="obGo" style="flex:1">Start preparing ${icon('arrow', 18)}</button>`,
    onMount(m, close) {
      m.querySelector('a[href="#/profile"]')?.addEventListener('click', () => {
        p.onboarded = true; // they'll set up their profile after signing in
        commit();
      });
      m.querySelector('#obGo').addEventListener('click', () => {
        p.name = m.querySelector('#obName').value.trim();
        p.examDate = m.querySelector('#obExam').value || p.examDate;
        p.dailyTarget = Math.max(1, Math.min(16, Number(m.querySelector('#obTarget').value) || 8));
        p.startDate = p.startDate || dateKey();
        p.onboarded = true;
        commit();
        close();
        if (location.hash.startsWith('#/dashboard')) navigate();
        else location.hash = '#/dashboard';
        toast(`Welcome aboard${p.name ? ', ' + p.name : ''}!`, 'good', 'Tip: start a focus session from Study Hours.');
      });
    },
  });
}

/* ---------- Boot ---------- */
$('#year').textContent = new Date().getFullYear();
renderNav();
renderCountdown();
applyTheme();
renderTimerChip();
renderAccountBtn();
navigate();
onCloudChange(() => { renderAccountBtn(); renderNudge(); });
// Cloud data replaced what was on this device (sign-in on a new device, edits from another device, sign-out).
window.addEventListener('yib:datareplaced', () => {
  renderNav();
  renderCountdown();
  applyTheme();
  renderTimerChip();
  renderAccountBtn();
  navigate();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', renderThemeBtn);

let lastNavDue = notesDue().length;
subscribe(() => {
  renderCountdown();
  renderNudge();
  renderTimerChip();
  renderAccountBtn();
  const due = notesDue().length;
  if (due !== lastNavDue) {
    lastNavDue = due;
    renderNav();
  }
});

let n = 0;
setInterval(() => {
  timer.tick();
  renderTimerChip();
  window.dispatchEvent(new Event('yib:tick'));
  if (++n % 15 === 0) checkReminders();
}, 1000);
checkReminders();

// Restore a signed-in user's data before deciding whether this is a first visit.
Promise.race([initCloud(), new Promise((r) => setTimeout(r, 6000))])
  .catch((e) => console.warn(e))
  .finally(() => {
    renderAccountBtn();
    // Ask for name and exam date on the dashboard only: visitors arriving on the landing page or a deep link explore first.
    if (!S().profile.onboarded && parseHash().route === 'dashboard' && !document.querySelector('.modal-backdrop')) onboarding();
  });
// The landing page's "Start preparing" buttons.
window.addEventListener('yib:onboard', () => {
  if (S().profile.onboarded) location.hash = '#/dashboard';
  else if (!document.querySelector('.modal-backdrop')) onboarding();
});
