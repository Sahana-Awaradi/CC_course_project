
import csv
import json
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

PROMETHEUS_URL = "http://localhost:9090/api/v1/query_range"

STEP = 30
DURATION = 30 * 60

QUERIES = {
    "cpu_usage_cores": '''
        sum by (pod) (
            rate(container_cpu_usage_seconds_total{
                namespace="predictive-recovery",
                container="predictive-container"
            }[5m])
        )
    ''',
    "memory_usage_bytes": '''
        sum by (pod) (
            container_memory_working_set_bytes{
                namespace="predictive-recovery",
                container="predictive-container"
            }
        )
    ''',
    "pod_ready": '''
        kube_pod_status_ready{
            namespace="predictive-recovery",
            condition="true"
        }
    '''
}


def collect_metric(query, start_time, end_time):
    params = {
        "query": query,
        "start": start_time,
        "end": end_time,
        "step": f"{STEP}s"
    }

    url = PROMETHEUS_URL + "?" + urlencode(params)

    with urlopen(url, timeout=30) as response:
        result = json.loads(response.read().decode("utf-8"))

    if result["status"] != "success":
        raise RuntimeError("Prometheus query failed")

    return result["data"]["result"]


def main():
    end_time = int(time.time())
    start_time = end_time - DURATION

    records = {}

    for metric_name, query in QUERIES.items():
        print(f"Collecting {metric_name}...")

        results = collect_metric(query, start_time, end_time)

        for series in results:
            pod = series["metric"].get("pod")

            if not pod or not pod.startswith("predictive-app-"):
                continue

            for timestamp, value in series["values"]:
                timestamp = int(float(timestamp))
                key = (timestamp, pod)

                if key not in records:
                    records[key] = {
                        "timestamp": timestamp,
                        "pod": pod,
                        "cpu_usage_cores": "",
                        "memory_usage_bytes": "",
                        "pod_ready": ""
                    }

                records[key][metric_name] = float(value)

    output_dir = Path(__file__).resolve().parent.parent / "dataset"
    output_dir.mkdir(parents=True, exist_ok=True)

    output_file = output_dir / "monitoring_data.csv"

    columns = [
        "timestamp",
        "pod",
        "cpu_usage_cores",
        "memory_usage_bytes",
        "pod_ready"
    ]

    with output_file.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=columns)
        writer.writeheader()

        sorted_records = sorted(
            records.values(),
            key=lambda item: (item["timestamp"], item["pod"])
        )

        writer.writerows(sorted_records)

    print("\nData collection completed!")
    print(f"Total records: {len(records)}")
    print(f"CSV saved to: {output_file}")


if __name__ == "__main__":
    main()
