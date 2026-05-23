import type { EntryPoint } from '../lib/main';
import type { AdminData } from '@churchtools/extension-points/admin';
import type { Board, KanbanColumn, KanbanData, Label, Project } from '../domain/kanban';
import { DEFAULT_COLUMN_NAMES } from '../domain/kanban';
import { KanbanStorageService } from '../services/kanban-storage';
import { mountProjectUi } from '../ui/project-ui';
import { renderConfirmDialog, renderInlineEmpty, renderPanel } from '../ui/components';
import { dangerButtonClass, escapeHtml, inputClass, primaryButtonClass, renderPageShell, renderStatusCard, sanitizeCssColor, secondaryButtonClass } from '../ui/status';

type AdminDialog =
    | { kind: 'archive-project'; projectId: string }
    | { kind: 'delete-label'; labelId: string }
    | null;

const adminEntryPoint: EntryPoint<AdminData> = ({ data: adminData, emit, element, KEY }) => {
    console.log('[Admin] Initializing Kanban settings');

    const storage = new KanbanStorageService(KEY);
    let data: KanbanData | null = null;
    let selectedProjectId = '';
    let isLoading = true;
    let errorMessage = '';
    let activeDialog: AdminDialog = null;

    async function initialize() {
        try {
            isLoading = true;
            render();
            data = await storage.load();
            selectedProjectId = activeProjects()[0]?.id ?? data.projects[0]?.id ?? '';
            isLoading = false;
            errorMessage = '';
            render();
        } catch (error) {
            console.error('[Admin] Initialization error:', error);
            isLoading = false;
            errorMessage = error instanceof Error ? error.message : 'Projekteinstellungen konnten nicht initialisiert werden';
            render();
        }
    }

    async function persist(nextData = data, message = 'Einstellungen gespeichert') {
        if (!nextData) return;
        data = normalizeBoardReferences(nextData);
        await storage.save(data);
        render();
        emit('notification:show', { message, type: 'success', duration: 2500 });
    }

    function setHtml(html: string): void {
        element.innerHTML = html;
        mountProjectUi();
    }

    function activeProjects(): Project[] {
        return data?.projects.filter((project) => !project.archived) ?? [];
    }

    function activeProject(): Project | undefined {
        return activeProjects().find((project) => project.id === selectedProjectId) ?? activeProjects()[0];
    }

    function projectBoard(projectId: string): Board | undefined {
        return data?.boards.find((board) => board.projectId === projectId);
    }

    function boardColumns(boardId: string): KanbanColumn[] {
        return [...(data?.columns.filter((column) => column.boardId === boardId) ?? [])].sort((a, b) => a.order - b.order);
    }

    function projectLabels(projectId: string): Label[] {
        return data?.labels.filter((label) => label.projectId === projectId) ?? [];
    }

    function render() {
        if (isLoading) {
            setHtml(renderPageShell('Projektverwaltung', 'Kanban-Projekte, Spalten, Labels und Integrationen konfigurieren.', renderStatusCard('Einstellungen werden geladen...')));
            return;
        }

        if (errorMessage) {
            setHtml(renderPageShell('Projektverwaltung', 'Kanban-Projekte, Spalten, Labels und Integrationen konfigurieren.', renderStatusCard('Einstellungen konnten nicht geladen werden', 'error', errorMessage)));
            return;
        }

        if (!data) {
            setHtml(renderPageShell('Projektverwaltung', 'Kanban-Projekte, Spalten, Labels und Integrationen konfigurieren.', renderStatusCard('Keine Projektdaten verfügbar', 'empty')));
            return;
        }

        const project = activeProject();
        const board = project ? projectBoard(project.id) : undefined;
        const columns = board ? boardColumns(board.id) : [];
        const labels = project ? projectLabels(project.id) : [];

        const content = `
            <section class="grid gap-4">
                ${renderIntegrationSettings()}
                ${renderProjectSettings(project)}
                ${project && board ? renderColumnSettings(columns) : renderStatusCard('Lege ein Projekt an, um Board-Spalten zu verwalten.', 'empty')}
                ${project ? renderLabelSettings(labels) : renderStatusCard('Lege ein Projekt an, um Labels zu verwalten.', 'empty')}
                ${renderAdminDialog()}
                <div class="text-sm text-slate-500">Extension: ${escapeHtml(adminData.extensionInfo?.name ?? 'ChurchTools Projects')} ${escapeHtml(adminData.extensionInfo?.version ?? '')}</div>
            </section>
        `;

        setHtml(renderPageShell('Projektverwaltung', 'Kanban-Projekte, Spalten, Labels und Integrationen konfigurieren.', content));
        attachEventHandlers(project, board, columns);
    }

    function renderIntegrationSettings(): string {
        return renderPanel('Kontext-Integrationen', `
            <label class="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                <input id="context-toggle" type="checkbox" ${data?.settings.contextualIntegrationsEnabled ? 'checked' : ''} class="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                Karten mit Termindetails verknüpfen
            </label>
        `);
    }

    function renderProjectSettings(project: Project | undefined): string {
        const projects = activeProjects();
        return renderPanel('Projekte', `
            <div class="grid gap-4">
                <label class="grid gap-1.5 text-sm font-semibold text-slate-700">
                    Aktives Projekt
                    <select id="project-select" class="${inputClass}">
                        ${projects.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === project?.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}
                    </select>
                </label>
                <form id="project-form" class="ct-projects-responsive-grid grid grid-cols-[1fr_2fr_auto] items-end gap-3" aria-label="Projektdetails">
                    <label class="grid gap-1.5 text-sm font-semibold text-slate-700">Name<input id="project-name" value="${escapeHtml(project?.name ?? '')}" required maxlength="100" autocomplete="off" class="${inputClass}" /></label>
                    <label class="grid gap-1.5 text-sm font-semibold text-slate-700">Beschreibung<input id="project-description" value="${escapeHtml(project?.description ?? '')}" maxlength="240" autocomplete="off" class="${inputClass}" /></label>
                    <button type="submit" class="${primaryButtonClass}">${project ? 'Projekt aktualisieren' : 'Projekt erstellen'}</button>
                </form>
                <div class="flex flex-wrap gap-2">
                    <button id="new-project" type="button" class="${secondaryButtonClass} border-green-600 text-green-700 hover:bg-green-50">Neues Projekt erstellen</button>
                    <button id="archive-project" type="button" ${!project ? 'disabled' : ''} class="${dangerButtonClass}">Ausgewähltes Projekt archivieren</button>
                </div>
            </div>
        `);
    }

    function renderColumnSettings(columns: KanbanColumn[]): string {
        return renderPanel('Board-Spalten', `
            <div class="grid gap-3">
                ${columns.map((column, index) => `
                    <div data-column-id="${escapeHtml(column.id)}" class="ct-projects-responsive-grid grid grid-cols-[1fr_110px_130px_auto_auto] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <input data-field="name" value="${escapeHtml(column.name)}" aria-label="Spaltenname für ${escapeHtml(column.name)}" class="${inputClass}" />
                        <input data-field="color" type="color" value="${sanitizeCssColor(column.color)}" aria-label="Spaltenfarbe für ${escapeHtml(column.name)}" class="h-10 w-full rounded-lg border border-slate-300 bg-white p-1" />
                        <label class="text-sm text-slate-700"><input data-field="done" type="checkbox" ${column.isDoneColumn ? 'checked' : ''} class="mr-1 rounded border-slate-300 text-blue-600" /> Erledigt-Spalte</label>
                        <button type="button" data-action="column-up" aria-label="Spalte ${escapeHtml(column.name)} nach links verschieben" ${index === 0 ? 'disabled' : ''} class="${secondaryButtonClass} px-3"><i class="fas fa-arrow-left ct-icon" aria-hidden="true"></i></button>
                        <button type="button" data-action="column-down" aria-label="Spalte ${escapeHtml(column.name)} nach rechts verschieben" ${index === columns.length - 1 ? 'disabled' : ''} class="${secondaryButtonClass} px-3"><i class="fas fa-arrow-right ct-icon" aria-hidden="true"></i></button>
                    </div>
                `).join('')}
                <form id="column-form" class="flex flex-wrap gap-2" aria-label="Board-Spalte hinzufügen">
                    <input id="column-name" required maxlength="80" placeholder="Neue Spalte" aria-label="Name der neuen Spalte" class="${inputClass} min-w-[220px]" />
                    <input id="column-color" type="color" value="#64748b" aria-label="Farbe der neuen Spalte" class="h-10 rounded-lg border border-slate-300 bg-white p-1" />
                    <button type="submit" class="${secondaryButtonClass} border-green-600 text-green-700 hover:bg-green-50">Spalte hinzufügen</button>
                </form>
            </div>
        `);
    }

    function renderLabelSettings(labels: Label[]): string {
        return renderPanel('Labels', `
            <div class="grid gap-3">
                ${labels.map((label) => `
                    <div data-label-id="${escapeHtml(label.id)}" class="ct-projects-responsive-grid grid grid-cols-[1fr_110px_auto] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <input data-field="name" value="${escapeHtml(label.name)}" aria-label="Labelname für ${escapeHtml(label.name)}" class="${inputClass}" />
                        <input data-field="color" type="color" value="${sanitizeCssColor(label.color, '#2563eb')}" aria-label="Labelfarbe für ${escapeHtml(label.name)}" class="h-10 w-full rounded-lg border border-slate-300 bg-white p-1" />
                        <button type="button" data-action="delete-label" aria-label="Label ${escapeHtml(label.name)} löschen" class="${dangerButtonClass}">Löschen</button>
                    </div>
                `).join('') || renderInlineEmpty('Noch keine Labels', 'Füge Labels hinzu, damit Karten schneller erfassbar sind.')} 
                <form id="label-form" class="flex flex-wrap gap-2" aria-label="Label hinzufügen">
                    <input id="label-name" required maxlength="60" placeholder="Neues Label" aria-label="Name des neuen Labels" class="${inputClass} min-w-[220px]" />
                    <input id="label-color" type="color" value="#2563eb" aria-label="Farbe des neuen Labels" class="h-10 rounded-lg border border-slate-300 bg-white p-1" />
                    <button type="submit" class="${secondaryButtonClass} border-green-600 text-green-700 hover:bg-green-50">Label hinzufügen</button>
                </form>
            </div>
        `);
    }

    function renderAdminDialog(): string {
        if (!activeDialog || !data) return '';
        if (activeDialog.kind === 'archive-project') {
            const projectId = activeDialog.projectId;
            const project = data.projects.find((item) => item.id === projectId);
            if (!project) return '';
            return renderConfirmDialog({
                title: 'Projekt archivieren?',
                message: `"${project.name}" archivieren? Die Karten bleiben gespeichert, werden aber in aktiven Board- und Terminansichten ausgeblendet.`,
                confirmLabel: 'Projekt archivieren',
                tone: 'danger',
            });
        }
        const labelId = activeDialog.labelId;
        const label = data.labels.find((item) => item.id === labelId);
        if (!label) return '';
        return renderConfirmDialog({
            title: 'Label löschen?',
            message: `"${label.name}" löschen? Es wird von allen vorhandenen Karten entfernt, die es verwenden.`,
            confirmLabel: 'Label löschen',
            tone: 'danger',
        });
    }

    function attachEventHandlers(project: Project | undefined, board: Board | undefined, columns: KanbanColumn[]) {
        element.querySelector('#context-toggle')?.addEventListener('change', async (event) => {
            if (!data) return;
            data.settings.contextualIntegrationsEnabled = (event.target as HTMLInputElement).checked;
            await persist(data, 'Integrationseinstellungen gespeichert');
        });

        element.querySelector('#project-select')?.addEventListener('change', (event) => {
            selectedProjectId = (event.target as HTMLSelectElement).value;
            render();
        });

        element.querySelector('#new-project')?.addEventListener('click', async () => createProject());
        element.querySelector('#archive-project')?.addEventListener('click', async () => archiveProject(project));
        element.querySelector('#project-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            await saveProject(project);
        });

        element.querySelector('#column-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            await addColumn(board, columns.length);
        });
        element.querySelectorAll('[data-column-id]').forEach((row) => {
            row.addEventListener('change', async () => updateColumn(row as HTMLElement));
            row.querySelectorAll('[data-action]').forEach((button) => button.addEventListener('click', async () => moveColumn((row as HTMLElement).dataset.columnId!, (button as HTMLElement).dataset.action === 'column-up' ? -1 : 1)));
        });

        element.querySelector('#label-form')?.addEventListener('submit', async (event) => {
            event.preventDefault();
            await addLabel(project);
        });
        element.querySelectorAll('[data-label-id]').forEach((row) => {
            row.addEventListener('change', async () => updateLabel(row as HTMLElement));
            row.querySelector('[data-action="delete-label"]')?.addEventListener('click', async () => deleteLabel((row as HTMLElement).dataset.labelId!));
        });

        attachAdminDialogHandlers();
    }

    function attachAdminDialogHandlers(): void {
        const dialog = element.querySelector<HTMLElement>('[role="dialog"]');
        dialog?.querySelector<HTMLElement>('button')?.focus();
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
            if (activeDialog?.kind === 'archive-project') await confirmArchiveProject(activeDialog.projectId);
            if (activeDialog?.kind === 'delete-label') await confirmDeleteLabel(activeDialog.labelId);
        });
    }

    async function createProject(nameInput?: string, descriptionInput?: string) {
        if (!data) return;
        const name = nameInput?.trim() || prompt('Projektname', 'Neues Projekt')?.trim();
        if (!name) return;
        const description = descriptionInput?.trim() ?? prompt('Projektbeschreibung', '')?.trim() ?? '';
        const now = new Date().toISOString();
        const projectId = createId('project');
        const boardId = createId('board');
        data.projects.push({ id: projectId, name, description, createdAt: now, updatedAt: now, archived: false });
        data.boards.push({ id: boardId, projectId, name: `${name} Board`, columnIds: [], createdAt: now, updatedAt: now });
        DEFAULT_COLUMN_NAMES.forEach((columnName, index) => data!.columns.push({ id: createId('column'), boardId, name: columnName, order: index, color: ['#64748b', '#2563eb', '#f59e0b', '#8b5cf6', '#16a34a'][index] ?? '#64748b', isDoneColumn: columnName === 'Erledigt' }));
        selectedProjectId = projectId;
        await persist(data, 'Projekt erstellt');
    }

    async function saveProject(project: Project | undefined) {
        if (!data) return;
        const name = (element.querySelector('#project-name') as HTMLInputElement | null)?.value.trim();
        const description = (element.querySelector('#project-description') as HTMLInputElement | null)?.value.trim() ?? '';
        if (!name) return;
        if (project) {
            project.name = name;
            project.description = description;
            project.updatedAt = new Date().toISOString();
        } else {
            await createProject(name, description);
            return;
        }
        await persist(data, 'Projekt gespeichert');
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
        await persist(data, 'Projekt archiviert');
    }

    async function addColumn(board: Board | undefined, order: number) {
        if (!data || !board) return;
        const name = (element.querySelector('#column-name') as HTMLInputElement | null)?.value.trim();
        const color = (element.querySelector('#column-color') as HTMLInputElement | null)?.value ?? '#64748b';
        if (!name) return;
        data.columns.push({ id: createId('column'), boardId: board.id, name, order, color, isDoneColumn: false });
        await persist(data, 'Spalte hinzugefügt');
    }

    async function updateColumn(row: HTMLElement) {
        if (!data) return;
        const column = data.columns.find((item) => item.id === row.dataset.columnId);
        if (!column) return;
        column.name = (row.querySelector('[data-field="name"]') as HTMLInputElement).value.trim() || column.name;
        column.color = sanitizeCssColor((row.querySelector('[data-field="color"]') as HTMLInputElement).value);
        const isDone = (row.querySelector('[data-field="done"]') as HTMLInputElement).checked;
        if (isDone) data.columns.filter((item) => item.boardId === column.boardId).forEach((item) => { item.isDoneColumn = false; });
        column.isDoneColumn = isDone;
        reconcileCompletedCards(column.boardId);
        await persist(data, 'Spalte gespeichert');
    }

    async function moveColumn(columnId: string, direction: -1 | 1) {
        if (!data) return;
        const column = data.columns.find((item) => item.id === columnId);
        if (!column) return;
        const columns = boardColumns(column.boardId);
        const index = columns.findIndex((item) => item.id === columnId);
        const swap = columns[index + direction];
        if (!swap) return;
        [column.order, swap.order] = [swap.order, column.order];
        await persist(data, 'Spaltenreihenfolge gespeichert');
    }

    async function addLabel(project: Project | undefined) {
        if (!data || !project) return;
        const name = (element.querySelector('#label-name') as HTMLInputElement | null)?.value.trim();
        const color = (element.querySelector('#label-color') as HTMLInputElement | null)?.value ?? '#2563eb';
        if (!name) return;
        data.labels.push({ id: createId('label'), projectId: project.id, name, color });
        await persist(data, 'Label hinzugefügt');
    }

    async function updateLabel(row: HTMLElement) {
        if (!data) return;
        const label = data.labels.find((item) => item.id === row.dataset.labelId);
        if (!label) return;
        label.name = (row.querySelector('[data-field="name"]') as HTMLInputElement).value.trim() || label.name;
        label.color = sanitizeCssColor((row.querySelector('[data-field="color"]') as HTMLInputElement).value, '#2563eb');
        await persist(data, 'Label gespeichert');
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
        await persist(data, 'Label gelöscht');
    }


    function reconcileCompletedCards(boardId: string): void {
        if (!data) return;
        const doneColumnIds = new Set(data.columns.filter((column) => column.boardId === boardId && column.isDoneColumn).map((column) => column.id));
        const now = new Date().toISOString();
        data.cards
            .filter((card) => card.boardId === boardId)
            .forEach((card) => {
                const shouldBeCompleted = doneColumnIds.has(card.columnId);
                const nextCompletedAt = shouldBeCompleted ? (card.completedAt ?? now) : null;
                if (card.completedAt === nextCompletedAt) return;
                card.completedAt = nextCompletedAt;
                card.updatedAt = now;
            });
    }

    function normalizeBoardReferences(source: KanbanData): KanbanData {
        source.boards.forEach((board) => {
            board.columnIds = source.columns
                .filter((column) => column.boardId === board.id)
                .sort((a, b) => a.order - b.order)
                .map((column) => column.id);
        });
        return source;
    }

    function createId(prefix: string): string {
        return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    }

    initialize();

    return () => {
        console.log('[Admin] Cleaning up');
    };
};

export { adminEntryPoint };
export default adminEntryPoint;
