"""Environment-based configuration for the Toodle backend."""

from dataclasses import dataclass
import os


def _get_float_env(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    try:
        value = float(raw)
        return value if value > 0 else default
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    ai_provider: str
    ollama_base_url: str
    ollama_model: str
    ollama_timeout_seconds: float
    log_level: str


def load_settings() -> Settings:
    """Load backend settings from environment variables with safe defaults."""
    return Settings(
        ai_provider=os.getenv("TOODLE_AI_PROVIDER", "ollama").strip().lower() or "ollama",
        ollama_base_url=os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").strip().rstrip("/")
        or "http://127.0.0.1:11434",
        ollama_model=os.getenv("OLLAMA_MODEL", "").strip(),
        ollama_timeout_seconds=_get_float_env("OLLAMA_TIMEOUT_SECONDS", 30.0),
        log_level=os.getenv("TOODLE_LOG_LEVEL", "INFO").strip().upper() or "INFO",
    )


settings = load_settings()
