// frontend/src/components/Login.js
import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api, { setAuthToken } from '../api';
import { jwtDecode } from 'jwt-decode';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const redirectedMsg = location?.state?.message || '';

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.email || !form.password) {
      setError('Email and password are required.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('auth/login', {
        email: form.email,
        password: form.password
      });

      if (!res || !res.data) {
        setError('Login failed — empty response from server');
        setLoading(false);
        return;
      }

      const token = res.data.token || res.data.accessToken || null;
      if (!token) {
        setError(res.data?.message || 'Login failed: token missing from response');
        setLoading(false);
        return;
      }

      // persist token and set axios header
      setAuthToken(token);

      // prefer server-provided user object
      let user = res.data.user || res.data.userInfo || null;

      // fallback: decode from token
      if (!user) {
        try {
          const payload = jwtDecode(token);
          user = {
            id: payload.id || payload.sub || payload.userId || null,
            name: payload.name || payload.username || null,
            email: payload.email || null,
            role: payload.role || (Array.isArray(payload.roles) ? payload.roles[0] : null)
          };
        } catch {
          user = null;
        }
      }

      if (user) {
        user.role = (user.role || '').toString().toLowerCase(); // normalize role
        localStorage.setItem('user', JSON.stringify(user));
      }

      console.log('[LOGIN SUCCESS]', user);

      // redirect by role
      if (user?.role === 'admin') navigate('/admin');
      else if (user?.role === 'organizer') navigate('/organizer');
      else if (user?.role === 'participant') navigate('/participant');
      else navigate('/');
    } catch (err) {
      console.error('Login error', err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Login failed — please try again';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-bg min-vh-100 d-flex align-items-center justify-content-center">
      <div className="login-card card p-4 shadow-sm" style={{ maxWidth: 520 }}>
        <div className="d-flex align-items-center mb-3">
          <div className="logo-circle me-3" aria-hidden>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2L19 8V16L12 22L5 16V8L12 2Z"
                fill="#0d6efd"
              />
            </svg>
          </div>
          <div>
            <h4 className="mb-0">Welcome back</h4>
            <small className="text-muted">Sign in to your account</small>
          </div>
        </div>

        {redirectedMsg && (
          <div className="alert alert-warning py-2">{redirectedMsg}</div>
        )}
        {error && <div className="alert alert-danger py-2">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Email</label>
            <input
              name="email"
              type="email"
              className="form-control form-control-lg"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
              autoFocus
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold">Password</label>
            <input
              name="password"
              type="password"
              className="form-control form-control-lg"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
            />
          </div>

          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <input
                id="remember"
                type="checkbox"
                className="form-check-input me-1"
              />
              <label htmlFor="remember" className="form-check-label small">
                Remember me
              </label>
            </div>
            <a href="/forgot" className="small link-ghost">
              Forgot password?
            </a>
          </div>

          <button className="btn btn-primary btn-lg w-100" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="text-center mt-3 small text-muted">
          Don’t have an account?{' '}
          <a href="/register" className="link-ghost">
            Create one
          </a>
        </div>
      </div>
    </div>
  );
}
