import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from analysis_schema import CodeRequest, CodeAnalysisResponse
from ai_engine.analysis_service import ToodleAnalysisService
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
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Initialize analysis service
analysis_service = ToodleAnalysisService()


@app.get("/")
def home():
    return {
        "message": "Welcome to Toodle Backend"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Toodle"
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
