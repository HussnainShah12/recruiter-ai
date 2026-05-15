import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

type Role = "admin" | "recruiter" | "candidate";

export const RoleRoute = ({ children, allow }: { children: JSX.Element; allow: Role[] }) => {
  const { user, roles, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  const isCandidate = roles.includes("candidate");
  const allowed = roles.some((r) => allow.includes(r));
  if (!allowed) {
    return <Navigate to={isCandidate ? "/candidate" : "/dashboard"} replace />;
  }
  return children;
};
