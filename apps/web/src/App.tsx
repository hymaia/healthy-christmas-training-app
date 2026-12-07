import { useEffect, useState } from 'react';
import { api, type ConsultationDetail, type ConsultationSummary, type Doctor, type User } from './api';

const STATUS_LABEL: Record<number, { label: string; cls: string }> = {
  0: { label: 'unread', cls: 'b-unread' },
  1: { label: 'read', cls: 'b-read' },
  2: { label: 'answered', cls: 'b-answered' },
};
const waitLabel = (min: number) =>
  min < 10 ? 'under 10 minutes' : min < 30 ? 'between 10 and 30 minutes' : min < 60 ? 'between 30 and 60 minutes' : 'over 60 minutes';

export default function App() {
  const [me, setMe] = useState<User | null>(null);
  const [list, setList] = useState<ConsultationSummary[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [current, setCurrent] = useState<ConsultationDetail | null>(null);
  const [sortNote, setSortNote] = useState('');

  const refresh = () => {
    api.consultations().then(setList);
    api.doctors().then(setDoctors);
  };

  useEffect(() => {
    const t = localStorage.getItem('poleNordIDToken');
    if (!t) return;
    api.me().then(setMe).then(refresh).catch(console.error);
  }, []);

  if (!me) return <Login onLogin={(h) => { localStorage.setItem('poleNordIDToken', h); api.me().then(setMe); refresh(); }} />;

  const nextDoc = doctors[0];

  return (
    <>
      <div className="topbar">
        <div className="logo">★</div><b>Pôle Nord Santé — Healthy Christmas</b>
        <div className="spacer" />
        {nextDoc && <span className="who">Next available doctor: {nextDoc.name} in {waitLabel(nextDoc.minutesUntil)}</span>}
        <span className="who">{me.handle} ({me.role})</span>
        <button className="btn" onClick={() => { localStorage.removeItem('poleNordIDToken'); setMe(null); setCurrent(null); }}>PoleNordID sign out</button>
      </div>
      <div className="layout">
        <div className="sidebar">
          <h2>{me.role === 'elf' ? 'My consultations' : 'Inbox — all consultations'}</h2>
          {me.role !== 'elf' && (
            <div style={{ margin: '0 4px 10px' }}>
              <select
                style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid var(--line)' }}
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value === 'nextAvailable') {
                    api.sortedByNextAvailable().then(setList).catch((err) =>
                      setSortNote(`sorted-by-next-available → ${err.status}: route not added yet (spec is in the exercise slides)`));
                  } else { setSortNote(''); api.consultations().then(setList); }
                }}
              >
                <option value="">Sort: newest first</option>
                <option value="nextAvailable">Sort: next available doctor</option>
              </select>
              {sortNote && <div className="note" style={{ padding: '6px 4px 0' }}>{sortNote}</div>}
            </div>
          )}
          {list.map(c => (
            <div key={c.id} className={'row' + (current?.id === c.id ? ' active' : '')} onClick={() => api.consultation(c.id).then(setCurrent)}>
              <div className="t">
                <span>{c.title}</span>
                <span>
                  <span className={'chip c-' + c.priority}>{c.priority}</span>
                  <span className={'badge ' + STATUS_LABEL[c.status]?.cls}>{STATUS_LABEL[c.status]?.label}{c.unreadCount > 0 ? ` · ${c.unreadCount}` : ''}</span>
                </span>
              </div>
              <div className="p">#{c.id} · {c.elfId} · {new Date(c.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
        {current ? <Thread c={current} me={me} onChanged={() => api.consultation(current.id).then(setCurrent)} /> : <div className="thread"><p className="meta">Select a consultation.</p></div>}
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

function Thread({ c, me, onChanged }: { c: ConsultationDetail; me: User; onChanged: () => void }) {
  const [draft, setDraft] = useState('');
  const [prio, setPrio] = useState<'LOW' | 'NORMAL' | 'URGENT'>(c.priority);
  const [err, setErr] = useState('');

  const send = async () => {
    setErr('');
    try { await api.sendMessage(c.id, draft, prio); setDraft(''); onChanged(); }
    catch (e: any) { setErr(e.message); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="thread" style={{ flex: 1 }}>
        <h1>{c.title}<span className={'chip c-' + c.priority}>{c.priority}</span></h1>
        <div className="meta">Consultation #{c.id} · opened {new Date(c.createdAt).toLocaleString()} · {c.elfId}</div>
        {c.messages.map(m => (
          <div key={m.id} className={'msg ' + (m.sender.startsWith('dr.') ? 'doc' : 'elf')}>
            {m.body}
            {m.photoUrl && <div className="photo">📷 {m.photoUrl}</div>}
            <div className="meta">
              {m.sender} · {new Date(m.sentAt).toLocaleString()} · {m.status}
              {me.role !== 'elf' && m.status !== 'answered' && (
                <button className="btn" style={{ padding: '2px 10px', marginLeft: 8, fontSize: 11 }} onClick={() => api.setStatus(m.id, 'answered').then(onChanged)}>mark answered</button>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="sendbox">
        <textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="Write a message… (async, no live chat)" />
        <div className="bar">
          <select value={prio} onChange={e => setPrio(e.target.value as any)} style={{ padding: '8px', borderRadius: 8, border: '1px solid var(--line)' }}>
            <option>LOW</option><option>NORMAL</option><option>URGENT</option>
          </select>
          <button className="btn" disabled={!draft.trim()} onClick={send}>Send 🎁</button>
        </div>
        {err && <div className="note">{err}</div>}
      </div>
    </div>
  );
}
