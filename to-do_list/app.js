const STORAGE_KEY = "todo-app-tasks";

/** @type {Record<string, string>} */
const CATEGORIES = {
  study: "Учёба",
  work: "Работа",
  health: "Здоровье",
  hobby: "Хобби",
  home: "Домашние дела",
  personal: "Личное",
  finance: "Финансы",
  other: "Другое",
};

/** @type {Record<string, string>} */
const PRIORITY_LABELS = {
  high: "Высокий",
  medium: "Средний",
  low: "Низкий",
};

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

const form = document.getElementById("add-form");
const input = document.getElementById("task-input");
const priorityInput = document.getElementById("priority-input");
const categoryInput = document.getElementById("category-input");
const deadlineInput = document.getElementById("deadline-input");
const categoryFilter = document.getElementById("category-filter");
const list = document.getElementById("task-list");
const empty = document.getElementById("empty-state");
const counterEl = document.getElementById("counter");
const filterButtons = document.querySelectorAll(".filter-btn");
const clearCompletedBtn = document.getElementById("clear-completed");

/** @type {"all" | "active" | "completed"} */
let currentFilter = "all";

/** @type {string} */
let currentCategoryFilter = "all";

/**
 * @param {string} ymd
 * @returns {Date}
 */
function parseLocalDate(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * @param {string} [deadline]
 * @param {boolean} done
 */
function isOverdue(deadline, done) {
  if (done || !deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return false;
  const taskDay = parseLocalDate(deadline);
  taskDay.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return taskDay < today;
}

/**
 * @param {string} [deadline]
 */
function formatDeadline(deadline) {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return "";
  return parseLocalDate(deadline).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * @param {unknown} t
 * @returns {{ id: string, text: string, done: boolean, priority: string, category: string, deadline: string }}
 */
function normalizeTask(t) {
  const id = t && typeof t.id === "string" ? t.id : "";
  const text = t && typeof t.text === "string" ? String(t.text).slice(0, 200) : "";
  const done = Boolean(t && t.done);
  const priority =
    t && typeof t.priority === "string" && t.priority in PRIORITY_ORDER
      ? t.priority
      : "medium";
  const category =
    t && typeof t.category === "string" && t.category in CATEGORIES ? t.category : "other";
  let deadline = "";
  if (t && typeof t.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.deadline)) {
    deadline = t.deadline;
  }
  return { id, text, done, priority, category, deadline };
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .map(normalizeTask)
      .filter((t) => t.id && t.text);
  } catch {
    return [];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random();
}

function getTasks() {
  return loadTasks();
}

function setTasks(tasks) {
  saveTasks(tasks);
  render();
}

/**
 * @param {ReturnType<normalizeTask>[]} tasks
 */
function sortForDisplay(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.done) return 0;
    const aOver = isOverdue(a.deadline, false);
    const bOver = isOverdue(b.deadline, false);
    if (aOver !== bOver) return aOver ? -1 : 1;
    const ad = a.deadline ? parseLocalDate(a.deadline).getTime() : Number.POSITIVE_INFINITY;
    const bd = b.deadline ? parseLocalDate(b.deadline).getTime() : Number.POSITIVE_INFINITY;
    if (ad !== bd) return ad - bd;
    return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  });
}

function render() {
  const tasks = getTasks();
  const activeCount = tasks.filter((t) => !t.done).length;
  const completedCount = tasks.length - activeCount;

  let filtered =
    currentFilter === "active"
      ? tasks.filter((t) => !t.done)
      : currentFilter === "completed"
        ? tasks.filter((t) => t.done)
        : tasks;

  if (currentCategoryFilter !== "all") {
    filtered = filtered.filter((t) => t.category === currentCategoryFilter);
  }

  const displayTasks = sortForDisplay(filtered);

  list.innerHTML = "";
  for (const task of displayTasks) {
    const overdue = isOverdue(task.deadline, task.done);
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " is-done" : "") + (overdue ? " is-overdue" : "");
    li.dataset.id = task.id;

    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "task-check";
    check.checked = task.done;
    check.setAttribute("aria-label", task.done ? "Отметить как невыполненное" : "Отметить как выполненное");

    const main = document.createElement("div");
    main.className = "task-main";

    const label = document.createElement("label");
    label.className = "task-label";
    label.htmlFor = `task-${task.id}`;
    label.textContent = task.text;

    check.id = `task-${task.id}`;

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const pr = document.createElement("span");
    pr.className = "badge badge-priority badge-priority-" + task.priority;
    pr.textContent = PRIORITY_LABELS[task.priority] ?? task.priority;

    const cat = document.createElement("span");
    cat.className = "badge badge-category";
    cat.textContent = CATEGORIES[task.category] ?? task.category;

    meta.append(pr, cat);

    if (task.deadline) {
      const dl = document.createElement("span");
      dl.className = "task-deadline" + (overdue ? " task-deadline-overdue" : "");
      dl.textContent = (overdue ? "Просрочено: " : "До ") + formatDeadline(task.deadline);
      meta.append(dl);
    }

    main.append(label, meta);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "task-delete";
    del.setAttribute("aria-label", "Удалить задачу");
    del.textContent = "×";

    del.addEventListener("click", () => {
      setTasks(tasks.filter((t) => t.id !== task.id));
    });

    check.addEventListener("change", () => {
      const updated = tasks.map((t) =>
        t.id === task.id ? { ...t, done: check.checked } : t
      );
      setTasks(updated);
    });

    li.append(check, main, del);
    list.append(li);
  }

  if (tasks.length === 0) {
    counterEl.textContent = "";
  } else if (activeCount === 0) {
    counterEl.textContent = "Все задачи выполнены";
  } else {
    const word = activeCount === 1 ? "задача" : activeCount < 5 ? "задачи" : "задач";
    counterEl.textContent = `${activeCount} ${word} в работе`;
  }

  if (tasks.length === 0) {
    empty.textContent = "Пока ничего нет — добавь первую задачу выше";
  } else {
    empty.textContent = "Нет задач в этом фильтре — смени направление или статус";
  }
  empty.hidden = displayTasks.length > 0;

  clearCompletedBtn.hidden = completedCount === 0;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const priority = priorityInput.value in PRIORITY_ORDER ? priorityInput.value : "medium";
  const category = categoryInput.value in CATEGORIES ? categoryInput.value : "other";
  const deadline = deadlineInput.value && /^\d{4}-\d{2}-\d{2}$/.test(deadlineInput.value)
    ? deadlineInput.value
    : "";

  const tasks = getTasks();
  tasks.unshift({
    id: uid(),
    text,
    done: false,
    priority,
    category,
    deadline,
  });
  setTasks(tasks);
  input.value = "";
  deadlineInput.value = "";
  input.focus();
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    if (!f || f === currentFilter) return;
    currentFilter = f;
    filterButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.filter === f));
    render();
  });
});

categoryFilter.addEventListener("change", () => {
  currentCategoryFilter = categoryFilter.value;
  render();
});

clearCompletedBtn.addEventListener("click", () => {
  const tasks = getTasks().filter((t) => !t.done);
  setTasks(tasks);
});

render();
input.focus();
