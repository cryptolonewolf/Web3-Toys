import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';

// The preview copy uses # links so every page opens from one file.
const Router = import.meta.env.VITE_HASH ? HashRouter : BrowserRouter;
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router><App /></Router>
  </React.StrictMode>
);
