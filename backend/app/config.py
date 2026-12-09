"""Application configuration loaded from environment variables."""

from __future__ import annotations

import shutil
from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(BASE_DIR / ".env", BASE_DIR.parent / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Core
    environment: str = "development"
    log_level: str = "INFO"
    public_api_url: str = "http://localhost:8000"
    cors_origins: str = "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3001"

    # Storage / retention
    storage_backend: str = "local"
    storage_dir: Path = BASE_DIR / "data" / "storage"
    database_url: str = f"sqlite:///{(BASE_DIR / 'data' / 'cube_nexus.db').as_posix()}"
    max_upload_mb: int = 50
    max_files: int = 10
    max_pdf_pages: int = 300
    file_ttl_seconds: int = 86400
    conversion_timeout_seconds: int = 300
    cleanup_interval_seconds: int = 300

    # Queue
    queue_mode: str = "embedded"
    worker_count: int = 2
    worker_poll_seconds: float = 1.0

    # Security
    download_secret: str = "dev-insecure-download-secret-change-me"
    admin_api_key: str = "dev-insecure-admin-key-change-me"
    rate_limit_per_minute: int = 60
    trust_proxy: bool = False

    # Supabase (optional)
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""
    supabase_storage_bucket: str = "cube-nexus"

    # Engines
    libreoffice_path: str = ""
    tesseract_path: str = ""
    ffmpeg_path: str = ""
    vosk_model_path: str = ""

    @field_validator("storage_dir", mode="before")
    @classmethod
    def _resolve_storage(cls, value: object) -> object:
        path = Path(str(value))
        if not path.is_absolute():
            path = (BASE_DIR / path).resolve()
        return path

    @field_validator("database_url", mode="before")
    @classmethod
    def _resolve_database(cls, value: object) -> object:
        text = str(value)
        prefix = "sqlite:///"
        if text.startswith(prefix + "./"):
            relative = text[len(prefix) + 2 :]
            return f"{prefix}{(BASE_DIR / relative).resolve().as_posix()}"
        return text

    @property
    def cors_origin_list(self) -> list[str]:
        return [part.strip() for part in self.cors_origins.split(",") if part.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment.lower() in {"production", "prod"}

    @property
    def input_dir(self) -> Path:
        return self.storage_dir / "inputs"

    @property
    def output_dir(self) -> Path:
        return self.storage_dir / "outputs"

    @property
    def work_dir(self) -> Path:
        return self.storage_dir / "work"

    def ensure_directories(self) -> None:
        for directory in (self.storage_dir, self.input_dir, self.output_dir, self.work_dir):
            directory.mkdir(parents=True, exist_ok=True)

    def resolve_binary(self, configured: str, candidates: list[str], names: list[str]) -> str | None:
        """Find an external binary from config, known paths or PATH."""
        if configured:
            candidate = Path(configured)
            if candidate.is_file():
                return str(candidate)
        for entry in candidates:
            if Path(entry).is_file():
                return entry
        for name in names:
            found = shutil.which(name)
            if found:
                return found
        return None

    @property
    def libreoffice_binary(self) -> str | None:
        candidates = [
            r"C:\Program Files\LibreOffice\program\soffice.exe",
            r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
            str(Path.home() / "AppData/Local/Programs/LibreOffice/program/soffice.exe"),
            "/usr/bin/libreoffice",
            "/usr/bin/soffice",
            "/Applications/LibreOffice.app/Contents/MacOS/soffice",
        ]
        return self.resolve_binary(self.libreoffice_path, candidates, ["soffice", "libreoffice"])

    @property
    def tesseract_binary(self) -> str | None:
        candidates = [
            r"C:\Program Files\Tesseract-OCR\tesseract.exe",
            str(Path.home() / "AppData/Local/Programs/Tesseract-OCR/tesseract.exe"),
            "/usr/bin/tesseract",
            "/usr/local/bin/tesseract",
            "/opt/homebrew/bin/tesseract",
        ]
        return self.resolve_binary(self.tesseract_path, candidates, ["tesseract"])

    @property
    def ffmpeg_binary(self) -> str | None:
        candidates: list[str] = []
        try:
            import imageio_ffmpeg

            exe = imageio_ffmpeg.get_ffmpeg_exe()
            if exe:
                candidates.append(exe)
        except Exception:
            pass
        return self.resolve_binary(self.ffmpeg_path, candidates, ["ffmpeg"])

    @property
    def tar_binary(self) -> str | None:
        return self.resolve_binary("", [], ["bsdtar", "tar"])


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_directories()
    return settings


settings = get_settings()
