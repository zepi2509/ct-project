import type { EntryPoint } from '../lib/main';
import type { AppointmentDialogDetailData } from '@churchtools/extension-points/appointment-dialog-detail';
import type { Board, Card, KanbanColumn, KanbanData, Project } from '../domain/kanban';
import { KanbanStorageService } from '../services/kanban-storage';
import { escapeHtml, renderStatusCard, renderUiStyles } from '../ui/status';

const appointmentDetailsEntryPoint: EntryPoint<AppointmentDialogDetailData> = ({
    data,
    on,
    element,
    KEY,
}) => {
    console.log('[AppointmentDetails] Initializing Kanban appointment integration');

    const storage = new KanbanStorageService(KEY);
    let currentAppointment = data.currentAppointment || {};
    let kanbanData: KanbanData | null = null;
    let isLoading = true;
    let errorMessage = '';

    async function initialize() {
        try {
            isLoading = true;
            render();
            kanbanData = await storage.load();
            isLoading = false;
            errorMessage = '';
            render();
        } catch (error) {
            console.error('[AppointmentDetails] Initialization error:', error);
            isLoading = false;
            errorMessage = error instanceof Error ? error.message : 'Failed to load appointment tasks';
            render();
        }
    }

    on('appointment:changed', (newData) => {
        currentAppointment = newData || {};
        render();
    });

    on('dialog:closing', () => {
        console.log('[AppointmentDetails] Dialog is closing');
    });

    function render() {
        if (isLoading) {
            element.innerHTML = `${renderUiStyles()}<div class="ct-projects-panel" style="padding: 1rem;">${renderStatusCard('Loading appointment tasks...')}</div>`;
            return;
        }

        if (errorMessage) {
            element.innerHTML = `${renderUiStyles()}<div class="ct-projects-panel" style="padding: 1rem;">${renderStatusCard('Unable to load appointment tasks', 'error', errorMessage)}</div>`;
            return;
        }

        const appointmentId = getAppointmentId(currentAppointment);
        const appointmentTitle = getAppointmentTitle(currentAppointment);

        if (!kanbanData?.settings.contextualIntegrationsEnabled) {
            element.innerHTML = `${renderUiStyles()}<div class="ct-projects-panel" style="padding: 1rem;">${renderStatusCard('Kanban appointment linking is disabled', 'empty', 'Enable contextual integrations in Kanban Settings to use appointment tasks.')}</div>`;
            return;
        }

        if (!appointmentId || !kanbanData) {
            element.innerHTML = `${renderUiStyles()}<div class="ct-projects-panel" style="padding: 1rem;">${renderStatusCard('No appointment context available', 'empty', 'Save or select an appointment before linking Kanban cards.')}</div>`;
            return;
        }

        const projects = activeProjects();
        const canCreateLinkedCard = projects.some((project) => {
            const board = boardForProject(project.id);
            return board ? Boolean(firstColumn(board.id)) : false;
        });
        const linkedCards = cardsForAppointment(appointmentId);
        const unlinkedCards = activeCards().filter((card) => !card.churchToolsContext);

        element.innerHTML = `
            ${renderUiStyles()}
            <section class="ct-projects-panel" aria-labelledby="appointment-kanban-heading" style="padding: 1rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; color: #0f172a;">
                <header style="display: flex; justify-content: space-between; gap: 1rem; align-items: start; margin-bottom: 1rem;">
                    <div>
                        <h3 id="appointment-kanban-heading" style="margin: 0 0 0.25rem; font-size: 1.1rem;">Kanban tasks</h3>
                        <p style="margin: 0; color: #64748b; font-size: 0.9rem;">Linked to ${escapeHtml(appointmentTitle)} (#${escapeHtml(appointmentId)})</p>
                    </div>
                    <span style="background: #dbeafe; color: #1d4ed8; border-radius: 999px; padding: 0.2rem 0.55rem; font-size: 0.78rem; font-weight: 700;">${linkedCards.length} linked</span>
                </header>

                <div style="display: grid; gap: 1rem;">
                    <form id="create-linked-card" class="ct-projects-responsive-grid" style="display: grid; gap: 0.5rem; grid-template-columns: minmax(180px, 1fr) minmax(160px, 220px) auto; align-items: end;" aria-label="Create linked appointment card">
                        <label style="display: grid; gap: 0.3rem; font-weight: 600; color: #334155;">New card
                            <input id="new-card-title" required maxlength="120" value="${escapeHtml(appointmentTitle)}" ${canCreateLinkedCard ? '' : 'disabled'} style="${inputStyle()}" />
                        </label>
                        <label style="display: grid; gap: 0.3rem; font-weight: 600; color: #334155;">Project
                            <select id="project-select" ${canCreateLinkedCard ? '' : 'disabled'} style="${inputStyle()}">${projects.length ? projects.map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name)}</option>`).join('') : '<option>No active projects</option>'}</select>
                        </label>
                        <button type="submit" ${canCreateLinkedCard ? '' : 'disabled'} style="${buttonStyle('#2563eb')}">Create linked card</button>
                    </form>

                    ${canCreateLinkedCard ? '' : renderStatusCard('No project board is ready for appointment cards', 'empty', 'Create an active project with at least one board column in Kanban Settings.')}
                    ${renderLinkedCards(linkedCards)}
                    ${renderLinkExisting(unlinkedCards)}
                    ${renderAppointmentMetadata(currentAppointment)}
                </div>
            </section>
        `;

        attachEventHandlers(appointmentId, appointmentTitle);
    }

    function renderLinkedCards(cards: Card[]): string {
        return `
            <section style="background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.9rem;">
                <h4 style="margin: 0 0 0.75rem; font-size: 0.95rem;">Linked cards</h4>
                <div style="display: grid; gap: 0.6rem;">
                    ${cards.length ? cards.map(renderLinkedCard).join('') : '<p style="margin: 0; color: #64748b;">No cards are linked to this appointment yet.</p>'}
                </div>
            </section>
        `;
    }

    function renderLinkedCard(card: Card): string {
        const column = kanbanData?.columns.find((item) => item.id === card.columnId);
        const project = kanbanData?.projects.find((item) => item.id === card.projectId);
        return `
            <article style="border: 1px solid #e2e8f0; border-left: 4px solid ${escapeHtml(column?.color ?? '#64748b')}; border-radius: 8px; padding: 0.75rem;">
                <strong>${escapeHtml(card.title)}</strong>
                ${card.description ? `<p style="margin: 0.35rem 0 0; color: #475569; white-space: pre-wrap;">${escapeHtml(card.description)}</p>` : ''}
                <div style="margin-top: 0.5rem; color: #64748b; font-size: 0.82rem;">${escapeHtml(project?.name ?? 'Project')} · ${escapeHtml(column?.name ?? 'Column')}${card.dueDate ? ` · Due ${escapeHtml(card.dueDate)}` : ''}</div>
            </article>
        `;
    }

    function renderLinkExisting(cards: Card[]): string {
        return `
            <form id="link-existing-card" style="display: flex; gap: 0.5rem; flex-wrap: wrap; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.9rem; align-items: end;" aria-label="Link an existing card to this appointment">
                <label style="display: grid; gap: 0.3rem; font-weight: 600; color: #334155; flex: 1 1 260px;">Link existing card
                    <select id="existing-card-select" ${cards.length ? '' : 'disabled'} style="${inputStyle()}">
                        ${cards.length ? cards.map((card) => `<option value="${escapeHtml(card.id)}">${escapeHtml(card.title)}</option>`).join('') : '<option>No unlinked cards available</option>'}
                    </select>
                </label>
                <button type="submit" ${cards.length ? '' : 'disabled'} style="${buttonStyle('#475569')}">Link card</button>
            </form>
        `;
    }

    function renderAppointmentMetadata(appointment: object): string {
        return `
            <details style="background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.9rem;">
                <summary style="cursor: pointer; font-weight: 700;">Appointment metadata stored on linked cards</summary>
                <pre style="white-space: pre-wrap; overflow-x: auto; font-size: 0.8rem; color: #475569;">${escapeHtml(JSON.stringify(buildAppointmentMetadata(appointment), null, 2))}</pre>
            </details>
        `;
    }

    function attachEventHandlers(appointmentId: string, appointmentTitle: string) {
        element.querySelector('#create-linked-card')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            await createLinkedCard(appointmentId, appointmentTitle);
        });

        element.querySelector('#link-existing-card')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            await linkExistingCard(appointmentId, appointmentTitle);
        });
    }

    async function createLinkedCard(appointmentId: string, appointmentTitle: string) {
        if (!kanbanData) return;
        const title = (element.querySelector('#new-card-title') as HTMLInputElement | null)?.value.trim();
        const projectId = (element.querySelector('#project-select') as HTMLSelectElement | null)?.value;
        const project = kanbanData.projects.find((item) => item.id === projectId && !item.archived) ?? activeProjects()[0];
        const board = project ? boardForProject(project.id) : undefined;
        const column = board ? firstColumn(board.id) : undefined;
        if (!title || !project || !board || !column) return;

        const now = new Date().toISOString();
        kanbanData.cards.push({
            id: createId('card'),
            projectId: project.id,
            boardId: board.id,
            columnId: column.id,
            title,
            description: `Created from appointment: ${appointmentTitle}`,
            assigneePersonId: null,
            dueDate: null,
            labelIds: [],
            churchToolsContext: buildContextLink(appointmentId, appointmentTitle),
            order: cardsInColumn(column.id).length,
            createdAt: now,
            updatedAt: now,
            completedAt: null,
            archived: false,
        });

        await saveAndRender();
    }

    async function linkExistingCard(appointmentId: string, appointmentTitle: string) {
        if (!kanbanData) return;
        const cardId = (element.querySelector('#existing-card-select') as HTMLSelectElement | null)?.value;
        const card = kanbanData.cards.find((item) => item.id === cardId);
        if (!card) return;
        card.churchToolsContext = buildContextLink(appointmentId, appointmentTitle);
        card.updatedAt = new Date().toISOString();
        await saveAndRender();
    }

    async function saveAndRender() {
        if (!kanbanData) return;
        await storage.save(kanbanData);
        render();
    }

    function activeProjects(): Project[] {
        return kanbanData?.projects.filter((project) => !project.archived) ?? [];
    }

    function boardForProject(projectId: string): Board | undefined {
        return kanbanData?.boards.find((board) => board.projectId === projectId);
    }

    function firstColumn(boardId: string): KanbanColumn | undefined {
        return [...(kanbanData?.columns.filter((column) => column.boardId === boardId) ?? [])].sort((a, b) => a.order - b.order)[0];
    }

    function cardsInColumn(columnId: string): Card[] {
        return activeCards().filter((card) => card.columnId === columnId).sort((a, b) => a.order - b.order);
    }

    function activeCards(): Card[] {
        return kanbanData?.cards.filter((card) => !card.archived) ?? [];
    }

    function cardsForAppointment(appointmentId: string): Card[] {
        return activeCards().filter((card) => card.churchToolsContext?.type === 'appointment' && card.churchToolsContext.id === appointmentId);
    }

    function buildContextLink(appointmentId: string, appointmentTitle: string) {
        return {
            type: 'appointment' as const,
            id: appointmentId,
            title: appointmentTitle,
            metadata: buildAppointmentMetadata(currentAppointment),
        };
    }

    function buildAppointmentMetadata(appointment: object): Record<string, unknown> {
        const record = appointment as Record<string, unknown>;
        return {
            id: getAppointmentId(appointment),
            title: getAppointmentTitle(appointment),
            startDate: firstValue(record, ['startDate', 'start_date', 'start', 'from']),
            endDate: firstValue(record, ['endDate', 'end_date', 'end', 'to']),
            calendarId: firstValue(record, ['calendarId', 'calendar_id', 'calendar']),
        };
    }

    function getAppointmentId(appointment: object): string {
        const record = appointment as Record<string, unknown>;
        const id = firstValue(record, ['id', 'appointmentId', 'appointment_id']);
        return id == null ? '' : String(id);
    }

    function getAppointmentTitle(appointment: object): string {
        const record = appointment as Record<string, unknown>;
        const title = firstValue(record, ['title', 'caption', 'name', 'subject']);
        return title == null || String(title).trim() === '' ? 'Appointment task' : String(title);
    }

    function firstValue(record: Record<string, unknown>, keys: string[]): unknown {
        return keys.map((key) => record[key]).find((value) => value !== undefined && value !== null && value !== '');
    }

    function inputStyle(): string {
        return 'width: 100%; padding: 0.55rem; border: 1px solid #cbd5e1; border-radius: 8px; background: white;';
    }

    function buttonStyle(color: string): string {
        return `padding: 0.62rem 0.9rem; border: 1px solid ${color}; border-radius: 8px; background: #fff; color: ${color}; font-weight: 700; cursor: pointer; transition: background 120ms ease, opacity 120ms ease;`;
    }

    function createId(prefix: string): string {
        return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    }

    initialize();

    return () => {
        console.log('[AppointmentDetails] Cleaning up');
    };
};

export { appointmentDetailsEntryPoint as AppointmentDetailsEntryPoint };
export default appointmentDetailsEntryPoint;
