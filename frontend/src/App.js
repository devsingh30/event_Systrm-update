// src/App.js
import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import EventList from './components/EventList';
import AdminDashboard from './components/AdminDashboard';
import OrganizerDashboard from './components/OrganizerDashboard';
import ParticipantDashboard from './components/ParticipantDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import NavBar from './components/NavBar';
import { setAuthToken } from './api';

/**
 * Small helper: read user/token from localStorage into state.
 * Keeps NavBar and dashboard redirect working after page reload.
 */
function readStoredAuth() {
  const token = localStorage.getItem('token');
  let user = null;
  try { user = JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) { user = null; }
  return { token, user };
}

export default function App() {
  const [auth, setAuth] = useState(() => readStoredAuth());

  // Ensure axios has token from localStorage on app start
  useEffect(() => {
    if (auth.token) setAuthToken(auth.token);
  }, [auth.token]);

  // called by NavBar (if implemented) to log out
  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuth({ token: null, user: null });
    // make sure axios loses the header
    setAuthToken(null);
    // optional: navigate to home — NavBar or calling code can do that
    window.location.href = '/';
  }, []);

  // If user object changes in localStorage elsewhere (e.g. login), pick it up
  useEffect(() => {
    function onStorage() {
      setAuth(readStoredAuth());
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Dashboard redirect route: sends you to the correct role homepage
  const DashboardRedirect = useCallback(() => {
    const role = (auth.user?.role || '').toString().toLowerCase();
    if (role === 'admin') return <Navigate to="/admin" replace />;
    if (role === 'organizer') return <Navigate to="/organizer" replace />;
    if (role === 'participant') return <Navigate to="/participant" replace />;
    return <Navigate to="/" replace />;
  }, [auth.user]);

  return (
    <BrowserRouter>
      {/* pass user + logout to NavBar so it can show links or logout button */}
      <NavBar user={auth.user} onLogout={handleLogout} />

      <Routes>
        {/* Public routes */}
        <Route path="/" element={<EventList />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Convenience dashboard entry that redirects based on role */}
        <Route path="/dashboard" element={<DashboardRedirect />} />

        {/* Role-protected routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/organizer"
          element={
            <ProtectedRoute role="organizer">
              <OrganizerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/participant"
          element={
            <ProtectedRoute role="participant">
              <ParticipantDashboard />
            </ProtectedRoute>
          }
        />

        {/* Shared page for admin + organizer */}
        <Route
          path="/manage"
          element={
            <ProtectedRoute roles={['admin', 'organizer']}>
              <h2 style={{ padding: 20 }}>Admin + Organizer Shared Page</h2>
            </ProtectedRoute>
          }
        />

        {/* Fallback 404 */}
        <Route path="*" element={<div style={{ padding: 20 }}>404 — page not found</div>} />
      </Routes>
    </BrowserRouter>
  );
}
