import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { Menu, ShieldCheck, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BrandLockup } from "./Brand";

const COPYRIGHT_YEAR = new Date().getFullYear();
const navItems = [
  { to: "/", label: "Home", end: true },
  { to: "/analyze", label: "Analyzer" },
  { to: "/job", label: "Role analysis" },
  { to: "/screen", label: "Screener" },
  { to: "/dashboard", label: "Workspace" },
  { to: "/history", label: "History" },
];

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Rizzumé home" onClick={() => setMenuOpen(false)}>
          <BrandLockup inverse />
        </Link>
        <button
          className="mobile-menu-toggle"
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav id="main-navigation" className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? "is-active" : ""}`}
            >
              {({ isActive }) => <>
                {isActive && <motion.span className="nav-active-indicator" layoutId="nav-indicator" transition={{ type: "spring", stiffness: 430, damping: 34 }} />}
                <span className="nav-link-label">{item.label}</span>
              </>}
            </NavLink>
          ))}
        </nav>
        <span className="header-status"><ShieldCheck size={15} aria-hidden="true" />Local & private</span>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand-group">
          <Link to="/" className="footer-brand" aria-label="Rizzumé by HerMuserra"><BrandLockup inverse /></Link>
          <span className="footer-credit">by HerMuserra</span>
        </div>
        <p>Evidence-led tools for clearer career decisions.</p>
        <div className="footer-links"><Link to="/analyze">Analyze</Link><Link to="/screen">Screen</Link><Link to="/history">History</Link></div>
      </div>
      <div className="footer-bottom"><span>© {COPYRIGHT_YEAR} Rizzumé</span><span>Built for human judgment.</span></div>
    </footer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }, [location.pathname, reduceMotion]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader />
        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            id="main-content"
            key={location.pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: reduceMotion ? 0 : .3, ease: [.22, 1, .36, 1] }}
          >
            {children}
          </motion.main>
        </AnimatePresence>
        <SiteFooter />
      </div>
    </MotionConfig>
  );
}
