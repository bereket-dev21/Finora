
"use strict";

const API_URL = "https://finora-vkgi.onrender.com/api/transactions";
const userId = sessionStorage.getItem("userId") || "1";

let allTransactions = [];

async function loadTransactions() {
    const statusMessage = document.getElementById("statusMessage");
    const tableBody = document.getElementById("transactionTableBody");

    statusMessage.textContent = "Loading transactions...";

    try {
        const response = await fetch(
            `${API_URL}?user_id=${encodeURIComponent(userId)}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to load transactions.");
        }

        allTransactions = Array.isArray(result.data) ? result.data : [];
        filterTransactions();

    } catch (error) {
        console.error("Transaction Error:", error);
        statusMessage.textContent = error.message;
        tableBody.innerHTML = "";
    }
}

// DISPLAY TRANSACTIONS
function displayTransactions(transactions) {
    const tableBody = document.getElementById("transactionTableBody");
    const statusMessage = document.getElementById("statusMessage");

    tableBody.innerHTML = "";

    if (transactions.length === 0) {
        statusMessage.textContent = "No transactions found.";
        return;
    }

    statusMessage.textContent =
        `${transactions.length} transaction(s) found.`;

    transactions.forEach(transaction => {
        const row = document.createElement("tr");

        const date = new Date(transaction.transaction_date);

        const dateCell = document.createElement("td");
        dateCell.textContent = Number.isNaN(date.getTime())
            ? "N/A"
            : date.toLocaleDateString();

        const typeCell = document.createElement("td");
        typeCell.textContent = transaction.transaction_type;
        typeCell.className = transaction.transaction_type;

        const descriptionCell = document.createElement("td");
        descriptionCell.textContent =
            transaction.description || "Transaction";

        const amountCell = document.createElement("td");
        amountCell.textContent =
            Number(transaction.amount).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }) + " ETB";

        amountCell.className = transaction.transaction_type;

        // ACTION BUTTONS
        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.type = "button";
        editButton.style.cssText =
            "padding:7px 12px;margin:3px;background:#d4af37;color:#081426;border:0;border-radius:5px;cursor:pointer;";

        editButton.addEventListener("click", () => {
            editTransaction(transaction);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";
        deleteButton.style.cssText =
            "padding:7px 12px;margin:3px;background:#dc2626;color:white;border:0;border-radius:5px;cursor:pointer;";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        actionCell.append(editButton, deleteButton);

        row.append(
            dateCell,
            typeCell,
            descriptionCell,
            amountCell,
            actionCell
        );

        tableBody.appendChild(row);
    });
}

// SEARCH AND FILTER
function filterTransactions() {
    const searchValue = document
        .getElementById("searchInput").value.toLowerCase();

    const selectedType =
        document.getElementById("typeFilter").value;

    const selectedDate =
        document.getElementById("dateFilter").value;

    const filtered = allTransactions.filter(transaction => {
        const description =
            (transaction.description || "").toLowerCase();

        const matchesSearch = description.includes(searchValue);

        const matchesType =
            selectedType === "all" ||
            transaction.transaction_type === selectedType;

        const date = new Date(transaction.transaction_date);

        const localDate = Number.isNaN(date.getTime())
            ? ""
            : [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0")
            ].join("-");

        const matchesDate =
            !selectedDate || localDate === selectedDate;

        return matchesSearch && matchesType && matchesDate;
    });

    displayTransactions(filtered);
}

// EDIT TRANSACTION
async function editTransaction(transaction) {
    const newType = prompt(
        "Enter transaction type: income or expense",
        transaction.transaction_type
    );

    if (newType === null) return;

    const type = newType.trim().toLowerCase();

    if (!["income", "expense"].includes(type)) {
        alert("Transaction type must be income or expense.");
        return;
    }

    const newAmount = prompt(
        "Enter transaction amount:",
        transaction.amount
    );

    if (newAmount === null) return;

    const amount = Number(newAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount greater than zero.");
        return;
    }

    const newDescription = prompt(
        "Enter transaction description:",
        transaction.description || ""
    );

    if (newDescription === null) return;

    try {
        const response = await fetch(
            `${API_URL}/${encodeURIComponent(transaction.id)}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: userId,
                    transaction_type: type,
                    amount: amount,
                    description: newDescription.trim()
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Update failed.");
        }

        alert("Transaction updated successfully!");
        await loadTransactions();

    } catch (error) {
        console.error("Edit Error:", error);
        alert(error.message);
    }
}

// DELETE TRANSACTION
async function deleteTransaction(transactionId) {
    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_URL}/${encodeURIComponent(transactionId)}?user_id=${encodeURIComponent(userId)}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Delete failed.");
        }

        alert("Transaction deleted successfully!");
        await loadTransactions();

    } catch (error) {
        console.error("Delete Error:", error);
        alert(error.message);
    }
}

// INITIALIZE
document.addEventListener("DOMContentLoaded", () => {
    loadTransactions();

    document.getElementById("searchInput")
        .addEventListener("input", filterTransactions);

    document.getElementById("typeFilter")
        .addEventListener("change", filterTransactions);

    document.getElementById("dateFilter")
        .addEventListener("change", filterTransactions);
});
