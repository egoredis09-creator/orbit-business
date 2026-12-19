// ===================== ДАННЫЕ =====================
let projects = [];
let goals = [];
let tasks = [];
let reviews = [];

try { projects = JSON.parse(localStorage.getItem('orbit_projects_v21')) || []; } catch (e) {}
try { goals = JSON.parse(localStorage.getItem('orbit_goals_v21')) || []; } catch (e) {}
try { tasks = JSON.parse(localStorage.getItem('orbit_tasks_v21')) || []; } catch (e) {}
try { reviews = JSON.parse(localStorage.getItem('orbit_reviews_v21')) || []; } catch (e) {}

function saveData() {
    localStorage.setItem('orbit_projects_v21', JSON.stringify(projects));
    localStorage.setItem('orbit_goals_v21', JSON.stringify(goals));
    localStorage.setItem('orbit_tasks_v21', JSON.stringify(tasks));
    localStorage.setItem('orbit_reviews_v21', JSON.stringify(reviews));
}

function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ===================== НАВИГАЦИЯ =====================
function switchPage(target) {
    document.querySelectorAll('.nav-item').forEach(n => {
        n.classList.toggle('active', n.dataset.target === target);
    });
    document.querySelectorAll('.page').forEach(p => {
        p.classList.toggle('active', p.id === target);
    });
}

document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => switchPage(item.dataset.target));
});

document.querySelectorAll('.stat-card.clickable').forEach(card => {
    card.addEventListener('click', () => switchPage(card.dataset.go));
});

// ===================== ТЕМА =====================
function initTheme() {
    const saved = localStorage.getItem('orbit_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeButton(saved);
}

function updateThemeButton(theme) {
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    btn.textContent = theme === 'dark' ? '☀️ Светлая тема' : '🌙 Тёмная тема';
}

const themeBtn = document.getElementById('theme-toggle-btn');
if (themeBtn) {
    themeBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('orbit_theme', next);
        updateThemeButton(next);
    });
}

// ===================== ПРИВЕТСТВИЕ =====================
function updateGreeting() {
    const el = document.getElementById('greeting');
    if (!el) return;
    const hour = new Date().getHours();
    if (hour < 12) el.textContent = 'Доброе утро!';
    else if (hour < 18) el.textContent = 'Добрый день!';
    else el.textContent = 'Добрый вечер!';
}

// ===================== СЕЛЕКТЫ =====================
function fillSelect(selectEl, items, firstLabel, valueKey, textKey) {
    if (!selectEl) return;
    const current = selectEl.value;
    selectEl.innerHTML = `<option value="">${firstLabel}</option>`;
    items.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item[valueKey];
        opt.textContent = item[textKey];
        selectEl.appendChild(opt);
    });
    if ([...selectEl.options].some(o => o.value === current)) {
        selectEl.value = current;
    }
}

function updateSelects() {
    fillSelect(document.getElementById('goal-project'), projects, 'Без проекта', 'id', 'name');
    fillSelect(document.getElementById('goal-filter'), projects, 'Все проекты', 'id', 'name');
    fillSelect(document.getElementById('task-project'), projects, 'Без проекта', 'id', 'name');
    fillSelect(document.getElementById('task-filter'), projects, 'Все проекты', 'id', 'name');

    const taskProjectSelect = document.getElementById('task-project');
    const taskGoalSelect = document.getElementById('task-goal');
    if (!taskProjectSelect || !taskGoalSelect) return;

    const selectedProj = taskProjectSelect.value;
    const filteredGoals = goals.filter(g => !selectedProj || g.projectId === selectedProj);
    fillSelect(taskGoalSelect, filteredGoals, 'Без цели', 'id', 'title');
}

// ===================== ПРОЕКТЫ =====================
function renderProjects() {
    const list = document.getElementById('project-list');
    if (!list) return;
    list.innerHTML = '';

    if (projects.length === 0) {
        list.innerHTML = '<li style="opacity:0.6;cursor:default;">Проектов пока нет. Создай первый — например, «ORBIT BUSINESS».</li>';
        return;
    }

    projects.forEach(project => {
        const li = document.createElement('li');

        const left = document.createElement('div');
        left.className = 'item-left';

        const title = document.createElement('strong');
        title.textContent = project.name;
        left.appendChild(title);

        if (project.desc) {
            const desc = document.createElement('span');
            desc.className = 'badge';
            desc.textContent = project.desc;
            left.appendChild(desc);
        }

        const goalsCount = goals.filter(g => g.projectId === project.id).length;
        const tasksCount = tasks.filter(t => t.projectId === project.id && !t.completed).length;

        const statsBadge = document.createElement('span');
        statsBadge.className = 'badge badge-project';
        statsBadge.textContent = `Целей: ${goalsCount} · Задач: ${tasksCount}`;
        left.appendChild(statsBadge);

        const actions = document.createElement('div');
        actions.className = 'item-actions';

        const editBtn = document.createElement('button');
        editBtn.className = 'icon-btn';
        editBtn.textContent = '✎';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditProject(project.id);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'icon-btn delete';
        deleteBtn.textContent = '✕';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm(`Вы действительно хотите удалить проект «${project.name}»? Цели и задачи останутся, но потеряют привязку к проекту.`)) {
                projects = projects.filter(p => p.id !== project.id);
                goals.forEach(g => { if (g.projectId === project.id) g.projectId = null; });
                tasks.forEach(t => { if (t.projectId === project.id) t.projectId = null; });
                saveData();
                renderAll();
            }
        });

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        li.appendChild(left);
        li.appendChild(actions);
        list.appendChild(li);
    });
}

// ===================== ЦЕЛИ =====================
function renderGoals() {
    const list = document.getElementById('goal-list');
    if (!list) return;
    const filterEl = document.getElementById('goal-filter');
    const filterId = filterEl ? filterEl.value : '';
    list.innerHTML = '';

    const filtered = filterId ? goals.filter(g => g.projectId === filterId) : goals;

    if (filtered.length === 0) {
        list.innerHTML = '<li style="opacity:0.6;cursor:default;">Целей нет. Добавь цель и привяжи её к проекту.</li>';
        return;
    }

    filtered.forEach(goal => {
        const li = document.createElement('li');
        if (goal.completed) li.classList.add('completed');

        const project = projects.find(p => p.id === goal.projectId);

        const left = document.createElement('div');
        left.className = 'item-left';
        left.addEventListener('click', () => {
            goal.completed = !goal.completed;
            saveData();
            renderAll();
        });

        const text = document.createElement('span');
        text.className = 'task-text';
        text.textContent = goal.title;
        left.appendChild(text);

        if (project) {
            const badge = document.createElement('span');
            badge.className = 'badge badge-project';
            badge.textContent = project.name;
            left.appendChild(badge);
        }

        if (goal.deadline) {
            const badge = document.createElement('span');
            const overdue = !goal.completed && new Date(goal.deadline + 'T23:59:59') < new Date();
            badge.className = 'badge ' + (overdue ? 'badge-overdue' : 'badge-deadline');
            badge.textContent = 'До: ' + goal.deadline;
            left.appendChild(badge);
        }

        const actions = document.createElement('div');
        actions.className = 'item-actions';

        const editBtn = document.createElement('button');
        editBtn.className = 'icon-btn';
        editBtn.textContent = '✎';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditGoal(goal.id);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'icon-btn delete';
        deleteBtn.textContent = '✕';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm(`Удалить цель «${goal.title}»?`)) {
                goals = goals.filter(g => g.id !== goal.id);
                tasks.forEach(t => { if (t.goalId === goal.id) t.goalId = null; });
                saveData();
                renderAll();
            }
        });

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        li.appendChild(left);
        li.appendChild(actions);
        list.appendChild(li);
    });
}

// ===================== ЗАДАЧИ =====================
function buildTaskElement(task) {
    const li = document.createElement('li');
    if (task.completed) li.classList.add('completed');

    const left = document.createElement('div');
    left.className = 'item-left';
    left.addEventListener('click', () => {
        task.completed = !task.completed;
        saveData();
        renderAll();
    });

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.title;
    left.appendChild(text);

    const project = projects.find(p => p.id === task.projectId);
    if (project) {
        const b = document.createElement('span');
        b.className = 'badge badge-project';
        b.textContent = project.name;
        left.appendChild(b);
    }

    if (task.deadline) {
        const overdue = !task.completed && new Date(task.deadline) < new Date();
        const b = document.createElement('span');
        b.className = 'badge ' + (overdue ? 'badge-overdue' : 'badge-deadline');
        b.textContent = (overdue ? 'Просрочено: ' : 'До: ') + task.deadline.replace('T', ' ');
        left.appendChild(b);
    }

    if (task.reminder && !task.completed) {
        const b = document.createElement('span');
        b.className = 'badge badge-reminder';
        b.textContent = '⏰ ' + task.reminder.replace('T', ' ');
        left.appendChild(b);
    }

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn';
    editBtn.textContent = '✎';
    editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditTask(task.id);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'icon-btn delete';
    deleteBtn.textContent = '✕';
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`Удалить задачу «${task.title}»?`)) {
            tasks = tasks.filter(t => t.id !== task.id);
            saveData();
            renderAll();
        }
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(left);
    li.appendChild(actions);
    return li;
}

function renderTasks() {
    const filterEl = document.getElementById('task-filter');
    const filterId = filterEl ? filterEl.value : '';
    const quadrantFilterEl = document.getElementById('quadrant-filter');
    const quadrantFilter = quadrantFilterEl ? quadrantFilterEl.value : 'all';

    const filtered = tasks.filter(t => {
        if (filterId && t.projectId !== filterId) return false;
        if (quadrantFilter !== 'all' && (t.quadrant || 'q2') !== quadrantFilter) return false;
        return true;
    });

    ['q1', 'q2', 'q3', 'q4'].forEach(q => {
        const ul = document.getElementById('list-' + q);
        if (!ul) return;
        ul.innerHTML = '';
        const items = filtered.filter(t => !t.completed && (t.quadrant || 'q2') === q);
        if (items.length === 0) {
            ul.innerHTML = '<li style="opacity:0.45;cursor:default;font-size:13px;">Пусто</li>';
            return;
        }
        items.forEach(task => ul.appendChild(buildTaskElement(task)));
    });

    renderArchive();
}

function renderArchive() {
    const list = document.getElementById('archive-list');
    if (!list) return;
    list.innerHTML = '';

    const completed = tasks.filter(t => t.completed);

    if (completed.length === 0) {
        list.innerHTML = '<li style="opacity:0.5;cursor:default;font-size:13px;">Выполненных задач пока нет.</li>';
        return;
    }

    completed.slice().reverse().forEach(task => {
        const li = document.createElement('li');

        const left = document.createElement('div');
        left.className = 'item-left';
        left.style.cursor = 'default';

        const text = document.createElement('span');
        text.className = 'task-text';
        text.textContent = '✅ ' + task.title;
        left.appendChild(text);

        const actions = document.createElement('div');
        actions.className = 'item-actions';

        const restoreBtn = document.createElement('button');
        restoreBtn.className = 'task-archive-btn';
        restoreBtn.textContent = 'Вернуть';
        restoreBtn.addEventListener('click', () => {
            task.completed = false;
            saveData();
            renderAll();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'icon-btn delete';
        deleteBtn.textContent = '✕';
        deleteBtn.addEventListener('click', () => {
            if (confirm(`Удалить задачу «${task.title}» из архива?`)) {
                tasks = tasks.filter(t => t.id !== task.id);
                saveData();
                renderAll();
            }
        });

        actions.appendChild(restoreBtn);
        actions.appendChild(deleteBtn);

        li.appendChild(left);
        li.appendChild(actions);
        list.appendChild(li);
    });
}

// ===================== КАЛЕНДАРЬ =====================
let currentCalDate = new Date();

function toDateStr(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const label = document.getElementById('cal-month-label');
    if (!grid || !label) return;

    const year = currentCalDate.getFullYear();
    const month = currentCalDate.getMonth();

    const monthNames = [
        'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];
    label.textContent = `${monthNames[month]} ${year}`;

    grid.innerHTML = '';

    const firstDay = new Date(year, month, 1);
    let startWeekday = firstDay.getDay(); // 0 = Вс
    startWeekday = (startWeekday + 6) % 7; // Пн = 0

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const todayStr = toDateStr(new Date());

    // пустые дни в начале (из прошлого месяца)
    for (let i = startWeekday - 1; i >= 0; i--) {
        const d = daysInPrevMonth - i;
        const dateObj = new Date(year, month - 1, d);
        grid.appendChild(buildCalendarDay(dateObj, true, todayStr));
    }

    // дни текущего месяца
    for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(year, month, d);
        grid.appendChild(buildCalendarDay(dateObj, false, todayStr));
    }

    // добиваем до конца недели (или до 35/42 ячеек)
    const totalCells = grid.children.length;
    const remainder = totalCells % 7;
    const tail = remainder === 0 ? 0 : 7 - remainder;
    for (let d = 1; d <= tail; d++) {
        const dateObj = new Date(year, month + 1, d);
        grid.appendChild(buildCalendarDay(dateObj, true, todayStr));
    }
}

function buildCalendarDay(dateObj, isOtherMonth, todayStr) {
    const dateStr = toDateStr(dateObj);
    const dayEl = document.createElement('div');
    dayEl.className = 'calendar-day';
    if (isOtherMonth) dayEl.classList.add('other-month');
    if (dateStr === todayStr) dayEl.classList.add('today');

    const header = document.createElement('div');
    header.className = 'cal-day-header';

    const num = document.createElement('span');
    num.className = 'cal-day-number';
    num.textContent = dateObj.getDate();

    const addBtn = document.createElement('button');
    addBtn.className = 'cal-add-btn';
    addBtn.textContent = '+';
    addBtn.title = 'Добавить задачу на этот день';
    addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openQuickTaskModal(dateStr);
    });

    header.appendChild(num);
    header.appendChild(addBtn);
    dayEl.appendChild(header);

    const itemsWrap = document.createElement('div');
    itemsWrap.className = 'cal-items';

    // задачи на этот день
    const dayTasks = tasks
        .filter(t => t.deadline && t.deadline.slice(0, 10) === dateStr)
        .sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return (a.deadline || '').localeCompare(b.deadline || '');
        });

    // цели на этот день
    const dayGoals = goals
        .filter(g => g.deadline === dateStr)
        .sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return 0;
        });

    const maxVisible = 4;
    const allItems = [
        ...dayGoals.map(g => ({ kind: 'goal', obj: g })),
        ...dayTasks.map(t => ({ kind: 'task', obj: t }))
    ];

    allItems.slice(0, maxVisible).forEach(entry => {
        if (entry.kind === 'goal') {
            const g = entry.obj;
            const item = document.createElement('div');
            item.className = 'cal-item cal-goal' + (g.completed ? ' done' : '');
            item.title = `Цель: ${g.title}`;

            const check = document.createElement('span');
            check.className = 'cal-check';
            check.textContent = g.completed ? '✓' : '○';
            check.addEventListener('click', (e) => {
                e.stopPropagation();
                g.completed = !g.completed;
                saveData();
                renderAll();
            });

            const txt = document.createElement('span');
            txt.className = 'cal-item-text';
            txt.textContent = '🎯 ' + g.title;

            item.appendChild(check);
            item.appendChild(txt);

            item.addEventListener('click', () => openEditGoal(g.id));
            itemsWrap.appendChild(item);
        } else {
            const t = entry.obj;
            const q = t.quadrant || 'q2';
            const item = document.createElement('div');
            item.className = `cal-item ${q}` + (t.completed ? ' done' : '');
            const time = t.deadline && t.deadline.includes('T') ? t.deadline.slice(11, 16) : '';
            item.title = `${time ? time + ' ' : ''}${t.title}`;

            const check = document.createElement('span');
            check.className = 'cal-check';
            check.textContent = t.completed ? '✓' : '○';
            check.addEventListener('click', (e) => {
                e.stopPropagation();
                t.completed = !t.completed;
                saveData();
                renderAll();
            });

            const txt = document.createElement('span');
            txt.className = 'cal-item-text';
            txt.textContent = (time ? time + ' ' : '') + t.title;

            item.appendChild(check);
            item.appendChild(txt);

            item.addEventListener('click', () => openEditTask(t.id));
            itemsWrap.appendChild(item);
        }
    });

    if (allItems.length > maxVisible) {
        const more = document.createElement('div');
        more.className = 'cal-more';
        more.textContent = `+ ещё ${allItems.length - maxVisible}`;
        itemsWrap.appendChild(more);
    }

    dayEl.appendChild(itemsWrap);
    return dayEl;
}

// Быстрое создание задачи на дату из календаря
function openQuickTaskModal(dateStr) {
    const projOptions = projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    openModal(`Новая задача на ${dateStr}`, `
        <input id="quick-task-title" placeholder="Что нужно сделать?">
        <input type="time" id="quick-task-time" value="12:00" title="Время">
        <select id="quick-task-project"><option value="">Без проекта</option>${projOptions}</select>
        <select id="quick-task-quadrant">
            <option value="q1">🔴 Срочно и важно</option>
            <option value="q2" selected>🟡 Важно, но не срочно</option>
            <option value="q3">🟢 Срочно, но не важно</option>
            <option value="q4">⚪ Не срочно и не важно</option>
        </select>
    `, () => {
        const title = document.getElementById('quick-task-title').value.trim();
        if (!title) return alert('Введите название задачи');
        const time = document.getElementById('quick-task-time').value || '12:00';
        const projectId = document.getElementById('quick-task-project').value || null;
        const quadrant = document.getElementById('quick-task-quadrant').value;

        tasks.push({
            id: uid(), title, projectId, goalId: null, quadrant,
            deadline: `${dateStr}T${time}`, reminder: null,
            completed: false, notified: false, createdAt: Date.now()
        });
        saveData();
        renderAll();
        closeModal();
    });
}

const calPrev = document.getElementById('cal-prev');
if (calPrev) calPrev.addEventListener('click', () => {
    currentCalDate.setMonth(currentCalDate.getMonth() - 1);
    renderCalendar();
});

const calNext = document.getElementById('cal-next');
if (calNext) calNext.addEventListener('click', () => {
    currentCalDate.setMonth(currentCalDate.getMonth() + 1);
    renderCalendar();
});

const calToday = document.getElementById('cal-today');
if (calToday) calToday.addEventListener('click', () => {
    currentCalDate = new Date();
    renderCalendar();
});

// ===================== ГЛАВНАЯ =====================
function renderDashboard() {
    const pc = document.getElementById('project-count');
    const gc = document.getElementById('goal-count');
    const tc = document.getElementById('task-count');
    if (pc) pc.textContent = projects.length;
    if (gc) gc.textContent = goals.filter(g => !g.completed).length;

    const now = new Date();
    const focusTasks = tasks.filter(t => {
        if (t.completed) return false;
        if (t.quadrant === 'q1') return true;
        if (t.deadline) {
            const dl = new Date(t.deadline);
            if (dl <= new Date(now.getTime() + 24 * 60 * 60 * 1000)) return true;
        }
        return false;
    });

    if (tc) tc.textContent = focusTasks.length;

    const list = document.getElementById('dashboard-task-list');
    if (!list) return;
    list.innerHTML = '';

    if (focusTasks.length === 0) {
        list.innerHTML = '<li style="opacity:0.6;cursor:default;">На сегодня срочных задач нет. Загляни в жёлтый квадрант — там твой рост.</li>';
        return;
    }

    focusTasks.slice(0, 8).forEach(task => list.appendChild(buildTaskElement(task)));
}

// ===================== ПОИСК =====================
function renderSearchResults(query) {
    const container = document.getElementById('search-results');
    if (!container) return;

    const q = query.trim().toLowerCase();
    if (!q) {
        container.innerHTML = '';
        return;
    }

    const foundProjects = projects.filter(p => p.name.toLowerCase().includes(q));
    const foundGoals = goals.filter(g => g.title.toLowerCase().includes(q));
    const foundTasks = tasks.filter(t => t.title.toLowerCase().includes(q));

    if (foundProjects.length + foundGoals.length + foundTasks.length === 0) {
        container.innerHTML = '<p style="color:var(--text-muted);font-size:14px;">Ничего не найдено.</p>';
        return;
    }

    const ul = document.createElement('ul');
    ul.className = 'item-list';

    const addRow = (label, text) => {
        const li = document.createElement('li');
        const left = document.createElement('div');
        left.className = 'item-left';
        left.style.cursor = 'default';

        const badge = document.createElement('span');
        badge.className = 'badge badge-project';
        badge.textContent = label;

        const span = document.createElement('span');
        span.className = 'task-text';
        span.textContent = text;

        left.appendChild(badge);
        left.appendChild(span);
        li.appendChild(left);
        ul.appendChild(li);
    };

    foundProjects.forEach(p => addRow('Проект', p.name));
    foundGoals.forEach(g => addRow('Цель', g.title));
    foundTasks.forEach(t => addRow(t.completed ? 'Задача ✓' : 'Задача', t.title));

    container.innerHTML = '';
    container.appendChild(ul);
}

const globalSearch = document.getElementById('global-search');
if (globalSearch) {
    globalSearch.addEventListener('input', (e) => {
        renderSearchResults(e.target.value);
    });
}

// ===================== ИТОГИ =====================
function renderReviews() {
    const statsEl = document.getElementById('review-auto-stats');
    if (statsEl) {
        const completedCount = tasks.filter(t => t.completed).length;
        statsEl.innerHTML = `
            <strong>Статистика сейчас:</strong><br>
            Всего задач: ${tasks.length} · Выполнено: ${completedCount} · Активные цели: ${goals.filter(g => !g.completed).length} · Проекты: ${projects.length}
        `;
    }

    const list = document.getElementById('review-list');
    if (!list) return;
    list.innerHTML = '';

    if (reviews.length === 0) {
        list.innerHTML = '<li style="opacity:0.6;cursor:default;">Итогов пока нет. Подведи итоги недели или месяца.</li>';
        return;
    }

    reviews.slice().reverse().forEach(rev => {
        const li = document.createElement('li');
        const left = document.createElement('div');
        left.className = 'item-left';
        left.style.cursor = 'default';
        left.innerHTML = `
            <div>
                <strong>${rev.type === 'week' ? 'Итоги недели' : 'Итоги месяца'} (${new Date(rev.date).toLocaleDateString('ru-RU')})</strong><br>
                <span style="color:#8ee;font-size:13px;">✅ ${rev.worked || '—'}</span><br>
                <span style="color:#f99;font-size:13px;">⚠️ ${rev.failed || '—'}</span><br>
                <span style="color:#ffd43b;font-size:13px;">🔄 ${rev.change || '—'}</span>
            </div>
        `;

        const actions = document.createElement('div');
        actions.className = 'item-actions';
        const del = document.createElement('button');
        del.className = 'icon-btn delete';
        del.textContent = '✕';
        del.addEventListener('click', () => {
            if (confirm('Удалить эту запись итогов?')) {
                reviews = reviews.filter(r => r.id !== rev.id);
                saveData();
                renderAll();
            }
        });
        actions.appendChild(del);
        li.appendChild(left);
        li.appendChild(actions);
        list.appendChild(li);
    });
}

// ===================== ОБЩИЙ РЕНДЕР =====================
function renderAll() {
    updateSelects();
    renderProjects();
    renderGoals();
    renderTasks();
    renderCalendar();
    renderDashboard();
    renderReviews();
    const searchInput = document.getElementById('global-search');
    if (searchInput && searchInput.value) renderSearchResults(searchInput.value);
}

// ===================== МОДАЛКА =====================
const modal = document.getElementById('edit-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
let currentSaveHandler = null;

function openModal(title, bodyHTML, saveHandler) {
    if (!modal) return;
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHTML;
    currentSaveHandler = saveHandler;
    modal.classList.remove('hidden');
}

function closeModal() {
    if (!modal) return;
    modal.classList.add('hidden');
    modalBody.innerHTML = '';
    currentSaveHandler = null;
}

const cancelBtn = document.getElementById('modal-cancel-btn');
if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

const saveBtn = document.getElementById('modal-save-btn');
if (saveBtn) saveBtn.addEventListener('click', () => {
    if (currentSaveHandler) currentSaveHandler();
});

function openEditProject(id) {
    const project = projects.find(p => p.id === id);
    if (!project) return;
    openModal('Редактировать проект', `
        <input id="edit-name" value="${project.name.replace(/"/g, '&quot;')}" placeholder="Название">
        <input id="edit-desc" value="${(project.desc || '').replace(/"/g, '&quot;')}" placeholder="Описание">
    `, () => {
        const newName = document.getElementById('edit-name').value.trim();
        if (!newName) return alert('Название не может быть пустым');
        project.name = newName;
        project.desc = document.getElementById('edit-desc').value.trim();
        saveData();
        renderAll();
        closeModal();
    });
}

function openEditGoal(id) {
    const goal = goals.find(g => g.id === id);
    if (!goal) return;
    const projOptions = projects.map(p =>
        `<option value="${p.id}" ${goal.projectId === p.id ? 'selected' : ''}>${p.name}</option>`
    ).join('');
    openModal('Редактировать цель', `
        <input id="edit-title" value="${goal.title.replace(/"/g, '&quot;')}">
        <select id="edit-project"><option value="">Без проекта</option>${projOptions}</select>
        <input type="date" id="edit-deadline" value="${goal.deadline || ''}">
    `, () => {
        const newTitle = document.getElementById('edit-title').value.trim();
        if (!newTitle) return alert('Введите название');
        goal.title = newTitle;
        goal.projectId = document.getElementById('edit-project').value || null;
        goal.deadline = document.getElementById('edit-deadline').value || null;
        saveData();
        renderAll();
        closeModal();
    });
}

function openEditTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const projOptions = projects.map(p =>
        `<option value="${p.id}" ${task.projectId === p.id ? 'selected' : ''}>${p.name}</option>`
    ).join('');
    openModal('Редактировать задачу', `
        <input id="edit-title" value="${task.title.replace(/"/g, '&quot;')}">
        <select id="edit-project"><option value="">Без проекта</option>${projOptions}</select>
        <select id="edit-quadrant">
            <option value="q1" ${task.quadrant === 'q1' ? 'selected' : ''}>🔴 Срочно и важно</option>
            <option value="q2" ${task.quadrant === 'q2' ? 'selected' : ''}>🟡 Важно, но не срочно</option>
            <option value="q3" ${task.quadrant === 'q3' ? 'selected' : ''}>🟢 Срочно, но не важно</option>
            <option value="q4" ${task.quadrant === 'q4' ? 'selected' : ''}>⚪ Не срочно и не важно</option>
        </select>
        <label style="font-size:12px;color:#aaa;">Дедлайн:</label>
        <input type="datetime-local" id="edit-deadline" value="${task.deadline || ''}">
        <label style="font-size:12px;color:#aaa;">Напоминание:</label>
        <input type="datetime-local" id="edit-reminder" value="${task.reminder || ''}">
    `, () => {
        const newTitle = document.getElementById('edit-title').value.trim();
        if (!newTitle) return alert('Введите название');
        task.title = newTitle;
        task.projectId = document.getElementById('edit-project').value || null;
        task.quadrant = document.getElementById('edit-quadrant').value;
        task.deadline = document.getElementById('edit-deadline').value || null;
        task.reminder = document.getElementById('edit-reminder').value || null;
        task.notified = false;
        saveData();
        renderAll();
        closeModal();
    });
}

// ===================== ДОБАВЛЕНИЕ =====================
const addProjectBtn = document.getElementById('add-project-btn');
if (addProjectBtn) addProjectBtn.addEventListener('click', () => {
    const nameInput = document.getElementById('project-input');
    const descInput = document.getElementById('project-desc');
    const name = nameInput.value.trim();
    if (!name) return alert('Введите название проекта');
    projects.push({ id: uid(), name, desc: descInput.value.trim(), createdAt: Date.now() });
    saveData();
    renderAll();
    nameInput.value = '';
    descInput.value = '';
});

const addGoalBtn = document.getElementById('add-goal-btn');
if (addGoalBtn) addGoalBtn.addEventListener('click', () => {
    const input = document.getElementById('goal-input');
    const projectId = document.getElementById('goal-project').value || null;
    const deadline = document.getElementById('goal-deadline').value || null;
    const title = input.value.trim();
    if (!title) return alert('Введите цель');
    goals.push({ id: uid(), title, projectId, deadline, completed: false });
    saveData();
    renderAll();
    input.value = '';
    document.getElementById('goal-deadline').value = '';
});

const addTaskBtn = document.getElementById('add-task-btn');
if (addTaskBtn) addTaskBtn.addEventListener('click', () => {
    const input = document.getElementById('task-input');
    const projectId = document.getElementById('task-project').value || null;
    const goalId = document.getElementById('task-goal').value || null;
    const quadrant = document.getElementById('task-quadrant').value;
    const deadline = document.getElementById('task-deadline').value || null;
    const reminder = document.getElementById('task-reminder').value || null;
    const title = input.value.trim();
    if (!title) return alert('Введите задачу');

    tasks.push({
        id: uid(), title, projectId, goalId, quadrant,
        deadline, reminder, completed: false, notified: false,
        createdAt: Date.now()
    });
    saveData();
    renderAll();
    input.value = '';
    document.getElementById('task-deadline').value = '';
    document.getElementById('task-reminder').value = '';
});

const addReviewBtn = document.getElementById('add-review-btn');
if (addReviewBtn) addReviewBtn.addEventListener('click', () => {
    const type = document.getElementById('review-type').value;
    const worked = document.getElementById('review-worked').value.trim();
    const failed = document.getElementById('review-failed').value.trim();
    const change = document.getElementById('review-change').value.trim();
    if (!worked && !failed && !change) return alert('Заполни хотя бы одно поле');
    reviews.push({ id: uid(), type, worked, failed, change, date: new Date().toISOString() });
    saveData();
    renderAll();
    document.getElementById('review-worked').value = '';
    document.getElementById('review-failed').value = '';
    document.getElementById('review-change').value = '';
});

// ===================== ФИЛЬТР КВАДРАНТОВ =====================
const quadrantFilterEl = document.getElementById('quadrant-filter');
if (quadrantFilterEl) {
    quadrantFilterEl.addEventListener('change', () => {
        const val = quadrantFilterEl.value;
        const grid = document.getElementById('matrix-grid');
        if (!grid) return;
        ['q1', 'q2', 'q3', 'q4'].forEach(q => {
            grid.classList.toggle('hide-' + q, val !== 'all' && val !== q);
        });
        renderTasks();
    });
}

const taskProjectSelectEl = document.getElementById('task-project');
if (taskProjectSelectEl) {
    taskProjectSelectEl.addEventListener('change', updateSelects);
}

// ===================== ЭКСПОРТ / ИМПОРТ =====================
const exportBtn = document.getElementById('export-data-btn');
if (exportBtn) {
    exportBtn.addEventListener('click', () => {
        const data = { projects, goals, tasks, reviews, exportedAt: new Date().toISOString() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'orbit-business-backup.json';
        a.click();
        URL.revokeObjectURL(url);
    });
}

const importInput = document.getElementById('import-data-input');
if (importInput) {
    importInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            try {
                const data = JSON.parse(reader.result);
                if (!confirm('Заменить текущие данные данными из файла?')) return;

                projects = Array.isArray(data.projects) ? data.projects : [];
                goals = Array.isArray(data.goals) ? data.goals : [];
                tasks = Array.isArray(data.tasks) ? data.tasks : [];
                reviews = Array.isArray(data.reviews) ? data.reviews : [];

                saveData();
                renderAll();
                alert('Данные успешно импортированы!');
            } catch (err) {
                alert('Не удалось прочитать файл. Убедитесь, что это JSON-резервная копия ORBIT BUSINESS.');
            }
        };
        reader.readAsText(file);
    });
}

// ===================== НАПОМИНАНИЯ =====================
const notifBtn = document.getElementById('enable-notifications-btn');
if (notifBtn) notifBtn.addEventListener('click', () => {
    if (!('Notification' in window)) return alert('Браузер не поддерживает уведомления');
    Notification.requestPermission().then(perm => {
        if (perm === 'granted') alert('Уведомления включены!');
        else alert('Уведомления не разрешены — будут всплывающие окна.');
    });
});

function beep() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
    } catch (e) {}
}

function checkReminders() {
    const now = new Date();
    let changed = false;

    tasks.forEach(task => {
        if (!task.reminder || task.completed || task.notified) return;
        if (new Date(task.reminder) <= now) {
            task.notified = true;
            changed = true;
            const msg = `⏰ Напоминание: ${task.title}`;
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('ORBIT BUSINESS', { body: msg });
            } else {
                alert(msg);
            }
            beep();
        }
    });

    if (changed) saveData();
}

setInterval(checkReminders, 20000);

// ===================== ПСИХОЛОГИЯ =====================
let timerInterval = null;
const start5Btn = document.getElementById('start-5min-btn');
if (start5Btn) start5Btn.addEventListener('click', () => {
    const display = document.getElementById('timer-display');
    if (!display) return;
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    let seconds = 5 * 60;
    display.textContent = '05:00';
    timerInterval = setInterval(() => {
        seconds--;
        const m = String(Math.floor(seconds / 60)).padStart(2, '0');
        const s = String(seconds % 60).padStart(2, '0');
        display.textContent = `${m}:${s}`;
        if (seconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            display.textContent = '5 минут прошло! Продолжишь?';
            beep();
        }
    }, 1000);
});

// ===================== УМНОЕ РАЗБИЕНИЕ НА ШАГИ =====================
function generateSmartSteps(raw) {
    const lower = raw.toLowerCase();

    if (lower.includes('экзамен') || lower.includes('тест') || lower.includes('контрольная')) {
        return [
            `Шаг 1: Собрать материалы и список тем по «${raw}»`,
            `Шаг 2: Повторить ключевые темы (30 минут)`,
            `Шаг 3: Решить пробный тест / ответить на вопросы`
        ];
    }
    if (lower.includes('проект') || lower.includes('сайт') || lower.includes('приложение') || lower.includes('код')) {
        return [
            `Шаг 1: Спланировать структуру «${raw}»`,
            `Шаг 2: Сделать основную часть (черновик)`,
            `Шаг 3: Проверить и исправить ошибки`
        ];
    }
    if (lower.includes('письмо') || lower.includes('отчёт') || lower.includes('документ') || lower.includes('заявление')) {
        return [
            `Шаг 1: Собрать факты и данные для «${raw}»`,
            `Шаг 2: Написать черновик`,
            `Шаг 3: Вычитать и отправить`
        ];
    }
    if (lower.includes('позвонить') || lower.includes('встреча') || lower.includes('созвон')) {
        return [
            `Шаг 1: Подготовить вопросы для «${raw}»`,
            `Шаг 2: Провести звонок/встречу`,
            `Шаг 3: Записать итоги и следующие шаги`
        ];
    }

    return [
        `Шаг 1: Подготовка — ${raw} (5 минут)`,
        `Шаг 2: Основное действие — ${raw} (15 минут)`,
        `Шаг 3: Завершение — проверить результат «${raw}»`
    ];
}

const microBtn = document.getElementById('micro-task-btn');
if (microBtn) microBtn.addEventListener('click', () => {
    const input = document.getElementById('micro-task-input');
    const raw = input.value.trim();
    if (!raw) return alert('Напиши большую задачу');

    const steps = generateSmartSteps(raw);

    steps.forEach((title, i) => {
        tasks.push({
            id: uid(), title, projectId: null, goalId: null,
            quadrant: 'q2', deadline: null, reminder: null,
            completed: false, notified: false, createdAt: Date.now() + i
        });
    });
    saveData();
    renderAll();
    input.value = '';
    alert('✨ Создано 3 умных шага в жёлтом квадранте!');
});

// ===================== УМНАЯ СОРТИРОВКА =====================
function smartSortTasks() {
    let changed = 0;
    const now = new Date();

    const urgentWords = ['срочно', 'сегодня', 'дедлайн', 'горит', 'немедленно', 'до завтра', 'критично', 'авария', 'просрочено', 'сейчас'];
    const importantWords = ['важно', 'цель', 'проект', 'план', 'стратегия', 'развитие', 'учёба', 'подготовка', 'экзамен', 'здоровье', 'бизнес', 'orbit', 'клиент', 'деньги', 'отчёт'];
    const routineWords = ['позвонить', 'ответить', 'написать', 'встреча', 'созвон', 'быстро', 'рутина', 'просьба', 'купить', 'оплатить', 'записаться'];
    const laterWords = ['когда-нибудь', 'потом', 'может быть', 'посмотреть', 'почитать', 'сериал', 'игра', 'скролл', 'развлечение', 'лишнее'];

    tasks.forEach(task => {
        if (task.completed) return;

        const text = task.title.toLowerCase();
        const hasDeadline = task.deadline ? new Date(task.deadline) : null;
        const hoursToDeadline = hasDeadline ? (hasDeadline - now) / (1000 * 60 * 60) : Infinity;

        const isUrgent = urgentWords.some(w => text.includes(w)) || hoursToDeadline <= 24;
        const isImportant = importantWords.some(w => text.includes(w));
        const isRoutine = routineWords.some(w => text.includes(w));
        const isLater = laterWords.some(w => text.includes(w));

        let quadrant = task.quadrant || 'q2';

        if (isLater && !isUrgent && !isImportant) {
            quadrant = 'q4';
        } else if (isUrgent && isImportant) {
            quadrant = 'q1';
        } else if (isImportant && !isUrgent) {
            quadrant = 'q2';
        } else if (isUrgent && !isImportant) {
            quadrant = 'q3';
        } else if (isRoutine && !isImportant) {
            quadrant = 'q3';
        } else if (hoursToDeadline <= 24) {
            quadrant = isImportant ? 'q1' : 'q3';
        } else if (hoursToDeadline <= 72) {
            quadrant = isImportant ? 'q2' : 'q3';
        } else {
            quadrant = isLater ? 'q4' : 'q2';
        }

        if (task.quadrant !== quadrant) {
            task.quadrant = quadrant;
            changed++;
        }
    });

    if (changed > 0) {
        saveData();
        renderAll();
        alert(`✨ Умная сортировка завершена: ${changed} задач перемещено.`);
    } else {
        alert('✨ Все задачи уже хорошо рассортированы!');
    }
}

const smartSortBtn = document.getElementById('smart-sort-btn');
if (smartSortBtn) {
    smartSortBtn.addEventListener('click', smartSortTasks);
}

// ===================== СТАРТ =====================
initTheme();
updateGreeting();
renderAll();