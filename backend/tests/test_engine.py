from app.services.intelligence import analyze_job, evaluate_resume, extract_skills, parse_document, similarity_score


def test_skill_synonym_matching():
    assert "javascript" in extract_skills("Built applications with JavaScript and JS")
    assert "machine learning" in extract_skills("Machine Learning and ML experience")


def test_job_analysis():
    job = analyze_job("""
    Senior Python Developer
    5 years of Python experience required.
    Required: Python, FastAPI, SQL, Docker.
    Preferred: React and AWS.
    Bachelor degree in computer science.
    """)
    assert "python" in job["required_skills"]
    assert "fastapi" in job["required_skills"]


def test_evaluate_resume_and_similarity():
    resume = """
    Alex Morgan
    alex@example.com
    Python Developer with 5 years experience.
    Built APIs with Python, FastAPI, SQL and Docker.
    Bachelor degree in Computer Science.
    """
    job = """
    Python Developer
    5 years experience required.
    Required: Python, FastAPI, SQL, Docker.
    Preferred: React.
    Bachelor degree.
    """
    analysis = analyze_job(job)
    result = evaluate_resume(resume, job, analysis)
    assert 0 <= result["overall_score"] <= 100
    assert "python" in result["matched_skills"]
    assert result["category_scores"]["required_skills"] > 0
    assert similarity_score(resume, job) > 0


def test_empty_resume_is_handled():
    result = evaluate_resume("", "Python Developer required", analyze_job("Python Developer required"))
    assert 0 <= result["overall_score"] <= 100


def test_text_resume_parser_preserves_section_line_breaks(tmp_path):
    resume_path = tmp_path / "resume.txt"
    resume_path.write_text("Alex Morgan\n\nProjects\nBuilt a Python API.", encoding="utf-8")

    assert parse_document(resume_path) == "Alex Morgan\n\nProjects\nBuilt a Python API."


def test_entire_short_resume_is_never_returned_as_an_excerpt():
    resume = "Python developer with three years of experience."
    result = evaluate_resume(resume, "Python developer required.", analyze_job("Python developer required."))
    python_evidence = next(item for item in result["evidence"] if item["requirement"] == "python")

    assert python_evidence["resume_evidence"] == []
    assert python_evidence["status"] == "Not demonstrated"


def test_evidence_is_sentence_scoped_and_keeps_resume_section():
    resume = """Alex Morgan

Skills
Python, SQL

Projects
Developed a multi-model prediction system comparing four classifiers.
Built an NLP-powered question-answering assistant that converts study notes into searchable semantic representations.
"""
    job = "Required: Python, NLP, FastAPI."
    result = evaluate_resume(resume, job, analyze_job(job))
    evidence = {item["requirement"]: item for item in result["evidence"]}

    assert evidence["python"]["status"] == "Meets requirement"
    assert evidence["python"]["evidence_details"][0]["section"] == "Skills"
    assert evidence["nlp"]["evidence_details"][0]["section"] == "Projects"
    assert evidence["fastapi"]["status"] == "Not demonstrated"
    assert evidence["fastapi"]["resume_evidence"] == []
    assert all(len(item["text"]) <= 250 for item in evidence["python"]["evidence_details"])
    assert all(len(item["text"]) <= 250 for item in evidence["nlp"]["evidence_details"])
    assert all(resume not in excerpt for item in evidence.values() for excerpt in item["resume_evidence"])


def test_unrelated_resume_content_does_not_repeat_as_skill_evidence():
    resume = """Taylor Reed
Experience
Managed a community garden and coordinated weekly volunteer schedules.
Education
Bachelor degree in history.
"""
    job = "Required: Python, FastAPI, NLP."
    result = evaluate_resume(resume, job, analyze_job(job))

    assert result["evidence"]
    assert all(item["status"] == "Not demonstrated" for item in result["evidence"])
    assert all(item["resume_evidence"] == [] for item in result["evidence"])


def test_related_context_is_partial_not_a_direct_skill_match():
    resume = """Jordan Lee
Projects
Developed predictive models comparing four classifiers for customer outcomes.
"""
    job = "Python developer required to build predictive models and classifiers."
    result = evaluate_resume(resume, job, analyze_job(job))
    python_evidence = next(item for item in result["evidence"] if item["requirement"] == "python")

    assert python_evidence["status"] == "Partially demonstrated"
    assert python_evidence["resume_evidence"] == [
        "Developed predictive models comparing four classifiers for customer outcomes."
    ]
    assert "direct evidence" in python_evidence["matching_explanation"]


def test_evidence_is_ranked_deduplicated_and_limited_for_long_resumes():
    project = "Built a Python data pipeline that automated monthly reporting for the analytics team."
    resume = f"""Morgan Ellis
Skills
Python
Projects
{project}
{project}
Other Notes
Python appears as a word in a note about a book, not as project experience.
""" + ("Additional unrelated resume detail. " * 80)
    job = "Python developer required to build data pipelines and automate reporting."
    result = evaluate_resume(resume, job, analyze_job(job))
    python_evidence = next(item for item in result["evidence"] if item["requirement"] == "python")

    assert len(python_evidence["resume_evidence"]) <= 2
    assert len(set(python_evidence["resume_evidence"])) == len(python_evidence["resume_evidence"])
    assert len(python_evidence["resume_evidence"][0]) <= 250
    assert python_evidence["evidence_details"][0]["text"] == project
    assert python_evidence["evidence_details"][0]["section"] == "Projects"
