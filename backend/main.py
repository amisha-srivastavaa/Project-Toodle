import logging
import socket
import time
from contextlib import asynccontextmanager
import urllib.error
import urllib.request

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from analysis_schema import CodeRequest, CodeAnalysisResponse
from ai_engine.analysis_service import ToodleAnalysisService
from auth import AuthenticatedUser, get_current_user
from config import settings


logging.basicConfig(
    level=getattr(logging, settings.log_level, logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("toodle.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info(
        "Toodle backend starting | provider=%s | ollama_base_url=%s | ollama_model=%s | timeout_s=%s",
        settings.ai_provider,
        settings.ollama_base_url,
        settings.ollama_model or "<unset>",
        settings.ollama_timeout_seconds,
    )
    yield
    logger.info("Toodle backend shutting down")


app = FastAPI(
    title="Toodle API",
    description="Backend for Toodle DSA Learning Companion",
    version="1.0.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_origin_regex=r"^chrome-extension://[a-p]{32}$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


# Initialize analysis service
analysis_service = ToodleAnalysisService()


@app.get("/")
def home():
    return {
        "message": "Welcome to Toodle Backend"
    }


def _check_ollama_reachable() -> bool:
    """Perform a short-timeout reachability check against the local Ollama server."""
    url = f"{settings.ollama_base_url}/api/tags"
    timeout = min(settings.ollama_timeout_seconds, 2.0)
    try:
        with urllib.request.urlopen(url, timeout=timeout) as response:
            return 200 <= getattr(response, "status", 200) < 300
    except (urllib.error.URLError, TimeoutError, socket.timeout, OSError) as exc:
        logger.warning(
            "Ollama health check failed | base_url=%s | error_type=%s",
            settings.ollama_base_url,
            type(exc).__name__,
        )
        return False


def _get_ai_health_status() -> dict:
    """Build safe provider status metadata for GET /health."""
    configured = analysis_service.provider_name

    if configured == "mock":
        return {
            "configured_provider": "mock",
            "active_provider": "mock",
            "available": True,
            "ollama_reachable": False,
            "message": "Mock provider is active. Output is mock feedback, not genuine AI analysis.",
        }

    if configured == "ollama":
        reachable = _check_ollama_reachable()
        if reachable:
            return {
                "configured_provider": "ollama",
                "active_provider": "ollama",
                "available": True,
                "ollama_reachable": True,
                "message": "Ollama is reachable. AI analysis is available.",
            }
        return {
            "configured_provider": "ollama",
            "active_provider": "offline",
            "available": False,
            "ollama_reachable": False,
            "message": "Ollama is unavailable. Static analysis is still available.",
        }

    return {
        "configured_provider": configured,
        "active_provider": "offline",
        "available": False,
        "ollama_reachable": False,
        "message": "Configured AI provider status is unknown. Static analysis is still available.",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Toodle",
        "ai": _get_ai_health_status(),
    }


@app.get("/auth/me")
def auth_me(current_user: AuthenticatedUser = Depends(get_current_user)):
    """Protected endpoint returning verified Supabase user claims."""
    return {
        "user_id": current_user.user_id,
        "email": current_user.email,
        "role": current_user.role,
    }


@app.post("/analyze", response_model=CodeAnalysisResponse)
def analyze_code(request: CodeRequest):
    start_time = time.perf_counter()
    logger.info(
        "Analysis request started | problem=%s | language=%s | provider=%s | code_length=%d",
        request.problem_title,
        request.language,
        settings.ai_provider,
        len(request.code or ""),
    )

    try:
        result = analysis_service.analyze(request)
        elapsed_ms = (time.perf_counter() - start_time) * 1000
        logger.info(
            "Analysis request completed | problem=%s | assessment=%s | issues=%d | elapsed_ms=%.1f",
            request.problem_title,
            result.get("assessment", "unknown"),
            len(result.get("issues", [])),
            elapsed_ms,
        )
        return CodeAnalysisResponse(**result)
    except TimeoutError as exc:
        logger.warning(
            "Ollama/provider request timed out | problem=%s | timeout_s=%s | error=%s",
            request.problem_title,
            settings.ollama_timeout_seconds,
            exc,
        )
        raise HTTPException(
            status_code=504,
            detail="Analysis provider timed out.",
        ) from exc
    except ConnectionError as exc:
        logger.warning(
            "Ollama/provider connection failed | problem=%s | base_url=%s | error=%s",
            request.problem_title,
            settings.ollama_base_url,
            exc,
        )
        raise HTTPException(
            status_code=503,
            detail="Analysis provider connection failed.",
        ) from exc
    except Exception:
        logger.exception(
            "Analysis provider error | problem=%s | provider=%s",
            request.problem_title,
            settings.ai_provider,
        )
        raise HTTPException(
            status_code=500,
            detail="An internal error occurred during code analysis.",
        )
