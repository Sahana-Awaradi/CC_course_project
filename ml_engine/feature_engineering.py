
import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
INPUT_FILE = BASE_DIR / "dataset" / "combined_monitoring_data.csv"
OUTPUT_FILE = BASE_DIR / "dataset" / "engineered_features.csv"

print("Loading combined dataset...")

df = pd.read_csv(INPUT_FILE)

df["memory_usage_mb"] = df["memory_usage_bytes"] / (1024 * 1024)

# Sort observations for each pod and source.
df = df.sort_values(
    ["source", "pod", "timestamp"]
).reset_index(drop=True)

# Calculate changes within each pod and experiment.
groups = df.groupby(["source", "pod"], sort=False)

df["cpu_change"] = groups["cpu_usage_cores"].diff().fillna(0)
df["memory_change_mb"] = groups["memory_usage_mb"].diff().fillna(0)

df["cpu_rolling_mean"] = groups["cpu_usage_cores"].transform(
    lambda values: values.rolling(window=5, min_periods=1).mean()
)

df["memory_rolling_mean_mb"] = groups["memory_usage_mb"].transform(
    lambda values: values.rolling(window=5, min_periods=1).mean()
)

df.to_csv(OUTPUT_FILE, index=False)

print("\nFeature engineering completed!")
print("Total records:", len(df))
print("Total columns:", len(df.columns))
print("\nAvailable columns:")
print(df.columns.tolist())
print("\nSaved to:", OUTPUT_FILE)
