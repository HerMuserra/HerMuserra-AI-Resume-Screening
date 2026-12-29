export type WorkflowType = "individual" | "recruiter";

export type EvidenceExcerpt = {
  text: string;
  section: string | null;
};

export type EvidenceItem = {
  requirement: string;
  resume_evidence: string[];
  evidence_details?: EvidenceExcerpt[];
  status: string;
  matching_explanation?: string;
  score?: number;
};

export type JobAnalysis = {
  required_skills: string[];
  preferred_skills: string[];
  experience_requirements: string[];
  education_requirements: string[];
  qualifications: string[];
  responsibilities: string[];
  important_keywords: string[];
  raw_text: string;
};

export type AnalysisResult = {
  candidate?: {
    name: string;
    email?: string;
    phone?: string;
    summary?: string;
  };
  overall_score: number;
  match_category: string;
  category_scores: Record<string, number>;
  weights?: Record<string, number>;
  matched_skills: string[];
  missing_skills: string[];
  partially_matched_skills: string[];
  missing_preferred_skills: string[];
  matched_preferred_skills?: string[];
  evidence: EvidenceItem[];
  strengths: string[];
  gaps: string[];
  improvements?: string[];
  data_completeness: string;
  limitations?: string;
  experience?: string[];
  education?: string[];
  projects?: string[];
};

export type Candidate = Omit<AnalysisResult, "candidate"> & {
  rank: number;
  candidate: { name: string };
};

export type IndividualAnalysis = {
  session_id: string;
  job: JobAnalysis;
  result: AnalysisResult;
  job_title?: string;
  company?: string;
  workflow_type?: WorkflowType;
};

export type ScreeningResult = {
  session_id: string;
  job: JobAnalysis;
  candidates: Candidate[];
  duplicate_count: number;
  job_title?: string;
  company?: string;
  workflow_type?: WorkflowType;
};

export type HistoryItem = {
  id: string;
  workflow_type: WorkflowType;
  job_title: string;
  company: string;
  resume_count: number;
  status: string;
  summary: string;
  created_at: string;
};

export type SavedSession = {
  session_id: string;
  workflow_type: WorkflowType;
  job_title: string;
  company: string;
  job: JobAnalysis;
  result?: AnalysisResult;
  candidates?: Candidate[];
  duplicate_count?: number;
};
