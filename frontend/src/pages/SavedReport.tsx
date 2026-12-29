import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { apiFetch, responseError } from "../lib/api";
import type { IndividualAnalysis, SavedSession, ScreeningResult } from "../types";
import { IndividualReport, ScreeningReport } from "../components/Results";
import { Alert, EmptyState, LoadingState } from "../components/UI";

type ReportState = { sessionId: string; saved: SavedSession | null; error: string };

function UnavailableReport({ message }: { message: string }) {
  return <div className="workspace-page"><Link className="back-link" to="/history"><ArrowLeft size={16} />Back to history</Link><Alert>{message}</Alert><EmptyState title="Report unavailable." text="The session may have been removed, or it may belong to a different guest session." action={<Link className="button button-primary" to="/history">Return to history</Link>} /></div>;
}

export default function SavedReport() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [report, setReport] = useState<ReportState | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    apiFetch(`/api/history/${sessionId}`)
      .then(async (response) => {
        if (!response.ok) throw await responseError(response, "Could not open this saved report.");
        const session = await response.json() as SavedSession;
        if (active) setReport({ sessionId, saved: session, error: "" });
      })
      .catch((reason) => {
        if (active) setReport({ sessionId, saved: null, error: reason instanceof Error ? reason.message : "Could not open this saved report." });
      });
    return () => { active = false; };
  }, [sessionId]);

  if (!sessionId) return <UnavailableReport message="This saved report could not be found." />;
  if (report?.sessionId !== sessionId) return <div className="workspace-page"><LoadingState label="Opening your saved report…" /></div>;

  const saved = report.saved;
  const error = report.error;
  if (error || !saved) return <UnavailableReport message={error || "This saved report could not be found."} />;

  if (saved.workflow_type === "individual" && saved.result) {
    const analysis: IndividualAnalysis = {
      session_id: saved.session_id,
      job: saved.job,
      result: saved.result,
      job_title: saved.job_title,
      company: saved.company,
      workflow_type: saved.workflow_type,
    };
    return <IndividualReport analysis={analysis} jobTitle={saved.job_title} company={saved.company} />;
  }

  if (saved.workflow_type === "recruiter" && saved.candidates) {
    const screen: ScreeningResult = {
      session_id: saved.session_id,
      job: saved.job,
      candidates: saved.candidates,
      duplicate_count: saved.duplicate_count || 0,
      job_title: saved.job_title,
      company: saved.company,
      workflow_type: saved.workflow_type,
    };
    return <ScreeningReport screen={screen} jobTitle={saved.job_title} company={saved.company} />;
  }

  return <div className="workspace-page"><EmptyState title="This report has no readable results." text="The saved session does not contain a supported analysis payload." action={<Link className="button button-primary" to="/history">Return to history</Link>} /></div>;
}
