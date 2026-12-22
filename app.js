// --- 1. CONNECT TO SUPABASE ---
const SUPABASE_URL = "https://xozhymkthrkurnrkchls.supabase.co";
const SUPABASE_KEY = "sb_publishable_1DNe21xwgsj-UFfsj75rTw_ylezAioP";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- 2. APP STATE & HTML ELEMENTS ---
let isSignUp = false;
let currentUser = null;
let lists = [];
let activeListId = null;
let currentFilter = "all";
let editingTaskId = null;

const authBox = document.getElementById("auth-box");
const appBox = document.getElementById("app-box");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authDesc = document.getElementById("auth-desc");
const authBtn = document.getElementById("auth-btn");
const switchText = document.getElementById("switch-text");
const switchLink = document.getElementById("switch-link");
const errorMsg = document.getElementById("error-msg");

const todayLabel = document.getElementById("today-label");
const userEmailEl = document.getElementById("user-email");
const listsCountEl = document.getElementById("lists-count");
const listsEl = document.getElementById("lists");
const tasksEl = document.getElementById("tasks");
const listTitleEl = document.getElementById("list-title");
const openCountEl = document.getElementById("open-count");
const listActionsEl = document.getElementById("list-actions");
const progressTrackEl = document.querySelector(".progress-track");
const progressFillEl = document.getElementById("progress-fill");
const sheetToolbarEl = document.querySelector(".sheet-toolbar");
const taskFormEl = document.getElementById("task-form");

// Modal elements
const modalBackdrop = document.getElementById("modal-backdrop");
const modalTitle = document.getElementById("modal-title");
const modalMessage = document.getElementById("modal-message");
const modalForm = document.getElementById("modal-form");
const modalInput = document.getElementById("modal-input");
const modalCancel = document.getElementById("modal-cancel");
const modalConfirm = document.getElementById("modal-confirm");

let modalResolve = null;

// --- 3. CHECK IF USER IS ALREADY LOGGED IN ---
async function init() {
  todayLabel.textContent = new Date()
    .toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
    .toUpperCase()
    .replace(",", " ·");

  const { data: { session } } = await db.auth.getSession();
  currentUser = session ? session.user : null;
  updateScreen();
}

// --- 4. SWITCH BETWEEN LOG IN & SIGN UP ---
switchLink.addEventListener("click", (e) => {
  e.preventDefault();
  isSignUp = !isSignUp;
  errorMsg.classList.add("hidden");

  authTitle.textContent = isSignUp ? "Create Account" : "Log In";
  authDesc.textContent = isSignUp
    ? "Set up your MADD. AIM ledger to keep lists synced."
    : "Sign in to open your lists and daily targets.";
  authBtn.textContent = isSignUp ? "Create Account" : "Log In";
  switchText.textContent = isSignUp ? "Already have an account?" : "No account?";
  switchLink.textContent = isSignUp ? "Log In" : "Sign Up";
});

// --- 5. HANDLE REAL SIGN UP & LOG IN ---
authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorMsg.classList.add("hidden");

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!email || !password) {
    showError("Please fill in both email and password.");
    return;
  }

  let result;
  if (isSignUp) {
    result = await db.auth.signUp({ email, password });
  } else {
    result = await db.auth.signInWithPassword({ email, password });
  }

  if (result.error) {
    showError(result.error.message);
    return;
  }

  currentUser = result.data.user;
  authForm.reset();
  updateScreen();
});

// Log Out
document.getElementById("logout-btn").addEventListener("click", async () => {
  await db.auth.signOut();
  currentUser = null;
  lists = [];
  activeListId = null;
  editingTaskId = null;
  updateScreen();
});

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove("hidden");
}

async function updateScreen() {
  if (currentUser) {
    authBox.classList.add("hidden");
    appBox.classList.remove("hidden");
    userEmailEl.textContent = currentUser.email || "";
    await loadData();
  } else {
    authBox.classList.remove("hidden");
    appBox.classList.add("hidden");
    userEmailEl.textContent = "";
  }
}

// --- CUSTOM MODAL HELPERS ---
function openDialog({ title, message = "", defaultValue = null, confirmLabel = "Confirm", danger = false }) {
  modalTitle.textContent = title;
  if (message) {
    modalMessage.textContent = message;
    modalMessage.classList.remove("hidden");
  } else {
    modalMessage.classList.add("hidden");
  }

  if (defaultValue !== null) {
    modalInput.value = defaultValue;
    modalInput.classList.remove("hidden");
  } else {
    modalInput.classList.add("hidden");
  }

  modalConfirm.textContent = confirmLabel;
  modalConfirm.className = danger ? "btn btn-danger" : "btn btn-primary";
  modalBackdrop.classList.remove("hidden");

  if (defaultValue !== null) {
    setTimeout(() => {
      modalInput.focus();
      modalInput.select();
    }, 0);
  } else {
    setTimeout(() => modalConfirm.focus(), 0);
  }

  return new Promise((resolve) => {
    modalResolve = resolve;
  });
}

function closeDialog(result) {
  modalBackdrop.classList.add("hidden");
  if (modalResolve) {
    modalResolve(result);
    modalResolve = null;
  }
}

modalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!modalInput.classList.contains("hidden")) {
    closeDialog(modalInput.value.trim() || null);
  } else {
    closeDialog(true);
  }
});

modalCancel.addEventListener("click", () => closeDialog(null));
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) closeDialog(null);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalBackdrop.classList.contains("hidden")) {
    closeDialog(null);
  }
});

// --- 6. LOAD LISTS & TASKS FROM SUPABASE ---
async function loadData() {
  const { data: listsData } = await db.from("lists").select("*").order("id");
  const { data: tasksData } = await db.from("tasks").select("*").order("id");

  lists = (listsData || []).map((list) => ({
    ...list,
    tasks: (tasksData || []).filter((t) => t.list_id === list.id)
  }));

  if (!lists.find((l) => l.id === activeListId)) {
    activeListId = lists.length > 0 ? lists[0].id : null;
  }

  render();
}

// --- 7. LIST ACTIONS ---
document.getElementById("list-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("list-input");
  const name = input.value.trim();
  if (!name) return;

  const { data, error } = await db.from("lists").insert({ name }).select().single();
  if (!error && data) {
    activeListId = data.id;
    input.value = "";
    await loadData();
  }
});

document.getElementById("rename-btn").addEventListener("click", async () => {
  const list = getActiveList();
  if (!list) return;

  const newName = await openDialog({
    title: "Rename List",
    defaultValue: list.name,
    confirmLabel: "Save Name"
  });

  if (newName && newName !== list.name) {
    await db.from("lists").update({ name: newName }).eq("id", list.id);
    await loadData();
  }
});

document.getElementById("delete-list-btn").addEventListener("click", async () => {
  const list = getActiveList();
  if (!list) return;

  const confirmed = await openDialog({
    title: "Delete List",
    message: `Remove "${list.name}" and all ${list.tasks.length} task${list.tasks.length === 1 ? "" : "s"}? This cannot be undone.`,
    confirmLabel: "Delete List",
    danger: true
  });

  if (confirmed) {
    await db.from("lists").delete().eq("id", list.id);
    await loadData();
  }
});

// --- 8. TASK ACTIONS & FILTERS ---
document.querySelectorAll(".filter-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    currentFilter = tab.dataset.filter;
    document.querySelectorAll(".filter-tab").forEach((t) => {
      const isActive = t === tab;
      t.classList.toggle("active", isActive);
      t.setAttribute("aria-selected", String(isActive));
    });
    render();
  });
});

taskFormEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  const list = getActiveList();
  const input = document.getElementById("task-input");
  const text = input.value.trim();
  if (!list || !text) return;

  await db.from("tasks").insert({ list_id: list.id, text, done: false });
  input.value = "";
  await loadData();
});

async function toggleTask(task) {
  await db.from("tasks").update({ done: !task.done }).eq("id", task.id);
  await loadData();
}

async function saveTaskEdit(task, newText) {
  const trimmed = newText.trim();
  editingTaskId = null;
  if (trimmed && trimmed !== task.text) {
    await db.from("tasks").update({ text: trimmed }).eq("id", task.id);
    await loadData();
  } else {
    render();
  }
}

async function deleteTask(task) {
  await db.from("tasks").delete().eq("id", task.id);
  await loadData();
}

// --- 9. DRAW ON SCREEN ---
function getActiveList() {
  return lists.find((l) => l.id === activeListId);
}

function render() {
  listsCountEl.textContent = String(lists.length);
  listsEl.innerHTML = "";

  if (lists.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.style.cursor = "default";
    empty.textContent = "No lists yet. Create one above.";
    listsEl.appendChild(empty);
  } else {
    lists.forEach((list) => {
      const openTasks = list.tasks.filter((t) => !t.done).length;
      const li = document.createElement("li");
      if (list.id === activeListId) li.classList.add("active");

      const nameSpan = document.createElement("span");
      nameSpan.className = "list-item-name";
      nameSpan.textContent = list.name;

      const badge = document.createElement("span");
      badge.className = "list-item-badge";
      badge.textContent = String(openTasks);
      badge.title = `${openTasks} open`;

      li.append(nameSpan, badge);
      li.addEventListener("click", () => {
        activeListId = list.id;
        editingTaskId = null;
        render();
      });
      listsEl.appendChild(li);
    });
  }

  const activeList = getActiveList();
  tasksEl.innerHTML = "";

  const hasList = Boolean(activeList);
  listActionsEl.classList.toggle("hidden", !hasList);
  progressTrackEl.classList.toggle("hidden", !hasList);
  sheetToolbarEl.classList.toggle("hidden", !hasList);
  taskFormEl.classList.toggle("hidden", !hasList);

  if (!activeList) {
    listTitleEl.textContent = "No list selected";
    openCountEl.textContent = "Create a list on the left to start";
    progressFillEl.style.width = "0%";
    return;
  }

  const totalCount = activeList.tasks.length;
  const openCount = activeList.tasks.filter((t) => !t.done).length;
  const doneCount = totalCount - openCount;
  const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  listTitleEl.textContent = activeList.name;
  openCountEl.textContent = `${openCount} open · ${doneCount} done`;
  progressFillEl.style.width = `${pct}%`;

  const visibleTasks = activeList.tasks.filter((task) => {
    if (currentFilter === "open") return !task.done;
    if (currentFilter === "done") return task.done;
    return true;
  });

  if (visibleTasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    const title = document.createElement("span");
    title.className = "empty-state-title";
    title.textContent = totalCount === 0 ? "Clean slate" : "Nothing here";

    const sub = document.createElement("span");
    sub.textContent =
      totalCount === 0
        ? "Add your first task above to get moving."
        : `No ${currentFilter} tasks in "${activeList.name}".`;

    empty.append(title, sub);
    tasksEl.appendChild(empty);
    return;
  }

  visibleTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-row";
    if (task.done) li.classList.add("done");

    if (editingTaskId === task.id) {
      const editForm = document.createElement("form");
      editForm.className = "task-edit-form";

      const input = document.createElement("input");
      input.type = "text";
      input.value = task.text;
      input.required = true;

      const saveBtn = document.createElement("button");
      saveBtn.type = "submit";
      saveBtn.className = "btn btn-primary btn-sm";
      saveBtn.textContent = "Save";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-outline btn-sm";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", () => {
        editingTaskId = null;
        render();
      });

      input.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          editingTaskId = null;
          render();
        }
      });

      editForm.addEventListener("submit", (e) => {
        e.preventDefault();
        saveTaskEdit(task, input.value);
      });

      editForm.append(input, saveBtn, cancelBtn);
      li.appendChild(editForm);
      tasksEl.appendChild(li);
      setTimeout(() => input.focus(), 0);
      return;
    }

    const label = document.createElement("label");
    label.className = "task-label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => toggleTask(task));

    const textSpan = document.createElement("span");
    textSpan.className = "task-text";
    textSpan.textContent = task.text;

    label.append(checkbox, textSpan);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.className = "btn btn-outline btn-sm";
    editBtn.addEventListener("click", () => {
      editingTaskId = task.id;
      render();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "Delete";
    delBtn.className = "btn btn-danger-outline btn-sm";
    delBtn.addEventListener("click", () => deleteTask(task));

    actions.append(editBtn, delBtn);
    li.append(label, actions);
    tasksEl.appendChild(li);
  });
}

init();
