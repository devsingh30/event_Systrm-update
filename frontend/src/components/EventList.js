// src/components/EventList.js
import React, { useEffect, useState } from 'react';
import api from '../api';
import './EventList.css'; // optional, create to style cards

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function EventList() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null); // id of event being registered/unregistered

  async function fetchEvents() {
    try {
      setLoading(true);
      const res = await api.get('events'); // GET /api/events
      setEvents(res.data || []);
    } catch (err) {
      console.error('Failed to fetch events', err);
      alert('Failed to load events');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchEvents();
  }, []);

  // register / unregister
  async function toggleRegister(ev) {
    const token = localStorage.getItem('token');
    if (!token) {
      // not logged in -> go to login page
      window.location.href = '/login';
      return;
    }

    setActionLoading(ev.id);
    try {
      if (ev.is_registered) {
        // unregister
        await api.post(`events/${ev.id}/unregister`);
        // update local state
        setEvents(prev => prev.map(e => e.id === ev.id ? { ...e, is_registered: false, participant_count: Math.max(0, (e.participant_count || 0) - 1) } : e));
      } else {
        // register
        await api.post(`events/${ev.id}/register`);
        setEvents(prev => prev.map(e => e.id === ev.id ? { ...e, is_registered: true, participant_count: (e.participant_count || 0) + 1 } : e));
      }
    } catch (err) {
      console.error('Register error', err);
      const msg = err?.response?.data?.message || err?.response?.data || 'Action failed';
      alert(msg);
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) return <div className="container p-4">Loading events...</div>;

  return (
    <div className="container p-4">
      <h2>Upcoming Events</h2>
      {events.length === 0 && <p>No events yet.</p>}

      <div className="events-grid">
        {events.map(ev => {
          const open = !ev.date || new Date(ev.date) > new Date(); // simple status
          return (
            <div className="event-card" key={ev.id}>
              <div className="event-card-body">
                <h3 className="event-title">{ev.title}</h3>
                <div className="event-meta">
                  <span>{formatDate(ev.date)}</span>
                  <span> • Max: {ev.max_participants ?? '—'}</span>
                  <span> • Registered: {ev.participant_count ?? 0}</span>
                </div>
                <p className="event-desc">{ev.description}</p>
              </div>

              <div className="event-card-footer">
                <span className={`badge ${open ? 'badge-open' : 'badge-closed'}`}>
                  {open ? 'Open' : 'Closed'}
                </span>

                <div style={{ marginLeft: 'auto' }}>
                  <button
                    className="btn btn-primary"
                    onClick={() => toggleRegister(ev)}
                    disabled={actionLoading === ev.id}
                    aria-label={ev.is_registered ? 'Unregister' : 'Register'}
                  >
                    {actionLoading === ev.id ? 'Please wait...' : ev.is_registered ? 'Unregister' : 'Register'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
