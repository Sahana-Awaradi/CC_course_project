import { useEffect, useState } from "react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";

import "./App.css";

const API_BASE = "http://localhost:5100/api";

const CHART_COLORS = {
  normal: "#39b98e",
  anomaly: "#e46a6a",
  high: "#e46a6a",
  medium: "#e8ae50",
  low: "#39b98e",
  cpu: "#7561ed",
  memory: "#36b99a"
};

function App() {
  const [dashboard, setDashboard] = useState(null);
  const [anomalies, setAnomalies] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    try {
      const [dashboardResponse, anomalyResponse] = await Promise.all([
        fetch(`${API_BASE}/dashboard`),
        fetch(`${API_BASE}/anomalies`)
      ]);

      if (!dashboardResponse.ok) {
        throw new Error("Could not retrieve dashboard data.");
      }

      if (!anomalyResponse.ok) {
        throw new Error("Could not retrieve anomaly results.");
      }

      const dashboardData = await dashboardResponse.json();
      const anomalyData = await anomalyResponse.json();

      setDashboard(dashboardData);
      setAnomalies(anomalyData);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();

    const interval = setInterval(loadDashboard, 15000);

    return () => clearInterval(interval);
  }, []);

  const pods = dashboard?.pods || [];
  const metrics = dashboard?.metrics || {};
  const warnings = dashboard?.warnings || [];

  const highRisk = warnings.filter(
    (item) => item.risk_level === "HIGH"
  ).length;

  const mediumRisk = warnings.filter(
    (item) => item.risk_level === "MEDIUM"
  ).length;

  const lowRisk = warnings.filter(
    (item) => item.risk_level === "LOW"
  ).length;

  const readyPods = pods.filter((pod) => pod.ready).length;

  const metricValues = pods.map(
    (pod) => metrics[pod.name] || {}
  );

  const cpuValues = metricValues
    .map((item) => item.cpuUsageCores)
    .filter((value) => Number.isFinite(value));

  const memoryValues = metricValues
    .map((item) => item.memoryUsageMB)
    .filter((value) => Number.isFinite(value));

  const averageCpu = cpuValues.length
    ? cpuValues.reduce((sum, value) => sum + value, 0) /
      cpuValues.length
    : null;

  const averageMemory = memoryValues.length
    ? memoryValues.reduce((sum, value) => sum + value, 0) /
      memoryValues.length
    : null;

  const recoveryItems =
    dashboard?.recovery?.recovery_recommendations || [];

  const recoveryRequired = recoveryItems.some(
    (item) => item.recommended_action === "RECOVERY_REQUIRED"
  );

  // Current CPU and memory readings by pod.
  const resourceChartData = pods.map((pod) => {
    const metric = metrics[pod.name] || {};

    return {
      pod: pod.name.slice(-5),
      cpu: Number.isFinite(metric.cpuUsageCores)
        ? Number(metric.cpuUsageCores.toFixed(4))
        : null,
      memory: Number.isFinite(metric.memoryUsageMB)
        ? Number(metric.memoryUsageMB.toFixed(2))
        : null
    };
  });

  // Latest historical risk distribution.
  const riskChartData = [
    { name: "High", value: highRisk },
    { name: "Medium", value: mediumRisk },
    { name: "Low", value: lowRisk }
  ].filter((item) => item.value > 0);

  // Historical anomaly distribution.
  const anomalyChartData = anomalies
    ? [
        {
          name: "Normal",
          value: anomalies.normalCount
        },
        {
          name: "Anomalies",
          value: anomalies.anomalyCount
        }
      ]
    : [];

  function formatCpu(value) {
    return value == null
      ? "Unavailable"
      : `${value.toFixed(3)} cores`;
  }

  function formatMemory(value) {
    return value == null
      ? "Unavailable"
      : `${value.toFixed(1)} MB`;
  }

  function formatTime(value) {
    if (!value) return "Not available";

    return new Date(value).toLocaleString();
  }

  const averageCpuPercentage =
    averageCpu == null
      ? null
      : Math.min(100, Math.max(0, averageCpu / 0.5 * 100));

  const averageMemoryPercentage =
    averageMemory == null
      ? null
      : Math.min(100, Math.max(0, averageMemory / 256 * 100));

  // Temporary chart diagnostics.
  console.log("RESOURCE CHART:", resourceChartData);
  console.log("ANOMALY CHART:", anomalyChartData);
  console.log("RISK CHART:", riskChartData);

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">K</div>

          <div>
            <h2>PredictiveOps</h2>
            <span>Recovery Platform</span>
          </div>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav>
          <a className="nav-item active" href="#overview">
            ▦ Dashboard
          </a>

          <a className="nav-item" href="#pods">
            ◫ Kubernetes Pods
          </a>

          <a className="nav-item" href="#monitoring">
            ◉ Monitoring
          </a>

          <a className="nav-item" href="#anomalies">
            ⌁ Anomaly Detection
          </a>

          <a className="nav-item" href="#alerts">
            ⚑ Early Warnings
          </a>

          <a className="nav-item" href="#recovery">
            ⟳ Recovery Engine
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-dot"></div>

          <span>API Connection</span>

          <small>
            {error ? "Connection issue" : "Monitoring dashboard"}
          </small>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        <header className="topbar">

          <div>
            <p className="breadcrumb">
              PredictiveOps / Overview
            </p>

            <h1>Kubernetes Monitoring Dashboard</h1>
          </div>

          <div className="topbar-right">
            <span className="environment">
              ● Development
            </span>

            <div className="avatar">K</div>
          </div>

        </header>

        {/* WELCOME SECTION */}
        <section className="welcome" id="overview">

          <div>
            <p className="eyebrow">
              INTELLIGENT INFRASTRUCTURE MONITORING
            </p>

            <h2>
              Predict failures. Recover proactively.
            </h2>

            <p>
              Monitor Kubernetes workloads, detect unusual behavior,
              and review proactive recovery recommendations.
            </p>
          </div>

          <div className="welcome-icon">☸</div>

        </section>

        {/* LOADING AND ERROR MESSAGES */}
        {loading && (
          <div className="preview-notice">
            Connecting to Kubernetes and Prometheus...
          </div>
        )}

        {error && (
          <div className="preview-notice">
            API connection error: {error}

            <button
              className="text-btn"
              onClick={loadDashboard}
              style={{ marginLeft: 12 }}
            >
              Retry
            </button>
          </div>
        )}

        {!error && dashboard && (
          <div className="preview-notice">
            Live Kubernetes and Prometheus data connected.

            Last updated: {formatTime(dashboard.generatedAt)}
          </div>
        )}

        {/* SUMMARY CARDS */}
        <section className="metrics-grid">

          <div className="metric-card">
            <div className="metric-heading">
              <span>Ready Pods</span>
              <span className="metric-icon purple">☸</span>
            </div>

            <h2>
              {dashboard ? `${readyPods} / ${pods.length}` : "—"}
            </h2>

            <p className="positive">
              Live Kubernetes status
            </p>
          </div>

          <div className="metric-card">
            <div className="metric-heading">
              <span>Average CPU</span>
              <span className="metric-icon orange">⌁</span>
            </div>

            <h2>
              {averageCpuPercentage == null
                ? "—"
                : `${averageCpuPercentage.toFixed(1)}%`}
            </h2>

            <p className="muted">
              Percentage of 0.5-core limit
            </p>
          </div>

          <div className="metric-card">
            <div className="metric-heading">
              <span>Average Memory</span>
              <span className="metric-icon blue">▣</span>
            </div>

            <h2>
              {averageMemory == null
                ? "—"
                : `${averageMemory.toFixed(1)} MB`}
            </h2>

            <p className="muted">
              Live Prometheus measurement
            </p>
          </div>

          <div className="metric-card">
            <div className="metric-heading">
              <span>Detected Anomalies</span>
              <span className="metric-icon red">⚠</span>
            </div>

            <h2>
              {anomalies ? anomalies.anomalyCount : "—"}
            </h2>

            <p className="warning">
              Historical ML experiment results
            </p>
          </div>

        </section>

        {/* RESOURCE UTILIZATION AND ANOMALY SUMMARY */}
        <section className="content-grid">

          <div className="panel" id="monitoring">

            <div className="panel-header">
              <div>
                <h3>Resource Utilization</h3>
                <p>Live Prometheus measurements</p>
              </div>

              <span className="period-label">Live data</span>
            </div>

            <div className="resource-item">

              <div className="resource-label">
                <span>Average CPU usage</span>

                <strong>
                  {averageCpuPercentage == null
                    ? "Unavailable"
                    : `${averageCpuPercentage.toFixed(1)}%`}
                </strong>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill cpu-fill"
                  style={{
                    width: `${averageCpuPercentage || 0}%`
                  }}
                ></div>
              </div>

            </div>

            <div className="resource-item">

              <div className="resource-label">
                <span>Average memory usage</span>

                <strong>
                  {averageMemoryPercentage == null
                    ? "Unavailable"
                    : `${averageMemoryPercentage.toFixed(1)}%`}
                </strong>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill memory-fill"
                  style={{
                    width: `${averageMemoryPercentage || 0}%`
                  }}
                ></div>
              </div>

            </div>

            <div className="resource-footer">
              <span>CPU limit: 0.5 cores per pod</span>
              <span>Memory limit: 256 MiB per pod</span>
            </div>

          </div>

          <div className="panel" id="anomalies">

            <div className="panel-header">
              <div>
                <h3>Anomaly Detection</h3>
                <p>Isolation Forest model results</p>
              </div>

              <span className="model-tag">ML Model</span>
            </div>

            <div className="anomaly-summary">

              <div className="anomaly-number">
                <strong>
                  {anomalies ? anomalies.normalCount : "—"}
                </strong>

                <span>Normal observations</span>
              </div>

              <div className="anomaly-number anomaly-highlight">
                <strong>
                  {anomalies ? anomalies.anomalyCount : "—"}
                </strong>

                <span>Anomalies detected</span>
              </div>

            </div>

            <div className="anomaly-bar">

              <div
                className="normal-bar"
                style={{
                  width:
                    anomalies && anomalies.totalObservations
                      ? `${anomalies.normalCount / anomalies.totalObservations * 100}%`
                      : "0%"
                }}
              ></div>

              <div className="abnormal-bar"></div>

            </div>

            <p className="panel-note">
              Historical experiment results, not live failure predictions.
            </p>

          </div>

        </section>

        {/* CHARTS SECTION */}
        <section className="content-grid">

          {/* CPU CHART */}
          <div className="panel">

            <div className="panel-header">
              <div>
                <h3>CPU Usage by Pod</h3>
                <p>Current Prometheus measurements in CPU cores</p>
              </div>

              <span className="model-tag">Live</span>
            </div>

            <div className="chart-container">

              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={resourceChartData}>

                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="pod" />

                  <YAxis />

                  <Tooltip />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="cpu"
                    name="CPU cores"
                    stroke={CHART_COLORS.cpu}
                    strokeWidth={3}
                    dot={{ r: 5 }}
                    activeDot={{ r: 7 }}
                    connectNulls={false}
                  />

                </LineChart>
              </ResponsiveContainer>

            </div>

          </div>

          {/* MEMORY CHART */}
          <div className="panel">

            <div className="panel-header">
              <div>
                <h3>Memory Usage by Pod</h3>
                <p>Current Prometheus measurements in MB</p>
              </div>

              <span className="model-tag">Live</span>
            </div>

            <div className="chart-container">

              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={resourceChartData}>

                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="pod" />

                  <YAxis />

                  <Tooltip />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="memory"
                    name="Memory MB"
                    stroke={CHART_COLORS.memory}
                    strokeWidth={3}
                    dot={{ r: 5 }}
                    activeDot={{ r: 7 }}
                    connectNulls={false}
                  />

                </LineChart>
              </ResponsiveContainer>

            </div>

          </div>

          {/* ANOMALY PIE CHART */}
          <div className="panel">

            <div className="panel-header">
              <div>
                <h3>Anomaly Distribution</h3>
                <p>Historical ML experiment results</p>
              </div>
            </div>

            <div className="chart-container">

              <ResponsiveContainer width="100%" height={260}>
                <PieChart>

                  <Pie
                    data={anomalyChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >

                    <Cell fill={CHART_COLORS.normal} />
                    <Cell fill={CHART_COLORS.anomaly} />

                  </Pie>

                  <Tooltip />
                  <Legend />

                </PieChart>
              </ResponsiveContainer>

            </div>

          </div>

          {/* RISK PIE CHART */}
          <div className="panel">

            <div className="panel-header">
              <div>
                <h3>Early Warning Distribution</h3>
                <p>Latest historical risk observation per pod</p>
              </div>
            </div>

            <div className="chart-container">

              <ResponsiveContainer width="100%" height={260}>
                <PieChart>

                  <Pie
                    data={riskChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >

                    {riskChartData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.name === "High"
                            ? CHART_COLORS.high
                            : entry.name === "Medium"
                              ? CHART_COLORS.medium
                              : CHART_COLORS.low
                        }
                      />
                    ))}

                  </Pie>

                  <Tooltip />
                  <Legend />

                </PieChart>
              </ResponsiveContainer>

            </div>

          </div>

        </section>

        {/* POD STATUS TABLE */}
        <section className="panel pod-panel" id="pods">

          <div className="panel-header">
            <div>
              <h3>Kubernetes Pod Status</h3>
              <p>
                Namespace: {dashboard?.namespace || "Loading..."}
              </p>
            </div>

            <span className="status-pill success">
              {readyPods} / {pods.length} Ready
            </span>
          </div>

          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>Pod Name</th>
                  <th>Status</th>
                  <th>Readiness</th>
                  <th>CPU Usage</th>
                  <th>Memory</th>
                  <th>Restarts</th>
                </tr>
              </thead>

              <tbody>

                {pods.map((pod) => {
                  const metric = metrics[pod.name] || {};

                  return (
                    <tr key={pod.name}>

                      <td className="pod-name">
                        {pod.name}
                      </td>

                      <td>
                        <span
                          className={`status-pill ${
                            pod.phase === "Running"
                              ? "success"
                              : "risk-pill high"
                          }`}
                        >
                          {pod.phase}
                        </span>
                      </td>

                      <td>
                        {pod.ready ? "Ready" : "Not Ready"}
                      </td>

                      <td>
                        {formatCpu(metric.cpuUsageCores)}
                      </td>

                      <td>
                        {formatMemory(metric.memoryUsageMB)}
                      </td>

                      <td>{pod.restartCount}</td>

                    </tr>
                  );
                })}

                {dashboard && pods.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      No application pods found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

        {/* EARLY WARNINGS AND RECOVERY */}
        <section className="bottom-grid">

          <div className="panel" id="alerts">

            <div className="panel-header">
              <div>
                <h3>Early Warning Alerts</h3>
                <p>Latest historical risk observation per pod</p>
              </div>
            </div>

            <div className="alert-row">

              <span className="alert-indicator high"></span>

              <div>
                <strong>High Risk</strong>
                <p>Latest observations</p>
              </div>

              <b>{highRisk}</b>

            </div>

            <div className="alert-row">

              <span className="alert-indicator medium"></span>

              <div>
                <strong>Medium Risk</strong>
                <p>Latest observations</p>
              </div>

              <b>{mediumRisk}</b>

            </div>

            <div className="alert-row">

              <span className="alert-indicator low"></span>

              <div>
                <strong>Low Risk</strong>
                <p>Latest observations</p>
              </div>

              <b>{lowRisk}</b>

            </div>

          </div>

          <div className="panel" id="recovery">

            <div className="panel-header">
              <div>
                <h3>Recovery Engine</h3>
                <p>Latest recovery report</p>
              </div>

              <span className="model-tag">
                {dashboard?.recovery?.execution_mode || "Not available"}
              </span>
            </div>

            <div className="recovery-status">

              <div className="recovery-check">
                {recoveryRequired ? "!" : "✓"}
              </div>

              <div>
                <strong>
                  {recoveryRequired
                    ? "Recovery Recommended"
                    : "No Recovery Required"}
                </strong>

                <p>
                  {dashboard?.recovery?.recovery_result ||
                    "No recovery report available."}
                </p>
              </div>

            </div>

            <div className="recovery-detail">
              <span>Execution mode</span>

              <strong>
                {dashboard?.recovery?.execution_mode || "Unknown"}
              </strong>
            </div>

            <div className="recovery-detail">
              <span>Recovery result</span>

              <strong>
                {dashboard?.recovery?.recovery_result || "Unknown"}
              </strong>
            </div>

            <p className="panel-note">
              This dashboard displays recovery recommendations.
              It does not initiate recovery actions.
            </p>

          </div>

        </section>

        {/* FOOTER */}
        <footer>
          Predictive Failure Detection and Proactive Recovery in Kubernetes

          <span>Live API Integration</span>
        </footer>

      </main>
    </div>
  );
}

export default App;