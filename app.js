// --- 1. CONNECT TO SUPABASE ---
const SUPABASE_URL = "https://xozhymkthrkurnrkchls.supabase.co";
const SUPABASE_KEY = "sb_publishable_1DNe21xwgsj-UFfsj75rTw_ylezAioP";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- 2. APP STATE & HTML ELEMENTS ---
let isSignUp = false;
let currentUser = null;
let lists = [];
let activeListId = null;

const authBox = document.getElementById("auth-box");
const appBox = document.getElementById("app-box");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authBtn = document.getElementById("auth-btn");
const switchText = document.getElementById("switch-text");
const switchLink = document.getElementById("switch-link");
const errorMsg = document.getElementById("error-msg");

const listsEl = document.getElementById("lists");
const tasksEl = document.getElementById("tasks");
const listTitleEl = document.getElementById("list-title");
const openCountEl = document.getElementById("open-count");

// --- 3. CHECK IF USER IS ALREADY LOGGED IN ---
async function init() {
  const { data: { session } } = await db.auth.getSession();
  currentUser = session ? session.user : null;
  updateScreen();
}

// --- 4. SWITCH BETWEEN LOG IN & SIGN UP ---
switchLink.addEventListener("click", (e) => {
  e.preventDefault();
  isSignUp = !isSignUp;
  errorMsg.classList.add("hidden");

  authTitle.textContent = isSignUp ? "Sign Up" : "Log In";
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
    await loadData();
  } else {
    authBox.classList.remove("hidden");
    appBox.classList.add("hidden");
  }
}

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

  const newName = prompt("Enter new list name:", list.name);
  if (newName && newName.trim()) {
    await db.from("lists").update({ name: newName.trim() }).eq("id", list.id);
    await loadData();
  }
});

document.getElementById("delete-list-btn").addEventListener("click", async () => {
  const list = getActiveList();
  if (!list) return;

  if (confirm(`Delete "${list.name}" and all its tasks?`)) {
    await db.from("lists").delete().eq("id", list.id);
    await loadData();
  }
});

// --- 8. TASK ACTIONS ---
document.getElementById("task-form").addEventListener("submit", async (e) => {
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

async function editTask(task) {
  const newText = prompt("Edit task:", task.text);
  if (newText && newText.trim()) {
    await db.from("tasks").update({ text: newText.trim() }).eq("id", task.id);
    await loadData();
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
  listsEl.innerHTML = "";
  lists.forEach((list) => {
    const openTasks = list.tasks.filter((t) => !t.done).length;
    const li = document.createElement("li");
    li.textContent = `${list.name} (${openTasks} open)`;
    if (list.id === activeListId) li.classList.add("active");

    li.addEventListener("click", () => {
      activeListId = list.id;
      render();
    });
    listsEl.appendChild(li);
  });

  const activeList = getActiveList();
  tasksEl.innerHTML = "";

  if (!activeList) {
    listTitleEl.textContent = "No list selected";
    openCountEl.textContent = "Create a list on the left to start";
    return;
  }

  const openCount = activeList.tasks.filter((t) => !t.done).length;
  listTitleEl.textContent = activeList.name;
  openCountEl.textContent = `${openCount} item${openCount === 1 ? "" : "s"} open`;

  activeList.tasks.forEach((task) => {
    const li = document.createElement("li");
    if (task.done) li.classList.add("done");

    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => toggleTask(task));

    label.appendChild(checkbox);
    label.append(" " + task.text);

    const actions = document.createElement("div");

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "small-btn";
    editBtn.addEventListener("click", () => editTask(task));

    const delBtn = document.createElement("button");
    delBtn.textContent = "X";
    delBtn.className = "small-btn red";
    delBtn.addEventListener("click", () => deleteTask(task));

    actions.append(editBtn, delBtn);
    li.append(label, actions);
    tasksEl.appendChild(li);
  });
}

init();
