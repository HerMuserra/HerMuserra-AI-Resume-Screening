import { useEffect, useState } from "react";
import { ArrowRight, Plus, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch, responseError } from "../lib/api";
import type { HistoryItem } from "../types";
import SessionList from "../components/SessionList";
import { Alert, EmptyState, LoadingState, PageHeading } from "../components/UI";

export default function Workspace() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiFetch("/api/history")
      .then(async (response) => {
        if (!response.ok) throw await responseError(response, "Could not load workspace activity.");
        const sessions = await response.json() as HistoryItem[];
        if (active) setHistory(sessions);
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load activity."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const retry = () => {
    setLoading(true);
    setError("");
    setReloadKey((value) => value + 1);
  };

  const individuals = history.filter((item) => item.workflow_type === "individual");
  const screenings = history.filter((item) => item.workflow_type === "recruiter");

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="YOUR WORKSPACE" title={<>A clear view of <span className="heading-accent">your work.</span></>} description="Return to recent analyses and screening sessions, or start something new.">
        <div className="heading-button-group"><Link className="button button-secondary" to="/screen"><Users size={16} />New screening</Link><Link className="button button-primary" to="/analyze"><Plus size={16} />New analysis</Link></div>
      </PageHeading>
      {error && <Alert onDismiss={() => setError("")}>{error} <button className="text-button retry-button" type="button" onClick={retry}>Try again</button></Alert>}
      {loading ? <LoadingState /> : <>
        {history.length > 0 && <div className="workspace-summary">
          <div><span>INDIVIDUAL ANALYSES</span><strong>{individuals.length}</strong><small>Personal resume reviews</small></div>
          <div><span>SCREENING SESSIONS</span><strong>{screenings.length}</strong><small>Candidate comparisons</small></div>
          <div><span>RESUMES PROCESSED</span><strong>{history.reduce((sum, item) => sum + item.resume_count, 0)}</strong><small>Across saved sessions</small></div>
        </div>}
        <section className="history-section">
          <div className="section-title-row"><div><span className="section-kicker">RECENT ACTIVITY</span><h2>Your saved sessions</h2></div><Link className="subtle-link" to="/history">View full history <ArrowRight size={15} /></Link></div>
          {history.length ? <SessionList sessions={history.slice(0, 6)} onOpen={(id) => navigate(`/history/${id}`)} /> : !error && <EmptyState title="Nothing here yet." text="Your completed resume analyses and candidate screenings will appear here." action={<div className="empty-actions"><Link className="button button-primary" to="/analyze">Start an analysis <ArrowRight size={16} /></Link><Link className="button button-secondary" to="/screen">Screen candidates</Link></div>} />}
        </section>
      </>}
    </div>
  );
}
