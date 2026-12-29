import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, FileText, LoaderCircle, ShieldCheck, Users, X } from "lucide-react";
import { apiFetch, responseError } from "../lib/api";
import { fileTypeLabel, formatFileSize } from "../lib/format";
import type { ScreeningResult } from "../types";
import { ScreeningReport } from "../components/Results";
import { Alert, AnalysisWait, Dropzone, FormSection, Notice, PageHeading } from "../components/UI";

const DEFAULT_WEIGHTS = { required_skills: 35, preferred_skills: 15, experience: 25, education: 10, job_relevance: 15 };
const WEIGHT_LABELS: Array<[keyof typeof DEFAULT_WEIGHTS, string]> = [
  ["required_skills", "Required skills"],
  ["preferred_skills", "Preferred skills"],
  ["experience", "Relevant experience"],
  ["education", "Education"],
  ["job_relevance", "Job relevance"],
];

export default function Screener() {
  const [jobText, setJobText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobFile, setJobFile] = useState("");
  const [resumes, setResumes] = useState<File[]>([]);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [loading, setLoading] = useState(false);
  const [uploadingJob, setUploadingJob] = useState(false);
  const [error, setError] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const [screen, setScreen] = useState<ScreeningResult | null>(null);
  const reduceMotion = useReducedMotion();
  const totalWeight = Object.values(weights).reduce((sum, value) => sum + value, 0);

  useEffect(() => {
    if (screen) window.scrollTo(0, 0);
  }, [screen]);

  const uploadJob = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError("");
    setUploadNotice("");
    setUploadingJob(true);
    const form = new FormData();
    form.append("file", file);
    form.append("job_title", jobTitle);
    form.append("company", company);
    try {
      const response = await apiFetch("/api/upload/job", { method: "POST", body: form });
      if (!response.ok) throw await responseError(response, "Job description upload failed.");
      const data = await response.json();
      setJobText(data.text);
      setJobFile(data.filename);
      setUploadNotice("Job description uploaded and extracted.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Job description upload failed.");
    } finally {
      setUploadingJob(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!jobText.trim() || !resumes.length) {
      setError("Add a job description and at least one candidate resume.");
      return;
    }
    if (totalWeight !== 100) {
      setError("Adjust the criteria so that the total weight is exactly 100%.");
      return;
    }
    setLoading(true);
    setError("");
    setUploadNotice("");
    const form = new FormData();
    form.append("job_text", jobText);
    form.append("job_title", jobTitle);
    form.append("company", company);
    form.append("weights_json", JSON.stringify(weights));
    resumes.forEach((file) => form.append("files", file));
    try {
      const response = await apiFetch("/api/screen", { method: "POST", body: form });
      if (!response.ok) throw await responseError(response, "Candidate screening failed.");
      setScreen(await response.json() as ScreeningResult);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Candidate screening failed.");
    } finally {
      setLoading(false);
    }
  };

  if (screen) {
    return <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35 }}><ScreeningReport key={screen.session_id} screen={screen} onBack={() => setScreen(null)} jobTitle={jobTitle} company={company} /></motion.div>;
  }

  return (
    <motion.div className="workspace-page wide-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageHeading eyebrow="FOR RECRUITERS" title={<>Compare with <span className="heading-accent">context.</span></>} description="Set the role criteria, add candidate resumes, and review transparent, evidence-backed alignment.">
        <span className="privacy-chip"><ShieldCheck size={15} />Human-led evaluation</span>
      </PageHeading>
      {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
      {uploadNotice && !error && <Notice>{uploadNotice}</Notice>}
      {loading && <AnalysisWait label={`Evaluating ${resumes.length} resume${resumes.length === 1 ? "" : "s"}…`} detail="Parsing documents and comparing role evidence. Rankings will appear here when they’re ready." />}
      <form className="screen-form" onSubmit={submit}>
        <div className="screen-main">
          <FormSection number="01" title="Define the role" detail="Add context that applies consistently to every candidate.">
            <div className="field-grid">
              <label className="field"><span>Job title</span><input className="text-input" placeholder="e.g. Senior Data Analyst" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} /></label>
              <label className="field"><span>Company <small>Optional</small></span><input className="text-input" placeholder="Company name" value={company} onChange={(event) => setCompany(event.target.value)} /></label>
            </div>
            {!jobFile && <Dropzone label={uploadingJob ? "Reading job description…" : "Upload a job description"} onFiles={uploadJob} onError={setError} onNotice={setUploadNotice} disabled={uploadingJob || loading} />}
            {jobFile && <div className="file-ready compact-file"><div className="file-ready-icon"><FileText size={18} /></div><div className="file-ready-copy"><strong>{jobFile}</strong><span>Job description loaded</span></div><button type="button" className="icon-action" onClick={() => { setJobFile(""); setJobText(""); }} aria-label="Remove job description"><X size={17} /></button></div>}
            <label className="field description-field"><span>Job description <small>Paste text or refine extracted details</small></span><textarea className="text-input text-area" placeholder="Include responsibilities, must-have skills, and qualifications…" value={jobText} onChange={(event) => { setJobText(event.target.value); setJobFile(""); }} /></label>
          </FormSection>
          <FormSection number="02" title="Add candidates" detail="Compare resumes against this role. Duplicate documents are skipped.">
            <AnimatePresence initial={false}>
              {resumes.length > 0 && <motion.div className="file-list" layout>{resumes.map((file, index) => <motion.div className="candidate-file" key={`${file.name}-${file.lastModified}-${index}`} layout initial={reduceMotion ? false : { opacity: 0, x: -10, height: 0 }} animate={{ opacity: 1, x: 0, height: "auto" }} exit={{ opacity: 0, x: 12, height: 0, marginBottom: 0 }} transition={{ duration: reduceMotion ? 0 : .22 }}><span className="file-type-mark">{fileTypeLabel(file)}</span><span>{file.name}</span><small>{formatFileSize(file.size)}</small><button type="button" className="icon-action" onClick={() => setResumes((current) => current.filter((_, position) => position !== index))} aria-label={`Remove ${file.name}`}><X size={17} /></button></motion.div>)}</motion.div>}
            </AnimatePresence>
            <Dropzone multiple label="Add candidate resumes" onFiles={(files) => setResumes((current) => { const next = [...current]; for (const file of files) { if (!next.some((existing) => existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified)) next.push(file); } return next; })} onError={setError} onNotice={setUploadNotice} disabled={loading} />
            <p className="upload-count"><Users size={17} />{resumes.length} resume{resumes.length === 1 ? "" : "s"} in this screening</p>
          </FormSection>
        </div>
        <motion.aside className="weight-panel" initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : .42, delay: reduceMotion ? 0 : .12 }}>
          <div className="weight-panel-header"><span>03 / SCORING MODEL</span><h2>Set the emphasis.</h2><p>Adjust how much each category contributes. All weights must total 100%.</p></div>
          <div className="weight-controls">{WEIGHT_LABELS.map(([key, label]) => <label className="weight-control" key={key}><span>{label}<b>{weights[key]}%</b></span><input type="range" min="0" max="100" value={weights[key]} onChange={(event) => setWeights((current) => ({ ...current, [key]: Number(event.target.value) }))} aria-label={`${label} weight`} aria-valuetext={`${weights[key]} percent`} /></label>)}</div>
          <button type="button" className="reset-weights" onClick={() => setWeights(DEFAULT_WEIGHTS)}>Restore recommended weights</button>
          <div className={`weight-total ${totalWeight === 100 ? "total-valid" : "total-invalid"}`}><div><span>Total weight</span><strong>{totalWeight}%</strong></div><div className="total-track"><motion.i initial={reduceMotion ? false : { scaleX: 0 }} animate={{ scaleX: Math.min(totalWeight, 100) / 100 }} /></div>{totalWeight !== 100 && <small>Adjust categories to reach 100%.</small>}</div>
          <button className={`button button-primary button-wide screen-submit ${loading ? "is-loading" : ""}`} type="submit" disabled={loading || uploadingJob || totalWeight !== 100}>{loading ? <><LoaderCircle className="spin" size={17} />Evaluating {resumes.length} resumes</> : <>Screen candidates <ArrowRight size={17} /></>}</button>
          {loading && <div className="screening-progress"><span className="progress-pulse" /><span>Parsing resumes and comparing role evidence…</span></div>}
          <p className="form-footnote">Rankings show document alignment—not candidate worth or hiring decisions.</p>
          <div className="weight-assurance"><Check size={15} /><span>Same role. Same criteria. Clear evidence.</span></div>
        </motion.aside>
      </form>
    </motion.div>
  );
}
