
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import joblib

from pathlib import Path
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer

# Project paths
BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "dataset" / "monitoring_data.csv"
MODEL_PATH = BASE_DIR / "ml_engine" / "anomaly_model.pkl"
OUTPUT_PATH = BASE_DIR / "dataset" / "anomaly_results.csv"
GRAPH_PATH = BASE_DIR / "reports" / "anomaly_detection.png"

# Load dataset
print("Loading monitoring dataset...")

df = pd.read_csv(DATASET_PATH)

# Select ML features
features = [
    "cpu_usage_cores",
    "memory_usage_bytes",
    "pod_ready"
]

X = df[features].copy()

# Convert memory bytes to MiB
X["memory_usage_bytes"] = X["memory_usage_bytes"] / (1024 * 1024)

# Handle missing and invalid values
X = X.replace([np.inf, -np.inf], np.nan)

# Build ML pipeline
model = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
    ("detector", IsolationForest(
        n_estimators=100,
        contamination=0.05,
        random_state=42
    ))
])

# Train model
print("Training Isolation Forest model...")

model.fit(X)

# Predict anomalies
predictions = model.predict(X)
anomaly_scores = model.decision_function(X)

df["anomaly_prediction"] = predictions
df["anomaly_score"] = anomaly_scores
df["anomaly_status"] = np.where(
    predictions == -1,
    "Anomaly",
    "Normal"
)

# Save trained model
joblib.dump(model, MODEL_PATH)

# Save predictions
df.to_csv(OUTPUT_PATH, index=False)

# Display results
normal_count = int((predictions == 1).sum())
anomaly_count = int((predictions == -1).sum())

print("\nTraining completed successfully!")
print("Total records:", len(df))
print("Normal records:", normal_count)
print("Anomalies detected:", anomaly_count)
print("Model saved:", MODEL_PATH)
print("Results saved:", OUTPUT_PATH)

# Create corrected graph
GRAPH_PATH.parent.mkdir(parents=True, exist_ok=True)

normal_mask = predictions == 1
anomaly_mask = predictions == -1

plt.figure(figsize=(10, 5))

plt.scatter(
    np.where(normal_mask)[0],
    df.loc[normal_mask, "cpu_usage_cores"],
    color="blue",
    label="Normal",
    s=25
)

plt.scatter(
    np.where(anomaly_mask)[0],
    df.loc[anomaly_mask, "cpu_usage_cores"],
    color="red",
    label="Anomaly",
    s=35
)

plt.xlabel("Record Number")
plt.ylabel("CPU Usage (cores)")
plt.title("Kubernetes CPU Anomaly Detection")
plt.legend()
plt.tight_layout()

plt.savefig(GRAPH_PATH)
plt.close()

print("Graph saved:", GRAPH_PATH)
