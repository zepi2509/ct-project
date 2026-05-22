import type { EntryPoint } from '../lib/main';
import type { AdminData } from '@churchtools/extension-points/admin';
import type { Board, KanbanColumn, KanbanData, Label, Project } from '../domain/kanban';
import { DEFAULT_COLUMN_NAMES } from '../domain/kanban';
import { KanbanStorageService } from '../services/kanban-storage';
import { escapeHtml, renderPageShell, renderStatusCard } from '../ui/status';

const adminEntryPoint: EntryPoint<AdminData> = ({ data: adminData, emit, element, KEY }) => {
    console.log('[Admin] Initializing Kanban settings');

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
            selectedProjectId = activeProjects()[0]?.id ?? data.projects[0]?.id ?? '';
            isLoading = false;
            errorMessage = '';
            render();
        } catch (error) {
            console.error('[Admin] Initialization error:', error);
            isLoading = false;
            errorMessage = error instanceof Error ? error.message : 'Failed to initialize project settings';
            render();
        }
    }

    async function persist(nextData = data, message = 'Settings saved') {
        if (!nextData) return;
        data = normalizeBoardReferences(nextData);
        await storage.save(data);
        render();
        emit('notification:show', { message, type: 'success', duration: 2500 });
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
            element.innerHTML = renderPageShell('Project administration', 'Configure Kanban projects, columns, labels, and integrations.', renderStatusCard('Loading settings...'));
            return;
        }

        if (errorMessage) {
            element.innerHTML = renderPageShell('Project administration', 'Configure Kanban projects, columns, labels, and integrations.', renderStatusCard('Unable to load settings', 'error', errorMessage));
            return;
        }

        if (!data) {
            element.innerHTML = renderPageShell('Project administration', 'Configure Kanban projects, columns, labels, and integrations.', renderStatusCard('No project data available', 'empty'));
            return;
        }

        const project = activeProject();
        const board = project ? projectBoard(project.id) : undefined;
        const columns = board ? boardColumns(board.id) : [];
        const labels = project ? projectLabels(project.id) : [];

        const content = `
            <section style="display: grid; gap: 1rem;">
                ${renderIntegrationSettings()}
                ${renderProjectSettings(project)}
                ${project && board ? renderColumnSettings(columns) : renderStatusCard('Create a project to manage board columns.', 'empty')}
                ${project ? renderLabelSettings(labels) : renderStatusCard('Create a project to manage labels.', 'empty')}
                <div style="font-size: 0.85rem; color: #64748b;">Extension: ${escapeHtml(adminData.extensionInfo?.name ?? 'ChurchTools Projects')} ${escapeHtml(adminData.extensionInfo?.version ?? '')}</div>
            </section>
        `;

        element.innerHTML = renderPageShell('Project administration', 'Configure Kanban projects, columns, labels, and integrations.', content);
        attachEventHandlers(project, board, columns);
    }

    function renderIntegrationSettings(): string {
        return renderPanel('Contextual integrations', `
            <label style="display: flex; align-items: center; gap: 0.6rem; color: #334155;">
                <input id="context-toggle" type="checkbox" ${data?.settings.contextualIntegrationsEnabled ? 'checked' : ''} />
                Enable appointment details card linking
            </label>
        `);
    }

    function renderProjectSettings(project: Project | undefined): string {
        const projects = activeProjects();
        return renderPanel('Projects', `
            <div style="display: grid; gap: 1rem;">
                <label style="display: grid; gap: 0.35rem; font-weight: 600; color: #334155;">
                    Active project
                    <select id="project-select" style="${inputStyle()}">
                        ${projects.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === project?.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}
                    </select>
                </label>
                <form id="project-form" class="ct-projects-responsive-grid" style="display: grid; gap: 0.75rem; grid-template-columns: 1fr 2fr auto; align-items: end;" aria-label="Project details">
                    <label style="display: grid; gap: 0.35rem; font-weight: 600; color: #334155;">Name<input id="project-name" value="${escapeHtml(project?.name ?? '')}" required maxlength="100" autocomplete="off" style="${inputStyle()}" /></label>
                    <label style="display: grid; gap: 0.35rem; font-weight: 600; color: #334155;">Description<input id="project-description" value="${escapeHtml(project?.description ?? '')}" maxlength="240" autocomplete="off" style="${inputStyle()}" /></label>
                    <button type="submit" style="${buttonStyle()}">${project ? 'Update project' : 'Create project'}</button>
                </form>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button id="new-project" type="button" style="${buttonStyle('#16a34a')}">Create new project</button>
                    <button id="archive-project" type="button" ${!project ? 'disabled' : ''} style="${buttonStyle('#dc2626')}">Archive selected project</button>
                </div>
            </div>
        `);
    }

    function renderColumnSettings(columns: KanbanColumn[]): string {
        return renderPanel('Board columns', `
            <div style="display: grid; gap: 0.75rem;">
                ${columns.map((column, index) => `
                    <div data-column-id="${escapeHtml(column.id)}" class="ct-projects-responsive-grid" style="display: grid; grid-template-columns: 1fr 110px 130px auto auto; gap: 0.5rem; align-items: center;">
                        <input data-field="name" value="${escapeHtml(column.name)}" aria-label="Column name for ${escapeHtml(column.name)}" style="${inputStyle()}" />
                        <input data-field="color" type="color" value="${escapeHtml(column.color)}" aria-label="Column color for ${escapeHtml(column.name)}" style="height: 2.45rem;" />
                        <label style="font-size: 0.85rem;"><input data-field="done" type="checkbox" ${column.isDoneColumn ? 'checked' : ''} /> Done column</label>
                        <button type="button" data-action="column-up" aria-label="Move ${escapeHtml(column.name)} column left" ${index === 0 ? 'disabled' : ''} style="${buttonStyle()}">↑</button>
                        <button type="button" data-action="column-down" aria-label="Move ${escapeHtml(column.name)} column right" ${index === columns.length - 1 ? 'disabled' : ''} style="${buttonStyle()}">↓</button>
                    </div>
                `).join('')}
                <form id="column-form" style="display: flex; gap: 0.5rem; flex-wrap: wrap;" aria-label="Add board column">
                    <input id="column-name" required maxlength="80" placeholder="New column" aria-label="New column name" style="${inputStyle('220px')}" />
                    <input id="column-color" type="color" value="#64748b" aria-label="New column color" style="height: 2.45rem;" />
                    <button type="submit" style="${buttonStyle('#16a34a')}">Add column</button>
                </form>
            </div>
        `);
    }

    function renderLabelSettings(labels: Label[]): string {
        return renderPanel('Labels', `
            <div style="display: grid; gap: 0.75rem;">
                ${labels.map((label) => `
                    <div data-label-id="${escapeHtml(label.id)}" class="ct-projects-responsive-grid" style="display: grid; grid-template-columns: 1fr 110px auto; gap: 0.5rem; align-items: center;">
                        <input data-field="name" value="${escapeHtml(label.name)}" aria-label="Label name for ${escapeHtml(label.name)}" style="${inputStyle()}" />
                        <input data-field="color" type="color" value="${escapeHtml(label.color)}" aria-label="Label color for ${escapeHtml(label.name)}" style="height: 2.45rem;" />
                        <button type="button" data-action="delete-label" aria-label="Delete ${escapeHtml(label.name)} label" style="${buttonStyle('#dc2626')}">Delete</button>
                    </div>
                `).join('') || '<p style="margin: 0; color: #64748b;">No labels yet.</p>'}
                <form id="label-form" style="display: flex; gap: 0.5rem; flex-wrap: wrap;" aria-label="Add label">
                    <input id="label-name" required maxlength="60" placeholder="New label" aria-label="New label name" style="${inputStyle('220px')}" />
                    <input id="label-color" type="color" value="#2563eb" aria-label="New label color" style="height: 2.45rem;" />
                    <button type="submit" style="${buttonStyle('#16a34a')}">Add label</button>
                </form>
            </div>
        `);
    }

    function renderPanel(title: string, body: string): string {
        return `<section aria-labelledby="panel-${slugify(title)}" style="background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.25rem; box-shadow: 0 1px 2px rgba(15,23,42,0.08);"><h2 id="panel-${slugify(title)}" style="margin: 0 0 1rem; font-size: 1.15rem;">${escapeHtml(title)}</h2>${body}</section>`;
    }

    function attachEventHandlers(project: Project | undefined, board: Board | undefined, columns: KanbanColumn[]) {
        element.querySelector('#context-toggle')?.addEventListener('change', async (event) => {
            if (!data) return;
            data.settings.contextualIntegrationsEnabled = (event.target as HTMLInputElement).checked;
            await persist(data, 'Integration settings saved');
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
    }

    async function createProject(nameInput?: string, descriptionInput?: string) {
        if (!data) return;
        const name = nameInput?.trim() || prompt('Project name', 'New Project')?.trim();
        if (!name) return;
        const description = descriptionInput?.trim() ?? prompt('Project description', '')?.trim() ?? '';
        const now = new Date().toISOString();
        const projectId = createId('project');
        const boardId = createId('board');
        data.projects.push({ id: projectId, name, description, createdAt: now, updatedAt: now, archived: false });
        data.boards.push({ id: boardId, projectId, name: `${name} Board`, columnIds: [], createdAt: now, updatedAt: now });
        DEFAULT_COLUMN_NAMES.forEach((columnName, index) => data!.columns.push({ id: createId('column'), boardId, name: columnName, order: index, color: ['#64748b', '#2563eb', '#f59e0b', '#8b5cf6', '#16a34a'][index] ?? '#64748b', isDoneColumn: columnName === 'Done' }));
        selectedProjectId = projectId;
        await persist(data, 'Project created');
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
        await persist(data, 'Project saved');
    }

    async function archiveProject(project: Project | undefined) {
        if (!data || !project || !confirm(`Archive project "${project.name}"? Its cards remain stored but will be hidden from active board and appointment views.`)) return;
        project.archived = true;
        project.updatedAt = new Date().toISOString();
        selectedProjectId = activeProjects().find((item) => item.id !== project.id)?.id ?? '';
        await persist(data, 'Project archived');
    }

    async function addColumn(board: Board | undefined, order: number) {
        if (!data || !board) return;
        const name = (element.querySelector('#column-name') as HTMLInputElement | null)?.value.trim();
        const color = (element.querySelector('#column-color') as HTMLInputElement | null)?.value ?? '#64748b';
        if (!name) return;
        data.columns.push({ id: createId('column'), boardId: board.id, name, order, color, isDoneColumn: false });
        await persist(data, 'Column added');
    }

    async function updateColumn(row: HTMLElement) {
        if (!data) return;
        const column = data.columns.find((item) => item.id === row.dataset.columnId);
        if (!column) return;
        column.name = (row.querySelector('[data-field="name"]') as HTMLInputElement).value.trim() || column.name;
        column.color = (row.querySelector('[data-field="color"]') as HTMLInputElement).value;
        const isDone = (row.querySelector('[data-field="done"]') as HTMLInputElement).checked;
        if (isDone) data.columns.filter((item) => item.boardId === column.boardId).forEach((item) => { item.isDoneColumn = false; });
        column.isDoneColumn = isDone;
        await persist(data, 'Column saved');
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
        await persist(data, 'Column order saved');
    }

    async function addLabel(project: Project | undefined) {
        if (!data || !project) return;
        const name = (element.querySelector('#label-name') as HTMLInputElement | null)?.value.trim();
        const color = (element.querySelector('#label-color') as HTMLInputElement | null)?.value ?? '#2563eb';
        if (!name) return;
        data.labels.push({ id: createId('label'), projectId: project.id, name, color });
        await persist(data, 'Label added');
    }

    async function updateLabel(row: HTMLElement) {
        if (!data) return;
        const label = data.labels.find((item) => item.id === row.dataset.labelId);
        if (!label) return;
        label.name = (row.querySelector('[data-field="name"]') as HTMLInputElement).value.trim() || label.name;
        label.color = (row.querySelector('[data-field="color"]') as HTMLInputElement).value;
        await persist(data, 'Label saved');
    }

    async function deleteLabel(labelId: string) {
        if (!data || !confirm('Delete this label? It will be removed from every existing card that uses it.')) return;
        data.labels = data.labels.filter((label) => label.id !== labelId);
        data.cards.forEach((card) => { card.labelIds = card.labelIds.filter((id) => id !== labelId); });
        await persist(data, 'Label deleted');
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

    function inputStyle(minWidth = '0'): string {
        return `min-width: ${minWidth}; padding: 0.6rem; border: 1px solid #cbd5e1; border-radius: 8px; background: white;`;
    }

    function buttonStyle(color = '#2563eb'): string {
        return `padding: 0.62rem 0.9rem; border: 1px solid ${color}; border-radius: 8px; background: #fff; color: ${color}; font-weight: 700; cursor: pointer; transition: background 120ms ease, opacity 120ms ease;`;
    }

    function slugify(value: string): string {
        return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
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
