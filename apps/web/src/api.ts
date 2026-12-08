export interface User { handle: string; role: 'elf' | 'doctor' | 'client' }
export interface Doctor {
  id: number; handle: string; name: string;
  nextAvailableAt: string | null; minutesUntil: number | null;
}
export type AppointmentStatus = 'AVAILABLE' | 'BOOKED' | 'DONE' | 'CANCELLED';
export interface AvailableSlot {
  id: number; doctorId: number; doctorName: string; startsAt: string; durationMinutes: number;
}
export interface Appointment {
  id: number; doctorId: number; startsAt: string; durationMinutes: number;
  status: AppointmentStatus; elfId: string | null; reason: string | null; joinUrl: string | null;
}

const token = () => localStorage.getItem('poleNordIDToken') || 'elf.bob';
const headers = () => ({ 'X-PoleNordID-Token': token() });

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(path, { ...init, headers: { ...headers(), ...(init?.headers || {}) } });
  if (!r.ok) throw Object.assign(new Error(`${path} → ${r.status}`), { status: r.status });
  if (r.status === 204) return undefined as T;
  return r.json() as Promise<T>;
}

export const api = {
  me: () => req<User>('/api/me'),
  doctors: () => req<Doctor[]>('/api/doctors'),
  available: () => req<AvailableSlot[]>('/api/appointments/available'),
  appointments: () => req<Appointment[]>('/api/appointments'),
  book: (id: number, reason: string) =>
    req<Appointment>(`/api/appointments/${id}/book`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    }),
  cancel: (id: number) => req<void>(`/api/appointments/${id}/cancel`, { method: 'POST' }),
  setStatus: (id: number, status: AppointmentStatus) =>
    req<Appointment>(`/api/appointments/${id}/status`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),
};
