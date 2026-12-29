
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  AnimatePresence, MotionConfig, animate, motion, useInView, useMotionValue,
  useReducedMotion, useTransform,
} from "framer-motion";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, CircleAlert,
  ClipboardList, Download, FileCheck2, FileText,
  LoaderCircle, Menu, Search, ShieldCheck, Sparkles, Upload, Users, X,
} from "lucide-react";
import { BrandLockup } from "./components/Brand";

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const GUEST_TOKEN_KEY = "rizzume_guest_token";

let guestTokenPromise: Promise<string> | null = null;

async function getGuestToken(): Promise<string> {
  const existingToken = localStorage.getItem(GUEST_TOKEN_KEY);

  if (existingToken) {
    return existingToken;
  }

  if (!guestTokenPromise) {
    guestTokenPromise = (async () => {
      const response = await fetch(`${API}/api/guest/session`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Could not create your guest session. Please try again.");
      }

      const data = await response.json();

      if (!data.token || data.token_type !== "bearer") {
        throw new Error("The server returned an invalid guest session.");
      }

      localStorage.setItem(GUEST_TOKEN_KEY, data.token);

      return data.token as string;
    })().finally(() => {
      guestTokenPromise = null;
    });
  }

  return guestTokenPromise;
}

async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = await getGuestToken();

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  return fetch(`${API}${path}`, {
    ...options,
    headers,
  });
}

type UploadedResume = { file: File; text: string; status: "uploading" | "ready" | "error" } | null;
type EvidenceExcerpt = { text: string; section: string | null };
type EvidenceItem = {
  requirement: string;
  resume_evidence: string[];
  evidence_details?: EvidenceExcerpt[];
  status: string;
  matching_explanation?: string;
};
type Candidate = {
  rank: number;
  candidate: { name: string };
  overall_score: number;
  category_scores: Record<string, number>;
  strengths: string[];
  gaps: string[];
  matched_skills: string[];
  missing_skills: string[];
  partially_matched_skills: string[];
  missing_preferred_skills: string[];
  evidence: EvidenceItem[];
  data_completeness: string;
};

function EvidenceExcerpts({ item }: { item: EvidenceItem }) {
  const excerpts = (item.evidence_details?.length
    ? item.evidence_details
    : (item.resume_evidence || []).map((text) => ({ text, section: null })))
    .slice(0, 2)
    .map((excerpt) => ({
      ...excerpt,
      text: excerpt.text.length > 250 ? `${excerpt.text.slice(0, 247)}...` : excerpt.text,
    }));

  if (!excerpts.length) {
    return <p className="evidence-empty">No relevant resume evidence found.</p>;
  }

  const renderExcerpt = (excerpt: EvidenceExcerpt, index: number) => (
    <li key={`${excerpt.section || "resume"}-${index}`}>
      <span>{excerpt.text}</span>
      {excerpt.section && <small>{excerpt.section}</small>}
    </li>
  );

  return (
    <div className="evidence-excerpts">
      <ul>{renderExcerpt(excerpts[0], 0)}</ul>
      {excerpts.length > 1 && (
        <details>
          <summary>Show {excerpts.length - 1} more excerpt</summary>
          <ul>{excerpts.slice(1).map(renderExcerpt)}</ul>
        </details>
      )}
      {item.matching_explanation && <small className="evidence-explanation">{item.matching_explanation}</small>}
    </div>
  );
}

async function downloadReport(path: string, payload: unknown, filename: string) {
  const response = await apiFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail || "Report generation failed.");
  }

  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PageFrame({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="Rizzumé home" onClick={() => setMenuOpen(false)}>
            <BrandLockup />
          </Link>
          <button className="mobile-menu-toggle" onClick={() => setMenuOpen((value) => !value)} aria-label="Toggle navigation" aria-expanded={menuOpen}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <nav className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
            <NavLink to="/" end onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "is-active" : ""}`}>{({ isActive }) => <>{isActive && <motion.span className="nav-active-indicator" layoutId="nav-indicator" transition={{ type: "spring", stiffness: 430, damping: 34 }} />}<span className="nav-link-label">Home</span></>}</NavLink>
            <NavLink to="/analyze" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "is-active" : ""}`}>{({ isActive }) => <>{isActive && <motion.span className="nav-active-indicator" layoutId="nav-indicator" transition={{ type: "spring", stiffness: 430, damping: 34 }} />}<span className="nav-link-label">Resume Analyzer</span></>}</NavLink>
            <NavLink to="/screen" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "is-active" : ""}`}>{({ isActive }) => <>{isActive && <motion.span className="nav-active-indicator" layoutId="nav-indicator" transition={{ type: "spring", stiffness: 430, damping: 34 }} />}<span className="nav-link-label">Resume Screener</span></>}</NavLink>
            <NavLink to="/dashboard" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "is-active" : ""}`}>{({ isActive }) => <>{isActive && <motion.span className="nav-active-indicator" layoutId="nav-indicator" transition={{ type: "spring", stiffness: 430, damping: 34 }} />}<span className="nav-link-label">Workspace</span></>}</NavLink>
            <NavLink to="/history" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "is-active" : ""}`}>{({ isActive }) => <>{isActive && <motion.span className="nav-active-indicator" layoutId="nav-indicator" transition={{ type: "spring", stiffness: 430, damping: 34 }} />}<span className="nav-link-label">History</span></>}</NavLink>
          </nav>
          <span className="header-note">Resume intelligence, made practical.</span>
        </div>
      </header>
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: reduceMotion ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.main>
      </AnimatePresence>
      <footer className="site-footer">
        <div className="footer-inner">
          <Link to="/" className="footer-brand" aria-label="Rizzumé by HerMuserra">
            <BrandLockup />
            <span className="footer-credit">by HerMuserra</span>
          </Link>
          <p>Evidence-led tools for clearer career decisions.</p>
        </div>
      </footer>
    </div>
  );
}

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, amount: 0.18 });
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 26, scale: .99 }}
      animate={visible ? { opacity: 1, y: 0, scale: 1 } : undefined}
      transition={{ duration: reduceMotion ? 0 : .58, delay: reduceMotion ? 0 : delay, ease: [.22, 1, .36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

function PageHeading({ eyebrow, title, description, children }: { eyebrow: string; title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function Alert({ children, onDismiss }: { children: string; onDismiss?: () => void }) {
  return (
    <div className="alert" role="alert">
      <CircleAlert size={18} />
      <span>{children}</span>
      {onDismiss && <button className="alert-dismiss" onClick={onDismiss} aria-label="Dismiss error"><X size={16} /></button>}
    </div>
  );
}

function Dropzone({ multiple = false, onFiles, label, disabled = false }: {
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label: string;
  disabled?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const process = (files: FileList | File[]) => {
    const accepted = Array.from(files);
    const invalid = accepted.filter((file) => !/\.(pdf|docx|txt)$/i.test(file.name) || file.size > 10 * 1024 * 1024);
    const valid = accepted.filter((file) => !invalid.includes(file));
    if (invalid.length) {
      window.dispatchEvent(new CustomEvent("rizzume-upload-error", {
        detail: `${invalid.map((file) => file.name).join(", ")} ${invalid.length === 1 ? "is" : "are"} unsupported. Choose PDF, DOCX or TXT files up to 10 MB each.`,
      }));
    }
    if (valid.length) {
      onFiles(multiple ? valid : valid.slice(0, 1));
      window.dispatchEvent(new CustomEvent("rizzume-upload-success", {
        detail: `${valid.length} file${valid.length === 1 ? "" : "s"} selected.`,
      }));
    }
  };
  return (
    <div
      className={`upload-zone ${dragging ? "is-dragging" : ""} ${disabled ? "is-disabled" : ""}`}
      onDragOver={(event) => { event.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => { event.preventDefault(); setDragging(false); if (!disabled) process(event.dataTransfer.files); }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt"
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          if (event.currentTarget.files) process(event.currentTarget.files);
          event.currentTarget.value = "";
        }}
        aria-label={label}
      />
      <button
        type="button"
        className="upload-trigger"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        aria-label={label}
      >
        <span className="upload-icon"><Upload size={22} /></span>
        <span className="upload-copy">
          <strong>{label}</strong>
          <span>Drop files here, or <span className="text-button">browse files</span></span>
          <small>PDF, DOCX or TXT · Up to 10 MB per file</small>
        </span>
        <span className="upload-accept">PDF <i>·</i> DOCX <i>·</i> TXT</span>
      </button>
    </div>
  );
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function fileTypeLabel(file: File) {
  return file.name.split(".").pop()?.toUpperCase() || "FILE";
}

function FormSection({ number, title, detail, children }: { number: string; title: string; detail?: string; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.section
      className="form-section"
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: .12 }}
      transition={{ duration: reduceMotion ? 0 : .42, delay: reduceMotion ? 0 : (Number(number) - 1) * .06 }}
    >
      <div className="form-section-heading">
        <span className="step-number">{number}</span>
        <div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>
      </div>
      {children}
    </motion.section>
  );
}

function Home() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const heroWords = ["Make", "your", "next", "move"];
  return (
    <div className="landing">
      <section className="landing-hero">
        <div className="landing-copy">
          <Eyebrow>HERMUSERRA · RESUME INTELLIGENCE</Eyebrow>
          <motion.h1 aria-label="Make your next move with clarity.">
            {heroWords.map((word, index) => (
              <motion.span
                className="hero-word"
                key={word}
                initial={reduceMotion ? false : { opacity: 0, y: 38, rotateX: -22 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ duration: reduceMotion ? 0 : .62, delay: reduceMotion ? 0 : .08 + index * .09, ease: [.22, 1, .36, 1] }}
              >
                {word}
              </motion.span>
            ))}
            <motion.span
              className="hero-line hero-highlight"
              initial={reduceMotion ? false : { opacity: 0, y: 32, clipPath: "inset(0 0 100% 0)" }}
              animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
              transition={{ duration: reduceMotion ? 0 : .8, delay: reduceMotion ? 0 : .48, ease: [.22, 1, .36, 1] }}
            >with clarity.</motion.span>
          </motion.h1>
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : .58, delay: reduceMotion ? 0 : .66 }}
          >Understand how your experience aligns with opportunity. Rizzumé turns resumes and job descriptions into practical, evidence-backed insight—for people building a career and teams evaluating talent.</motion.p>
          <motion.div
            className="landing-actions"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : .5, delay: reduceMotion ? 0 : .83 }}
          >
            <motion.button className="button button-primary" whileHover={reduceMotion ? undefined : { y: -4, scale: 1.025 }} whileTap={reduceMotion ? undefined : { scale: .97 }} onClick={() => navigate("/analyze")}>Analyze my resume <ArrowRight size={17} /></motion.button>
            <motion.button className="button button-quiet" whileHover={reduceMotion ? undefined : { x: 4 }} whileTap={reduceMotion ? undefined : { scale: .98 }} onClick={() => navigate("/screen")}>Explore candidate screening</motion.button>
          </motion.div>
          <div className="trust-line"><ShieldCheck size={16} /><span>Private by default. Processed locally. Built for human judgment.</span></div>
        </div>
        <motion.div
          className="landing-visual"
          aria-label="Illustration of the shared resume intelligence workflow"
          initial={reduceMotion ? false : { opacity: 0, y: 42, rotate: 2, scale: .96 }}
          animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
          transition={{ duration: reduceMotion ? 0 : .85, delay: reduceMotion ? 0 : .18, ease: [.22, 1, .36, 1] }}
          whileHover={reduceMotion ? undefined : { y: -6, rotate: -.4, transition: { duration: .3 } }}
        >
          <div className="visual-topline"><span>ALIGNMENT BRIEF</span><span>01 / 02</span></div>
          <div className="visual-paper">
            <div className="paper-heading"><div className="paper-avatar"><FileText size={17} /></div><div><strong>Resume + role</strong><span>One shared intelligence engine</span></div><FileCheck2 size={19} /></div>
            <div className="paper-rule" />
            <div className="paper-stat"><div><span>WHAT WE LOOK FOR</span><strong>Evidence, not guesswork.</strong></div><Sparkles size={20} /></div>
            <div className="paper-flow"><span>Resume</span><b>+</b><span>Role</span><ArrowRight size={13} /><strong>Evidence</strong></div>
            <motion.div className="paper-evidence" initial={reduceMotion ? false : { opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduceMotion ? 0 : .8 }}><span className="evidence-dot" /><span>Skills and qualifications</span><b>Compare</b></motion.div>
            <motion.div className="paper-evidence" initial={reduceMotion ? false : { opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduceMotion ? 0 : .98 }}><span className="evidence-dot evidence-dot-muted" /><span>Experience and evidence</span><b>Review</b></motion.div>
          </div>
          <div className="visual-caption"><span>01</span> A clearer view of what's already there.</div>
        </motion.div>
      </section>
      <Reveal>
      <section className="pathways">
        <div className="pathway-intro">
          <Eyebrow>ONE INTELLIGENCE ENGINE</Eyebrow>
          <h2>Two ways to move forward.</h2>
          <p>Choose the workflow that fits your work. Both are grounded in the same transparent evaluation engine.</p>
        </div>
        <motion.button className="pathway pathway-seeker" onClick={() => navigate("/analyze")} initial={reduceMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .28 }} whileHover={reduceMotion ? undefined : { y: -6, scale: 1.012, transition: { duration: .22 } }} whileTap={reduceMotion ? undefined : { scale: .985, transition: { duration: .12 } }} transition={{ duration: reduceMotion ? 0 : .42, delay: reduceMotion ? 0 : .06 }}>
          <span className="pathway-index">01 / FOR JOB SEEKERS</span>
          <span className="pathway-title">Resume Analyzer</span>
          <span className="pathway-description">See what your resume demonstrates, where the gaps are, and how to make relevant experience easier to find.</span>
          <span className="pathway-cta">Check my alignment <ArrowRight size={18} /></span>
        </motion.button>
        <motion.button className="pathway pathway-recruiter" onClick={() => navigate("/screen")} initial={reduceMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .28 }} whileHover={reduceMotion ? undefined : { y: -6, scale: 1.012, transition: { duration: .22 } }} whileTap={reduceMotion ? undefined : { scale: .985, transition: { duration: .12 } }} transition={{ duration: reduceMotion ? 0 : .42, delay: reduceMotion ? 0 : .13 }}>
          <span className="pathway-index">02 / FOR RECRUITERS</span>
          <span className="pathway-title">Resume Screener</span>
          <span className="pathway-description">Compare multiple candidates against one job description using configurable criteria and resume evidence.</span>
          <span className="pathway-cta">Compare candidates <ArrowRight size={18} /></span>
        </motion.button>
      </section>
      </Reveal>
      <Reveal delay={.1}>
      <section className="principle-strip">
        <div><span>01</span><strong>Evidence first</strong><p>Every match is tied to information in the submitted resume.</p></div>
        <div><span>02</span><strong>Human in control</strong><p>Scores support review—they never make a hiring decision.</p></div>
        <div><span>03</span><strong>Private by design</strong><p>Documents stay local and are not sent to external AI services.</p></div>
      </section>
      </Reveal>
    </div>
  );
}

function SkillGroup({ title, items, tone, delay = 0 }: { title: string; items: string[]; tone: "match" | "gap" | "preferred"; delay?: number }) {
  const labels = { match: "Demonstrated", gap: "Not demonstrated", preferred: "Preferred gap" };
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={`skill-group skill-${tone}`}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: .35 }}
      transition={{ duration: reduceMotion ? 0 : .38, delay: reduceMotion ? 0 : delay }}
      layout
    >
      <div className="skill-group-heading"><span>{title}</span><small>{labels[tone]}</small></div>
      <div className="skill-chips">{items?.length ? items.map((item) => <span className="skill-chip" key={item}>{item}</span>) : <span className="muted-copy">Nothing identified</span>}</div>
    </motion.div>
  );
}

function ScoreSummary({ result }: { result: any }) {
  const score = useMotionValue(0);
  const roundedScore = useTransform(score, (value) => Math.round(value));
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    const controls = animate(score, Number(result.overall_score) || 0, {
      duration: reduceMotion ? 0 : 1.15,
      ease: "easeOut",
    });
    return controls.stop;
  }, [reduceMotion, result.overall_score, score]);
  return (
    <section className="score-summary">
      <div className="score-main">
        <span className="score-label">OVERALL ALIGNMENT</span>
        <div className="score-gauge">
          <svg viewBox="0 0 112 112" aria-hidden="true">
            <circle className="gauge-track" cx="56" cy="56" r="48" />
            <motion.circle
              className="gauge-value"
              cx="56" cy="56" r="48"
              initial={reduceMotion ? false : { strokeDashoffset: 301.59 }}
              animate={{ strokeDashoffset: 301.59 * (1 - Math.max(0, Math.min(100, Number(result.overall_score) || 0)) / 100) }}
              transition={{ duration: reduceMotion ? 0 : 1.25, ease: [.22, 1, .36, 1] }}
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
          <motion.div className="score-row" key={key} initial={reduceMotion ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduceMotion ? 0 : .38, delay: reduceMotion ? 0 : .08 + Math.min(index, 4) * .055 }}>
            <span>{key.replaceAll("_", " ")}</span>
            <div className="score-track"><i style={{ width: `${Math.min(100, Number(value))}%` }} /></div>
            <b>{String(value)}%</b>
          </motion.div>
        ))}
        <div className="completeness-line"><span>Resume data completeness</span><b>{result.data_completeness}</b></div>
      </div>
    </section>
  );
}

function Analyzer() {
  const [resume, setResume] = useState<UploadedResume>(null);
  const [jobText, setJobText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobFile, setJobFile] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const [analysis, setAnalysis] = useState<any>(null);
  const [reporting, setReporting] = useState(false);
  const canAnalyze = Boolean(
    resume?.status === "ready" &&
    resume.text.trim() &&
    jobText.trim() &&
    !loading &&
    !uploading
  );

  useEffect(() => {
    const onUploadError = (event: Event) => setError((event as CustomEvent<string>).detail);
    const onUploadSuccess = (event: Event) => {
      setError("");
      setUploadNotice((event as CustomEvent<string>).detail);
    };
    window.addEventListener("rizzume-upload-error", onUploadError);
    window.addEventListener("rizzume-upload-success", onUploadSuccess);
    return () => {
      window.removeEventListener("rizzume-upload-error", onUploadError);
      window.removeEventListener("rizzume-upload-success", onUploadSuccess);
    };
  }, []);

  const uploadResume = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(""); setUploadNotice(""); setUploading("resume");
    setResume({ file, text: "", status: "uploading" });
    const form = new FormData(); form.append("file", file);
    try {
      const response = await apiFetch("/api/upload/resume", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Resume upload failed.");
      setResume((current) => current?.file === file ? { ...current, text: data.text, status: "ready" } : current);
      setUploadNotice("Resume uploaded and ready to analyze.");
    } catch (reason) {
      setResume((current) => current?.file === file ? { ...current, status: "error" } : current);
      setError(reason instanceof Error ? reason.message : "Resume upload failed.");
    }
    finally { setUploading(""); }
  };

  const uploadJob = async (files: File[]) => {
    setError(""); setUploadNotice(""); setUploading("job");
    const form = new FormData(); form.append("file", files[0]); form.append("job_title", jobTitle); form.append("company", company);
    try {
      const response = await apiFetch("/api/upload/job", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Job description upload failed.");
      setJobText(data.text); setJobFile(data.filename);
      setUploadNotice("Job description uploaded and extracted.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Job description upload failed."); }
    finally { setUploading(""); }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!resume || !jobText.trim()) { setError("Add your resume and a job description to continue."); return; }
    if (resume.status !== "ready" || !resume.text.trim()) { setError("Wait for the resume to finish uploading before starting the analysis."); return; }
    setLoading(true); setError("");
    try {
      const response = await apiFetch("/api/analyze/individual", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume_text: resume.text, job_text: jobText, job_title: jobTitle, company }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Analysis failed.");
      setAnalysis(data);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Analysis failed."); }
    finally { setLoading(false); }
  };

  const exportPdf = async () => {
    if (!analysis?.session_id) {
      setError("The analysis session ID is missing. Please run the analysis again.");
      return;
    }

    setReporting(true);
    try {
      await downloadReport(
        "/api/report/pdf",
        { session_id: analysis.session_id },
        "resume-analysis.pdf"
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Report generation failed.");
    } finally {
      setReporting(false);
    }
  };

  if (analysis) {
    const result = analysis.result;
    return (
      <div className="workspace-page">
        <div className="results-topline">
          <button className="back-link" onClick={() => setAnalysis(null)}><ArrowLeft size={16} /> Edit analysis</button>
          <button className="button button-secondary" disabled={reporting} onClick={exportPdf}>{reporting ? <LoaderCircle className="spin" size={16} /> : <Download size={16} />}{reporting ? "Preparing report" : "Download PDF"}</button>
        </div>
        <PageHeading eyebrow={`${jobTitle || "ROLE ANALYSIS"}${company ? ` · ${company}` : ""}`} title="Your alignment, in focus." description="A practical read of the experience and skills visible in your resume." />
        <ScoreSummary result={result} />
        <section className="results-section">
          <div className="section-title-row"><div><Eyebrow>SKILLS AT A GLANCE</Eyebrow><h2>What the resume shows</h2></div></div>
          <div className="skills-board">
            <SkillGroup title="Matched skills" items={result.matched_skills} tone="match" delay={0} />
            <SkillGroup title="Missing required" items={result.missing_skills} tone="gap" delay={.07} />
            <SkillGroup title="Missing preferred" items={result.missing_preferred_skills} tone="preferred" delay={.14} />
          </div>
          {result.partially_matched_skills?.length > 0 && <div className="partial-note"><strong>Possible supporting mentions:</strong> {result.partially_matched_skills.join(", ")}</div>}
        </section>
        <section className="results-section evidence-section">
          <div className="section-title-row"><div><Eyebrow>TRACEABLE REASONS</Eyebrow><h2>Evidence from your resume</h2></div><span className="result-count">{result.evidence?.length || 0} requirements</span></div>
          <div className="evidence-list">
            {result.evidence?.map((item: any, index: number) => (
                <motion.article className="evidence-row" key={`${item.requirement}-${index}`} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .32, delay: Math.min(index * .055, .4) }}>
                <div className="evidence-index">{String(index + 1).padStart(2, "0")}</div>
                <div className="evidence-content"><strong>{item.requirement}</strong><EvidenceExcerpts item={item} /></div>
                <span className={`status-tag ${item.status === "Meets requirement" ? "status-positive" : "status-neutral"}`}>{item.status}</span>
              </motion.article>
            ))}
          </div>
        </section>
        <div className="insight-columns">
          <section className="insight-block"><Eyebrow>WHAT STANDS OUT</Eyebrow><h2>Strengths</h2>{result.strengths?.length ? <ul>{result.strengths.map((item: string, index: number) => <li key={index}><Check size={15} />{item}</li>)}</ul> : <p className="muted-copy">Unable to determine from the submitted text.</p>}</section>
          <section className="insight-block"><Eyebrow>WAYS TO STRENGTHEN THE STORY</Eyebrow><h2>Improvement opportunities</h2>{result.improvements?.length ? <ul>{result.improvements.map((item: string, index: number) => <li key={index}><ArrowRight size={15} />{item}</li>)}</ul> : <p className="muted-copy">No specific suggestions were identified.</p>}</section>
        </div>
        <p className="limitations-note"><ShieldCheck size={15} /> Suggestions are based on the submitted text. Verify every detail; never add experience or skills you cannot support.</p>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="FOR JOB SEEKERS" title="See how your story fits." description="Add a resume and a role you're considering. We'll surface evidence and practical next steps." >
        <span className="privacy-chip"><ShieldCheck size={15} /> Private, local analysis</span>
      </PageHeading>
      {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
      {uploadNotice && !error && <div className="upload-notice" role="status"><Check size={17} />{uploadNotice}</div>}
      <form className="analyzer-form" onSubmit={submit}>
        <div className="analyzer-main">
          <FormSection number="01" title="Your resume" detail="Use your current resume. We only assess what it actually says.">
            <AnimatePresence initial={false}>
            {resume && (
              <motion.div key={`${resume.file.name}-${resume.file.lastModified}`} className={`file-ready ${resume.status === "error" ? "file-error" : resume.status === "uploading" ? "file-pending" : ""}`} initial={{ opacity: 0, y: 10, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: .98 }} layout>
                <div className="file-ready-icon"><FileCheck2 size={21} /></div>
                <div className="file-ready-copy"><strong>{resume.file.name}</strong><span>{fileTypeLabel(resume.file)} · {formatFileSize(resume.file.size)} · {resume.status === "uploading" ? "Uploading and extracting text…" : resume.status === "error" ? "Upload failed · replace or retry this file" : "Uploaded and ready to analyze"}</span></div>
                <button type="button" className="icon-action" onClick={() => { setResume(null); setUploadNotice(""); }} aria-label="Remove resume"><X size={18} /></button>
              </motion.div>
            )}
            </AnimatePresence>
            <Dropzone label={resume ? "Replace resume" : "Add a resume"} onFiles={uploadResume} disabled={uploading !== "" || loading} />
            <aside className="analyzer-aside">
              <div className="aside-note"><Sparkles size={17} /><div><strong>One clear comparison</strong><p>Your resume is evaluated against this role using the same evidence-based engine used for candidate screening.</p></div></div>
              <div className="aside-checks"><span><Check size={15} />Skill alignment</span><span><Check size={15} />Experience signals</span><span><Check size={15} />Evidence and next steps</span></div>
            </aside>
          </FormSection>
          <FormSection number="02" title="The opportunity" detail="Paste the role details or add a document to define the comparison.">
            <div className="field-grid">
              <label className="field"><span>Job title <small>Optional</small></span><input className="text-input" placeholder="e.g. Product Designer" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} /></label>
              <label className="field"><span>Company <small>Optional</small></span><input className="text-input" placeholder="e.g. Acme Studio" value={company} onChange={(event) => setCompany(event.target.value)} /></label>
            </div>
            {!jobFile && <Dropzone label={uploading === "job" ? "Reading document…" : "Upload a job description"} onFiles={uploadJob} disabled={uploading !== ""} />}
            {jobFile && <div className="file-ready compact-file"><div className="file-ready-icon"><FileText size={18} /></div><div className="file-ready-copy"><strong>{jobFile}</strong><span>Job description loaded</span></div><button type="button" className="icon-action" onClick={() => { setJobFile(""); setJobText(""); }} aria-label="Remove job description"><X size={17} /></button></div>}
            <label className="field description-field"><span>Job description <small>Paste text or edit extracted text</small></span><textarea className="text-input text-area" placeholder="Include responsibilities, required skills, and qualifications…" value={jobText} onChange={(event) => { setJobText(event.target.value); setJobFile(""); }} /></label>
            <div className="analyzer-submit-row">
              <button className={`button button-primary ${loading ? "is-loading" : ""}`} disabled={!canAnalyze} type="submit">
                {loading ? <><LoaderCircle className="spin" size={17} /> Reading your alignment…</> : <><span className="analyzer-submit-label">Analyze this resume</span><ArrowRight size={17} /></>}
              </button>
              <p className="form-footnote">A match score is an alignment indicator, not a hiring prediction.</p>
            </div>
          </FormSection>
        </div>
      </form>
    </div>
  );
}

const DEFAULT_WEIGHTS = { required_skills: 35, preferred_skills: 15, experience: 25, education: 10, job_relevance: 15 };
const WEIGHT_LABELS: Array<[keyof typeof DEFAULT_WEIGHTS, string]> = [
  ["required_skills", "Required skills"],
  ["preferred_skills", "Preferred skills"],
  ["experience", "Relevant experience"],
  ["education", "Education"],
  ["job_relevance", "Job relevance"],
];

function Screener() {
  const [jobText, setJobText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [resumes, setResumes] = useState<File[]>([]);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [loading, setLoading] = useState(false);
  const [uploadingJob, setUploadingJob] = useState(false);
  const [error, setError] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const [screen, setScreen] = useState<any>(null);
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<"rank" | "overall_score" | "required_skills" | "experience">("rank");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [reporting, setReporting] = useState(false);
  const reduceMotion = useReducedMotion();
  const totalWeight = Object.values(weights).reduce((sum, value) => sum + value, 0);

  useEffect(() => {
    const onUploadError = (event: Event) => setError((event as CustomEvent<string>).detail);
    const onUploadSuccess = (event: Event) => {
      setError("");
      setUploadNotice((event as CustomEvent<string>).detail);
    };
    window.addEventListener("rizzume-upload-error", onUploadError);
    window.addEventListener("rizzume-upload-success", onUploadSuccess);
    return () => {
      window.removeEventListener("rizzume-upload-error", onUploadError);
      window.removeEventListener("rizzume-upload-success", onUploadSuccess);
    };
  }, []);

  const uploadJob = async (files: File[]) => {
    setError(""); setUploadingJob(true);
    const form = new FormData(); form.append("file", files[0]); form.append("job_title", jobTitle); form.append("company", company);
    try {
      const response = await apiFetch("/api/upload/job", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Job description upload failed.");
      setJobText(data.text);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Job description upload failed."); }
    finally { setUploadingJob(false); }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!jobText.trim() || !resumes.length) { setError("Add a job description and at least one candidate resume."); return; }
    if (totalWeight !== 100) { setError("Adjust the criteria so that the total weight is exactly 100%."); return; }
    setLoading(true); setError(""); setUploadNotice(""); setSelectedCandidate(null);
    const form = new FormData();
    form.append("job_text", jobText); form.append("job_title", jobTitle); form.append("company", company); form.append("weights_json", JSON.stringify(weights));
    resumes.forEach((file) => form.append("files", file));
    try {
      const response = await apiFetch("/api/screen", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Candidate screening failed.");
      setScreen(data);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Candidate screening failed."); }
    finally { setLoading(false); }
  };

  const candidates: Candidate[] = useMemo(() => {
    if (!screen?.candidates) return [];
    const filtered = screen.candidates.filter((candidate: Candidate) => candidate.candidate.name.toLowerCase().includes(query.toLowerCase()));
    return [...filtered].sort((a, b) => {
      const left = sortKey === "required_skills" || sortKey === "experience" ? a.category_scores[sortKey] : a[sortKey];
      const right = sortKey === "required_skills" || sortKey === "experience" ? b.category_scores[sortKey] : b[sortKey];
      return (Number(left) - Number(right)) * (sortDirection === "asc" ? 1 : -1);
    });
  }, [screen, query, sortKey, sortDirection]);

  const setSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDirection((direction) => direction === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDirection(key === "rank" ? "asc" : "desc"); }
  };
  const sortIcon = (key: typeof sortKey) => sortKey !== key ? null : sortDirection === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />;

  const exportPdf = async () => {
    const candidate = selectedCandidate || candidates[0];

    if (!candidate) {
      setError("There are no candidate results to export.");
      return;
    }

    if (!screen?.session_id) {
      setError("The screening session ID is missing. Please run the screening again.");
      return;
    }

    setReporting(true);
    try {
      await downloadReport(
        "/api/report/pdf",
        {
          session_id: screen.session_id,
          candidate_rank: candidate.rank,
        },
        "candidate-evaluation.pdf"
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Report generation failed.");
    } finally {
      setReporting(false);
    }
  };

  if (screen) {
    return (
      <div className="workspace-page wide-page">
        <div className="results-topline"><button className="back-link" onClick={() => setScreen(null)}><ArrowLeft size={16} /> Back to screening setup</button>
          <div className="inline-actions">
            <button className="button button-secondary export-action" aria-label={reporting ? "Preparing Candidate PDF" : "Download Candidate PDF"} disabled={reporting || !candidates.length} onClick={exportPdf}>
              {reporting ? <LoaderCircle className="spin" size={16} /> : <Download size={16} />}
              <span className="export-label-full">{reporting ? "Preparing report" : "Candidate PDF"}</span>
              <span className="export-label-compact">PDF</span>
            </button>
            <button
              className="button button-secondary export-action"
              aria-label="Download JSON"
              onClick={() =>
                downloadReport(
                  "/api/report/json",
                  { session_id: screen.session_id },
                  "screening.json"
                ).catch((reason) => setError(reason instanceof Error ? reason.message : "Report generation failed."))
              }
            >
              <Download size={16} />
              <span className="export-label-full">JSON</span>
              <span className="export-label-compact">JSON</span>
            </button>
            <button
              className="button button-primary export-action"
              aria-label="Export CSV"
              onClick={() =>
                downloadReport(
                  "/api/report/csv",
                  { session_id: screen.session_id },
                  "candidate-comparison.csv"
                ).catch((reason) => setError(reason instanceof Error ? reason.message : "Report generation failed."))
              }
            >
              <Download size={16} />
              <span className="export-label-full">Export CSV</span>
              <span className="export-label-compact">CSV</span>
            </button>
          </div>
        </div>
        <PageHeading eyebrow="SCREENING RESULTS" title={jobTitle || "Candidate comparison"} description={`${screen.candidates.length} candidates evaluated against the same role. Results support human review; no candidate is automatically rejected.`} />
        {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
        {uploadNotice && !error && <div className="upload-notice" role="status"><Check size={17} />{uploadNotice}</div>}
        {screen.duplicate_count > 0 && <div className="inline-notice"><Check size={16} /> {screen.duplicate_count} duplicate file{screen.duplicate_count === 1 ? "" : "s"} skipped.</div>}
        <div className="screening-summary">
          <div><span>ROLE</span><strong>{jobTitle || "Untitled role"}</strong>{company && <small>{company}</small>}</div>
          <div><span>PROCESSED</span><strong>{screen.candidates.length}</strong><small>candidate resumes</small></div>
          <div><span>RANKING</span><strong>Weighted alignment</strong><small>Highest score first</small></div>
        </div>
        <AnimatePresence mode="wait">
        {selectedCandidate && <motion.section className="candidate-detail" key={selectedCandidate.rank} initial={{ opacity: 0, height: 0, y: 12 }} animate={{ opacity: 1, height: "auto", y: 0 }} exit={{ opacity: 0, height: 0, y: -8 }} transition={{ duration: .28 }}>
          <div className="candidate-detail-heading"><div><Eyebrow>DETAILED EVALUATION · RANK #{selectedCandidate.rank}</Eyebrow><h2>{selectedCandidate.candidate.name}</h2></div><button className="icon-action" onClick={() => setSelectedCandidate(null)} aria-label="Close candidate details"><X size={18} /></button></div>
          <div className="candidate-detail-grid"><div><SkillGroup title="Matched skills" items={selectedCandidate.matched_skills} tone="match" /><div className="detail-gap"><SkillGroup title="Missing required" items={selectedCandidate.missing_skills} tone="gap" delay={.07} /></div></div><div className="candidate-evidence"><strong>Resume evidence</strong>{selectedCandidate.evidence.map((item, index) => <div className="candidate-evidence-item" key={`${item.requirement}-${index}`}><b>{item.requirement}</b><EvidenceExcerpts item={item} /></div>)}</div></div>
        </motion.section>}
        </AnimatePresence>
        <div className="table-tools"><label className="search-field"><Search size={16} /><input placeholder="Find a candidate" value={query} onChange={(event) => setQuery(event.target.value)} /></label><span>{candidates.length} of {screen.candidates.length} shown</span></div>
        <div className="candidate-table-wrap">
          <table className="candidate-table">
            <thead><tr>
              <th><button onClick={() => setSort("rank")}>Rank {sortIcon("rank")}</button></th>
              <th>Candidate</th>
              <th><button onClick={() => setSort("overall_score")}>Overall {sortIcon("overall_score")}</button></th>
              <th><button onClick={() => setSort("required_skills")}>Required skills {sortIcon("required_skills")}</button></th>
              <th><button onClick={() => setSort("experience")}>Experience {sortIcon("experience")}</button></th>
              <th>Strengths & gaps</th><th aria-label="Actions" />
            </tr></thead>
            <tbody>{candidates.map((candidate, index) => (
              <motion.tr key={`${candidate.rank}-${candidate.candidate.name}`} layout="position" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .24, delay: Math.min(index * .035, .3) }} className={selectedCandidate?.rank === candidate.rank ? "selected-row" : ""}>
                <td><span className="rank-marker">{String(candidate.rank).padStart(2, "0")}</span></td>
                <td><strong className="candidate-name">{candidate.candidate.name}</strong><small className="candidate-completeness">Data completeness: {candidate.data_completeness}</small></td>
                <td><span className="table-score">{candidate.overall_score}%</span></td>
                <td><span className="table-metric">{candidate.category_scores.required_skills}%</span></td>
                <td><span className="table-metric">{candidate.category_scores.experience}%</span></td>
                <td><span className="table-insight"><b>+</b> {candidate.strengths.slice(0, 2).join(", ") || "Not identified"}<br /><b className="gap-symbol">−</b> {candidate.gaps.slice(0, 2).join(", ") || "No gaps identified"}</span></td>
                <td><button className="table-action" onClick={() => setSelectedCandidate(candidate)}>{selectedCandidate?.rank === candidate.rank ? "Viewing" : "View details"} <ArrowRight size={14} /></button></td>
              </motion.tr>
            ))}</tbody>
          </table>
          {!candidates.length && <div className="empty-inline">{screen.candidates.length ? "No candidates match that search." : "No readable candidate resumes were processed."}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-page wide-page">
      <PageHeading eyebrow="FOR RECRUITERS" title="Compare with context." description="Set the role criteria, add candidate resumes, and review transparent, evidence-backed alignment." >
        <span className="privacy-chip"><ShieldCheck size={15} /> Human-led evaluation</span>
      </PageHeading>
      {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
      <form className="screen-form" onSubmit={submit}>
        <div className="screen-main">
          <FormSection number="01" title="Define the role" detail="Add context that applies consistently to every candidate.">
            <div className="field-grid">
              <label className="field"><span>Job title</span><input className="text-input" placeholder="e.g. Senior Data Analyst" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} /></label>
              <label className="field"><span>Company <small>Optional</small></span><input className="text-input" placeholder="Company name" value={company} onChange={(event) => setCompany(event.target.value)} /></label>
            </div>
            <Dropzone label={uploadingJob ? "Reading job description…" : "Upload a job description"} onFiles={uploadJob} disabled={uploadingJob} />
            <label className="field description-field"><span>Job description <small>Paste text or refine extracted details</small></span><textarea className="text-input text-area" placeholder="Include responsibilities, must-have skills, and qualifications…" value={jobText} onChange={(event) => setJobText(event.target.value)} /></label>
          </FormSection>
          <FormSection number="02" title="Add candidates" detail="Compare resumes against this role. Duplicate documents are skipped.">
            <AnimatePresence initial={false}>
              {resumes.length > 0 && <motion.div className="file-list" layout>
                {resumes.map((file, index) => <motion.div
                  className="candidate-file"
                  key={`${file.name}-${file.lastModified}-${index}`}
                  layout
                  initial={{ opacity: 0, x: -12, height: 0 }}
                  animate={{ opacity: 1, x: 0, height: "auto" }}
                  exit={{ opacity: 0, x: 16, height: 0, marginBottom: 0 }}
                  transition={{ duration: .24 }}
                >
                  <span className="file-type-mark">{fileTypeLabel(file)}</span>
                  <span>{file.name}</span>
                  <small>{formatFileSize(file.size)}</small>
                  <button type="button" className="icon-action" onClick={() => setResumes((current) => current.filter((_, position) => position !== index))} aria-label={`Remove ${file.name}`}><X size={17} /></button>
                </motion.div>)}
              </motion.div>}
            </AnimatePresence>
            <Dropzone multiple label="Add candidate resumes" onFiles={(files) => setResumes((current) => {
              const next = [...current];
              for (const file of files) {
                if (!next.some((existing) => existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified)) next.push(file);
              }
              return next;
            })} disabled={loading} />
            <p className="upload-count"><Users size={17} /> {resumes.length} resume{resumes.length === 1 ? "" : "s"} in this screening</p>
          </FormSection>
        </div>
        <motion.aside
          className="weight-panel"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: .12 }}
          transition={{ duration: reduceMotion ? 0 : .42, delay: reduceMotion ? 0 : .12 }}
        >
          <div className="weight-panel-header"><span>03 / SCORING MODEL</span><h2>Set the emphasis.</h2><p>Adjust how much each category contributes. All weights must total 100%.</p></div>
          <div className="weight-controls">{WEIGHT_LABELS.map(([key, label]) => (
            <label className="weight-control" key={key}>
              <span>{label}<b>{weights[key]}%</b></span>
              <input type="range" min="0" max="100" value={weights[key]} onChange={(event) => setWeights((current) => ({ ...current, [key]: Number(event.target.value) }))} aria-label={`${label} weight`} />
            </label>
          ))}</div>
          <button type="button" className="reset-weights" onClick={() => setWeights(DEFAULT_WEIGHTS)}>Restore recommended weights</button>
          <div className={`weight-total ${totalWeight === 100 ? "total-valid" : "total-invalid"}`}><div><span>Total weight</span><strong>{totalWeight}%</strong></div><div className="total-track"><i style={{ width: `${Math.min(totalWeight, 100)}%` }} /></div>{totalWeight !== 100 && <small>Adjust categories to reach 100%.</small>}</div>
          <button className={`button button-primary button-wide screen-submit ${loading ? "is-loading" : ""}`} type="submit" disabled={loading || uploadingJob || totalWeight !== 100}>
            {loading ? <><LoaderCircle className="spin" size={17} /> Evaluating {resumes.length} resumes</> : <>Screen candidates <ArrowRight size={17} /></>}
          </button>
          {loading && <div className="screening-progress"><span className="progress-pulse" /><span>Parsing resumes and comparing role evidence…</span></div>}
          <p className="form-footnote">Rankings show document alignment—not candidate worth or hiring decisions.</p>
        </motion.aside>
      </form>
    </div>
  );
}

function Dashboard() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/api/history").then(async (response) => {
      if (!response.ok) throw new Error("Could not load workspace activity.");
      setHistory(await response.json());
    }).catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load activity.")).finally(() => setLoading(false));
  }, []);

  const individuals = history.filter((item) => item.workflow_type === "individual");
  const screenings = history.filter((item) => item.workflow_type === "recruiter");

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="YOUR WORKSPACE" title="A clear view of your work." description="Return to recent analyses and screening sessions." />
      {error && <Alert>{error}</Alert>}
      {loading ? <div className="loading-inline"><LoaderCircle className="spin" size={20} /> Loading workspace…</div> : <>
        {history.length > 0 && <div className="workspace-summary">
          <div><span>INDIVIDUAL ANALYSES</span><strong>{individuals.length}</strong></div>
          <div><span>SCREENING SESSIONS</span><strong>{screenings.length}</strong></div>
          <div><span>RESUMES PROCESSED</span><strong>{history.reduce((sum, item) => sum + item.resume_count, 0)}</strong></div>
        </div>}
        <section className="history-section">
          <div className="section-title-row"><div><Eyebrow>RECENT ACTIVITY</Eyebrow><h2>Your saved sessions</h2></div><Link className="subtle-link" to="/history">View full history <ArrowRight size={15} /></Link></div>
          {history.length ? <SessionList sessions={history.slice(0, 6)} /> : !error && <EmptyState title="Nothing here yet." text="Your completed resume analyses and candidate screenings will appear here." />}
        </section>
      </>}
    </div>
  );
}

function SessionList({ sessions, onDelete, onOpen }: { sessions: any[]; onDelete?: (id: string) => void; onOpen?: (id: string) => void }) {
  return <div className="session-list">{sessions.map((item) => (
    <div className="session-row" key={item.id}>
      <div className={`session-type-icon ${item.workflow_type === "recruiter" ? "session-recruiter" : ""}`}>{item.workflow_type === "recruiter" ? <Users size={17} /> : <FileText size={17} />}</div>
      <div className="session-info"><strong>{item.job_title || "Untitled role"}</strong><span>{item.company || "Company not specified"} · {item.resume_count} resume{item.resume_count === 1 ? "" : "s"}</span></div>
      <span className="session-type-label">{item.workflow_type === "recruiter" ? "Screener" : "Analyzer"}</span>
      <span className="session-summary">{item.summary}</span>
      <time>{new Date(item.created_at).toLocaleDateString()}</time>
      {(onOpen || onDelete) && <div className="session-row-actions">
        {onOpen && <button className="session-open-button" onClick={() => onOpen(item.id)}>Open <ArrowRight size={13} /></button>}
        {onDelete && <button className="icon-action delete-action" onClick={() => onDelete(item.id)} aria-label={`Delete ${item.job_title} session`}><X size={16} /></button>}
      </div>}
    </div>
  ))}</div>;
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-mark"><ClipboardList size={23} /></div><h3>{title}</h3><p>{text}</p>{action}</div>;
}

function HistoryPage() {
  const [history, setHistory] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    apiFetch("/api/history")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load session history.");
        const sessions = await response.json();
        if (active) setHistory(sessions);
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load session history."); })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, []);

  const remove = async (id: string) => {
    try {
      const response = await apiFetch(`/api/history/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error((await response.json()).detail || "Could not delete this session.");
      setHistory((items) => items.filter((item) => item.id !== id));
      if (selected?.session_id === id) setSelected(null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete this session."); }
  };

  const open = async (id: string) => {
    try {
      const response = await apiFetch(`/api/history/${id}`);
      if (!response.ok) throw new Error((await response.json()).detail || "Could not open this session.");
      setSelected(await response.json());
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not open this session."); }
  };

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="YOUR WORKSPACE" title="History, not clutter." description="Open a past session or remove it from your local history." />
      {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
      {selected && <section className="session-preview"><div className="session-preview-top"><div><Eyebrow>{selected.workflow_type === "recruiter" ? "SCREENING SESSION" : "INDIVIDUAL ANALYSIS"}</Eyebrow><h2>{selected.job_title}</h2></div><button className="icon-action" onClick={() => setSelected(null)} aria-label="Close details"><X size={18} /></button></div><pre>{JSON.stringify(selected, null, 2)}</pre></section>}
      {loading ? <div className="loading-inline"><LoaderCircle className="spin" size={20} /> Loading history…</div> : history.length ? <section className="history-section"><div className="section-title-row"><div><Eyebrow>ALL SESSIONS</Eyebrow><h2>{history.length} saved session{history.length === 1 ? "" : "s"}</h2></div></div><SessionList sessions={history} onDelete={remove} onOpen={open} /></section> : !error && <EmptyState title="No saved sessions." text="Completed analyses and screenings are saved here on this device." action={<Link className="button button-primary" to="/analyze">Start an analysis <ArrowRight size={16} /></Link>} />}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <PageFrame>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/analyze" element={<Analyzer />} />
          <Route path="/screen" element={<Screener />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </PageFrame>
    </MotionConfig>
  );
}
