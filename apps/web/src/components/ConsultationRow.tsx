import { useEffect, useState } from 'react';
import type { ConsultationSummary } from '../api';

const STATUS_LABEL: Record<number, { label: string; cls: string }> = {
  0: { label: 'unread', cls: 'b-unread' },
  1: { label: 'read', cls: 'b-read' },
  2: { label: 'answered', cls: 'b-answered' },
};

export default function ConsultationRow({ c, active, onOpen }: { c: ConsultationSummary; active: boolean; onOpen: () => void }) {
  const [preview, setPreview] = useState('');

  useEffect(() => {
    fetch(`http://localhost:8080/api/consultations/${c.id}`, {
      headers: { 'X-PoleNordID-Token': localStorage.getItem('poleNordIDToken') || 'elf.bob' },
    })
      .then(r => r.json())
      .then(d => setPreview(d.messages.length ? d.messages[0].body.slice(0, 60) : ''))
      .catch(() => {});
  }, [c.id]);

  return (
    <div className={'row' + (active ? ' active' : '')} onClick={onOpen}>
      <div className="t">
        <span>{c.title}</span>
        <span>
          {c.priority && <span className={'chip c-' + c.priority}>{c.priority}</span>}
          <span className={'badge ' + STATUS_LABEL[c.status]?.cls}>{STATUS_LABEL[c.status]?.label}{c.unreadCount > 0 ? ` · ${c.unreadCount}` : ''}</span>
        </span>
      </div>
      {preview && <div className="p">{preview}</div>}
      <div className="p">#{c.id} · {c.elfId} · {c.age} ans · {new Date(c.createdAt).toLocaleString()}</div>
    </div>
  );
}
