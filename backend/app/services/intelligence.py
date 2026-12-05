from __future__ import annotations

import re
from pathlib import Path
from typing import Iterable

import fitz
from docx import Document
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


MAX_EVIDENCE_LENGTH = 250
MAX_EVIDENCE_PER_REQUIREMENT = 2


SKILL_ALIASES = {
    "python": ["python", "py"],
    "javascript": ["javascript", "js", "ecmascript"],
    "typescript": ["typescript", "ts"],
    "react": ["react", "reactjs", "react.js"],
    "fastapi": ["fastapi", "fast api"],
    "sql": ["sql", "structured query language"],
    "postgresql": ["postgresql", "postgres"],
    "mysql": ["mysql"],
    "mongodb": ["mongodb", "mongo"],
    "aws": ["aws", "amazon web services"],
    "azure": ["azure", "microsoft azure"],
    "docker": ["docker", "containers"],
    "kubernetes": ["kubernetes", "k8s"],
    "git": ["git", "github", "gitlab"],
    "machine learning": ["machine learning", "ml", "predictive modeling"],
    "nlp": ["nlp", "natural language processing"],
    "data analysis": ["data analysis", "analytics", "data analytics"],
    "tableau": ["tableau"],
    "power bi": ["power bi", "powerbi"],
    "excel": ["excel", "spreadsheets", "spreadsheet"],
    "project management": ["project management", "project planning"],
    "agile": ["agile", "scrum", "kanban"],
    "communication": ["communication", "stakeholder communication"],
    "leadership": ["leadership", "team leadership"],
}

SKILLS = list(SKILL_ALIASES)


def clean_text(text: str) -> str:
    text = re.sub(r"\s+", " ", text or "")
    return text.strip()


def preserve_line_breaks(text: str) -> str:
    lines = [clean_text(line) for line in (text or "").replace("\r\n", "\n").replace("\r", "\n").split("\n")]
    return "\n".join(lines).strip()


def parse_document(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        with fitz.open(path) as doc:
            return preserve_line_breaks("\n".join(page.get_text() for page in doc))
    if suffix == ".docx":
        document = Document(path)
        paragraphs = [p.text for p in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                paragraphs.extend(cell.text for cell in row.cells)
        return preserve_line_breaks("\n".join(paragraphs))
    if suffix == ".txt":
        return preserve_line_breaks(path.read_text(encoding="utf-8", errors="ignore"))
    raise ValueError("Unsupported document format")


def extract_skills(text: str) -> list[str]:
    lowered = clean_text(text).lower()
    found = []
    for skill, aliases in SKILL_ALIASES.items():
        if any(re.search(rf"(?<![\w]){re.escape(alias)}(?![\w])", lowered) for alias in aliases):
            found.append(skill)
    return found


def extract_lines(text: str, patterns: Iterable[str]) -> list[str]:
    lines = [clean_text(line) for line in text.splitlines() if line.strip()]
    return [line for line in lines if any(re.search(pattern, line, re.I) for pattern in patterns)]


def parse_resume(text: str) -> dict:
    text = preserve_line_breaks(text)
    email_match = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    phone_match = re.search(r"(?:\+?\d[\d\s().-]{8,}\d)", text)
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    name = lines[0][:80] if lines else "Unable to determine"
    skills = extract_skills(text)
    experience_lines = extract_lines(text, [r"\b(years?|yr)\b", r"\bdeveloped\b", r"\bmanaged\b", r"\bled\b", r"\bworked\b"])
    education_lines = extract_lines(text, [r"\bbachelor\b", r"\bmaster\b", r"\bdegree\b", r"\bdiploma\b", r"\bph\.?d\b"])
    project_lines = extract_lines(text, [r"\bproject\b", r"\bimplemented\b", r"\bbuilt\b"])
    return {
        "name": name if len(name) > 2 else "Unable to determine",
        "email": email_match.group(0) if email_match else "Not found",
        "phone": phone_match.group(0).strip() if phone_match else "Not found",
        "summary": lines[1][:300] if len(lines) > 1 else "Unable to determine",
        "skills": skills,
        "experience": experience_lines[:10],
        "education": education_lines[:10],
        "projects": project_lines[:10],
        "certifications": extract_lines(text, [r"\bcertif", r"\blicensed\b"])[:10],
        "dates": re.findall(r"\b(?:19|20)\d{2}\b", text),
        "raw_text": text,
    }


def analyze_job(text: str) -> dict:
    text = clean_text(text)
    all_skills = extract_skills(text)
    required_section = re.split(r"\bpreferred\b|\bnice to have\b", text, maxsplit=1, flags=re.I)[0]
    preferred_text = re.search(r"(?:preferred|nice to have)(.*)", text, re.I | re.S)
    required_skills = extract_skills(required_section)
    preferred_skills = extract_skills(preferred_text.group(1)) if preferred_text else [s for s in all_skills if s not in required_skills]
    responsibilities = extract_lines(text, [r"\bresponsib", r"\bwill\b", r"\bdevelop\b", r"\bmanage\b", r"\bdesign\b"])[:12]
    qualifications = extract_lines(text, [r"\brequire", r"\bqualif", r"\bdegree\b", r"\bexperience\b"])[:12]
    experience_matches = re.findall(r"\b\d+\+\s*(?:to\s*\d+\+\s*)?(?:years?|yrs)\b", text, re.I)
    return {
        "required_skills": required_skills or all_skills[:8],
        "preferred_skills": preferred_skills[:10],
        "experience_requirements": experience_matches or qualifications[:5] or ["Unable to determine"],
        "education_requirements": extract_lines(text, [r"\bdegree\b", r"\bph\.?d\b", r"\bdiploma\b"])[:8],
        "qualifications": qualifications,
        "responsibilities": responsibilities,
        "important_keywords": all_skills,
        "raw_text": text,
    }


def similarity_score(resume_text: str, job_text: str) -> float:
    if not resume_text or not job_text:
        return 0.0
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    try:
        matrix = vectorizer.fit_transform([clean_text(resume_text), clean_text(job_text)])
        return round(float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0]) * 100, 1)
    except Exception:
        return 0.0


def skill_evaluation(resume_skills: list[str], required: list[str], preferred: list[str], resume_text: str) -> dict:
    resume_set = set(resume_skills)
    matched = [skill for skill in required if skill in resume_set]
    missing = [skill for skill in required if skill not in resume_set]
    partially = []
    for skill in missing:
        if re.search(rf"\b{re.escape(skill)}\b", resume_text, re.I):
            partially.append(skill)
    matched_preferred = [skill for skill in preferred if skill in resume_set]
    missing_preferred = [skill for skill in preferred if skill not in resume_set]
    return {
        "matched": matched,
        "missing": missing,
        "partially_matched": partially,
        "matched_preferred": matched_preferred,
        "missing_preferred": missing_preferred,
        "required_score": round(len(matched) / len(required) * 100, 1) if required else 100.0,
        "preferred_score": round(len(matched_preferred) / len(preferred) * 100, 1) if preferred else 100.0,
    }


SECTION_HEADINGS = {
    "CERTIFICATIONS": "Certifications",
    "CERTIFICATES": "Certifications",
    "EDUCATION": "Education",
    "EXPERIENCE": "Experience",
    "PROFESSIONAL EXPERIENCE": "Experience",
    "WORK EXPERIENCE": "Experience",
    "PROJECTS": "Projects",
    "PERSONAL PROJECTS": "Projects",
    "SKILLS": "Skills",
    "TECHNICAL SKILLS": "Skills",
    "TECHNICAL PROFICIENCIES": "Skills",
    "SUMMARY": "Summary",
    "PROFESSIONAL SUMMARY": "Summary",
    "PROFILE": "Summary",
}


def split_sentences(text: str) -> list[str]:
    return [
        sentence.strip()
        for sentence in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", clean_text(text))
        if sentence.strip()
    ]


def resume_passages(resume_text: str) -> list[dict[str, str | None]]:
    passages: list[dict[str, str | None]] = []
    section = None
    seen = set()
    for raw_line in preserve_line_breaks(resume_text).splitlines():
        line = clean_text(raw_line)
        if not line:
            continue
        heading = SECTION_HEADINGS.get(line.rstrip(":").strip().upper())
        if heading:
            section = heading
            continue
        for sentence in split_sentences(line):
            normalized = clean_text(sentence).casefold()
            if normalized in seen:
                continue
            seen.add(normalized)
            passages.append({"text": sentence, "section": section})
    return passages


def requirement_aliases(requirement: str) -> list[str]:
    normalized = clean_text(requirement).casefold()
    return SKILL_ALIASES.get(normalized, [normalized])


def passage_matches_aliases(passage: str, aliases: list[str]) -> list[str]:
    return [
        alias
        for alias in aliases
        if re.search(rf"(?<![\w]){re.escape(alias)}(?![\w])", passage, re.I)
    ]


def matching_job_context(requirement: str, job_text: str) -> str:
    aliases = requirement_aliases(requirement)
    sentences = split_sentences(job_text)
    matching_indexes = [
        index for index, sentence in enumerate(sentences)
        if passage_matches_aliases(sentence, aliases)
    ]
    context_indexes = {
        neighbor
        for index in matching_indexes
        for neighbor in (index - 1, index, index + 1)
        if 0 <= neighbor < len(sentences)
    }
    return " ".join(sentences[index] for index in sorted(context_indexes))


def truncate_excerpt(text: str, requirement: str) -> str:
    if len(text) <= MAX_EVIDENCE_LENGTH:
        return text
    aliases = requirement_aliases(requirement)
    match = next(
        (
            found
            for alias in aliases
            if (found := re.search(rf"(?<![\w]){re.escape(alias)}(?![\w])", text, re.I))
        ),
        None,
    )
    budget = MAX_EVIDENCE_LENGTH - 6
    start = max(0, min((match.start() - budget // 3) if match else 0, len(text) - budget))
    end = start + budget
    excerpt = text[start:end].strip()
    return f"{'...' if start else ''}{excerpt}{'...' if end < len(text) else ''}"


def rank_passages(
    passages: list[dict[str, str | None]],
    requirement: str,
    job_text: str,
) -> list[tuple[float, dict[str, str | None]]]:
    context = matching_job_context(requirement, job_text)
    if not context:
        return [(0.0, passage) for passage in passages]
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    matrix = vectorizer.fit_transform([context, *(str(item["text"]) for item in passages)])
    similarities = cosine_similarity(matrix[0:1], matrix[1:]).ravel()
    return list(zip(similarities.tolist(), passages))


def passage_quality(text: str) -> float:
    applied_work = re.search(
        r"\b(built|developed|implemented|designed|created|engineered|automated|"
        r"deployed|maintained|delivered|analyzed|used|managed|led)\b",
        text,
        re.I,
    )
    return (0.5 if applied_work else 0.0) + min(len(text.split()), 40) / 4000


def evidence_for_requirement(requirement: str, resume_text: str, job_text: str = "") -> dict:
    aliases = requirement_aliases(requirement)
    passages = resume_passages(resume_text)
    direct = [
        passage for passage in passages
        if passage_matches_aliases(str(passage["text"]), aliases)
    ]

    if direct:
        ranked = rank_passages(direct, requirement, job_text)
        status = "Meets requirement"
        explanation = "Direct requirement wording or a recognized synonym appears in the resume."
        score = 100
    else:
        context = matching_job_context(requirement, job_text)
        related: list[dict[str, str | None]] = []
        if context:
            context_terms = {
                term.casefold()
                for term in re.findall(r"\b[a-zA-Z][a-zA-Z0-9+#.-]*\b", context)
                if len(term) > 2 and term.casefold() not in ENGLISH_STOP_WORDS
            }
            candidates = [
                passage for passage in passages
                if len(
                    context_terms
                    & {
                        term.casefold()
                        for term in re.findall(r"\b[a-zA-Z][a-zA-Z0-9+#.-]*\b", str(passage["text"]))
                    }
                ) >= 2
            ]
            if candidates:
                ranked_candidates = rank_passages(candidates, requirement, job_text)
                related = [
                    passage for similarity, passage in ranked_candidates
                    if similarity >= 0.15
                ]
        if related:
            ranked = rank_passages(related, requirement, job_text)
            status = "Partially demonstrated"
            explanation = "Related wording appears, but direct evidence of the requirement is not explicit."
            score = 50
        else:
            ranked = []
            status = "Not demonstrated"
            explanation = "No relevant resume evidence was found; this does not establish whether the candidate has the skill."
            score = 0

    selected = []
    for _, passage in sorted(
        ranked,
        key=lambda item: (
            item[0] + passage_quality(str(item[1]["text"])),
            item[0],
        ),
        reverse=True,
    ):
        excerpt = truncate_excerpt(str(passage["text"]), requirement)
        if excerpt.casefold() == clean_text(resume_text).casefold():
            continue
        if any(item["text"].casefold() == excerpt.casefold() for item in selected):
            continue
        selected.append({"text": excerpt, "section": passage["section"]})
        if len(selected) == MAX_EVIDENCE_PER_REQUIREMENT:
            break
    if not selected:
        status = "Not demonstrated"
        explanation = "No relevant resume passage could be isolated; this does not establish whether the candidate has the skill."
        score = 0
    return {
        "requirement": requirement,
        "category": "Skill",
        "resume_evidence": [item["text"] for item in selected],
        "evidence_details": selected,
        "status": status,
        "score": score,
        "matching_explanation": explanation,
    }


def evaluate_resume(resume_text: str, job_text: str, job_analysis: dict | None = None, weights: dict | None = None) -> dict:
    resume = parse_resume(resume_text)
    job = job_analysis or analyze_job(job_text)
    skills = skill_evaluation(resume["skills"], job["required_skills"], job["preferred_skills"], resume_text)
    relevance = similarity_score(resume_text, job_text)
    experience_terms = job["responsibilities"][:5]
    experience_hits = sum(1 for item in experience_terms if item.lower() in resume_text.lower())
    experience_score = round(experience_hits / len(experience_terms) * 100, 1) if experience_terms else 65.0
    education_terms = job["education_requirements"]
    education_hits = sum(1 for item in education_terms if item.lower() in resume_text.lower())
    education_score = round(education_hits / len(education_terms) * 100, 1) if education_terms else (100.0 if resume["education"] else 50.0)
    weights = weights or {"required_skills": 35, "preferred_skills": 15, "experience": 25, "education": 10, "job_relevance": 15}
    total = (
        skills["required_score"] * weights["required_skills"]
        + skills["preferred_score"] * weights["preferred_skills"]
        + experience_score * weights["experience"]
        + education_score * weights["education"]
        + relevance * weights["job_relevance"]
    ) / 100
    overall = round(min(100.0, max(0.0, total)), 1)
    if overall >= 80:
        category = "Strong alignment"
    elif overall >= 60:
        category = "Moderate alignment"
    elif overall >= 40:
        category = "Limited alignment"
    else:
        category = "Low alignment"
    evidence = [
        evidence_for_requirement(skill, resume_text, job_text)
        for skill in job["required_skills"][:10]
    ]
    strengths = skills["matched"][:5] or (resume["projects"][:3])
    gaps = skills["missing"][:5]
    improvements = [f"Add verified evidence of {skill} from actual work experience." for skill in gaps[:5]]
    if resume["projects"]:
        improvements.append("Highlight one existing project that demonstrates the job responsibilities.")
    return {
        "candidate": resume,
        "overall_score": overall,
        "match_category": category,
        "category_scores": {
            "required_skills": skills["required_score"],
            "preferred_skills": skills["preferred_score"],
            "experience": experience_score,
            "education": education_score,
            "job_relevance": relevance,
        },
        "weights": weights,
        "matched_skills": skills["matched"],
        "missing_skills": skills["missing"],
        "partially_matched_skills": skills["partially_matched"],
        "missing_preferred_skills": skills["missing_preferred"],
        "matched_preferred_skills": skills["matched_preferred"],
        "experience": resume["experience"],
        "education": resume["education"],
        "projects": resume["projects"],
        "evidence": evidence,
        "strengths": strengths,
        "gaps": gaps,
        "improvements": improvements,
        "data_completeness": "Good" if len(resume["experience"]) >= 2 and resume["email"] != "Not found" else "Limited",
        "limitations": "This score indicates document alignment, not hiring probability or ability.",
    }
