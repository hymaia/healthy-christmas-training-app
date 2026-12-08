import { useEffect, useRef, useState } from 'react';
import { api, type Appointment, type AvailableSlot, type Doctor, type User } from './api';
import { waitLabel as startsInLabel } from './api/doctors';
import AppointmentRow from './components/AppointmentRow';

const waitLabel = (min: number) =>
  min < 10 ? 'under 10 minutes' : min < 30 ? 'between 10 and 30 minutes' : min < 60 ? 'between 30 and 60 minutes' : 'over 60 minutes';

const LIST_TITLE: Record<User['role'], string> = {
  elf: 'My appointments',
  doctor: 'My schedule',
  client: 'All appointments',
};

export default function App() {
  const [me, setMe] = useState<User | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [currentId, setCurrentId] = useState<number | null>(null);

  const refresh = () => {
    api.appointments().then(setAppointments);
    api.available().then(setSlots);
    api.doctors().then(setDoctors);
  };

  useEffect(() => {
    const t = localStorage.getItem('poleNordIDToken');
    if (!t) return;
    api.me().then(setMe).then(refresh).catch(console.error);
  }, []);

  if (!me) return <Login onLogin={(h) => { localStorage.setItem('poleNordIDToken', h); api.me().then(setMe); refresh(); }} />;

  const nextDoc = doctors[0];
  const current = appointments.find(a => a.id === currentId) ?? null;

  return (
    <>
      <div className="topbar">
        <div className="logo">★</div><b>Pôle Nord Santé — Healthy Christmas</b>
        <div className="spacer" />
        {nextDoc?.minutesUntil != null && <span className="who">Next available doctor: {nextDoc.name} in {waitLabel(nextDoc.minutesUntil)}</span>}
        <span className="who">{me.handle} ({me.role})</span>
        <button className="btn" onClick={() => { localStorage.removeItem('poleNordIDToken'); setMe(null); setCurrentId(null); }}>PoleNordID sign out</button>
      </div>
      <div className="layout">
        <div className="sidebar">
          <h2>{LIST_TITLE[me.role]}</h2>
          {appointments.map(a => (
            <AppointmentRow key={a.id} a={a} active={a.id === currentId} onOpen={() => setCurrentId(a.id)} />
          ))}
          {appointments.length === 0 && <p className="meta">No appointment yet.</p>}
        </div>
        {current
          ? <AppointmentDetail a={current} me={me} onChanged={refresh} onClose={() => setCurrentId(null)} />
          : me.role === 'elf'
            ? <FindAppointment slots={slots} onBooked={(a) => { refresh(); setCurrentId(a.id); }} />
            : <div className="main"><p className="meta">Select an appointment.</p></div>}
      </div>
    </>
  );
}

function Login({ onLogin }: { onLogin: (h: string) => void }) {
  const [h, setH] = useState('elf.bob');
  return (
    <div className="login">
      <div className="logo" style={{ marginBottom: 12 }}>★</div>
      <h1>Pôle Nord Santé</h1>
      <p>Sign in with PoleNordID (stubbed). Try <code>elf.bob</code>, <code>dr.holly</code> (doctor), <code>santa.claus</code> (client).</p>
      <input value={h} onChange={e => setH(e.target.value)} placeholder="elf.bob" />
      <button className="btn" style={{ width: '100%' }} onClick={() => onLogin(h)}>Sign in with PoleNordID</button>
    </div>
  );
}

function FindAppointment({ slots, onBooked }: { slots: AvailableSlot[]; onBooked: (a: Appointment) => void }) {
  const [sortBy, setSortBy] = useState<'time' | 'doctor'>('time');
  const [picked, setPicked] = useState<AvailableSlot | null>(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!picked) return;
    reasonRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    reasonRef.current?.focus();
  }, [picked]);

  const sorted = sortBy === 'doctor' ? [...slots].sort((x, y) => x.doctorName.localeCompare(y.doctorName)) : slots;

  const book = async () => {
    if (!picked) return;
    setErr('');
    try {
      const a = await api.book(picked.id, reason);
      setPicked(null);
      setReason('');
      onBooked(a);
    } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div className="main">
      <h1>Find an appointment</h1>
      <p className="meta">Video consultations with the Pôle Nord Santé doctors.</p>
      <select className="sort" value={sortBy} onChange={e => setSortBy(e.target.value as 'time' | 'doctor')}>
        <option value="time">Sort: soonest first</option>
        <option value="doctor">Sort: by doctor</option>
      </select>
      <div className="slots">
        {sorted.map(s => (
          <div key={s.id} className={'slot' + (picked?.id === s.id ? ' active' : '')}>
            <div>
              <b>{s.doctorName}</b>
              <div className="meta">{new Date(s.startsAt).toLocaleString()} · {s.durationMinutes} min · {startsInLabel(s.startsAt)}</div>
            </div>
            <button className="btn" onClick={() => setPicked(s)}>Book</button>
          </div>
        ))}
        {sorted.length === 0 && <p className="meta">No free slot right now.</p>}
      </div>
      {picked && (
        <div className="bookbox">
          <label htmlFor="reason">Why do you need a doctor?</label>
          <textarea id="reason" ref={reasonRef} value={reason} onChange={e => setReason(e.target.value)} />
          <div className="bar">
            <button className="btn" disabled={!reason.trim()} onClick={book}>Book with {picked.doctorName}</button>
          </div>
          {err && <div className="note">{err}</div>}
        </div>
      )}
    </div>
  );
}

function AppointmentDetail({ a, me, onChanged, onClose }: { a: Appointment; me: User; onChanged: () => void; onClose: () => void }) {
  return (
    <div className="main">
      <button className="link" onClick={onClose}>← Back</button>
      <h1>Appointment #{a.id}</h1>
      <div className="meta">{new Date(a.startsAt).toLocaleString()} · {a.durationMinutes} min · {a.status.toLowerCase()}{a.elfId ? ` · ${a.elfId}` : ''}</div>
      {me.role !== 'client' && a.reason && <p className="reason">{a.reason}</p>}
      <div className="bar">
        {a.joinUrl && <a className="btn" href={a.joinUrl} target="_blank" rel="noreferrer">Join call</a>}
        {me.role === 'elf' && a.status === 'BOOKED' && (
          <button className="btn secondary" onClick={() => api.cancel(a.id).then(() => { onChanged(); onClose(); })}>Cancel appointment</button>
        )}
        {me.role === 'doctor' && a.status === 'BOOKED' && (
          <button className="btn" onClick={() => api.setStatus(a.id, 'DONE').then(onChanged)}>Mark done</button>
        )}
      </div>
    </div>
  );
}
