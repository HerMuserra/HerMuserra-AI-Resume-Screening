import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/Layout";
import Analyzer from "./pages/Analyzer";
import Home from "./pages/Home";
import JobAnalysisPage from "./pages/JobAnalysis";
import NotFound from "./pages/NotFound";
import SavedReport from "./pages/SavedReport";
import Screener from "./pages/Screener";
import Workspace from "./pages/Workspace";
import HistoryPage from "./pages/History";
import "./App.css";

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/analyze" element={<Analyzer />} />
        <Route path="/job" element={<JobAnalysisPage />} />
        <Route path="/screen" element={<Screener />} />
        <Route path="/dashboard" element={<Workspace />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/history/:sessionId" element={<SavedReport />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppShell>
  );
}
