
from typing import Any, List, Literal, Optional
from pydantic import BaseModel, Field


# Incoming request from the Chrome extension
class CodeRequest(BaseModel):
    code: str = Field(..., max_length=50000)
    language: str = Field(..., max_length=50)
    problem_title: str = Field(..., max_length=300)
    problem_description: Optional[str] = Field(default=None, max_length=20000)
    examples: Optional[Any] = None
    constraints: Optional[Any] = None
    problem_url: Optional[str] = Field(default=None, max_length=500)


# Individual coding mistakes
class CodeIssue(BaseModel):
    title: str
    category: str
    severity: Literal["low", "medium", "high"]
    explanation: str
    evidence: Optional[str] = None
    suggestion: str


# Progressive hints
class Hint(BaseModel):
    level: Literal["gentle", "guided", "specific"]
    content: str


# Better approach explanation
class BetterApproach(BaseModel):
    approach: str
    explanation: str
    why_better: str


# Time and space complexity
class ComplexityAnalysis(BaseModel):
    time_complexity: str
    space_complexity: str
    explanation: str


# Personalised practice recommendation
class PracticeRecommendation(BaseModel):
    topic: str
    reason: str
    suggested_focus: str


# Complete Toodle analysis response
class CodeAnalysisResponse(BaseModel):
    success: bool
    problem: str
    language: str

    assessment: Literal[
        "likely_correct",
        "needs_review",
        "has_issues",
        "unknown"
    ]

    summary: str

    issues: List[CodeIssue] = Field(default_factory=list)
    hints: List[Hint] = Field(default_factory=list)

    better_approach: Optional[BetterApproach] = None
    complexity: Optional[ComplexityAnalysis] = None

    recommendations: List[PracticeRecommendation] = Field(
        default_factory=list
    )

    limitations: List[str] = Field(default_factory=list)
