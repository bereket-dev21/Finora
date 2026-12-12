
"use strict";

const bcrypt = require("bcrypt");
const pool = require("../config/db");
const fs = require("fs");
const path = require("path");

// ===================================
// USER REGISTRATION
// ===================================
const registerUser = async (req, res) => {
    try {
        const { full_name, email, password, phone } = req.body;

        // Validate required fields
        if (!full_name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Full name, email and password are required."
            });
        }

        if (full_name.trim().length < 2) {
            return res.status(400).json({
                success: false,
                message: "Full name must contain at least 2 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        // Check existing email
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        // Save uploaded photo path
        const profilePhoto = req.file
            ? `/uploads/profiles/${req.file.filename}`
            : null;

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Save user
        const result = await pool.query(
            `INSERT INTO users
                (full_name, email, password_hash, phone, profile_photo)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, full_name, email, phone,
                       currency, profile_photo, created_at`,
            [
                full_name.trim(),
                normalizedEmail,
                passwordHash,
                phone ? phone.trim() : null,
                profilePhoto
            ]
        );

        return res.status(201).json({
            success: true,
            message: "FINORA account created successfully!",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        // Remove uploaded file if registration fails
        if (req.file) {
            const filePath = path.join(
                __dirname,
                "../uploads/profiles",
                req.file.filename
            );

            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        return res.status(500).json({
            success: false,
            message: "Unable to create account. Please try again."
        });
    }
};

// ===================================
// USER LOGIN
// ===================================
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const result = await pool.query(
            `SELECT id, full_name, email, password_hash,
                    currency, is_active, profile_photo
             FROM users
             WHERE email = $1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: "This account is inactive."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Login successful!",
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                currency: user.currency,
                profile_photo: user.profile_photo
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to login. Please try again."
        });
    }
};

module.exports = {
    registerUser,
    loginUser
};
