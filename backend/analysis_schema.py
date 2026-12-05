
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


# 1. Individual coding mistakes
class CodeIssue(BaseModel):
    title: str
    category: str
    severity: Literal["low", "medium", "high"]
    explanation: str
    evidence: Optional[str] = None
    suggestion: str


# 2. Progressive hints
class Hint(BaseModel):
    level: Literal["gentle", "guided", "specific"]
    content: str


# 3. Better approach explanation
class BetterApproach(BaseModel):
    approach: str
    explanation: str
    why_better: str


# 4. Time and space complexity
class ComplexityAnalysis(BaseModel):
    time_complexity: str
    space_complexity: str
    explanation: str


# 5. Personalised practice recommendation
class PracticeRecommendation(BaseModel):
    topic: str
    reason: str
    suggested_focus: str


# 6. Complete Toodle analysis response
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
