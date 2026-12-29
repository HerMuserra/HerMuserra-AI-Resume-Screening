import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, FileText, LoaderCircle, ShieldCheck, X } from "lucide-react";
import { Link } from "react-router-dom";
import { apiFetch, responseError } from "../lib/api";
import type { JobAnalysis } from "../types";
import { JobAnalysisDetails } from "../components/Results";
import { Alert, AnalysisWait, Dropzone, FormSection, Notice, PageHeading } from "../components/UI";

export default function JobAnalysisPage() {
  const [jobText, setJobText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobFile, setJobFile] = useState("");
  const [analysis, setAnalysis] = useState<JobAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (analysis) window.scrollTo(0, 0);
  }, [analysis]);

  const uploadJob = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError("");
    setNotice("");
    setUploading(true);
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
      setAnalysis(null);
      setNotice("Job description uploaded and extracted. Review it, then analyze the role.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Job description upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!jobText.trim()) {
      setError("Add a job description to analyze the role.");
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const response = await apiFetch("/api/job/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: jobText, job_title: jobTitle, company }),
      });
      if (!response.ok) throw await responseError(response, "Role analysis failed.");
      setAnalysis(await response.json() as JobAnalysis);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Role analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  if (analysis) {
    return (
      <motion.div className="workspace-page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="results-topline"><button className="back-link" type="button" onClick={() => setAnalysis(null)}><ArrowLeft size={16} />Edit role description</button><Link className="button button-primary" to="/analyze">Analyze a resume <ArrowRight size={16} /></Link></div>
        <PageHeading eyebrow={`${(jobTitle || "ROLE ANALYSIS").toUpperCase()}${company ? ` · ${company}` : ""}`} title="Understand the role." description="A structured read of the skills, experience and qualifications in the submitted job description." />
        <JobAnalysisDetails job={analysis} />
      </motion.div>
    );
  }

  return (
    <motion.div className="workspace-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageHeading eyebrow="ROLE INTELLIGENCE" title={<>Start with the <span className="heading-accent">role.</span></>} description="Paste or upload a job description to surface the requirements that will guide a more consistent resume comparison.">
        <span className="privacy-chip"><ShieldCheck size={15} />Private, local analysis</span>
      </PageHeading>
      {error && <Alert onDismiss={() => setError("")}>{error}</Alert>}
      {notice && !error && <Notice>{notice}</Notice>}
      {loading && <AnalysisWait label="Reading the role…" detail="Extracting skills, experience and qualification signals from the job description." />}
      <form className="job-analysis-form" onSubmit={submit}>
        <div className="job-form-main">
          <FormSection number="01" title="Role context" detail="Add a title and company to keep the analysis easy to identify.">
            <div className="field-grid">
              <label className="field"><span>Job title <small>Optional</small></span><input className="text-input" placeholder="e.g. Senior Data Analyst" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} /></label>
              <label className="field"><span>Company <small>Optional</small></span><input className="text-input" placeholder="Company name" value={company} onChange={(event) => setCompany(event.target.value)} /></label>
            </div>
          </FormSection>
          <FormSection number="02" title="Job description" detail="Paste the full text or upload a PDF, DOCX or TXT document.">
            {!jobFile && <Dropzone label={uploading ? "Reading document…" : "Upload a job description"} onFiles={uploadJob} onError={setError} onNotice={setNotice} disabled={uploading || loading} />}
            {jobFile && <div className="file-ready compact-file"><div className="file-ready-icon"><FileText size={18} /></div><div className="file-ready-copy"><strong>{jobFile}</strong><span>Job description loaded · edit the text below if needed</span></div><button type="button" className="icon-action" onClick={() => { setJobFile(""); setJobText(""); }} aria-label="Remove job description"><X size={17} /></button></div>}
            <label className="field description-field"><span>Job description <small>Paste text or refine extracted details</small></span><textarea className="text-input text-area" placeholder="Include responsibilities, must-have skills, preferred skills, and qualifications…" value={jobText} onChange={(event) => { setJobText(event.target.value); setJobFile(""); }} /></label>
            <div className="analyzer-submit-row"><button className={`button button-primary ${loading ? "is-loading" : ""}`} disabled={!jobText.trim() || loading || uploading} type="submit">{loading ? <><LoaderCircle className="spin" size={17} />Reading the role…</> : <>Analyze this role <ArrowRight size={17} /></>}</button><p className="form-footnote">Extraction highlights signals; it does not replace reading the full role.</p></div>
          </FormSection>
        </div>
        <aside className="job-form-aside"><span className="aside-index">WHAT YOU’LL GET</span><h2>A clearer role brief.</h2><p>Use the extracted signals to prepare for a resume analysis or keep hiring criteria consistent across candidates.</p><ul><li>Required and preferred skills</li><li>Experience and education signals</li><li>Responsibilities and qualifications</li></ul><Link className="subtle-link" to="/screen">Go to candidate screening <ArrowRight size={14} /></Link></aside>
      </form>
    </motion.div>
  );
}
