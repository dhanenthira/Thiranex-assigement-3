// ══════════════════════════════════════════════
//  SMART TASK MANAGER — script.js
//  Features: Auth, CRUD, Priority, Due Date,
//  Search, Filter, Sort, Category, Drag&Drop,
//  Progress, Calendar, Export, Dark/Light Mode
// ══════════════════════════════════════════════

// ── State ──────────────────────────────────────
let currentUser = null;
let tasks = [];
let activeFilter = 'all';
let activeCat = 'all';
let dragSrcIndex = null;
let calYear, calMonth;

// ── Init ───────────────────────────────────────
window.onload = () => {
  const saved = ls('currentUser');
  if (saved) {
    currentUser = JSON.parse(saved);
    loadUserTasks();
    showApp();
  }
  const theme = ls('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeIcon(theme);
};

// ── LOCAL STORAGE HELPERS ──────────────────────
function ls(key, val) {
  if (val === undefined) return localStorage.getItem(key);
  localStorage.setItem(key, val);
}

function saveTasks() {
  ls(`tasks_${currentUser.email}`, JSON.stringify(tasks));
}

function loadUserTasks() {
  const raw = ls(`tasks_${currentUser.email}`);
  tasks = raw ? JSON.parse(raw) : [];
}

// ── AUTH ───────────────────────────────────────
function switchTab(tab) {
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab !== 'login');
}

function doRegister() {
  const name = val('reg-name');
  const email = val('reg-email');
  const pw = val('reg-password');
  const err = document.getElementById('reg-error');
  if (!name || !email || !pw) return err.textContent = 'All fields required.';
  if (pw.length < 6) return err.textContent = 'Password must be 6+ characters.';
  const usersRaw = ls('users');
  const users = usersRaw ? JSON.parse(usersRaw) : {};
  if (users[email]) return err.textContent = 'Email already registered.';
  users[email] = { name, email, pw };
  ls('users', JSON.stringify(users));
  err.textContent = '';
  toast('Account created! Please login.');
  switchTab('login');
  document.getElementById('login-email').value = email;
}

function doLogin() {
  const email = val('login-email');
  const pw = val('login-password');
  const err = document.getElementById('login-error');
  if (!email || !pw) return err.textContent = 'Enter email and password.';
  // Allow demo login
  const usersRaw = ls('users');
  const users = usersRaw ? JSON.parse(usersRaw) : {};
  let user = users[email];
  if (!user) {
    // Auto-create demo user
    user = { name: email.split('@')[0], email, pw };
    users[email] = user;
    ls('users', JSON.stringify(users));
  }
  if (user.pw !== pw) return err.textContent = 'Incorrect password.';
  err.textContent = '';
  currentUser = { name: user.name, email };
  ls('currentUser', JSON.stringify(currentUser));
  loadUserTasks();
  showApp();
}

function doLogout() {
  currentUser = null;
  localStorage.removeItem('currentUser');
  document.getElementById('app').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('login-email').value = '';
  document.getElementById('login-password').value = '';
  document.getElementById('login-error').textContent = '';
}

function showApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  document.getElementById('user-name').textContent = currentUser.name;
  document.getElementById('user-email').textContent = currentUser.email;
  document.getElementById('user-avatar').textContent = currentUser.name[0].toUpperCase();
  render();
}

// ── SIDEBAR ────────────────────────────────────
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const main = document.getElementById('main-content');
  sb.classList.toggle('collapsed');
  main.classList.toggle('expanded');
}

function setCat(cat) {
  activeCat = cat;
  document.querySelectorAll('.nav-item[data-cat]').forEach(b => {
    b.classList.toggle('active', b.dataset.cat === cat);
  });
  const labels = { all:'All Tasks', Work:'Work', Study:'Study', Personal:'Personal', Health:'Health' };
  document.getElementById('page-title').textContent = labels[cat] || 'All Tasks';
  render();
}

// ── THEME ──────────────────────────────────────
function toggleTheme() {
  const curr = document.documentElement.getAttribute('data-theme');
  const next = curr === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  ls('theme', next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  document.getElementById('theme-toggle').textContent = theme === 'dark' ? '🌙' : '☀️';
}

// ── FILTERS ───────────────────────────────────
function setFilter(f) {
  activeFilter = f;
  document.querySelectorAll('.fb').forEach(b => b.classList.toggle('active', b.dataset.f === f));
  render();
}

// ── TASK CRUD ──────────────────────────────────
function openAddModal() {
  document.getElementById('modal-title').textContent = 'Add Task';
  document.getElementById('edit-id').value = '';
  document.getElementById('task-name').value = '';
  document.getElementById('task-cat').value = 'Work';
  document.getElementById('task-priority').value = 'medium';
  document.getElementById('task-due').value = '';
  document.getElementById('task-notes').value = '';
  document.getElementById('modal-overlay').classList.remove('hidden');
  setTimeout(() => document.getElementById('task-name').focus(), 50);
}

function openEditModal(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  document.getElementById('modal-title').textContent = 'Edit Task';
  document.getElementById('edit-id').value = id;
  document.getElementById('task-name').value = t.text;
  document.getElementById('task-cat').value = t.cat;
  document.getElementById('task-priority').value = t.priority;
  document.getElementById('task-due').value = t.due || '';
  document.getElementById('task-notes').value = t.notes || '';
  document.getElementById('modal-overlay').classList.remove('hidden');
  setTimeout(() => document.getElementById('task-name').focus(), 50);
}

function closeModal(e) {
  if (e && e.target !== document.getElementById('modal-overlay')) return;
  document.getElementById('modal-overlay').classList.add('hidden');
}

function saveTask() {
  const text = val('task-name');
  if (!text) { toast('Task name is required.'); return; }
  const id = val('edit-id');
  const data = {
    text,
    cat: val('task-cat'),
    priority: val('task-priority'),
    due: val('task-due'),
    notes: val('task-notes'),
  };
  if (id) {
    const t = tasks.find(x => x.id === Number(id));
    if (t) Object.assign(t, data);
    toast('Task updated!');
  } else {
    tasks.unshift({ id: Date.now(), done: false, createdAt: Date.now(), ...data });
    toast('Task added!');
  }
  saveTasks();
  closeModal();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(x => x.id !== id);
  saveTasks();
  render();
  toast('Task deleted.');
}

function toggleDone(id) {
  const t = tasks.find(x => x.id === id);
  if (t) { t.done = !t.done; saveTasks(); render(); }
}

function clearCompleted() {
  tasks = tasks.filter(t => !t.done);
  saveTasks();
  render();
  toast('Cleared completed tasks.');
}

// ── RENDER ─────────────────────────────────────
function render() {
  const searchQ = (document.getElementById('search-input')?.value || '').toLowerCase();
  const sort = document.getElementById('sort-select')?.value || 'newest';
  const priOrder = { high: 0, medium: 1, low: 2 };

  let visible = tasks.filter(t => {
    if (activeCat !== 'all' && t.cat !== activeCat) return false;
    if (activeFilter === 'active' && t.done) return false;
    if (activeFilter === 'completed' && !t.done) return false;
    if (searchQ && !t.text.toLowerCase().includes(searchQ) && !(t.notes||'').toLowerCase().includes(searchQ)) return false;
    return true;
  });

  visible.sort((a, b) => {
    if (sort === 'newest') return b.createdAt - a.createdAt;
    if (sort === 'oldest') return a.createdAt - b.createdAt;
    if (sort === 'priority') return priOrder[a.priority] - priOrder[b.priority];
    if (sort === 'duedate') {
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    }
    return 0;
  });

  const list = document.getElementById('task-list');
  list.innerHTML = '';

  if (!visible.length) {
    list.innerHTML = `<div class="empty-state">
      <div class="big-icon">📝</div>
      <h3>No tasks found</h3>
      <p>${searchQ ? 'Try a different search.' : 'Add a task to get started!'}</p>
    </div>`;
  } else {
    visible.forEach((t, i) => {
      list.appendChild(createTaskEl(t, i));
    });
  }

  updateStats();
}

function createTaskEl(t, i) {
  const today = new Date().toISOString().split('T')[0];
  const isOverdue = t.due && t.due < today && !t.done;
  const catEmojis = { Work:'💼', Study:'📚', Personal:'🏠', Health:'💪' };

  const div = document.createElement('div');
  div.className = `task-item p-${t.priority}${t.done ? ' done' : ''}`;
  div.draggable = true;
  div.dataset.id = t.id;
  div.dataset.index = i;

  div.innerHTML = `
    <span class="task-drag-handle" title="Drag to reorder">⠿</span>
    <input class="task-cb" type="checkbox" ${t.done ? 'checked' : ''} aria-label="Mark complete"/>
    <div class="task-body">
      <div class="task-name">${esc(t.text)}</div>
      <div class="task-meta">
        <span class="badge badge-cat">${catEmojis[t.cat]||''} ${t.cat}</span>
        <span class="badge badge-${t.priority}">${priLabel(t.priority)}</span>
        ${t.due ? `<span class="badge badge-due${isOverdue?' overdue':''}">📅 ${fmtDate(t.due)}${isOverdue?' · Overdue':''}</span>` : ''}
      </div>
      ${t.notes ? `<div class="task-notes-preview">${esc(t.notes)}</div>` : ''}
    </div>
    <div class="task-actions">
      <button class="icon-btn" title="Edit" onclick="openEditModal(${t.id})">✏️</button>
      <button class="icon-btn" title="Delete" onclick="deleteTask(${t.id})">🗑️</button>
    </div>
  `;

  div.querySelector('.task-cb').addEventListener('change', () => toggleDone(t.id));

  // Drag & Drop
  div.addEventListener('dragstart', e => {
    dragSrcIndex = i;
    div.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  div.addEventListener('dragend', () => div.classList.remove('dragging'));
  div.addEventListener('dragover', e => {
    e.preventDefault();
    document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over'));
    div.classList.add('drag-over');
  });
  div.addEventListener('drop', e => {
    e.preventDefault();
    div.classList.remove('drag-over');
    const destIndex = Number(div.dataset.index);
    if (dragSrcIndex === null || dragSrcIndex === destIndex) return;
    reorderTasks(dragSrcIndex, destIndex);
  });

  return div;
}

function reorderTasks(from, to) {
  // Work on the currently-visible sorted list to get the actual task ids
  const listItems = document.querySelectorAll('.task-item');
  const ids = [...listItems].map(el => Number(el.dataset.id));
  const srcId = ids[from];
  const destId = ids[to];
  const srcIdx = tasks.findIndex(t => t.id === srcId);
  const destIdx = tasks.findIndex(t => t.id === destId);
  const [moved] = tasks.splice(srcIdx, 1);
  tasks.splice(destIdx, 0, moved);
  saveTasks();
  render();
}

function updateStats() {
  const scoped = activeCat === 'all' ? tasks : tasks.filter(t => t.cat === activeCat);
  const total = scoped.length;
  const done = scoped.filter(t => t.done).length;
  const active = total - done;
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('st-total').textContent = total;
  document.getElementById('st-active').textContent = active;
  document.getElementById('st-done').textContent = done;
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('progress-pct').textContent = pct + '% complete';
  document.getElementById('footer-count').textContent = `${active} task${active !== 1 ? 's' : ''} remaining`;
}

// ── CALENDAR ───────────────────────────────────
function showCalendar() {
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  renderCalendar();
  document.getElementById('app').classList.add('hidden');
  document.getElementById('cal-screen').classList.remove('hidden');
}

function closeCalendar() {
  document.getElementById('cal-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
}

function calPrev() { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); }
function calNext() { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); }

function renderCalendar() {
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  document.getElementById('cal-month-title').textContent = `${months[calMonth]} ${calYear}`;

  const grid = document.getElementById('cal-grid');
  grid.innerHTML = '';
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  days.forEach(d => {
    const el = document.createElement('div');
    el.className = 'cal-day-name';
    el.textContent = d;
    grid.appendChild(el);
  });

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = new Date().toISOString().split('T')[0];

  for (let i = 0; i < firstDay; i++) {
    const el = document.createElement('div');
    el.className = 'cal-cell empty';
    grid.appendChild(el);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const dayTasks = tasks.filter(t => t.due === dateStr);
    const el = document.createElement('div');
    el.className = 'cal-cell' + (dateStr === today ? ' today' : '');
    el.innerHTML = `<div class="cal-date">${d}</div>`;
    dayTasks.slice(0, 3).forEach(t => {
      const dot = document.createElement('div');
      dot.className = `cal-task-dot p-${t.priority}`;
      dot.textContent = t.text;
      el.appendChild(dot);
    });
    if (dayTasks.length > 3) {
      const more = document.createElement('div');
      more.className = 'cal-task-dot p-low';
      more.textContent = `+${dayTasks.length - 3} more`;
      el.appendChild(more);
    }
    grid.appendChild(el);
  }
}

// ── EXPORT ─────────────────────────────────────
function exportTasks() {
  document.getElementById('export-overlay').classList.remove('hidden');
}

function closeExport(e) {
  if (e && e.target !== document.getElementById('export-overlay')) return;
  document.getElementById('export-overlay').classList.add('hidden');
}

function doExportCSV() {
  const headers = ['ID','Task','Category','Priority','Due Date','Status','Notes'];
  const rows = tasks.map(t => [
    t.id, `"${t.text.replace(/"/g,'""')}"`, t.cat, t.priority,
    t.due || '', t.done ? 'Completed' : 'Active',
    `"${(t.notes||'').replace(/"/g,'""')}"`
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  download('tasks.csv', csv, 'text/csv');
  closeExport();
  toast('Exported as CSV!');
}

function doExportJSON() {
  const json = JSON.stringify(tasks, null, 2);
  download('tasks.json', json, 'application/json');
  closeExport();
  toast('Exported as JSON!');
}

function download(filename, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
}

// ── NOTIFICATIONS (Due Date Reminder) ──────────
function checkReminders() {
  if (!('Notification' in window)) return;
  const today = new Date().toISOString().split('T')[0];
  const due = tasks.filter(t => !t.done && t.due === today);
  if (!due.length) return;
  if (Notification.permission === 'granted') {
    due.forEach(t => new Notification('TaskFlow Reminder', { body: `"${t.text}" is due today!` }));
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(p => {
      if (p === 'granted') due.forEach(t => new Notification('TaskFlow Reminder', { body: `"${t.text}" is due today!` }));
    });
  }
}

// ── UTILS ──────────────────────────────────────
function val(id) { return document.getElementById(id)?.value?.trim() || ''; }

function esc(s) {
  return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}

function priLabel(p) {
  return { high:'🔴 High', medium:'🟡 Medium', low:'🟢 Low' }[p] || p;
}

let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('export-overlay').classList.add('hidden');
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('search-input')?.focus();
  }
});

// Check reminders on load
setTimeout(checkReminders, 2000);