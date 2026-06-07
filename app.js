const STORAGE_KEY = "kakeibo-entries-v1";

const TYPE_INFO = {
  income:  { label: "収入", color: "#e0789a" },
  expense: { label: "支出", color: "#e0a45c" },
  sales:   { label: "売上", color: "#6fae6f" },
  cost:    { label: "経費", color: "#7e93d6" },
};

const form = document.getElementById("entryForm");
const dateInput = document.getElementById("date");
const entryList = document.getElementById("entryList");
const emptyMsg = document.getElementById("emptyMsg");
const legend = document.getElementById("legend");
const canvas = document.getElementById("chart");
const ctx = canvas.getContext("2d");

let entries = loadEntries();

function todayLocal() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

dateInput.value = todayLocal();

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const type = document.getElementById("type").value;
  const title = document.getElementById("title").value.trim();
  const amount = Number(document.getElementById("amount").value);
  const date = dateInput.value;

  if (!title || !amount || amount <= 0) return;

  entries.push({ id: Date.now(), type, title, amount, date });
  saveEntries();
  render();
  form.reset();
  dateInput.value = todayLocal();
});

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function deleteEntry(id) {
  entries = entries.filter((entry) => entry.id !== id);
  saveEntries();
  render();
}

function formatYen(value) {
  return "¥" + Math.round(value).toLocaleString("ja-JP");
}

function render() {
  const totals = { income: 0, expense: 0, sales: 0, cost: 0 };
  for (const entry of entries) totals[entry.type] += entry.amount;

  document.getElementById("totalIncome").textContent = formatYen(totals.income);
  document.getElementById("totalExpense").textContent = formatYen(totals.expense);
  document.getElementById("totalSales").textContent = formatYen(totals.sales);
  document.getElementById("totalCost").textContent = formatYen(totals.cost);

  const balance = totals.income + totals.sales - totals.expense - totals.cost;
  const balanceEl = document.getElementById("balance");
  balanceEl.textContent = formatYen(balance);
  balanceEl.style.color = balance >= 0 ? "#6fae6f" : "#e0789a";

  renderList();
  renderChart(totals);
}

function renderList() {
  entryList.innerHTML = "";
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  emptyMsg.style.display = sorted.length ? "none" : "block";

  for (const entry of sorted) {
    const li = document.createElement("li");
    li.className = `type-${entry.type}`;

    const meta = document.createElement("div");
    meta.className = "entry-meta";
    const titleEl = document.createElement("span");
    titleEl.className = "entry-title";
    titleEl.textContent = `${TYPE_INFO[entry.type].label}：${entry.title}`;
    const dateEl = document.createElement("span");
    dateEl.className = "entry-date";
    dateEl.textContent = entry.date;
    meta.appendChild(titleEl);
    meta.appendChild(dateEl);

    const right = document.createElement("div");
    right.style.display = "flex";
    right.style.alignItems = "center";

    const amountEl = document.createElement("span");
    amountEl.className = "entry-amount";
    amountEl.textContent = formatYen(entry.amount);

    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.textContent = "✕";
    delBtn.title = "削除";
    delBtn.addEventListener("click", () => deleteEntry(entry.id));

    right.appendChild(amountEl);
    right.appendChild(delBtn);

    li.appendChild(meta);
    li.appendChild(right);
    entryList.appendChild(li);
  }
}

function renderChart(totals) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  legend.innerHTML = "";

  const data = Object.entries(totals).filter(([, value]) => value > 0);
  const total = data.reduce((sum, [, value]) => sum + value, 0);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = Math.min(cx, cy) - 10;

  if (total === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#f6e8ec";
    ctx.fill();
    ctx.fillStyle = "#c9a3a3";
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("データがありません", cx, cy);
    return;
  }

  let startAngle = -Math.PI / 2;
  for (const [type, value] of data) {
    const sliceAngle = (value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = TYPE_INFO[type].color;
    ctx.fill();
    startAngle += sliceAngle;

    const li = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = TYPE_INFO[type].color;
    const pct = ((value / total) * 100).toFixed(1);
    li.appendChild(dot);
    li.append(`${TYPE_INFO[type].label}：${formatYen(value)}（${pct}%）`);
    legend.appendChild(li);
  }

  // donut hole
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = "#fffaf7";
  ctx.fill();
}

render();
