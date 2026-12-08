# Healthy Christmas — Design System

A sober, health-grade UI with a discreet Christmas accent. B2B2C: Santa administers, elves use.

## Tokens

| Token | Value | Usage |
|---|---|---|
| `--pine` | `#123B2F` | primary, selected cards, `DONE` badge |
| `--pine-dark` | `#0C2A21` | top bar, headings |
| `--cream` | `#FAF6EF` | background, inputs |
| `--holly` | `#C0392B` | errors, cancel actions, `CANCELLED` badge |
| `--gold` | `#D9A441` | primary buttons, logo mark, `BOOKED` badge |
| `--ink` | `#1E2A26` | body text |
| `--sage` | `#6B7F76` | secondary text |
| `--card` | `#FFFFFF` | cards, panels |
| `--line` | `#E5DED2` | borders |
| radius | `12px` cards, `999px` buttons and badges | |
| font | system-ui stack; mono for IDs | |

## Components

- **TopBar**: logo mark (gold star in pine circle) + "Pôle Nord Santé", right: next available doctor, signed-in user, PoleNordID button
- **SlotCard**: doctor name, date and time, duration, wait label ("under 10 min"…), "Book" button
- **BookBox**: labelled textarea "Why do you need a doctor?" + "Book with Dr. …" button
- **AppointmentRow**: date and time, status badge, doctor and elf, duration
- **AppointmentStatusBadge**: `booked` (gold), `done` (pine), `cancelled` (holly)
- **JoinCallButton**: gold button opening the video call, shown while the appointment is booked

## Screens

1. **Login** — PoleNordID stub: enter elf/doctor name, get a session token
2. **Elf / Find an appointment** — free slots as SlotCards, soonest first; picking one opens the BookBox
3. **Elf / My appointments** — AppointmentRows in the sidebar; detail with reason, JoinCallButton and "Cancel appointment"
4. **Doctor / My schedule** — the doctor's AppointmentRows; detail with reason, JoinCallButton and "Mark done"
5. **Santa / All appointments** — every AppointmentRow, read only, without the reasons
