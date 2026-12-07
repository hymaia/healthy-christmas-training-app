# Healthy Christmas — Design System

A sober, health-grade UI with a discreet Christmas accent. B2B2C: Santa administers, elves use.

## Tokens

| Token | Value | Usage |
|---|---|---|
| `--pine` | `#123B2F` | primary, doctor bubbles, top bar |
| `--pine-dark` | `#0C2A21` | top bar deep, headings |
| `--cream` | `#FAF6EF` | background, elf bubbles |
| `--holly` | `#C0392B` | urgent, errors, unread dot |
| `--gold` | `#D9A441` | accents, logo mark, stars |
| `--ink` | `#1E2A26` | body text |
| `--sage` | `#6B7F76` | secondary text, read badges |
| `--card` | `#FFFFFF` | cards, panels |
| `--line` | `#E5DED2` | borders |
| radius | `12px` cards, `999px` chips | |
| font | system-ui stack; mono for IDs | |

## Components

- **TopBar**: logo mark (gold star in pine circle) + "Pôle Nord Santé", right: PoleNordID login button
- **StatusBadge**: `unread` (holly dot) / `read` (sage) / `answered` (pine check)
- **PriorityChip**: `LOW` sage, `NORMAL` gold, `URGENT` holly
- **MessageBubble**: elf = cream left, doctor = pine right (white text); photo attachment as rounded card
- **SendBox**: textarea + photo attach + send button; disabled state while POST is stubbed (501)
- **ConsultationRow**: title, last message preview, status badge, unread count

## Screens

1. **Login** — PoleNordID stub: enter elf/doctor name, get a session token
2. **Elf / My consultations** — list of own consultations with status + unread count
3. **Consultation thread** — messages, photo attachments, priority chip, SendBox
4. **Doctor / Inbox** — all consultations sorted by unread, thread view, mark read/answered
