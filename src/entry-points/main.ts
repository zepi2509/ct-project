import type { EntryPoint } from '../lib/main';
import type { MainModuleData } from '@churchtools/extension-points/main';
import type { Board, Card, KanbanColumn, KanbanData, Label, Project } from '../domain/kanban';
import { KanbanStorageService } from '../services/kanban-storage';
import { escapeHtml, renderPageShell, renderStatusCard } from '../ui/status';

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
            element.innerHTML = renderPageShell('Project board', 'Track team work across ChurchTools projects.', renderStatusCard('Loading board...'));
            return;
        }

        if (errorMessage) {
            element.innerHTML = renderPageShell('Project board', 'Track team work across ChurchTools projects.', renderStatusCard('Unable to load board', 'error', errorMessage));
            return;
        }

        const project = activeProject();
        if (!data || !project) {
            element.innerHTML = renderPageShell('Project board', 'Track team work across ChurchTools projects.', renderStatusCard('No active projects found', 'empty', 'Open admin settings to create a project.'));
            return;
        }

        const board = activeBoard(project.id);
        if (!board) {
            element.innerHTML = renderPageShell('Project board', 'Track team work across ChurchTools projects.', renderStatusCard('No board found for this project', 'empty'));
            return;
        }

        const columns = boardColumns(board.id);
        const labels = projectLabels(project.id);
        const content = `
            <section class="ct-projects-responsive-grid" style="display: grid; grid-template-columns: minmax(220px, 1fr) auto; gap: 1rem; justify-content: space-between; align-items: end; margin-bottom: 1rem;">
                <label style="display: grid; gap: 0.35rem; font-weight: 600; color: #334155;">
                    Project
                    <select id="project-select" aria-label="Select active project" style="min-width: 240px; padding: 0.6rem; border: 1px solid #cbd5e1; border-radius: 8px; background: white;">
                        ${data.projects.filter((item) => !item.archived).map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === project.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}
                    </select>
                </label>
                <form id="create-card-form" style="display: flex; gap: 0.5rem; flex-wrap: wrap;" aria-label="Create a card">
                    <input id="new-card-title" required maxlength="120" placeholder="New card title" aria-label="New card title" style="min-width: 260px; padding: 0.6rem; border: 1px solid #cbd5e1; border-radius: 8px;" />
                    <button type="submit" ${columns.length ? '' : 'disabled'} style="padding: 0.65rem 1rem; border: 0; border-radius: 8px; background: #2563eb; color: white; font-weight: 700; cursor: pointer;">Create card</button>
                </form>
            </section>
            ${columns.length ? `
                <section aria-label="Kanban board columns" style="display: grid; grid-template-columns: repeat(${Math.max(columns.length, 1)}, minmax(240px, 1fr)); gap: 1rem; overflow-x: auto; padding-bottom: 0.5rem;">
                    ${columns.map((column, columnIndex) => renderColumn(column, columns, columnIndex, labels)).join('')}
                </section>
            ` : renderStatusCard('No columns configured for this board', 'empty', 'Open admin settings to add workflow columns before creating cards.')}
        `;

        element.innerHTML = renderPageShell(project.name, project.description || 'Track cards across board columns.', content);
        attachEventHandlers(columns, labels, board, project);
    }

    function renderColumn(column: KanbanColumn, columns: KanbanColumn[], columnIndex: number, labels: Label[]): string {
        const cards = columnCards(column.id);
        return `
            <article data-column-id="${escapeHtml(column.id)}" role="region" aria-labelledby="column-${escapeHtml(column.id)}" style="min-width: 240px; background: #f1f5f9; border: 1px solid #e2e8f0; border-top: 4px solid ${escapeHtml(column.color)}; border-radius: 12px; padding: 0.75rem;">
                <h2 id="column-${escapeHtml(column.id)}" style="display: flex; justify-content: space-between; align-items: center; margin: 0 0 0.75rem; font-size: 1rem; color: #0f172a;">
                    <span>${escapeHtml(column.name)}</span>
                    <span aria-label="${cards.length} cards" style="font-size: 0.8rem; color: #64748b;">${cards.length}</span>
                </h2>
                <div style="display: grid; gap: 0.75rem;">
                    ${cards.length ? cards.map((card, cardIndex) => renderCard(card, labels, columns, columnIndex, cardIndex, cards.length)).join('') : `<div style="padding: 1rem; border: 1px dashed #cbd5e1; border-radius: 10px; color: #64748b; text-align: center; background: #fff;">No cards</div>`}
                </div>
            </article>
        `;
    }

    function renderCard(card: Card, labels: Label[], columns: KanbanColumn[], columnIndex: number, cardIndex: number, columnCardCount: number): string {
        const cardLabels = labels.filter((label) => card.labelIds.includes(label.id));
        return `
            <article data-card-id="${escapeHtml(card.id)}" draggable="true" tabindex="0" aria-labelledby="card-${escapeHtml(card.id)}" style="background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 0.85rem; box-shadow: 0 1px 2px rgba(15,23,42,0.08);">
                <h3 id="card-${escapeHtml(card.id)}" style="margin: 0 0 0.5rem; font-size: 1rem;">${escapeHtml(card.title)}</h3>
                ${card.description ? `<p style="margin: 0 0 0.75rem; color: #475569; font-size: 0.9rem; white-space: pre-wrap;">${escapeHtml(card.description)}</p>` : ''}
                <div style="display: flex; gap: 0.35rem; flex-wrap: wrap; margin-bottom: 0.75rem;">
                    ${cardLabels.map((label) => `<span style="background: ${escapeHtml(label.color)}; color: white; border-radius: 999px; padding: 0.15rem 0.45rem; font-size: 0.72rem; font-weight: 700;">${escapeHtml(label.name)}</span>`).join('')}
                    ${card.dueDate ? `<span style="background: #e0f2fe; color: #075985; border-radius: 999px; padding: 0.15rem 0.45rem; font-size: 0.72rem;">Due ${escapeHtml(card.dueDate)}</span>` : ''}
                    ${card.assigneePersonId ? `<span style="background: #f1f5f9; color: #334155; border-radius: 999px; padding: 0.15rem 0.45rem; font-size: 0.72rem;">Person #${card.assigneePersonId}</span>` : ''}
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.35rem;">
                    <button type="button" data-action="move-left" aria-label="Move ${escapeHtml(card.title)} to previous column" ${columnIndex === 0 ? 'disabled' : ''} style="${buttonStyle()}">← Move</button>
                    <button type="button" data-action="move-right" aria-label="Move ${escapeHtml(card.title)} to next column" ${columnIndex === columns.length - 1 ? 'disabled' : ''} style="${buttonStyle()}">Move →</button>
                    <button type="button" data-action="move-up" aria-label="Move ${escapeHtml(card.title)} up in this column" ${cardIndex === 0 ? 'disabled' : ''} style="${buttonStyle()}">↑ Order</button>
                    <button type="button" data-action="move-down" aria-label="Move ${escapeHtml(card.title)} down in this column" ${cardIndex === columnCardCount - 1 ? 'disabled' : ''} style="${buttonStyle()}">Order ↓</button>
                    <button type="button" data-action="edit" aria-label="Edit ${escapeHtml(card.title)}" style="${buttonStyle('#475569')}">Edit</button>
                    <button type="button" data-action="archive" aria-label="Archive ${escapeHtml(card.title)}" style="${buttonStyle('#dc2626')}">Archive</button>
                </div>
            </article>
        `;
    }

    function buttonStyle(color = '#2563eb'): string {
        return `padding: 0.4rem; border: 1px solid ${color}; border-radius: 7px; background: #fff; color: ${color}; font-weight: 700; cursor: pointer; transition: background 120ms ease, opacity 120ms ease;`;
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
