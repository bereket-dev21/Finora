
"use strict";

const API_URL = "https://finora-vkgi.onrender.com/api";

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

// ===================================
// USER LOGIN
// ===================================
if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Login failed.");
            }

            // Save user information
            sessionStorage.setItem("userId", data.user.id);
            sessionStorage.setItem("userEmail", data.user.email);
            sessionStorage.setItem("userName", data.user.full_name);
            sessionStorage.setItem("userCurrency", data.user.currency || "ETB");
            sessionStorage.setItem(
                "profilePhoto",
                data.user.profile_photo || ""
            );

            alert("Login successful!");

            window.location.href = "dashboard.html";

        } catch (error) {
            alert(error.message || "Unable to connect to server.");
        }
    });
}

// ===================================
// USER REGISTRATION WITH PROFILE PHOTO
// ===================================
if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const photoInput = document.getElementById("profilePhoto");
        const profilePhoto = photoInput?.files?.[0];

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        if (profilePhoto) {
            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!allowedTypes.includes(profilePhoto.type)) {
                alert("Only JPG, PNG and WEBP images are allowed.");
                return;
            }

            if (profilePhoto.size > 2 * 1024 * 1024) {
                alert("Profile photo must be smaller than 2MB.");
                return;
            }
        }

        // FormData sends text fields and image together
        const formData = new FormData();

        formData.append("full_name", fullName);
        formData.append("email", email);
        formData.append("password", password);

        if (profilePhoto) {
            formData.append("profilePhoto", profilePhoto);
        }

        try {
            const submitButton = registerForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Creating Account...";
            }

            const response = await fetch(`${API_URL}/auth/register`, {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Registration failed.");
            }

            alert("Account created successfully! Please login.");

            // Correct path from frontend/pages/register.html
            window.location.href = "../login.html";

        } catch (error) {
            alert(error.message || "Unable to connect to server.");
        } finally {
            const submitButton = registerForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Create Account";
            }
        }
    });
}
