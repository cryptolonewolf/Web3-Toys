import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import TopBar from './components/TopBar.jsx';
import { Footer } from './components/LowerRows.jsx';
import Home from './pages/Home.jsx';
import ComingSoon from './pages/ComingSoon.jsx';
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
        {routes.map(([p, t]) => <Route key={p} path={p} element={<ComingSoon title={t} />} />)}
        <Route path="*" element={<ComingSoon title="Oops, this shelf is empty" />} />
      </Routes>
      <Footer />
    </>
  );
}
