/* src/App.js */

import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';

import './App.css';
import ErrorBoundary from './components/ErrorBoundary';
import Header from './components/Header';
import NDAPage from './components/NDAPage';
import AboutPage from './pages/AboutPage';
import Delta_Dashboard from './pages/DeltaDashboard';
import Conway from './pages/ConwaysGameLife';
import Snake from './pages/Snake';
import Dejarik from './pages/Dejarik';
import Tetris from './pages/Tetris';
import Donuts from './pages/Donuts';
import LandingPage from './pages/LandingPage';

function App() {
  return (
    <Router basename="/data_catalog">
      <ErrorBoundary>
        <div className="app-shell">
          <Header />
          <main>
            <Routes>
              <Route path="/landing" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/dashboards" element={<Delta_Dashboard />} />
              <Route path="/data" element={<NDAPage title="EDF Oracle — Under Non-Disclosure" />} />
              <Route path="/sql" element={<NDAPage title="SQL — Under Non-Disclosure" />} />
              <Route path="/edf-ms-oracle" element={<NDAPage title="EDF MS (Mongo) — Under Non-Disclosure" />} />
              <Route path="/conway" element={<Conway />} />
              <Route path="/snake" element={<Snake />} />
              <Route path="/dejarik" element={<Dejarik />} />
              <Route path="/tetris" element={<Tetris />} />
              <Route path="/donuts" element={<Donuts />} />
              <Route path="*" element={<Navigate to="/landing" replace />} />
            </Routes>
          </main>
        </div>
      </ErrorBoundary>
    </Router>
  );
}

export default App;
