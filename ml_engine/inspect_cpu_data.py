
import pandas as pd
from pathlib import Path

dataset_dir = Path(__file__).resolve().parent.parent / "dataset"

files = [
    "monitoring_data.csv",
    "failure_experiment.csv",
    "cpu_stress_experiment.csv"
]

for filename in files:
    path = dataset_dir / filename

    print(f"\n========== {filename} ==========")

    if not path.exists():
        print("File not found")
        continue

    df = pd.read_csv(path)

    highest_cpu = df.nlargest(10, "cpu_usage_cores")

    print(
        highest_cpu[
            ["timestamp", "pod", "cpu_usage_cores", "memory_usage_bytes", "pod_ready"]
        ].to_string(index=False)
    )
