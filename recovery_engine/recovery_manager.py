
import json
import subprocess
from pathlib import Path
from datetime import datetime, timezone

BASE_DIR = Path(__file__).resolve().parent.parent

INPUT_FILE = BASE_DIR / "dataset" / "early_warning_results.csv"
REPORT_DIR = BASE_DIR / "reports"
REPORT_FILE = REPORT_DIR / "recovery_report.json"

NAMESPACE = "predictive-recovery"
DEPLOYMENT = "predictive-app"

# Keep False for the first test.
# Change to True only after reviewing the recommendations.
ENABLE_AUTOMATIC_RECOVERY = False


def run_kubectl(arguments):
    result = subprocess.run(
        ["kubectl"] + arguments,
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip())

    return result.stdout


def main():

    print("Starting Kubernetes recovery manager...")

    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    # Read latest risk observations.
    import pandas as pd

    df = pd.read_csv(INPUT_FILE)
    df = df.sort_values("timestamp")

    latest = (
        df.groupby("pod", as_index=False)
        .tail(1)
        .copy()
    )

    print("\nChecking Kubernetes pods...")

    pods_data = json.loads(
        run_kubectl([
            "get", "pods",
            "-n", NAMESPACE,
            "-o", "json"
        ])
    )

    pod_status = {}

    for pod in pods_data["items"]:

        name = pod["metadata"]["name"]
        phase = pod["status"].get("phase", "Unknown")

        ready = any(
            condition.get("type") == "Ready"
            and condition.get("status") == "True"
            for condition in pod["status"].get("conditions", [])
        )

        pod_status[name] = {
            "phase": phase,
            "ready": ready
        }

    recommendations = []
    recovery_required = False

    print("\nGenerating recovery recommendations...")

    for _, row in latest.iterrows():

        pod_name = row["pod"]
        risk = row["risk_level"]

        status = pod_status.get(
            pod_name,
            {"phase": "Not Found", "ready": False}
        )

        if not status["ready"] or risk == "HIGH":

            action = "RECOVERY_REQUIRED"
            recovery_required = True

        elif risk == "MEDIUM":

            action = "INCREASE_MONITORING"

        else:

            action = "NO_ACTION"

        recommendations.append({
            "pod": pod_name,
            "risk_level": risk,
            "risk_score": int(row["risk_score"]),
            "kubernetes_phase": status["phase"],
            "kubernetes_ready": status["ready"],
            "recommended_action": action
        })

    recovery_result = "NOT_REQUIRED"

    if recovery_required:

        if ENABLE_AUTOMATIC_RECOVERY:

            print("\nRecovery approved. Restarting deployment...")

            run_kubectl([
                "rollout", "restart",
                f"deployment/{DEPLOYMENT}",
                "-n", NAMESPACE
            ])

            run_kubectl([
                "rollout", "status",
                f"deployment/{DEPLOYMENT}",
                "-n", NAMESPACE,
                "--timeout=180s"
            ])

            recovery_result = "ROLLOUT_COMPLETED"

        else:

            recovery_result = "APPROVAL_REQUIRED"

            print(
                "\nRecovery is recommended, "
                "but automatic execution is disabled."
            )

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "namespace": NAMESPACE,
        "deployment": DEPLOYMENT,
        "execution_mode": (
            "AUTOMATIC"
            if ENABLE_AUTOMATIC_RECOVERY
            else "SIMULATION_ONLY"
        ),
        "recovery_result": recovery_result,
        "total_pods_checked": len(recommendations),
        "recovery_recommendations": recommendations
    }

    with REPORT_FILE.open("w", encoding="utf-8") as file:
        json.dump(report, file, indent=4)

    print("\nRecovery assessment completed!")

    for item in recommendations:

        print(
            item["pod"],
            "| Risk:", item["risk_level"],
            "| Ready:", item["kubernetes_ready"],
            "| Action:", item["recommended_action"]
        )

    print("\nRecovery result:", recovery_result)
    print("Report saved:", REPORT_FILE)


if __name__ == "__main__":
    main()
