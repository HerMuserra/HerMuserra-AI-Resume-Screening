import { useRef } from "react";
import type { ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowRight, Check, FileText, ScanSearch, ShieldCheck, Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Eyebrow } from "../components/UI";

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, amount: .15 });
  const reduceMotion = useReducedMotion();
  return <motion.div ref={ref} className={className} initial={reduceMotion ? false : { opacity: 0, y: 22 }} animate={visible ? { opacity: 1, y: 0 } : undefined} transition={{ duration: reduceMotion ? 0 : .55, delay: reduceMotion ? 0 : delay, ease: [.22, 1, .36, 1] }}>{children}</motion.div>;
}

const methodSteps = [
  { number: "01", icon: FileText, title: "Read the document", text: "Extract skills, experience and education from the submitted text." },
  { number: "02", icon: ScanSearch, title: "Compare the signals", text: "Match resume evidence against the requirements of one role." },
  { number: "03", icon: Check, title: "Show the reasoning", text: "Return alignment, gaps and excerpts you can actually review." },
];

export default function Home() {
  const reduceMotion = useReducedMotion();
  const entrance = (delay: number) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : .6, delay: reduceMotion ? 0 : delay, ease: [.22, 1, .36, 1] as const },
  });

  return (
    <div className="landing">
      <section className="landing-hero">
        <div className="landing-copy">
          <motion.div {...entrance(.05)}><Eyebrow><span className="eyebrow-rule" />HERMUSERRA · RESUME INTELLIGENCE</Eyebrow></motion.div>
          <motion.h1 aria-label="Your experience, in clear focus." {...entrance(.12)}>
            <span>Your experience.</span>
            <span className="hero-highlight">In clear focus.</span>
          </motion.h1>
          <motion.p {...entrance(.24)}>Understand how your experience aligns with opportunity. Rizzumé turns resumes and job descriptions into practical, evidence-backed insight—for people building a career and teams evaluating talent.</motion.p>
          <motion.div className="landing-actions" {...entrance(.34)}>
            <Link className="button button-primary" to="/analyze">Analyze my resume <ArrowRight size={17} /></Link>
            <Link className="button button-on-dark" to="/screen">Explore candidate screening <ArrowRight size={16} /></Link>
          </motion.div>
          <motion.div className="trust-line" {...entrance(.42)}><ShieldCheck size={16} /><span>Private by default. Processed locally. Built for human judgment.</span></motion.div>
        </div>
        <motion.div className="landing-visual" aria-label="The Rizzumé evidence workflow" initial={reduceMotion ? false : { opacity: 0, y: 28, rotate: 1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: reduceMotion ? 0 : .75, delay: reduceMotion ? 0 : .2, ease: [.22, 1, .36, 1] }}>
          <div className="visual-topline"><span>THE RIZZUMÉ METHOD</span><span>01 / 03</span></div>
          <div className="visual-paper">
            <div className="paper-heading"><div className="paper-avatar"><FileText size={19} /></div><div><strong>From document to direction.</strong><span>One shared intelligence engine</span></div><span className="paper-mark">R</span></div>
            <div className="paper-rule" />
            <div className="paper-steps">
              {methodSteps.map((step, index) => {
                const Icon = step.icon;
                return <motion.div className="paper-step" key={step.number} initial={reduceMotion ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduceMotion ? 0 : .4, delay: reduceMotion ? 0 : .55 + index * .1 }}><span className="paper-step-number">{step.number}</span><Icon size={18} /><div><strong>{step.title}</strong><p>{step.text}</p></div></motion.div>;
              })}
            </div>
            <div className="paper-flow"><span>RESUME</span><b>+</b><span>ROLE</span><ArrowRight size={14} /><strong>EVIDENCE</strong></div>
          </div>
          <div className="visual-caption"><span>01</span>A clearer view of what’s already there.</div>
        </motion.div>
      </section>

      <div className="hero-method-bar">
        <div><span>01</span><strong>Evidence first</strong><p>Every match is tied to information in the submitted resume.</p></div>
        <div><span>02</span><strong>Human in control</strong><p>Scores support review—they never make a hiring decision.</p></div>
        <div><span>03</span><strong>Private by design</strong><p>Documents stay local and are not sent to external AI services.</p></div>
      </div>

      <Reveal>
        <section className="pathways-section">
          <div className="pathway-intro"><Eyebrow>ONE INTELLIGENCE ENGINE</Eyebrow><h2>Two ways to move forward.</h2><p>Choose the workflow that fits your work. Both are grounded in the same transparent evaluation engine.</p><Link className="subtle-link" to="/job">Or start with role analysis <ArrowRight size={15} /></Link></div>
          <div className="pathway-list">
            <motion.div className="pathway-wrap" whileHover={reduceMotion ? undefined : { x: 5 }} transition={{ duration: .2 }}>
              <Link className="pathway pathway-seeker" to="/analyze">
                <span className="pathway-index">01 / FOR JOB SEEKERS</span>
                <span className="pathway-title">Resume Analyzer</span>
                <span className="pathway-description">See what your resume demonstrates, where the gaps are, and how to make relevant experience easier to find.</span>
                <span className="pathway-cta">Check my alignment <ArrowRight size={18} /></span>
              </Link>
            </motion.div>
            <motion.div className="pathway-wrap" whileHover={reduceMotion ? undefined : { x: 5 }} transition={{ duration: .2 }}>
              <Link className="pathway pathway-recruiter" to="/screen">
                <span className="pathway-index">02 / FOR RECRUITERS</span>
                <span className="pathway-title">Resume Screener</span>
                <span className="pathway-description">Compare multiple candidates against one job description using configurable criteria and resume evidence.</span>
                <span className="pathway-cta">Compare candidates <ArrowRight size={18} /></span>
              </Link>
            </motion.div>
          </div>
        </section>
      </Reveal>

      <Reveal delay={.08}>
        <section className="editorial-note">
          <div className="editorial-note-mark"><Users size={23} /></div>
          <div><Eyebrow>THE POINT IS CLARITY</Eyebrow><h2>A score is a starting point.<br />Evidence is the story.</h2></div>
          <p>Rizzumé makes the reasoning visible, so you can move from a number to a more informed conversation—without losing the human context.</p>
        </section>
      </Reveal>
    </div>
  );
}
