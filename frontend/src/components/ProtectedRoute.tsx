import { Navigate, Outlet } from "react-router";
import { useAuthStore } from "../store/authStore";


export default function ProtectedRoute() {
  const { session, loading, profile, profileLoading, profileError } = useAuthStore();

  if (loading) return <p>Loading...</p>;

  if (!session) return <Navigate to="/login" replace />

  if (profileLoading) return <p>Loading profile...</p>;

  if (profileError) return <p>Unable to load profile.</p>;

  if (!profile && !profileLoading) return <Navigate to="/setup-profile" replace />

  return <Outlet />
}
