// src/components/ParticipantDashboard.js
import React, { useEffect, useState } from 'react';
import api from '../api';

export default function ParticipantDashboard() {
  const [registered, setRegistered] = useState([]);
  const [available, setAvailable] = useState([]);
  const [loading, setLoading] = useState(false);

  // in-page notice: { msg, type } where type = 'success'|'danger'|'info'|'warning'
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    fetchLists();
    // eslint-disable-next-line
  }, []);

  // showNotice helper (component-level)
  function showNotice(msg, type = 'info', timeout = 4000) {
    setNotice({ msg, type });
    if (timeout > 0) {
      setTimeout(() => setNotice(null), timeout);
    }
  }

  // small helper to check login
  function isLoggedIn() {
    try {
      return !!localStorage.getItem('token');
    } catch (e) {
      return false;
    }
  }

  async function fetchLists() {
    setLoading(true);
    try {
      const res = await api.get('/participant/events');
      // api returns { registered: [], available: [] }
      setRegistered(res.data.registered || []);
      setAvailable(res.data.available || []);
    } catch (err) {
      console.error('fetchLists error', err);
      showNotice('Failed to load events', 'danger');
    } finally {
      setLoading(false);
    }
  }

  // optimistic helpers
  function moveToRegistered(eventId) {
    const ev = available.find(x => x.id === eventId);
    if (!ev) return;
    setAvailable(prev => prev.filter(x => x.id !== eventId));
    setRegistered(prev => [{ ...ev, status: 'Registered', registered_at: new Date().toISOString() }, ...prev]);
  }
  function moveToAvailable(eventId) {
    const ev = registered.find(x => x.id === eventId);
    if (!ev) return;
    setRegistered(prev => prev.filter(x => x.id !== eventId));
    setAvailable(prev => [{ ...ev, status: 'Available' }, ...prev]);
  }

  async function handleRegister(eventId) {
    if (!isLoggedIn()) return showNotice('Please login to register', 'info');
    // optimistic UI
    moveToRegistered(eventId);
    try {
      const res = await api.post(`/events/${eventId}/register`);
      const msg = res?.data?.message || 'Event registered successfully';
      showNotice(msg, 'success');
      await fetchLists();
    } catch (err) {
      console.error('register failed', err);
      moveToAvailable(eventId);
      const msg = err?.response?.data?.message || 'Registration failed';
      showNotice(msg, 'danger');
    }
  }

  async function handleUnregister(eventId) {
    if (!isLoggedIn()) return showNotice('Please login to unregister', 'info');
    // optimistic UI
    moveToAvailable(eventId);
    try {
      const res = await api.post(`/events/${eventId}/unregister`);
      const msg = res?.data?.message || 'You have unregistered from the event';
      showNotice(msg, 'success');
      await fetchLists();
    } catch (err) {
      console.error('unregister failed', err);
      moveToRegistered(eventId);
      const msg = err?.response?.data?.message || 'Unregister failed';
      showNotice(msg, 'danger');
    }
  }

  return (
    <div className="container app-container">
      <div className="mb-4">
        <h1 className="page-title">Participant Dashboard</h1>
        <p className="page-sub">View and manage your registered events</p>
      </div>

      {/* in-page notice (Bootstrap alert) */}
      {notice && (
        <div className={`alert alert-${notice.type} alert-dismissible fade show`} role="alert" style={{ maxWidth: 900 }}>
          {notice.msg}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice(null)} />
        </div>
      )}

      <div className="row">
        {/* Registered (left) */}
        <div className="col-lg-8 mb-4">
          <div className="card dash-card h-100">
            <div className="card-body">
              <h5 className="card-title">My Registered Events</h5>

              {loading ? (
                <div className="empty-state">Loading…</div>
              ) : registered.length === 0 ? (
                <div className="empty-state">You haven’t registered for any events yet.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-striped table-hover align-middle">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: 60 }}>#</th>
                        <th>Event</th>
                        <th style={{ width: 150 }}>Date</th>
                        <th style={{ width: 130 }}>Status</th>
                        <th style={{ width: 140 }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registered.map((ev, i) => (
                        <tr key={ev.id}>
                          <td className="fw-bold">{i + 1}</td>
                          <td>{ev.title}</td>
                          <td>{(ev.start_time || '').split('T')[0]}</td>
                          <td><span className="badge bg-success">{ev.status || 'Registered'}</span></td>
                          <td>
                            <button className="btn btn-outline-danger btn-sm" onClick={() => handleUnregister(ev.id)}>
                              Unregister
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Available (right) */}
        <div className="col-lg-4 mb-4">
          <div className="card available-card h-100">
            <div className="card-body d-flex flex-column">
              <h5 className="card-title">Available Events</h5>

              <div className="mt-2 flex-grow-1">
                {loading ? (
                  <div className="empty-state">Loading…</div>
                ) : available.length === 0 ? (
                  <div className="empty-state">No available events at the moment.</div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {available.map(ev => (
                      <div key={ev.id} className="d-flex justify-content-between align-items-center border rounded p-2 bg-white">
                        <div>
                          <div className="fw-bold">{ev.title}</div>
                          <div className="text-muted small">{(ev.start_time || '').split('T')[0]} • {ev.location || 'Online'}</div>
                        </div>
                        <button className="btn btn-primary btn-sm" onClick={() => handleRegister(ev.id)}>Register</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>

      <div className="page-bottom-space" />
    </div>
  );
}
