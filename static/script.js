const API_BASE = "/api/todos";

let todos = [];
let currentFilter = "all";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const descriptionInput = document.getElementById("description-input");
const priorityInput = document.getElementById("priority-input");
const dueDateInput = document.getElementById("due-date-input");
const list = document.getElementById("todo-list");
const itemsLeft = document.getElementById("items-left");
const clearCompletedBtn = document.getElementById("clear-completed");
const filterBtns = document.querySelectorAll(".filter-btn");

const PRIORITY_LABEL = { low: "低", medium: "中", high: "高" };

async function apiRequest(path, options) {
  const res = await fetch(path, options);
  if (!res.ok && res.status !== 204) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `リクエストに失敗しました (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

async function fetchTodos() {
  try {
    todos = await apiRequest(API_BASE);
    render();
  } catch (err) {
    list.innerHTML = "";
    const errorEl = document.createElement("li");
    errorEl.className = "empty-state";
    errorEl.textContent = `読み込みに失敗しました: ${err.message}`;
    list.appendChild(errorEl);
  }
}

async function addTodo(title, priority, dueDate, description) {
  await apiRequest(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      priority,
      due_date: dueDate || null,
      description: description || null,
    }),
  });
  await fetchTodos();
}

async function toggleTodo(id) {
  await apiRequest(`${API_BASE}/${id}/toggle`, { method: "PATCH" });
  await fetchTodos();
}

async function deleteTodo(id) {
  await apiRequest(`${API_BASE}/${id}`, { method: "DELETE" });
  await fetchTodos();
}

async function editTodo(id, newTitle) {
  const trimmed = newTitle.trim();
  if (trimmed === "") {
    await deleteTodo(id);
    return;
  }
  await apiRequest(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: trimmed }),
  });
  await fetchTodos();
}

async function editDescription(id, newDescription) {
  await apiRequest(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description: newDescription.trim() || null }),
  });
  await fetchTodos();
}

async function clearCompleted() {
  await apiRequest(`${API_BASE}/completed`, { method: "DELETE" });
  await fetchTodos();
}

function getFilteredTodos() {
  if (currentFilter === "active") return todos.filter((t) => !t.completed);
  if (currentFilter === "completed") return todos.filter((t) => t.completed);
  return todos;
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  return `${Number(m)}/${Number(d)}`;
}

function render() {
  const filtered = getFilteredTodos();
  list.innerHTML = "";

  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "タスクはありません";
    list.appendChild(empty);
  } else {
    for (const todo of filtered) {
      list.appendChild(createTodoElement(todo));
    }
  }

  const remaining = todos.filter((t) => !t.completed).length;
  itemsLeft.textContent = `${remaining} 件残り`;
}

function createTodoElement(todo) {
  const li = document.createElement("li");
  li.className = "todo-item" + (todo.completed ? " completed" : "");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = todo.completed;
  checkbox.addEventListener("change", () => toggleTodo(todo.id));

  const content = document.createElement("div");
  content.className = "todo-content";

  const text = document.createElement("span");
  text.className = "todo-text";
  text.textContent = todo.title;
  text.title = "クリックして編集";
  text.addEventListener("click", () => startEditing(li, todo));

  const description = document.createElement("p");
  description.className = "todo-description" + (todo.description ? "" : " placeholder");
  description.textContent = todo.description || "＋ 詳細を追加";
  description.title = "クリックして詳細を編集";
  description.addEventListener("click", () => startEditingDescription(li, todo));

  const meta = document.createElement("div");
  meta.className = "todo-meta";

  const priorityBadge = document.createElement("span");
  priorityBadge.className = `priority-badge priority-${todo.priority}`;
  priorityBadge.textContent = PRIORITY_LABEL[todo.priority] || todo.priority;
  meta.appendChild(priorityBadge);

  if (todo.due_date) {
    const due = document.createElement("span");
    due.className = "due-date";
    due.textContent = `📅 ${formatDate(todo.due_date)}`;
    meta.appendChild(due);
  }

  content.appendChild(text);
  content.appendChild(description);
  content.appendChild(meta);

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "×";
  deleteBtn.title = "削除";
  deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

  li.appendChild(checkbox);
  li.appendChild(content);
  li.appendChild(deleteBtn);
  return li;
}

function startEditing(li, todo) {
  const editInput = document.createElement("input");
  editInput.type = "text";
  editInput.className = "todo-text-input";
  editInput.value = todo.title;
  editInput.maxLength = 200;

  const contentEl = li.querySelector(".todo-content");
  li.replaceChild(editInput, contentEl);
  editInput.focus();
  editInput.setSelectionRange(editInput.value.length, editInput.value.length);

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    editTodo(todo.id, editInput.value);
  };

  editInput.addEventListener("blur", finish);
  editInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      editInput.blur();
    } else if (e.key === "Escape") {
      finished = true;
      render();
    }
  });
}

function startEditingDescription(li, todo) {
  const editInput = document.createElement("textarea");
  editInput.className = "todo-description-input";
  editInput.value = todo.description || "";
  editInput.maxLength = 1000;
  editInput.rows = 3;

  const descriptionEl = li.querySelector(".todo-description");
  descriptionEl.replaceWith(editInput);
  editInput.focus();
  editInput.setSelectionRange(editInput.value.length, editInput.value.length);

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    editDescription(todo.id, editInput.value);
  };

  editInput.addEventListener("blur", finish);
  editInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      editInput.blur();
    } else if (e.key === "Escape") {
      finished = true;
      render();
    }
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (title === "") return;
  addTodo(title, priorityInput.value, dueDateInput.value, descriptionInput.value.trim());
  input.value = "";
  dueDateInput.value = "";
  descriptionInput.value = "";
  input.focus();
});

clearCompletedBtn.addEventListener("click", clearCompleted);

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    render();
  });
});

fetchTodos();
