// --- ЗАГРУЗКА ДАННЫХ ---
let tasks = JSON.parse(localStorage.getItem('orbit_tasks')) || [];
let goals = JSON.parse(localStorage.getItem('orbit_goals')) || [];
let projects = JSON.parse(localStorage.getItem('orbit_projects')) || [];

function saveData() {
    localStorage.setItem('orbit_tasks', JSON.stringify(tasks));
    localStorage.setItem('orbit_goals', JSON.stringify(goals));
    localStorage.setItem('orbit_projects', JSON.stringify(projects));
}

// --- ПЕРЕКЛЮЧЕНИЕ РАЗДЕЛОВ ---
const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.page');

navItems.forEach(item => {
    item.addEventListener('click', () => {
        navItems.forEach(n => n.classList.remove('active'));
        pages.forEach(p => p.classList.remove('active'));

        item.classList.add('active');
        document.getElementById(item.dataset.target).classList.add('active');
    });
});

// --- ПРИВЕТСТВИЕ ПО ВРЕМЕНИ СУТОК ---
function updateGreeting() {
    const hour = new Date().getHours();
    const greetingEl = document.getElementById('greeting');
    if (hour < 12) greetingEl.textContent = 'Доброе утро!';
    else if (hour < 18) greetingEl.textContent = 'Добрый день!';
    else greetingEl.textContent = 'Добрый вечер!';
}

// --- ВЫПАДАЮЩИЙ СПИСОК ПРОЕКТОВ ДЛЯ ЗАДАЧ ---
function updateProjectSelect() {
    const select = document.getElementById('task-project');
    const currentValue = select.value;
    select.innerHTML = '<option value="">Без проекта</option>';

    projects.forEach(project => {
        const option = document.createElement('option');
        option.value = project.id;
        option.textContent = project.text;
        select.appendChild(option);
    });

    select.value = currentValue;
}

// --- ОТРИСОВКА ЗАДАЧ ---
function renderTasks() {
    const taskList = document.getElementById('task-list');
    const dashboardList = document.getElementById('dashboard-task-list');
    taskList.innerHTML = '';
    dashboardList.innerHTML = '';

    tasks.forEach((task, index) => {
        const project = projects.find(p => p.id === task.projectId);

        const li = document.createElement('li');
        if (task.completed) li.classList.add('completed');

        const left = document.createElement('div');
        left.classList.add('task-left');

        const dot = document.createElement('span');
        dot.classList.add('priority-dot', `priority-${task.priority || 'medium'}`);

        const text = document.createElement('span');
        text.classList.add('task-text');
        text.textContent = task.text;

        left.appendChild(dot);
        left.appendChild(text);

        if (project) {
            const badge = document.createElement('span');
            badge.classList.add('task-badge');
            badge.textContent = project.text;
            left.appendChild(badge);
        }

        left.addEventListener('click', () => {
            tasks[index].completed = !tasks[index].completed;
            saveData();
            renderAll();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '✕';
        deleteBtn.classList.add('delete-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            tasks.splice(index, 1);
            saveData();
            renderAll();
        });

        li.appendChild(left);
        li.appendChild(deleteBtn);
        taskList.appendChild(li);

        // Показываем до 5 активных задач на главной
        const activeCount = dashboardList.children.length;
        if (!task.completed && activeCount < 5) {
            const clone = li.cloneNode(true);
            clone.querySelector('.delete-btn').remove();
            clone.querySelector('.task-left').addEventListener('click', () => {
                tasks[index].completed = true;
                saveData();
                renderAll();
            });
            dashboardList.appendChild(clone);
        }
    });

    if (dashboardList.children.length === 0) {
        dashboardList.innerHTML = '<li style="opacity:0.6; cursor:default;">Нет активных задач</li>';
    }
}

// --- УНИВЕРСАЛЬНАЯ ОТРИСОВКА ПРОСТЫХ СПИСКОВ (ЦЕЛИ / ПРОЕКТЫ) ---
function renderSimpleList(listId, itemsArray, isProject = false) {
    const listElement = document.getElementById(listId);
    listElement.innerHTML = '';

    itemsArray.forEach((item, index) => {
        const li = document.createElement('li');
        if (item.completed) li.classList.add('completed');

        const span = document.createElement('span');
        span.textContent = item.text;
        span.classList.add('task-left');
        span.style.padding = '0';

        span.addEventListener('click', () => {
            itemsArray[index].completed = !itemsArray[index].completed;
            saveData();
            renderAll();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '✕';
        deleteBtn.classList.add('delete-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isProject) {
                // Отвязываем задачи от удалённого проекта
                tasks.forEach(t => {
                    if (t.projectId === item.id) t.projectId = null;
                });
            }
            itemsArray.splice(index, 1);
            saveData();
            renderAll();
        });

        li.appendChild(span);
        li.appendChild(deleteBtn);
        listElement.appendChild(li);
    });
}

// --- ОТРИСОВКА ВСЕГО ---
function renderAll() {
    updateProjectSelect();
    renderTasks();
    renderSimpleList('goal-list', goals, false);
    renderSimpleList('project-list', projects, true);

    document.getElementById('task-count').textContent = tasks.filter(t => !t.completed).length;
    document.getElementById('goal-count').textContent = goals.filter(g => !g.completed).length;
    document.getElementById('project-count').textContent = projects.length;
}

// --- ДОБАВЛЕНИЕ ЗАДАЧИ ---
document.getElementById('add-task-btn').addEventListener('click', () => {
    const input = document.getElementById('task-input');
    const priority = document.getElementById('task-priority').value;
    const projectId = document.getElementById('task-project').value || null;
    const text = input.value.trim();

    if (!text) return;

    tasks.push({
        text: text,
        completed: false,
        priority: priority,
        projectId: projectId ? Number(projectId) : null
    });
    saveData();
    renderAll();
    input.value = '';
});

document.getElementById('task-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') document.getElementById('add-task-btn').click();
});

// --- ДОБАВЛЕНИЕ ЦЕЛИ ---
document.getElementById('add-goal-btn').addEventListener('click', () => {
    const input = document.getElementById('goal-input');
    const text = input.value.trim();
    if (!text) return;

    goals.push({ text: text, completed: false });
    saveData();
    renderAll();
    input.value = '';
});

document.getElementById('goal-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') document.getElementById('add-goal-btn').click();
});

// --- ДОБАВЛЕНИЕ ПРОЕКТА ---
document.getElementById('add-project-btn').addEventListener('click', () => {
    const input = document.getElementById('project-input');
    const text = input.value.trim();
    if (!text) return;

    projects.push({ id: Date.now(), text: text, completed: false });
    saveData();
    renderAll();
    input.value = '';
});

document.getElementById('project-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') document.getElementById('add-project-btn').click();
});

// --- СТАРТ ---
updateGreeting();
renderAll();