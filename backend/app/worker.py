"""Durable job worker.

Run as a separate process in production::

    python -m app.worker

In ``QUEUE_MODE=embedded`` the API starts the same worker loop in background
threads so a single machine can serve conversions without extra services.
"""

from __future__ import annotations

import logging
import os
import signal
import socket
import threading
import time

from . import jobs
from .config import settings
from .db import init_db, session_scope
from .pipeline import execute_job

logger = logging.getLogger("cube_nexus.worker")


def configure_logging() -> None:
    logging.basicConfig(
        level=getattr(logging, settings.log_level.upper(), logging.INFO),
        format="%(asctime)s %(levelname)-7s %(name)s | %(message)s",
    )


class Worker:
    def __init__(self, index: int = 0) -> None:
        self.name = f"{socket.gethostname()}-{os.getpid()}-{index}"
        self.stop_event = threading.Event()

    def stop(self) -> None:
        self.stop_event.set()

    def run_forever(self) -> None:
        logger.info("Worker %s started", self.name)
        while not self.stop_event.is_set():
            job_id = None
            try:
                with session_scope() as session:
                    job = jobs.claim_next(session, self.name)
                    job_id = job.id if job else None
                if job_id:
                    execute_job(job_id)
                    continue
            except Exception:  # noqa: BLE001 - a worker must keep running
                logger.exception("Worker %s encountered an error while claiming a job", self.name)
                time.sleep(max(1.0, settings.worker_poll_seconds))
                continue
            self.stop_event.wait(max(0.2, settings.worker_poll_seconds))
        logger.info("Worker %s stopped", self.name)


class Maintenance:
    """Expires files and requeues jobs abandoned by a crashed worker."""

    def __init__(self) -> None:
        self.stop_event = threading.Event()

    def stop(self) -> None:
        self.stop_event.set()

    def run_forever(self) -> None:
        stale_after = max(120, settings.conversion_timeout_seconds + 60)
        while not self.stop_event.is_set():
            try:
                with session_scope() as session:
                    expired = jobs.expire_jobs(session)
                with session_scope() as session:
                    requeued = jobs.requeue_stale(session, stale_after)
                if expired or requeued:
                    logger.info("Maintenance: %s expired, %s requeued", expired, requeued)
            except Exception:  # noqa: BLE001
                logger.exception("Maintenance sweep failed")
            self.stop_event.wait(max(30, settings.cleanup_interval_seconds))


def start_embedded_workers() -> tuple[list[Worker], Maintenance]:
    workers = [Worker(index) for index in range(max(1, settings.worker_count))]
    for worker in workers:
        threading.Thread(target=worker.run_forever, daemon=True, name=f"worker-{worker.name}").start()
    maintenance = Maintenance()
    threading.Thread(target=maintenance.run_forever, daemon=True, name="maintenance").start()
    return workers, maintenance


def main() -> None:
    configure_logging()
    init_db()
    with session_scope() as session:
        jobs.expire_jobs(session)
        jobs.requeue_stale(session, max(120, settings.conversion_timeout_seconds + 60))

    workers = [Worker(index) for index in range(max(1, settings.worker_count))]
    threads = [
        threading.Thread(target=worker.run_forever, daemon=True, name=f"worker-{worker.name}")
        for worker in workers
    ]
    maintenance = Maintenance()
    threads.append(
        threading.Thread(target=maintenance.run_forever, daemon=True, name="maintenance")
    )
    for thread in threads:
        thread.start()

    stopping = threading.Event()

    def handle_signal(signum, _frame) -> None:
        logger.info("Received signal %s, shutting down", signum)
        stopping.set()
        for worker in workers:
            worker.stop()
        maintenance.stop()

    for signal_name in ("SIGINT", "SIGTERM"):
        if hasattr(signal, signal_name):
            try:
                signal.signal(getattr(signal, signal_name), handle_signal)
            except (ValueError, OSError):
                pass

    logger.info(
        "Worker service ready: %s workers, poll %.1fs, queue mode %s",
        len(workers),
        settings.worker_poll_seconds,
        settings.queue_mode,
    )
    try:
        while not stopping.is_set():
            time.sleep(0.5)
    except KeyboardInterrupt:
        handle_signal(2, None)

    for thread in threads:
        thread.join(timeout=10)
    logger.info("Worker service stopped")


if __name__ == "__main__":
    main()
