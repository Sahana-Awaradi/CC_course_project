
import pandas as pd
import numpy as np
import joblib

from pathlib import Path
from sklearn.ensemble import IsolationForest
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_FILE = BASE_DIR / "dataset" / "engineered_features.csv"
MODEL_FILE = BASE_DIR / "ml_engine" / "improved_anomaly_model.pkl"
RESULT_FILE = BASE_DIR / "dataset" / "improved_anomaly_results.csv"

print("Loading engineered dataset...")

df = pd.read_csv(DATA_FILE)

features = [
    "cpu_usage_cores",
    "memory_usage_mb",
    "pod_ready",
    "cpu_change",
    "memory_change_mb",
    "cpu_rolling_mean",
    "memory_rolling_mean_mb"
]

X = df[features].replace([np.inf, -np.inf], np.nan)

model = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
    ("detector", IsolationForest(
        n_estimators=200,
        contamination=0.05,
        random_state=42
    ))
])

print("Training improved Isolation Forest model...")

model.fit(X)

predictions = model.predict(X)
scores = model.decision_function(X)

df["anomaly_prediction"] = predictions
df["anomaly_score"] = scores
df["anomaly_status"] = np.where(
    predictions == -1,
    "Anomaly",
    "Normal"
)

joblib.dump(model, MODEL_FILE)
df.to_csv(RESULT_FILE, index=False)

print("\nModel training completed!")
print("Total observations:", len(df))
print("Normal observations:", int((predictions == 1).sum()))
print("Anomalies detected:", int((predictions == -1).sum()))

print("\nAnomalies by source:")
print(
    df[df["anomaly_prediction"] == -1]
    ["source"]
    .value_counts()
)

print("\nModel saved:", MODEL_FILE)
print("Results saved:", RESULT_FILE)
