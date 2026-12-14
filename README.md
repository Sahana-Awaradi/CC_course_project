# Predictive Failure Detection and Proactive Recovery in Kubernetes

## Project Overview

Predictive Failure Detection and Proactive Recovery in Kubernetes is a machine learning-based monitoring and early-warning system designed to identify unusual behaviour in Kubernetes applications and recommend appropriate recovery actions.

The project monitors important application and Kubernetes metrics such as CPU utilization, memory consumption, and pod readiness. It uses the Isolation Forest algorithm to detect anomalous behaviour and a rule-based risk assessment system to classify the observed conditions as LOW, MEDIUM, or HIGH risk.

A centralized React dashboard displays monitoring information, anomaly results, risk alerts, and recovery recommendations.

## Problem Statement

Applications deployed in Kubernetes may experience problems such as:

- High CPU utilization.
- Increasing memory consumption.
- Unhealthy or unavailable pods.
- Unexpected application failures.
- Container restarts and service interruptions.

Traditional monitoring systems help administrators observe these problems, but identifying unusual behaviour and deciding appropriate recovery actions can require manual investigation.

The objective of this project is to develop a monitoring and early-warning system that analyzes Kubernetes resource metrics, detects unusual patterns, assesses risk, and recommends proactive recovery actions.

## Proposed Solution

The proposed system integrates Kubernetes monitoring, machine learning-based anomaly detection, risk assessment, recovery recommendations, and dashboard visualization.

The solution follows these stages:

1. Deploy an application inside a Kubernetes cluster.
2. Collect CPU, memory, and pod readiness metrics using Prometheus.
3. Process monitoring data using Python.
4. Apply Isolation Forest to identify anomalous observations.
5. Calculate risk scores using machine learning results and predefined conditions.
6. Generate recovery recommendations.
7. Display monitoring and analysis results through a React dashboard.

## System Architecture

```text
       Kubernetes Cluster
               |
       Application Pods
               |
          Prometheus
               |
       Monitoring Metrics
               |
       Python Data Collector
               |
       Feature Engineering
               |
       Isolation Forest Model
               |
        Risk Assessment
               |
        Recovery Engine
               |
        Dashboard API
               |
        React Dashboard
               |
       Monitoring and Alerts
```

## Technologies Used

| Technology | Purpose |
|---|---|
| Kubernetes | Container orchestration |
| Kind | Local Kubernetes cluster |
| Docker | Container image creation |
| Prometheus | Metrics collection |
| Grafana | Monitoring visualization |
| Python | Data processing and ML |
| Scikit-learn | Machine learning |
| Isolation Forest | Anomaly detection |
| Pandas and NumPy | Dataset processing |
| Node.js and Express | Backend API |
| React | Frontend dashboard |
| Recharts | Dashboard charts |
| Git and GitHub | Version control |

## Machine Learning Model

The project uses the **Isolation Forest** algorithm from Scikit-learn.

Isolation Forest is an unsupervised machine learning algorithm used to identify unusual observations in a dataset.

### Input Features

- CPU usage
- Memory usage
- Pod readiness
- CPU change
- Memory change
- CPU rolling mean
- Memory rolling mean

### Model Configuration

- Algorithm: Isolation Forest
- Number of estimators: 200
- Contamination: 0.05
- Random state: 42

### Model Output

| Prediction | Meaning |
|---|---|
| 1 | Normal observation |
| -1 | Anomalous observation |

The trained model is saved as:

`ml_engine/improved_anomaly_model.pkl`

**Note:** This implementation performs anomaly detection and rule-based risk assessment. It does not yet provide a validated prediction of the exact time or probability of a future failure.

## Risk Assessment

The system calculates a risk score using predefined conditions.

| Condition | Risk Score |
|---|---:|
| Pod is not Ready | +60 |
| CPU usage is at least 0.45 cores | +25 |
| Memory usage is at least 220 MB | +20 |
| ML model detects an anomaly | +15 |

### Risk Classification

| Risk Score | Risk Level |
|---|---|
| 0–24 | LOW |
| 25–59 | MEDIUM |
| 60 and above | HIGH |

## Recovery Mechanism

The recovery engine checks the latest historical risk assessment and current Kubernetes pod readiness.

| Condition | Recommended Action |
|---|---|
| Pod is not Ready | Recovery recommended |
| HIGH risk | Recovery recommended |
| MEDIUM risk | Increase monitoring |
| LOW risk and pod Ready | No action |

The recovery engine supports Kubernetes rollout restart functionality.

For safety, automatic recovery is currently disabled and the engine operates in simulation/recommendation mode.

Kubernetes liveness probes independently provide container self-healing when an application becomes unhealthy.

## Project Structure

```text
KubernetesPredictiveRecovery/
│
├── backend/
│   ├── dashboard-api/
│   └── k8s-demo/
│
├── dataset/
│   ├── monitoring_data.csv
│   ├── normal_baseline.csv
│   ├── cpu_stress_experiment.csv
│   ├── failure_experiment.csv
│   ├── combined_monitoring_data.csv
│   ├── engineered_features.csv
│   ├── improved_anomaly_results.csv
│   └── early_warning_results.csv
│
├── frontend/
│   └── src/
│       ├── App.jsx
│       └── App.css
│
├── kubernetes/
│   ├── deployment.yaml
│   └── service.yaml
│
├── ml_engine/
│   ├── data_collector.py
│   ├── feature_engineering.py
│   ├── prepare_dataset.py
│   ├── train_improved_model.py
│   ├── evaluate_model.py
│   ├── early_warning.py
│   └── improved_anomaly_model.pkl
│
├── recovery_engine/
│   └── recovery_manager.py
│
├── reports/
│   ├── anomaly_detection.png
│   └── recovery_report.json
│
└── README.md
```

## Implementation Steps

### Step 1: Create Kubernetes Cluster

Create a local Kubernetes cluster using Kind and verify node readiness.

### Step 2: Deploy Application

Build the Node.js application Docker image and deploy three replicas using Kubernetes Deployment and Service configurations.

### Step 3: Configure Monitoring

Install Prometheus and Grafana to collect and visualize Kubernetes monitoring metrics.

### Step 4: Collect Monitoring Data

Use the Python data collector to retrieve CPU, memory, and readiness metrics from Prometheus and save them as CSV files.

### Step 5: Prepare Dataset

Combine experimental datasets and perform feature engineering to prepare the machine learning input.

### Step 6: Train Machine Learning Model

Train the Isolation Forest model and save the trained model for later analysis.

### Step 7: Generate Early Warnings

Use anomaly detection results and risk rules to classify observations into LOW, MEDIUM, and HIGH risk.

### Step 8: Generate Recovery Recommendations

Check current pod readiness and historical risk information to recommend appropriate recovery actions.

### Step 9: Visualize Results

Use the Express dashboard API and React frontend to display monitoring metrics, risk alerts, anomalies, and recovery information.

## Experimental Results

The current prototype produced the following results:

| Metric | Result |
|---|---:|
| Combined monitoring observations | 549 |
| Normal observations | 521 |
| Anomaly observations | 28 |
| HIGH-risk observations | 1 |
| MEDIUM-risk observations | 55 |
| LOW-risk observations | 493 |
| Application replicas | 3 |

The application pods were Ready in
