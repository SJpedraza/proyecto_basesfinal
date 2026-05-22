
function goLogin()        { window.location.href = "login.html"; }
function goHome()         { window.location.href = "index.html"; }

function guest() {
    sessionStorage.setItem("logged", "false");
    window.location.href = "availability.html";
}


function showMsg(id, text, type) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = "msg " + type;
}


async function login() {
    const email    = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value.trim();

    if (!email || !password) { showMsg("login-msg", "Complete all fields", "error"); return; }

    try {
        const res = await fetch("/test/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        if (res.ok) {
            const user = await res.json();
            sessionStorage.setItem("logged",   "true");
            sessionStorage.setItem("userId",   user.id);
            sessionStorage.setItem("userName", user.name);
            window.location.href = "availability.html";
        } else {
            const msg = await res.text();
            showMsg("login-msg", msg, "error");
        }
    } catch (e) {
        showMsg("login-msg", "Connection error", "error");
    }
}


async function register() {
    const name    = document.getElementById("name").value.trim();
    const email   = document.getElementById("email").value.trim();
    const pass    = document.getElementById("password").value.trim();
    const confirm = document.getElementById("confirm").value.trim();

    if (!name || !email || !pass || !confirm) {
        showMsg("register-msg", "Please complete all fields", "error"); return;
    }
    if (pass !== confirm) {
        showMsg("register-msg", "Passwords do not match", "error"); return;
    }

    try {
        const res = await fetch("/test/users", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password: pass, role: "student" })
        });

        if (res.ok) {
            showMsg("register-msg", "✅ Registration successful. Redirecting...", "success");
            setTimeout(() => window.location.href = "login.html", 1500);
        } else {
            const msg = await res.text();
            showMsg("register-msg", msg, "error");
        }
    } catch (e) {
        showMsg("register-msg", "Connection error", "error");
    }
}


async function loadResources() {
    const container = document.getElementById("cards-container");
    if (!container) return;

    try {
        const res  = await fetch("/test/resources");
        const data = await res.json();
        window._resources = data;
        renderCards();
    } catch (e) {
        container.innerHTML = "<p style='text-align:center;color:red'>Error loading resources</p>";
    }
}

function renderCards() {
    const filter    = document.getElementById("filter").value;
    const container = document.getElementById("cards-container");
    if (!container) return;

    const list = (window._resources || []).filter(r => filter === "all" || r.category === filter);
    container.innerHTML = "";

    list.forEach(r => {
        const card = document.createElement("div");
        card.className = "availability-card";
        card.innerHTML = `
            <h3>${r.name}</h3>
            <p><strong>Category:</strong> ${r.category}</p>
            <p><strong>Schedule:</strong> ${r.schedule_name}</p>
            <p class="${r.state === 'available' ? 'available' : 'not-available'}">
                ${r.state === 'available' ? `Available (${r.total_amount})` : r.state}
            </p>
            <button onclick="handleRequest(${r.id}, '${r.name}')">Solicitar</button>
        `;
        container.appendChild(card);
    });

    if (list.length === 0) {
        container.innerHTML = "<p style='text-align:center'>No resources in this category</p>";
    }
}

function handleRequest(resourceId, resourceName) {
    sessionStorage.setItem("selectedResourceId",   resourceId);
    sessionStorage.setItem("selectedResourceName", resourceName);

    if (sessionStorage.getItem("logged") === "true") {
        window.location.href = "loan.html";
    } else {
        window.location.href = "login.html";
    }
}

async function submitLoan() {
    const userId     = sessionStorage.getItem("userId");
    const resourceId = sessionStorage.getItem("selectedResourceId");
    const returnDate = document.getElementById("return-date").value;

    if (!returnDate) { showMsg("loan-msg", "Select a return date", "error"); return; }

    try {
        const res = await fetch("/test/loans", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                user_id:     Number(userId),
                resource_id: Number(resourceId),
                return_date: returnDate
            })
        });

        if (res.ok) {
            showMsg("loan-msg", "✅ Préstamo solicitado exitosamente", "success");
            setTimeout(() => window.location.href = "index.html", 2000);
        } else {
            const msg = await res.text();
            showMsg("loan-msg", msg, "error");
        }
    } catch (e) {
        showMsg("loan-msg", "Connection error", "error");
    }
}


async function loadSchedules() {
    const container = document.getElementById("schedule-container");
    if (!container) return;

    try {
        const res  = await fetch("/test/schedules");
        const data = await res.json();

        container.innerHTML = "";
        data.forEach(s => {
            const card = document.createElement("div");
            card.className = "schedule-card";
            card.innerHTML = `<h3>${s.schedule}</h3>`;
            container.appendChild(card);
        });
    } catch (e) {
        if (container) container.innerHTML = "<p style='text-align:center;color:red'>Error loading schedules</p>";
    }
}


async function runETL() {
    try {
        const res = await fetch("/firebase/etl", { method: "POST" });
        if (!res.ok) {
            const msg = await res.text();
            showMsg("etl-msg", msg || "Error transferring records", "error");
            return;
        }

        const result = await res.json();
        showMsg("etl-msg", `Transfer completed: ${result.inserted} record(s) moved to MySQL.`, "success");
    } catch (e) {
        showMsg("etl-msg", "Connection error during transfer", "error");
        console.error("ETL error:", e.message);
    }
}