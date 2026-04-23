import { Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage.js';
import { RoomPage } from './pages/RoomPage.js';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/room/:sessionId" element={<RoomPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
