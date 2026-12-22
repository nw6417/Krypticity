let monitoringMode = "simulation";

let events = [];
let charts = {};
let liveTimer = null;
let busy = false;

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

const colors = {
    blue: "#00bfff",
    green: "#00e676",
    red: "#ff4655",
    orange: "#ffb020",
    muted: "#85858f",
    grid: "#1c1c23"
};

if (window.lucide) {
    lucide.createIcons();
}

/* APIREQUESTS */

async function request(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        throw new Error("Request failed: " + response.status);
    }

    return response.json();
}

/* 3D MOUSE TRACKINg */

if (!reducedMotion) {
    document.querySelectorAll(".tilt").forEach(card => {
        card.addEventListener("pointermove", event => {
            if (event.pointerType !== "mouse") return;

            const rect = card.getBoundingClientRect();

            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            const percentX = x / rect.width;
            const percentY = y / rect.height;

            const rotateY = (percentX - 0.5) * 8;
            const rotateX = (0.5 - percentY) * 8;

            card.style.setProperty("--rx", rotateX + "deg");
            card.style.setProperty("--ry", rotateY + "deg");

            card.style.setProperty("--mx", percentX * 100 + "%");
            card.style.setProperty("--my", percentY * 100 + "%");
        });

        card.addEventListener("pointerleave", () => {
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
            card.style.setProperty("--mx", "50%");
            card.style.setProperty("--my", "50%");
        });
    });
}

/* ANIMATED NUMBER COUNTERS */

function animateNumber(id, target, suffix = "") {
    const element = document.getElementById(id);

    if (element.animationFrame) {
        cancelAnimationFrame(element.animationFrame);
    }

    const start = Number(
        element.textContent.replace(/[^0-9]/g, "")
    ) || 0;

    if (reducedMotion) {
        element.textContent = target.toLocaleString() + suffix;
        return;
    }

    const duration = 650;
    const startTime = performance.now();

    function update(time) {
        const progress = Math.min(
            (time - startTime) / duration,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 3);

        const value = Math.round(
            start + (target - start) * eased
        );

        element.textContent = value.toLocaleString() + suffix;

        if (progress < 1) {
            element.animationFrame = requestAnimationFrame(update);
        }
    }

    element.animationFrame = requestAnimationFrame(update);
}

/*CHART CONFIGURATION */

function initializeCharts() {
    if (!window.Chart) {
        document.querySelectorAll(".chart-container, .donut-container")
            .forEach(container => {
                container.textContent =
                    "Chart library unavailable. Check your internet connection.";
            });

        return;
    }

    Chart.defaults.color = colors.muted;
    Chart.defaults.font.family = "Segoe UI, Arial, sans-serif";
    Chart.defaults.font.size = 11;

    const animation = {
        duration: reducedMotion ? 0 : 1100,
        easing: "easeOutQuart"
    };

    const scales = {
        x: {
            grid: { color: colors.grid },
            border: { display: false }
        },
        y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            grid: { color: colors.grid },
            border: { display: false }
        }
    };

    const activityCanvas = document.getElementById("activityChart");
    const context = activityCanvas.getContext("2d");

    const gradient = context.createLinearGradient(0, 0, 0, 240);
    gradient.addColorStop(0, "#00e67635");
    gradient.addColorStop(1, "#00e67600");

    charts.activity = new Chart(activityCanvas, {
        type: "line",
        data: {
            labels: [],
            datasets: [
                {
                    label: "Successful",
                    data: [],
                    borderColor: colors.green,
                    backgroundColor: gradient,
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 3,
                    pointHoverRadius: 7
                },
                {
                    label: "Failed",
                    data: [],
                    borderColor: colors.red,
                    backgroundColor: "#ff465515",
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 3,
                    pointHoverRadius: 7
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation,
            interaction: {
                mode: "index",
                intersect: false
            },
            scales,
            plugins: {
                legend: {
                    labels: {
                        usePointStyle: true,
                        padding: 18
                    }
                }
            }
        }
    });

    charts.distribution = new Chart(
        document.getElementById("distributionChart"),
        {
            type: "doughnut",
            data: {
                labels: ["Successful", "Failed"],
                datasets: [{
                    data: [0, 0],
                    backgroundColor: [colors.green, colors.red],
                    borderWidth: 0,
                    hoverOffset: 8,
                    spacing: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "78%",
                animation,
                plugins: {
                    legend: { display: false }
                }
            }
        }
    );

    charts.severity = new Chart(
        document.getElementById("severityChart"),
        {
            type: "bar",
            data: {
                labels: ["High", "Medium"],
                datasets: [{
                    data: [0, 0],
                    backgroundColor: [
                        colors.red,
                        colors.orange
                    ],
                    borderRadius: 6,
                    maxBarThickness: 55
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation,
                scales,
                plugins: {
                    legend: { display: false }
                }
            }
        }
    );

    charts.ip = new Chart(
        document.getElementById("ipChart"),
        {
            type: "bar",
            data: {
                labels: [],
                datasets: [{
                    label: "Failed logins",
                    data: [],
                    backgroundColor: "#00bfff70",
                    hoverBackgroundColor: colors.blue,
                    borderRadius: 5
                }]
            },
            options: {
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,
                animation,
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: { precision: 0 },
                        grid: { color: colors.grid }
                    },
                    y: {
                        grid: { display: false }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        }
    );
}

/* UPDATE CHART DATA */

function updateCharts(stats, alerts) {
    if (!charts.activity) return;

const timeBuckets = new Map();

events.forEach(event => {
    const time = new Date(event.timestamp);

    if (Number.isNaN(time.getTime())) return;

    time.setSeconds(0, 0);

    const key = time.getTime();

    if (!timeBuckets.has(key)) {
        timeBuckets.set(key, {
            successful: 0,
            failed: 0
        });
    }

    const bucket = timeBuckets.get(key);

    if (event.status === "Success") {
        bucket.successful++;
    } else if (event.status === "Failed") {
        bucket.failed++;
    }
});

const now = new Date();
now.setSeconds(0, 0);

const recent = [];

for (let i = 29; i >= 0; i--) {
    const time = now.getTime() - i * 60000;

    recent.push([
        time,
        timeBuckets.get(time) || {
            successful: 0,
            failed: 0
        }
    ]);
}

charts.activity.data.labels = recent.map(([time]) =>
    new Date(time).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    })
);

charts.activity.data.datasets[0].data =
    recent.map(([, bucket]) => bucket.successful);

charts.activity.data.datasets[1].data =
    recent.map(([, bucket]) => bucket.failed);

charts.activity.update();

    charts.distribution.data.datasets[0].data = [
        stats.successful,
        stats.failed
    ];

    charts.distribution.update();

    charts.severity.data.datasets[0].data = [
        alerts.filter(alert => alert.severity === "High").length,
        alerts.filter(alert => alert.severity === "Medium").length
    ];

    charts.severity.update();

    const failedByIP = {};

    events.forEach(event => {
        if (event.status === "Failed") {
            failedByIP[event.ip_address] =
                (failedByIP[event.ip_address] || 0) + 1;
        }
    });

    const sortedIPs = Object.entries(failedByIP)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    charts.ip.data.labels = sortedIPs.map(entry => entry[0]);

    charts.ip.data.datasets[0].data =
        sortedIPs.map(entry => entry[1]);

    charts.ip.update();
}

/* REFRESH DASHBOARD */

async function refreshDashboard() {
    if (monitoringMode !== "simulation") return;
    const [stats, logs, alerts] = await Promise.all([
        request("/api/stats"),
        request("/api/logs"),
        request("/api/alerts")
    ]);
    if (monitoringMode !== "simulation") return;
    events = logs;

    animateNumber("total", stats.total);
    animateNumber("successful", stats.successful);
    animateNumber("failed", stats.failed);
    animateNumber("alert-count", stats.alerts);

    const rate = stats.total > 0
        ? Math.round(stats.successful / stats.total * 100)
        : 0;

    if (document.getElementById("success-rate")) {
        animateNumber("success-rate", rate, "%");
    }

    renderEvents();
    renderAlerts(alerts);
    updateCharts(stats, alerts);
}

/* EVENT TABLE */

function renderEvents() {
    const search = document.getElementById("search")
        .value.toLowerCase();

    const table = document.getElementById("event-table");

    table.replaceChildren();

    const filtered = events.filter(event =>
        Object.values(event).some(value =>
            String(value).toLowerCase().includes(search)
        )
    );

    document.getElementById("record-count").textContent =
        filtered.length.toLocaleString() + " records";

    if (filtered.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.className = "empty-state";
        cell.textContent = "No matching authentication events.";

        row.appendChild(cell);
        table.appendChild(row);
        return;
    }

    filtered.slice(0, 500).forEach(event => {
        const row = document.createElement("tr");

        const values = [
            event.timestamp.replace("T", " "),
            event.username,
            event.ip_address,
            event.status
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            if (index === 3) {
                const badge = document.createElement("span");

                badge.className = "status-badge " +
                    (value === "Success" ? "success" : "failed");

                badge.textContent = value;
                cell.appendChild(badge);
            } else {
                cell.textContent = value;
            }

            row.appendChild(cell);
        });

        table.appendChild(row);
    });

    if (filtered.length > 500) {
        document.getElementById("record-count").textContent =
            "Showing 500 of " + filtered.length.toLocaleString();
    }
}

/* THREAT ALERTS */

function renderAlerts(alerts) {
    const container = document.getElementById("alert-list");

    container.replaceChildren();

    if (alerts.length === 0) {
        const empty = document.createElement("div");

        empty.className = "empty-state";
        empty.textContent = "No suspicious activity detected.";

        container.appendChild(empty);
        return;
    }

    alerts.forEach(alert => {
        const card = document.createElement("div");

        card.className = "alert";

        if (alert.severity === "High") {
            card.classList.add("high");
        }

        const title = document.createElement("strong");

        title.textContent =
            alert.severity + " — " + alert.type;

        const details = document.createElement("p");

        details.textContent =
            alert.ip_address + " | " +
            alert.attempts +
            " failed attempts within five minutes";

        const recommendation = document.createElement("small");

        recommendation.textContent = alert.recommendation;

        card.append(title, details, recommendation);
        container.appendChild(card);
    });
}

/* GENERATE AND RESET */

async function performAction(url) {
    if (busy) return;

    busy = true;

    const generate = document.getElementById("generate");
    const reset = document.getElementById("reset");
    const message = document.getElementById("message");

    generate.disabled = true;
    reset.disabled = true;

    try {
        const result = await request(url, {
            method: "POST"
        });

        await refreshDashboard();

        message.textContent = result.message;
    } catch (error) {
        message.textContent = error.message;
        stopLiveSimulation();
    } finally {
        busy = false;
        generate.disabled = false;
        reset.disabled = false;
    }
}

/* AUTOMATIC SIMULATION */

function stopLiveSimulation() {
    clearInterval(liveTimer);
    liveTimer = null;

    document.getElementById("live-toggle").textContent =
        "Start Live Simulation";

    document.getElementById("live-status").textContent =
        "Automatic simulation paused";

    document.getElementById("live-indicator")
        .classList.remove("active");
}

function toggleLiveSimulation() {
    if (liveTimer !== null) {
        stopLiveSimulation();
        return;
    }

    document.getElementById("live-toggle").textContent =
        "Stop Live Simulation";

    document.getElementById("live-status").textContent =
        "Generating simulated events every 5 seconds";

    document.getElementById("live-indicator")
        .classList.add("active");

    liveTimer = setInterval(() => {
        performAction("/api/generate");
    }, 5000);

    performAction("/api/generate");
}

/* CSV EXPORT */

function exportReport() {
    if (events.length === 0) {
        document.getElementById("message").textContent =
            "No authentication records available to export.";

        return;
    }

    function escapeCSV(value) {
        let text = String(value);

        if (/^[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    }

    const rows = [
        ["Timestamp", "Username", "IP Address", "Status"],
        ...events.map(event => [
            event.timestamp,
            event.username,
            event.ip_address,
            event.status
        ])
    ];

    const csv = rows.map(row =>
        row.map(escapeCSV).join(",")
    ).join("\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    const exportNames = {
    real: "krypticity-windows-events.csv",
    simulation: "krypticity-simulated-events.csv",
    lab: "krypticity-test-lab-events.csv"
};

link.download = exportNames[monitoringMode];

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* BUTTON CONNECTIONS */

document.getElementById("generate")
    .addEventListener("click", () => {
        performAction("/api/generate");
    });

document.getElementById("reset")
    .addEventListener("click", () => {
        if (confirm("Clear all simulated security events?")) {
            stopLiveSimulation();
            performAction("/api/reset");
        }
    });

document.getElementById("live-toggle")
    .addEventListener("click", toggleLiveSimulation);

document.getElementById("export")
    .addEventListener("click", exportReport);

document.getElementById("search")
    .addEventListener("input", renderEvents);

/* START DASHBOARD */

initializeCharts();

refreshDashboard().catch(error => {
    document.getElementById("message").textContent =
        error.message;
});

/* REAL WINDOWS MONITORING */

let monitoringTimer = null;
let monitoringBusy = false;

async function refreshRealMonitoring() {
    if (monitoringBusy) return;
    monitoringBusy = true;

    try {
        const result = await request("/api/windows-logs");

        if (monitoringMode !== "real") return;
        
        document.getElementById("live-status").textContent =
            "Windows monitoring active";

        document.getElementById("live-indicator")
            .classList.add("active");

        events = result.logs;
        const alerts = result.alerts || [];

        const stats = {
            total: events.length,
            successful: events.filter(event => event.status === "Success").length,
            failed: events.filter(event => event.status === "Failed").length,
            alerts: alerts.length
        };

        animateNumber("total", stats.total);
        animateNumber("successful", stats.successful);
        animateNumber("failed", stats.failed);
        animateNumber("alert-count", stats.alerts);

        const rate = stats.total
            ? Math.round(stats.successful / stats.total * 100)
            : 0;

        if (document.getElementById("success-rate")) {
            animateNumber("success-rate", rate, "%");
        }

        renderEvents();
        renderAlerts(alerts);
        updateCharts(stats, alerts);

        document.getElementById("message").textContent =
            "Analyzing real Windows authentication activity.";

} catch (error) {
    if (monitoringMode !== "real") return;

    document.getElementById("live-status").textContent =
        "Windows monitoring unavailable";

    document.getElementById("live-indicator")
        .classList.remove("active");

    document.getElementById("message").textContent =
        error.message.includes("403")
            ? "Windows security log access requires authorization."
            : "Unable to retrieve Windows security events.";

} finally {
    monitoringBusy = false;
}
}
document.getElementById("monitor-mode")
    .addEventListener("change", async event => {

        monitoringMode = event.target.value;
        document.getElementById("message").textContent = "";
        events = [];

        const emptyStats = {
            total: 0,
            successful: 0,
            failed: 0,
            alerts: 0
        };

        animateNumber("total", 0);
        animateNumber("successful", 0);
        animateNumber("failed", 0);
        animateNumber("alert-count", 0);

        if (document.getElementById("success-rate")) {
            animateNumber("success-rate", 0, "%");
        }

        renderEvents();
        renderAlerts([]);
        updateCharts(emptyStats, []);

        stopLiveSimulation();
        clearInterval(monitoringTimer);

        const isReal = monitoringMode === "real";
        const isLab = monitoringMode === "lab";

        document.getElementById("test-lab").hidden = !isLab;
        document.getElementById("mode-description").textContent =
            isReal
                ? "Monitor and analyze Windows authentication activity."
                : "Monitor and analyze simulated authentication activity.";

        document.querySelector("footer").textContent =
            isReal
                ? "Krypticity V2.0 — Windows Security Monitoring"
                : "Krypticity V2.0 — All authentication events are synthetic.";

       // hide simulation controls during real monitoring cuz it makes more sense to not have them visible when real monitoring is active yes i know big brain move
        document.getElementById("generate").hidden = isReal || isLab;
        document.getElementById("reset").hidden = isReal || isLab;
        document.getElementById("live-toggle").hidden = isReal || isLab;

        document.getElementById("live-status").textContent =
            isReal
                ? "Connecting to Windows security logs..."
                : "Automatic simulation paused";

        document.getElementById("live-indicator")
            .classList.remove("active");

if (isReal) {
    await refreshRealMonitoring();

    if (monitoringMode === "real") {
        monitoringTimer = setInterval(
            refreshRealMonitoring, 5000
        );
    }
} else if (isLab) {
    document.getElementById("live-status").textContent =
        "Test Lab active";

    document.getElementById("mode-description").textContent =
        "Test authentication and threat detection in isolation.";

    document.querySelector("footer").textContent =
        "Krypticity V2.0 — Isolated Authentication Test Lab.";

    await refreshLab();
} else {
    await refreshDashboard();
}
});
/* TEST LAB */

async function refreshLab() {
    const result = await request("/api/lab/logs");

    if (monitoringMode !== "lab") return;

    events = result.logs;
    const alerts = result.alerts;

    const stats = {
        total: events.length,
        successful: events.filter(e => e.status === "Success").length,
        failed: events.filter(e => e.status === "Failed").length,
        alerts: alerts.length
    };

    animateNumber("total", stats.total);
    animateNumber("successful", stats.successful);
    animateNumber("failed", stats.failed);
    animateNumber("alert-count", stats.alerts);

    const rate = stats.total
        ? Math.round(stats.successful / stats.total * 100)
        : 0;

    animateNumber("success-rate", rate, "%");

    renderEvents();
    renderAlerts(alerts);
    updateCharts(stats, alerts);
}

async function labAttempt(outcome) {
    try {
        await request("/api/lab/attempt", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ outcome: outcome })
        });

        await refreshLab();
    } catch (error) {
        document.getElementById("message").textContent = error.message;
    }
}

document.getElementById("lab-success").addEventListener("click", () => {
    labAttempt("Success");
});

document.getElementById("lab-failed").addEventListener("click", () => {
    labAttempt("Failed");
});

document.getElementById("lab-reset").addEventListener("click", async () => {
    await request("/api/lab/reset", {
        method: "POST"
    });

    await refreshLab();
});