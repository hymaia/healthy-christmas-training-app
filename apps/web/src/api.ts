export interface User { handle: string; role: 'elf' | 'doctor' | 'client' }
export interface Doctor { id: number; name: string; nextAvailableAt: string; minutesUntil: number }
export interface ConsultationSummary {
  id: number; title: string; elfId: string; age: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH'; priority?: 'LOW' | 'NORMAL' | 'URGENT' | null;
  status: number; unreadCount: number; createdAt: string;
}
export interface Message {
  id: number; consultationId: number; sender: string; body: string;
  photoUrl: string | null; status: 'unread' | 'read' | 'answered'; sentAt: string;
}
export interface ConsultationDetail extends Omit<ConsultationSummary, 'status' | 'unreadCount'> {
  messages: Message[];
}

const token = () => localStorage.getItem('poleNordIDToken') || 'elf.bob';
const headers = () => ({ 'X-PoleNordID-Token': token() });

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(path, { ...init, headers: { ...headers(), ...(init?.headers || {}) } });
  if (!r.ok) throw Object.assign(new Error(`${path} → ${r.status}`), { status: r.status });
  return r.json() as Promise<T>;
}

export const api = {
  me: () => req<User>('/api/me'),
  doctors: () => req<Doctor[]>('/api/doctors'),
  consultations: (sort?: string) => req<ConsultationSummary[]>(`/api/consultations${sort ? `?sort=${sort}` : ''}`),
  consultation: (id: number) => req<ConsultationDetail>(`/api/consultations/${id}`),
  sendMessage: (id: number, body: string) =>
    req<Message>(`/api/consultations/${id}/messages`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    }),
  setStatus: (id: number, status: 'unread' | 'read' | 'answered') =>
    req<Message>(`/api/messages/${id}/status`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),
};
