// src/components/Register.js
import React, { useState } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      setError('All fields are required.');
      return;
    }

    try {
      setLoading(true);
      await api.post('/auth/register', {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password.trim()
      });

      // try auto-login for UX
      try {
        const res = await api.post('/auth/login', { email: form.email.trim().toLowerCase(), password: form.password.trim() });
        if (res.data?.token) {
          localStorage.setItem('token', res.data.token);
          const role = res.data?.user?.role;
          if (role === 'admin') navigate('/admin');
          else if (role === 'organizer') navigate('/organizer');
          else navigate('/participant');
          return;
        }
      } catch (loginErr) {
        // if auto-login fails, redirect to login
      }

      navigate('/login');
    } catch (err) {
      console.error('Register error:', err);
      const backend = err?.response?.data;
      const msg = backend?.msg || backend?.message || 'Registration failed';
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-bg min-vh-100 d-flex align-items-center justify-content-center">
      <div className="login-card card p-4 shadow-sm" style={{ maxWidth: 520 }}>
        <div className="d-flex align-items-center mb-3">
          <div className="logo-circle me-3" aria-hidden>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L19 8V16L12 22L5 16V8L12 2Z" fill="#0d6efd"/>
            </svg>
          </div>
          <div>
            <h4 className="mb-0">Create account</h4>
            <small className="text-muted">Fill in your details to get started</small>
          </div>
        </div>

        {error && <div className="alert alert-danger py-2">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Name</label>
            <input
              name="name"
              type="text"
              className="form-control form-control-lg"
              placeholder="Enter your name"
              value={form.name}
              onChange={handleChange}
              disabled={loading}
              autoFocus
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold">Email</label>
            <input
              name="email"
              type="email"
              className="form-control form-control-lg"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold">Password</label>
            <input
              name="password"
              type="password"
              className="form-control form-control-lg"
              placeholder="Create a password"
              value={form.password}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <button className="btn btn-primary btn-lg w-100" type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Register'}
          </button>
        </form>

        <div className="text-center mt-3 small text-muted">
          Already have an account? <a href="/login" className="link-ghost">Login</a>
        </div>
      </div>
    </div>
  );
}
