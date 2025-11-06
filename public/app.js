const api = "/api";

// auth wiring
const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const userNameEl = document.getElementById("user-name");
const logoutBtn = document.getElementById("logout-btn");

if (!token) location.href = "/login";
userNameEl.textContent = username || "";

logoutBtn.addEventListener("click", () => {
  localStorage.clear();
  location.href = "/login";
});

// elements
const form = document.getElementById("item-form");
const textEl = document.getElementById("text");
const langEl = document.getElementById("language");
const srcEl = document.getElementById("source");
const listEl = document.getElementById("item-list");
const searchEl = document.getElementById("search");
const langFilterEl = document.getElementById("lang-filter");
const reloadBtn = document.getElementById("reload");

// fetch with bearer helper
const authFetch = (url, opts = {}) =>
  fetch(url, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(opts.headers || {}),
    },
  });

// load items
async function loadItems() {
  const params = new URLSearchParams();
  const lf = langFilterEl.value.trim();
  if (lf) params.set("lang", lf);
  const res = await authFetch(`${api}/items?${params.toString()}`);
  const items = await res.json();
  renderItems(items);
}

function renderItems(items) {
  const q = searchEl.value.toLowerCase();
  listEl.innerHTML = "";
  items
    .filter((x) => x.text.toLowerCase().includes(q))
    .forEach((it) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <div>
          <div><strong>[${it.language}]</strong> ${it.text}</div>
          <div style="opacity:.8;font-size:12px">source: ${
            it.source || "—"
          } • ${new Date(it.createdAt).toLocaleString()}</div>
        </div>
        <button data-id="${it._id}" class="del">❌</button>
      `;
      listEl.appendChild(li);
    });

  // bind deletes
  document.querySelectorAll(".del").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      await authFetch(`${api}/items/${id}`, { method: "DELETE" });
      loadItems();
      loadStats();
    });
  });
}

// add item
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    text: textEl.value.trim(),
    language: langEl.value.trim(),
    source: srcEl.value.trim(),
  };
  if (!payload.text || !payload.language) {
    alert("text & language required");
    return;
  }
  await authFetch(`${api}/items`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  form.reset();
  loadItems();
  loadStats();
});

// search & filter
searchEl.addEventListener("input", () => loadItems());
langFilterEl.addEventListener("input", () => loadItems());
reloadBtn.addEventListener("click", () => {
  searchEl.value = "";
  langFilterEl.value = "";
  loadItems();
});

// stats
async function loadStats() {
  const [langs, daily, sources] = await Promise.all([
    authFetch(`${api}/stats/languages`).then((r) => r.json()),
    authFetch(`${api}/stats/daily`).then((r) => r.json()),
    authFetch(`${api}/stats/sources`).then((r) => r.json()),
  ]);

  const langUl = document.getElementById("stat-langs");
  langUl.innerHTML = "";
  langs.forEach((x) => {
    const li = document.createElement("li");
    li.textContent = `${x._id}: ${x.count}`;
    langUl.appendChild(li);
  });

  const dailyUl = document.getElementById("stat-daily");
  dailyUl.innerHTML = "";
  daily.forEach((x) => {
    const li = document.createElement("li");
    li.textContent = `${x.date}: ${x.count}`;
    dailyUl.appendChild(li);
  });

  const srcUl = document.getElementById("stat-sources");
  srcUl.innerHTML = "";
  sources.forEach((x) => {
    const li = document.createElement("li");
    li.textContent = `${x._id}: ${x.count}`;
    srcUl.appendChild(li);
  });
}

// init
loadItems();
loadStats();
