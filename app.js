/* ═══════════════════════════════════════════════════════════════════════════
   Daily Discipline Tracker — app.js
   Full application logic: data, state, rendering, charts, analytics
═══════════════════════════════════════════════════════════════════════════ */

'use strict';

// ── Constants ─────────────────────────────────────────────────────────────────
const STORAGE_KEYS = {
  HABITS: 'ddt_habits',
  LOGS: 'ddt_logs',
  THEME: 'ddt_theme',
  ONBOARDING: 'ddt_onboarding',
};

const DEFAULT_HABITS = [
  { id: 1, name: 'Wake-up 6AM',    emoji: '☀️', color: '#FFCA28', active: true, isDefault: true },
  { id: 2, name: 'Workout',        emoji: '💪', color: '#03DAC6', active: true, isDefault: true },
  { id: 3, name: 'Drink 3Ltr Water',emoji:'💧', color: '#42A5F5', active: true, isDefault: true },
  { id: 4, name: '4 Eggs',         emoji: '🥚', color: '#FFB300', active: true, isDefault: true },
  { id: 5, name: 'No Alcohol',     emoji: '🚫', color: '#EF5350', active: true, isDefault: true },
  { id: 6, name: 'No Junk',        emoji: '🍔', color: '#E91E63', active: true, isDefault: true },
  { id: 7, name: 'Read Books',     emoji: '📚', color: '#9C27B0', active: true, isDefault: true },
  { id: 8, name: '7Hrs Sleep',     emoji: '😴', color: '#2196F3', active: true, isDefault: true },
];

const QUOTES = [
  { text: 'We are what we repeatedly do. Excellence is not an act, but a habit.', author: 'Aristotle' },
  { text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
  { text: 'Motivation gets you started. Habit keeps you going.', author: 'Jim Ryun' },
  { text: 'Your future is created by what you do today, not tomorrow.', author: 'Robert Kiyosaki' },
  { text: 'Discipline is the bridge between goals and accomplishment.', author: 'Jim Rohn' },
  { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
  { text: 'Push yourself, because no one else is going to do it for you.', author: 'Unknown' },
  { text: 'Small daily improvements are the key to staggering long-term results.', author: 'Unknown' },
  { text: 'Don\'t watch the clock; do what it does. Keep going.', author: 'Sam Levenson' },
  { text: 'A year from now you may wish you had started today.', author: 'Karen Lamb' },
  { text: 'Great things never come from comfort zones.', author: 'Unknown' },
  { text: 'Dream it. Wish it. Do it.', author: 'Unknown' },
  { text: 'The harder you work for something, the greater you\'ll feel when you achieve it.', author: 'Unknown' },
  { text: 'Don\'t stop when you\'re tired. Stop when you\'re done.', author: 'Unknown' },
  { text: 'Wake up with determination. Go to bed with satisfaction.', author: 'Unknown' },
];

const EMOJI_OPTIONS = ['⭐','💪','🧘','📚','🏃','🥗','💧','🎯','🛌','🧠','❤️','🎵','🌿','🏊','🚴',
                       '✍️','🍎','☀️','🌙','🤸','🏋️','🚶','🧹','🥤','🥛','🥚','✨','😴','🚫','🔥'];

const COLOR_OPTIONS = ['#6C63FF','#03DAC6','#4CAF50','#FF9800','#E91E63','#2196F3',
                       '#FF5722','#9C27B0','#FFB300','#00BCD4','#8BC34A','#F44336'];

// ── State ─────────────────────────────────────────────────────────────────────
let state = {
  habits: [],
  logs: {}, // { 'YYYY-MM-DD': { habitId: bool, ... } }
  activeTab: 'today',
  calendarDate: new Date(),
  habitForm: { editId: null, emoji: '⭐', color: '#6C63FF' },
  charts: { weekly: null, monthly: null, trend: null },
};

// ── Storage Helpers ───────────────────────────────────────────────────────────
const load = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
};
const save = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} };

// ── Date Helpers ──────────────────────────────────────────────────────────────
const toISO = d => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const todayISO = () => toISO(new Date());

const parseISO = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };

const formatDate = (d, opts = {}) =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', ...opts }).format(d);

const formatShort = d =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);

const daysBetween = (a, b) =>
  Math.round(Math.abs(b - a) / 86400000);

// ── Score Calculator ──────────────────────────────────────────────────────────
function calcScore(completed, total) {
  if (total === 0) return { emoji: '⚠️', label: 'No Habits', sub: 'Add habits to start!', color: '#9991BB', pct: 0 };
  const pct = completed / total;
  if (pct >= 1.0) return { emoji: '🔥', label: 'Excellent Day!', sub: 'Perfect score! You crushed it!', color: '#FF6B35', pct: 100 };
  if (pct >= 0.875) return { emoji: '💯', label: 'Great Day!', sub: 'Almost perfect!', color: '#00BFA5', pct: Math.round(pct*100) };
  if (pct >= 0.75) return { emoji: '👍', label: 'Not Bad!', sub: 'Good progress!', color: '#42A5F5', pct: Math.round(pct*100) };
  if (pct >= 0.625) return { emoji: '🙂', label: 'Average', sub: 'Can do better!', color: '#FFB300', pct: Math.round(pct*100) };
  return { emoji: '⚠️', label: 'Needs Improvement', sub: 'Keep pushing!', color: '#EF5350', pct: Math.round(pct*100) };
}

// ── Streak Calculator ─────────────────────────────────────────────────────────
function calcStreaks() {
  const threshold = 5;
  const allDates = Object.keys(state.logs).sort().reverse();
  const today = todayISO();
  const yesterday = toISO(new Date(Date.now() - 86400000));

  let current = 0;
  let longest = 0;
  let tempStreak = 0;
  let prevDate = null;

  // Calculate longest
  const sorted = [...allDates].sort();
  for (const dateStr of sorted) {
    const completed = getCompletedCount(dateStr);
    if (completed >= threshold) {
      if (prevDate) {
        const d1 = parseISO(prevDate), d2 = parseISO(dateStr);
        if (daysBetween(d1, d2) === 1) { tempStreak++; }
        else { tempStreak = 1; }
      } else { tempStreak = 1; }
      if (tempStreak > longest) longest = tempStreak;
    } else {
      tempStreak = 0;
    }
    prevDate = dateStr;
  }

  // Calculate current
  let checkDate = today;
  const startDates = [today, yesterday];
  let started = false;

  for (let i = 0; i < 365; i++) {
    const d = toISO(new Date(Date.now() - i * 86400000));
    if (i === 0 || i === 1) {
      // Allow today or yesterday as start
      if (getCompletedCount(d) >= threshold) { started = true; current++; continue; }
      else if (i === 0) { continue; } // today not done yet, check yesterday
      else { break; }
    }
    if (!started) break;
    if (getCompletedCount(d) >= threshold) { current++; }
    else break;
  }

  return { current, longest };
}

function getCompletedCount(dateStr) {
  const log = state.logs[dateStr] || {};
  return Object.values(log).filter(Boolean).length;
}

function getTotalActiveHabits() {
  return state.habits.filter(h => h.active).length;
}

// ── Data Init ─────────────────────────────────────────────────────────────────
function initData() {
  state.habits = load(STORAGE_KEYS.HABITS, DEFAULT_HABITS);
  state.logs = load(STORAGE_KEYS.LOGS, {});
  const theme = load(STORAGE_KEYS.THEME, 'dark');
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('theme-switch').checked = theme === 'dark';
  document.getElementById('theme-sub').textContent = theme === 'dark' ? 'Dark theme active' : 'Light theme active';
}

function saveData() {
  save(STORAGE_KEYS.HABITS, state.habits);
  save(STORAGE_KEYS.LOGS, state.logs);
}

// ── Onboarding ────────────────────────────────────────────────────────────────
function initOnboarding() {
  const done = load(STORAGE_KEYS.ONBOARDING, false);
  if (done) return;

  const overlay = document.getElementById('onboarding');
  overlay.classList.remove('hidden');

  let page = 0;
  const slides = overlay.querySelectorAll('.ob-slide');
  const dots = overlay.querySelectorAll('.ob-dot');
  const nextBtn = document.getElementById('ob-next');
  const skipBtn = document.getElementById('ob-skip');

  function goTo(n) {
    slides[page].classList.remove('active');
    dots[page].classList.remove('active');
    page = n;
    slides[page].classList.add('active');
    dots[page].classList.add('active');
    nextBtn.textContent = page === slides.length - 1 ? '🚀 Start Tracking!' : 'Next →';
  }

  nextBtn.onclick = () => {
    if (page < slides.length - 1) goTo(page + 1);
    else finishOnboarding();
  };

  skipBtn.onclick = finishOnboarding;
  dots.forEach((dot, i) => { dot.onclick = () => goTo(i); });

  function finishOnboarding() {
    overlay.classList.add('hidden');
    save(STORAGE_KEYS.ONBOARDING, true);
  }
}

// ── Theme ─────────────────────────────────────────────────────────────────────
function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  const sw = document.getElementById('theme-switch');

  function applyTheme(dark) {
    const theme = dark ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    save(STORAGE_KEYS.THEME, theme);
    document.getElementById('theme-sub').textContent = dark ? 'Dark theme active' : 'Light theme active';
    sw.checked = dark;
    renderCharts();
  }

  toggle.onclick = () => applyTheme(document.documentElement.getAttribute('data-theme') !== 'dark');
  sw.onchange = () => applyTheme(sw.checked);
}

// ── Navigation ────────────────────────────────────────────────────────────────
function initNav() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      switchTab(tab);
    });
  });
}

function switchTab(tab) {
  // Update state
  state.activeTab = tab;

  // Update panels
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');

  // Update nav buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  // Lazy render
  if (tab === 'today') renderToday();
  if (tab === 'history') renderHistory();
  if (tab === 'analytics') { renderAnalytics(); setTimeout(renderCharts, 100); }
}

// ── TODAY ─────────────────────────────────────────────────────────────────────
function renderToday() {
  // Header date
  document.getElementById('header-date').textContent =
    new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());

  // Get today's log
  const today = todayISO();
  if (!state.logs[today]) state.logs[today] = {};

  const activeHabits = state.habits.filter(h => h.active);
  const total = activeHabits.length;
  const completed = activeHabits.filter(h => state.logs[today][h.id]).length;

  // Progress ring
  drawProgressRing(completed, total);

  // Score
  const score = calcScore(completed, total);
  const scoreCard = document.getElementById('score-card');
  document.getElementById('score-emoji').textContent = score.emoji;
  document.getElementById('score-label').textContent = score.label;
  document.getElementById('score-sub').textContent = score.sub;
  document.getElementById('score-badge').textContent = `${score.pct}%`;
  scoreCard.style.background = `${score.color}18`;
  scoreCard.style.borderColor = `${score.color}40`;
  document.getElementById('score-badge').style.background = `${score.color}28`;
  document.getElementById('score-badge').style.color = score.color;
  document.getElementById('score-label').style.color = score.color;

  // Streak
  const { current, longest } = calcStreaks();
  document.getElementById('streak-count').textContent = current;
  document.getElementById('streak-best').textContent = `Best: ${longest} days`;
  const onFire = current >= 7;
  document.getElementById('streak-fire').textContent = onFire ? '🔥' : '⚡';
  document.getElementById('streak-banner').classList.toggle('on-fire', onFire);
  document.getElementById('streak-on-fire').classList.toggle('hidden', !onFire);

  // Quote
  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const q = QUOTES[dayOfYear % QUOTES.length];
  document.getElementById('quote-text').textContent = `"${q.text}"`;
  document.getElementById('quote-author').textContent = `— ${q.author}`;

  // Habits label
  document.getElementById('habits-done-label').textContent = `${completed} done`;

  // Render habit tiles
  renderHabitList();
}

function drawProgressRing(completed, total) {
  const canvas = document.getElementById('progress-ring');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const cx = W / 2, cy = H / 2;
  const r = 80;
  const stroke = 14;
  const pct = total > 0 ? completed / total : 0;

  ctx.clearRect(0, 0, W, H);

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  // Background ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = isDark ? 'rgba(108,99,255,0.15)' : 'rgba(108,99,255,0.1)';
  ctx.lineWidth = stroke;
  ctx.stroke();

  if (pct > 0) {
    // Gradient arc
    const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    if (pct >= 1.0) {
      grad.addColorStop(0, '#4CAF50');
      grad.addColorStop(1, '#8BC34A');
    } else if (pct >= 0.7) {
      grad.addColorStop(0, '#4A42CC');
      grad.addColorStop(1, '#6C63FF');
    } else if (pct >= 0.4) {
      grad.addColorStop(0, '#E65100');
      grad.addColorStop(1, '#FFB300');
    } else {
      grad.addColorStop(0, '#C62828');
      grad.addColorStop(1, '#EF5350');
    }

    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.strokeStyle = grad;
    ctx.lineWidth = stroke;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Center text
  document.getElementById('progress-pct').textContent = `${Math.round(pct * 100)}%`;
  document.getElementById('progress-label').textContent = `${completed} / ${total}`;
}

function renderHabitList() {
  const today = todayISO();
  const log = state.logs[today] || {};
  const activeHabits = state.habits.filter(h => h.active);
  const container = document.getElementById('habits-list');

  container.innerHTML = activeHabits.map((habit, i) => {
    const done = !!log[habit.id];
    return `
      <div class="habit-tile ${done ? 'completed' : ''}"
           id="habit-tile-${habit.id}"
           data-id="${habit.id}"
           style="animation-delay: ${i * 50}ms"
           role="checkbox"
           aria-checked="${done}"
           tabindex="0">
        <div class="habit-emoji-badge" style="background:${habit.color}20">
          ${habit.emoji}
        </div>
        <div class="habit-info">
          <span class="habit-name">${habit.name}</span>
          <span class="habit-status">${done ? 'Completed ✓' : 'Tap to complete'}</span>
        </div>
        <div class="habit-checkbox">
          <svg viewBox="0 0 24 24" fill="none"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
      </div>`;
  }).join('');

  // Attach events
  container.querySelectorAll('.habit-tile').forEach(tile => {
    const handler = () => toggleHabit(parseInt(tile.dataset.id));
    tile.addEventListener('click', handler);
    tile.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); handler(); } });
  });
}

function toggleHabit(habitId) {
  const today = todayISO();
  if (!state.logs[today]) state.logs[today] = {};
  state.logs[today][habitId] = !state.logs[today][habitId];
  saveData();

  // Haptic (if supported)
  if (navigator.vibrate) navigator.vibrate(30);

  // Animate tile
  const tile = document.getElementById(`habit-tile-${habitId}`);
  if (tile) {
    tile.style.transform = 'scale(0.97)';
    setTimeout(() => { tile.style.transform = ''; }, 150);
  }

  renderToday();
}

// ── HISTORY ───────────────────────────────────────────────────────────────────
function renderHistory() {
  renderCalendar();
  renderHistoryList();
}

function renderCalendar() {
  const d = state.calendarDate;
  const month = d.getMonth();
  const year = d.getFullYear();

  document.getElementById('calendar-month').textContent =
    new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(d);

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const today = new Date();
  const todayStr = todayISO();

  // Monday-based week offset
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6;

  const container = document.getElementById('cal-days');
  let html = '';

  // Leading empty cells
  for (let i = 0; i < startOffset; i++) {
    html += `<div class="cal-day other-month"></div>`;
  }

  // Days of month
  for (let day = 1; day <= lastDay.getDate(); day++) {
    const date = new Date(year, month, day);
    const dateStr = toISO(date);
    const isToday = dateStr === todayStr;
    const isFuture = date > today;
    const log = state.logs[dateStr];
    const completed = log ? Object.values(log).filter(Boolean).length : 0;
    const total = getTotalActiveHabits();
    const pct = total > 0 ? completed / total : 0;

    let bgColor = '', dotColor = '';
    if (log && !isFuture) {
      if (pct >= 1.0) { bgColor = '#4CAF5022'; dotColor = '#4CAF50'; }
      else if (pct >= 0.75) { bgColor = '#6C63FF22'; dotColor = '#6C63FF'; }
      else if (pct >= 0.5) { bgColor = '#FFB30022'; dotColor = '#FFB300'; }
      else if (pct > 0) { bgColor = '#EF535022'; dotColor = '#EF5350'; }
    }

    html += `
      <div class="cal-day${isToday ? ' today' : ''}${isFuture ? ' future' : ''}${log && !isFuture ? ' has-data' : ''}"
           style="${bgColor ? `background:${bgColor};color:${dotColor}` : ''}"
           data-date="${dateStr}"
           ${log && !isFuture ? `onclick="showDayDetail('${dateStr}')"` : ''}>
        ${day}
        ${dotColor && !isToday ? `<div class="cal-dot" style="background:${dotColor}"></div>` : ''}
      </div>`;
  }

  container.innerHTML = html;
}

function renderHistoryList() {
  const container = document.getElementById('history-list');
  const entries = Object.entries(state.logs)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 30);

  if (!entries.length) {
    container.innerHTML = `<div style="text-align:center;padding:32px;color:var(--text-muted)">
      <div style="font-size:40px;margin-bottom:12px">📋</div>
      <div>No history yet.<br>Start tracking today!</div>
    </div>`;
    return;
  }

  const total = getTotalActiveHabits();
  container.innerHTML = entries.map(([dateStr, log], i) => {
    const completed = Object.values(log).filter(Boolean).length;
    const score = calcScore(completed, total);
    const date = parseISO(dateStr);
    return `
      <div class="history-item" onclick="showDayDetail('${dateStr}')" style="animation-delay:${i*40}ms">
        <span class="history-emoji">${score.emoji}</span>
        <div class="history-info">
          <span class="history-date">${formatDate(date)}</span>
          <span class="history-sub">${completed}/${total} habits</span>
        </div>
        <span class="history-badge" style="background:${score.color}20;color:${score.color}">
          ${score.pct}%
        </span>
      </div>`;
  }).join('');
}

function showDayDetail(dateStr) {
  const log = state.logs[dateStr] || {};
  const date = parseISO(dateStr);
  const total = getTotalActiveHabits();
  const completed = Object.values(log).filter(Boolean).length;
  const score = calcScore(completed, total);

  document.getElementById('day-modal-date').textContent = formatDate(date);
  document.getElementById('day-score-emoji').textContent = score.emoji;
  document.getElementById('day-score-label').textContent = score.label;
  document.getElementById('day-score-pct').textContent = `${completed}/${total} habits • ${score.pct}%`;

  const activeHabits = state.habits.filter(h => h.active);
  document.getElementById('day-habits-list').innerHTML = activeHabits.map(habit => {
    const done = !!log[habit.id];
    return `
      <div class="day-habit-row">
        <span class="day-habit-emoji">${habit.emoji}</span>
        <span class="day-habit-name">${habit.name}</span>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="${done ? '#4CAF50' : 'rgba(255,255,255,0.06)'}"/>
          ${done ? '<polyline points="8 12 11 15 16 9" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
                 : '<line x1="8" y1="8" x2="16" y2="16" stroke="#EF5350" stroke-width="2"/><line x1="16" y1="8" x2="8" y2="16" stroke="#EF5350" stroke-width="2"/>'}
        </svg>
      </div>`;
  }).join('');

  openModal('day-modal');
}

// Calendar navigation
document.getElementById('cal-prev').onclick = () => {
  state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() - 1, 1);
  renderCalendar();
};
document.getElementById('cal-next').onclick = () => {
  const next = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() + 1, 1);
  if (next <= new Date()) { state.calendarDate = next; renderCalendar(); }
};

// ── ANALYTICS ─────────────────────────────────────────────────────────────────
function renderAnalytics() {
  const total = getTotalActiveHabits();
  const today = new Date();

  // Weekly avg (last 7 days)
  let weekTotal = 0, weekCount = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const dateStr = toISO(d);
    const log = state.logs[dateStr];
    if (log) { weekTotal += Object.values(log).filter(Boolean).length; weekCount++; }
  }
  const weeklyPct = weekCount > 0 && total > 0 ? Math.round(weekTotal / (weekCount * total) * 100) : 0;
  document.getElementById('stat-weekly').textContent = `${weeklyPct}%`;

  // Monthly avg (this month)
  let monthTotal = 0, monthCount = 0;
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  for (let d = new Date(monthStart); d <= today; d.setDate(d.getDate() + 1)) {
    const dateStr = toISO(new Date(d));
    const log = state.logs[dateStr];
    if (log) { monthTotal += Object.values(log).filter(Boolean).length; monthCount++; }
  }
  const monthlyPct = monthCount > 0 && total > 0 ? Math.round(monthTotal / (monthCount * total) * 100) : 0;
  document.getElementById('stat-monthly').textContent = `${monthlyPct}%`;

  // Streaks
  const { current, longest } = calcStreaks();
  document.getElementById('stat-streak').textContent = `${current}d`;
  document.getElementById('stat-best').textContent = `${longest}d`;

  // Habit performance (last 30 days)
  const last30 = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    last30.push(toISO(new Date(d)));
  }

  const activeHabits = state.habits.filter(h => h.active);
  const habitStats = activeHabits.map(habit => {
    let completedDays = 0;
    last30.forEach(dateStr => {
      if (state.logs[dateStr] && state.logs[dateStr][habit.id]) completedDays++;
    });
    return { ...habit, completedDays, totalDays: last30.length, pct: Math.round(completedDays / last30.length * 100) };
  }).sort((a, b) => b.pct - a.pct);

  // Best / worst habit
  if (habitStats.length > 0) {
    const best = habitStats[0], worst = habitStats[habitStats.length - 1];
    document.getElementById('best-habit-emoji').textContent = best.emoji;
    document.getElementById('best-habit-name').textContent = best.name;
    document.getElementById('best-habit-pct').textContent = `${best.pct}%`;
    document.getElementById('worst-habit-emoji').textContent = worst.emoji;
    document.getElementById('worst-habit-name').textContent = worst.name;
    document.getElementById('worst-habit-pct').textContent = `${worst.pct}%`;
  }

  // Performance bars
  document.getElementById('performance-list').innerHTML = habitStats.map((stat, i) => `
    <div class="perf-row" style="animation-delay:${i*60}ms">
      <div class="perf-header">
        <span class="perf-emoji">${stat.emoji}</span>
        <span class="perf-name">${stat.name}</span>
        <span class="perf-pct" style="color:${stat.color}">${stat.pct}%</span>
      </div>
      <div class="perf-bar-track">
        <div class="perf-bar-fill" style="background:${stat.color};width:0%" data-pct="${stat.pct}"></div>
      </div>
    </div>`).join('');

  // Animate bars
  setTimeout(() => {
    document.querySelectorAll('.perf-bar-fill').forEach(el => {
      el.style.width = `${el.dataset.pct}%`;
    });
  }, 200);
}

function renderCharts() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const labelColor = isDark ? '#9991BB' : '#6B648A';
  const tooltipBg = isDark ? '#252336' : '#FFFFFF';

  const chartDefaults = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: tooltipBg,
        titleColor: isDark ? '#EEEEF4' : '#1A1825',
        bodyColor: isDark ? '#9991BB' : '#6B648A',
        borderColor: isDark ? '#2E2B42' : '#E8E6F0',
        borderWidth: 1,
        cornerRadius: 10,
        padding: 10,
      },
    },
    scales: {
      x: { grid: { color: gridColor }, ticks: { color: labelColor, font: { family: 'Outfit', size: 11 } } },
      y: { grid: { color: gridColor }, ticks: { color: labelColor, font: { family: 'Outfit', size: 11 }, callback: v => `${v}%` }, min: 0, max: 100 },
    },
  };

  const today = new Date();
  const total = getTotalActiveHabits();

  // ── Weekly Chart (last 4 weeks) ──────────────────────────────────────────
  const weeklyData = [];
  const weeklyLabels = [];
  for (let w = 3; w >= 0; w--) {
    let sum = 0, count = 0;
    for (let d = 0; d < 7; d++) {
      const date = new Date(today);
      date.setDate(date.getDate() - w * 7 - d);
      const log = state.logs[toISO(new Date(date))];
      if (log) { sum += Object.values(log).filter(Boolean).length; count++; }
    }
    weeklyData.push(total > 0 && count > 0 ? Math.round(sum / (count * total) * 100) : 0);
    const wStart = new Date(today); wStart.setDate(wStart.getDate() - w * 7 - 6);
    weeklyLabels.push(`W${4 - w}`);
  }

  if (state.charts.weekly) state.charts.weekly.destroy();
  const wCtx = document.getElementById('weekly-chart').getContext('2d');
  state.charts.weekly = new Chart(wCtx, {
    type: 'bar',
    data: {
      labels: weeklyLabels,
      datasets: [{
        data: weeklyData,
        backgroundColor: weeklyData.map(v => `rgba(108,99,255,${0.4 + v / 200})`),
        borderColor: '#6C63FF',
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }],
    },
    options: chartDefaults,
  });

  // ── Monthly Chart (last 6 months) ────────────────────────────────────────
  const monthlyData = [];
  const monthlyLabels = [];
  for (let m = 5; m >= 0; m--) {
    const monthDate = new Date(today.getFullYear(), today.getMonth() - m, 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() - m + 1, 0);
    let sum = 0, count = 0;
    for (let d = new Date(monthDate); d <= monthEnd && d <= today; d.setDate(d.getDate() + 1)) {
      const log = state.logs[toISO(new Date(d))];
      if (log) { sum += Object.values(log).filter(Boolean).length; count++; }
    }
    monthlyData.push(total > 0 && count > 0 ? Math.round(sum / (count * total) * 100) : 0);
    monthlyLabels.push(new Intl.DateTimeFormat('en-US', { month: 'short' }).format(monthDate));
  }

  if (state.charts.monthly) state.charts.monthly.destroy();
  const mCtx = document.getElementById('monthly-chart').getContext('2d');
  state.charts.monthly = new Chart(mCtx, {
    type: 'bar',
    data: {
      labels: monthlyLabels,
      datasets: [{
        data: monthlyData,
        backgroundColor: monthlyData.map(v => `rgba(3,218,198,${0.4 + v / 200})`),
        borderColor: '#03DAC6',
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }],
    },
    options: chartDefaults,
  });

  // ── 30-Day Trend (line chart) ─────────────────────────────────────────────
  const trendData = [];
  const trendLabels = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const dateStr = toISO(new Date(d));
    const log = state.logs[dateStr];
    const completed = log ? Object.values(log).filter(Boolean).length : 0;
    trendData.push(total > 0 ? Math.round(completed / total * 100) : 0);
    trendLabels.push(i === 0 ? 'Today' : i === 29 ? '-30d' : '');
  }

  if (state.charts.trend) state.charts.trend.destroy();
  const tCtx = document.getElementById('trend-chart').getContext('2d');
  const tGrad = tCtx.createLinearGradient(0, 0, 0, 160);
  tGrad.addColorStop(0, 'rgba(108,99,255,0.35)');
  tGrad.addColorStop(1, 'rgba(108,99,255,0)');

  state.charts.trend = new Chart(tCtx, {
    type: 'line',
    data: {
      labels: trendLabels,
      datasets: [{
        data: trendData,
        borderColor: '#6C63FF',
        borderWidth: 2.5,
        fill: true,
        backgroundColor: tGrad,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: '#6C63FF',
      }],
    },
    options: {
      ...chartDefaults,
      elements: { line: { tension: 0.4 } },
    },
  });
}

// ── SETTINGS ──────────────────────────────────────────────────────────────────
function initSettings() {
  // Manage Habits
  document.getElementById('manage-habits-btn').onclick = () => openHabitsModal();

  // Export
  document.getElementById('export-json-btn').onclick = () => {
    const data = { version: 1, exported: new Date().toISOString(), habits: state.habits, logs: state.logs };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `discipline_backup_${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import
  document.getElementById('import-json-btn').onclick = () => {
    document.getElementById('import-file').click();
  };

  document.getElementById('import-file').onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data.version || !data.habits || !data.logs) throw new Error('Invalid backup');
        state.habits = data.habits;
        state.logs = data.logs;
        saveData();
        renderToday();
        showToast('✅ Backup restored successfully!');
      } catch {
        showToast('❌ Invalid backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Clear data
  document.getElementById('clear-data-btn').onclick = () => {
    if (!confirm('Clear ALL data? This cannot be undone!')) return;
    state.habits = JSON.parse(JSON.stringify(DEFAULT_HABITS));
    state.logs = {};
    saveData();
    renderToday();
    showToast('✅ Data cleared. Fresh start!');
  };
}

// ── HABITS MODAL ──────────────────────────────────────────────────────────────
function openHabitsModal() {
  renderHabitsMgmt();
  openModal('habits-modal');
}

function renderHabitsMgmt() {
  document.getElementById('habit-mgmt-list').innerHTML = state.habits.map((habit, index) => `
    <div class="habit-mgmt-item" id="mgmt-${habit.id}" draggable="true"
         ondragstart="handleDragStart(event, ${index})"
         ondragover="handleDragOver(event)"
         ondrop="handleDrop(event, ${index})"
         ondragenter="handleDragEnter(event)"
         ondragleave="handleDragLeave(event)">
      <div class="drag-handle" style="cursor: grab; margin-right: 4px; color: var(--text-muted);">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>
        </svg>
      </div>
      <div class="habit-mgmt-emoji" style="background:${habit.color}20">${habit.emoji}</div>
      <span class="habit-mgmt-name">${habit.name}</span>
      <div class="habit-mgmt-actions">
        <label class="toggle-switch mgmt-toggle">
          <input type="checkbox" ${habit.active ? 'checked' : ''} onchange="toggleHabitActive(${habit.id}, this.checked)"/>
          <span class="toggle-slider"></span>
        </label>
        <button class="mgmt-btn" onclick="editHabit(${habit.id})" title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        ${!habit.isDefault ? `
        <button class="mgmt-btn delete" onclick="deleteHabit(${habit.id})" title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
            <path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
          </svg>
        </button>` : ''}
      </div>
    </div>`).join('');

  document.getElementById('add-habit-btn').onclick = () => {
    state.habitForm = { editId: null, emoji: '⭐', color: '#6C63FF' };
    openHabitForm(null);
  };
}

let draggedHabitIndex = null;

function handleDragStart(e, index) {
  draggedHabitIndex = index;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', index);
  setTimeout(() => e.target.style.opacity = '0.5', 0);
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}

function handleDragEnter(e) {
  e.preventDefault();
  const item = e.target.closest('.habit-mgmt-item');
  if (item) item.style.border = '1.5px dashed var(--primary)';
}

function handleDragLeave(e) {
  const item = e.target.closest('.habit-mgmt-item');
  if (item) item.style.border = '1px solid var(--card-border)';
}

function handleDrop(e, index) {
  e.preventDefault();
  const item = e.target.closest('.habit-mgmt-item');
  if (item) {
    item.style.border = '1px solid var(--card-border)';
    item.style.opacity = '1';
  }
  
  if (draggedHabitIndex === null || draggedHabitIndex === index) return;
  
  const draggedHabit = state.habits[draggedHabitIndex];
  state.habits.splice(draggedHabitIndex, 1);
  state.habits.splice(index, 0, draggedHabit);
  
  saveData();
  renderHabitsMgmt();
  renderToday();
}

function toggleHabitActive(id, active) {
  const h = state.habits.find(h => h.id === id);
  if (h) { h.active = active; saveData(); renderToday(); }
}

function deleteHabit(id) {
  if (!confirm('Delete this habit? Its history will be removed.')) return;
  state.habits = state.habits.filter(h => h.id !== id);
  saveData();
  renderHabitsMgmt();
  renderToday();
}

function editHabit(id) {
  const habit = state.habits.find(h => h.id === id);
  if (!habit) return;
  state.habitForm = { editId: id, emoji: habit.emoji, color: habit.color };
  openHabitForm(habit);
}

function openHabitForm(habit) {
  document.getElementById('habit-form-title').textContent = habit ? 'Edit Habit' : 'New Habit';
  document.getElementById('habit-name-input').value = habit ? habit.name : '';

  // Emoji picker
  document.getElementById('emoji-picker').innerHTML = EMOJI_OPTIONS.map(e => `
    <div class="emoji-opt ${e === state.habitForm.emoji ? 'selected' : ''}"
         onclick="selectEmoji('${e}')">${e}</div>`).join('');

  // Color picker
  document.getElementById('color-picker').innerHTML = COLOR_OPTIONS.map(c => `
    <div class="color-opt ${c === state.habitForm.color ? 'selected' : ''}"
         style="background:${c}"
         onclick="selectColor('${c}')"></div>`).join('');

  document.getElementById('save-habit-btn').onclick = saveHabit;

  // Switch to form modal
  closeModal('habits-modal');
  openModal('habit-form-modal');
}

function selectEmoji(emoji) {
  state.habitForm.emoji = emoji;
  document.querySelectorAll('.emoji-opt').forEach(el => {
    el.classList.toggle('selected', el.textContent === emoji);
  });
}

function selectColor(color) {
  state.habitForm.color = color;
  document.querySelectorAll('.color-opt').forEach(el => {
    el.classList.toggle('selected', el.style.background === color || el.style.backgroundColor === color);
  });
}

function saveHabit() {
  const name = document.getElementById('habit-name-input').value.trim();
  if (!name) { document.getElementById('habit-name-input').style.borderColor = '#EF5350'; return; }

  if (state.habitForm.editId) {
    const h = state.habits.find(h => h.id === state.habitForm.editId);
    if (h) { h.name = name; h.emoji = state.habitForm.emoji; h.color = state.habitForm.color; }
  } else {
    const newId = Math.max(0, ...state.habits.map(h => h.id)) + 1;
    state.habits.push({ id: newId, name, emoji: state.habitForm.emoji, color: state.habitForm.color, active: true, isDefault: false });
  }

  saveData();
  renderToday();
  closeModal('habit-form-modal');
  openHabitsModal();
}

// ── MODALS ────────────────────────────────────────────────────────────────────
function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  document.body.style.overflow = '';
}

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// Close buttons
document.getElementById('close-habits-modal').onclick = () => closeModal('habits-modal');
document.getElementById('close-habit-form').onclick = () => { closeModal('habit-form-modal'); openHabitsModal(); };
document.getElementById('close-day-modal').onclick = () => closeModal('day-modal');

// ── TOAST ─────────────────────────────────────────────────────────────────────
function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.style.cssText = `
      position:fixed;bottom:90px;left:50%;transform:translateX(-50%);
      background:var(--card);color:var(--text);padding:12px 20px;
      border-radius:12px;font-size:14px;font-weight:600;font-family:'Outfit',sans-serif;
      box-shadow:var(--shadow-md);border:1px solid var(--divider);
      z-index:9999;transition:opacity 0.3s;white-space:nowrap;
    `;
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.style.opacity = '0'; }, 2500);
}

// ── INIT ──────────────────────────────────────────────────────────────────────
function init() {
  initData();
  initOnboarding();
  initTheme();
  initNav();
  initSettings();
  renderToday();

  // Animate progress ring on load
  animateRing();
}

function animateRing() {
  const today = todayISO();
  const log = state.logs[today] || {};
  const activeHabits = state.habits.filter(h => h.active);
  const total = activeHabits.length;
  const completed = activeHabits.filter(h => log[h.id]).length;

  let progress = 0;
  const target = total > 0 ? completed / total : 0;
  const step = target / 40;

  function tick() {
    const canvas = document.getElementById('progress-ring');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const cx = W/2, cy = H/2, r = 80, stroke = 14;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? 'rgba(108,99,255,0.15)' : 'rgba(108,99,255,0.1)';
    ctx.lineWidth = stroke;
    ctx.stroke();

    if (progress > 0) {
      const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
      if (target >= 1.0) { grad.addColorStop(0,'#4CAF50'); grad.addColorStop(1,'#8BC34A'); }
      else if (target >= 0.7) { grad.addColorStop(0,'#4A42CC'); grad.addColorStop(1,'#6C63FF'); }
      else if (target >= 0.4) { grad.addColorStop(0,'#E65100'); grad.addColorStop(1,'#FFB300'); }
      else { grad.addColorStop(0,'#C62828'); grad.addColorStop(1,'#EF5350'); }

      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI/2, -Math.PI/2 + Math.PI * 2 * progress);
      ctx.strokeStyle = grad;
      ctx.lineWidth = stroke;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    document.getElementById('progress-pct').textContent = `${Math.round(progress * 100)}%`;

    if (progress < target) {
      progress = Math.min(progress + step, target);
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}

// Start
document.addEventListener('DOMContentLoaded', init);
