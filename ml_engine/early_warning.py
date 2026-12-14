
import pandas as pd
import joblib

from pathlib import Path

# Project paths
BASE_DIR = Path(__file__).resolve().parent.parent

DATA_FILE = BASE_DIR / "dataset" / "engineered_features.csv"
MODEL_FILE = BASE_DIR / "ml_engine" / "improved_anomaly_model.pkl"
OUTPUT_FILE = BASE_DIR / "dataset" / "early_warning_results.csv"

# Load monitoring dataset
print("Loading monitoring data...")
df = pd.read_csv(DATA_FILE)

# Load trained anomaly detection model
print("Loading trained anomaly detection model...")
model = joblib.load(MODEL_FILE)

# Machine learning features
features = [
    "cpu_usage_cores",
    "memory_usage_mb",
    "pod_ready",
    "cpu_change",
    "memory_change_mb",
    "cpu_rolling_mean",
    "memory_rolling_mean_mb"
]

# Prepare input features
X = df[features].copy()

# Predict anomalies
print("Detecting anomalies...")

df["anomaly_prediction"] = model.predict(X)
df["anomaly_score"] = model.decision_function(X)

# Convert predictions into readable labels
df["anomaly_status"] = df["anomaly_prediction"].map({
    1: "Normal",
    -1: "Anomaly"
})

# Assess risk for each observation
def assess_risk(row):

    risk_points = 0

    # Pod readiness check
    if row["pod_ready"] == 0:
        risk_points += 60

    # High CPU usage check
    if row["cpu_usage_cores"] >= 0.45:
        risk_points += 25

    # High memory usage check
    if row["memory_usage_mb"] >= 220:
        risk_points += 20

    # Machine learning anomaly detection
    if row["anomaly_prediction"] == -1:
        risk_points += 15

    # Assign risk level
    if risk_points >= 60:
        return "HIGH", risk_points

    elif risk_points >= 25:
        return "MEDIUM", risk_points

    else:
        return "LOW", risk_points


# Calculate risk levels
print("Assessing failure risk...")

results = df.apply(assess_risk, axis=1)

df["risk_level"] = [result[0] for result in results]
df["risk_score"] = [result[1] for result in results]

# Save results
OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
df.to_csv(OUTPUT_FILE, index=False)

# Display results
print("\nEarly warning assessment completed!")

print("\nTotal observations:", len(df))

print("\nRisk distribution:")
print(df["risk_level"].value_counts())

print("\nRisk distribution by source:")
print(pd.crosstab(df["source"], df["risk_level"]))

print("\nHighest-risk observations:")

print(
    df.nlargest(10, "risk_score")[
        [
            "timestamp",
            "pod",
            "source",
            "cpu_usage_cores",
            "memory_usage_mb",
            "pod_ready",
            "anomaly_status",
            "risk_level",
            "risk_score"
        ]
    ].to_string(index=False)
)

print("\nResults saved successfully:")
print(OUTPUT_FILE)
