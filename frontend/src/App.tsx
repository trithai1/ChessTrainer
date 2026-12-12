import './App.css';
import { Routes, Route } from 'react-router';
import { AppLayout } from './layouts/AppLayout';
import { Home } from './pages/Home';
import { Challenge } from './pages/Challenge';
import { About } from './pages/About';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { RegisterConfirmation } from './pages/RegisterConfirmation';
import { ResetPassword } from './pages/ResetPassword';
import { UpdatePassword } from './pages/UpdatePassword';
import ProtectedRoute from './components/ProtectedRoute';
import { SetupProfile } from './pages/SetupProfile';
import { useEffect } from 'react';
import { useAuthStore } from './store/authStore';

function App() {
  const userId = useAuthStore(state => state.user?.id);
  const { fetchProfile } = useAuthStore();
  
  useEffect(() => {
    if (userId) fetchProfile();
  }, [userId, fetchProfile]);
  
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register-confirmation" element={<RegisterConfirmation />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/update-password" element={<UpdatePassword />} />

        {/* Profile Setup */}
        <Route path="/setup-profile" element={<SetupProfile />} />

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/challenge" element={<Challenge />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
