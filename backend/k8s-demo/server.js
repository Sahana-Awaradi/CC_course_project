
const express = require("express");

const app = express();
const PORT = 4000;

app.use(express.json());

let requestCount = 0;
let simulatedFailure = false;

app.get("/", (req, res) => {
    requestCount++;
    res.json({
        project: "Predictive Failure Detection and Proactive Recovery",
        application: "Kubernetes Test Application",
        status: "Running",
        requests: requestCount
    });
});

app.get("/health", (req, res) => {
    if (simulatedFailure) {
        return res.status(500).json({ status: "Unhealthy" });
    }
    res.json({ status: "Healthy" });
});

app.get("/ready", (req, res) => {
    if (simulatedFailure) {
        return res.status(503).json({ status: "Not Ready" });
    }
    res.json({ status: "Ready" });
});

app.post("/failure/on", (req, res) => {
    simulatedFailure = true;
    res.json({ message: "Failure simulation enabled" });
});

app.post("/failure/off", (req, res) => {
    simulatedFailure = false;
    res.json({ message: "Application restored" });
});

app.get("/app-metrics", (req, res) => {
    res.json({
        requestCount,
        simulatedFailure,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage()
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Application running on port ${PORT}`);
});
