const STORAGE_KEY = "finnote-transactions";
const BUDGET_STORAGE_KEY = "finnote-monthly-budgets";
const categories = {
  expense: ["Ăn uống", "Di chuyển", "Nhà ở", "Mua sắm", "Y tế", "Giải trí", "Hóa đơn", "Khác"],
  income: ["Lương", "Thưởng", "Đầu tư", "Kinh doanh", "Quà tặng", "Khác"]
};

const form = document.querySelector("#transaction-form");
const typeButtons = [...document.querySelectorAll(".type-button")];
const categorySelect = document.querySelector("#category");
const amountInput = document.querySelector("#amount");
const dateInput = document.querySelector("#date");
const noteInput = document.querySelector("#note");
const formTitle = document.querySelector("#form-title");
const submitButton = document.querySelector("#submit-button");
const cancelEditButton = document.querySelector("#cancel-edit");
const formError = document.querySelector("#form-error");
const transactionList = document.querySelector("#transaction-list");
const transactionCount = document.querySelector("#transaction-count");
const incomeTotal = document.querySelector("#income-total");
const expenseTotal = document.querySelector("#expense-total");
const balanceTotal = document.querySelector("#balance-total");
const chartMonthInput = document.querySelector("#chart-month");
const exportCsvButton = document.querySelector("#export-csv");
const exportStatus = document.querySelector("#export-status");
const chartContainer = document.querySelector("#chart-container");
const chartEmpty = document.querySelector("#chart-empty");
const chartCanvas = document.querySelector("#expense-chart");
const budgetSummary = document.querySelector("#budget-summary");
const budgetSpent = document.querySelector("#budget-spent");
const budgetAmountLabel = document.querySelector("#budget-amount-label");
const budgetProgress = document.querySelector("#budget-progress");
const budgetProgressFill = document.querySelector("#budget-progress-fill");
const budgetPercent = document.querySelector("#budget-percent");
const budgetStatus = document.querySelector("#budget-status");
const budgetRemainingLabel = document.querySelector("#budget-remaining-label");
const budgetRemaining = document.querySelector("#budget-remaining");
const budgetUnset = document.querySelector("#budget-unset");
const showBudgetFormButton = document.querySelector("#show-budget-form");
const budgetForm = document.querySelector("#budget-form");
const budgetInput = document.querySelector("#budget-amount");
const editBudgetButton = document.querySelector("#edit-budget");
const cancelBudgetFormButton = document.querySelector("#cancel-budget-form");
const budgetError = document.querySelector("#budget-error");

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0
});
const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "numeric",
  month: "short",
  year: "numeric"
});

let currentType = "expense";
let editingId = null;
let expenseChart = null;
let transactions = loadTransactions();
let monthlyBudgets = loadBudgets();
let isEditingBudget = false;

document.querySelector("#today-label").textContent = new Intl.DateTimeFormat("vi-VN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric"
}).format(new Date());

dateInput.value = getLocalDateString(new Date());
chartMonthInput.value = getLocalMonthString(new Date());
populateCategories();
render();

chartMonthInput.addEventListener("change", () => {
  isEditingBudget = false;
  exportStatus.textContent = "";
  exportStatus.hidden = true;
  clearBudgetError();
  renderExpenseChart();
  renderBudget();
});

exportCsvButton.addEventListener("click", exportMonthlyTransactions);
showBudgetFormButton.addEventListener("click", openBudgetForm);
editBudgetButton.addEventListener("click", openBudgetForm);
cancelBudgetFormButton.addEventListener("click", () => {
  isEditingBudget = false;
  clearBudgetError();
  renderBudget();
});

budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearBudgetError();

  const rawAmount = budgetInput.value.trim();
  if (rawAmount === "") {
    showBudgetError("Vui lòng nhập số tiền ngân sách.");
    budgetInput.focus();
    return;
  }

  const amount = Number(rawAmount);
  if (!Number.isSafeInteger(amount) || amount < 0) {
    showBudgetError("Ngân sách phải là số nguyên không âm.");
    budgetInput.focus();
    return;
  }

  const nextBudgets = { ...monthlyBudgets, [chartMonthInput.value]: amount };
  if (!saveBudgets(nextBudgets)) return;

  isEditingBudget = false;
  renderBudget();
});

typeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentType = button.dataset.type;
    typeButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    populateCategories();
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearError();

  const amount = Number(amountInput.value);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    showError("Vui lòng nhập số tiền nguyên lớn hơn 0.");
    amountInput.focus();
    return;
  }

  if (!dateInput.value || Number.isNaN(Date.parse(`${dateInput.value}T00:00:00`))) {
    showError("Vui lòng chọn ngày giao dịch hợp lệ.");
    dateInput.focus();
    return;
  }

  const transaction = {
    id: editingId || createId(),
    type: currentType,
    amount,
    category: categorySelect.value,
    date: dateInput.value,
    note: noteInput.value.trim()
  };

  if (editingId) {
    transactions = transactions.map((item) => item.id === editingId ? transaction : item);
  } else {
    transactions.push(transaction);
  }

  const saved = saveTransactions();
  resetForm({ clearFormError: saved });
  if (!saved) {
    showError("Giao dịch đã cập nhật trên màn hình nhưng không thể lưu vào trình duyệt.");
  }
  render();
});

cancelEditButton.addEventListener("click", resetForm);

function loadTransactions() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new TypeError("Dữ liệu giao dịch không đúng định dạng.");
    return parsed.filter(isValidTransaction);
  } catch (error) {
    showError("Không thể đọc dữ liệu đã lưu. Hãy kiểm tra bộ nhớ trình duyệt trước khi tiếp tục.");
    console.error("Không thể tải dữ liệu giao dịch:", error);
    return [];
  }
}

function isValidTransaction(item) {
  return item
    && typeof item.id === "string"
    && (item.type === "income" || item.type === "expense")
    && Number.isSafeInteger(item.amount)
    && item.amount > 0
    && typeof item.category === "string"
    && typeof item.date === "string"
    && typeof item.note === "string";
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    clearError();
    return true;
  } catch (error) {
    showError("Không thể lưu dữ liệu. Bộ nhớ trình duyệt có thể đã đầy hoặc bị tắt.");
    console.error("Không thể lưu dữ liệu giao dịch:", error);
    return false;
  }
}

function loadBudgets() {
  try {
    const stored = localStorage.getItem(BUDGET_STORAGE_KEY);
    if (!stored) return {};
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new TypeError("Dữ liệu ngân sách không đúng định dạng.");
    }

    for (const [month, amount] of Object.entries(parsed)) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !Number.isSafeInteger(amount) || amount < 0) {
        throw new TypeError("Dữ liệu ngân sách không hợp lệ.");
      }
    }
    return parsed;
  } catch (error) {
    showBudgetError("Không thể đọc dữ liệu ngân sách đã lưu.");
    console.error("Không thể tải dữ liệu ngân sách:", error);
    return {};
  }
}

function saveBudgets(nextBudgets) {
  try {
    localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(nextBudgets));
    monthlyBudgets = nextBudgets;
    clearBudgetError();
    return true;
  } catch (error) {
    showBudgetError("Không thể lưu ngân sách. Bộ nhớ trình duyệt có thể đã đầy hoặc bị tắt.");
    console.error("Không thể lưu dữ liệu ngân sách:", error);
    return false;
  }
}

function openBudgetForm() {
  isEditingBudget = true;
  clearBudgetError();
  const month = chartMonthInput.value;
  budgetInput.value = Object.prototype.hasOwnProperty.call(monthlyBudgets, month)
    ? String(monthlyBudgets[month])
    : "";
  renderBudget();
  budgetInput.focus();
}

function populateCategories(selectedCategory) {
  const options = categories[currentType];
  categorySelect.replaceChildren(...options.map((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    return option;
  }));
  if (selectedCategory && options.includes(selectedCategory)) {
    categorySelect.value = selectedCategory;
  }
}

function render() {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);
  const expense = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  incomeTotal.textContent = currencyFormatter.format(income);
  expenseTotal.textContent = currencyFormatter.format(expense);
  balanceTotal.textContent = currencyFormatter.format(income - expense);
  transactionCount.textContent = `${transactions.length} giao dịch`;
  renderExpenseChart();
  renderBudget();

  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  if (sorted.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const icon = document.createElement("span");
    icon.className = "empty-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "₫";
    const title = document.createElement("strong");
    title.textContent = "Chưa có giao dịch nào";
    const description = document.createElement("span");
    description.textContent = "Thêm khoản thu hoặc chi đầu tiên của bạn.";
    empty.append(icon, title, description);
    transactionList.replaceChildren(empty);
    return;
  }

  transactionList.replaceChildren(...sorted.map(createTransactionRow));
}

function renderBudget() {
  const month = chartMonthInput.value;
  const hasBudget = Object.prototype.hasOwnProperty.call(monthlyBudgets, month);
  budgetSummary.hidden = !hasBudget;
  budgetUnset.hidden = hasBudget || isEditingBudget;
  budgetForm.hidden = !isEditingBudget;

  if (!hasBudget) return;

  const budget = monthlyBudgets[month];
  const spent = transactions
    .filter((transaction) => transaction.type === "expense" && transaction.date.slice(0, 7) === month)
    .reduce((total, transaction) => total + transaction.amount, 0);
  const percentage = budget === 0
    ? (spent > 0 ? Number.POSITIVE_INFINITY : 0)
    : (spent / budget) * 100;
  const displayedPercentage = Number.isFinite(percentage)
    ? `${Math.round(percentage)}%`
    : "Trên 100%";
  const progressWidth = Number.isFinite(percentage) ? Math.min(percentage, 100) : 100;
  const remaining = budget - spent;

  budgetSpent.textContent = currencyFormatter.format(spent);
  budgetAmountLabel.textContent = currencyFormatter.format(budget);
  budgetPercent.textContent = displayedPercentage;
  budgetProgressFill.style.width = `${progressWidth}%`;
  budgetProgressFill.classList.toggle("is-warning", percentage >= 80 && percentage <= 100);
  budgetProgressFill.classList.toggle("is-over", percentage > 100);
  budgetProgress.setAttribute("aria-valuenow", String(Math.round(progressWidth)));
  budgetProgress.setAttribute("aria-valuetext", `${displayedPercentage} ngân sách đã sử dụng`);
  budgetRemainingLabel.textContent = remaining < 0 ? "Đã vượt" : "Còn lại";
  budgetRemaining.textContent = currencyFormatter.format(Math.abs(remaining));
  budgetStatus.classList.toggle("is-warning", percentage >= 80 && percentage <= 100);
  budgetStatus.classList.toggle("is-over", percentage > 100);

  if (percentage > 100) {
    budgetStatus.textContent = "Cảnh báo: Bạn đã vượt ngân sách tháng này.";
  } else if (percentage >= 80) {
    budgetStatus.textContent = "Cảnh báo: Bạn đã sử dụng từ 80% ngân sách.";
  } else {
    budgetStatus.textContent = "Chi tiêu đang trong giới hạn ngân sách.";
  }
}

function renderExpenseChart() {
  const selectedMonth = chartMonthInput.value;
  const totalsByCategory = new Map();
  transactions.forEach((transaction) => {
    if (transaction.type !== "expense" || transaction.date.slice(0, 7) !== selectedMonth) return;
    totalsByCategory.set(
      transaction.category,
      (totalsByCategory.get(transaction.category) || 0) + transaction.amount
    );
  });

  const entries = [...totalsByCategory.entries()].sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    chartContainer.hidden = true;
    chartEmpty.textContent = "Chưa có chi tiêu trong tháng này";
    chartEmpty.hidden = false;
    if (expenseChart) {
      expenseChart.destroy();
      expenseChart = null;
    }
    return;
  }

  if (typeof Chart === "undefined") {
    chartContainer.hidden = true;
    chartEmpty.textContent = "Không thể tải biểu đồ. Vui lòng kiểm tra kết nối mạng.";
    chartEmpty.hidden = false;
    return;
  }

  const colors = ["#17865c", "#e7a84b", "#668bd3", "#d65b57", "#8e70c1", "#43a6a0", "#d77eaa", "#88958e"];
  const data = {
    labels: entries.map(([category]) => category),
    datasets: [{
      data: entries.map(([, amount]) => amount),
      backgroundColor: entries.map((_, index) => colors[index % colors.length]),
      borderColor: "#ffffff",
      borderWidth: 3,
      hoverOffset: 5
    }]
  };

  chartContainer.hidden = false;
  chartEmpty.hidden = true;
  if (expenseChart) {
    expenseChart.data = data;
    expenseChart.update();
    return;
  }

  expenseChart = new Chart(chartCanvas, {
    type: "doughnut",
    data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "64%",
      plugins: {
        legend: {
          display: true,
          position: "bottom",
          labels: {
            usePointStyle: true,
            pointStyle: "circle",
            padding: 18,
            color: "#627068",
            font: { family: "DM Sans", size: 11 }
          }
        },
        tooltip: {
          callbacks: {
            label(context) {
              return `${context.label}: ${currencyFormatter.format(context.parsed)}`;
            }
          }
        }
      }
    }
  });
}

function exportMonthlyTransactions() {
  const month = chartMonthInput.value;
  const monthlyTransactions = transactions
    .filter((transaction) => transaction.date.slice(0, 7) === month)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  if (monthlyTransactions.length === 0) {
    exportStatus.textContent = "Không có dữ liệu để xuất";
    exportStatus.hidden = false;
    return;
  }

  const rows = [
    ["Ngày", "Loại (thu/chi)", "Danh mục", "Số tiền", "Ghi chú"],
    ...monthlyTransactions.map((transaction) => [
      transaction.date,
      transaction.type === "income" ? "Thu" : "Chi",
      transaction.category,
      transaction.amount,
      transaction.note
    ])
  ];
  const csv = rows
    .map((row) => row.map(escapeCsvField).join(","))
    .join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = `chi-tieu-${month}.csv`;
  downloadLink.hidden = true;
  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);

  exportStatus.textContent = "";
  exportStatus.hidden = true;
}

function escapeCsvField(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function createTransactionRow(transaction) {
  const row = document.createElement("article");
  row.className = "transaction-row";

  const symbol = document.createElement("span");
  symbol.className = `transaction-symbol ${transaction.type}`;
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = transaction.type === "income" ? "↓" : "↗";

  const description = document.createElement("div");
  description.className = "transaction-description";
  const category = document.createElement("strong");
  category.textContent = transaction.category;
  const meta = document.createElement("div");
  meta.className = "transaction-meta";
  const date = document.createElement("span");
  date.textContent = formatTransactionDate(transaction.date);
  meta.append(date);
  if (transaction.note) {
    const note = document.createElement("span");
    note.className = "note";
    note.textContent = transaction.note;
    meta.append(note);
  }
  description.append(category, meta);

  const end = document.createElement("div");
  end.className = "transaction-end";
  const amount = document.createElement("span");
  amount.className = `transaction-amount ${transaction.type}`;
  amount.textContent = `${transaction.type === "income" ? "+" : "−"}${currencyFormatter.format(transaction.amount)}`;

  const actions = document.createElement("div");
  actions.className = "transaction-actions";
  const editButton = createActionButton("Sửa giao dịch", "✎", () => startEditing(transaction));
  const deleteButton = createActionButton("Xóa giao dịch", "×", () => deleteTransaction(transaction.id));
  deleteButton.classList.add("delete");
  actions.append(editButton, deleteButton);
  end.append(amount, actions);

  row.append(symbol, description, end);
  return row;
}

function createActionButton(label, icon, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-button";
  button.setAttribute("aria-label", label);
  button.title = label;
  button.textContent = icon;
  button.addEventListener("click", onClick);
  return button;
}

function startEditing(transaction) {
  editingId = transaction.id;
  currentType = transaction.type;
  typeButtons.forEach((button) => {
    const selected = button.dataset.type === currentType;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  populateCategories(transaction.category);
  amountInput.value = String(transaction.amount);
  dateInput.value = transaction.date;
  noteInput.value = transaction.note;
  formTitle.textContent = "Sửa giao dịch";
  submitButton.innerHTML = "<span aria-hidden=\"true\">✓</span> Lưu thay đổi";
  cancelEditButton.hidden = false;
  clearError();
  amountInput.focus();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteTransaction(id) {
  const transaction = transactions.find((item) => item.id === id);
  if (!transaction) return;

  if (!window.confirm(`Bạn có chắc muốn xóa giao dịch "${transaction.category}"?`)) return;
  transactions = transactions.filter((item) => item.id !== id);
  const saved = saveTransactions();
  if (editingId === id) resetForm({ clearFormError: saved });
  if (!saved) {
    showError("Giao dịch đã xóa trên màn hình nhưng không thể lưu vào trình duyệt.");
  }
  render();
}

function resetForm({ clearFormError = true } = {}) {
  editingId = null;
  currentType = "expense";
  form.reset();
  dateInput.value = getLocalDateString(new Date());
  typeButtons.forEach((button) => {
    const selected = button.dataset.type === currentType;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  populateCategories();
  formTitle.textContent = "Thêm giao dịch";
  submitButton.innerHTML = "<span aria-hidden=\"true\">＋</span> Thêm giao dịch";
  cancelEditButton.hidden = true;
  if (clearFormError) clearError();
}

function formatTransactionDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  return Number.isNaN(date.getTime()) ? dateString : dateFormatter.format(date);
}

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getLocalMonthString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function showError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

function clearError() {
  formError.textContent = "";
  formError.hidden = true;
}

function showBudgetError(message) {
  budgetError.textContent = message;
  budgetError.hidden = false;
}

function clearBudgetError() {
  budgetError.textContent = "";
  budgetError.hidden = true;
}
