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

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/challenge" element={<Challenge />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register-confirmation" element={<RegisterConfirmation />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/update-password" element={<UpdatePassword />} />
      </Route>
    </Routes>
  )
}

export default App
