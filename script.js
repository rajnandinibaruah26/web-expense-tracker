const STORAGE_KEY = "tokyo_expense_tracker_v1";
const CURRENCY = "₹";

let expenses = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const form = document.getElementById("expenseForm");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const filterSelect = document.getElementById("filterCategory");
const expenseList = document.getElementById("expenseList");
const categoryBars = document.getElementById("categoryBars");
const totalSpentEl = document.getElementById("totalSpent");
const monthSpentEl = document.getElementById("monthSpent");
const txCountEl = document.getElementById("txCount");
const exportBtn = document.getElementById("exportBtn");

dateInput.value = new Date().toISOString().split("T")[0];

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatMoney(num) {
  return `${CURRENCY}${Number(num).toFixed(2)}`;
}

function render() {
  const selected = filterSelect.value;
  const filtered =
    selected === "All"
      ? expenses
      : expenses.filter((e) => e.category === selected);

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthTotal = expenses
    .filter((e) => e.date.startsWith(currentMonth))
    .reduce((sum, e) => sum + e.amount, 0);

  totalSpentEl.textContent = formatMoney(total);
  monthSpentEl.textContent = formatMoney(monthTotal);
  txCountEl.textContent = String(expenses.length);

  renderBars(total);
  renderTable(filtered);
}

function renderBars(total) {
  if (!expenses.length || total === 0) {
    categoryBars.innerHTML = '<p class="empty">Add an expense to see the category breakdown.</p>';
    return;
  }

  const totals = {};
  for (const e of expenses) {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  }

  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  categoryBars.innerHTML = sorted
    .map(([cat, amt]) => {
      const pct = ((amt / total) * 100).toFixed(1);
      return `
        <div class="bar-row">
          <span>${escapeHtml(cat)}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <span class="right">${formatMoney(amt)}</span>
        </div>
      `;
    })
    .join("");
}

function renderTable(rows) {
  if (!rows.length) {
    expenseList.innerHTML = '<tr><td colspan="5" class="empty">No transactions yet.</td></tr>';
    return;
  }

  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  expenseList.innerHTML = sorted
    .map(
      (e) => `
      <tr>
        <td>${escapeHtml(e.date)}</td>
        <td>${escapeHtml(e.title)}</td>
        <td><span class="badge">${escapeHtml(e.category)}</span></td>
        <td class="right">${formatMoney(e.amount)}</td>
        <td class="right">
          <button class="btn-delete" onclick="deleteExpense('${e.id}')">Delete</button>
        </td>
      </tr>
    `
    )
    .join("");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = parseFloat(amountInput.value);
  if (!amount || amount <= 0) return;

  expenses.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    title: titleInput.value.trim(),
    amount,
    category: categoryInput.value,
    date: dateInput.value,
  });

  save();
  render();
  titleInput.value = "";
  amountInput.value = "";
  titleInput.focus();
});

window.deleteExpense = function (id) {
  expenses = expenses.filter((e) => e.id !== id);
  save();
  render();
};

filterSelect.addEventListener("change", render);

exportBtn.addEventListener("click", () => {
  if (!expenses.length) return;
  const header = "Date,Note,Category,Amount";
  const lines = expenses.map(
    (e) => `${e.date},"${e.title.replace(/"/g, '""')}",${e.category},${e.amount.toFixed(2)}`
  );
  const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "expenses.csv";
  a.click();
  URL.revokeObjectURL(url);
});

render();
