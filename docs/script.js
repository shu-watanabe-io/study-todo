const STORAGE_KEY = "todos";

let todos = loadTodos();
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

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function addTodo(title, priority, dueDate, description) {
  todos.unshift({
    id: makeId(),
    title,
    description: description || null,
    priority,
    due_date: dueDate || null,
    completed: false,
  });
  saveTodos();
  render();
}

function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveTodos();
    render();
  }
}

function deleteTodo(id) {
  todos = todos.filter((t) => t.id !== id);
  saveTodos();
  render();
}

function editTodo(id, newTitle) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  const trimmed = newTitle.trim();
  if (trimmed === "") {
    deleteTodo(id);
    return;
  }
  todo.title = trimmed;
  saveTodos();
  render();
}

function editDescription(id, newDescription) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  todo.description = newDescription.trim() || null;
  saveTodos();
  render();
}

function clearCompleted() {
  todos = todos.filter((t) => !t.completed);
  saveTodos();
  render();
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
  priorityBadge.className = `priority-badge priority-${todo.priority || "medium"}`;
  priorityBadge.textContent = PRIORITY_LABEL[todo.priority] || PRIORITY_LABEL.medium;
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

render();
