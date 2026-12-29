
from __future__ import annotations

import csv
import html
from datetime import datetime
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
)


def safe_text(value) -> str:
    """Escape text before adding it to a ReportLab Paragraph."""
    if value is None:
        return "N/A"

    return html.escape(str(value))


def format_date(value) -> str:
    if not value:
        return "Not available"

    try:
        return datetime.fromisoformat(
            str(value)
        ).strftime("%d %B %Y, %I:%M %p")
    except (ValueError, TypeError):
        return str(value)


def build_styles():
    styles = getSampleStyleSheet()

    styles.add(
        ParagraphStyle(
            name="ReportSubtitle",
            parent=styles["Normal"],
            textColor=colors.HexColor("#64748B"),
            alignment=TA_CENTER,
            fontSize=9,
            spaceAfter=16,
        )
    )

    styles.add(
        ParagraphStyle(
            name="ReportBody",
            parent=styles["BodyText"],
            fontSize=9,
            leading=14,
            spaceAfter=5,
        )
    )

    styles.add(
        ParagraphStyle(
            name="CandidateHeading",
            parent=styles["Heading1"],
            textColor=colors.HexColor("#17324D"),
            fontSize=16,
            spaceAfter=10,
        )
    )

    return styles


def build_details_table(rows):
    table = Table(
        [
            [
                Paragraph(f"<b>{safe_text(label)}</b>", getSampleStyleSheet()["Normal"]),
                Paragraph(safe_text(value), getSampleStyleSheet()["Normal"]),
            ]
            for label, value in rows
        ],
        colWidths=[1.45 * inch, 5.1 * inch],
    )

    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EAF0F6")),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#17324D")),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ])
    )

    return table


def build_score_table(category_scores):
    rows = [["Category", "Score"]]

    if isinstance(category_scores, dict):
        for name, score in category_scores.items():
            rows.append([
                safe_text(name.replace("_", " ").title()),
                safe_text(score) + "%",
            ])

    if len(rows) == 1:
        rows.append(["No category scores available", "N/A"])

    table = Table(
        rows,
        colWidths=[4.5 * inch, 2.05 * inch],
    )

    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17324D")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
                colors.white,
                colors.HexColor("#F1F5F9"),
            ]),
            ("ALIGN", (1, 0), (1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ])
    )

    return table


def add_list_section(story, heading, values, empty_text, styles):
    story.append(Paragraph(heading, styles["Heading2"]))

    if isinstance(values, (list, tuple)):
        content = ", ".join(map(str, values)) if values else empty_text
    else:
        content = str(values) if values else empty_text

    story.append(
        Paragraph(safe_text(content), styles["ReportBody"])
    )
    story.append(Spacer(1, 8))


def create_pdf(
    result: dict,
    output: Path,
    title: str = "Rizzume Evaluation Report",
    metadata: dict | None = None,
) -> Path:

    metadata = metadata or {}
    output.parent.mkdir(parents=True, exist_ok=True)

    doc = SimpleDocTemplate(
        str(output),
        pagesize=letter,
        rightMargin=0.65 * inch,
        leftMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
    )

    styles = build_styles()
    story = []

    candidate = result.get("candidate") or {}
    if not isinstance(candidate, dict):
        candidate = {}

    details = [
        ["Candidate", candidate.get("name", "Not available")],
        ["Job Title", metadata.get("job_title", "Not available")],
        ["Company", metadata.get("company") or "Not specified"],
        ["Evaluation Date", format_date(metadata.get("created_at"))],
    ]

    story.append(Paragraph(safe_text(title), styles["Title"]))
    story.append(
        Paragraph("Resume Intelligence Report", styles["ReportSubtitle"])
    )

    story.append(Paragraph("Candidate & Job Details", styles["Heading2"]))
    story.append(build_details_table(details))
    story.append(Spacer(1, 18))

    story.append(
        Paragraph(
            f"<b>Overall Match Score:</b> "
            f"{safe_text(result.get('overall_score', 'N/A'))}%",
            styles["Heading2"],
        )
    )

    story.append(Spacer(1, 10))
    story.append(Paragraph("Category-wise Evaluation", styles["Heading2"]))
    story.append(build_score_table(result.get("category_scores") or {}))
    story.append(Spacer(1, 16))

    add_list_section(
        story,
        "Strengths",
        result.get("strengths"),
        "Unable to determine",
        styles,
    )

    add_list_section(
        story,
        "Areas for Improvement",
        result.get("gaps"),
        "None identified",
        styles,
    )

    limitations = result.get(
        "limitations",
        "This score indicates document alignment, not hiring probability or ability.",
    )

    story.append(Paragraph("Limitations", styles["Heading2"]))
    story.append(Paragraph(safe_text(limitations), styles["ReportBody"]))

    story.append(Spacer(1, 24))
    story.append(
        Paragraph(
            "Generated by Rizzume AI Resume Screening",
            styles["ReportSubtitle"],
        )
    )

    doc.build(story)
    return output


def create_recruiter_pdf(
    results: list[dict],
    output: Path,
    metadata: dict | None = None,
) -> Path:
    """Generate one combined PDF containing all recruiter candidate evaluations."""

    metadata = metadata or {}
    output.parent.mkdir(parents=True, exist_ok=True)

    doc = SimpleDocTemplate(
        str(output),
        pagesize=letter,
        rightMargin=0.65 * inch,
        leftMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
    )

    styles = build_styles()
    story = []

    job_title = metadata.get("job_title", "Not available")
    company = metadata.get("company") or "Not specified"
    evaluation_date = format_date(metadata.get("created_at"))

    # Main report heading
    story.append(
        Paragraph("Rizzume Recruiter Screening Report", styles["Title"])
    )
    story.append(
        Paragraph(
            "Combined Resume Evaluation & Candidate Comparison",
            styles["ReportSubtitle"],
        )
    )

    # Screening details
    story.append(
        Paragraph("Screening Details", styles["Heading2"])
    )

    story.append(
        build_details_table([
            ["Job Title", job_title],
            ["Company", company],
            ["Evaluation Date", evaluation_date],
            ["Total Candidates", len(results)],
        ])
    )

    story.append(Spacer(1, 20))

    # Candidate comparison and ranking
    story.append(
        Paragraph("Candidate Ranking & Comparison", styles["Heading2"])
    )

    comparison_rows = [
        ["Rank", "Candidate", "Overall Score", "Match Category"]
    ]

    for index, result in enumerate(results, start=1):
        candidate = result.get("candidate") or {}
        if not isinstance(candidate, dict):
            candidate = {}

        rank = result.get("rank", index)
        name = candidate.get("name", "Unknown candidate")
        score = result.get("overall_score", "N/A")
        category = result.get("match_category", "Not available")

        comparison_rows.append([
            safe_text(rank),
            Paragraph(safe_text(name), styles["ReportBody"]),
            safe_text(score) + "%",
            safe_text(category),
        ])

    if not results:
        comparison_rows.append(["-", "No candidates evaluated", "-", "-"])

    comparison_table = Table(
        comparison_rows,
        colWidths=[
            0.55 * inch,
            2.65 * inch,
            1.25 * inch,
            2.1 * inch,
        ],
        repeatRows=1,
    )

    comparison_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17324D")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
                colors.white,
                colors.HexColor("#F1F5F9"),
            ]),
            ("ALIGN", (0, 0), (0, -1), "CENTER"),
            ("ALIGN", (2, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ])
    )

    story.append(comparison_table)
    story.append(Spacer(1, 12))

    story.append(
        Paragraph(
            "Candidates are listed in descending order of overall match score. "
            "Scores indicate document alignment, not hiring probability or ability.",
            styles["ReportBody"],
        )
    )

    # Individual candidate summaries
    for index, result in enumerate(results, start=1):
        candidate = result.get("candidate") or {}
        if not isinstance(candidate, dict):
            candidate = {}

        rank = result.get("rank", index)
        name = candidate.get("name", "Unknown candidate")
        overall_score = result.get("overall_score", "N/A")
        match_category = result.get("match_category", "Not available")

        story.append(PageBreak())

        story.append(
            Paragraph(
                f"Candidate {safe_text(rank)}: {safe_text(name)}",
                styles["CandidateHeading"],
            )
        )

        story.append(
            build_details_table([
                ["Candidate", name],
                ["Rank", rank],
                ["Overall Match Score", f"{overall_score}%"],
                ["Match Category", match_category],
                ["Job Title", job_title],
                ["Company", company],
            ])
        )

        story.append(Spacer(1, 16))

        story.append(
            Paragraph("Category-wise Evaluation", styles["Heading2"])
        )
        story.append(
            build_score_table(result.get("category_scores") or {})
        )
        story.append(Spacer(1, 14))

        add_list_section(
            story,
            "Strengths",
            result.get("strengths"),
            "Unable to determine",
            styles,
        )

        add_list_section(
            story,
            "Areas for Improvement",
            result.get("gaps"),
            "None identified",
            styles,
        )

        limitations = result.get(
            "limitations",
            "This score indicates document alignment, not hiring probability or ability.",
        )

        story.append(
            Paragraph("Limitations", styles["Heading2"])
        )
        story.append(
            Paragraph(safe_text(limitations), styles["ReportBody"])
        )

    # Final footer
    story.append(Spacer(1, 20))
    story.append(
        Paragraph(
            "Generated by Rizzume AI Resume Screening",
            styles["ReportSubtitle"],
        )
    )

    doc.build(story)
    return output


def create_comparison_csv(
    results: list[dict],
    output: Path,
) -> Path:

    output.parent.mkdir(parents=True, exist_ok=True)

    with output.open(
        "w",
        newline="",
        encoding="utf-8",
    ) as handle:

        writer = csv.writer(handle)

        writer.writerow([
            "Candidate",
            "Overall",
            "Required Skills",
            "Preferred Skills",
            "Experience",
            "Education",
            "Strengths",
            "Gaps",
        ])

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
