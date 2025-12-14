import { Loader2 } from "lucide-react";
import { Navigate, Outlet } from "react-router-dom";

import { SidebarContainer } from "@/components/organisms/SidebarContainer";
import { useAuth } from "@/hooks/useAuth";

export function AppLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen flex w-full">
      <SidebarContainer />
      <main className="flex-1 ml-20 p-6">
        <div className="max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}