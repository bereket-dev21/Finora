
"use strict";

const API_URL = "https://finora-vkgi.onrender.com/api/wallets";
const userId = sessionStorage.getItem("userId") || "1";

let wallets = [];
let editingWalletId = null;

const walletForm = document.getElementById("walletForm");
const createWalletForm = document.getElementById("createWalletForm");
const walletList = document.getElementById("walletList");
const statusMessage = document.getElementById("statusMessage");

async function loadWallets() {
    statusMessage.textContent = "Loading wallets...";

    try {
        const response = await fetch(
            `${API_URL}?user_id=${encodeURIComponent(userId)}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load wallets.");
        }

        wallets = result.data;
        displayWallets();

    } catch (error) {
        console.error("Wallet Error:", error);
        statusMessage.textContent = error.message;
    }
}

function displayWallets() {
    walletList.innerHTML = "";

    if (wallets.length === 0) {
        statusMessage.textContent = "No wallets found. Create your first wallet.";
        return;
    }

    statusMessage.textContent = `${wallets.length} wallet(s) available.`;

    wallets.forEach(wallet => {
        const card = document.createElement("article");
        card.className = "wallet-card";

        const title = document.createElement("h3");
        title.textContent = wallet.wallet_name;

        const type = document.createElement("p");
        type.className = "wallet-type";
        type.textContent = wallet.wallet_type.replaceAll("_", " ");

        const balance = document.createElement("p");
        balance.className = "wallet-balance";
        balance.textContent =
            Number(wallet.balance).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }) + " " + (wallet.currency || "ETB");

        const description = document.createElement("p");
        description.textContent = wallet.description || "No description";

        const actions = document.createElement("div");
        actions.className = "wallet-actions";

        const editButton = document.createElement("button");
        editButton.className = "btn edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editWallet(wallet.id));

        const deleteButton = document.createElement("button");
        deleteButton.className = "btn delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteWallet(wallet.id));

        actions.append(editButton, deleteButton);
        card.append(title, type, balance, description, actions);
        walletList.appendChild(card);
    });
}

function resetWalletForm() {
    createWalletForm.reset();
    document.getElementById("walletBalance").value = "0";
    editingWalletId = null;
    document.getElementById("formTitle").textContent = "Create New Wallet";
}

document.getElementById("showWalletForm").addEventListener("click", () => {
    resetWalletForm();
    walletForm.style.display = "block";
});

document.getElementById("cancelWalletForm").addEventListener("click", () => {
    walletForm.style.display = "none";
    resetWalletForm();
});

function editWallet(walletId) {
    const wallet = wallets.find(item => String(item.id) === String(walletId));

    if (!wallet) return;

    editingWalletId = wallet.id;

    document.getElementById("formTitle").textContent = "Edit Wallet";
    document.getElementById("walletName").value = wallet.wallet_name;
    document.getElementById("walletType").value = wallet.wallet_type;
    document.getElementById("walletBalance").value = wallet.balance;
    document.getElementById("walletDescription").value =
        wallet.description || "";

    walletForm.style.display = "block";

    // Balance is controlled by transactions, not by wallet editing.
    document.getElementById("walletBalance").disabled = true;
}

createWalletForm.addEventListener("submit", async event => {
    event.preventDefault();

    const walletData = {
        user_id: userId,
        wallet_name: document.getElementById("walletName").value.trim(),
        wallet_type: document.getElementById("walletType").value,
        balance: Number(document.getElementById("walletBalance").value),
        description: document.getElementById("walletDescription").value.trim()
    };

    try {
        const url = editingWalletId
            ? `${API_URL}/${editingWalletId}`
            : API_URL;

        const method = editingWalletId ? "PUT" : "POST";

        const response = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(walletData)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to save wallet.");
        }

        alert(result.message);

        walletForm.style.display = "none";
        resetWalletForm();
        document.getElementById("walletBalance").disabled = false;

        await loadWallets();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});

async function deleteWallet(walletId) {
    const confirmed = confirm(
        "Are you sure you want to delete this wallet?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_URL}/${walletId}?user_id=${encodeURIComponent(userId)}`,
            { method: "DELETE" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to delete wallet.");
        }

        alert(result.message);
        await loadWallets();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

document.addEventListener("DOMContentLoaded", loadWallets);
