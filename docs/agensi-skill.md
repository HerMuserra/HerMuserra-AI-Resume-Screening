# Agensi Resume Screening Skill Specification

## Purpose
Provide evidence-based comparison of multiple resumes against one job description. This portable specification is independent of the React frontend.

## Inputs
- Job description text
- Job title and optional company
- One or more resume text documents
- Optional weights: required skills, preferred skills, experience, education, and job relevance

## Workflow
1. Parse and clean job and resume documents.
2. Extract required/preferred skills, qualifications, responsibilities, and experience signals.
3. Match exact and synonymous skills.
4. Calculate TF-IDF cosine relevance and category scores.
5. Rank candidates by the weighted overall score.
6. Return evidence and gaps for human review.

## Default weights
- Required skills: 35%
- Preferred skills: 15%
- Relevant experience: 25%
- Education: 10%
- Job relevance: 15%

## Output
Candidate rank, overall score, category scores, matched and missing skills, evidence, strengths, gaps, data completeness, and limitations.

## Limitations
Scores indicate textual alignment only. They are not hiring probabilities and must not be used as autonomous hiring decisions. Missing evidence is not proof that a candidate lacks a skill.
