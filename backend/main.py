
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from analysis_schema import CodeRequest, CodeAnalysisResponse
from ai_engine.analysis_service import ToodleAnalysisService


app = FastAPI(
    title="Toodle API",
    description="Backend for Toodle DSA Learning Companion",
    version="1.0.0"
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

    result = analysis_service.analyze(request)

    return CodeAnalysisResponse(**result)
