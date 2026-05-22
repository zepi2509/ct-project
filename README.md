# ChurchTools Projects

A lightweight GitLab-like Kanban/project management extension for ChurchTools teams.

## First-release scope

- Main Kanban board entry point for projects, columns, and cards
- Admin entry point for projects, default columns, labels, and integration settings
- Appointment details integration for cards linked to ChurchTools appointments
- Persistence through ChurchTools custom module key-value storage

## Entry points

- `main` / **Kanban Board** — project selector, board columns, card creation/editing, movement, and archiving.
- `admin` / **Kanban Settings** — project, column, label, and contextual integration configuration.
- `appointmentDetails` / **Kanban Tasks** — appointment-detail panel for showing, creating, and linking appointment cards.

## Development

```bash
npm install
npm run dev
```

Set `VITE_KEY=churchtools-projects` in `.env` so local storage and the manifest key match. In local development without a ChurchTools base URL, Kanban data falls back to browser `localStorage` under that key.

## Build and validation

```bash
npm run build
npm run build:simple
npm run build:advanced
npm run build:legacy
```

The first three commands validate the default, simple bundled, and advanced code-split build modes used by the `entry-points` architecture. The legacy command remains available for compatibility with the original Vite configuration.

## Packaging and deployment

```bash
npm run deploy
npm run deploy:simple
npm run deploy:advanced
```

Deployment scripts clean/build the extension and then run `scripts/package.js`, which creates a ZIP archive in `releases/` containing `dist/`. The packaging step expects a system `zip` command to be available (for example through Git Bash, WSL, or another ZIP utility on Windows).
