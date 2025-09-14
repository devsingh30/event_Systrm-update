// frontend/src/components/ProtectedRoute.js
import React from 'react';
import { Navigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode'; // named import (package exposes jwtDecode)

export default function ProtectedRoute({ children, role, roles = [] }) {
  const token = localStorage.getItem('token');
  let user = null;

  try {
    user = JSON.parse(localStorage.getItem('user') || 'null');
  } catch (e) {
    user = null;
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ message: 'Please sign in to continue' }} />;
  }

  try {
    const decoded = jwtDecode(token);
    if (!decoded) throw new Error('invalid token');

    // expiry check (exp is seconds)
    if (decoded.exp && decoded.exp * 1000 < Date.now()) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      return <Navigate to="/login" replace state={{ message: 'Session expired — please sign in again' }} />;
    }

    // If we don't have a user stored, build one from token payload
    if (!user) {
      user = {
        id: decoded.id || decoded.userId || decoded.sub || null,
        name: decoded.name || decoded.username || null,
        email: decoded.email || null,
        role: decoded.role || (decoded.roles && decoded.roles[0]) || null
      };
      try { localStorage.setItem('user', JSON.stringify(user)); } catch (e) { /* ignore */ }
    }
  } catch (err) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return <Navigate to="/login" replace state={{ message: 'Invalid session — please sign in' }} />;
  }

  const userRole = (user?.role || '').toString().toLowerCase();

  if (role && userRole !== role.toString().toLowerCase()) {
    return <Navigate to="/login" replace state={{ message: `Unauthorized — please login as ${role}` }} />;
  }

  if (Array.isArray(roles) && roles.length > 0) {
    const allowed = roles.map(r => r.toString().toLowerCase());
    if (!allowed.includes(userRole)) {
      return <Navigate to="/login" replace state={{ message: 'Unauthorized — insufficient permissions' }} />;
    }
  }

  return children;
}
