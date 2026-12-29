import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch, responseError } from "../lib/api";
import type { HistoryItem, WorkflowType } from "../types";
import SessionList from "../components/SessionList";
import { Alert, EmptyState, LoadingState, PageHeading } from "../components/UI";

type Filter = "all" | WorkflowType;

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiFetch("/api/history")
      .then(async (response) => {
        if (!response.ok) throw await responseError(response, "Could not load session history.");
        const sessions = await response.json() as HistoryItem[];
        if (active) setHistory(sessions);
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load session history."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const retry = () => {
    setLoading(true);
    setError("");
    setReloadKey((value) => value + 1);
  };

  const filtered = useMemo(() => history.filter((item) => {
    const matchesFilter = filter === "all" || item.workflow_type === filter;
    const search = query.trim().toLowerCase();
    const matchesQuery = !search || `${item.job_title} ${item.company} ${item.summary}`.toLowerCase().includes(search);
    return matchesFilter && matchesQuery;
  }), [history, filter, query]);

  const remove = async (id: string) => {
    setDeletingId(id);
    setError("");
    try {
      const response = await apiFetch(`/api/history/${id}`, { method: "DELETE" });
      if (!response.ok) throw await responseError(response, "Could not delete this session.");
      setHistory((items) => items.filter((item) => item.id !== id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete this session.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="YOUR WORKSPACE" title={<>History, <span className="heading-accent">not clutter.</span></>} description="Open a saved report, revisit the evidence, or remove a session from your local history.">
        <Link className="button button-primary" to="/analyze">New analysis <ArrowRight size={16} /></Link>
      </PageHeading>
      {error && <Alert onDismiss={() => setError("")}>{error} {error.includes("load") && <button className="text-button retry-button" type="button" onClick={retry}>Try again</button>}</Alert>}
      {loading ? <LoadingState label="Loading your saved reports…" /> : history.length > 0 ? <>
        <div className="history-tools">
          <label className="search-field"><Search size={16} /><span className="visually-hidden">Search saved sessions</span><input placeholder="Search roles or companies" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <div className="filter-tabs" aria-label="Filter saved sessions">{(["all", "individual", "recruiter"] as Filter[]).map((value) => <button type="button" key={value} className={filter === value ? "is-active" : ""} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === "all" ? "All sessions" : value === "individual" ? "Analyzer" : "Screener"}</button>)}</div>
          <span className="history-count">{filtered.length} of {history.length}</span>
        </div>
        {filtered.length ? <SessionList sessions={filtered} onOpen={(id) => navigate(`/history/${id}`)} onDelete={remove} deletingId={deletingId} /> : <EmptyState title="No matching sessions." text="Try another search or filter to find the report you’re looking for." action={<button className="button button-secondary" type="button" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>} />}
      </> : !error && <EmptyState title="No saved sessions." text="Completed analyses and screenings are saved here on this device. Open one to revisit its evidence and exports." action={<Link className="button button-primary" to="/analyze">Start an analysis <ArrowRight size={16} /></Link>} />}
    </div>
  );
}
