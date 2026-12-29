import { ArrowRight, FileText, Users, X } from "lucide-react";
import { formatDate } from "../lib/format";
import type { HistoryItem } from "../types";

export default function SessionList({ sessions, onOpen, onDelete, deletingId }: {
  sessions: HistoryItem[];
  onOpen?: (id: string) => void;
  onDelete?: (id: string) => void;
  deletingId?: string | null;
}) {
  return <div className="session-list">{sessions.map((item) => (
    <div className="session-row" key={item.id}>
      <div className={`session-type-icon ${item.workflow_type === "recruiter" ? "session-recruiter" : ""}`}>{item.workflow_type === "recruiter" ? <Users size={17} /> : <FileText size={17} />}</div>
      <div className="session-info"><strong>{item.job_title || "Untitled role"}</strong><span>{item.company || "Company not specified"} · {item.resume_count} resume{item.resume_count === 1 ? "" : "s"}</span></div>
      <span className="session-type-label">{item.workflow_type === "recruiter" ? "Screener" : "Analyzer"}</span>
      <span className="session-summary">{item.summary}</span>
      <time dateTime={item.created_at}>{formatDate(item.created_at)}</time>
      {(onOpen || onDelete) && <div className="session-row-actions">
        {onOpen && <button className="session-open-button" type="button" onClick={() => onOpen(item.id)}>Open <ArrowRight size={13} /></button>}
        {onDelete && <button className="icon-action delete-action" type="button" disabled={deletingId === item.id} onClick={() => onDelete(item.id)} aria-label={`Delete ${item.job_title} session`}><X size={16} /></button>}
      </div>}
    </div>
  ))}</div>;
}
