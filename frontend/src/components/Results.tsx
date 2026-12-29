import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Download,
  FileText, LoaderCircle, Search, ShieldCheck, X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { downloadReport } from "../lib/api";
import { titleCase } from "../lib/format";
import type {
  AnalysisResult, Candidate, EvidenceItem, IndividualAnalysis,
  JobAnalysis, ScreeningResult,
} from "../types";
import { Alert, Eyebrow, PageHeading } from "./UI";

export function EvidenceExcerpts({ item }: { item: EvidenceItem }) {
  const excerpts = (item.evidence_details?.length
    ? item.evidence_details
    : (item.resume_evidence || []).map((text) => ({ text, section: null })))
    .slice(0, 2)
    .map((excerpt) => ({
      ...excerpt,
      text: excerpt.text.length > 250 ? `${excerpt.text.slice(0, 247)}...` : excerpt.text,
    }));

  if (!excerpts.length) return <p className="evidence-empty">No relevant resume evidence found.</p>;

  const renderExcerpt = (excerpt: { text: string; section: string | null }, index: number) => (
    <li key={`${excerpt.section || "resume"}-${index}`}>
      <span>{excerpt.text}</span>
      {excerpt.section && <small>{excerpt.section}</small>}
    </li>
  );

  return (
    <div className="evidence-excerpts">
      <ul>{renderExcerpt(excerpts[0], 0)}</ul>
      {excerpts.length > 1 && <details><summary>Show {excerpts.length - 1} more excerpt{excerpts.length > 2 ? "s" : ""}</summary><ul>{excerpts.slice(1).map(renderExcerpt)}</ul></details>}
      {item.matching_explanation && <small className="evidence-explanation">{item.matching_explanation}</small>}
    </div>
  );
}

export function ScoreSummary({ result }: { result: AnalysisResult }) {
  const score = useMotionValue(0);
  const roundedScore = useTransform(score, (value) => Math.round(value));
  const reduceMotion = useReducedMotion();
  const numericScore = Math.max(0, Math.min(100, Number(result.overall_score) || 0));

  useEffect(() => {
    const controls = animate(score, numericScore, { duration: reduceMotion ? 0 : 1.1, ease: "easeOut" });
    return controls.stop;
  }, [numericScore, reduceMotion, score]);

  return (
    <section className="score-summary" aria-label="Overall alignment score">
      <div className="score-main">
        <span className="score-label">OVERALL ALIGNMENT</span>
        <div className="score-gauge">
          <svg viewBox="0 0 112 112" aria-hidden="true">
            <circle className="gauge-track" cx="56" cy="56" r="48" />
            <motion.circle
              className="gauge-value"
              cx="56" cy="56" r="48"
              initial={reduceMotion ? false : { strokeDashoffset: 301.59 }}
              animate={{ strokeDashoffset: 301.59 * (1 - numericScore / 100) }}
              transition={{ duration: reduceMotion ? 0 : 1.2, ease: [.22, 1, .36, 1] }}
            />
          </svg>
          <div className="score-value"><motion.span>{roundedScore}</motion.span><small>%</small></div>
        </div>
        <strong>{result.match_category}</strong>
        <p>Alignment indicator—not a probability of getting hired.</p>
      </div>
      <div className="score-breakdown">
        <div className="score-breakdown-title">Category breakdown</div>
        {Object.entries(result.category_scores || {}).map(([key, value], index) => (
          <motion.div className="score-row" key={key} initial={reduceMotion ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduceMotion ? 0 : .35, delay: reduceMotion ? 0 : .08 + Math.min(index, 4) * .05 }}>
            <span>{titleCase(key)}</span>
            <div className="score-track"><motion.i initial={reduceMotion ? false : { scaleX: 0 }} animate={{ scaleX: Math.min(100, Number(value)) / 100 }} transition={{ duration: reduceMotion ? 0 : .7, delay: reduceMotion ? 0 : .15 }} /></div>
            <b>{String(value)}%</b>
          </motion.div>
        ))}
        <div className="completeness-line"><span>Resume data completeness</span><b>{result.data_completeness}</b></div>
      </div>
    </section>
  );
}

export function SkillGroup({ title, items = [], tone, delay = 0 }: {
  title: string;
  items?: string[];
  tone: "match" | "gap" | "preferred" | "neutral";
  delay?: number;
}) {
  const labels = { match: "Demonstrated", gap: "Not demonstrated", preferred: "Preferred gap", neutral: "Identified" };
  const reduceMotion = useReducedMotion();
  return (
    <motion.div className={`skill-group skill-${tone}`} initial={reduceMotion ? false : { opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .25 }} transition={{ duration: reduceMotion ? 0 : .35, delay: reduceMotion ? 0 : delay }} layout>
      <div className="skill-group-heading"><span>{title}</span><small>{labels[tone]}</small></div>
      <div className="skill-chips">{items.length ? items.map((item) => <span className="skill-chip" key={item}>{item}</span>) : <span className="muted-copy">Nothing identified</span>}</div>
    </motion.div>
  );
}

function EvidenceList({ items }: { items: EvidenceItem[] }) {
  const reduceMotion = useReducedMotion();
  return <div className="evidence-list">{items.map((item, index) => (
    <motion.article className="evidence-row" key={`${item.requirement}-${index}`} initial={reduceMotion ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduceMotion ? 0 : .3, delay: reduceMotion ? 0 : Math.min(index * .045, .35) }}>
      <div className="evidence-index">{String(index + 1).padStart(2, "0")}</div>
      <div className="evidence-content"><strong>{item.requirement}</strong><EvidenceExcerpts item={item} /></div>
      <span className={`status-tag ${item.status === "Meets requirement" ? "status-positive" : "status-neutral"}`}>{item.status}</span>
    </motion.article>
  ))}</div>;
}

function ExportButton({ label, compactLabel, onClick, loading = false, disabled = false, primary = false }: {
  label: string;
  compactLabel?: string;
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  primary?: boolean;
}) {
  return <button className={`button ${primary ? "button-primary" : "button-secondary"} export-action`} type="button" onClick={onClick} disabled={disabled || loading} aria-label={loading ? `Preparing ${label}` : label}>
    {loading ? <LoaderCircle className="spin" size={16} /> : <Download size={16} />}
    <span className="export-label-full">{loading ? "Preparing…" : label}</span>
    <span className="export-label-compact">{compactLabel || label}</span>
  </button>;
}

function ReportError({ error, onDismiss }: { error: string; onDismiss: () => void }) {
  return error ? <Alert onDismiss={onDismiss}>{error}</Alert> : null;
}

export function IndividualReport({ analysis, onBack, backLabel = "Back to history", jobTitle, company }: {
  analysis: IndividualAnalysis;
  onBack?: () => void;
  backLabel?: string;
  jobTitle?: string;
  company?: string;
}) {
  const [reporting, setReporting] = useState<"pdf" | "json" | null>(null);
  const [error, setError] = useState("");
  const result = analysis.result;
  const role = jobTitle || analysis.job_title || "Role analysis";
  const roleCompany = company || analysis.company || "";

  const exportReport = async (format: "pdf" | "json") => {
    if (!analysis.session_id) {
      setError("The analysis session ID is missing. Please run the analysis again.");
      return;
    }
    setReporting(format);
    setError("");
    try {
      await downloadReport(
        format === "pdf" ? "/api/report/pdf" : "/api/report/json",
        { session_id: analysis.session_id },
        format === "pdf" ? "resume-analysis.pdf" : "resume-analysis.json",
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Report generation failed.");
    } finally {
      setReporting(null);
    }
  };

  return (
    <div className="workspace-page report-page">
      <div className="results-topline">
        {onBack ? <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16} />{backLabel}</button> : <Link className="back-link" to="/history"><ArrowLeft size={16} />Back to history</Link>}
        <div className="inline-actions">
          <ExportButton label="PDF report" compactLabel="PDF" loading={reporting === "pdf"} disabled={reporting !== null} onClick={() => exportReport("pdf")} />
          <ExportButton label="JSON" compactLabel="JSON" loading={reporting === "json"} disabled={reporting !== null} onClick={() => exportReport("json")} />
        </div>
      </div>
      <ReportError error={error} onDismiss={() => setError("")} />
      <PageHeading eyebrow={`${role.toUpperCase()}${roleCompany ? ` · ${roleCompany}` : ""}`} title="Your alignment, in focus." description="A practical read of the experience and skills visible in your resume." />
      <ScoreSummary result={result} />
      <section className="results-section">
        <div className="section-title-row"><div><Eyebrow>SKILLS AT A GLANCE</Eyebrow><h2>What the resume shows</h2></div><span className="result-count">{result.matched_skills.length} matched</span></div>
        <div className="skills-board">
          <SkillGroup title="Matched skills" items={result.matched_skills} tone="match" />
          <SkillGroup title="Missing required" items={result.missing_skills} tone="gap" delay={.07} />
          <SkillGroup title="Missing preferred" items={result.missing_preferred_skills} tone="preferred" delay={.14} />
        </div>
        {result.partially_matched_skills?.length > 0 && <div className="partial-note"><strong>Possible supporting mentions:</strong> {result.partially_matched_skills.join(", ")}</div>}
      </section>
      <section className="results-section evidence-section">
        <div className="section-title-row"><div><Eyebrow>TRACEABLE REASONS</Eyebrow><h2>Evidence from your resume</h2></div><span className="result-count">{result.evidence?.length || 0} requirements</span></div>
        <EvidenceList items={result.evidence || []} />
      </section>
      <div className="insight-columns">
        <section className="insight-block"><Eyebrow>WHAT STANDS OUT</Eyebrow><h2>Strengths</h2>{result.strengths?.length ? <ul>{result.strengths.map((item, index) => <li key={`${item}-${index}`}><Check size={15} />{item}</li>)}</ul> : <p className="muted-copy">Unable to determine from the submitted text.</p>}</section>
        <section className="insight-block"><Eyebrow>WAYS TO STRENGTHEN THE STORY</Eyebrow><h2>Improvement opportunities</h2>{result.improvements?.length ? <ul>{result.improvements.map((item, index) => <li key={`${item}-${index}`}><ArrowRight size={15} />{item}</li>)}</ul> : <p className="muted-copy">No specific suggestions were identified.</p>}</section>
      </div>
      <p className="limitations-note"><ShieldCheck size={15} />{result.limitations || "Suggestions are based on the submitted text. Verify every detail; never add experience or skills you cannot support."}</p>
    </div>
  );
}

export function JobAnalysisDetails({ job }: { job: JobAnalysis }) {
  return (
    <div className="job-analysis-results">
      <section className="results-section">
        <div className="section-title-row"><div><Eyebrow>ROLE SIGNALS</Eyebrow><h2>Skills the role calls for</h2></div></div>
        <div className="skills-board job-skills-board">
          <SkillGroup title="Required skills" items={job.required_skills} tone="match" />
          <SkillGroup title="Preferred skills" items={job.preferred_skills} tone="preferred" delay={.07} />
          <SkillGroup title="Important keywords" items={job.important_keywords} tone="neutral" delay={.14} />
        </div>
      </section>
      <div className="job-detail-grid">
        <section className="insight-block"><Eyebrow>EXPERIENCE</Eyebrow><h2>What to look for</h2><ul className="plain-list">{job.experience_requirements?.length ? job.experience_requirements.map((item, index) => <li key={`${item}-${index}`}>{item}</li>) : <li className="muted-copy">No specific experience requirement identified.</li>}</ul></section>
        <section className="insight-block"><Eyebrow>EDUCATION</Eyebrow><h2>Qualifications</h2><ul className="plain-list">{job.education_requirements?.length ? job.education_requirements.map((item, index) => <li key={`${item}-${index}`}>{item}</li>) : <li className="muted-copy">No specific education requirement identified.</li>}</ul></section>
        <section className="insight-block"><Eyebrow>RESPONSIBILITIES</Eyebrow><h2>Day-to-day signals</h2><ul className="plain-list">{job.responsibilities?.length ? job.responsibilities.map((item, index) => <li key={`${item}-${index}`}>{item}</li>) : <li className="muted-copy">No specific responsibilities identified.</li>}</ul></section>
        <section className="insight-block"><Eyebrow>REQUIREMENTS</Eyebrow><h2>Role context</h2><ul className="plain-list">{job.qualifications?.length ? job.qualifications.map((item, index) => <li key={`${item}-${index}`}>{item}</li>) : <li className="muted-copy">No specific qualifications identified.</li>}</ul></section>
      </div>
      <p className="limitations-note"><FileText size={15} />Extracted from the submitted job description. Review the original text for full context.</p>
    </div>
  );
}

function CandidateDetail({ candidate, onClose }: { candidate: Candidate; onClose: () => void }) {
  return (
    <motion.section className="candidate-detail" key={candidate.rank} initial={{ opacity: 0, height: 0, y: 10 }} animate={{ opacity: 1, height: "auto", y: 0 }} exit={{ opacity: 0, height: 0, y: -8 }} transition={{ duration: .25 }}>
      <div className="candidate-detail-heading"><div><Eyebrow>DETAILED EVALUATION · RANK #{candidate.rank}</Eyebrow><h2>{candidate.candidate.name}</h2><p>{candidate.overall_score}% overall alignment · {candidate.data_completeness} data completeness</p></div><button className="icon-action" type="button" onClick={onClose} aria-label="Close candidate details"><X size={18} /></button></div>
      <div className="candidate-detail-grid">
        <div><SkillGroup title="Matched skills" items={candidate.matched_skills} tone="match" /><div className="detail-gap"><SkillGroup title="Missing required" items={candidate.missing_skills} tone="gap" delay={.07} /></div></div>
        <div className="candidate-evidence"><strong>Resume evidence</strong>{candidate.evidence?.length ? candidate.evidence.map((item, index) => <div className="candidate-evidence-item" key={`${item.requirement}-${index}`}><b>{item.requirement}</b><EvidenceExcerpts item={item} /></div>) : <p className="muted-copy">No evidence was identified.</p>}</div>
      </div>
    </motion.section>
  );
}

type SortKey = "rank" | "overall_score" | "required_skills" | "experience";
const EMPTY_CANDIDATES: Candidate[] = [];

export function ScreeningReport({ screen, onBack, jobTitle, company }: {
  screen: ScreeningResult;
  onBack?: () => void;
  jobTitle?: string;
  company?: string;
}) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [reporting, setReporting] = useState<"pdf" | "json" | "csv" | null>(null);
  const [error, setError] = useState("");
  const reduceMotion = useReducedMotion();
  const allCandidates = screen.candidates || EMPTY_CANDIDATES;
  const role = jobTitle || screen.job_title || "Candidate comparison";
  const roleCompany = company || screen.company || "";

  const candidates = useMemo(() => {
    const filtered = allCandidates.filter((candidate) => candidate.candidate.name.toLowerCase().includes(query.toLowerCase()));
    return [...filtered].sort((a, b) => {
      const left = sortKey === "required_skills" || sortKey === "experience" ? a.category_scores[sortKey] : a[sortKey];
      const right = sortKey === "required_skills" || sortKey === "experience" ? b.category_scores[sortKey] : b[sortKey];
      return (Number(left) - Number(right)) * (sortDirection === "asc" ? 1 : -1);
    });
  }, [allCandidates, query, sortKey, sortDirection]);

  const setSort = (key: SortKey) => {
    if (sortKey === key) setSortDirection((direction) => direction === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDirection(key === "rank" ? "asc" : "desc"); }
  };
  const sortIcon = (key: SortKey) => sortKey !== key ? null : sortDirection === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;

  const exportReport = async (format: "pdf" | "json" | "csv", candidate?: Candidate) => {
    if (!screen.session_id) {
      setError("The screening session ID is missing. Please run the screening again.");
      return;
    }
    const selected = candidate || selectedCandidate || candidates[0];
    if (format === "pdf" && !selected) {
      setError("There are no candidate results to export.");
      return;
    }
    setReporting(format);
    setError("");
    try {
      await downloadReport(
        `/api/report/${format}`,
        { session_id: screen.session_id, ...(format === "pdf" && selected ? { candidate_rank: selected.rank } : {}) },
        format === "pdf" ? "candidate-evaluation.pdf" : format === "csv" ? "candidate-comparison.csv" : "screening.json",
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Report generation failed.");
    } finally {
      setReporting(null);
    }
  };

  return (
    <div className="workspace-page wide-page report-page">
      <div className="results-topline">
        {onBack ? <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16} />Back to screening setup</button> : <Link className="back-link" to="/history"><ArrowLeft size={16} />Back to history</Link>}
        <div className="inline-actions">
          <ExportButton label="Candidate PDF" compactLabel="PDF" loading={reporting === "pdf"} disabled={reporting !== null || !candidates.length} onClick={() => exportReport("pdf")} />
          <ExportButton label="JSON" compactLabel="JSON" loading={reporting === "json"} disabled={reporting !== null} onClick={() => exportReport("json")} />
          <ExportButton label="Export CSV" compactLabel="CSV" primary loading={reporting === "csv"} disabled={reporting !== null} onClick={() => exportReport("csv")} />
        </div>
      </div>
      <ReportError error={error} onDismiss={() => setError("")} />
      <PageHeading eyebrow="SCREENING RESULTS" title={role} description={`${allCandidates.length} candidate${allCandidates.length === 1 ? "" : "s"} evaluated against the same role. Results support human review; no candidate is automatically rejected.`} />
      {screen.duplicate_count > 0 && <div className="inline-notice"><Check size={16} />{screen.duplicate_count} duplicate file{screen.duplicate_count === 1 ? "" : "s"} skipped.</div>}
      <div className="screening-summary">
        <div><span>ROLE</span><strong>{role}</strong>{roleCompany && <small>{roleCompany}</small>}</div>
        <div><span>PROCESSED</span><strong>{allCandidates.length}</strong><small>candidate resumes</small></div>
        <div><span>RANKING</span><strong>Weighted alignment</strong><small>Highest score first</small></div>
      </div>
      <AnimatePresence mode="wait">{selectedCandidate && <CandidateDetail candidate={selectedCandidate} onClose={() => setSelectedCandidate(null)} />}</AnimatePresence>
      <div className="table-tools"><label className="search-field"><Search size={16} /><span className="visually-hidden">Find a candidate</span><input placeholder="Find a candidate" value={query} onChange={(event) => setQuery(event.target.value)} /></label><span>{candidates.length} of {allCandidates.length} shown</span></div>
      <div className="candidate-table-wrap" tabIndex={0} role="region" aria-label="Candidate comparison table">
        <table className="candidate-table">
          <thead><tr>
            <th aria-sort={sortKey === "rank" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => setSort("rank")}>Rank {sortIcon("rank")}</button></th>
            <th>Candidate</th>
            <th aria-sort={sortKey === "overall_score" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => setSort("overall_score")}>Overall {sortIcon("overall_score")}</button></th>
            <th className="optional-table-column" aria-sort={sortKey === "required_skills" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => setSort("required_skills")}>Required skills {sortIcon("required_skills")}</button></th>
            <th className="optional-table-column" aria-sort={sortKey === "experience" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}><button type="button" onClick={() => setSort("experience")}>Experience {sortIcon("experience")}</button></th>
            <th className="optional-table-column">Strengths & gaps</th><th aria-label="Actions" />
          </tr></thead>
          <tbody>{candidates.map((candidate, index) => (
            <motion.tr key={`${candidate.rank}-${candidate.candidate.name}`} layout="position" initial={reduceMotion ? false : { opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduceMotion ? 0 : .22, delay: reduceMotion ? 0 : Math.min(index * .03, .25) }} className={selectedCandidate?.rank === candidate.rank ? "selected-row" : ""}>
              <td><span className="rank-marker">{String(candidate.rank).padStart(2, "0")}</span></td>
              <td><strong className="candidate-name">{candidate.candidate.name}</strong><small className="candidate-completeness">Data completeness: {candidate.data_completeness}</small></td>
              <td><span className="table-score">{candidate.overall_score}%</span></td>
              <td className="optional-table-column"><span className="table-metric">{candidate.category_scores.required_skills}%</span></td>
              <td className="optional-table-column"><span className="table-metric">{candidate.category_scores.experience}%</span></td>
              <td className="optional-table-column"><span className="table-insight"><b>+</b> {candidate.strengths.slice(0, 2).join(", ") || "Not identified"}<br /><b className="gap-symbol">−</b> {candidate.gaps.slice(0, 2).join(", ") || "No gaps identified"}</span></td>
              <td><button className="table-action" type="button" onClick={() => setSelectedCandidate(candidate)}>{selectedCandidate?.rank === candidate.rank ? "Viewing" : "View details"}<ArrowRight size={14} /></button></td>
            </motion.tr>
          ))}</tbody>
        </table>
        {!candidates.length && <div className="empty-inline">{allCandidates.length ? "No candidates match that search." : "No readable candidate resumes were processed."}</div>}
      </div>
    </div>
  );
}
