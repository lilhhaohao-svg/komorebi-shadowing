
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Shadowing from './pages/Shadowing';
import Notebooks from './pages/Notebooks';
import History from './pages/History';
import Practice from './pages/Practice';
import SettingsPage from './pages/Settings';
import Chat from './pages/Chat';

const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Shadowing />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/vocab" element={<Notebooks type="vocab" />} />
        <Route path="/grammar" element={<Notebooks type="grammar" />} />
        <Route path="/sentences" element={<Notebooks type="sentences" />} />
        <Route path="/explanations" element={<Notebooks type="explanations" />} />
        <Route path="/mistakes" element={<Notebooks type="mistakes" />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
};

export default App;
