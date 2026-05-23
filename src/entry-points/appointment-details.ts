import type { EntryPoint } from '../lib/main';
import type { AppointmentDialogDetailData } from '@churchtools/extension-points/appointment-dialog-detail';
import type { Board, Card, KanbanColumn, KanbanData, Project } from '../domain/kanban';
import { KanbanStorageService } from '../services/kanban-storage';
import { mountProjectUi } from '../ui/project-ui';
import { renderField, renderInlineEmpty, renderPanel, renderSelect } from '../ui/components';
import { escapeHtml, panelClass, primaryButtonClass, renderStatusCard, renderUiStyles, sanitizeCssColor, secondaryButtonClass } from '../ui/status';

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
            errorMessage = error instanceof Error ? error.message : 'Terminaufgaben konnten nicht geladen werden';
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

    function setPanelHtml(content: string): void {
        element.innerHTML = `${renderUiStyles()}<section data-theme="light" class="ct-projects-panel bg-base-200 p-4 text-base-content">${content}</section>`;
        mountProjectUi();
    }

    function render() {
        if (isLoading) {
            setPanelHtml(renderStatusCard('Terminaufgaben werden geladen...'));
            return;
        }

        if (errorMessage) {
            setPanelHtml(renderStatusCard('Terminaufgaben konnten nicht geladen werden', 'error', errorMessage));
            return;
        }

        const appointmentId = getAppointmentId(currentAppointment);
        const appointmentTitle = getAppointmentTitle(currentAppointment);

        if (!kanbanData?.settings.contextualIntegrationsEnabled) {
            setPanelHtml(renderStatusCard('Kanban-Verknüpfung für Termine ist deaktiviert', 'empty', 'Aktiviere Kontext-Integrationen in den Kanban-Einstellungen, um Terminaufgaben zu nutzen.'));
            return;
        }

        if (!appointmentId || !kanbanData) {
            setPanelHtml(renderStatusCard('Kein Terminkontext verfügbar', 'empty', 'Speichere oder wähle einen Termin, bevor du Kanban-Karten verknüpfst.'));
            return;
        }

        const projects = activeProjects();
        const readyProjects = projects.filter((project) => {
            const board = boardForProject(project.id);
            return board ? Boolean(firstColumn(board.id)) : false;
        });
        const canCreateLinkedCard = readyProjects.length > 0;
        const linkedCards = cardsForAppointment(appointmentId);
        const unlinkedCards = activeCards().filter((card) => !card.churchToolsContext);

        setPanelHtml(`
            <div aria-labelledby="appointment-kanban-heading" class="card border border-base-300 bg-base-100 shadow-sm">
                <div class="card-body gap-4 p-4">
                <header class="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p class="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">ChurchTools Projects</p>
                        <h3 id="appointment-kanban-heading" class="m-0 text-lg font-bold text-slate-950">Kanban-Aufgaben</h3>
                        <p class="mt-1 mb-0 text-sm text-slate-500">Verknüpft mit ${escapeHtml(appointmentTitle)} (#${escapeHtml(appointmentId)})</p>
                    </div>
                    <span class="badge badge-primary badge-outline">${linkedCards.length} verknüpft</span>
                </header>

                <div class="grid gap-4">
                    <form id="create-linked-card" class="ct-projects-responsive-grid grid grid-cols-[minmax(180px,1fr)_minmax(160px,220px)_auto] items-end gap-2" aria-label="Verknüpfte Terminkarte erstellen">
                        ${renderField({ id: 'new-card-title', label: 'Neue Karte', value: appointmentTitle, required: true, maxLength: 120, disabled: !canCreateLinkedCard })}
                        ${renderSelect('project-select', 'Projekt', readyProjects.length ? readyProjects.map((project) => ({ value: project.id, label: project.name })) : [{ value: '', label: 'Keine bereiten Projekte', disabled: true }], { disabled: !canCreateLinkedCard })}
                        <button type="submit" ${canCreateLinkedCard ? '' : 'disabled'} class="${primaryButtonClass}">Verknüpfte Karte erstellen</button>
                    </form>

                    ${canCreateLinkedCard ? '' : renderStatusCard('Kein Projektboard ist für Terminkarten bereit', 'empty', 'Lege in den Kanban-Einstellungen ein aktives Projekt mit mindestens einer Spalte an.')}
                    ${renderLinkedCards(linkedCards)}
                    ${renderLinkExisting(unlinkedCards)}
                    ${renderAppointmentMetadata(currentAppointment)}
                </div>
                </div>
            </div>
        `);

        attachEventHandlers(appointmentId, appointmentTitle);
    }

    function renderLinkedCards(cards: Card[]): string {
        return renderPanel('Verknüpfte Karten', `
            <div class="grid gap-2">
                ${cards.length ? cards.map(renderLinkedCard).join('') : renderInlineEmpty('Noch keine verknüpften Karten', 'Erstelle oder verknüpfe eine Karte, um diesen Termin mit Projektarbeit zu verbinden.')} 
            </div>
        `, { compact: true });
    }

    function renderLinkedCard(card: Card): string {
        const column = kanbanData?.columns.find((item) => item.id === card.columnId);
        const project = kanbanData?.projects.find((item) => item.id === card.projectId);
        return `
            <article class="rounded-lg border border-slate-200 bg-white p-3 shadow-sm" style="border-left: 4px solid ${sanitizeCssColor(column?.color)};">
                <strong class="text-slate-950">${escapeHtml(card.title)}</strong>
                ${card.description ? `<p class="mt-1 mb-0 whitespace-pre-wrap text-sm text-slate-600">${escapeHtml(card.description)}</p>` : ''}
                <div class="mt-2 text-xs font-medium text-slate-500">${escapeHtml(project?.name ?? 'Projekt')} · ${escapeHtml(column?.name ?? 'Spalte')}${card.dueDate ? ` · Fällig ${escapeHtml(card.dueDate)}` : ''}</div>
            </article>
        `;
    }

    function renderLinkExisting(cards: Card[]): string {
        return `
            <form id="link-existing-card" class="${panelClass} flex flex-wrap items-end gap-2" aria-label="Vorhandene Karte mit diesem Termin verknüpfen">
                ${renderSelect('existing-card-select', 'Vorhandene Karte verknüpfen', cards.length ? cards.map((card) => ({ value: card.id, label: card.title })) : [{ value: '', label: 'Keine unverknüpften Karten verfügbar', disabled: true }], { disabled: !cards.length })}
                <button type="submit" ${cards.length ? '' : 'disabled'} class="${secondaryButtonClass}">Karte verknüpfen</button>
            </form>
        `;
    }

    function renderAppointmentMetadata(appointment: object): string {
        return `
            <details class="${panelClass}">
                <summary class="cursor-pointer font-bold text-slate-900">Termin-Metadaten auf verknüpften Karten</summary>
                <pre class="mt-3 max-w-full overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-100 p-3 text-xs text-slate-600">${escapeHtml(JSON.stringify(buildAppointmentMetadata(appointment), null, 2))}</pre>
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
            description: `Aus Termin erstellt: ${appointmentTitle}`,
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
        const card = activeCards().find((item) => item.id === cardId && !item.churchToolsContext);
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
        const activeProjectIds = new Set(activeProjects().map((project) => project.id));
        return kanbanData?.cards.filter((card) => !card.archived && activeProjectIds.has(card.projectId)) ?? [];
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
        return title == null || String(title).trim() === '' ? 'Terminaufgabe' : String(title);
    }

    function firstValue(record: Record<string, unknown>, keys: string[]): unknown {
        return keys.map((key) => record[key]).find((value) => value !== undefined && value !== null && value !== '');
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
