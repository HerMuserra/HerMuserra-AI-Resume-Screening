import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, CircleAlert, ClipboardList, LoaderCircle, Upload, X } from "lucide-react";

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

export function PageHeading({ eyebrow, title, description, children }: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div className="page-heading-copy">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {children && <div className="page-heading-actions">{children}</div>}
    </div>
  );
}

export function Alert({ children, onDismiss }: { children: ReactNode; onDismiss?: () => void }) {
  return (
    <div className="alert" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      <span>{children}</span>
      {onDismiss && <button className="alert-dismiss" type="button" onClick={onDismiss} aria-label="Dismiss error"><X size={16} /></button>}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return <div className="upload-notice" role="status"><Check size={17} aria-hidden="true" />{children}</div>;
}

export function Dropzone({ multiple = false, onFiles, onError, onNotice, label, disabled = false }: {
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  onError?: (message: string) => void;
  onNotice?: (message: string) => void;
  label: string;
  disabled?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const process = (files: FileList | File[]) => {
    const accepted = Array.from(files);
    const invalid = accepted.filter((file) => !/\.(pdf|docx|txt)$/i.test(file.name) || file.size > 10 * 1024 * 1024);
    const valid = accepted.filter((file) => !invalid.includes(file));
    const selected = multiple ? valid : valid.slice(0, 1);

    if (selected.length) onFiles(selected);
    if (invalid.length) {
      onError?.(`${invalid.map((file) => file.name).join(", ")} ${invalid.length === 1 ? "is" : "are"} unsupported. Choose PDF, DOCX or TXT files up to 10 MB each.`);
    } else if (selected.length) {
      onNotice?.(`${selected.length} file${selected.length === 1 ? "" : "s"} selected.`);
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
        className="visually-hidden-file"
        type="file"
        accept=".pdf,.docx,.txt"
        multiple={multiple}
        disabled={disabled}
        tabIndex={-1}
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
        <span className="upload-icon"><Upload size={21} aria-hidden="true" /></span>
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

export function FormSection({ number, title, detail, children }: {
  number: string;
  title: string;
  detail?: string;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.section
      className="form-section"
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : .45, delay: reduceMotion ? 0 : (Number(number) - 1) * .07, ease: [.22, 1, .36, 1] }}
    >
      <div className="form-section-heading">
        <span className="step-number">{number}</span>
        <div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>
      </div>
      {children}
    </motion.section>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-mark"><ClipboardList size={23} aria-hidden="true" /></div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function LoadingState({ label = "Loading your workspace…" }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="loading-state-label"><LoaderCircle className="spin" size={19} />{label}</div>
      <div className="skeleton-line skeleton-wide" />
      <div className="skeleton-line" />
      <div className="skeleton-line skeleton-short" />
    </div>
  );
}

export function AnalysisWait({ label, detail }: { label: string; detail: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div className="analysis-wait" role="status" aria-live="polite" initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="analysis-wait-heading"><LoaderCircle className="spin" size={20} /><div><strong>{label}</strong><span>{detail}</span></div></div>
      <div className="indeterminate-track" aria-hidden="true"><motion.i animate={reduceMotion ? undefined : { x: ["-100%", "300%"] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }} /></div>
    </motion.div>
  );
}
