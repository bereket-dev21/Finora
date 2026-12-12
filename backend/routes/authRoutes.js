
"use strict";

const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

const upload = require("../middleware/uploadMiddleware");

// USER REGISTRATION WITH PROFILE PHOTO
router.post(
    "/register",
    upload.single("profilePhoto"),
    registerUser
);

// USER LOGIN
router.post("/login", loginUser);

module.exports = router;
