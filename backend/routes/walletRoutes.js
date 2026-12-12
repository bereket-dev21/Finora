
"use strict";

const express = require("express");
const router = express.Router();

const {
    getWallets,
    createWallet,
    updateWallet,
    deleteWallet
} = require("../controllers/walletController");

// Get all wallets
router.get("/", getWallets);

// Create wallet
router.post("/", createWallet);

// Update wallet
router.put("/:id", updateWallet);

// Delete wallet
router.delete("/:id", deleteWallet);

module.exports = router;
