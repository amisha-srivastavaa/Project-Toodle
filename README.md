# TOODLE
### An AI-Powered Coding Mentor for Independent Problem Solving

TOODLE is a browser extension for competitive programming platforms that helps developers improve their problem-solving skills through progressive hints, verdict-aware debugging, spaced repetition, and personalized learning paths.

Instead of providing complete solutions, TOODLE guides learners toward discovering the answer themselves.

> The goal is not to solve today's problem for you, but to help you solve the next one independently.

## Problem Statement

Competitive programming learners often follow a repetitive cycle:

1. Get stuck on a problem.
2. Open an editorial or ask an AI chatbot for the solution.
3. Understand the explanation without independently deriving the approach.
4. Move to another problem without retaining the underlying pattern.
5. Encounter the same difficulty again when solving a similar problem.

Traditional AI coding assistants prioritize delivering answers quickly, which can make it difficult for learners to develop independent problem-solving skills.

For students preparing for technical interviews and placements, the challenge is not simply understanding a solution. It is learning how to derive one independently.

**TOODLE addresses this gap by turning failed attempts into structured learning opportunities.**

## Solution Overview

TOODLE acts as a personal coding mentor integrated into the competitive programming workflow. It analyzes problem context, code snapshots, and submission verdicts to provide targeted guidance without generating complete solutions.

### How It Works

#### 1. Attempt and Verdict Capture

The extension captures relevant problem context, code snapshots, and submission verdicts, including Wrong Answer (WA), Time Limit Exceeded (TLE), and Runtime Error (RE).

#### 2. Progressive Hint System

A mentor powered by Meta models through the Meta Model API guides learners through four levels of assistance.

| Level | Guidance | Objective |
|---|---|---|
| 1 | Clarifying question | Improve understanding of the problem |
| 2 | Conceptual hint | Identify relevant concepts or patterns |
| 3 | Faulty-region pointer | Narrow down potentially incorrect code or reasoning |
| 4 | Approach outline | Explain the structure of a possible approach without providing implementation code |

Hints become progressively more specific while preserving the learner's responsibility to implement the solution.

#### 3. Solution-Leak Prevention

Every generated hint passes through a solution-leak guardrail combining pattern-based checks and model-based evaluation.

If a response violates the system's constraints, it is rejected and regenerated or replaced with a safer hint.

#### 4. Failure-Driven Revision

When a learner remains stuck after multiple attempts, TOODLE introduces spaced-repetition flashcards covering relevant concepts. The learner reviews the material and returns to retry the original problem.

#### 5. Problem-Solving Approach Analysis

Tree-sitter extracts structural features from code. A model uses these features alongside relevant problem context to classify the learner's approach, including brute force, two pointers, and dynamic programming.

These classifications contribute to topic-wise mastery scores and a personalized learning path.

## Core Features

- **Progressive AI Hints:** Receive increasingly specific guidance without being handed the complete solution.
- **Verdict-Aware Debugging:** Use WA, TLE, and RE feedback to narrow down potential mistakes.
- **Solution-Leak Guardrail:** Evaluate generated hints before displaying them.
- **Spaced-Repetition Flashcards:** Revise concepts associated with repeated difficulties.
- **Approach Classification:** Identify problem-solving techniques using structural code features and model-assisted analysis.
- **Personalized Learning Path:** Track topic-wise mastery and identify areas that require additional practice.
- **Extensible Platform Integration:** Support LeetCode initially, followed by Codeforces through a shared adapter interface.

## System Architecture

```mermaid
flowchart TD
    A[LeetCode Problem Page] --> B[Browser Extension]
    B --> C[Attempt and Verdict Capture]
    C --> D[Problem and Code Context]
    D --> E[Meta Model API]
    E --> F[Progressive Hint Generator]
    F --> G[Solution-Leak Guardrail]
    G -->|Accepted| H[Hint Display]
    G -->|Rejected| I[Regeneration or Safe Fallback]
    I --> G

    C --> J[Tree-sitter Feature Extraction]
    J --> K[Approach Classification]
    K --> L[Topic Mastery Profile]
    L --> M[Learning Dashboard]

    H --> N{Learner Still Stuck?}
    N -->|Yes| O[Spaced-Repetition Flashcards]
    O --> P[Retry Problem]
    P --> C
    N -->|No| Q[Independent Solution]
```

## Technology Stack

| Component | Technology |
|---|---|
| Browser integration | Browser Extension APIs |
| AI mentoring | Meta models via Meta Model API |
| Hint validation | Pattern-based checks and model-based judging |
| Code analysis | Tree-sitter |
| Approach classification | Model-assisted technique labeling |
| Revision system | Spaced-repetition flashcards |
| Progress tracking | Topic mastery scores |
| User interface | Browser extension interface and learning dashboard |
| Platform integration | Shared adapter interface for LeetCode and Codeforces |

The stack represents the planned architecture. Implementation details and dependencies will be updated as development progresses.

## Development Roadmap

The initial objective is to deliver a complete, working LeetCode experience that users can install and use on real problems.

### Days 1–3: Attempt Capture and AI Mentor

- Establish the browser extension foundation.
- Capture problem context, code snapshots, and submission verdicts.
- Integrate Meta models through the Meta Model API.
- Implement the four-level hint system.
- Introduce solution-leak validation and safe fallback behavior.

### Days 4–6: Verdict-Aware Learning Loop

- Implement feedback for Wrong Answer, Time Limit Exceeded, and Runtime Error verdicts.
- Identify potentially faulty code regions without rewriting the learner's code.
- Introduce concept-specific spaced-repetition flashcards.
- Implement the revision and retry workflow.

### Days 7–8: Approach Analysis and Personalization

- Extract structural code features using Tree-sitter.
- Classify approaches such as brute force, two pointers, and dynamic programming.
- Calculate and update topic-wise mastery scores.
- Develop a lightweight personalized learning dashboard.

### Days 9–10: Evaluation and Release

- Evaluate the mentor using 30 realistic stuck-user scenarios.
- Measure solution-leak rate and hint quality.
- Test the extension on real LeetCode problems.
- Record a demonstration video.
- Publish the repository and setup documentation.

### Initial Release Criteria

The first milestone is complete when the extension supports a working end-to-end LeetCode workflow, including attempt capture, progressive hints, solution-leak checks, verdict-aware guidance, and the relevant learning features.

## Evaluation Strategy

TOODLE will be evaluated on both the quality of its guidance and its ability to preserve the learning experience.

| Metric | Purpose |
|---|---|
| Solution-leak rate | Measure how frequently hints reveal prohibited solution content |
| Hint quality | Evaluate relevance, correctness, clarity, and usefulness |
| Verdict awareness | Check whether guidance responds appropriately to WA, TLE, and RE |
| Retry success | Measure whether learners make progress after receiving hints |
| Independent solving | Evaluate performance on related problems without assistance |

The initial evaluation will use 30 stuck-user scenarios covering different problem types, failure modes, and hint levels.

Results will be reported using actual evaluation data. The initial test set is intended to identify weaknesses and guide improvements; it is not a guarantee that all solution leaks have been eliminated.

## Learning-First Design Principles

TOODLE is built around a simple principle: AI should support the learning process rather than replace it.

- Avoid providing complete, copy-pasteable solutions.
- Increase hint specificity gradually.
- Use submission feedback to guide debugging.
- Reject unsafe hints and provide safer alternatives.
- Encourage concept revision and independent retries.
- Evaluate the system for both learning value and solution leakage.

Automated guardrails cannot guarantee zero leakage. Continued testing, evaluation, and refinement are essential parts of the system.

## Future Roadmap

Following the initial LeetCode release, planned extensions include:

- Codeforces support through the shared platform adapter.
- Personalized study plans based on topic mastery.
- Practice reminders and revision scheduling.
- Weekly learning and progress reports.
- Improved mastery estimation using long-term performance.
- Expanded evaluation of hint quality and independent problem-solving outcomes.

## Getting Started

TOODLE is being developed toward its first public release. Installation instructions will be provided once the working build and repository structure are finalized.

The intended setup workflow is:

1. Clone the repository.
2. Install the project dependencies.
3. Configure the required Meta Model API credentials.
4. Build the browser extension.
5. Load the generated extension into a supported browser.
6. Open a supported LeetCode problem and begin practicing.

Exact commands, browser compatibility, extension permissions, and configuration requirements will be documented with the initial release.

**Security consideration:** API credentials must be handled securely and must not be exposed as publicly accessible secrets in a distributed browser extension.

## Intended Audience

TOODLE is designed for:

- Students preparing for software engineering placements.
- Competitive programmers who rely heavily on editorials.
- Beginners learning data structures and algorithms.
- Developers who want AI assistance without sacrificing independent problem-solving practice.

## Motivation

TOODLE is inspired by a challenge I have experienced firsthand as a second-year Computer Science student preparing for placements.

It is easy to understand an explanation and mistake that understanding for the ability to solve a problem independently. AI tools make solutions easier to access, but developing problem-solving skills still requires practice, experimentation, and recognizing patterns independently.

TOODLE aims to make AI a more effective learning companion by turning failed submissions into actionable feedback, repeated difficulties into targeted revision, and practice history into a personalized learning path.

The objective is not simply to help learners solve more problems, but to help them become more capable of solving problems on their own.

## Contributing

Contributions, feedback, and suggestions are welcome, particularly in the following areas:

- Browser extension development.
- AI evaluation and hint safety.
- Static analysis and Tree-sitter integration.
- Data structures and algorithms education.
- Spaced repetition and personalized learning.
- Accessibility and user experience.

Contribution guidelines will be added alongside the initial public release.

## License

A license will be selected before public distribution. Until then, please refer to the repository for applicable usage and distribution terms.

---

**TOODLE — Learn to solve, not just submit.**
