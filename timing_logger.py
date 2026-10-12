import time
import json
import sys
from datetime import datetime
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
if hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

LOG_DIR = Path("./timing_logs")
LOG_DIR.mkdir(exist_ok=True)

class PipelineTimer:
    """
    Tracks timing for every step in the SQL generation pipeline.
    Usage:
        timer = PipelineTimer(question="show all customers")
        timer.start("alias_normalise")
        ... do work ...
        timer.end("alias_normalise")
        timer.save()
    """

    def __init__(self, question: str):
        self.question = question
        self.session_id = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
        self.steps = []
        self._active = {}
        self.pipeline_start = time.perf_counter()

    def start(self, step_name: str):
        self._active[step_name] = time.perf_counter()
        print(f"[TIMER] ▶ START  {step_name}")

    def end(self, step_name: str, extra: dict = None):
        if step_name not in self._active:
            return
        elapsed_ms = (time.perf_counter() - self._active.pop(step_name)) * 1000
        entry = {
            "step": step_name,
            "duration_ms": round(elapsed_ms, 2),
            "extra": extra or {}
        }
        self.steps.append(entry)
        print(f"[TIMER] ■ END    {step_name}: {elapsed_ms:.0f}ms")
        return elapsed_ms

    def total_ms(self):
        return round((time.perf_counter() - self.pipeline_start) * 1000, 2)

    def report(self) -> dict:
        total = self.total_ms()
        report = {
            "question": self.question,
            "session_id": self.session_id,
            "total_pipeline_ms": total,
            "steps": self.steps,
            "slowest_step": max(self.steps, key=lambda x: x["duration_ms"])["step"] if self.steps else None,
        }
        return report

    def save(self):
        report = self.report()
        log_path = LOG_DIR / f"{self.session_id}.json"
        log_path.write_text(json.dumps(report, indent=2))
        
        # Print summary table to console
        print("\n" + "="*55)
        print(f"[TIMER] PIPELINE SUMMARY")
        print(f"[TIMER] Question: {self.question[:60]}")
        print("="*55)
        for step in self.steps:
            bar_len = int(step["duration_ms"] / 100)
            bar = "█" * min(bar_len, 30)
            pct = (step["duration_ms"] / report["total_pipeline_ms"] * 100) if report["total_pipeline_ms"] > 0 else 0
            print(f"[TIMER] {step['step']:<30} {step['duration_ms']:>8.0f}ms  {pct:>5.1f}%  {bar}")
        print("-"*55)
        print(f"[TIMER] {'TOTAL':<30} {report['total_pipeline_ms']:>8.0f}ms  100.0%")
        print(f"[TIMER] Slowest: {report['slowest_step']}")
        print(f"[TIMER] Log saved: {log_path}")
        print("="*55 + "\n")
        return report
