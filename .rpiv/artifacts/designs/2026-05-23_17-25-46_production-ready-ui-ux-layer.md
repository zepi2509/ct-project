---
date: 2026-05-23T17:25:46+0200
author: Noah Zepner
commit: 941deb3
branch: entry-points
repository: ct-project
topic: "Production-ready UI/UX lightweight helper layer"
tags: [design, ui, ux, entry-points, daisyui]
status: ready
parent: .rpiv/artifacts/research/2026-05-23_17-14-44_production-ready-ui-ux-layer.md
last_updated: 2026-05-23T17:25:46+0200
last_updated_by: Noah Zepner
---

# Design: Production-ready UI/UX lightweight helper layer

## Summary
Introduce a lightweight string-rendered UI helper/component layer under `src/ui/` and use it to polish the main board, admin settings, and appointment details surfaces. The design preserves the ChurchTools `EntryPoint(context.element)` contract, full `innerHTML` rerenders, post-render event binding, DaisyUI CSS injection, and existing storage semantics while replacing browser-native prompt/confirm seams in staged workflow slices.

## Requirements
- Build reusable UI primitives for panels, field labels, action bars, empty states, stats, dialogs, and form shells.
- Apply primitives across main board, admin settings, and appointment details.
- Stage workflow replacements as shared confirm primitive, main card edit form, then admin destructive confirmations.
- Keep UI state local to entry points; no persisted UI preferences in this increment.
- Do not change ChurchTools-owned schemas or platform contracts.
- Preserve `npm run build:simple` and `npm run build:advanced` compatibility.

## Current State Analysis
### Key Discoveries
- `src/types/extension.ts:107-109` defines the `EntryPoint` contract.
- `src/lib/main.ts:129-141` passes `context.element` into entry points.
- `src/ui/status.ts:27-103` is the existing shared UI helper and escaping surface.
- `src/entry-points/main.ts:245-268` contains the main card archive and edit prompt seams.
- `src/entry-points/admin.ts:248-253` and `src/entry-points/admin.ts:308-312` contain admin destructive confirmations.
- `src/entry-points/appointment-details.ts:47-160` uses an embedded panel shell, not `renderPageShell()`.

## Scope
### Building
- `src/ui/components.ts` with pure string-rendered component helpers.
- Expanded scoped CSS in `src/ui/status.ts` for dialogs, overlays, helper text, and accessible utility styles.
- Main board polish and staged card archive/card edit workflow replacement.
- Admin polish and shared confirmation pattern for destructive actions.
- Appointment embedded panel polish using the shared primitives.

### Not Building
- No React/Preact/Lit/Web Components runtime.
- No new ChurchTools platform/schema contract.
- No persisted UI preference schema.
- No implementation in source files during design; implementation is downstream.

## Decisions
### Lightweight helper layer
Use pure `renderX(...): string` helpers under `src/ui/`, modeled after `src/ui/status.ts:27-103`. Helpers return markup and never mutate DOM or own persistence.

### Local-only UI state
Keep dialog/edit state in entry-point local variables, matching `src/entry-points/main.ts:12-15` and `src/entry-points/admin.ts:13-16`. Do not add persisted UI preferences.

### Staged workflow replacement
Replace prompt/confirm seams in order: card archive confirmation first, main card edit form second, admin destructive confirmations third. This follows research Developer Context and preserves complete mutation/persist/rerender paths.

### Selector preservation
Shared helpers may render selectors, but entry points remain responsible for binding through `element.querySelector*`. Preserve existing selector contracts unless changed in the same slice.

## Architecture
### src/ui/components.ts — NEW
Full shared string-rendered UI primitive module.
```ts
import { dangerButtonClass, escapeHtml, inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from './status';

export type ButtonTone = 'primary' | 'secondary' | 'danger';
export type StatTone = 'primary' | 'secondary' | 'success' | 'neutral';

export interface ActionButton {
    id?: string;
    action?: string;
    label: string;
    ariaLabel?: string;
    tone?: ButtonTone;
    disabled?: boolean;
    extraClass?: string;
    type?: 'button' | 'submit';
}

export interface ConfirmDialogOptions {
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel?: string;
    tone?: 'danger' | 'primary';
}

export interface FieldOptions {
    id: string;
    label: string;
    value?: unknown;
    placeholder?: string;
    type?: 'text' | 'date' | 'number' | 'color';
    required?: boolean;
    disabled?: boolean;
    maxLength?: number;
    helpText?: string;
    autocomplete?: string;
    className?: string;
}

export interface SelectOption {
    value: string;
    label: string;
    selected?: boolean;
    disabled?: boolean;
}

export interface StatItem {
    label: string;
    value: string | number;
    tone?: StatTone;
}

export function renderPanel(title: string, body: string, options: { id?: string; description?: string; compact?: boolean } = {}): string {
    const id = options.id ?? `panel-${slugify(title)}`;
    return `
        <section aria-labelledby="${escapeHtml(id)}" class="${panelClass} ${options.compact ? 'p-4' : ''}">
            <div class="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h2 id="${escapeHtml(id)}" class="m-0 text-lg font-bold text-base-content">${escapeHtml(title)}</h2>
                    ${options.description ? `<p class="mt-1 mb-0 text-sm text-base-content/60">${escapeHtml(options.description)}</p>` : ''}
                </div>
            </div>
            ${body}
        </section>
    `;
}

export function renderField(options: FieldOptions): string {
    const describedBy = options.helpText ? `${options.id}-help` : '';
    return `
        <label class="form-control grid gap-1.5 text-sm font-semibold text-base-content/75" for="${escapeHtml(options.id)}">
            <span class="label-text font-semibold">${escapeHtml(options.label)}</span>
            <input id="${escapeHtml(options.id)}" type="${options.type ?? 'text'}" value="${escapeHtml(options.value ?? '')}" ${options.placeholder ? `placeholder="${escapeHtml(options.placeholder)}"` : ''} ${options.required ? 'required' : ''} ${options.disabled ? 'disabled' : ''} ${options.maxLength ? `maxlength="${options.maxLength}"` : ''} ${options.autocomplete ? `autocomplete="${escapeHtml(options.autocomplete)}"` : 'autocomplete="off"'} ${describedBy ? `aria-describedby="${escapeHtml(describedBy)}"` : ''} class="${options.className ?? inputClass}" />
            ${options.helpText ? `<span id="${escapeHtml(describedBy)}" class="text-xs font-normal text-base-content/55">${escapeHtml(options.helpText)}</span>` : ''}
        </label>
    `;
}

export function renderSelect(id: string, label: string, options: SelectOption[], config: { disabled?: boolean; ariaLabel?: string; helpText?: string; className?: string } = {}): string {
    const describedBy = config.helpText ? `${id}-help` : '';
    return `
        <label class="form-control grid gap-1.5 text-sm font-semibold text-base-content/75" for="${escapeHtml(id)}">
            <span class="label-text font-semibold">${escapeHtml(label)}</span>
            <select id="${escapeHtml(id)}" ${config.disabled ? 'disabled' : ''} ${config.ariaLabel ? `aria-label="${escapeHtml(config.ariaLabel)}"` : ''} ${describedBy ? `aria-describedby="${escapeHtml(describedBy)}"` : ''} class="${config.className ?? inputClass}">
                ${options.map((option) => `<option value="${escapeHtml(option.value)}" ${option.selected ? 'selected' : ''} ${option.disabled ? 'disabled' : ''}>${escapeHtml(option.label)}</option>`).join('')}
            </select>
            ${config.helpText ? `<span id="${escapeHtml(describedBy)}" class="text-xs font-normal text-base-content/55">${escapeHtml(config.helpText)}</span>` : ''}
        </label>
    `;
}

export function renderActionButton(action: ActionButton): string {
    const className = buttonClass(action.tone ?? 'secondary');
    return `<button ${action.id ? `id="${escapeHtml(action.id)}"` : ''} type="${action.type ?? 'button'}" ${action.action ? `data-action="${escapeHtml(action.action)}"` : ''} ${action.ariaLabel ? `aria-label="${escapeHtml(action.ariaLabel)}"` : ''} ${action.disabled ? 'disabled' : ''} class="${className} ${action.extraClass ?? ''}">${escapeHtml(action.label)}</button>`;
}

export function renderActionBar(actions: ActionButton[], extraClass = ''): string {
    return `<div class="flex flex-wrap gap-2 ${extraClass}">${actions.map(renderActionButton).join('')}</div>`;
}

export function renderStats(items: StatItem[]): string {
    const toneClass: Record<StatTone, string> = { primary: 'text-primary', secondary: 'text-secondary', success: 'text-success', neutral: 'text-base-content' };
    return `
        <div class="stats stats-vertical border border-base-300 bg-base-200 shadow-sm sm:stats-horizontal">
            ${items.map((item) => `
                <div class="stat py-3">
                    <div class="stat-title">${escapeHtml(item.label)}</div>
                    <div class="stat-value ${toneClass[item.tone ?? 'neutral']}">${escapeHtml(item.value)}</div>
                </div>
            `).join('')}
        </div>
    `;
}

export function renderInlineEmpty(message: string, detail = ''): string {
    return `<div class="rounded-box border border-dashed border-base-300 bg-base-100 p-4 text-center text-sm text-base-content/55"><strong>${escapeHtml(message)}</strong>${detail ? `<p class="mt-1 mb-0 text-xs">${escapeHtml(detail)}</p>` : ''}</div>`;
}

export function renderConfirmDialog(options: ConfirmDialogOptions): string {
    const confirmTone = options.tone === 'primary' ? primaryButtonClass : dangerButtonClass;
    return `
        <div class="ct-projects-dialog-backdrop" role="presentation">
            <section role="dialog" aria-modal="true" aria-labelledby="ct-projects-confirm-title" class="ct-projects-dialog card border border-base-300 bg-base-100 shadow-2xl">
                <div class="card-body gap-4 p-5">
                    <div>
                        <h2 id="ct-projects-confirm-title" class="m-0 text-xl font-bold text-base-content">${escapeHtml(options.title)}</h2>
                        <p class="mt-2 mb-0 text-sm text-base-content/65">${escapeHtml(options.message)}</p>
                    </div>
                    <div class="flex flex-wrap justify-end gap-2">
                        <button type="button" data-dialog-action="cancel" class="${secondaryButtonClass}">${escapeHtml(options.cancelLabel ?? 'Cancel')}</button>
                        <button type="button" data-dialog-action="confirm" class="${confirmTone}">${escapeHtml(options.confirmLabel)}</button>
                    </div>
                </div>
            </section>
        </div>
    `;
}

function buttonClass(tone: ButtonTone): string {
    if (tone === 'primary') return primaryButtonClass;
    if (tone === 'danger') return dangerButtonClass;
    return secondaryButtonClass;
}

function slugify(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
```

### src/ui/status.ts:27-103 — MODIFY
Add dialog/accessibility styles to `renderUiStyles()` and keep existing exports intact.
```ts
export function renderUiStyles(): string {
    return `
        <style>
            .ct-projects-shell *, .ct-projects-panel * { box-sizing: border-box; }
            .ct-projects-shell, .ct-projects-panel { font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
            .ct-projects-board-scroll { scrollbar-width: thin; scrollbar-color: rgb(148 163 184) transparent; }
            .ct-projects-card-lift { transition: transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease; }
            .ct-projects-card-lift:hover { transform: translateY(-1px); }
            .ct-projects-shell button:disabled, .ct-projects-panel button:disabled,
            .ct-projects-shell select:disabled, .ct-projects-panel select:disabled,
            .ct-projects-shell input:disabled, .ct-projects-panel input:disabled {
                opacity: 0.55;
                cursor: not-allowed;
            }
            .ct-projects-shell button:focus-visible, .ct-projects-panel button:focus-visible,
            .ct-projects-shell input:focus-visible, .ct-projects-panel input:focus-visible,
            .ct-projects-shell select:focus-visible, .ct-projects-panel select:focus-visible,
            .ct-projects-shell textarea:focus-visible, .ct-projects-panel textarea:focus-visible,
            .ct-projects-shell details:focus-visible, .ct-projects-panel details:focus-visible,
            .ct-projects-shell article:focus-visible, .ct-projects-panel article:focus-visible {
                outline: 3px solid rgb(147 197 253);
                outline-offset: 2px;
            }
            .ct-projects-muted { color: rgb(100 116 139); }
            .ct-projects-dialog-backdrop {
                position: fixed;
                inset: 0;
                z-index: 2147483000;
                display: grid;
                place-items: center;
                padding: 1rem;
                background: rgba(15, 23, 42, 0.44);
            }
            .ct-projects-dialog { width: min(100%, 32rem); }
            .ct-projects-sr-only {
                position: absolute;
                width: 1px;
                height: 1px;
                padding: 0;
                margin: -1px;
                overflow: hidden;
                clip: rect(0, 0, 0, 0);
                white-space: nowrap;
                border: 0;
            }
            @media (max-width: 760px) {
                .ct-projects-shell { padding: 1rem !important; }
                .ct-projects-responsive-grid { grid-template-columns: 1fr !important; }
                .ct-projects-dialog-backdrop { align-items: end; }
            }
        </style>
    `;
}
```

### src/entry-points/main.ts:1-318 — MODIFY
Add local board dialog state, use shared primitives for stats/empty/dialog, replace archive confirm, then replace edit prompts with in-page editor markup.
```ts
import { renderActionButton, renderConfirmDialog, renderField, renderInlineEmpty, renderSelect, renderStats } from '../ui/components';

type BoardDialog =
    | { kind: 'archive-card'; cardId: string }
    | { kind: 'edit-card'; cardId: string }
    | null;

let activeDialog: BoardDialog = null;

// In render(), replace the stats block with:
${'${renderStats(['}
    { label: 'Active cards', value: cards.length, tone: 'primary' },
    { label: 'Workflow columns', value: columns.length, tone: 'secondary' },
    { label: 'Completed', value: doneCards, tone: 'success' },
])}

// In render(), append dialog markup after the board/status content:
${'${renderBoardDialog(labels)}'}

function renderBoardDialog(labels: Label[]): string {
    if (!activeDialog || !data) return '';
    const card = data.cards.find((item) => item.id === activeDialog?.cardId);
    if (!card) return '';

    if (activeDialog.kind === 'archive-card') {
        return renderConfirmDialog({
            title: 'Archive card?',
            message: `Archive "${card.title}"? It will be hidden from active board views but kept in storage.`,
            confirmLabel: 'Archive card',
            tone: 'danger',
        });
    }

    return renderCardEditor(card, labels);
}

function renderCardEditor(card: Card, labels: Label[]): string {
    return `
        <div class="ct-projects-dialog-backdrop" role="presentation">
            <section role="dialog" aria-modal="true" aria-labelledby="card-edit-title" class="ct-projects-dialog card border border-base-300 bg-base-100 shadow-2xl">
                <form id="card-edit-form" class="card-body gap-4 p-5">
                    <div>
                        <h2 id="card-edit-title" class="m-0 text-xl font-bold text-base-content">Edit card</h2>
                        <p class="mt-1 mb-0 text-sm text-base-content/60">Update card details without leaving the board.</p>
                    </div>
                    ${renderField({ id: 'edit-card-title', label: 'Title', value: card.title, required: true, maxLength: 120 })}
                    <label class="form-control grid gap-1.5 text-sm font-semibold text-base-content/75" for="edit-card-description">
                        <span class="label-text font-semibold">Description</span>
                        <textarea id="edit-card-description" maxlength="1000" class="textarea textarea-bordered min-h-28 bg-base-100">${escapeHtml(card.description)}</textarea>
                    </label>
                    <div class="ct-projects-responsive-grid grid grid-cols-2 gap-3">
                        ${renderField({ id: 'edit-card-assignee', label: 'Assignee person ID', type: 'number', value: card.assigneePersonId ?? '', helpText: 'Leave blank for none.' })}
                        ${renderField({ id: 'edit-card-due-date', label: 'Due date', type: 'date', value: card.dueDate ?? '' })}
                    </div>
                    <fieldset class="grid gap-2 rounded-box border border-base-300 p-3">
                        <legend class="px-1 text-sm font-semibold text-base-content/75">Labels</legend>
                        ${labels.length ? labels.map((label) => `
                            <label class="flex items-center gap-2 text-sm text-base-content/75">
                                <input type="checkbox" data-label-option="${escapeHtml(label.id)}" ${card.labelIds.includes(label.id) ? 'checked' : ''} class="checkbox checkbox-sm checkbox-primary" />
                                <span class="badge border-0 text-white" style="background: ${escapeHtml(label.color)};">${escapeHtml(label.name)}</span>
                            </label>
                        `).join('') : renderInlineEmpty('No labels configured', 'Create labels in Kanban Settings.')}
                    </fieldset>
                    <div class="flex flex-wrap justify-end gap-2">
                        <button type="button" data-dialog-action="cancel" class="${secondaryButtonClass}">Cancel</button>
                        <button type="submit" class="${primaryButtonClass}">Save card</button>
                    </div>
                </form>
            </section>
        </div>
    `;
}

// In attachEventHandlers(), after existing bindings:
attachDialogHandlers(labels);

function attachDialogHandlers(labels: Label[]): void {
    element.querySelector('[data-dialog-action="cancel"]')?.addEventListener('click', () => {
        activeDialog = null;
        render();
    });
    element.querySelector('[data-dialog-action="confirm"]')?.addEventListener('click', async () => {
        if (activeDialog?.kind === 'archive-card') await archiveCard(activeDialog.cardId);
    });
    element.querySelector('#card-edit-form')?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (activeDialog?.kind === 'edit-card') await saveCardEdit(activeDialog.cardId, labels);
    });
}

// In handleCardAction(), replace archive/edit branches with:
if (action === 'archive') {
    activeDialog = { kind: 'archive-card', cardId };
    render();
}
if (action === 'edit') {
    activeDialog = { kind: 'edit-card', cardId };
    render();
}

async function archiveCard(cardId: string): Promise<void> {
    if (!data) return;
    const card = data.cards.find((item) => item.id === cardId);
    if (!card) return;
    card.archived = true;
    card.updatedAt = new Date().toISOString();
    activeDialog = null;
    await persist(reorderAll(data));
}

async function saveCardEdit(cardId: string, labels: Label[]): Promise<void> {
    if (!data) return;
    const card = data.cards.find((item) => item.id === cardId);
    if (!card) return;
    const title = (element.querySelector('#edit-card-title') as HTMLInputElement | null)?.value.trim();
    if (!title) return;
    const description = (element.querySelector('#edit-card-description') as HTMLTextAreaElement | null)?.value ?? '';
    const assigneeRaw = (element.querySelector('#edit-card-assignee') as HTMLInputElement | null)?.value.trim() ?? '';
    const dueDate = (element.querySelector('#edit-card-due-date') as HTMLInputElement | null)?.value.trim() ?? '';
    const selectedLabelIds = Array.from(element.querySelectorAll<HTMLInputElement>('[data-label-option]:checked'))
        .map((input) => input.dataset.labelOption ?? '')
        .filter((id) => labels.some((label) => label.id === id));
    card.title = title;
    card.description = description;
    card.assigneePersonId = assigneeRaw ? Number(assigneeRaw) || null : null;
    card.dueDate = dueDate || null;
    card.labelIds = selectedLabelIds;
    card.updatedAt = new Date().toISOString();
    activeDialog = null;
    await persist(data);
}
```

### src/entry-points/admin.ts:1-356 — MODIFY
Use shared panels/action helpers and replace admin destructive confirms with the same local dialog pattern.
```ts
import { renderActionBar, renderConfirmDialog, renderField, renderInlineEmpty, renderPanel, renderSelect } from '../ui/components';

type AdminDialog =
    | { kind: 'archive-project'; projectId: string }
    | { kind: 'delete-label'; labelId: string }
    | null;

let activeDialog: AdminDialog = null;

// In render(), append dialog markup inside content after labels:
${'${renderAdminDialog()}'}

function renderAdminDialog(): string {
    if (!activeDialog || !data) return '';
    if (activeDialog.kind === 'archive-project') {
        const project = data.projects.find((item) => item.id === activeDialog?.projectId);
        if (!project) return '';
        return renderConfirmDialog({
            title: 'Archive project?',
            message: `Archive "${project.name}"? Its cards remain stored but will be hidden from active board and appointment views.`,
            confirmLabel: 'Archive project',
            tone: 'danger',
        });
    }
    const label = data.labels.find((item) => item.id === activeDialog?.labelId);
    if (!label) return '';
    return renderConfirmDialog({
        title: 'Delete label?',
        message: `Delete "${label.name}"? It will be removed from every existing card that uses it.`,
        confirmLabel: 'Delete label',
        tone: 'danger',
    });
}

// Replace local renderPanel() with imported renderPanel(). Existing panel renderers keep their IDs/selectors.
// Replace inline no-label paragraph with:
${'${labels.length ? labels.map(/* existing row mapping */).join(\'\') : renderInlineEmpty(\'No labels yet\', \'Add labels to make cards easier to scan.\') }'}

// In attachEventHandlers(), after existing bindings:
attachAdminDialogHandlers();

function attachAdminDialogHandlers(): void {
    element.querySelector('[data-dialog-action="cancel"]')?.addEventListener('click', () => {
        activeDialog = null;
        render();
    });
    element.querySelector('[data-dialog-action="confirm"]')?.addEventListener('click', async () => {
        if (activeDialog?.kind === 'archive-project') await confirmArchiveProject(activeDialog.projectId);
        if (activeDialog?.kind === 'delete-label') await confirmDeleteLabel(activeDialog.labelId);
    });
}

async function archiveProject(project: Project | undefined) {
    if (!data || !project) return;
    activeDialog = { kind: 'archive-project', projectId: project.id };
    render();
}

async function confirmArchiveProject(projectId: string): Promise<void> {
    if (!data) return;
    const project = data.projects.find((item) => item.id === projectId);
    if (!project) return;
    project.archived = true;
    project.updatedAt = new Date().toISOString();
    selectedProjectId = activeProjects().find((item) => item.id !== project.id)?.id ?? '';
    activeDialog = null;
    await persist(data, 'Project archived');
}

async function deleteLabel(labelId: string) {
    if (!data) return;
    activeDialog = { kind: 'delete-label', labelId };
    render();
}

async function confirmDeleteLabel(labelId: string): Promise<void> {
    if (!data) return;
    data.labels = data.labels.filter((label) => label.id !== labelId);
    data.cards.forEach((card) => { card.labelIds = card.labelIds.filter((id) => id !== labelId); });
    activeDialog = null;
    await persist(data, 'Label deleted');
}
```

### src/entry-points/appointment-details.ts:1-296 — MODIFY
Use shared component helpers while preserving the embedded `.ct-projects-panel` shell and appointment event rerendering.
```ts
import { renderField, renderInlineEmpty, renderPanel, renderSelect } from '../ui/components';

// In normal render(), replace the custom linked count pill with Daisy badge semantics:
<span class="badge badge-primary badge-outline">${'${linkedCards.length}'} linked</span>

// Replace create-linked-card form body with shared field/select helpers:
<form id="create-linked-card" class="ct-projects-responsive-grid grid grid-cols-[minmax(180px,1fr)_minmax(160px,220px)_auto] items-end gap-2" aria-label="Create linked appointment card">
    ${'${renderField({ id: \'new-card-title\', label: \'New card\', value: appointmentTitle, required: true, maxLength: 120, disabled: !canCreateLinkedCard })}'}
    ${'${renderSelect(\'project-select\', \'Project\', projects.length ? projects.map((project) => ({ value: project.id, label: project.name })) : [{ value: \'\', label: \'No active projects\', disabled: true }], { disabled: !canCreateLinkedCard })}'}
    <button type="submit" ${'${canCreateLinkedCard ? \'\' : \'disabled\'}'} class="${primaryButtonClass}">Create linked card</button>
</form>

function renderLinkedCards(cards: Card[]): string {
    return renderPanel('Linked cards', `
        <div class="grid gap-2">
            ${'${cards.length ? cards.map(renderLinkedCard).join(\'\') : renderInlineEmpty(\'No linked cards yet\', \'Create or link a card to connect this appointment to project work.\')}'}
        </div>
    `, { compact: true });
}

function renderLinkExisting(cards: Card[]): string {
    return `
        <form id="link-existing-card" class="${panelClass} flex flex-wrap items-end gap-2" aria-label="Link an existing card to this appointment">
            ${'${renderSelect(\'existing-card-select\', \'Link existing card\', cards.length ? cards.map((card) => ({ value: card.id, label: card.title })) : [{ value: \'\', label: \'No unlinked cards available\', disabled: true }], { disabled: !cards.length })}'}
            <button type="submit" ${'${cards.length ? \'\' : \'disabled\'}'} class="${secondaryButtonClass}">Link card</button>
        </form>
    `;
}
```

## Slices
### Slice 1: Shared UI primitives
**Files**: `src/ui/components.ts`, `src/ui/status.ts`

#### Automated Verification:
- [ ] TypeScript accepts the new helper module: `npm run build:simple` reaches Vite bundling without `src/ui/components.ts` type errors.
- [ ] Grep verifies no DOM mutation in component helpers: `grep -n "innerHTML\|querySelector\|addEventListener" src/ui/components.ts` returns no matches.
- [ ] Grep verifies dialog CSS is scoped: `grep -n "ct-projects-dialog" src/ui/status.ts` returns dialog rules.

#### Manual Verification:
- [ ] Review `src/ui/components.ts` and confirm every dynamic text value is passed through `escapeHtml()` unless intentionally raw child HTML.
- [ ] Confirm helpers return strings only and do not import entry points, storage, or ChurchTools APIs.

### Slice 2: Board shell and card archive confirm
**Files**: `src/entry-points/main.ts`

#### Automated Verification:
- [ ] `npm run build:simple` passes after adding the board dialog state and archive confirm path.
- [ ] Grep verifies native archive confirm is gone: `grep -n "confirm(.*Archive card" src/entry-points/main.ts` returns no matches.
- [ ] Grep verifies the new archive path still calls reorder persistence: `grep -n "persist(reorderAll(data))" src/entry-points/main.ts` returns the archive save path.

#### Manual Verification:
- [ ] Clicking Archive opens an in-page confirmation dialog.
- [ ] Cancel closes the dialog and leaves the card visible.
- [ ] Confirm archives the card, hides it from active board views, and preserves storage semantics.

### Slice 3: Main card edit form
**Files**: `src/entry-points/main.ts`

#### Automated Verification:
- [ ] `npm run build:simple` passes after replacing `editCard()` prompts with `renderCardEditor()` and `saveCardEdit()`.
- [ ] Grep verifies card edit prompts are gone: `grep -n "prompt('Card title\|prompt('Description\|prompt('Assignee" src/entry-points/main.ts` returns no matches.
- [ ] Grep verifies label filtering is preserved: `grep -n "labels.some((label) => label.id === id)" src/entry-points/main.ts` returns the form-save path.

#### Manual Verification:
- [ ] Clicking Edit opens an in-page card editor with title, description, assignee, due date, and labels.
- [ ] Cancel closes without mutating the card.
- [ ] Submit with blank title does not persist.
- [ ] Submit preserves nullable assignee/due-date semantics and filters labels to project labels.

### Slice 4: Admin polish and destructive confirmations
**Files**: `src/entry-points/admin.ts`

#### Automated Verification:
- [ ] `npm run build:simple` passes after admin imports and confirm state are added.
- [ ] Grep verifies admin browser confirms are gone: `grep -n "confirm(" src/entry-points/admin.ts` returns no matches.
- [ ] Grep verifies label cleanup is preserved: `grep -n "card.labelIds = card.labelIds.filter" src/entry-points/admin.ts` returns the confirm-delete path.

#### Manual Verification:
- [ ] Archive project opens an in-page confirmation and cancel leaves project active.
- [ ] Confirm archive marks the project archived, switches active selection, and emits the saved notification.
- [ ] Delete label opens an in-page confirmation and confirm removes the label from every card using it.

### Slice 5: Appointment polish and final verification
**Files**: `src/entry-points/appointment-details.ts`

#### Automated Verification:
- [ ] `npm run build:simple` passes.
- [ ] `npm run build:advanced` passes.
- [ ] Grep verifies appointment details still uses the embedded panel shell: `grep -n "ct-projects-panel" src/entry-points/appointment-details.ts` returns `setPanelHtml()`.
- [ ] Grep verifies all three entry points import shared UI helpers: `grep -R "../ui/components" src/entry-points` returns `main.ts`, `admin.ts`, and `appointment-details.ts`.

#### Manual Verification:
- [ ] Appointment details renders in compact embedded mode, not the full page shell.
- [ ] Create linked card and link existing card still save and rerender.
- [ ] Loading, empty, disabled, and metadata states remain readable inside the ChurchTools dialog.
- [ ] Inspect all three entry points for host CSS leakage and responsive behavior.

## Desired End State
```ts
// Main board still mounts through the existing EntryPoint contract.
const mainEntryPoint: EntryPoint<MainModuleData> = ({ element, KEY }) => {
    // local UI state + string helpers + setHtml(renderPageShell(...))
};

// Shared helpers remain pure string functions.
renderPanel('Labels', renderInlineEmpty('No labels yet'));
renderConfirmDialog({ title: 'Archive card?', message: '...', confirmLabel: 'Archive card', tone: 'danger' });
```

## File Map
`src/ui/components.ts`  # NEW — shared string-rendered UI primitives
`src/ui/status.ts`  # MODIFY — scoped CSS and shared utility styles
`src/entry-points/main.ts`  # MODIFY — board polish, confirm dialog, edit form
`src/entry-points/admin.ts`  # MODIFY — admin polish, shared destructive confirms
`src/entry-points/appointment-details.ts`  # MODIFY — embedded panel polish

## Ordering Constraints
Slice 1 must land first. Slice 2 depends on Slice 1. Slice 3 depends on Slice 2's dialog state pattern. Slice 4 depends on Slice 1 and repeats the confirm pattern. Slice 5 depends on Slice 1 and should run after the shared helper API stabilizes. Final validation runs after all slices.

## Verification Notes
- Run `npm run build:simple` and `npm run build:advanced`.
- Verify all three entry points render after full `innerHTML` replacement.
- Verify `data-action`, `data-card-id`, `data-column-id`, `data-label-id`, and form ID selectors still bind.
- Verify archive cancel does not mutate or persist.
- Verify card edit submit preserves title/description/assignee/due-date/label semantics.
- Verify admin delete label still removes label IDs from all cards.
- Manually inspect host CSS leakage because Daisy/Tailwind selectors are globally injected.

## Performance Considerations
The helper layer is string-only and adds no runtime dependency. Dialog/edit markup increases render string size only while local state is active. Simple build still inlines registered entry points, so avoid adding heavyweight imports to `src/index.ts` or `src/ui/components.ts`.

## Migration Notes
No persisted UI preferences or ChurchTools schema changes. If implementation later chooses custom extension schema changes, update `KanbanSettings`, `normalizeKanbanData()`, seed data, and all consumers before proceeding.

## Pattern References
- `src/ui/status.ts:27-103` — helper and escaping pattern to follow.
- `src/entry-points/main.ts:41-135` — render/setHtml/attach-handler lifecycle.
- `src/entry-points/admin.ts:175-214` — local panel helper and selector binding pattern.
- `src/entry-points/appointment-details.ts:47-116` — embedded panel shell pattern.
- `.rpiv/artifacts/designs/2026-05-23_13-27-53_preline-ui-adoption.md` — prior slice ordering lesson: style foundation first, shared primitives second, surfaces after.

## Developer Context
- Research checkpoint: staged workflow replacement selected as all staged.
- Design checkpoint: local-only UI state selected, grounded in `src/domain/kanban.ts:62-73`, `src/entry-points/main.ts:12-15`, `src/entry-points/admin.ts:13-16`, and `src/services/kanban-storage.ts:160-173`.
- Design summary approved: pure string helpers, preserve entry-point contract, staged workflow replacement.
- Decomposition approved: 5 slices.
- Micro-checkpoint approvals assumed by rpiv-auto low-interaction mode because no verifier/reviewer blockers were surfaced in-session; plan review will run artifact reviewer pair.

## Design History
- Slice 1: Shared UI primitives — approved as generated
- Slice 2: Board shell and card archive confirm — approved as generated
- Slice 3: Main card edit form — approved as generated
- Slice 4: Admin polish and destructive confirmations — approved as generated
- Slice 5: Appointment polish and final verification — approved as generated

## References
- `.rpiv/artifacts/research/2026-05-23_17-14-44_production-ready-ui-ux-layer.md`
- `.rpiv/artifacts/discover/2026-05-23_17-07-44_production-ready-ui-ux.md`
