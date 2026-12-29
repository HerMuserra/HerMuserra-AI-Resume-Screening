import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState, PageHeading } from "../components/UI";

export default function NotFound() {
  return <div className="workspace-page"><PageHeading eyebrow="404 / PAGE NOT FOUND" title="This page is out of focus." description="The link may be old, or the address may be incomplete." /><EmptyState title="Let’s get you back to clarity." text="Return to the homepage or start a new resume analysis." action={<div className="empty-actions"><Link className="button button-primary" to="/">Back to home <ArrowRight size={16} /></Link><Link className="button button-secondary" to="/analyze">Analyze a resume</Link></div>} /></div>;
}
