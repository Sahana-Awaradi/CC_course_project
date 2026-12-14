
import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
RESULT_FILE = BASE_DIR / "dataset" / "improved_anomaly_results.csv"

print("Loading model results...")

df = pd.read_csv(RESULT_FILE)

print("\n1. Overall anomaly distribution")
print(df["anomaly_status"].value_counts())

print("\n2. Anomalies by source")
print(
    pd.crosstab(
        df["source"],
        df["anomaly_status"]
    )
)

print("\n3. Average anomaly score by source")
print(
    df.groupby("source")["anomaly_score"]
    .agg(["mean", "min", "max", "std"])
)

print("\n4. Readiness distribution by source")
print(
    pd.crosstab(
        df["source"],
        df["pod_ready"]
    )
)

print("\n5. Highest-risk observations")
print(
    df.nsmallest(10, "anomaly_score")[
        [
            "timestamp",
            "pod",
            "source",
            "cpu_usage_cores",
            "memory_usage_mb",
            "pod_ready",
            "anomaly_score",
            "anomaly_status"
        ]
    ].to_string(index=False)
)
