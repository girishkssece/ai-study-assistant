import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Notes from './pages/Notes';
import AskAI from './pages/AskAI';
import Quizzes from './pages/Quizzes';
import Scores from './pages/Scores';

const Layout = ({ children }) => (
  <ProtectedRoute>
    <Navbar />
    <main className="container">{children}</main>
  </ProtectedRoute>
);

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/notes" element={<Layout><Notes /></Layout>} />
      <Route path="/ask" element={<Layout><AskAI /></Layout>} />
      <Route path="/quizzes" element={<Layout><Quizzes /></Layout>} />
      <Route path="/quizzes/:id" element={<Layout><Quizzes /></Layout>} />
      <Route path="/scores" element={<Layout><Scores /></Layout>} />
      <Route path="*" element={<Navigate to="/notes" replace />} />
    </Routes>
  );
}