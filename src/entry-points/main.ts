import type { EntryPoint } from '../lib/main';
import type { MainModuleData } from '@churchtools/extension-points/main';
import type { Board, Card, KanbanColumn, KanbanData, Label, Project } from '../domain/kanban';
import { KanbanStorageService } from '../services/kanban-storage';
import { mountDaisy } from '../ui/daisy';
import { dangerButtonClass, escapeHtml, inputClass, renderPageShell, renderStatusCard, secondaryButtonClass } from '../ui/status';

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
        mountDaisy();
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
        const cards = columns.flatMap((column) => columnCards(column.id));
        const doneCards = cards.filter((card) => columns.find((column) => column.id === card.columnId)?.isDoneColumn).length;
        const content = `
            <section class="card mb-5 border border-base-300 bg-base-100 shadow-sm">
                <div class="card-body gap-5 p-5">
                    <div class="ct-projects-responsive-grid grid grid-cols-[minmax(220px,1fr)_auto] items-end justify-between gap-4">
                        <label class="form-control grid gap-1.5 text-sm font-semibold text-base-content/75">
                            <span class="label-text font-semibold">Project</span>
                            <select id="project-select" aria-label="Select active project" class="${inputClass}">
                                ${data.projects.filter((item) => !item.archived).map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === project.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}
                            </select>
                        </label>
                        <form id="create-card-form" class="join w-full justify-end sm:w-auto" aria-label="Create a card">
                            <input id="new-card-title" required maxlength="120" placeholder="New card title" aria-label="New card title" class="input input-bordered join-item min-w-[260px] bg-base-100" />
                            <button type="submit" ${columns.length ? '' : 'disabled'} class="btn btn-primary join-item">Create card</button>
                        </form>
                    </div>
                    <div class="stats stats-vertical border border-base-300 bg-base-200 shadow-sm sm:stats-horizontal">
                        <div class="stat py-3">
                            <div class="stat-title">Active cards</div>
                            <div class="stat-value text-primary">${cards.length}</div>
                        </div>
                        <div class="stat py-3">
                            <div class="stat-title">Workflow columns</div>
                            <div class="stat-value text-secondary">${columns.length}</div>
                        </div>
                        <div class="stat py-3">
                            <div class="stat-title">Completed</div>
                            <div class="stat-value text-success">${doneCards}</div>
                        </div>
                    </div>
                </div>
            </section>
            ${columns.length ? `
                <section aria-label="Kanban board columns" class="ct-projects-board-scroll grid gap-4 overflow-x-auto pb-3" style="grid-template-columns: repeat(${Math.max(columns.length, 1)}, minmax(260px, 1fr));">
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
            <article data-column-id="${escapeHtml(column.id)}" role="region" aria-labelledby="column-${escapeHtml(column.id)}" class="card min-w-[260px] border border-base-300 bg-base-200 shadow-sm" style="border-top: 4px solid ${escapeHtml(column.color)};">
                <div class="card-body gap-3 p-3">
                    <h2 id="column-${escapeHtml(column.id)}" class="m-0 flex items-center justify-between text-base font-bold text-base-content">
                        <span>${escapeHtml(column.name)}</span>
                        <span aria-label="${cards.length} cards" class="badge badge-neutral badge-outline">${cards.length}</span>
                    </h2>
                    <div class="grid gap-3">
                        ${cards.length ? cards.map((card, cardIndex) => renderCard(card, labels, columns, columnIndex, cardIndex, cards.length)).join('') : `<div class="rounded-box border border-dashed border-base-300 bg-base-100 p-4 text-center text-sm text-base-content/55">No cards</div>`}
                    </div>
                </div>
            </article>
        `;
    }

    function renderCard(card: Card, labels: Label[], columns: KanbanColumn[], columnIndex: number, cardIndex: number, columnCardCount: number): string {
        const cardLabels = labels.filter((label) => card.labelIds.includes(label.id));
        return `
            <article data-card-id="${escapeHtml(card.id)}" draggable="true" tabindex="0" aria-labelledby="card-${escapeHtml(card.id)}" class="ct-projects-card-lift card border border-base-300 bg-base-100 shadow-sm hover:border-primary/30 hover:shadow-md">
                <div class="card-body gap-3 p-4">
                    <h3 id="card-${escapeHtml(card.id)}" class="m-0 text-base font-semibold text-base-content">${escapeHtml(card.title)}</h3>
                    ${card.description ? `<p class="m-0 whitespace-pre-wrap text-sm text-base-content/65">${escapeHtml(card.description)}</p>` : ''}
                    <div class="flex flex-wrap gap-1.5">
                        ${cardLabels.map((label) => `<span class="badge border-0 text-white" style="background: ${escapeHtml(label.color)};">${escapeHtml(label.name)}</span>`).join('')}
                        ${card.dueDate ? `<span class="badge badge-info badge-outline">Due ${escapeHtml(card.dueDate)}</span>` : ''}
                        ${card.assigneePersonId ? `<span class="badge badge-ghost">Person #${card.assigneePersonId}</span>` : ''}
                    </div>
                    <div class="grid grid-cols-2 gap-1.5">
                    <button type="button" data-action="move-left" aria-label="Move ${escapeHtml(card.title)} to previous column" ${columnIndex === 0 ? 'disabled' : ''} class="${secondaryButtonClass} px-2 py-1.5">← Move</button>
                    <button type="button" data-action="move-right" aria-label="Move ${escapeHtml(card.title)} to next column" ${columnIndex === columns.length - 1 ? 'disabled' : ''} class="${secondaryButtonClass} px-2 py-1.5">Move →</button>
                    <button type="button" data-action="move-up" aria-label="Move ${escapeHtml(card.title)} up in this column" ${cardIndex === 0 ? 'disabled' : ''} class="${secondaryButtonClass} px-2 py-1.5">↑ Order</button>
                    <button type="button" data-action="move-down" aria-label="Move ${escapeHtml(card.title)} down in this column" ${cardIndex === columnCardCount - 1 ? 'disabled' : ''} class="${secondaryButtonClass} px-2 py-1.5">Order ↓</button>
                    <button type="button" data-action="edit" aria-label="Edit ${escapeHtml(card.title)}" class="${secondaryButtonClass} px-2 py-1.5">Edit</button>
                    <button type="button" data-action="archive" aria-label="Archive ${escapeHtml(card.title)}" class="${dangerButtonClass} px-2 py-1.5">Archive</button>
                    </div>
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
