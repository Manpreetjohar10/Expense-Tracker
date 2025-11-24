const STORAGE_KEY = "expenseTrackerTransactions_v1";

let transactions = [];
let editingId = null;

function formatAmount(value) {
  return Number(value).toFixed(2);
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(16).slice(2);
}

const typeToggleGroup = document.getElementById("type-toggle-group");
const hiddenTypeInput = document.getElementById("transaction-type");
const form = document.getElementById("transaction-form");
const dateInput = document.getElementById("date");
const descInput = document.getElementById("description");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const formError = document.getElementById("form-error");
const submitBtn = document.getElementById("submit-btn");
const resetBtn = document.getElementById("reset-btn");

const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");
const netBalanceEl = document.getElementById("net-balance");
const transactionCountEl = document.getElementById("transaction-count");

const filterTypeEl = document.getElementById("filter-type");
const filterCategoryEl = document.getElementById("filter-category");
const searchTextEl = document.getElementById("search-text");
const tbody = document.getElementById("transactions-body");
const emptyStateEl = document.getElementById("empty-state");

const exportBtn = document.getElementById("export-btn");
const importInput = document.getElementById("import-input");
const ioMessage = document.getElementById("io-message");

const chartCanvas = document.getElementById("expense-chart");
const chartLegend = document.getElementById("chart-legend");
const ctx = chartCanvas.getContext("2d");

init();

function init() {
  dateInput.valueAsNumber = Date.now() - new Date().getTimezoneOffset() * 60000;
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        transactions = parsed;
      }
    } catch (e) {
      console.warn("Could not parse stored transactions", e);
    }
  }

  renderAll();
  attachEvents();
}


function attachEvents() {
  typeToggleGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".type-toggle");
    if (!btn) return;

    document
      .querySelectorAll(".type-toggle")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    hiddenTypeInput.value = btn.dataset.type;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    handleSubmit();
  });

  resetBtn.addEventListener("click", () => {
    editingId = null;
    submitBtn.textContent = "Add Transaction";
    formError.textContent = "";
  });

  filterTypeEl.addEventListener("change", renderAll);
  filterCategoryEl.addEventListener("change", renderAll);
  searchTextEl.addEventListener("input", renderAll);

  exportBtn.addEventListener("click", handleExport);
  importInput.addEventListener("change", handleImport);
}
function showError(input) {
  input.classList.add("input-error");
}

function clearErrors() {
  [dateInput, descInput, categoryInput, amountInput].forEach(el =>
    el.classList.remove("input-error")
  );
}


function validateForm() {
  formError.textContent = "";

  const type = hiddenTypeInput.value;
  const date = dateInput.value;
  const description = descInput.value.trim();
  const category = categoryInput.value;
  const amount = parseFloat(amountInput.value);
        clearErrors();

        if (!date) showError(dateInput);
        if (!description) showError(descInput);
        if (!category) showError(categoryInput);
        if (!amountInput.value || isNaN(amount) || amount <= 0) {
  showError(amountInput);
}



  if (!date || !description || !category || !amountInput.value) {
    formError.textContent = "Please fill in all required fields.";
    return null;
  }

  if (isNaN(amount) || amount <= 0) {
    formError.textContent = "Amount must be a number greater than 0.";
    return null;
  }

  return {
    type,
    date,
    description,
    category,
    amount: Number(amount.toFixed(2)),
  };
}

function handleSubmit() {
  const data = validateForm();
  if (!data) return;

  if (editingId) {
    const index = transactions.findIndex((t) => t.id === editingId);
    if (index !== -1) {
      transactions[index] = { ...transactions[index], ...data };
    }
    editingId = null;
    submitBtn.textContent = "Add Transaction";
  } else {
    transactions.push({ id: generateId(), ...data });
  }

  persist();
  renderAll();
  form.reset();
  hiddenTypeInput.value = "income";
  document
    .querySelectorAll(".type-toggle")
    .forEach((b) => b.classList.toggle("active", b.dataset.type === "income"));
  formError.textContent = "";
}
function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function renderAll() {
  renderSummary();
  renderFilters();
  console.log("Transactions:", transactions);
  renderTable();
  renderChart();
}

function renderSummary() {
  let totalIncome = 0;
  let totalExpense = 0;
  const budget = Number(localStorage.getItem("budget") || 0);
const budgetInput = document.getElementById("budget-input");
const warning = document.getElementById("budget-warning");

budgetInput.value = budget;

budgetInput.addEventListener("change", () => {
  localStorage.setItem("budget", budgetInput.value);
});

if (budget > 0 && totalExpense > budget) {
  warning.textContent = "⚠ You have exceeded your monthly budget!";
  warning.style.color = "red";
} else {
  warning.textContent = "";
}


  transactions.forEach((t) => {
    if (t.type === "income") totalIncome += t.amount;
    else totalExpense += t.amount;
  });

  const net = totalIncome - totalExpense;

  totalIncomeEl.textContent = formatAmount(totalIncome);
  totalExpenseEl.textContent = formatAmount(totalExpense);
  netBalanceEl.textContent = formatAmount(net);
  transactionCountEl.textContent = transactions.length.toString();
}

function renderFilters() {
  const categories = new Set(
    transactions.map((t) => t.category).filter((c) => !!c)
  );

  const current = filterCategoryEl.value || "all";

  filterCategoryEl.innerHTML = "";
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All";
  filterCategoryEl.appendChild(allOption);

  categories.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    filterCategoryEl.appendChild(opt);
  });

  const allOptions = [...categories, "all"];

if (allOptions.includes(current)) {
  filterCategoryEl.value = current;
} else {
  filterCategoryEl.value = "all";
}

}

function getFilteredTransactions() {
  const typeFilter = filterTypeEl.value;
  const categoryFilter = filterCategoryEl.value;
  const search = searchTextEl.value.trim().toLowerCase();

  return transactions.filter((t) => {
    if (typeFilter !== "all" && t.type !== typeFilter) return false;
    if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
    if (search && !t.description.toLowerCase().includes(search)) return false;
    return true;
  });
}

function renderTable() {
  const filtered = getFilteredTransactions();
  tbody.innerHTML = "";

  if (filtered.length === 0) {
    emptyStateEl.style.display = "block";
  } else {
    emptyStateEl.style.display = "none";
  }

  filtered
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1)) 
    .forEach((t) => {
      const tr = document.createElement("tr");

      const dateTd = document.createElement("td");
      dateTd.textContent = t.date;

      const descTd = document.createElement("td");
      descTd.textContent = t.description;

      const catTd = document.createElement("td");
      catTd.textContent = t.category;

      const typeTd = document.createElement("td");
      const typeTag = document.createElement("span");
      typeTag.className =
        "tag " + (t.type === "income" ? "tag-income" : "tag-expense");
      typeTag.textContent =
        t.type === "income" ? "Income" : "Expense";
      typeTd.appendChild(typeTag);

      const amountTd = document.createElement("td");
      amountTd.className = "right";
      amountTd.textContent = formatAmount(t.amount);

      const actionsTd = document.createElement("td");
      actionsTd.className = "center";
      const actionsWrapper = document.createElement("div");
      actionsWrapper.className = "row-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "action-btn edit";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEdit(t.id));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "action-btn delete";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => deleteTransaction(t.id));

      actionsWrapper.appendChild(editBtn);
      actionsWrapper.appendChild(deleteBtn);
      actionsTd.appendChild(actionsWrapper);

      tr.appendChild(dateTd);
      tr.appendChild(descTd);
      tr.appendChild(catTd);
      tr.appendChild(typeTd);
      tr.appendChild(amountTd);
      tr.appendChild(actionsTd);

      tbody.appendChild(tr);
    });
}

function startEdit(id) {
  const t = transactions.find((x) => x.id === id);
  if (!t) return;

  editingId = id;
  submitBtn.textContent = "Update Transaction";
  formError.textContent = "";

  hiddenTypeInput.value = t.type;
  document
    .querySelectorAll(".type-toggle")
    .forEach((b) => b.classList.toggle("active", b.dataset.type === t.type));

  dateInput.value = t.date;
  descInput.value = t.description;
  categoryInput.value = t.category;
  amountInput.value = t.amount.toString();

  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteTransaction(id) {
  if (!confirm("Are you sure you want to delete this transaction?")) return;
  transactions = transactions.filter((t) => t.id !== id);
  if (editingId === id) {
    editingId = null;
    submitBtn.textContent = "Add Transaction";
  }
  persist();
  renderAll();
}

function renderChart() {
  ctx.clearRect(0, 0, chartCanvas.width, chartCanvas.height);
  chartLegend.innerHTML = "";
  const expenseMap = new Map();
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      expenseMap.set(t.category, (expenseMap.get(t.category) || 0) + t.amount);
    });

  const categories = Array.from(expenseMap.keys());
  const values = Array.from(expenseMap.values());

  if (values.length === 0) {
    ctx.fillStyle = "#9CA3AF";
    ctx.font = "12px system-ui";
    ctx.fillText("No expense data to display.", 20, 40);
    return;
  }

  const total = values.reduce((sum, v) => sum + v, 0);
  const centerX = chartCanvas.width / 2;
  const centerY = chartCanvas.height / 2;
  const radius = Math.min(centerX, centerY) - 10;

  let startAngle = -Math.PI / 2;

  categories.forEach((cat, index) => {
    const value = expenseMap.get(cat);
    const sliceAngle = (value / total) * Math.PI * 2;
    const hue = (index * 55) % 360;
    ctx.fillStyle = `hsl(${hue}, 80%, 55%)`;

    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fill();
    const legendItem = document.createElement("div");
    legendItem.className = "legend-item";
    const swatch = document.createElement("span");
    swatch.className = "legend-swatch";
    swatch.style.backgroundColor = ctx.fillStyle;
    legendItem.appendChild(swatch);

    const label = document.createElement("span");
    const percentage = ((value / total) * 100).toFixed(1);
    label.textContent = `${cat} (${percentage}%)`;
    legendItem.appendChild(label);

    chartLegend.appendChild(legendItem);

    startAngle += sliceAngle;
  });
}

function handleExport() {
  if (transactions.length === 0) {
    ioMessage.textContent = "There is no data to export.";
    return;
  }

  const blob = new Blob([JSON.stringify(transactions, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "expense-tracker-data.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  ioMessage.textContent = "Export complete. Your JSON file has been downloaded.";
}

function handleImport(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (!Array.isArray(imported)) throw new Error("Invalid format");
      imported.forEach((t) => {
        if (!t.id) t.id = generateId();
        if (!t.type || !t.date || !t.description || !t.category || !t.amount) {
          throw new Error("Missing fields");
        }
      });

      transactions = imported;
      persist();
      renderAll();
      ioMessage.textContent = "Import successful. Your data has been loaded.";
    } catch (err) {
      console.error(err);
      ioMessage.textContent =
        "Import failed. Please check that the file is a valid export.";
    } finally {
      importInput.value = "";
    }
  };

  reader.readAsText(file);
}
const themeBtn = document.getElementById("theme-toggle");

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("light-mode");
  localStorage.setItem("theme",
    document.body.classList.contains("light-mode") ? "light" : "dark"
  );
});
if (localStorage.getItem("theme") === "light") {
  document.body.classList.add("light-mode");
}
function exportCSV() {
  let csv = "Date,Description,Category,Type,Amount\n";

  transactions.forEach(t => {
    csv += `${t.date},${t.description},${t.category},${t.type},${t.amount}\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "expense-data.csv";
  a.click();
}
descInput.addEventListener("input", () => {
  const text = descInput.value.toLowerCase();

  if (text.includes("uber") || text.includes("bus")) {
    categoryInput.value = "Transportation";
  } else if (text.includes("food") || text.includes("restaurant")) {
    categoryInput.value = "Food";
  } else if (text.includes("netflix") || text.includes("movie")) {
    categoryInput.value = "Entertainment";
  }
});
