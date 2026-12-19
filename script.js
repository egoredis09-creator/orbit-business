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
    const filtered = filterId ? tasks.filter(t => t.projectId === filterId) : tasks;

    ['q1', 'q2', 'q3', 'q4'].forEach(q => {
        const ul = document.getElementById('list-' + q);
        if (!ul) return;
        ul.innerHTML = '';
        const items = filtered.filter(t => (t.quadrant || 'q2') === q);
        if (items.length === 0) {
            ul.innerHTML = '<li style="opacity:0.45;cursor:default;font-size:13px;">Пусто</li>';
            return;
        }
        items.forEach(task => ul.appendChild(buildTaskElement(task)));
    });
}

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
    renderDashboard();
    renderReviews();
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

const microBtn = document.getElementById('micro-task-btn');
if (microBtn) microBtn.addEventListener('click', () => {
    const input = document.getElementById('micro-task-input');
    const raw = input.value.trim();
    if (!raw) return alert('Напиши большую задачу');
    const steps = [
        `Шаг 1: Подготовка — ${raw} (5 минут)`,
        `Шаг 2: Основное действие — ${raw} (15 минут)`,
        `Шаг 3: Завершение — проверить результат «${raw}»`
    ];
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
    alert('Создано 3 шага в жёлтом квадранте!');
});

// ===================== СТАРТ =====================
updateGreeting();
renderAll();