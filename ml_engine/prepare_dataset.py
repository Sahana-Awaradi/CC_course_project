
import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "dataset"

FILES = {
    "normal_baseline.csv": "normal",
    "cpu_stress_experiment.csv": "cpu_stress",
    "failure_experiment.csv": "failure_experiment"
}

required_columns = [
    "timestamp",
    "pod",
    "cpu_usage_cores",
    "memory_usage_bytes",
    "pod_ready"
]

datasets = []

for filename, source_label in FILES.items():
    file_path = DATASET_DIR / filename

    print(f"Loading {filename}...")

    df = pd.read_csv(file_path)

    missing = [col for col in required_columns if col not in df.columns]
    if missing:
        raise ValueError(f"{filename} is missing columns: {missing}")

    df = df[required_columns].copy()
    df["source"] = source_label

    datasets.append(df)

combined = pd.concat(datasets, ignore_index=True)

# Remove exact duplicate observations within the same source.
combined = combined.drop_duplicates(
    subset=required_columns + ["source"]
)

combined = combined.sort_values(
    by=["timestamp", "pod", "source"]
).reset_index(drop=True)

output_path = DATASET_DIR / "combined_monitoring_data.csv"
combined.to_csv(output_path, index=False)

print("\nDataset preparation completed!")
print("Total records:", len(combined))
print("\nRecords by source:")
print(combined["source"].value_counts())

print("\nReadiness distribution:")
print(combined.groupby("source")["pod_ready"].value_counts())

print("\nSaved to:", output_path)
