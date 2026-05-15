import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { RoleRoute } from "@/components/RoleRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Jobs from "./pages/Jobs";
import JobForm from "./pages/JobForm";
import JobDetail from "./pages/JobDetail";
import Candidates from "./pages/Candidates";
import CandidateDetail from "./pages/CandidateDetail";
import Screening from "./pages/Screening";
import Pipeline from "./pages/Pipeline";
import Interviews from "./pages/Interviews";
import CandidateOverview from "./pages/candidate/Overview";
import CandidateBrowseJobs from "./pages/candidate/BrowseJobs";
import CandidateApplications from "./pages/candidate/Applications";
import CandidateProfile from "./pages/candidate/Profile";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />

            {/* Recruiter / Admin */}
            <Route path="/dashboard" element={<RoleRoute allow={["recruiter","admin"]}><Dashboard /></RoleRoute>} />
            <Route path="/jobs" element={<RoleRoute allow={["recruiter","admin"]}><Jobs /></RoleRoute>} />
            <Route path="/jobs/new" element={<RoleRoute allow={["recruiter","admin"]}><JobForm /></RoleRoute>} />
            <Route path="/jobs/:id" element={<RoleRoute allow={["recruiter","admin"]}><JobDetail /></RoleRoute>} />
            <Route path="/jobs/:id/edit" element={<RoleRoute allow={["recruiter","admin"]}><JobForm /></RoleRoute>} />
            <Route path="/candidates" element={<RoleRoute allow={["recruiter","admin"]}><Candidates /></RoleRoute>} />
            <Route path="/candidates/:id" element={<RoleRoute allow={["recruiter","admin"]}><CandidateDetail /></RoleRoute>} />
            <Route path="/screening" element={<RoleRoute allow={["recruiter","admin"]}><Screening /></RoleRoute>} />
            <Route path="/pipeline" element={<RoleRoute allow={["recruiter","admin"]}><Pipeline /></RoleRoute>} />
            <Route path="/interviews" element={<RoleRoute allow={["recruiter","admin"]}><Interviews /></RoleRoute>} />

            {/* Candidate */}
            <Route path="/candidate" element={<RoleRoute allow={["candidate"]}><CandidateOverview /></RoleRoute>} />
            <Route path="/candidate/jobs" element={<RoleRoute allow={["candidate"]}><CandidateBrowseJobs /></RoleRoute>} />
            <Route path="/candidate/applications" element={<RoleRoute allow={["candidate"]}><CandidateApplications /></RoleRoute>} />
            <Route path="/candidate/profile" element={<RoleRoute allow={["candidate"]}><CandidateProfile /></RoleRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
