import React, { useState } from 'react';
import API from '../api';
import { useNavigate } from 'react-router-dom';

export default function CreateEvent(){
  const [title,setTitle]=useState(''); const [description,setDescription]=useState(''); const [location,setLocation]=useState('');
  const [start_time,setStart]=useState(''); const [end_time,setEnd]=useState('');
  const nav = useNavigate();
  async function submit(e){ e.preventDefault(); try{ await API.post('/events',{title,description,location,start_time,end_time}); alert('Event created'); nav('/'); }catch(err){ alert(err.response?.data?.msg || 'Failed to create'); } }
  return (
    <div className="col-md-8 offset-md-2">
      <h3>Create Event</h3>
      <form onSubmit={submit}>
        <div className="mb-3"><label>Title</label><input className="form-control" value={title} onChange={e=>setTitle(e.target.value)} required/></div>
        <div className="mb-3"><label>Description</label><textarea className="form-control" value={description} onChange={e=>setDescription(e.target.value)} /></div>
        <div className="mb-3"><label>Location</label><input className="form-control" value={location} onChange={e=>setLocation(e.target.value)} /></div>
        <div className="mb-3"><label>Start time</label><input type="datetime-local" className="form-control" value={start_time} onChange={e=>setStart(e.target.value)} /></div>
        <div className="mb-3"><label>End time</label><input type="datetime-local" className="form-control" value={end_time} onChange={e=>setEnd(e.target.value)} /></div>
        <button className="btn btn-primary">Create</button>
      </form>
    </div>
  );
}
