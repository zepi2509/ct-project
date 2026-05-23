import type { EntryPoint } from '../lib/main';
import type { MainModuleData } from '@churchtools/extension-points/main';
import type { Board, Card, KanbanColumn, KanbanData, Label, Project } from '../domain/kanban';
import { KanbanStorageService } from '../services/kanban-storage';
import { mountProjectUi } from '../ui/project-ui';
import { renderConfirmDialog, renderField, renderInlineEmpty } from '../ui/components';
import { escapeHtml, primaryButtonClass, renderPageShell, renderStatusCard, sanitizeCssColor, secondaryButtonClass } from '../ui/status';

type BoardDialog =
    | { kind: 'archive-card'; cardId: string }
    | { kind: 'edit-card'; cardId: string }
    | null;

const mainEntryPoint: EntryPoint<MainModuleData> = ({ element, KEY }) => {
    console.log('[Main] Initializing Kanban board');

    const storage = new KanbanStorageService(KEY);
    let data: KanbanData | null = null;
    let selectedProjectId = '';
    let isLoading = true;
    let errorMessage = '';
    let activeDialog: BoardDialog = null;
    let createColumnId = '';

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
            errorMessage = error instanceof Error ? error.message : 'Kanban-Board konnte nicht initialisiert werden';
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
        mountProjectUi();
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

    function icon(name: 'archive' | 'calendar' | 'card' | 'chevron' | 'down' | 'edit' | 'filter' | 'left' | 'more' | 'plus' | 'right' | 'settings' | 'up'): string {
        const classes: Record<typeof name, string> = {
            archive: 'fa-box-archive',
            calendar: 'fa-calendar-days',
            card: 'fa-note-sticky',
            chevron: 'fa-chevron-down',
            down: 'fa-arrow-down',
            edit: 'fa-pen',
            filter: 'fa-sliders',
            left: 'fa-arrow-left',
            more: 'fa-ellipsis',
            plus: 'fa-plus',
            right: 'fa-arrow-right',
            settings: 'fa-gear',
            up: 'fa-arrow-up',
        };
        return `<i class="fas ${classes[name]} ct-icon" aria-hidden="true"></i>`;
    }

    function render() {
        if (isLoading) {
            setHtml(renderPageShell('Projektboard', 'Aufgaben und Projekte im Team verfolgen.', renderStatusCard('Board wird geladen...')));
            return;
        }

        if (errorMessage) {
            setHtml(renderPageShell('Projektboard', 'Aufgaben und Projekte im Team verfolgen.', renderStatusCard('Board konnte nicht geladen werden', 'error', errorMessage)));
            return;
        }

        const project = activeProject();
        if (!data || !project) {
            setHtml(renderPageShell('Projektboard', 'Aufgaben und Projekte im Team verfolgen.', renderStatusCard('Keine aktiven Projekte gefunden', 'empty', 'Öffne die Administration, um ein Projekt anzulegen.')));
            return;
        }

        const board = activeBoard(project.id);
        if (!board) {
            setHtml(renderPageShell('Projektboard', 'Aufgaben und Projekte im Team verfolgen.', renderStatusCard('Für dieses Projekt wurde kein Board gefunden', 'empty')));
            return;
        }

        const columns = boardColumns(board.id);
        const labels = projectLabels(project.id);
        const cards = columns.flatMap((column) => columnCards(column.id));
        const doneCards = cards.filter((card) => columns.find((column) => column.id === card.columnId)?.isDoneColumn).length;
        const content = `
            <section class="ct-board-toolbar" aria-label="Board controls">
                <select id="project-select" aria-label="Aktives Projekt auswählen" class="ct-board-select">
                    ${data.projects.filter((item) => !item.archived).map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === project.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}
                </select>
                <form id="create-card-form" class="ct-search-create" aria-label="Karte erstellen">
                    <input id="new-card-title" required maxlength="120" placeholder="Karte suchen oder erstellen…" aria-label="Neuer Kartentitel" />
                    <button type="submit" ${columns.length ? '' : 'disabled'} aria-label="Karte hinzufügen">${icon('plus')}</button>
                </form>
                <div class="ct-board-tools" aria-label="Board-Zusammenfassung">
                    <span>${cards.length} Karten</span>
                    <span>${doneCards} erledigt</span>
                    <button type="button" aria-label="Board-Filter">${icon('filter')}</button>
                    <button type="button" aria-label="Board-Einstellungen">${icon('settings')}</button>
                </div>
            </section>
            ${columns.length ? `
                <section aria-label="Kanban-Spalten" class="ct-board ct-projects-board-scroll" style="grid-template-columns: repeat(${Math.max(columns.length, 1)}, 20rem);">
                    ${columns.map((column, columnIndex) => renderColumn(column, columns, columnIndex, labels)).join('')}
                </section>
            ` : renderStatusCard('Keine Spalten für dieses Board konfiguriert', 'empty', 'Lege in der Administration zuerst Workflow-Spalten an.')}
        `;

        setHtml(renderPageShell(project.name, project.description || 'Track cards across board columns.', `${content}${renderBoardDialog(labels)}`));
        attachEventHandlers(columns, labels, board, project);
    }

    function renderColumn(column: KanbanColumn, columns: KanbanColumn[], columnIndex: number, labels: Label[]): string {
        const cards = columnCards(column.id);
        return `
            <article data-column-id="${escapeHtml(column.id)}" role="region" aria-labelledby="column-${escapeHtml(column.id)}" class="ct-column" style="--ct-column-color: ${sanitizeCssColor(column.color)};">
                <header class="ct-column-header">
                    <button type="button" class="ct-collapse" aria-label="${escapeHtml(column.name)} einklappen">${icon('chevron')}</button>
                    <h2 id="column-${escapeHtml(column.id)}" class="ct-column-title">${escapeHtml(column.name)}</h2>
                    <div class="ct-column-meta">
                        <span title="Karten">${icon('card')} ${cards.length}</span>
                        <button type="button" data-column-create="${escapeHtml(column.id)}" aria-label="Karte zu ${escapeHtml(column.name)} hinzufügen">${icon('plus')}</button>
                        <button type="button" aria-label="Spaltenoptionen">${icon('more')}</button>
                    </div>
                </header>
                <div class="ct-column-cards">
                    ${cards.length ? `${cards.map((card, cardIndex) => renderCard(card, labels, columns, columnIndex, cardIndex, cards.length)).join('')}<button type="button" class="ct-column-add" data-column-create="${escapeHtml(column.id)}">${icon('plus')} Karte hinzufügen</button>` : '<button type="button" class="ct-empty-drop" data-column-create="' + escapeHtml(column.id) + '">' + icon('plus') + ' Karte hinzufügen</button>'}
                </div>
            </article>
        `;
    }

    function renderCard(card: Card, labels: Label[], columns: KanbanColumn[], columnIndex: number, cardIndex: number, columnCardCount: number): string {
        const cardLabels = labels.filter((label) => card.labelIds.includes(label.id));
        return `
            <article data-card-id="${escapeHtml(card.id)}" draggable="true" tabindex="0" aria-labelledby="card-${escapeHtml(card.id)}" class="ct-task-card" role="button" aria-label="${escapeHtml(card.title)} öffnen">
                <div class="ct-task-main">
                    <div class="ct-task-header">
                        <h3 id="card-${escapeHtml(card.id)}" class="ct-task-title">${escapeHtml(card.title)}</h3>
                        <div class="ct-card-hover-actions" aria-label="Kartenaktionen">
                            <button type="button" data-action="edit" aria-label="${escapeHtml(card.title)} bearbeiten">${icon('edit')}</button>
                            <button type="button" data-action="archive" aria-label="${escapeHtml(card.title)} archivieren">${icon('archive')}</button>
                        </div>
                    </div>
                    ${card.description ? `<p class="ct-task-description">${escapeHtml(card.description)}</p>` : ''}
                    <div class="ct-task-meta">
                        <span class="ct-card-ref">#${escapeHtml(card.id.slice(-4))}</span>
                        ${cardLabels.map((label) => `<span class="ct-label" style="--ct-label-color: ${sanitizeCssColor(label.color, '#2563eb')};">${escapeHtml(label.name)}</span>`).join('')}
                        ${card.dueDate ? `<span class="ct-pill">${icon('calendar')} ${escapeHtml(card.dueDate)}</span>` : ''}
                        ${card.assigneePersonId ? `<span class="ct-avatar" title="Person #${card.assigneePersonId}">${escapeHtml(String(card.assigneePersonId).slice(-2))}</span>` : ''}
                    </div>
                </div>
                <div class="ct-move-actions" aria-label="Karte verschieben">
                    <button type="button" data-action="move-left" aria-label="${escapeHtml(card.title)} in die vorige Spalte verschieben" ${columnIndex === 0 ? 'disabled' : ''}>${icon('left')}</button>
                    <button type="button" data-action="move-up" aria-label="${escapeHtml(card.title)} in dieser Spalte nach oben verschieben" ${cardIndex === 0 ? 'disabled' : ''}>${icon('up')}</button>
                    <button type="button" data-action="move-down" aria-label="${escapeHtml(card.title)} in dieser Spalte nach unten verschieben" ${cardIndex === columnCardCount - 1 ? 'disabled' : ''}>${icon('down')}</button>
                    <button type="button" data-action="move-right" aria-label="${escapeHtml(card.title)} in die nächste Spalte verschieben" ${columnIndex === columns.length - 1 ? 'disabled' : ''}>${icon('right')}</button>
                </div>
            </article>
        `;
    }

    function renderBoardDialog(labels: Label[]): string {
        if (!activeDialog || !data) return '';
        const card = data.cards.find((item) => item.id === activeDialog?.cardId);
        if (!card) return '';

        if (activeDialog.kind === 'archive-card') {
            return renderConfirmDialog({
                title: 'Karte archivieren?',
                message: `"${card.title}" archivieren? Sie wird aus aktiven Board-Ansichten ausgeblendet, bleibt aber gespeichert.`,
                confirmLabel: 'Karte archivieren',
                tone: 'danger',
            });
        }

        return renderCardEditor(card, labels);
    }

    function renderCardEditor(card: Card, labels: Label[]): string {
        return `
            <div class="ct-projects-dialog-backdrop" role="presentation">
                <section role="dialog" aria-modal="true" aria-labelledby="card-edit-title" aria-describedby="card-edit-description" class="ct-projects-dialog card border border-base-300 bg-base-100 shadow-2xl">
                    <form id="card-edit-form" class="card-body gap-4 p-5">
                        <div>
                            <h2 id="card-edit-title" class="m-0 text-xl font-bold text-base-content">Karte bearbeiten</h2>
                            <p id="card-edit-description" class="mt-1 mb-0 text-sm text-base-content/60">Kartendetails bearbeiten, ohne das Board zu verlassen.</p>
                        </div>
                        ${renderField({ id: 'edit-card-title', label: 'Titel', value: card.title, required: true, maxLength: 120 })}
                        <label class="form-control grid gap-1.5 text-sm font-semibold text-base-content/75" for="edit-card-description">
                            <span class="label-text font-semibold">Beschreibung</span>
                            <textarea id="edit-card-description" maxlength="1000" class="textarea textarea-bordered min-h-28 bg-base-100">${escapeHtml(card.description)}</textarea>
                        </label>
                        <div class="ct-projects-responsive-grid grid grid-cols-2 gap-3">
                            ${renderField({ id: 'edit-card-assignee', label: 'Personen-ID', type: 'number', value: card.assigneePersonId ?? '', helpText: 'Leer lassen, wenn niemand zugewiesen ist.' })}
                            ${renderField({ id: 'edit-card-due-date', label: 'Fällig am', type: 'date', value: card.dueDate ?? '' })}
                        </div>
                        <fieldset class="grid gap-2 rounded-box border border-base-300 p-3">
                            <legend class="px-1 text-sm font-semibold text-base-content/75">Labels</legend>
                            ${labels.length ? labels.map((label) => `
                                <label class="flex items-center gap-2 text-sm text-base-content/75">
                                    <input type="checkbox" data-label-option="${escapeHtml(label.id)}" ${card.labelIds.includes(label.id) ? 'checked' : ''} class="checkbox checkbox-sm checkbox-primary" />
                                    <span class="badge border-0 text-white" style="background: ${sanitizeCssColor(label.color, '#2563eb')};">${escapeHtml(label.name)}</span>
                                </label>
                            `).join('') : renderInlineEmpty('Keine Labels konfiguriert', 'Lege Labels in den Kanban-Einstellungen an.')} 
                        </fieldset>
                        <div class="flex flex-wrap justify-end gap-2">
                            <button type="button" data-dialog-action="cancel" class="${secondaryButtonClass}">Abbrechen</button>
                            <button type="submit" class="${primaryButtonClass}">Karte speichern</button>
                        </div>
                    </form>
                </section>
            </div>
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
            const targetColumn = columns.find((column) => column.id === createColumnId) ?? columns[0];
            if (!targetColumn) return;
            const now = new Date().toISOString();
            data.cards.push({
                id: createId('card'),
                projectId: project.id,
                boardId: board.id,
                columnId: targetColumn.id,
                title,
                description: '',
                assigneePersonId: null,
                dueDate: null,
                labelIds: [],
                churchToolsContext: null,
                order: columnCards(targetColumn.id).length,
                createdAt: now,
                updatedAt: now,
                completedAt: null,
                archived: false,
            });
            createColumnId = '';
            await persist();
        });

        element.querySelectorAll('[data-card-id]').forEach((cardElement) => {
            const cardId = (cardElement as HTMLElement).dataset.cardId!;
            cardElement.addEventListener('dragstart', (event) => {
                (event as DragEvent).dataTransfer?.setData('text/plain', cardId);
            });
            cardElement.addEventListener('click', (event) => {
                if ((event.target as HTMLElement).closest('button')) return;
                activeDialog = { kind: 'edit-card', cardId };
                render();
            });
            cardElement.addEventListener('keydown', (event) => {
                const keyboardEvent = event as KeyboardEvent;
                if (keyboardEvent.key !== 'Enter' && keyboardEvent.key !== ' ') return;
                if ((event.target as HTMLElement).closest('button')) return;
                keyboardEvent.preventDefault();
                activeDialog = { kind: 'edit-card', cardId };
                render();
            });
            cardElement.querySelectorAll('[data-action]').forEach((button) => {
                button.addEventListener('click', async (event) => {
                    event.stopPropagation();
                    await handleCardAction(cardId, (button as HTMLElement).dataset.action!, columns);
                });
            });
        });

        element.querySelectorAll('[data-column-create]').forEach((button) => {
            button.addEventListener('click', (event) => {
                createColumnId = (event.currentTarget as HTMLElement).dataset.columnCreate ?? '';
                const input = element.querySelector<HTMLInputElement>('#new-card-title');
                input?.focus();
                input?.setAttribute('placeholder', 'Karte in dieser Spalte hinzufügen…');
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

        attachDialogHandlers(labels);
    }

    function attachDialogHandlers(labels: Label[]): void {
        const dialog = element.querySelector<HTMLElement>('[role="dialog"]');
        dialog?.querySelector<HTMLElement>('input, button, textarea, select')?.focus();
        dialog?.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            activeDialog = null;
            render();
        });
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

    async function handleCardAction(cardId: string, action: string, columns: KanbanColumn[]) {
        if (!data) return;
        const card = data.cards.find((item) => item.id === cardId);
        if (!card) return;
        const columnIndex = columns.findIndex((column) => column.id === card.columnId);

        if (action === 'move-left' && columnIndex > 0) await moveCardToColumn(cardId, columns[columnIndex - 1].id);
        if (action === 'move-right' && columnIndex < columns.length - 1) await moveCardToColumn(cardId, columns[columnIndex + 1].id);
        if (action === 'move-up') await moveCardWithinColumn(cardId, -1);
        if (action === 'move-down') await moveCardWithinColumn(cardId, 1);
        if (action === 'archive') {
            activeDialog = { kind: 'archive-card', cardId };
            render();
        }
        if (action === 'edit') {
            activeDialog = { kind: 'edit-card', cardId };
            render();
        }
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
