
"use strict";

const pool = require("../config/db");

// =====================================
// ADD TRANSACTION
// =====================================
const addTransaction = async (req, res) => {
    let client;

    try {
        const { user_id, transaction_type, amount, description } = req.body;

        const userId = Number(user_id);
        const parsedAmount = Number(amount);

        if (!Number.isInteger(userId) || userId <= 0 ||
            !["income", "expense"].includes(transaction_type)) {
            return res.status(400).json({
                success: false,
                message: "Valid user and transaction type are required."
            });
        }

        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Amount must be greater than zero."
            });
        }

        client = await pool.connect();
        await client.query("BEGIN");

        const walletResult = await client.query(
            `SELECT id, balance
             FROM wallets
             WHERE user_id = $1 AND is_active = TRUE
             ORDER BY id ASC
             LIMIT 1
             FOR UPDATE`,
            [userId]
        );

        if (walletResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "No active wallet found."
            });
        }

        const wallet = walletResult.rows[0];
        const currentBalance = Number(wallet.balance);

        if (transaction_type === "expense" &&
            currentBalance < parsedAmount) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Insufficient wallet balance."
            });
        }

        const newBalance = transaction_type === "income"
            ? currentBalance + parsedAmount
            : currentBalance - parsedAmount;

        await client.query(
            `UPDATE wallets
             SET balance = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [newBalance, wallet.id]
        );

        await client.query(
            `INSERT INTO transactions
             (user_id, wallet_id, transaction_type, amount, description)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                userId,
                wallet.id,
                transaction_type,
                parsedAmount,
                description || null
            ]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message: "Transaction saved successfully."
        });

    } catch (error) {
        if (client) {
            try { await client.query("ROLLBACK"); } catch (_) {}
        }

        console.error("Transaction Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to save transaction."
        });

    } finally {
        if (client) client.release();
    }
};


// =====================================
// GET TRANSACTIONS
// =====================================
const getTransactions = async (req, res) => {
    try {
        const userId = Number(req.query.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "A valid user ID is required."
            });
        }

        const result = await pool.query(
            `SELECT id, transaction_type, amount, description,
                    transaction_date, created_at
             FROM transactions
             WHERE user_id = $1
             ORDER BY transaction_date DESC, id DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error("Get Transactions Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load transactions."
        });
    }
};


// =====================================
// UPDATE TRANSACTION
// =====================================
const updateTransaction = async (req, res) => {
    let client;

    try {
        const transactionId = Number(req.params.id);
        const userId = Number(req.body.user_id);
        const { transaction_type, amount, description } = req.body;
        const parsedAmount = Number(amount);

        if (!Number.isInteger(transactionId) || transactionId <= 0 ||
            !Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid transaction and user IDs are required."
            });
        }

        if (!["income", "expense"].includes(transaction_type) ||
            !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid transaction type and amount are required."
            });
        }

        client = await pool.connect();
        await client.query("BEGIN");

        const transactionResult = await client.query(
            `SELECT id, wallet_id, transaction_type, amount
             FROM transactions
             WHERE id = $1 AND user_id = $2
             FOR UPDATE`,
            [transactionId, userId]
        );

        if (transactionResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Transaction not found."
            });
        }

        const oldTransaction = transactionResult.rows[0];

        const walletResult = await client.query(
            `SELECT id, balance
             FROM wallets
             WHERE id = $1 AND user_id = $2
             FOR UPDATE`,
            [oldTransaction.wallet_id, userId]
        );

        if (walletResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Transaction wallet not found."
            });
        }

        const wallet = walletResult.rows[0];
        let balance = Number(wallet.balance);

        // Reverse the previous transaction.
        if (oldTransaction.transaction_type === "income") {
            balance -= Number(oldTransaction.amount);
        } else {
            balance += Number(oldTransaction.amount);
        }

        // Apply the edited transaction.
        if (transaction_type === "expense" && balance < parsedAmount) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Insufficient wallet balance."
            });
        }

        if (transaction_type === "income") {
            balance += parsedAmount;
        } else {
            balance -= parsedAmount;
        }

        await client.query(
            `UPDATE wallets
             SET balance = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2 AND user_id = $3`,
            [balance, wallet.id, userId]
        );

        await client.query(
            `UPDATE transactions
             SET transaction_type = $1,
                 amount = $2,
                 description = $3
             WHERE id = $4 AND user_id = $5`,
            [
                transaction_type,
                parsedAmount,
                description || null,
                transactionId,
                userId
            ]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Transaction updated successfully."
        });

    } catch (error) {
        if (client) {
            try { await client.query("ROLLBACK"); } catch (_) {}
        }

        console.error("Update Transaction Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update transaction."
        });

    } finally {
        if (client) client.release();
    }
};


// =====================================
// DELETE TRANSACTION
// =====================================
const deleteTransaction = async (req, res) => {
    let client;

    try {
        const transactionId = Number(req.params.id);
        const userId = Number(req.query.user_id);

        if (!Number.isInteger(transactionId) || transactionId <= 0 ||
            !Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid transaction and user IDs are required."
            });
        }

        client = await pool.connect();
        await client.query("BEGIN");

        const transactionResult = await client.query(
            `SELECT id, wallet_id, transaction_type, amount
             FROM transactions
             WHERE id = $1 AND user_id = $2
             FOR UPDATE`,
            [transactionId, userId]
        );

        if (transactionResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Transaction not found."
            });
        }

        const transaction = transactionResult.rows[0];

        const walletResult = await client.query(
            `SELECT id, balance
             FROM wallets
             WHERE id = $1 AND user_id = $2
             FOR UPDATE`,
            [transaction.wallet_id, userId]
        );

        if (walletResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Transaction wallet not found."
            });
        }

        let balance = Number(walletResult.rows[0].balance);

        // Reverse the deleted transaction.
        if (transaction.transaction_type === "income") {
            balance -= Number(transaction.amount);
        } else {
            balance += Number(transaction.amount);
        }

        await client.query(
            `UPDATE wallets
             SET balance = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2 AND user_id = $3`,
            [balance, transaction.wallet_id, userId]
        );

        await client.query(
            `DELETE FROM transactions
             WHERE id = $1 AND user_id = $2`,
            [transactionId, userId]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Transaction deleted successfully."
        });

    } catch (error) {
        if (client) {
            try { await client.query("ROLLBACK"); } catch (_) {}
        }

        console.error("Delete Transaction Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete transaction."
        });

    } finally {
        if (client) client.release();
    }
};


module.exports = {
    addTransaction,
    getTransactions,
    updateTransaction,
    deleteTransaction
};
