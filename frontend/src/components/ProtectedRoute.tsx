import { Navigate, Outlet } from "react-router";
import { useAuthStore } from "../store/authStore";
import { Message } from "./Message";


export default function ProtectedRoute() {
  const { session, loading, profile, profileLoading, profileError } = useAuthStore();

  if (loading) return <Message
    message={<>
      <p>Loading...</p>
    </>}
  />

  if (!session) return <Navigate to="/login" replace />

  if (profileLoading) return <Message
    message={<>
      <p>Profile loading...</p>
    </>}
  />;

  if (profileError) return <Message
    message={<>
      <p>Unable to load profile.</p>
    </>}
  />

  if (!profile && !profileLoading) return <Navigate to="/setup-profile" replace />

  return <Outlet />
}
