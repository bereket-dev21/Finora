
"use strict";

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const path = require("path");

const dashboardRoutes = require("./routes/dashboardRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const authRoutes = require("./routes/authRoutes");
const walletRoutes = require("./routes/walletRoutes");
const pool = require("./config/db");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

// SECURITY
app.use(helmet());

// CORS
const corsOptions = {
    origin: [
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "https://finora-frontend-w83p.onrender.com"
    ],
    credentials: true
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// MIDDLEWARE
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// SERVE PROFILE PHOTOS
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// RATE LIMITING
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false
});

app.use("/api", apiLimiter);

// API ROUTES
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/wallets", walletRoutes);

// HOME ROUTE
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to FINORA API",
        version: "1.0.0"
    });
});

// HEALTH CHECK
app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            success: true,
            message: "FINORA API and Database are healthy!"
        });
    } catch (error) {
        console.error("Health check failed:", error.message);

        res.status(503).json({
            success: false,
            message: "Database connection unavailable"
        });
    }
});

// 404 HANDLER
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
    console.error(err.message);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

// START SERVER
app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log(" FINORA API SERVER STARTED");
    console.log(` http://localhost:${PORT}`);
    console.log("--------------------------------");
});
