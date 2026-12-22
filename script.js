// ===================== ДАННЫЕ =====================
let projects = [];
let goals = [];
let tasks = [];
let reviews = [];
let profiles = [];
let activeProfileId = null;

try { profiles = JSON.parse(localStorage.getItem('orbit_profiles_v1')) || []; } catch (e) {}
activeProfileId = localStorage.getItem('orbit_active_profile_v1') || null;

function loadProfileData() {
    projects = [];
    goals = [];
    tasks = [];
    reviews = [];
    if (!activeProfileId) return;
    try {
        const data = JSON.parse(localStorage.getItem('orbit_data_' + activeProfileId)) || {};
        projects = Array.isArray(data.projects) ? data.projects : [];
        goals = Array.isArray(data.goals) ? data.goals : [];
        tasks = Array.isArray(data.tasks) ? data.tasks : [];
        reviews = Array.isArray(data.reviews) ? data.reviews : [];
    } catch (e) {}
}

function saveData() {
    if (!activeProfileId) return;
    localStorage.setItem('orbit_data_' + activeProfileId, JSON.stringify({ projects, goals, tasks, reviews }));
}

function saveProfiles() {
    localStorage.setItem('orbit_profiles_v1', JSON.stringify(profiles));
}

function getActiveProfile() {
    return profiles.find(p => p.id === activeProfileId) || null;
}

function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function toDateStr(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function toDateTimeLocal(dateObj) {
    const pad = n => String(n).padStart(2, '0');
    return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())}T${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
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

function updateReviewSelects() {
    const rp = document.getElementById('review-project');
    if (rp) {
        const cur = rp.value;
        rp.innerHTML = '<option value="">Общие итоги (без проекта)</option>' +
            projects.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
        if ([...rp.options].some(o => o.value === cur)) rp.value = cur;
    }

    const rf = document.getElementById('review-filter');
    if (rf) {
        const cur = rf.value || 'all';
        rf.innerHTML = '<option value="all">Все итоги</option><option value="general">Общие (без проекта)</option>' +
            projects.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
        if ([...rf.options].some(o => o.value === cur)) rf.value = cur;
        else rf.value = 'all';
    }
}

function updateSelects() {
    fillSelect(document.getElementById('goal-project'), projects, 'Без проекта', 'id', 'name');
    fillSelect(document.getElementById('goal-filter'), projects, 'Все проекты', 'id', 'name');
    fillSelect(document.getElementById('task-project'), projects, 'Без проекта', 'id', 'name');
    fillSelect(document.getElementById('task-filter'), projects, 'Все проекты', 'id', 'name');

    const taskProjectSelect = document.getElementById('task-project');
    const taskGoalSelect = document.getElementById('task-goal');
    if (taskProjectSelect && taskGoalSelect) {
        const selectedProj = taskProjectSelect.value;
        const filteredGoals = goals.filter(g => !selectedProj || g.projectId === selectedProj);
        fillSelect(taskGoalSelect, filteredGoals, 'Без цели', 'id', 'title');
    }

    updateReviewSelects();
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

        if (project.deadline) {
            const badge = document.createElement('span');
            const overdue = new Date(project.deadline + 'T23:59:59') < new Date();
            badge.className = 'badge ' + (overdue ? 'badge-overdue' : 'badge-deadline');
            badge.textContent = 'Дата готового проекта: ' + project.deadline;
            left.appendChild(badge);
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
        editBtn.title = 'Редактировать проект';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditProject(project.id);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'icon-btn delete';
        deleteBtn.textContent = '✕';
        deleteBtn.title = 'Удалить проект';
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

        const check = document.createElement('span');
        check.className = 'check-box' + (goal.completed ? ' done' : '');
        check.textContent = goal.completed ? '✓' : '';
        check.title = goal.completed ? 'Вернуть в активные' : 'Отметить выполненной';
        check.addEventListener('click', (e) => {
            e.stopPropagation();
            goal.completed = !goal.completed;
            saveData();
            renderAll();
        });
        left.appendChild(check);

        const text = document.createElement('span');
        text.className = 'task-text';
        text.style.cursor = 'pointer';
        text.title = 'Нажми, чтобы отредактировать цель';
        text.textContent = goal.title;
        text.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditGoal(goal.id);
        });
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
            badge.className = 'badge ' + (overdue ? 'badge-overdue' : 'badge-goal');
            badge.textContent = 'До: ' + goal.deadline;
            left.appendChild(badge);
        }

        const actions = document.createElement('div');
        actions.className = 'item-actions';

        const editBtn = document.createElement('button');
        editBtn.className = 'icon-btn';
        editBtn.textContent = '✎';
        editBtn.title = 'Редактировать цель';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditGoal(goal.id);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'icon-btn delete';
        deleteBtn.textContent = '✕';
        deleteBtn.title = 'Удалить цель';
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

    const check = document.createElement('span');
    check.className = 'check-box' + (task.completed ? ' done' : '');
    check.textContent = task.completed ? '✓' : '';
    check.title = task.completed ? 'Вернуть в активные' : 'Отметить выполненной';
    check.addEventListener('click', (e) => {
        e.stopPropagation();
        task.completed = !task.completed;
        saveData();
        renderAll();
    });
    left.appendChild(check);

    const text = document.createElement('span');
    text.className = 'task-text';
    text.style.cursor = 'pointer';
    text.title = 'Нажми, чтобы открыть и отредактировать задачу';
    text.textContent = task.title;
    text.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditTask(task.id);
    });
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
    } else {
        const b = document.createElement('span');
        b.className = 'badge';
        b.style.opacity = '0.7';
        b.textContent = 'Без даты';
        b.style.cursor = 'pointer';
        b.title = 'Нажми, чтобы поставить дату';
        b.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditTask(task.id);
        });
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

    const dateBtn = document.createElement('button');
    dateBtn.className = 'icon-btn';
    dateBtn.textContent = '📅';
    dateBtn.title = 'Изменить дату / дедлайн этой задачи';
    dateBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditTask(task.id);
    });

    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn';
    editBtn.textContent = '✎';
    editBtn.title = 'Редактировать задачу';
    editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditTask(task.id);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'icon-btn delete';
    deleteBtn.textContent = '✕';
    deleteBtn.title = 'Удалить задачу';
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`Удалить задачу «${task.title}»?`)) {
            tasks = tasks.filter(t => t.id !== task.id);
            saveData();
            renderAll();
        }
    });

    actions.appendChild(dateBtn);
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
        const items = filtered
            .filter(t => (t.quadrant || 'q2') === q)
            .sort((a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0));

        if (items.length === 0) {
            ul.innerHTML = '<li style="opacity:0.45;cursor:default;font-size:13px;">Пусто</li>';
            return;
        }
        items.forEach(task => ul.appendChild(buildTaskElement(task)));
    });
}

// ===================== КАЛЕНДАРЬ =====================
let currentCalDate = new Date();
let calFilterProjectId = 'all';
const calVisibleTypes = { task: true, goal: true, project: true };

function renderCalendarSidebar() {
    const projectList = document.getElementById('cal-project-list');
    if (!projectList) return;
    projectList.innerHTML = '';

    const allLi = document.createElement('li');
    allLi.className = 'cal-cat-item' + (calFilterProjectId === 'all' ? ' active' : '');
    allLi.innerHTML = `<span class="cal-dot" style="background:#8e8e93"></span> Все проекты`;
    allLi.addEventListener('click', () => {
        calFilterProjectId = 'all';
        renderCalendar();
    });
    projectList.appendChild(allLi);

    projects.forEach((p, idx) => {
        const colors = ['#0a84ff', '#5e5ce6', '#bf5af2', '#ff375f', '#30d158', '#64d2ff', '#ff9f0a'];
        const color = colors[idx % colors.length];
        const li = document.createElement('li');
        li.className = 'cal-cat-item' + (calFilterProjectId === p.id ? ' active' : '');
        li.innerHTML = `<span class="cal-dot" style="background:${color}"></span> ${escapeHtml(p.name)}`;
        li.addEventListener('click', () => {
            calFilterProjectId = (calFilterProjectId === p.id) ? 'all' : p.id;
            renderCalendar();
        });
        projectList.appendChild(li);
    });

    document.querySelectorAll('[data-cal-type]').forEach(el => {
        const type = el.dataset.calType;
        el.classList.toggle('active', calVisibleTypes[type]);
        el.classList.toggle('inactive', !calVisibleTypes[type]);
    });
}

function renderUnscheduledTasks() {
    const list = document.getElementById('cal-unscheduled-list');
    const countEl = document.getElementById('cal-unscheduled-count');
    if (!list) return;

    const unscheduled = tasks.filter(t => !t.deadline || String(t.deadline).trim() === '');
    if (countEl) countEl.textContent = `(${unscheduled.length})`;
    list.innerHTML = '';

    if (unscheduled.length === 0) {
        list.innerHTML = '<li style="opacity:0.55;cursor:default;font-size:13px;">Все задачи уже распределены по датам 🎉</li>';
        return;
    }

    unscheduled.forEach(task => {
        const li = document.createElement('li');
        const project = projects.find(p => p.id === task.projectId);

        const left = document.createElement('div');
        left.className = 'item-left';
        left.style.cursor = 'default';

        const check = document.createElement('span');
        check.className = 'check-box' + (task.completed ? ' done' : '');
        check.style.width = '18px';
        check.style.height = '18px';
        check.style.fontSize = '12px';
        check.textContent = task.completed ? '✓' : '';
        check.title = task.completed ? 'Вернуть в активные' : 'Отметить выполненной';
        check.addEventListener('click', (e) => {
            e.stopPropagation();
            task.completed = !task.completed;
            saveData();
            renderAll();
        });

        const title = document.createElement('span');
        title.className = 'task-text';
        title.style.cursor = 'pointer';
        title.textContent = task.title;
        title.addEventListener('click', () => openEditTask(task.id));

        const q = task.quadrant || 'q2';
        const qBadge = document.createElement('span');
        qBadge.className = 'badge';
        qBadge.textContent = q === 'q1' ? '🔴 Важно' : q === 'q2' ? '🟡 Средне' : q === 'q3' ? '🟢 Рутина' : '⚪ Потом';

        left.appendChild(check);
        left.appendChild(title);
        left.appendChild(qBadge);
        if (project) {
            const pb = document.createElement('span');
            pb.className = 'badge badge-project';
            pb.textContent = project.name;
            left.appendChild(pb);
        }

        const controls = document.createElement('div');
        controls.className = 'cal-unscheduled-controls';

        const dateInput = document.createElement('input');
        dateInput.type = 'date';
        dateInput.value = toDateStr(new Date());

        const applyBtn = document.createElement('button');
        applyBtn.className = 'action-btn';
        applyBtn.textContent = 'На дату';
        applyBtn.addEventListener('click', () => {
            if (!dateInput.value) return alert('Выбери дату');
            task.deadline = `${dateInput.value}T12:00`;
            saveData();
            renderAll();
        });

        const todayBtn = document.createElement('button');
        todayBtn.className = 'small-btn';
        todayBtn.style.width = 'auto';
        todayBtn.textContent = 'Сегодня';
        todayBtn.addEventListener('click', () => {
            task.deadline = `${toDateStr(new Date())}T12:00`;
            saveData();
            renderAll();
        });

        controls.appendChild(dateInput);
        controls.appendChild(applyBtn);
        controls.appendChild(todayBtn);

        li.appendChild(left);
        li.appendChild(controls);
        list.appendChild(li);
    });
}

function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const label = document.getElementById('cal-month-label');
    if (!grid || !label) return;

    renderCalendarSidebar();

    const year = currentCalDate.getFullYear();
    const month = currentCalDate.getMonth();

    const monthNames = [
        'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];
    label.textContent = `${monthNames[month]} ${year}`;

    grid.innerHTML = '';

    const firstDay = new Date(year, month, 1);
    let startWeekday = firstDay.getDay();
    startWeekday = (startWeekday + 6) % 7;

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const todayStr = toDateStr(new Date());

    for (let i = startWeekday - 1; i >= 0; i--) {
        const d = daysInPrevMonth - i;
        const dateObj = new Date(year, month - 1, d);
        grid.appendChild(buildCalendarDay(dateObj, true, todayStr));
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(year, month, d);
        grid.appendChild(buildCalendarDay(dateObj, false, todayStr));
    }

    const totalCells = grid.children.length;
    const remainder = totalCells % 7;
    const tail = remainder === 0 ? 0 : 7 - remainder;
    for (let d = 1; d <= tail; d++) {
        const dateObj = new Date(year, month + 1, d);
        grid.appendChild(buildCalendarDay(dateObj, true, todayStr));
    }

    renderUnscheduledTasks();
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
    num.className = 'cal-day-num';
    num.textContent = dateObj.getDate();

    const addBtn = document.createElement('button');
    addBtn.className = 'cal-add-btn';
    addBtn.textContent = '+';
    addBtn.title = 'Добавить задачу / цель / проект на этот день';
    addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openQuickAddModal(dateStr);
    });

    header.appendChild(num);
    header.appendChild(addBtn);
    dayEl.appendChild(header);

    const eventsWrap = document.createElement('div');
    eventsWrap.className = 'cal-events';

    const matchProject = (itemProjectId) => calFilterProjectId === 'all' || itemProjectId === calFilterProjectId;

    const dayProjects = calVisibleTypes.project ? projects.filter(p => {
        if (p.deadline !== dateStr) return false;
        if (calFilterProjectId !== 'all' && p.id !== calFilterProjectId) return false;
        return true;
    }) : [];

    const dayGoals = calVisibleTypes.goal ? goals.filter(g => {
        if (g.deadline !== dateStr) return false;
        return matchProject(g.projectId);
    }) : [];

    const dayTasks = calVisibleTypes.task ? tasks.filter(t => {
        const d = t.deadline ? String(t.deadline).slice(0, 10) : '';
        if (d !== dateStr) return false;
        return matchProject(t.projectId);
    }).sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (a.deadline || '').localeCompare(b.deadline || '');
    }) : [];

    const allItems = [
        ...dayProjects.map(p => ({ kind: 'project', obj: p })),
        ...dayGoals.map(g => ({ kind: 'goal', obj: g })),
        ...dayTasks.map(t => ({ kind: 'task', obj: t }))
    ];

    allItems.sort((a, b) => {
        const aDone = a.obj.completed ? 1 : 0;
        const bDone = b.obj.completed ? 1 : 0;
        return aDone - bDone;
    });

    const maxVisible = 6;

    allItems.slice(0, maxVisible).forEach(entry => {
        const obj = entry.obj;
        const el = document.createElement('div');
        el.classList.add('cal-event');

        if (entry.kind === 'project') {
            el.classList.add('type-project');
            el.innerHTML = `<span class="cal-event-text">📁 ${escapeHtml(obj.name)}</span>`;
            el.title = `Проект: ${obj.name}`;
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                openEditProject(obj.id);
            });
        } else if (entry.kind === 'goal') {
            el.classList.add('type-goal');
            if (obj.completed) el.classList.add('done');
            const check = document.createElement('span');
            check.className = 'cal-event-check';
            check.textContent = obj.completed ? '✓' : '○';
            check.title = obj.completed ? 'Вернуть в активные' : 'Отметить выполненной';
            check.addEventListener('click', (e) => {
                e.stopPropagation();
                obj.completed = !obj.completed;
                saveData();
                renderAll();
            });
            const txt = document.createElement('span');
            txt.className = 'cal-event-text';
            txt.textContent = '🎯 ' + obj.title;
            el.appendChild(check);
            el.appendChild(txt);
            el.title = `Цель: ${obj.title}`;
            el.addEventListener('click', () => openEditGoal(obj.id));
        } else {
            const q = obj.quadrant || 'q2';
            el.classList.add(q);
            if (obj.completed) el.classList.add('done');
            const time = obj.deadline && obj.deadline.includes('T') ? obj.deadline.slice(11, 16) : '';
            const check = document.createElement('span');
            check.className = 'cal-event-check';
            check.textContent = obj.completed ? '✓' : '○';
            check.title = obj.completed ? 'Вернуть в активные' : 'Отметить выполненной';
            check.addEventListener('click', (e) => {
                e.stopPropagation();
                obj.completed = !obj.completed;
                saveData();
                renderAll();
            });
            const txt = document.createElement('span');
            txt.className = 'cal-event-text';
            txt.textContent = (time ? time + ' ' : '') + obj.title;
            el.appendChild(check);
            el.appendChild(txt);
            el.title = `${time ? time + ' ' : ''}${obj.title}`;
            el.addEventListener('click', () => openEditTask(obj.id));
        }

        eventsWrap.appendChild(el);
    });

    if (allItems.length > maxVisible) {
        const more = document.createElement('div');
        more.className = 'cal-more';
        more.style.cursor = 'pointer';
        more.textContent = `+ ещё ${allItems.length - maxVisible}`;
        more.addEventListener('click', (e) => {
            e.stopPropagation();
            openDayDetailsModal(dateStr, allItems);
        });
        eventsWrap.appendChild(more);
    }

    dayEl.appendChild(eventsWrap);
    return dayEl;
}

function openDayDetailsModal(dateStr, allItems) {
    const html = allItems.map(entry => {
        const obj = entry.obj;
        if (entry.kind === 'task') {
            const q = obj.quadrant || 'q2';
            const dot = q === 'q1' ? '🔴' : q === 'q2' ? '🟡' : q === 'q3' ? '🟢' : '⚪';
            return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
                <span>${obj.completed ? '✅' : dot}</span>
                <span style="flex:1;${obj.completed ? 'text-decoration:line-through;opacity:0.6;' : ''}">${escapeHtml(obj.title)}</span>
                <button class="task-archive-btn day-open-task" data-id="${obj.id}">✎</button>
            </div>`;
        } else if (entry.kind === 'goal') {
            return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
                <span>${obj.completed ? '✅' : '🎯'}</span>
                <span style="flex:1;${obj.completed ? 'text-decoration:line-through;opacity:0.6;' : ''}">${escapeHtml(obj.title)}</span>
                <button class="task-archive-btn day-open-goal" data-id="${obj.id}">✎</button>
            </div>`;
        } else {
            return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
                <span>📁</span>
                <span style="flex:1;">${escapeHtml(obj.name)}</span>
                <button class="task-archive-btn day-open-project" data-id="${obj.id}">✎</button>
            </div>`;
        }
    }).join('');

    openModal(`События на ${dateStr}`, `<div>${html || 'Нет событий'}</div>`, () => closeModal());

    setTimeout(() => {
        document.querySelectorAll('.day-open-task').forEach(b => b.addEventListener('click', () => { closeModal(); openEditTask(b.dataset.id); }));
        document.querySelectorAll('.day-open-goal').forEach(b => b.addEventListener('click', () => { closeModal(); openEditGoal(b.dataset.id); }));
        document.querySelectorAll('.day-open-project').forEach(b => b.addEventListener('click', () => { closeModal(); openEditProject(b.dataset.id); }));
    }, 0);
}

function openQuickAddModal(dateStr) {
    const projOptions = projects.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
    const unscheduledOpts = tasks
        .filter(t => !t.deadline || String(t.deadline).trim() === '')
        .map(t => `<option value="${t.id}">${escapeHtml(t.title)}</option>`)
        .join('');

    openModal(`Добавить на ${dateStr}`, `
        <label>Что добавляем?</label>
        <select id="quick-type">
            <option value="task">✅ Задача</option>
            <option value="goal">🎯 Цель</option>
            <option value="project">📁 Проект</option>
        </select>

        <div id="quick-fields-task">
            <label>Выбрать существующую задачу без даты (необязательно)</label>
            <select id="quick-existing-task">
                <option value="">— Создать новую задачу —</option>
                ${unscheduledOpts}
            </select>

            <label>Название новой задачи</label>
            <input id="quick-title" placeholder="Введите название...">

            <label>Время</label>
            <input type="time" id="quick-time" value="12:00">

            <label>Проект</label>
            <select id="quick-task-project"><option value="">Без проекта</option>${projOptions}</select>

            <label>Квадрант</label>
            <select id="quick-quadrant">
                <option value="q1">🔴 Срочно и важно</option>
                <option value="q2" selected>🟡 Важно, но не срочно</option>
                <option value="q3">🟢 Срочно, но не важно</option>
                <option value="q4">⚪ Не срочно и не важно</option>
            </select>
        </div>

        <div id="quick-fields-goal" style="display:none;">
            <label>Название цели</label>
            <input id="quick-goal-title" placeholder="Введите цель...">

            <label>Проект</label>
            <select id="quick-goal-project"><option value="">Без проекта</option>${projOptions}</select>
        </div>

        <div id="quick-fields-project" style="display:none;">
            <label>Название проекта</label>
            <input id="quick-project-name" placeholder="Введите название...">

            <label>Описание проекта</label>
            <input id="quick-project-desc" placeholder="Необязательно">

            <p style="font-size:12px;color:var(--text-muted);">Дата готового проекта: ${dateStr}</p>
        </div>
    `, () => {
        const type = document.getElementById('quick-type').value;
        const time = document.getElementById('quick-time').value || '12:00';
        const quadrant = document.getElementById('quick-quadrant').value;

        if (type === 'task') {
            const existingId = document.getElementById('quick-existing-task').value;
            if (existingId) {
                const ex = tasks.find(t => t.id === existingId);
                if (ex) {
                    ex.deadline = `${dateStr}T${time}`;
                    if (quadrant) ex.quadrant = quadrant;
                    ex.completed = false;
                    saveData();
                    renderAll();
                    closeModal();
                    return;
                }
            }

            const title = document.getElementById('quick-title').value.trim();
            if (!title) return alert('Введите название задачи');
            const projectId = document.getElementById('quick-task-project').value || null;
            tasks.push({
                id: uid(), title, projectId, goalId: null, quadrant,
                deadline: `${dateStr}T${time}`, reminder: null,
                completed: false, notified: false, createdAt: Date.now()
            });
        } else if (type === 'goal') {
            const title = document.getElementById('quick-goal-title').value.trim();
            if (!title) return alert('Введите название цели');
            const projectId = document.getElementById('quick-goal-project').value || null;
            goals.push({ id: uid(), title, projectId, deadline: dateStr, completed: false });
        } else {
            const name = document.getElementById('quick-project-name').value.trim();
            if (!name) return alert('Введите название проекта');
            const desc = document.getElementById('quick-project-desc').value.trim();
            projects.push({ id: uid(), name, desc, deadline: dateStr, createdAt: Date.now() });
        }

        saveData();
        renderAll();
        closeModal();
    });

    const typeSel = document.getElementById('quick-type');
    if (typeSel) {
        typeSel.addEventListener('change', () => {
            const v = typeSel.value;
            document.getElementById('quick-fields-task').style.display = v === 'task' ? 'block' : 'none';
            document.getElementById('quick-fields-goal').style.display = v === 'goal' ? 'block' : 'none';
            document.getElementById('quick-fields-project').style.display = v === 'project' ? 'block' : 'none';
        });
    }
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

const calAddGlobal = document.getElementById('cal-add-global-btn');
if (calAddGlobal) calAddGlobal.addEventListener('click', () => {
    openQuickAddModal(toDateStr(new Date()));
});

document.querySelectorAll('[data-cal-type]').forEach(el => {
    el.addEventListener('click', () => {
        const type = el.dataset.calType;
        calVisibleTypes[type] = !calVisibleTypes[type];
        renderCalendar();
    });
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
    const filterEl = document.getElementById('review-filter');
    const filter = filterEl ? filterEl.value : 'all';

    let filteredReviews = reviews.slice().reverse();
    if (filter === 'general') {
        filteredReviews = filteredReviews.filter(r => !r.projectId);
    } else if (filter !== 'all') {
        filteredReviews = filteredReviews.filter(r => r.projectId === filter);
    }

    const statsEl = document.getElementById('review-auto-stats');
    if (statsEl) {
        let statsTitle = 'Общая статистика';
        let statsTasks = tasks;
        let statsGoals = goals;

        if (filter !== 'all' && filter !== 'general') {
            const proj = projects.find(p => p.id === filter);
            if (proj) {
                statsTitle = `Проект: ${proj.name}`;
                statsTasks = tasks.filter(t => t.projectId === proj.id);
                statsGoals = goals.filter(g => g.projectId === proj.id);
            }
        }

        const completedCount = statsTasks.filter(t => t.completed).length;
        statsEl.innerHTML = `
            <strong>${escapeHtml(statsTitle)}:</strong><br>
            Всего задач: ${statsTasks.length} · Выполнено: ${completedCount} · Активные цели: ${statsGoals.filter(g => !g.completed).length}
        `;
    }

    const list = document.getElementById('review-list');
    if (!list) return;
    list.innerHTML = '';

    if (filteredReviews.length === 0) {
        list.innerHTML = '<li style="opacity:0.6;cursor:default;">Итогов пока нет. Подведи итоги недели или месяца.</li>';
        return;
    }

    filteredReviews.forEach(rev => {
        const li = document.createElement('li');
        const left = document.createElement('div');
        left.className = 'item-left';
        left.style.cursor = 'default';

        const proj = rev.projectId ? projects.find(p => p.id === rev.projectId) : null;
        const projBadge = proj
            ? `<span class="badge badge-project">${escapeHtml(proj.name)}</span>`
            : `<span class="badge">Общие</span>`;

        left.innerHTML = `
            <div>
                <div style="margin-bottom:4px;">${projBadge} <strong>${rev.type === 'week' ? 'Итоги недели' : 'Итоги месяца'} (${new Date(rev.date).toLocaleDateString('ru-RU')})</strong></div>
                <span style="color:#8ee;font-size:13px;">✅ ${escapeHtml(rev.worked || '—')}</span><br>
                <span style="color:#f99;font-size:13px;">⚠️ ${escapeHtml(rev.failed || '—')}</span><br>
                <span style="color:#ffd43b;font-size:13px;">🔄 ${escapeHtml(rev.change || '—')}</span>
            </div>
        `;

        const actions = document.createElement('div');
        actions.className = 'item-actions';
        const del = document.createElement('button');
        del.className = 'icon-btn delete';
        del.textContent = '✕';
        del.title = 'Удалить итоги';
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

const reviewFilterEl = document.getElementById('review-filter');
if (reviewFilterEl) {
    reviewFilterEl.addEventListener('change', renderReviews);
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
        <label>Название</label>
        <input id="edit-name" value="${escapeHtml(project.name)}" placeholder="Название">
        <label>Описание</label>
        <input id="edit-desc" value="${escapeHtml(project.desc || '')}" placeholder="Описание">
        <label>Дата готового проекта</label>
        <input type="date" id="edit-deadline" value="${project.deadline || ''}">
    `, () => {
        const newName = document.getElementById('edit-name').value.trim();
        if (!newName) return alert('Название не может быть пустым');
        project.name = newName;
        project.desc = document.getElementById('edit-desc').value.trim();
        project.deadline = document.getElementById('edit-deadline').value || null;
        saveData();
        renderAll();
        closeModal();
    });
}

function openEditGoal(id) {
    const goal = goals.find(g => g.id === id);
    if (!goal) return;
    const projOptions = projects.map(p =>
        `<option value="${p.id}" ${goal.projectId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`
    ).join('');
    openModal('Редактировать цель', `
        <label>Название цели</label>
        <input id="edit-title" value="${escapeHtml(goal.title)}">
        <label>Проект</label>
        <select id="edit-project"><option value="">Без проекта</option>${projOptions}</select>
        <label>Дедлайн</label>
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
        `<option value="${p.id}" ${task.projectId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`
    ).join('');
    openModal('Редактировать задачу', `
        <label>Название задачи</label>
        <input id="edit-title" value="${escapeHtml(task.title)}">
        <label>Проект</label>
        <select id="edit-project"><option value="">Без проекта</option>${projOptions}</select>
        <label>Квадрант</label>
        <select id="edit-quadrant">
            <option value="q1" ${task.quadrant === 'q1' ? 'selected' : ''}>🔴 Срочно и важно</option>
            <option value="q2" ${task.quadrant === 'q2' ? 'selected' : ''}>🟡 Важно, но не срочно</option>
            <option value="q3" ${task.quadrant === 'q3' ? 'selected' : ''}>🟢 Срочно, но не важно</option>
            <option value="q4" ${task.quadrant === 'q4' ? 'selected' : ''}>⚪ Не срочно и не важно</option>
        </select>
        <label>Дедлайн этой задачи</label>
        <input type="datetime-local" id="edit-deadline" value="${task.deadline || ''}">
        <label>Напоминание</label>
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
    const deadlineInput = document.getElementById('project-deadline');
    const name = nameInput.value.trim();
    if (!name) return alert('Введите название проекта');
    projects.push({
        id: uid(),
        name,
        desc: descInput.value.trim(),
        deadline: deadlineInput ? (deadlineInput.value || null) : null,
        createdAt: Date.now()
    });
    saveData();
    renderAll();
    nameInput.value = '';
    descInput.value = '';
    if (deadlineInput) deadlineInput.value = '';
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
    const projectId = document.getElementById('review-project').value || null;
    const worked = document.getElementById('review-worked').value.trim();
    const failed = document.getElementById('review-failed').value.trim();
    const change = document.getElementById('review-change').value.trim();
    if (!worked && !failed && !change) return alert('Заполни хотя бы одно поле');
    reviews.push({ id: uid(), type, projectId, worked, failed, change, date: new Date().toISOString() });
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

const taskFilterEl = document.getElementById('task-filter');
if (taskFilterEl) taskFilterEl.addEventListener('change', renderTasks);

const goalFilterEl = document.getElementById('goal-filter');
if (goalFilterEl) goalFilterEl.addEventListener('change', renderGoals);

// ===================== ЭКСПОРТ / ИМПОРТ =====================
const exportBtn = document.getElementById('export-data-btn');
if (exportBtn) {
    exportBtn.addEventListener('click', () => {
        const data = { projects, goals, tasks, reviews, exportedAt: new Date().toISOString() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'orbit-business-backup.txt';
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
    const now = new Date();

    const defaults = [
        toDateTimeLocal(new Date(now.getTime() + 2 * 60 * 60 * 1000)),
        toDateTimeLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0)),
        toDateTimeLocal(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 12, 0))
    ];

    const html = steps.map((s, i) => `
        <div class="micro-step-row">
            <label>Шаг ${i + 1}: название</label>
            <input id="micro-title-${i}" value="${escapeHtml(s)}">
            <label>Дата и время шага ${i + 1} (свой дедлайн)</label>
            <input type="datetime-local" id="micro-deadline-${i}" value="${defaults[i]}">
        </div>
    `).join('');

    openModal('Разбить на шаги: ' + raw, html, () => {
        let created = 0;
        steps.forEach((_, i) => {
            const title = document.getElementById(`micro-title-${i}`).value.trim();
            const deadline = document.getElementById(`micro-deadline-${i}`).value || null;
            if (!title) return;
            tasks.push({
                id: uid(), title, projectId: null, goalId: null,
                quadrant: 'q2', deadline, reminder: null,
                completed: false, notified: false, createdAt: Date.now() + i
            });
            created++;
        });

        if (!created) return alert('Заполни хотя бы один шаг');
        saveData();
        renderAll();
        input.value = '';
        closeModal();
        alert(`✨ Создано шагов: ${created}. У каждого шага своя дата!`);
    });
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

// ===================== ПРОФИЛИ =====================
// ===================== ПРОФИЛИ =====================
function updateProfileBar() {
    const bar = document.getElementById('profile-bar');
    if (!bar) return;
    if (activeProfileId === 'guest') {
        bar.textContent = '👤 Гость · сменить';
    } else {
        const p = getActiveProfile();
        bar.textContent = p ? `👤 ${p.name} · сменить` : '👤 Войти / профиль';
    }
    bar.onclick = openAuth;
}

function openAuth() {
    const ov = document.getElementById('auth-overlay');
    if (ov) ov.classList.remove('hidden');
    renderAuthProfiles();
}

function closeAuth() {
    const ov = document.getElementById('auth-overlay');
    if (ov) ov.classList.add('hidden');
}

function renderAuthProfiles() {
    const box = document.getElementById('auth-profiles');
    if (!box) return;
    box.innerHTML = '';
    if (!profiles.length) return;

    const title = document.createElement('p');
    title.textContent = 'Существующие профили (нажми, чтобы войти):';
    title.style.margin = '10px 0 4px';
    box.appendChild(title);

    profiles.forEach(p => {
        const b = document.createElement('button');
        b.className = 'auth-profile-btn';
        b.textContent = p.name + (p.pin ? ' 🔒' : '');
        b.onclick = () => {
            if (p.pin) {
                const pin = prompt('Введите PIN для профиля «' + p.name + '»');
                if (pin === null) return;
                if (pin !== p.pin) return alert('Неверный PIN');
            }
            enterProfile(p.id);
        };
        box.appendChild(b);
    });
}

function enterProfile(id) {
    activeProfileId = id;
    localStorage.setItem('orbit_active_profile_v1', id);
    loadProfileData();
    renderAll();
    updateProfileBar();
    closeAuth();
}

function loginOrRegister() {
    const nameEl = document.getElementById('auth-name');
    const pinEl = document.getElementById('auth-pin');
    const name = nameEl.value.trim();
    const pin = pinEl.value.trim();

    if (!name) return alert('Введите имя профиля');

    let p = profiles.find(x => x.name.toLowerCase() === name.toLowerCase());

    if (p) {
        if (p.pin) {
            if (!pin) return alert('У этого профиля есть PIN — введите его');
            if (p.pin !== pin) return alert('Неверный PIN');
        }
        enterProfile(p.id);
        return;
    }

    // Новый профиль
    if (pin && !/^\d{4,6}$/.test(pin)) {
        return alert('PIN должен быть 4–6 цифр (или оставь пустым)');
    }

    const id = uid();
    profiles.push({ id, name, pin: pin || '', createdAt: Date.now() });
    saveProfiles();

    // Если это первый профиль — переносим старые данные, если есть
    if (profiles.length === 1) {
        try {
            const oldData = {
                projects: JSON.parse(localStorage.getItem('orbit_projects_v21')) || [],
                goals: JSON.parse(localStorage.getItem('orbit_goals_v21')) || [],
                tasks: JSON.parse(localStorage.getItem('orbit_tasks_v21')) || [],
                reviews: JSON.parse(localStorage.getItem('orbit_reviews_v21')) || []
            };
            if (oldData.projects.length || oldData.goals.length || oldData.tasks.length || oldData.reviews.length) {
                localStorage.setItem('orbit_data_' + id, JSON.stringify(oldData));
            }
        } catch (e) {}
    }

    enterProfile(id);
}

function enterGuest() {
    activeProfileId = 'guest';
    localStorage.setItem('orbit_active_profile_v1', 'guest');
    loadProfileData();
    renderAll();
    updateProfileBar();
    closeAuth();
}

const authLoginBtn = document.getElementById('auth-login-btn');
if (authLoginBtn) authLoginBtn.addEventListener('click', loginOrRegister);

const authGuestBtn = document.getElementById('auth-guest-btn');
if (authGuestBtn) authGuestBtn.addEventListener('click', enterGuest);

const authPinEl = document.getElementById('auth-pin');
if (authPinEl) {
    authPinEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') loginOrRegister();
    });
}
// ===================== ЗАЩИТА ОТ КОПИРОВАНИЯ =====================
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
    const key = (e.key || '').toUpperCase();
    if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['I','J','C'].includes(key)) || (e.ctrlKey && key === 'U')) {
        e.preventDefault();
    }
});

// ===================== СТАРТ =====================
initTheme();
updateGreeting();
loadProfileData();
renderAll();
updateProfileBar();

if (!getActiveProfile()) {
    openAuth();
}