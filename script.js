// Загрузка данных
let projects = JSON.parse(localStorage.getItem('orbit_projects')) || [];
let goals = JSON.parse(localStorage.getItem('orbit_goals')) || [];
let tasks = JSON.parse(localStorage.getItem('orbit_tasks')) || [];

function saveData() {
    localStorage.setItem('orbit_projects', JSON.stringify(projects));
    localStorage.setItem('orbit_goals', JSON.stringify(goals));
    localStorage.setItem('orbit_tasks', JSON.stringify(tasks));
}

// Переключение вкладок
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

// Рендер списков
function renderList(listId, array) {
    const list = document.getElementById(listId);
    list.innerHTML = '';

    array.forEach((item, index) => {
        const li = document.createElement('li');
        li.textContent = item.text;

        const btn = document.createElement('button');
        btn.textContent = '✕';
        btn.onclick = () => {
            if (confirm('Удалить?')) {
                array.splice(index, 1);
                saveData();
                renderAll();
            }
        };

        li.appendChild(btn);
        list.appendChild(li);
    });
}

function renderAll() {
    renderList('project-list', projects);
    renderList('goal-list', goals);
    renderList('task-list', tasks);

    document.getElementById('project-count').textContent = projects.length;
    document.getElementById('goal-count').textContent = goals.length;
    document.getElementById('task-count').textContent = tasks.length;
}

// Добавление
function setupAdd(inputId, buttonId, array) {
    const input = document.getElementById(inputId);
    const button = document.getElementById(buttonId);

    button.addEventListener('click', () => {
        const text = input.value.trim();
        if (!text) return;

        array.push({ text });
        saveData();
        renderAll();
        input.value = '';
    });
}

setupAdd('project-input', 'add-project-btn', projects);
setupAdd('goal-input', 'add-goal-btn', goals);
setupAdd('task-input', 'add-task-btn', tasks);

renderAll();