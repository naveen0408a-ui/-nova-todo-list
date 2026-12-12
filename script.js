const STORAGE_KEY = "novaTasks.v1";
const form = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const priorityInput = document.getElementById("priorityInput");
const dateInput = document.getElementById("dateInput");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const toast = document.getElementById("toast");

let tasks = loadTasks();
let activeFilter = "all";
let toastTimer;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(t => t && typeof t.id === "string" && typeof t.title === "string") : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    showToast("Could not save tasks in this browser.");
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2100);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function updateSummary() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById("totalCount").textContent = total;
  document.getElementById("completedCount").textContent = completed;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("progressPercent").textContent = `${percent}%`;
  document.getElementById("progressBar").style.width = `${percent}%`;
  document.getElementById("allFilterCount").textContent = total;
  document.getElementById("taskHint").textContent = total
    ? `${pending} task${pending === 1 ? "" : "s"} left to complete`
    : "Add a task to get started.";
}

function getVisibleTasks() {
  const query = searchInput.value.trim().toLowerCase();
  return tasks.filter(task => {
    const matchesFilter =
      activeFilter === "all" ||
      (activeFilter === "active" && !task.completed) ||
      (activeFilter === "completed" && task.completed);
    return matchesFilter && task.title.toLowerCase().includes(query);
  });
}

function renderTasks() {
  updateSummary();
  const visible = getVisibleTasks();
  taskList.innerHTML = "";

  if (visible.length === 0) {
    const isEmpty = tasks.length === 0;
    const message = isEmpty
      ? ["Your list is a blank canvas.", "Add your first task and make today count."]
      : ["No matching tasks found.", "Try another filter or search term."];
    taskList.innerHTML = `<div class="empty-state"><div class="empty-icon">✧</div><h3>${message[0]}</h3><p>${message[1]}</p></div>`;
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  visible.forEach(task => {
    const row = document.createElement("article");
    row.className = `task-item${task.completed ? " completed" : ""}`;
    const date = task.dueDate ? new Date(`${task.dueDate}T00:00:00`) : null;
    const overdue = date && date < today && !task.completed;
    const dueText = task.dueDate ? formatDate(task.dueDate) : "No due date";

    row.innerHTML = `
      <button class="check-button" type="button" data-action="toggle" data-id="${escapeHTML(task.id)}"
        aria-label="${task.completed ? "Mark as active" : "Mark as completed"}">${task.completed ? "✓" : ""}</button>
      <div class="task-copy">
        <span class="task-title">${escapeHTML(task.title)}</span>
        <div class="task-meta">
          <span class="priority ${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span>
          <span class="due-date ${overdue ? "overdue" : ""}">${overdue ? "Overdue · " : "Due · "}${escapeHTML(dueText)}</span>
        </div>
      </div>
      <span class="due-date-slot" aria-hidden="true"></span>
      <button class="delete-button" type="button" data-action="delete" data-id="${escapeHTML(task.id)}" aria-label="Delete task">×</button>
    `;
    taskList.appendChild(row);
  });
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) {
    showToast("Please enter a task first.");
    taskInput.focus();
    return;
  }

  tasks.unshift({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    priority: priorityInput.value,
    dueDate: dateInput.value,
    completed: false,
    createdAt: new Date().toISOString()
  });

  saveTasks();
  form.reset();
  priorityInput.value = "medium";
  taskInput.focus();
  renderTasks();
  showToast("Task added to your list.");
});

taskList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  const task = tasks.find(item => item.id === id);
  if (!task) return;

  if (action === "toggle") {
    task.completed = !task.completed;
    showToast(task.completed ? "Nice work — task completed!" : "Task moved back to active.");
  } else if (action === "delete") {
    tasks = tasks.filter(item => item.id !== id);
    showToast("Task deleted.");
  }

  saveTasks();
  renderTasks();
});

document.querySelector(".filters").addEventListener("click", event => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach(item => {
    const selected = item === button;
    item.classList.toggle("active", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  renderTasks();
});

searchInput.addEventListener("input", renderTasks);

document.getElementById("clearCompleted").addEventListener("click", () => {
  const count = tasks.filter(task => task.completed).length;
  if (!count) {
    showToast("There are no completed tasks to clear.");
    return;
  }
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
  showToast(`${count} completed task${count === 1 ? "" : "s"} cleared.`);
});

document.getElementById("themeButton").addEventListener("click", event => {
  document.body.classList.toggle("light");
  const light = document.body.classList.contains("light");
  event.currentTarget.textContent = light ? "☾" : "☼";
  event.currentTarget.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
});

document.getElementById("todayLabel").textContent = new Date().toLocaleDateString(undefined, {
  weekday: "short", day: "numeric", month: "short", year: "numeric"
}).toUpperCase();

renderTasks();
