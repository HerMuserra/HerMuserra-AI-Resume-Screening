import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, Check, FileCheck2, FileText, LoaderCircle, ShieldCheck,
  Sparkles, X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { apiFetch, responseError } from "../lib/api";
import { fileTypeLabel, formatFileSize } from "../lib/format";
import type { IndividualAnalysis } from "../types";
import { IndividualReport } from "../components/Results";
import {
  Alert, AnalysisWait, Dropzone, FormSection, Notice, PageHeading,
} from "../components/UI";

type UploadedResume = { file: File; text: string; status: "uploading" | "ready" | "error" } | null;

export default function Analyzer() {
  const [resume, setResume] = useState<UploadedResume>(null);
  const [jobText, setJobText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobFile, setJobFile] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const [analysis, setAnalysis] = useState<IndividualAnalysis | null>(null);

  useEffect(() => {
    if (analysis) window.scrollTo(0, 0);
  }, [analysis]);

  const canAnalyze = Boolean(
    resume?.status === "ready" &&
    resume.text.trim() &&
    jobText.trim() &&
    !loading &&
    !uploading
  );

  const uploadResume = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError("");
    setUploadNotice("");
    setUploading("resume");
    setResume({ file, text: "", status: "uploading" });
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await apiFetch("/api/upload/resume", { method: "POST", body: form });
      if (!response.ok) throw await responseError(response, "Resume upload failed.");
      const data = await response.json();
      setResume((current) => current?.file === file ? { ...current, text: data.text, status: "ready" } : current);
      setUploadNotice("Resume uploaded and ready to analyze.");
    } catch (reason) {
      setResume((current) => current?.file === file ? { ...current, status: "error" } : current);
      setError(reason instanceof Error ? reason.message : "Resume upload failed.");
    } finally {
      setUploading("");
    }
  };

  const uploadJob = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError("");
    setUploadNotice("");
    setUploading("job");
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
      setUploading("");
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!resume || !jobText.trim()) {
      setError("Add your resume and a job description to continue.");
      return;
    }
    if (resume.status !== "ready" || !resume.text.trim()) {
      setError("Wait for the resume to finish uploading before starting the analysis.");
      return;
    }
    setLoading(true);
    setError("");
    setUploadNotice("");
    try {
      const response = await apiFetch("/api/analyze/individual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume_text: resume.text, job_text: jobText, job_title: jobTitle, company }),
      });
      if (!response.ok) throw await responseError(response, "Analysis failed.");
      setAnalysis(await response.json() as IndividualAnalysis);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  if (analysis) {
    return <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35 }}><IndividualReport analysis={analysis} onBack={() => setAnalysis(null)} backLabel="Edit analysis" jobTitle={jobTitle} company={company} /></motion.div>;
  }

  return (
    <motion.div className="workspace-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageHeading eyebrow="FOR JOB SEEKERS" title={<>See how your story <span className="heading-accent">fits.</span></>} description="Add a resume and a role you’re considering. We’ll surface evidence and practical next steps.">
        <span className="privacy-chip"><ShieldCheck size={15} />Private, local analysis</span>
      </PageHeading>
      {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
      {uploadNotice && !error && <Notice>{uploadNotice}</Notice>}
      {loading && <AnalysisWait label="Reading your alignment…" detail="Comparing resume evidence with this role. You’ll see the results here when they’re ready." />}
      <form className="analyzer-form" onSubmit={submit}>
        <div className="analyzer-main">
          <FormSection number="01" title="Your resume" detail="Use your current resume. We only assess what it actually says.">
            <AnimatePresence initial={false}>
              {resume && <motion.div key={`${resume.file.name}-${resume.file.lastModified}`} className={`file-ready ${resume.status === "error" ? "file-error" : resume.status === "uploading" ? "file-pending" : ""}`} initial={{ opacity: 0, y: 8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: .98 }} layout>
                <div className="file-ready-icon">{resume.status === "error" ? <FileText size={21} /> : <FileCheck2 size={21} />}</div>
                <div className="file-ready-copy"><strong>{resume.file.name}</strong><span>{fileTypeLabel(resume.file)} · {formatFileSize(resume.file.size)} · {resume.status === "uploading" ? "Uploading and extracting text…" : resume.status === "error" ? "Upload failed · replace or retry this file" : "Uploaded and ready to analyze"}</span></div>
                <button type="button" className="icon-action" disabled={uploading === "resume"} onClick={() => { setResume(null); setUploadNotice(""); }} aria-label="Remove resume"><X size={18} /></button>
              </motion.div>}
            </AnimatePresence>
            <Dropzone label={resume ? "Replace resume" : "Add a resume"} onFiles={uploadResume} onError={setError} onNotice={setUploadNotice} disabled={uploading !== "" || loading} />
            <aside className="analyzer-aside">
              <div className="aside-note"><Sparkles size={17} /><div><strong>One clear comparison</strong><p>Your resume is evaluated against this role using the same evidence-based engine used for candidate screening.</p></div></div>
              <div className="aside-checks"><span><Check size={15} />Skill alignment</span><span><Check size={15} />Experience signals</span><span><Check size={15} />Evidence and next steps</span></div>
              <Link className="subtle-link" to="/job">Analyze the role on its own <ArrowRight size={14} /></Link>
            </aside>
          </FormSection>
          <FormSection number="02" title="The opportunity" detail="Paste the role details or add a document to define the comparison.">
            <div className="field-grid">
              <label className="field"><span>Job title <small>Optional</small></span><input className="text-input" placeholder="e.g. Product Designer" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} /></label>
              <label className="field"><span>Company <small>Optional</small></span><input className="text-input" placeholder="e.g. Acme Studio" value={company} onChange={(event) => setCompany(event.target.value)} /></label>
            </div>
            {!jobFile && <Dropzone label={uploading === "job" ? "Reading document…" : "Upload a job description"} onFiles={uploadJob} onError={setError} onNotice={setUploadNotice} disabled={uploading !== ""} />}
            {jobFile && <div className="file-ready compact-file"><div className="file-ready-icon"><FileText size={18} /></div><div className="file-ready-copy"><strong>{jobFile}</strong><span>Job description loaded</span></div><button type="button" className="icon-action" onClick={() => { setJobFile(""); setJobText(""); }} aria-label="Remove job description"><X size={17} /></button></div>}
            <label className="field description-field"><span>Job description <small>Paste text or edit extracted text</small></span><textarea className="text-input text-area" placeholder="Include responsibilities, required skills, and qualifications…" value={jobText} onChange={(event) => { setJobText(event.target.value); setJobFile(""); }} /></label>
            <div className="analyzer-submit-row">
              <button className={`button button-primary ${loading ? "is-loading" : ""}`} disabled={!canAnalyze} type="submit">
                {loading ? <><LoaderCircle className="spin" size={17} />Reading your alignment…</> : <><span>Analyze this resume</span><ArrowRight size={17} /></>}
              </button>
              <p className="form-footnote">A match score is an alignment indicator, not a hiring prediction.</p>
            </div>
          </FormSection>
        </div>
      </form>
    </motion.div>
  );
}
