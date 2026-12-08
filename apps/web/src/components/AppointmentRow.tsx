import { useEffect, useState } from 'react';
import type { Appointment } from '../api';

export default function AppointmentRow({ a, active, onOpen }: { a: Appointment; active: boolean; onOpen: () => void }) {
  const [doctorName, setDoctorName] = useState('');

  useEffect(() => {
    fetch(`http://localhost:8080/api/doctors/${a.doctorId}`)
      .then(r => r.json())
      .then(d => setDoctorName(d.name))
      .catch(() => {});
  }, [a.doctorId]);

  return (
    <div className={'row' + (active ? ' active' : '')} onClick={onOpen}>
      <div className="t">
        <span>{new Date(a.startsAt).toLocaleString()}</span>
        <span className={'badge b-' + a.status}>{a.status.toLowerCase()}</span>
      </div>
      <div className="p">{doctorName}{a.elfId ? ` · ${a.elfId}` : ''} · {a.durationMinutes} min</div>
    </div>
  );
}
