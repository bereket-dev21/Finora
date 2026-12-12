
"use strict";

const pool = require("../config/db");

// GET USER DASHBOARD DATA
const getDashboardData = async (req, res) => {
    try {
        const userId = req.query.user_id;

        if (!userId || !/^\d+$/.test(userId)) {
            return res.status(400).json({
                success: false,
                message: "Valid user ID is required."
            });
        }

        const walletResult = await pool.query(
            `SELECT
                COALESCE(SUM(balance), 0) AS total_balance,
                COUNT(*) AS total_wallets
             FROM wallets
             WHERE user_id = $1 AND is_active = TRUE`,
            [userId]
        );

        const transactionResult = await pool.query(
            `SELECT
                COALESCE(SUM(
                    CASE WHEN LOWER(transaction_type) = 'income'
                    THEN amount ELSE 0 END
                ), 0) AS total_income,
                COALESCE(SUM(
                    CASE WHEN LOWER(transaction_type) = 'expense'
                    THEN amount ELSE 0 END
                ), 0) AS total_expenses,
                COUNT(*) AS total_transactions
             FROM transactions
             WHERE user_id = $1`,
            [userId]
        );

        const recentTransactions = await pool.query(
            `SELECT id, transaction_type, amount,
                    description, transaction_date
             FROM transactions
             WHERE user_id = $1
             ORDER BY transaction_date DESC
             LIMIT 5`,
            [userId]
        );

        res.status(200).json({
            success: true,
            data: {
                total_balance: walletResult.rows[0].total_balance,
                total_wallets: walletResult.rows[0].total_wallets,
                total_income: transactionResult.rows[0].total_income,
                total_expenses: transactionResult.rows[0].total_expenses,
                total_transactions: transactionResult.rows[0].total_transactions,
                recent_transactions: recentTransactions.rows
            }
        });

    } catch (error) {
        console.error("Dashboard Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load dashboard data."
        });
    }
};

module.exports = { getDashboardData };
