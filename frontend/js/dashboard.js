

// =============================================
// FINORA DASHBOARD CONFIGURATION
// =============================================

const FINORA_API_URL = "https://finora-vkgi.onrender.com/api";
const FINORA_USER_ID = sessionStorage.getItem("userId");

console.log("FINORA USER ID:", FINORA_USER_ID);

// =============================================
// AUTHENTICATION CHECK
// =============================================

if (!FINORA_USER_ID) {
    window.location.replace("login.html");
}

// =============================================
// HELPER FUNCTIONS
// =============================================

function formatMoney(value) {
    return Number(value || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);
    if (element) {
        element.textContent = value;
    }
}

// =============================================
// LOAD DASHBOARD DATA
// =============================================

async function loadDashboard() {
    if (!FINORA_USER_ID) return;

    try {
        const response = await fetch(
            `${FINORA_API_URL}/dashboard?user_id=${encodeURIComponent(FINORA_USER_ID)}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Dashboard loading failed.");
        }

        const data = result.data || {};

        // Financial statistics
        setText("totalBalance", formatMoney(data.total_balance));
        setText("totalIncome", formatMoney(data.total_income));
        setText("totalExpenses", formatMoney(data.total_expenses));
        setText("totalWallets", data.total_wallets || 0);
        setText("totalTransactions", data.total_transactions || 0);

        // Monthly overview
        updateMonthlyOverview(
            data.total_income,
            data.total_expenses
        );

        // Recent transactions
        renderRecentTransactions(
            data.recent_transactions || []
        );

        console.log("FINORA Dashboard loaded successfully.");

    } catch (error) {
        console.error("Dashboard Error:", error);
        alert("Unable to load dashboard: " + error.message);
    }
}

// =============================================
// MONTHLY OVERVIEW
// =============================================

function updateMonthlyOverview(incomeValue, expenseValue) {
    const income = Number(incomeValue || 0);
    const expenses = Number(expenseValue || 0);
    const total = income + expenses;

    const incomePercent = total > 0
        ? (income / total) * 100
        : 0;

    const expensePercent = total > 0
        ? (expenses / total) * 100
        : 0;

    setText("incomePercent", `${Math.round(incomePercent)}%`);
    setText("expensePercent", `${Math.round(expensePercent)}%`);

    const incomeProgress = getElement("incomeProgress");
    const expenseProgress = getElement("expenseProgress");

    if (incomeProgress) {
        incomeProgress.style.width = `${incomePercent}%`;
    }

    if (expenseProgress) {
        expenseProgress.style.width = `${expensePercent}%`;
    }
}

// =============================================
// RECENT TRANSACTIONS
// =============================================

function renderRecentTransactions(transactions) {
    const list = getElement("recentTransactions");

    if (!list) {
        console.warn("recentTransactions element not found.");
        return;
    }

    list.innerHTML = "";

    if (!Array.isArray(transactions) || transactions.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "No transactions available yet.";
        list.appendChild(empty);
        return;
    }

    transactions.forEach(transaction => {
        const item = document.createElement("div");
        item.className = "transaction-item";

        const details = document.createElement("div");

        const type = document.createElement("span");
        type.className = "transaction-type";

        const transactionType = String(
            transaction.transaction_type || "transaction"
        ).toLowerCase();

        type.textContent =
            transactionType.charAt(0).toUpperCase() +
            transactionType.slice(1);

        const description = document.createElement("p");
        description.textContent =
            transaction.description || "Transaction";

        description.style.color = "#91a1b6";
        description.style.fontSize = "12px";
        description.style.marginTop = "5px";

        details.append(type, description);

        const amount = document.createElement("span");
        amount.className = "transaction-amount";

        const value = Number(transaction.amount || 0);
        const isIncome = transactionType === "income";

        amount.textContent =
            `${isIncome ? "+" : "-"}${formatMoney(value)} ETB`;

        amount.style.color = isIncome ? "#55d69b" : "#ff7777";

        item.append(details, amount);
        list.appendChild(item);
    });
}

// =============================================
// TRANSACTION FORM
// =============================================

function openTransactionForm() {
    const form = getElement("transactionForm");

    if (form) {
        form.style.display = "block";
        form.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }
}

function closeTransactionForm() {
    const form = getElement("transactionForm");

    if (form) {
        form.style.display = "none";
    }
}

// =============================================
// SAVE TRANSACTION
// =============================================

async function saveTransaction() {
    const typeInput = getElement("transactionType");
    const amountInput = getElement("transactionAmount");
    const descriptionInput = getElement("transactionDescription");
    const saveButton = getElement("saveTransactionBtn");

    if (!typeInput || !amountInput || !descriptionInput) {
        alert("Transaction form fields are missing.");
        return;
    }

    const transactionType = typeInput.value;
    const amount = Number(amountInput.value);
    const description = descriptionInput.value.trim();

    if (!["income", "expense"].includes(transactionType)) {
        alert("Please select a valid transaction type.");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        amountInput.focus();
        return;
    }

    try {
        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = "Saving...";
        }

        const response = await fetch(
            `${FINORA_API_URL}/transactions`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: FINORA_USER_ID,
                    transaction_type: transactionType,
                    amount: amount,
                    description: description
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Transaction saving failed.");
        }

        alert("Transaction saved successfully!");

        amountInput.value = "";
        descriptionInput.value = "";

        closeTransactionForm();

        await loadDashboard();

    } catch (error) {
        console.error("Transaction Error:", error);
        alert(error.message || "Unable to save transaction.");

    } finally {
        if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent = "Save Transaction";
        }
    }
}

// =============================================
// LOGOUT
// =============================================

function logoutDashboard() {
    sessionStorage.clear();
    window.location.href = "login.html";
}

// =============================================
// INITIALIZE DASHBOARD
// =============================================

function initializeDashboard() {
    console.log("FINORA Dashboard initialized.");
    console.log("Logged-in User ID:", FINORA_USER_ID);

    if (!FINORA_USER_ID) return;

    // Load dashboard
    loadDashboard();

    // Add transaction
    const addButton = getElement("addTransactionBtn");

    if (addButton) {
        addButton.addEventListener("click", openTransactionForm);
    }

    // Cancel transaction
    const cancelButton = getElement("cancelTransactionBtn");

    if (cancelButton) {
        cancelButton.addEventListener("click", closeTransactionForm);
    }

    // Save transaction
    const saveButton = getElement("saveTransactionBtn");

    if (saveButton) {
        saveButton.addEventListener("click", saveTransaction);
    }

    // Logout
    const logoutButton = getElement("logoutBtn");

    if (logoutButton) {
        logoutButton.addEventListener("click", logoutDashboard);
    }
}

// Support both normal and delayed script loading
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeDashboard
    );
} else {
    initializeDashboard();
}
