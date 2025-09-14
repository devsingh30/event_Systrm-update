// src/components/OrganizerDashboard.js
import React, { useEffect, useState } from 'react';
import api from '../api';

export default function OrganizerDashboard() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', date: '', max_participants: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchEvents(); /* eslint-disable-next-line */ }, []);

  async function fetchEvents() {
    try {
      const res = await api.get('/events/mine');
      setEvents(res.data || []);
    } catch (err) {
      console.error('Error fetching events', err);
    }
  }

  function handleChange(e) { setForm({ ...form, [e.target.name]: e.target.value }); }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/events', form);
      setForm({ title: '', description: '', date: '', max_participants: '' });
      fetchEvents();
      alert('Event created');
    } catch (err) {
      console.error('Error creating event', err);
      alert('Failed to create event');
    } finally { setLoading(false); }
  }

  async function handleDelete(id) {
    if (!confirm('Delete event?')) return;
    try {
      await api.delete(`/events/${id}`);
      fetchEvents();
    } catch (err) {
      console.error('Error deleting event', err);
      alert('Delete failed');
    }
  }

  return (
    <div className="container app-container">
      <h2 className="page-title">Organizer Dashboard</h2>
      <p className="page-sub">Create and manage your events</p>

      <div className="row">
        <div className="col-12 mb-4">
          <div className="card dash-card">
            <div className="card-body">
              <h5 className="card-title">Create New Event</h5>
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label">Title</label>
                  <input name="title" className="form-control" value={form.title} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Description</label>
                  <textarea name="description" className="form-control" value={form.description} onChange={handleChange} required />
                </div>
                <div className="mb-3 row">
                  <div className="col-md-6">
                    <label className="form-label">Date</label>
                    <input type="date" name="date" className="form-control" value={form.date} onChange={handleChange} required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Max Participants</label>
                    <input type="number" name="max_participants" className="form-control" value={form.max_participants} onChange={handleChange} required />
                  </div>
                </div>
                <button className="btn btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Create Event'}</button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="card dash-card">
            <div className="card-body">
              <h5 className="card-title">My Events</h5>
              {events.length === 0 ? <p className="small-muted">No events yet.</p> : (
                <div className="table-responsive">
                  <table className="table table-striped">
                    <thead className="table-light">
                      <tr><th>#</th><th>Title</th><th>Description</th><th>Date</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                      {events.map((ev,i) => (
                        <tr key={ev.id}>
                          <td>{i+1}</td>
                          <td>{ev.title}</td>
                          <td>{ev.description}</td>
                          <td>{(ev.start_time||ev.date||'').split('T')[0]}</td>
                          <td><button className="btn btn-danger btn-sm" onClick={() => handleDelete(ev.id)}>Delete</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
