# ChurchTools Projects

A lightweight GitLab-like Kanban/project management extension for ChurchTools teams.

## First-release scope

- Main Kanban board entry point for projects, columns, and cards
- Admin entry point for projects, default columns, labels, and integration settings
- Appointment details integration for cards linked to ChurchTools appointments
- Persistence through ChurchTools custom module key-value storage

## Development

```bash
npm install
npm run dev
```

Set `VITE_KEY=churchtools-projects` in `.env` so local storage and the manifest key match.

## Build

```bash
npm run build
npm run build:simple
npm run build:advanced
```

Deployment packaging remains available through the existing `npm run deploy*` scripts.
