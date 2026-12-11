import { Navigate, Outlet } from "react-router";
import { useAuthStore } from "../store/authStore";


export default function ProtectedRoute() {
  const { session, profile, loading } = useAuthStore();

  if (loading) return <p>Loading...</p>;

  if (!session) return <Navigate to="/login" replace />

  if (!profile) return <Navigate to="/setup-profile" replace />

  return <Outlet />
}
