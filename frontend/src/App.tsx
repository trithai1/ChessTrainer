import './App.css';
import { Routes, Route } from 'react-router';
import { AppLayout } from './layouts/AppLayout';
import { Home } from './pages/Home';
import { Challenge } from './pages/Challenge';
import { About } from './pages/About';


function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/challenge" element={<Challenge />} />
        <Route path="/about" element={<About />} />
      </Route>
    </Routes>
  )
}

export default App
