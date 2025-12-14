import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useAuth } from "@/hooks/useAuth";
import { SidebarView } from "@/components/organisms/SidebarView";

export function SidebarContainer() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const handleLogout = async () => {
    const { error } = await signOut();
    if (error) {
      toast.error("Failed to sign out");
      return;
    }

    navigate("/");
  };

  return <SidebarView activePath={location.pathname} onLogout={handleLogout} />;
}