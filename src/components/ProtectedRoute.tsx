import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export const ProtectedRoute = ({ children, redirectCandidates = true }: { children: JSX.Element; redirectCandidates?: boolean }) => {
  const { user, roles, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (redirectCandidates && roles.includes("candidate") && !roles.includes("recruiter") && !roles.includes("admin")) {
    return <Navigate to="/candidate" replace />;
  }
  return children;
};
