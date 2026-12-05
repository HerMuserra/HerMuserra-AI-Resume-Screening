from __future__ import annotations

import csv
import json
from pathlib import Path

from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle


def create_pdf(result: dict, output: Path, title: str = "Rizzume Evaluation Report") -> Path:
    output.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(str(output), pagesize=letter)
    styles = getSampleStyleSheet()
    story = [
        Paragraph(title, styles["Title"]),
        Spacer(1, 12),
        Paragraph(f"<b>Overall score:</b> {result.get('overall_score', 'N/A')}%", styles["Heading2"]),
        Spacer(1, 8),
    ]
    rows = [["Category", "Score"]]
    for name, score in result.get("category_scores", {}).items():
        rows.append([name.replace("_", " ").title(), str(score)])
    table = Table(rows)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17324D")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
    ]))
    story.append(table)
    story.append(Spacer(1, 12))
    story.append(Paragraph("<b>Strengths</b>", styles["Heading3"]))
    story.append(Paragraph(", ".join(result.get("strengths", [])) or "Unable to determine", styles["BodyText"]))
    story.append(Paragraph("<b>Gaps</b>", styles["Heading3"]))
    story.append(Paragraph(", ".join(result.get("gaps", [])) or "None identified", styles["BodyText"]))
    story.append(Paragraph("<b>Limitations</b>", styles["Heading3"]))
    story.append(Paragraph(result.get("limitations", "This is an evidence-based alignment indicator."), styles["BodyText"]))
    doc.build(story)
    return output


def create_comparison_csv(results: list[dict], output: Path) -> Path:
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["Candidate", "Overall", "Required Skills", "Preferred Skills", "Experience", "Education", "Strengths", "Gaps"])
        for result in results:
            scores = result["category_scores"]
            writer.writerow([
                result["candidate"]["name"],
                result["overall_score"],
                scores["required_skills"],
                scores["preferred_skills"],
                scores["experience"],
                scores["education"],
                "; ".join(result["strengths"]),
                "; ".join(result["gaps"]),
            ])
    return output
