// frontend/src/components/NavBar.js
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAuth, clearAuth, tidyAuthOnStartup } from '../auth';
import './NavBar.css';

export default function NavBar() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    tidyAuthOnStartup();
    const { user } = getAuth();
    setUser(user);
    // listen for storage changes (in case multiple tabs)
    function onStorage() {
      const { user } = getAuth();
      setUser(user);
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  function handleLogout() {
    clearAuth();
    setUser(null);
    navigate('/');
    // force reload so any components relying on auth update
    window.location.reload();
  }

  return (
    <nav className="navbar" role="navigation" aria-label="main navigation">
      <div className="navbar-container">
        <div className="navbar-brand">
          <Link to="/">EventMgmt</Link>
        </div>

        <div className="navbar-links">
          <Link to="/">Home</Link>
          {!user && <Link to="/login">Login</Link>}
          {!user && <Link to="/register">Register</Link>}
        </div>

        <div className="navbar-links right">
          <Link to="/admin">Admin</Link>
          <Link to="/organizer">Organizer</Link>
          <Link to="/participant">Participant</Link>
          {user && (
            <>
              <span style={{ marginLeft: 12 }}>Hello, {user.name}</span>
              <button className="btn btn-danger" style={{ marginLeft: 12 }} onClick={handleLogout}>Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
