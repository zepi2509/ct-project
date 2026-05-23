---
date: 2026-05-23T13:27:53+0200
author: Noah Zepner
commit: 10c0ba3
branch: entry-points
repository: ct-project
topic: "Preline UI adoption"
tags: [design, kanban-ui, preline, tailwind, vite]
status: ready
parent: .rpiv/artifacts/research/2026-05-23_13-18-50_preline-ui-adoption.md
last_updated: 2026-05-23T14:05:00+0200
last_updated_by: Noah Zepner
---

# Design: Preline UI adoption

## Summary
Adopt bundled Tailwind v4 and Preline UI for the ChurchTools Kanban extension without changing persistence, domain types, public entry-point names, or the plain TypeScript rendering model. The design uses an inline CSS injector plus a shared `preline/non-auto` initialization helper that cleans and reinitializes selected Preline plugin collections after each `innerHTML` render, then restyles the shared shell and all three surfaces.

## Requirements
- Add bundled Tailwind/Preline dependencies and Vite wiring.
- Deliver generated CSS reliably inside ChurchTools by injecting the bundled stylesheet once at runtime.
- Initialize Preline JS after every DOM replacement in main, appointment details, and admin entry points.
- Include `HSSelect` plus dropdown/tabs/overlay in the limited Preline plugin set.
- Preserve existing IDs, `data-*` attributes, escaping, native value reads, storage flows, and build modes.
- Validate `npm run build:simple` and `npm run build:advanced`.

## Current State Analysis
### Key Discoveries
- The library entry remains `src/index.ts` in both Vite modes (`vite.config.ts:36`, `vite.config.ts:52`).
- Current production CSS is inline/string-generated; only development imports reset CSS (`src/ui/status.ts:9-33`, `src/lib/main.ts:10-12`).
- Entry points replace `element.innerHTML` and then attach handlers (`src/entry-points/main.ts:108-109`, `src/entry-points/admin.ts:93-94`, `src/entry-points/appointment-details.ts:78-108`).
- Behavioral selectors are load-bearing for persistence and event flow (`src/entry-points/main.ts:154-207`, `src/entry-points/admin.ts:173-207`, `src/entry-points/appointment-details.ts:156-165`).
- `escapeHtml()` must remain the string-rendering boundary for all user/domain values (`src/ui/status.ts:61-67`).

## Scope
### Building
- Tailwind v4 / Preline package and Vite plugin wiring.
- `src/ui/preline.css` CSS entry and `src/ui/preline.ts` runtime CSS + JS init helper.
- Shared shell/status markup conversion to Tailwind/Preline-compatible classes.
- Main board, appointment panel, and admin settings restyles using Preline/Tailwind classes while preserving behavior.

### Not Building
- No persistence/data schema changes.
- No React/Vue/Svelte migration.
- No CDN assets.
- No change to manifest entry names, public loader exports, or storage service behavior.
- No new product features beyond UI-library adoption.

## Decisions
### CSS delivery
**Ambiguity**: Normal Vite CSS imports may emit a separate CSS asset in library mode, and ChurchTools loading behavior for that asset is not guaranteed (`vite.config.ts:36`, `vite.config.ts:52`).
**Explored**: Normal CSS asset — standard Vite behavior but may miss styles; inline injector — reliable ChurchTools delivery but needs runtime helper; dual fallback — resilient but risks duplicate CSS.
**Decision**: Use an inline CSS injector imported from `?inline` and inject once into `document.head`.

### Preline initialization
**Ambiguity**: `HSStaticMethods.autoInit()` is document-wide while extension surfaces only own their `element` subtree.
**Explored**: Full auto init, manual instances, or `preline/non-auto` limited plugin initialization.
**Decision**: Use `preline/non-auto`, call `cleanCollection()` then `autoInit()` after each render, and limit plugins to `dropdown`, `select`, `tabs`, and `overlay`.

### Surface scope
**Decision**: Restyle all three current surfaces: main board, appointment details, and admin settings.

### Data and persistence
**Decision**: Treat Preline as view-only. Preserve domain models, `KanbanStorageService`, selectors, and handler logic.

## Architecture
### package.json — MODIFY
```json
{
    "name": "churchtools-projects",
    "private": true,
    "version": "0.0.1",
    "type": "module",
    "scripts": {
        "clean": "node scripts/clean.js",
        "dev": "vite",
        "dev:legacy": "vite --config vite.config.legacy.ts",
        "build": "tsc && vite build",
        "build:simple": "node scripts/build-mode.js simple",
        "build:advanced": "node scripts/build-mode.js advanced",
        "build:legacy": "tsc && vite build --config vite.config.legacy.ts",
        "preview": "vite preview",
        "deploy": "npm run clean && npm run build && node scripts/package.js",
        "deploy:simple": "npm run clean && npm run build:simple && node scripts/package.js",
        "deploy:advanced": "npm run clean && npm run build:advanced && node scripts/package.js",
        "deploy:legacy": "npm run clean && npm run build:legacy && node scripts/package.js"
    },
    "dependencies": {
        "@churchtools/extension-points": "github:churchtools/churchtools-extension-points",
        "preline": "^4.2.0"
    },
    "devDependencies": {
        "@churchtools/churchtools-client": "^1.4.0",
        "@tailwindcss/forms": "^0.5.10",
        "@tailwindcss/vite": "^4.1.0",
        "@types/node": "^24.3.0",
        "tailwindcss": "^4.1.0",
        "typescript": "^5.9.2",
        "vite": "^7.1.2"
    }
}
```

### vite.config.ts — MODIFY
```ts
import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';
import { copyFileSync, readFileSync } from 'fs';

// https://vitejs.dev/config/
export default ({ mode }) => {
    if (mode === 'development') {
        process.env = { ...process.env, ...loadEnv(mode, process.cwd()) };
    }

    let key = 'default';
    try {
        const manifestPath = resolve(__dirname, 'manifest.json');
        const manifestContent = readFileSync(manifestPath, 'utf-8');
        const manifest = JSON.parse(manifestContent);
        key = manifest.key || 'default';
    } catch (error) {
        console.warn('Could not read manifest.json, will use `default` for key.');
    }

    const isDevelopment = mode === 'development';
    const buildMode = process.env.VITE_BUILD_MODE || 'simple';
    const globalName = `ChurchToolsExtension_${key}`;

    console.log(`Building in ${buildMode} mode for key: ${key}`);

    const simpleBuildConfig = {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: globalName,
            formats: ['es'],
            fileName: (format) => `extension.${format}.js`,
        },
        rollupOptions: {
            output: {
                inlineDynamicImports: true,
            },
        },
    };

    const advancedBuildConfig = {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: globalName,
            formats: ['es'],
            fileName: (format) => `extension.${format}.js`,
        },
        rollupOptions: {
            output: {
                manualChunks: undefined,
            },
        },
        modulePreload: false,
        chunkSizeWarningLimit: 100,
    };

    const copyManifestPlugin = {
        name: 'copy-manifest',
        closeBundle() {
            const manifestSource = resolve(__dirname, 'manifest.json');
            const manifestDest = resolve(__dirname, 'dist/manifest.json');
            try {
                copyFileSync(manifestSource, manifestDest);
                console.log('✓ Copied manifest.json to dist/');
            } catch (error) {
                console.error('Failed to copy manifest.json:', error);
            }
        },
    };

    return defineConfig({
        base: `/extensions/${key}/`,
        build: isDevelopment ? {} : (buildMode === 'advanced' ? advancedBuildConfig : simpleBuildConfig),
        plugins: [
            tailwindcss(),
            ...(!isDevelopment ? [copyManifestPlugin] : []),
        ],
    });
};
```

### src/index.ts — MODIFY
```ts
/**
 * ChurchTools Extension Boilerplate
 *
 * Main exports for the extension library
 */

import { ensurePrelineStyles } from './ui/preline';

ensurePrelineStyles();

// Core functionality
export { renderExtension, KEY } from './lib/main';

// Types
export type { ExtensionContext, EntryPoint, CleanupFunction } from './types/extension';
export type { ExtensionInstance } from './lib/main';

// Entry point loaders - work in both simple and advanced modes
export {
    loadEntryPoint,
    getAvailableEntryPoints,
    hasEntryPoint,
    registerEntryPoint,
    configureExtension,
} from './lib/loaders';

// Configuration types
export type { ExtensionConfig } from './lib/loaders';
```

### src/ui/preline.css — NEW
```css
@import "tailwindcss";
@import "preline/variants.css";
@source "../../node_modules/preline/dist/*.js";
@plugin "@tailwindcss/forms";
```

### src/ui/preline.ts — NEW
```ts
import prelineStyles from './preline.css?inline';
import { HSStaticMethods } from 'preline/non-auto';

const STYLE_ELEMENT_ID = 'ct-projects-preline-styles';
const PRELINE_PLUGINS = ['dropdown', 'select', 'tabs', 'overlay'] as const;

export type PrelinePlugin = typeof PRELINE_PLUGINS[number];

export function ensurePrelineStyles(): void {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ELEMENT_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ELEMENT_ID;
    style.textContent = prelineStyles;
    document.head.appendChild(style);
}

export function mountPreline(_root: ParentNode = document): void {
    if (typeof document === 'undefined') return;
    ensurePrelineStyles();
    try {
        HSStaticMethods.cleanCollection([...PRELINE_PLUGINS]);
    } catch (error) {
        console.warn('[Preline] Unable to clean component collections before init', error);
    }
    HSStaticMethods.autoInit([...PRELINE_PLUGINS]);
}
```

### src/ui/status.ts — MODIFY
```ts
export type StatusTone = 'info' | 'error' | 'empty';

const toneStyles: Record<StatusTone, { icon: string; role: string; live: string; cardClass: string; iconClass: string }> = {
    info: {
        icon: '⏳',
        role: 'status',
        live: 'polite',
        cardClass: 'border-blue-200 text-blue-700',
        iconClass: 'text-blue-600',
    },
    error: {
        icon: '⚠️',
        role: 'alert',
        live: 'assertive',
        cardClass: 'border-red-200 text-red-700',
        iconClass: 'text-red-600',
    },
    empty: {
        icon: '—',
        role: 'status',
        live: 'polite',
        cardClass: 'border-slate-200 text-slate-600',
        iconClass: 'text-slate-500',
    },
};

export function renderUiStyles(): string {
    return `
        <style>
            .ct-projects-shell *, .ct-projects-panel * { box-sizing: border-box; }
            .ct-projects-shell .hs-select-menu, .ct-projects-panel .hs-select-menu { z-index: 40; }
            .ct-projects-shell button:disabled, .ct-projects-panel button:disabled,
            .ct-projects-shell select:disabled, .ct-projects-panel select:disabled,
            .ct-projects-shell input:disabled, .ct-projects-panel input:disabled {
                opacity: 0.55;
                cursor: not-allowed;
            }
            .ct-projects-shell button:focus-visible, .ct-projects-panel button:focus-visible,
            .ct-projects-shell input:focus-visible, .ct-projects-panel input:focus-visible,
            .ct-projects-shell select:focus-visible, .ct-projects-panel select:focus-visible,
            .ct-projects-shell details:focus-visible, .ct-projects-panel details:focus-visible,
            .ct-projects-shell article:focus-visible, .ct-projects-panel article:focus-visible {
                outline: 3px solid rgb(147 197 253);
                outline-offset: 2px;
            }
            .ct-projects-muted { color: rgb(100 116 139); }
            @media (max-width: 760px) {
                .ct-projects-shell { padding: 1rem !important; }
                .ct-projects-responsive-grid { grid-template-columns: 1fr !important; }
            }
        </style>
    `;
}

export function renderStatusCard(message: string, tone: StatusTone = 'info', detail = ''): string {
    const style = toneStyles[tone];
    return `
        <div role="${style.role}" aria-live="${style.live}" class="rounded-xl border bg-white p-8 text-center shadow-sm ${style.cardClass}">
            <div aria-hidden="true" class="mb-3 text-3xl ${style.iconClass}">${style.icon}</div>
            <p class="m-0 font-semibold">${escapeHtml(message)}</p>
            ${detail ? `<p class="mt-2 mb-0 text-sm text-slate-500">${escapeHtml(detail)}</p>` : ''}
        </div>
    `;
}

export function renderPageShell(title: string, description: string, content: string): string {
    return `
        ${renderUiStyles()}
        <main class="ct-projects-shell min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
            <div class="mx-auto max-w-7xl">
                <header class="mb-6 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-blue-50 p-6 shadow-lg shadow-slate-200/60">
                    <p class="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">ChurchTools Projects</p>
                    <h1 class="m-0 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">${escapeHtml(title)}</h1>
                    <p class="mt-2 mb-0 max-w-3xl text-sm text-slate-500 sm:text-base">${escapeHtml(description)}</p>
                </header>
                ${content}
            </div>
        </main>
    `;
}

export const inputClass = 'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:bg-slate-100';
export const primaryButtonClass = 'inline-flex items-center justify-center rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:hover:bg-blue-600';
export const secondaryButtonClass = 'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50';
export const dangerButtonClass = 'inline-flex items-center justify-center rounded-lg border border-red-600 bg-white px-4 py-2 text-sm font-semibold text-red-600 shadow-sm transition hover:bg-red-50';
export const panelClass = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm';

export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
```

### src/entry-points/main.ts — MODIFY
```ts
import type { EntryPoint } from '../lib/main';
import type { MainModuleData } from '@churchtools/extension-points/main';
import type { Board, Card, KanbanColumn, KanbanData, Label, Project } from '../domain/kanban';
import { KanbanStorageService } from '../services/kanban-storage';
import { mountPreline } from '../ui/preline';
import { dangerButtonClass, escapeHtml, inputClass, primaryButtonClass, renderPageShell, renderStatusCard, secondaryButtonClass } from '../ui/status';

const mainEntryPoint: EntryPoint<MainModuleData> = ({ element, KEY }) => {
    console.log('[Main] Initializing Kanban board');

    const storage = new KanbanStorageService(KEY);
    let data: KanbanData | null = null;
    let selectedProjectId = '';
    let isLoading = true;
    let errorMessage = '';

    async function initialize() {
        try {
            isLoading = true;
            render();
            data = await storage.load();
            selectedProjectId = data.projects.find((project) => !project.archived)?.id ?? data.projects[0]?.id ?? '';
            isLoading = false;
            errorMessage = '';
            render();
        } catch (error) {
            console.error('[Main] Initialization error:', error);
            isLoading = false;
            errorMessage = error instanceof Error ? error.message : 'Failed to initialize Kanban board';
            render();
        }
    }

    async function persist(nextData = data): Promise<void> {
        if (!nextData) return;
        data = nextData;
        await storage.save(nextData);
        render();
    }

    function setHtml(html: string): void {
        element.innerHTML = html;
        mountPreline(element);
    }

    function activeProject(): Project | undefined {
        return data?.projects.find((project) => project.id === selectedProjectId && !project.archived)
            ?? data?.projects.find((project) => !project.archived);
    }

    function activeBoard(projectId: string): Board | undefined {
        return data?.boards.find((board) => board.projectId === projectId);
    }

    function boardColumns(boardId: string): KanbanColumn[] {
        return [...(data?.columns.filter((column) => column.boardId === boardId) ?? [])]
            .sort((a, b) => a.order - b.order);
    }

    function columnCards(columnId: string): Card[] {
        return [...(data?.cards.filter((card) => card.columnId === columnId && !card.archived) ?? [])]
            .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
    }

    function projectLabels(projectId: string): Label[] {
        return data?.labels.filter((label) => label.projectId === projectId) ?? [];
    }

    function render() {
        if (isLoading) {
            setHtml(renderPageShell('Project board', 'Track team work across ChurchTools projects.', renderStatusCard('Loading board...')));
            return;
        }

        if (errorMessage) {
            setHtml(renderPageShell('Project board', 'Track team work across ChurchTools projects.', renderStatusCard('Unable to load board', 'error', errorMessage)));
            return;
        }

        const project = activeProject();
        if (!data || !project) {
            setHtml(renderPageShell('Project board', 'Track team work across ChurchTools projects.', renderStatusCard('No active projects found', 'empty', 'Open admin settings to create a project.')));
            return;
        }

        const board = activeBoard(project.id);
        if (!board) {
            setHtml(renderPageShell('Project board', 'Track team work across ChurchTools projects.', renderStatusCard('No board found for this project', 'empty')));
            return;
        }

        const columns = boardColumns(board.id);
        const labels = projectLabels(project.id);
        const content = `
            <section class="ct-projects-responsive-grid mb-5 grid grid-cols-[minmax(220px,1fr)_auto] items-end justify-between gap-4">
                <label class="grid gap-1.5 text-sm font-semibold text-slate-700">
                    Project
                    <select id="project-select" aria-label="Select active project" class="${inputClass}">
                        ${data.projects.filter((item) => !item.archived).map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === project.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}
                    </select>
                </label>
                <form id="create-card-form" class="flex flex-wrap gap-2" aria-label="Create a card">
                    <input id="new-card-title" required maxlength="120" placeholder="New card title" aria-label="New card title" class="${inputClass} min-w-[260px]" />
                    <button type="submit" ${columns.length ? '' : 'disabled'} class="${primaryButtonClass}">Create card</button>
                </form>
            </section>
            ${columns.length ? `
                <section aria-label="Kanban board columns" class="grid gap-4 overflow-x-auto pb-2" style="grid-template-columns: repeat(${Math.max(columns.length, 1)}, minmax(240px, 1fr));">
                    ${columns.map((column, columnIndex) => renderColumn(column, columns, columnIndex, labels)).join('')}
                </section>
            ` : renderStatusCard('No columns configured for this board', 'empty', 'Open admin settings to add workflow columns before creating cards.')}
        `;

        setHtml(renderPageShell(project.name, project.description || 'Track cards across board columns.', content));
        attachEventHandlers(columns, labels, board, project);
    }

    function renderColumn(column: KanbanColumn, columns: KanbanColumn[], columnIndex: number, labels: Label[]): string {
        const cards = columnCards(column.id);
        return `
            <article data-column-id="${escapeHtml(column.id)}" role="region" aria-labelledby="column-${escapeHtml(column.id)}" class="min-w-[240px] rounded-xl border border-slate-200 bg-slate-100 p-3 shadow-sm" style="border-top: 4px solid ${escapeHtml(column.color)};">
                <h2 id="column-${escapeHtml(column.id)}" class="mb-3 flex items-center justify-between text-base font-bold text-slate-900">
                    <span>${escapeHtml(column.name)}</span>
                    <span aria-label="${cards.length} cards" class="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-500 shadow-sm">${cards.length}</span>
                </h2>
                <div class="grid gap-3">
                    ${cards.length ? cards.map((card, cardIndex) => renderCard(card, labels, columns, columnIndex, cardIndex, cards.length)).join('') : `<div class="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center text-sm text-slate-500">No cards</div>`}
                </div>
            </article>
        `;
    }

    function renderCard(card: Card, labels: Label[], columns: KanbanColumn[], columnIndex: number, cardIndex: number, columnCardCount: number): string {
        const cardLabels = labels.filter((label) => card.labelIds.includes(label.id));
        return `
            <article data-card-id="${escapeHtml(card.id)}" draggable="true" tabindex="0" aria-labelledby="card-${escapeHtml(card.id)}" class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
                <h3 id="card-${escapeHtml(card.id)}" class="mb-2 text-base font-semibold text-slate-950">${escapeHtml(card.title)}</h3>
                ${card.description ? `<p class="mb-3 whitespace-pre-wrap text-sm text-slate-600">${escapeHtml(card.description)}</p>` : ''}
                <div class="mb-3 flex flex-wrap gap-1.5">
                    ${cardLabels.map((label) => `<span class="rounded-full px-2 py-0.5 text-xs font-bold text-white" style="background: ${escapeHtml(label.color)};">${escapeHtml(label.name)}</span>`).join('')}
                    ${card.dueDate ? `<span class="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-800">Due ${escapeHtml(card.dueDate)}</span>` : ''}
                    ${card.assigneePersonId ? `<span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">Person #${card.assigneePersonId}</span>` : ''}
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                    <button type="button" data-action="move-left" aria-label="Move ${escapeHtml(card.title)} to previous column" ${columnIndex === 0 ? 'disabled' : ''} class="${secondaryButtonClass} px-2 py-1.5">← Move</button>
                    <button type="button" data-action="move-right" aria-label="Move ${escapeHtml(card.title)} to next column" ${columnIndex === columns.length - 1 ? 'disabled' : ''} class="${secondaryButtonClass} px-2 py-1.5">Move →</button>
                    <button type="button" data-action="move-up" aria-label="Move ${escapeHtml(card.title)} up in this column" ${cardIndex === 0 ? 'disabled' : ''} class="${secondaryButtonClass} px-2 py-1.5">↑ Order</button>
                    <button type="button" data-action="move-down" aria-label="Move ${escapeHtml(card.title)} down in this column" ${cardIndex === columnCardCount - 1 ? 'disabled' : ''} class="${secondaryButtonClass} px-2 py-1.5">Order ↓</button>
                    <button type="button" data-action="edit" aria-label="Edit ${escapeHtml(card.title)}" class="${secondaryButtonClass} px-2 py-1.5">Edit</button>
                    <button type="button" data-action="archive" aria-label="Archive ${escapeHtml(card.title)}" class="${dangerButtonClass} px-2 py-1.5">Archive</button>
                </div>
            </article>
        `;
    }

    function attachEventHandlers(columns: KanbanColumn[], labels: Label[], board: Board, project: Project) {
        element.querySelector('#project-select')?.addEventListener('change', (event) => {
            selectedProjectId = (event.target as HTMLSelectElement).value;
            render();
        });

        element.querySelector('#create-card-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const input = element.querySelector('#new-card-title') as HTMLInputElement | null;
            const title = input?.value.trim();
            if (!title || !data) return;
            const firstColumn = columns[0];
            if (!firstColumn) return;
            const now = new Date().toISOString();
            data.cards.push({
                id: createId('card'),
                projectId: project.id,
                boardId: board.id,
                columnId: firstColumn.id,
                title,
                description: '',
                assigneePersonId: null,
                dueDate: null,
                labelIds: [],
                churchToolsContext: null,
                order: columnCards(firstColumn.id).length,
                createdAt: now,
                updatedAt: now,
                completedAt: null,
                archived: false,
            });
            await persist();
        });

        element.querySelectorAll('[data-card-id]').forEach((cardElement) => {
            const cardId = (cardElement as HTMLElement).dataset.cardId!;
            cardElement.addEventListener('dragstart', (event) => {
                (event as DragEvent).dataTransfer?.setData('text/plain', cardId);
            });
            cardElement.querySelectorAll('[data-action]').forEach((button) => {
                button.addEventListener('click', async () => handleCardAction(cardId, (button as HTMLElement).dataset.action!, columns, labels));
            });
        });

        element.querySelectorAll('[data-column-id]').forEach((columnElement) => {
            columnElement.addEventListener('dragover', (event) => event.preventDefault());
            columnElement.addEventListener('drop', async (event) => {
                event.preventDefault();
                const cardId = (event as DragEvent).dataTransfer?.getData('text/plain');
                const columnId = (columnElement as HTMLElement).dataset.columnId;
                if (cardId && columnId) await moveCardToColumn(cardId, columnId);
            });
        });
    }

    async function handleCardAction(cardId: string, action: string, columns: KanbanColumn[], labels: Label[]) {
        if (!data) return;
        const card = data.cards.find((item) => item.id === cardId);
        if (!card) return;
        const columnIndex = columns.findIndex((column) => column.id === card.columnId);

        if (action === 'move-left' && columnIndex > 0) await moveCardToColumn(cardId, columns[columnIndex - 1].id);
        if (action === 'move-right' && columnIndex < columns.length - 1) await moveCardToColumn(cardId, columns[columnIndex + 1].id);
        if (action === 'move-up') await moveCardWithinColumn(cardId, -1);
        if (action === 'move-down') await moveCardWithinColumn(cardId, 1);
        if (action === 'archive' && confirm(`Archive card "${card.title}"? It will be hidden from active board views but kept in storage.`)) {
            card.archived = true;
            card.updatedAt = new Date().toISOString();
            await persist(reorderAll(data));
        }
        if (action === 'edit') await editCard(card, labels);
    }

    async function editCard(card: Card, labels: Label[]) {
        if (!data) return;
        const title = prompt('Card title', card.title)?.trim();
        if (!title) return;
        const description = prompt('Description', card.description) ?? card.description;
        const assigneeRaw = prompt('Assignee person ID (blank for none)', card.assigneePersonId ? String(card.assigneePersonId) : '')?.trim() ?? '';
        const dueDate = prompt('Due date YYYY-MM-DD (blank for none)', card.dueDate ?? '')?.trim() ?? '';
        const labelList = labels.map((label) => `${label.name}=${label.id}`).join(', ');
        const labelRaw = prompt(`Label IDs separated by comma (${labelList})`, card.labelIds.join(', ')) ?? card.labelIds.join(',');
        card.title = title;
        card.description = description;
        card.assigneePersonId = assigneeRaw ? Number(assigneeRaw) || null : null;
        card.dueDate = dueDate || null;
        card.labelIds = labelRaw.split(',').map((value) => value.trim()).filter((value) => labels.some((label) => label.id === value));
        card.updatedAt = new Date().toISOString();
        await persist(data);
    }

    async function moveCardToColumn(cardId: string, columnId: string) {
        if (!data) return;
        const card = data.cards.find((item) => item.id === cardId);
        const targetColumn = data.columns.find((column) => column.id === columnId);
        if (!card || !targetColumn || card.columnId === columnId) return;
        card.columnId = columnId;
        card.order = columnCards(columnId).length;
        card.completedAt = targetColumn.isDoneColumn ? new Date().toISOString() : null;
        card.updatedAt = new Date().toISOString();
        await persist(reorderAll(data));
    }

    async function moveCardWithinColumn(cardId: string, direction: -1 | 1) {
        if (!data) return;
        const card = data.cards.find((item) => item.id === cardId);
        if (!card) return;
        const cards = columnCards(card.columnId);
        const index = cards.findIndex((item) => item.id === cardId);
        const swap = cards[index + direction];
        if (!swap) return;
        [card.order, swap.order] = [swap.order, card.order];
        card.updatedAt = new Date().toISOString();
        swap.updatedAt = card.updatedAt;
        await persist(reorderAll(data));
    }

    function reorderAll(source: KanbanData): KanbanData {
        source.columns.forEach((column) => {
            columnCards(column.id).forEach((card, index) => {
                card.order = index;
            });
        });
        return source;
    }

    function createId(prefix: string): string {
        return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    }

    initialize();

    return () => {
        console.log('[Main] Cleaning up');
    };
};

export { mainEntryPoint };
export default mainEntryPoint;
```

### src/entry-points/appointment-details.ts — MODIFY
```ts

```

### src/entry-points/admin.ts — MODIFY
```ts

```

## Slices
### Slice 1: Build assets and Preline init foundation

**Files**: `package.json`, `vite.config.ts`, `src/index.ts`, `src/ui/preline.css`, `src/ui/preline.ts`

#### Automated Verification:
- [ ] `npm install` updates `package-lock.json` with `preline`, `tailwindcss`, `@tailwindcss/vite`, and `@tailwindcss/forms`.
- [ ] Type checking accepts the `preline/non-auto` import and `./preline.css?inline` import via existing Vite types.
- [ ] `npm run build:simple` reaches Vite bundling with Tailwind plugin enabled.

#### Manual Verification:
- [ ] `src/index.ts` preserves all public exports while injecting Preline styles once.
- [ ] `vite.config.ts` still copies `manifest.json` in production builds and runs Tailwind plugin in development and production.
- [ ] Package/deploy assumptions remain unchanged: scripts and manifest-copy behavior still produce `dist/manifest.json` for packaging.
- [ ] No entry-point source imports Preline directly in this slice.

### Slice 2: Shared shell and status primitives

**Files**: `src/ui/status.ts`

#### Automated Verification:
- [ ] Type checking still accepts all existing imports from `src/ui/status.ts` plus new exported class constants.
- [ ] Grep confirms `escapeHtml` remains exported from `src/ui/status.ts`.

#### Manual Verification:
- [ ] `renderPageShell()` still wraps main/admin pages in `.ct-projects-shell`.
- [ ] `renderUiStyles()` retains scoped focus/disabled/responsive rules for `.ct-projects-shell`, `.ct-projects-panel`, and `.ct-projects-responsive-grid`.
- [ ] `renderStatusCard()` still escapes `message` and `detail` before interpolation.

### Slice 3: Main board Preline restyle

**Files**: `src/entry-points/main.ts`

#### Automated Verification:
- [ ] Type checking accepts `mountPreline` and shared class imports in `src/entry-points/main.ts`.
- [ ] Grep confirms `mountPreline(element)` is reachable through the main board render path via `setHtml()`.
- [ ] Grep confirms selectors `#project-select`, `#create-card-form`, `#new-card-title`, `[data-card-id]`, `[data-column-id]`, and `[data-action]` remain present.

#### Manual Verification:
- [ ] Main board loading/error/empty/active states call `setHtml()` so Preline initializes after DOM replacement.
- [ ] Creating, moving, editing, archiving, and drag/drop card flows still use existing handlers and persistence.
- [ ] Dynamic project, column, card, label, due date, and aria-label strings remain escaped.

### Slice 4: Appointment panel Preline restyle

**Files**: `src/entry-points/appointment-details.ts`

#### Automated Verification:
- [ ] Type checking accepts `mountPreline` and shared class imports in `src/entry-points/appointment-details.ts`.
- [ ] Grep confirms `mountPreline(element)` is reachable through the appointment render path via `setPanelHtml()`.
- [ ] Grep confirms selectors `#create-linked-card`, `#new-card-title`, `#project-select`, `#link-existing-card`, and `#existing-card-select` remain present.

#### Manual Verification:
- [ ] Loading/error/disabled/no-context/active appointment states call `setPanelHtml()` so Preline initializes after DOM replacement.
- [ ] Creating linked cards and linking existing cards still use existing handlers, native input/select reads, storage save, and rerender flow.
- [ ] Appointment title, id, card, project, column, due date, and metadata strings remain escaped before interpolation.

### Slice 5: Admin settings Preline restyle and final checks

**Files**: `src/entry-points/admin.ts`

#### Automated Verification:
- [ ] Type checking accepts `mountPreline` and shared class imports in `src/entry-points/admin.ts`.
- [ ] Grep confirms `mountPreline(element)` is reachable through the admin render path via `setHtml()`.
- [ ] Grep confirms selectors `#context-toggle`, `#project-select`, `#project-form`, `#new-project`, `#archive-project`, `#column-form`, `[data-column-id]`, `[data-action]`, `#label-form`, and `[data-label-id]` remain present.
- [ ] `npm run build:simple` passes.
- [ ] `npm run build:advanced` passes.

#### Manual Verification:
- [ ] Admin loading/error/empty/active states call `setHtml()` so Preline initializes after DOM replacement.
- [ ] Context toggle, project create/update/archive, column add/update/reorder, and label add/update/delete flows still use existing handlers, storage, and notifications.
- [ ] Dynamic admin strings remain escaped, including extension info, project names/descriptions, column names/colors, labels, and aria-label text.

## Desired End State
```ts
// Each render branch follows this lifecycle:
element.innerHTML = renderPageShell(title, description, content);
mountPreline(element);
attachEventHandlers(...);
```

```ts
// Build entry imports bundled CSS once through runtime injection.
import { ensurePrelineStyles } from './ui/preline';
ensurePrelineStyles();
```

## File Map
- `package.json` # MODIFY — add Tailwind/Preline dependencies.
- `vite.config.ts` # MODIFY — add Tailwind Vite plugin while preserving copy-manifest plugin.
- `src/index.ts` # MODIFY — import and run style injection side effect before exports.
- `src/ui/preline.css` # NEW — Tailwind/Preline CSS entry.
- `src/ui/preline.ts` # NEW — inline CSS injector and repeat-safe Preline init helper.
- `src/ui/status.ts` # MODIFY — Tailwind/Preline-compatible shell/status primitives.
- `src/entry-points/main.ts` # MODIFY — main board restyle and init calls.
- `src/entry-points/appointment-details.ts` # MODIFY — appointment panel restyle and init calls.
- `src/entry-points/admin.ts` # MODIFY — admin settings restyle and init calls.

## Ordering Constraints
- Slice 1 must land before any surface uses Preline/Tailwind classes or init calls.
- Slice 2 depends on Slice 1 CSS availability but does not change business logic.
- Slices 3-5 depend on Slice 1 and may use Slice 2 shared primitives.
- Main, appointment, and admin restyles are separable after the shared foundation, but planned sequentially for reviewability.

## Verification Notes
- Run `npm run build:simple` and `npm run build:advanced` after final slice.
- Verify package/deploy assumptions because prior UI/build work required same-day build/deploy hardening (`712940e`).
- Inspect all three surfaces for Preline/Tailwind styling and preserved behavior.
- Confirm repeated rerenders do not duplicate Preline instances or break handlers.
- Confirm escaped user/domain strings remain escaped in body and attribute positions.

## Performance Considerations
- Runtime style injection should be idempotent and run once per document.
- Preline cleanup/init runs after each render; plugin list is intentionally limited to reduce repeated scanning cost.
- Avoid document-wide business event handlers; keep extension interactions scoped to each entry-point `element`.

## Migration Notes
No data migration. No storage schema change. Rollback is a UI/build dependency rollback with existing storage untouched.

## Pattern References
- `src/entry-points/main.ts:108-109` — render then attach handlers.
- `src/entry-points/admin.ts:93-94` — render then attach handlers.
- `src/entry-points/appointment-details.ts:78-108` — render then attach handlers.
- `src/ui/status.ts:9-67` — shared shell/status/escaping utilities.
- `vite.config.ts:36-52` — shared library entry.

## Developer Context
**Q (`vite.config.ts:36/52`): Which Tailwind/Preline CSS delivery pattern should the design use?**
A: Inline injector.

**Q (`src/entry-points/main.ts:155`, `src/entry-points/admin.ts:180`, `src/entry-points/appointment-details.ts:170-171`): Which Preline JS component set should the design initialize first?**
A: Include HSSelect with dropdown/tabs/overlay.

**Q: Design summary ready to proceed to decomposition?**
A: Proceed.

**Q: 5-slice decomposition approved?**
A: Approve.

## Design History
- Slice 1: Build assets and Preline init foundation — approved as generated; verifier noted package-lock is generated by implementation via `npm install`, not emitted as design code
- Slice 2: Shared shell and status primitives — approved as generated; verifier required preserving `.ct-projects-responsive-grid` responsive rule and revised slice includes it
- Slice 3: Main board Preline restyle — approved as generated
- Slice 4: Appointment panel Preline restyle — approved as generated; verified selectors, lifecycle, storage flows, and escaping remain intact
- Slice 5: Admin settings Preline restyle and final checks — approved as generated; verified selectors, lifecycle, storage/notification flows, final simple and advanced builds pass
- Design status marked ready for implementation planning

## References
- `.rpiv/artifacts/discover/2026-05-23_13-08-18_preline-ui-adoption.md`
- `.rpiv/artifacts/research/2026-05-23_13-18-50_preline-ui-adoption.md`
- https://tailwindcss.com/docs/installation/using-vite
- https://preline.co/docs/frameworks-html-vite.html
- https://preline.co/docs/guides/html-vite.html
- https://preline.co/docs/preline-javascript.html
