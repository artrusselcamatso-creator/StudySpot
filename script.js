
// ===== REGISTER =====

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        let name = document.getElementById("regName").value;
        let username = document.getElementById("regUsername").value;
        let email = document.getElementById("regEmail").value;
        let password = document.getElementById("regPassword").value;
        let confirm = document.getElementById("confirmPassword").value;

        if (password !== confirm) {
            alert("Password does not match!");
            return;
        }

        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    name: name,
                    username: username
                }
            }
        });

        if (error) {
            alert(error.message);
            return;
        }

        if (data.session) {

            sessionStorage.setItem("loggedIn", "true");
            sessionStorage.setItem("currentUser", name);

            alert("Account Created Successfully! Welcome to StudySpot!");

            window.location.href = "index.html";

        } else {

            alert("Account created! Please login.");

            window.location.href = "login.html";

        }
    });
}


// ===== LOGIN =====
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        let email = document.getElementById("loginEmail").value;
        let password = document.getElementById("loginPassword").value;

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            alert(error.message);
            return;
        }

        sessionStorage.setItem("loggedIn", "true");
        sessionStorage.setItem("currentUser", data.user.user_metadata.name);

        alert("Login Successful!");
        window.location.href = "index.html";
    });
}

// ===== LOGOUT =====
async function logout() {
    await supabaseClient.auth.signOut();

    sessionStorage.removeItem("loggedIn");
    sessionStorage.removeItem("currentUser");

    alert("Successfully Logged Out!");
    window.location.href = "logout.html";
}

// ===== CONTACT FORM =====
const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const fields = contactForm.querySelectorAll("input, textarea");

        const { error } = await supabaseClient.from("messages").insert({
            name: fields[0].value,
            email: fields[1].value,
            subject: fields[2].value,
            message: fields[3].value
        });

        if (error) {
            alert(error.message);
            return;
        }

        alert("Thank you for contacting StudySpot!");
        this.reset();
    });
}


// ===============================
// CHECK LOGIN STATUS
// ===============================

function checkLoginStatus() {

    let loggedIn = sessionStorage.getItem("loggedIn") === "true";

    // Get all navigation links
    let navLinks = document.querySelectorAll("nav a");

    navLinks.forEach(function(link) {

        let page = link.getAttribute("href");

        // Hide Resources if logged out
        if (page === "resources.html") {
            link.style.display = loggedIn ? "" : "none";
        }

        // Hide Login and Register if logged in
        if (page === "login.html" || page === "register.html") {
            link.style.display = loggedIn ? "none" : "";
        }

    });

    // Show or hide Logout button
    let logoutButtons = document.querySelectorAll('nav button[onclick*="logout"]');

    logoutButtons.forEach(function(button) {
        button.style.display = loggedIn ? "" : "none";
    });

}


// ===============================
// PROTECT RESOURCES PAGE
// ===============================

function protectResourcesPage() {

    let currentPage = decodeURIComponent(
        window.location.pathname.split("/").pop()
    ).toLowerCase();

    let loggedIn = sessionStorage.getItem("loggedIn") === "true";

    if (currentPage === "resources.html" && !loggedIn) {

        alert("Please login first to access Resources!");

        window.location.replace("login.html");

    }

}



// ===============================
// RUN FUNCTIONS
// ===============================

document.addEventListener("DOMContentLoaded", function() {

    checkLoginStatus();

    protectResourcesPage();

});

// Check again when returning using browser Back button
window.addEventListener("pageshow", function() {

    checkLoginStatus();

    protectResourcesPage();

});

// ===============================
// RESOURCE SEARCH FUNCTION
// ===============================

const resourceSearch = document.getElementById("resourceSearch");

if (resourceSearch) {

    resourceSearch.addEventListener("input", function() {

        let searchValue = this.value.toLowerCase().trim();

        let cards = document.querySelectorAll(".resources-page .card");

        let sections = document.querySelectorAll(
            ".resources-page .content > .section-title"
        );

        let message = document.getElementById("searchMessage");

        let found = 0;

        // Hide or show matching cards
        cards.forEach(function(card) {

            let cardText = card.textContent.toLowerCase();

            if (cardText.includes(searchValue)) {
                card.style.display = "";
                found++;
            } else {
                card.style.display = "none";
            }

        });

        // Hide section headings if no matching card
        sections.forEach(function(title) {

            let nextElement = title.nextElementSibling;
            let hasVisibleCard = false;

            while (
                nextElement &&
                !nextElement.classList.contains("section-title")
            ) {

                if (
                    nextElement.classList.contains("cards") &&
                    nextElement.querySelector(
                        ".card:not([style*='display: none'])"
                    )
                ) {
                    hasVisibleCard = true;
                }

                nextElement = nextElement.nextElementSibling;
            }

            title.style.display =
                (searchValue === "" || hasVisibleCard) ? "" : "none";

            // Show section description only if section has results
            let description = title.nextElementSibling;

            if (
                description &&
                description.classList.contains("section-description")
            ) {
                description.style.display =
                    (searchValue === "" || hasVisibleCard) ? "" : "none";
            }

        });

        // Search message
        if (searchValue === "") {
            message.textContent = "";
        } else if (found > 0) {
            message.textContent = found + " study lesson(s) found!";
        } else {
            message.textContent = "No study lessons found. Try another keyword.";
        }

    });

}

// ===============================
// OPEN STUDY LESSON PAGE
// ===============================

document.querySelectorAll(".resources-page .card").forEach(function(card) {

    card.style.cursor = "pointer";
    card.title = "Click to study this lesson";

    card.addEventListener("click", function() {

        const title = card.querySelector("h3");

        if (title) {
            const topic = encodeURIComponent(title.textContent.trim());
            window.location.href = "study.html?topic=" + topic;
        }

    });

});
 
