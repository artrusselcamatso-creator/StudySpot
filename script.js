// StudySpot - Supabase authentication and existing page features

// Safely access the Supabase client configured in supabase-config.js.
function getSupabaseClient() {
    return (typeof supabaseClient !== "undefined") ? supabaseClient : null;
}

function setCurrentUser(user) {
    const name = user?.user_metadata?.name || user?.email || "Student";
    // Keep these values for compatibility with any existing page code.
    sessionStorage.setItem("loggedIn", "true");
    sessionStorage.setItem("currentUser", name);
}

function clearCurrentUser() {
    sessionStorage.removeItem("loggedIn");
    sessionStorage.removeItem("currentUser");
}

// ===== REGISTER =====
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const client = getSupabaseClient();
        if (!client) {
            alert("Supabase is not configured. Please check supabase-config.js.");
            return;
        }

        const name = document.getElementById("regName").value.trim();
        const username = document.getElementById("regUsername").value.trim();
        const email = document.getElementById("regEmail").value.trim().toLowerCase();
        const password = document.getElementById("regPassword").value;
        const confirm = document.getElementById("confirmPassword").value;
        const submitButton = registerForm.querySelector('button[type="submit"]');

        if (password !== confirm) {
            alert("Password does not match!");
            return;
        }

        if (password.length < 6) {
            alert("Password must be at least 6 characters.");
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Creating account...";
        }

        try {
            const { data, error } = await client.auth.signUp({
                email,
                password,
                options: {
                    data: { name, username }
                }
            });

            if (error) throw error;

            // With Confirm email OFF, Supabase should return an active session.
            if (data.session && data.user) {
                setCurrentUser(data.user);
                alert("Account created successfully! Welcome to StudySpot!");
                window.location.replace("index.html");
            } else {
                // Do not pretend the user is logged in if Supabase returned no session.
                alert("Your account was created, but Supabase did not start a session. Please check that Confirm email is OFF in Authentication > Sign In / Providers > Email, then try logging in.");
                window.location.replace("login.html");
            }
        } catch (error) {
            alert(error.message || "Unable to create your account. Please try again.");
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Create Account";
            }
        }
    });
}

// ===== LOGIN =====
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const client = getSupabaseClient();
        if (!client) {
            alert("Supabase is not configured. Please check supabase-config.js.");
            return;
        }

        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const password = document.getElementById("loginPassword").value;
        const submitButton = loginForm.querySelector('button[type="submit"]');

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Logging in...";
        }

        try {
            const { data, error } = await client.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            setCurrentUser(data.user);
            alert("Login successful! Welcome back.");
            window.location.replace("index.html");
        } catch (error) {
            alert(error.message || "Unable to log in. Please check your email and password.");
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Log In";
            }
        }
    });
}

// ===== LOGOUT =====
async function logout() {
    const client = getSupabaseClient();

    if (!client) {
        clearCurrentUser();
        alert("Supabase is not configured on this page.");
        window.location.replace("login.html");
        return;
    }

    try {
        const { error } = await client.auth.signOut();
        if (error) throw error;

        clearCurrentUser();
        alert("Successfully logged out!");
        window.location.replace("logout.html");
    } catch (error) {
        alert(error.message || "Unable to log out. Please try again.");
    }
}

// ===== CONTACT FORM =====
const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const client = getSupabaseClient();
        if (!client) {
            alert("Supabase is not configured. Please check supabase-config.js.");
            return;
        }

        const fields = contactForm.querySelectorAll("input, textarea");
        if (fields.length < 4) {
            alert("The contact form fields are incomplete.");
            return;
        }

        try {
            const { error } = await client.from("messages").insert({
                name: fields[0].value.trim(),
                email: fields[1].value.trim(),
                subject: fields[2].value.trim(),
                message: fields[3].value.trim()
            });

            if (error) throw error;

            alert("Thank you for contacting StudySpot!");
            contactForm.reset();
        } catch (error) {
            alert(error.message || "Unable to send your message. Please try again.");
        }
    });
}

// ===== UPDATE NAVIGATION USING THE REAL SUPABASE SESSION =====
async function checkLoginStatus() {
    const client = getSupabaseClient();

    // Pages without Supabase scripts can still use their non-auth features.
    if (!client) return false;

    try {
        const { data, error } = await client.auth.getSession();
        if (error) throw error;

        const session = data.session;
        const loggedIn = Boolean(session);

        if (session?.user) {
            setCurrentUser(session.user);
        } else {
            clearCurrentUser();
        }

        document.querySelectorAll("nav a").forEach(function (link) {
            const page = (link.getAttribute("href") || "").toLowerCase();

            if (page === "resources.html") {
                link.style.display = loggedIn ? "" : "none";
            }

            if (page === "login.html" || page === "register.html") {
                link.style.display = loggedIn ? "none" : "";
            }
        });

        document.querySelectorAll('nav button[onclick*="logout"]').forEach(function (button) {
            button.style.display = loggedIn ? "" : "none";
        });

        return loggedIn;
    } catch (error) {
        console.error("Could not check StudySpot session:", error);
        clearCurrentUser();
        return false;
    }
}

// ===== PROTECT RESOURCES PAGE =====

async function protectResourcesPage() {
    const currentPage = decodeURIComponent(
        window.location.pathname.split("/").pop() || "index.html"
    ).toLowerCase();

    if (currentPage !== "resources.html") return;

    const client = getSupabaseClient();

    if (!client) {
        window.location.replace("login.html");
        return;
    }

    try {
        const { data, error } = await client.auth.getSession();

        if (error || !data.session) {
            clearCurrentUser();
            alert("Please log in first to access Resources!");
            window.location.replace("login.html");
            return;
        }

        setCurrentUser(data.session.user);

    } catch (error) {
        clearCurrentUser();
        window.location.replace("login.html");
    }
}


// ===== RUN AUTH CHECKS =====
document.addEventListener("DOMContentLoaded", async function () {
    await checkLoginStatus();
    await protectResourcesPage();

    // If an already-authenticated user opens the login/register page, send them home.
    const currentPage = (window.location.pathname.split("/").pop() || "").toLowerCase();
    if ((currentPage === "login.html" || currentPage === "register.html") &&
        await checkLoginStatus()) {
        window.location.replace("index.html");
    }
    // ===== EXPLORE RESOURCES AUTH CHECK =====
const exploreButton = document.getElementById("exploreResourcesBtn");

if (exploreButton) {
    exploreButton.addEventListener("click", async function (e) {
        e.preventDefault();

        const client = getSupabaseClient();

        if (!client) {
            window.location.href = "login.html";
            return;
        }

        const { data, error } = await client.auth.getSession();

        if (error || !data.session) {
            alert("Please log in first to access Resources!");
            window.location.href = "login.html";
            return;
        }

        window.location.href = "resources.html";
    });
}
});

// Re-check access when returning to a cached page.
window.addEventListener("pageshow", async function () {
    await checkLoginStatus();
    await protectResourcesPage();
});


// ===== RESOURCE SEARCH FUNCTION =====
const resourceSearch = document.getElementById("resourceSearch");

if (resourceSearch) {
    resourceSearch.addEventListener("input", function () {
        const searchValue = this.value.toLowerCase().trim();
        const cards = document.querySelectorAll(".resources-page .card");
        const sections = document.querySelectorAll(
            ".resources-page .content > .section-title"
        );
        const message = document.getElementById("searchMessage");
        let found = 0;

        cards.forEach(function (card) {
            const matches = card.textContent.toLowerCase().includes(searchValue);
            card.style.display = matches ? "" : "none";
            if (matches) found++;
        });

        sections.forEach(function (title) {
            let nextElement = title.nextElementSibling;
            let hasVisibleCard = false;

            while (nextElement && !nextElement.classList.contains("section-title")) {
                if (
                    nextElement.classList.contains("cards") &&
                    nextElement.querySelector(".card:not([style*='display: none'])")
                ) {
                    hasVisibleCard = true;
                }
                nextElement = nextElement.nextElementSibling;
            }

            title.style.display = (searchValue === "" || hasVisibleCard) ? "" : "none";

            const description = title.nextElementSibling;
            if (description && description.classList.contains("section-description")) {
                description.style.display =
                    (searchValue === "" || hasVisibleCard) ? "" : "none";
            }
        });

        if (message) {
            if (searchValue === "") {
                message.textContent = "";
            } else if (found > 0) {
                message.textContent = found + " study lesson(s) found!";
            } else {
                message.textContent = "No study lessons found. Try another keyword.";
            }
        }
    });
}

// ===== OPEN STUDY LESSON PAGE =====
document.querySelectorAll(".resources-page .card").forEach(function (card) {
    card.style.cursor = "pointer";
    card.title = "Click to study this lesson";

    card.addEventListener("click", function () {
        const title = card.querySelector("h3");
        if (title) {
            const topic = encodeURIComponent(title.textContent.trim());
            window.location.href = "study.html?topic=" + topic;
        }
    });
});
