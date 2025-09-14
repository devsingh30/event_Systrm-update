// frontend/src/components/AdminDashboard.js
import React, { useEffect, useState } from 'react';
import api from '../api';

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      // NOTE: no leading slash — api.baseURL already includes the /api/ prefix
      const [uRes, eRes] = await Promise.all([
        api.get('admin/users'),
        api.get('events')
      ]);

      setUsers(uRes?.data?.users ?? uRes?.data ?? []);
      setEvents(eRes?.data?.events ?? eRes?.data ?? []);
    } catch (err) {
      console.error('fetchAll error', err);

      if (err?.response?.status === 401) {
        // Defensive UX: api interceptor may already clear token and redirect.
        alert('Access denied — Admins only. Please sign in with an Admin account.');
        window.location.replace('/login');
        return;
      }

      alert('Failed to load admin data. Please check the console for details.');
    } finally {
      setLoading(false);
    }
  }

  async function promoteToOrganizer(userId) {
    try {
      await api.post(`admin/users/${userId}/promote`, { role: 'organizer' });
      fetchAll();
    } catch (err) {
      console.error('promote error', err);
      if (err?.response?.status === 401) {
        alert('Access denied — Admins only. Please sign in with an Admin account.');
        window.location.replace('/login');
        return;
      } else if (err?.response?.status === 403) {
        alert('Forbidden — you do not have permission to promote users.');
        return;
      }
      alert('Action failed. See console for details.');
    }
  }

  async function deleteUser(userId) {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await api.delete(`admin/users/${userId}`);
      alert('User deleted successfully');
      fetchAll();
    } catch (err) {
      console.error('deleteUser error', err);
      if (err?.response?.status === 401) {
        alert('Access denied — please log in again as Admin.');
        window.location.replace('/login');
      } else if (err?.response?.status === 403) {
        alert('Forbidden — only Admins can delete users.');
      } else {
        alert('Delete failed. Check console for details.');
      }
    }
  }

  async function deleteEvent(eventId) {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      await api.delete(`events/${eventId}`);
      alert('Event deleted successfully');
      fetchAll();
    } catch (err) {
      console.error('deleteEvent error', err);
      if (err?.response?.status === 401) {
        alert('Access denied — please log in again as Admin.');
        window.location.replace('/login');
      } else if (err?.response?.status === 403) {
        alert('Forbidden — you are not allowed to delete that event.');
      } else {
        alert('Delete failed. Check console for details.');
      }
    }
  }

  return (
    <div className="container app-container">
      <h2 className="page-title">Admin Dashboard</h2>
      <p className="page-sub">Manage users and events</p>

      <div className="row">
        <div className="col-12 mb-4">
          <div className="card dash-card">
            <div className="card-body">
              <h5 className="card-title">Create Organizer / Admin</h5>
              <p className="small-muted">Use admin panel to add new users.</p>
            </div>
          </div>
        </div>

        {/* Registered Users — full width */}
        <div className="col-12 mb-4">
          <div className="card dash-card h-100">
            <div className="card-body">
              <h5 className="card-title">Registered Users</h5>
              <div className="table-responsive" style={{ maxHeight: 380 }}>
                <table className="table table-striped table-compact w-100">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 ? (
                      <tr><td colSpan="5" className="text-muted">No users found</td></tr>
                    ) : users.map((u, i) => (
                      <tr key={u.id ?? i}>
                        <td>{i + 1}</td>
                        <td>{u.name}</td>
                        <td style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</td>
                        <td>
                          <span
                            className={
                              `badge ${String(u.role).toLowerCase() === 'admin' ? 'bg-primary' :
                                String(u.role).toLowerCase() === 'organizer' ? 'bg-warning text-dark' :
                                'bg-success'}`
                            }
                          >
                            {u.role}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            <button className="btn btn-sm btn-outline-primary" onClick={() => promoteToOrganizer(u.id)}>Promote</button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => deleteUser(u.id)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {loading && <div className="small-muted mt-2">Loading...</div>}
            </div>
          </div>
        </div>

        {/* Events — full width, below Users */}
        <div className="col-12 mb-4">
          <div className="card dash-card h-100">
            <div className="card-body">
              <h5 className="card-title">Events</h5>
              <div className="table-responsive" style={{ maxHeight: 300 }}>
                <table className="table table-striped table-compact w-100">
                  <thead className="table-light">
                    <tr><th>#</th><th>Title</th><th>Description</th><th>Date</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {events.length === 0 ? (
                      <tr><td colSpan="5" className="text-muted">No events found</td></tr>
                    ) : events.map((ev, i) => (
                      <tr key={ev.id ?? i}>
                        <td>{i + 1}</td>
                        <td>{ev.title}</td>
                        <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.description}</td>
                        <td>{String(ev.start_time || ev.date || '').split('T')[0]}</td>
                        <td>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => deleteEvent(ev.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {loading && <div className="small-muted mt-2">Loading...</div>}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
