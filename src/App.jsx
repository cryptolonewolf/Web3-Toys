import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import TopBar from './components/TopBar.jsx';
import { Footer } from './components/LowerRows.jsx';
import Home from './pages/Home.jsx';
import ComingSoon from './pages/ComingSoon.jsx';
import Shelf from './pages/Shelf.jsx';
import Launch from './pages/Launch.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ToyPage from './pages/ToyPage.jsx';
import { routes } from './routes.js';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <TopBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shelf" element={<Shelf />} />
        <Route path="/launch" element={<Launch />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/toy/:slug" element={<ToyPage />} />
        {routes.map(([p, t]) => <Route key={p} path={p} element={<ComingSoon title={t} />} />)}
        <Route path="*" element={<ComingSoon title="Oops, this shelf is empty" />} />
      </Routes>
      <Footer />
    </>
  );
}
