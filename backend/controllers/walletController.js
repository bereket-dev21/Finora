
"use strict";

const pool = require("../config/db");

// GET ALL WALLETS
const getWallets = async (req, res) => {
    try {
        const userId = Number(req.query.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid user ID is required."
            });
        }

        const result = await pool.query(
            `SELECT id, wallet_name, wallet_type, balance,
                    currency, description, created_at
             FROM wallets
             WHERE user_id = $1 AND is_active = TRUE
             ORDER BY id DESC`,
            [userId]
        );

        return res.json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error("Get Wallets Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load wallets."
        });
    }
};


// CREATE WALLET
const createWallet = async (req, res) => {
    try {
        const {
            user_id,
            wallet_name,
            wallet_type,
            balance,
            description
        } = req.body;

        const userId = Number(user_id);
        const initialBalance = Number(balance ?? 0);

        if (!Number.isInteger(userId) || userId <= 0 ||
            !wallet_name?.trim() || !wallet_type) {
            return res.status(400).json({
                success: false,
                message: "User, wallet name and wallet type are required."
            });
        }

        if (!Number.isFinite(initialBalance) || initialBalance < 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid initial balance."
            });
        }

        const result = await pool.query(
            `INSERT INTO wallets
             (user_id, wallet_name, wallet_type, balance,
              currency, description, is_active)
             VALUES ($1, $2, $3, $4, 'ETB', $5, TRUE)
             RETURNING *`,
            [
                userId,
                wallet_name.trim(),
                wallet_type,
                initialBalance,
                description?.trim() || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Wallet created successfully.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Create Wallet Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to create wallet."
        });
    }
};


// UPDATE WALLET DETAILS
const updateWallet = async (req, res) => {
    try {
        const walletId = Number(req.params.id);
        const { user_id, wallet_name, wallet_type, description } = req.body;
        const userId = Number(user_id);

        if (!Number.isInteger(walletId) || walletId <= 0 ||
            !Number.isInteger(userId) || userId <= 0 ||
            !wallet_name?.trim() || !wallet_type) {
            return res.status(400).json({
                success: false,
                message: "Valid wallet details are required."
            });
        }

        const result = await pool.query(
            `UPDATE wallets
             SET wallet_name = $1,
                 wallet_type = $2,
                 description = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4 AND user_id = $5 AND is_active = TRUE
             RETURNING *`,
            [
                wallet_name.trim(),
                wallet_type,
                description?.trim() || null,
                walletId,
                userId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Wallet not found."
            });
        }

        return res.json({
            success: true,
            message: "Wallet updated successfully.",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update Wallet Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update wallet."
        });
    }
};


// DELETE WALLET (SOFT DELETE)
const deleteWallet = async (req, res) => {
    try {
        const walletId = Number(req.params.id);
        const userId = Number(req.query.user_id);

        if (!Number.isInteger(walletId) || walletId <= 0 ||
            !Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid wallet and user IDs are required."
            });
        }

        const result = await pool.query(
            `UPDATE wallets
             SET is_active = FALSE,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1 AND user_id = $2 AND is_active = TRUE
             RETURNING id`,
            [walletId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Wallet not found."
            });
        }

        return res.json({
            success: true,
            message: "Wallet deleted successfully."
        });

    } catch (error) {
        console.error("Delete Wallet Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to delete wallet."
        });
    }
};


module.exports = {
    getWallets,
    createWallet,
    updateWallet,
    deleteWallet
};
