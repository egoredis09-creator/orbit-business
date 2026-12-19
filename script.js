// ===================== ДАННЫЕ =====================
let projects = JSON.parse(localStorage.getItem('orbit_projects_v2')) || [];
let goals = JSON.parse(localStorage.getItem('orbit_goals_v2')) || [];
let tasks = JSON.parse(localStorage.getItem('orbit_tasks_v2')) || [];
let reviews = JSON.parse(localStorage.getItem('orbit_reviews_v2')) || [];

function saveData() {
    localStorage.setItem('orbit_projects_v2', JSON.stringify(projects));
    localStorage.setItem('orbit_goals_v2', JSON.stringify(goals));
    localStorage.setItem('orbit_tasks_v2', JSON.stringify(tasks));
    localStorage.setItem('orbit_reviews_v2', JSON.stringify(reviews));
}

function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ===================== НАВИГАЦИЯ =====================
const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.page');

function switchPage(target) {
    navItems.forEach(n => n.classList.toggle('active', n.dataset.target === target));
    pages.forEach(p => p.classList.toggle('active', p.id === target));
}

navItems.forEach(item => {
    item.addEventListener('click', () => switchPage(item.dataset.target));
});

// Кликабельные карточки на главной
document.querySelectorAll('.stat-card.clickable').forEach(card => {
    card.addEventListener('click', () => switchPage(card.dataset.go));
});

// ===================== ПРИВЕТСТВИЕ =====================
function updateGreeting() {
    const hour = new Date().getHours();
    const el = document.getElementById('greeting');
    if (hour < 12) el.textContent = 'Доброе утро!';
    else if (hour < 18) el.textContent = 'Добрый день!';
    else el.textContent = 'Добрый вечер!';
}

// ===================== ФИЛЬТРЫ И СЕЛЕКТЫ =====================
function fillSelect(selectEl, items, firstLabel, valueKey = 'id', textKey = 'name') {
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
    fillSelect(document.getElementById('goal-project'), projects, 'Без проекта');
    fillSelect(document.getElementById('goal-filter'), projects, 'Все проекты');
    fillSelect(document.getElementById('task-project'), projects, 'Без проекта');
    fillSelect(document.getElementById('task-filter'), projects, 'Все проекты');

    const taskProjectSelect = document.getElementById('task-project');
    const taskGoalSelect = document.getElementById('task-goal');
    const selectedProj = taskProjectSelect.value;
    const filteredGoals = goals.filter(g => !selectedProj || g.projectId === selectedProj);
    fillSelect(taskGoalSelect, filteredGoals, 'Без цели', 'id', 'title');
}

document.getElementById('task-project').addEventListener('change', updateSelects);
document.getElementById('goal-filter').addEventListener('change', renderAll);
document.getElementById('task-filter').addEventListener('change', renderAll);

// ===================== РЕНДЕР ПРОЕКТОВ =====================
function renderProjects() {
    const list = document.getElementById('project-list');
    list.innerHTML = '';

    if (projects.length === 0) {
        list.innerHTML = '<li style="opacity:0.6;cursor:default;">Проектов пока нет. Создай первый — например, «ORBIT BUSINESS».</li>';
        return;
    }

    projects.forEach(project => {
        const li = document.createElement('li');

        const left = document.createElement('div');
        left.classList.add('item-left');

        const title = document.createElement('strong');
        title.textContent = project.name;

        left.appendChild(title);

        if (project.desc) {
            const desc = document.createElement('span');
            desc.classList.add('badge');
            desc.textContent = project.desc;
            left.appendChild(desc);
        }

        const goalsCount = goals.filter(g => g.projectId === project.id).length;
        const tasksCount = tasks.filter(t => t.projectId === project.id && !t.completed).length;

        const statsBadge = document.createElement('span');
        statsBadge.classList.add('badge', 'badge-project');
        statsBadge.textContent = `Целей: ${goalsCount} · Задач: ${tasksCount}`;
        left.appendChild(statsBadge);

        const actions = document.createElement('div');
        actions.classList.add('item-actions');

        const editBtn = document.createElement('button');
        editBtn.className = 'icon-btn';
        editBtn.textContent = '✎';
        editBtn.title = 'Редактировать';
        editBtn.addEventListener('click', () => openEditProject(project.id));

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'icon-btn delete';
        deleteBtn.textContent = '✕';
        deleteBtn.title = 'Удалить проект';
        deleteBtn.addEventListener('click', () => {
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

// ===================== РЕНДЕР ЦЕЛЕЙ =====================
function renderGoals() {
    const list = document.getElementById('goal-list');
    const filterId = document.getElementById('goal-filter').value;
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
        left.classList.add('item-left');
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
        actions.classList.add('item-actions');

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

// ===================== РЕНДЕР ЗАДАЧ (МАТРИЦА) =====================
function buildTaskElement(task) {
    const li = document.createElement('li');
    if (task.completed) li.classList.add('completed');

    const left = document.createElement('div');
    left.classList.add('item-left');
    left.addEventListener('click', () => {
        task.completed = !task.completed;
        if (task.completed) task.completedAt = new Date().toISOString();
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
    actions.classList.add('item-actions');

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
    const filterId = document.getElementById('task-filter').value;
    const filtered = filterId ? tasks.filter(t => t.projectId === filterId) : tasks;

    ['q1', 'q2', 'q3', 'q4'].forEach(q => {
        const ul = document.getElementById('list-' + q);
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
    document.getElementById('project-count').textContent = projects.length;
    document.getElementById('goal-count').textContent = goals.filter(g => !g.completed).length;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const focusTasks = tasks.filter(t => {
        if (t.completed) return false;
        if (t.quadrant === 'q1') return true;
        if (t.deadline) {
            const dl = new Date(t.deadline);
            if (dl <= new Date(now.getTime() + 24 * 60 * 60 * 1000)) return true;
        }
        return false;
    });

    document.getElementById('task-count').textContent = focusTasks.length;

    const list = document.getElementById('dashboard-task-list');
    list.innerHTML = '';

    if (focusTasks.length === 0) {
        list.innerHTML = '<li style="opacity:0.6;cursor:default;">На сегодня срочных задач нет. Загляни в жёлтый квадрант (важное, но не срочное) — там твой рост.</li>';
        return;
    }

    focusTasks.slice(0, 8).forEach(task => {
        const el = buildTaskElement(task);
        list.appendChild(el);
    });
}

// ===================== ИТОГИ =====================
function renderReviews() {
    const completedCount = tasks.filter(t => t.completed).length;
    const totalCount = tasks.length;
    const activeProjects = projects.length;
    const activeGoals = goals.filter(g => !g.completed).length;

    document.getElementById('review-auto-stats').innerHTML = `
        <strong>Автоматическая статистика сейчас:</strong><br>
        Всего задач: ${totalCount} · Выполнено: ${completedCount} · Активные цели: ${activeGoals} · Проекты: ${activeProjects}
    `;

    const list = document.getElementById('review-list');
    list.innerHTML = '';

    if (reviews.length === 0) {
        list.innerHTML = '<li style="opacity:0.6;cursor:default;">Итогов пока нет. Подведи итоги недели или месяца.</li>';
        return;
    }

    reviews.slice().reverse().forEach(rev => {
        const li = document.createElement('li');
        const left = document.createElement('div');
        left.classList.add('item-left');
        left.style.cursor = 'default';

        left.innerHTML = `
            <div>
                <strong>${rev.type === 'week' ? 'Итоги недели' : 'Итоги месяца'} (${new Date(rev.date).toLocaleDateString('ru-RU')})</strong><br>
                <span style="color:#8ee; font-size:13px;">✅ Сработало: ${rev.worked || '—'}</span><br>
                <span style="color:#f99; font-size:13px;">⚠️ Неэффективно: ${rev.failed || '—'}</span><br>
                <span style="color:#ffd43b; font-size:13px;">🔄 Изменить: ${rev.change || '—'}</span>
            </div>
        `;

        const actions = document.createElement('div');
        actions.classList.add('item-actions');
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

// ===================== ДОБАВЛЕНИЕ =====================
document.getElementById('add-project-btn').addEventListener('click', () => {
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

document.getElementById('add-goal-btn').addEventListener('click', () => {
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

document.getElementById('add-task-btn').addEventListener('click', () => {
    const input = document.getElementById('task-input');
    const projectId = document.getElementById('task-project').value || null;
    const goalId = document.getElementById('task-goal').value || null;
    const quadrant = document.getElementById('task-quadrant').value;
    const deadline = document.getElementById('task-deadline').value || null;
    const reminder = document.getElementById('task-reminder').value || null;
    const title = input.value.trim();

    if (!title) return alert('Введите задачу');

    tasks.push({
        id: uid(),
        title,
        projectId,
        goalId,
        quadrant,
        deadline,
        reminder,
        completed: false,
        notified: false,
        createdAt: Date.now()
    });
    saveData();
    renderAll();
    input.value = '';
    document.getElementById('task-deadline').value = '';
    document.getElementById('task-reminder').value = '';
});

// ===================== РЕДАКТИРОВАНИЕ (МОДАЛКА) =====================
const modal = document.getElementById('edit-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
let currentSaveHandler = null;

function openModal(title, bodyHTML, saveHandler) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHTML;
    currentSaveHandler = saveHandler;
    modal.classList.remove('hidden');
}

function closeModal() {
    modal.classList.add('hidden');
    modalBody.innerHTML = '';
    currentSaveHandler = null;
}

document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
document.getElementById('modal-save-btn').addEventListener('click', () => {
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
        task.deadlineNotified = false;
        saveData();
        renderAll();
        closeModal();
    });
}

// ===================== ИТОГИ: ДОБАВЛЕНИЕ =====================
document.getElementById('add-review-btn').addEventListener('click', () => {
    const type = document.getElementById('review-type').value;
    const worked = document.getElementById('review-worked').value.trim();
    const failed = document.getElementById('review-failed').value.trim();
    const change = document.getElementById('review-change').value.trim();

    if (!worked && !failed && !change) return alert('Заполни хотя бы одно поле итогов');

    reviews.push({
        id: uid(),
        type,
        worked,
        failed,
        change,
        date: new Date().toISOString()
    });
    saveData();
    renderAll();

    document.getElementById('review-worked').value = '';
    document.getElementById('review-failed').value = '';
    document.getElementById('review-change').value = '';
});

// ===================== УВЕДОМЛЕНИЯ И НАПОМИНАНИЯ =====================
document.getElementById('enable-notifications-btn').addEventListener('click', () => {
    if (!('Notification' in window)) {
        alert('Ваш браузер не поддерживает системные уведомления. Будут всплывающие окна на странице.');
        return;
    }
    Notification.requestPermission().then(perm => {
        if (perm === 'granted') {
            alert('Уведомления включены! Пока вкладка открыта, напоминания и дедлайны будут приходить.');
        } else {
            alert('Уведомления не разрешены. Будут всплывающие окна на странице.');
        }
    });
});

function beep() {
    const soundEnabled = document.getElementById('sound-enabled')?.checked;
    if (!soundEnabled) return;

    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
        osc.start();
        osc.stop(ctx.currentTime + 0.7);
    } catch (e) {}
}

function showSiteToast(title, text) {
    const toast = document.createElement('div');
    toast.classList.add('deadline-toast');
    toast.innerHTML = `<strong>${title}</strong><span>${text}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.4s';
        setTimeout(() => toast.remove(), 400);
    }, 6000);
}

function showNotification(title, body, isDeadline = false) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body });
    } else if (isDeadline) {
        showSiteToast(title, body);
    } else {
        alert(`${title}\n${body}`);
    }
    beep();
}

function checkRemindersAndDeadlines() {
    const now = new Date();
    let changed = false;

    // 1. Напоминания по задачам
    tasks.forEach(task => {
        if (!task.reminder || task.completed || task.notified) return;
        const remTime = new Date(task.reminder);
        if (remTime <= now) {
            task.notified = true;
            changed = true;
            showNotification('⏰ Напоминание', task.title);
        }
    });

    // 2. Дедлайны задач (когда время вышло)
    tasks.forEach(task => {
        if (!task.deadline || task.completed || task.deadlineNotified) return;
        const dl = new Date(task.deadline);
        if (dl <= now) {
            task.deadlineNotified = true;
            changed = true;
            showNotification('🚨 Дедлайн задачи истёк!', `«${task.title}» — время вышло.`, true);
        }
    });

    // 3. Дедлайны целей (дата наступила, конец дня прошёл)
    goals.forEach(goal => {
        if (!goal.deadline || goal.completed || goal.deadlineNotified) return;
        const endOfDay = new Date(goal.deadline + 'T23:59:59');
        if (endOfDay <= now) {
            goal.deadlineNotified = true;
            changed = true;
            showNotification('🎯 Дедлайн цели истёк!', `«${goal.title}» — срок вышел.`, true);
        }
    });

    if (changed) saveData();
}

setInterval(checkRemindersAndDeadlines, 20000);
// Проверка сразу при загрузке страницы
setTimeout(checkRemindersAndDeadlines, 2000);
    if (!('Notification' in window)) {
        alert('Ваш браузер не поддерживает уведомления');
        return;
    }
    Notification.requestPermission().then(perm => {
        if (perm === 'granted') {
            alert('Уведомления включены! Пока вкладка открыта, напоминания будут приходить.');
        } else {
            alert('Уведомления не разрешены. Будут всплывающие окна на странице.');
        }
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
        const remTime = new Date(task.reminder);
        if (remTime <= now) {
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

// ===================== ПСИХОЛОГИЧЕСКИЕ УПРАЖНЕНИЯ =====================
let timerInterval = null;
document.getElementById('start-5min-btn').addEventListener('click', () => {
    const display = document.getElementById('timer-display');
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

document.getElementById('micro-task-btn').addEventListener('click', () => {
    const input = document.getElementById('micro-task-input');
    const raw = input.value.trim();
    if (!raw) return alert('Напиши большую задачу');

    const steps = [
        `Шаг 1: Подготовка — ${raw} (5 минут)`,
        `Шаг 2: Основное действие — ${raw} (15 минут)`,
        `Шаг 3: Завершение — проверить результат «${raw}»`
    ];

    const projectId = document.getElementById('task-project').value || null;

    steps.forEach((title, i) => {
        tasks.push({
            id: uid(),
            title,
            projectId,
            goalId: null,
            quadrant: 'q2',
            deadline: null,
            reminder: null,
            completed: false,
            notified: false,
            createdAt: Date.now() + i
        });
    });

    saveData();
    renderAll();
    input.value = '';
    alert('Создано 3 маленьких шага в жёлтом квадранте (важно, но не срочно). Загляни в «Матрица задач»!');
});

// ===================== СТАРТ =====================
updateGreeting();
renderAll();