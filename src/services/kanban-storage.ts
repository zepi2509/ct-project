import type { CustomModule, CustomModuleDataCategory, CustomModuleDataValue } from '../utils/ct-types';
import {
    createCustomDataCategory,
    createCustomDataValue,
    getCustomDataCategory,
    getCustomDataValues,
    getOrCreateModule,
    updateCustomDataValue,
} from '../utils/kv-store';
import { DEFAULT_COLUMN_NAMES, type Board, type Card, type KanbanColumn, type KanbanData, type Label, type Project } from '../domain/kanban';

const MODULE_NAME = 'ChurchTools Projects';
const MODULE_DESCRIPTION = 'Projektboards, Aufgabenkarten, Labels und ChurchTools-Kontextlinks.';
const DATA_CATEGORY_SHORTY = 'kanban-data';
const DATA_CATEGORY_NAME = 'Kanban-Daten';
const DATA_VALUE_KEY = 'kanban-state';

interface StoredKanbanValue {
    key: typeof DATA_VALUE_KEY;
    value: KanbanData;
}

type StoredKanbanRecord = StoredKanbanValue & Omit<CustomModuleDataValue, 'value'>;

export class KanbanStorageService {
    private module: CustomModule | null = null;
    private category: CustomModuleDataCategory | null = null;
    private valueRecord: StoredKanbanRecord | null = null;
    private readonly extensionKey: string;

    constructor(extensionKey: string) {
        this.extensionKey = extensionKey;
    }

    async load(): Promise<KanbanData> {
        if (useLocalStorageFallback()) {
            const stored = localStorage.getItem(localStorageKey(this.extensionKey));
            if (stored) {
                return normalizeKanbanData(JSON.parse(stored) as KanbanData);
            }

            const seeded = createSeedKanbanData();
            await this.save(seeded);
            return seeded;
        }

        await this.ensureStorage();
        const values = await getCustomDataValues<StoredKanbanValue>(this.category!.id, this.module!.id);
        const existing = values.find((value) => value.key === DATA_VALUE_KEY);

        if (existing) {
            this.valueRecord = existing as StoredKanbanRecord;
            return normalizeKanbanData(existing.value);
        }

        const seeded = createSeedKanbanData();
        await this.save(seeded);
        return seeded;
    }

    async save(data: KanbanData): Promise<void> {
        if (useLocalStorageFallback()) {
            localStorage.setItem(localStorageKey(this.extensionKey), JSON.stringify(normalizeKanbanData(data)));
            return;
        }

        await this.ensureStorage();
        const normalized = normalizeKanbanData(data);
        const payload = JSON.stringify({ key: DATA_VALUE_KEY, value: normalized });

        if (this.valueRecord) {
            await updateCustomDataValue(this.category!.id, this.valueRecord.id, { value: payload }, this.module!.id);
            this.valueRecord.value = normalized;
            return;
        }

        await createCustomDataValue({ dataCategoryId: this.category!.id, value: payload }, this.module!.id);
        const values = await getCustomDataValues<StoredKanbanValue>(this.category!.id, this.module!.id);
        this.valueRecord = values.find((value) => value.key === DATA_VALUE_KEY) as StoredKanbanRecord | null;
    }

    private async ensureStorage(): Promise<void> {
        if (!this.module) {
            this.module = await getOrCreateModule(this.extensionKey, MODULE_NAME, MODULE_DESCRIPTION);
        }

        if (!this.category) {
            const existing = await getCustomDataCategory<object>(DATA_CATEGORY_SHORTY);
            this.category = existing ?? await createCustomDataCategory({
                customModuleId: this.module.id,
                name: DATA_CATEGORY_NAME,
                shorty: DATA_CATEGORY_SHORTY,
                description: 'Serialisierte Kanban-Projektmanagement-Daten.',
            }, this.module.id);
        }
    }
}

export function createSeedKanbanData(now = new Date().toISOString()): KanbanData {
    const project: Project = {
        id: 'project-default',
        name: 'ChurchTools Projekte',
        description: 'Standardprojekt zum Einstieg in die Kanban-Arbeit.',
        createdAt: now,
        updatedAt: now,
        archived: false,
    };

    const board: Board = {
        id: 'board-default',
        projectId: project.id,
        name: 'Standard-Board',
        columnIds: DEFAULT_COLUMN_NAMES.map((name) => columnIdFor(name)),
        createdAt: now,
        updatedAt: now,
    };

    const columns: KanbanColumn[] = DEFAULT_COLUMN_NAMES.map((name, index) => ({
        id: columnIdFor(name),
        boardId: board.id,
        name,
        order: index,
        color: ['#64748b', '#2563eb', '#f59e0b', '#8b5cf6', '#16a34a'][index] ?? '#64748b',
        isDoneColumn: name === 'Erledigt',
    }));

    const labels: Label[] = [
        { id: 'label-important', projectId: project.id, name: 'Wichtig', color: '#dc2626' },
        { id: 'label-event', projectId: project.id, name: 'Termin', color: '#2563eb' },
    ];

    const cards: Card[] = [{
        id: 'card-welcome',
        projectId: project.id,
        boardId: board.id,
        columnId: columnIdFor('Zu erledigen'),
        title: 'Willkommen im Kanban-Board',
        description: 'Nutze dieses Board, um Projekte und Aufgaben im Gemeindeteam zu verfolgen.',
        assigneePersonId: null,
        dueDate: null,
        labelIds: ['label-important'],
        churchToolsContext: null,
        order: 0,
        createdAt: now,
        updatedAt: now,
        completedAt: null,
        archived: false,
    }];

    return {
        projects: [project],
        boards: [board],
        columns,
        cards,
        labels,
        settings: { contextualIntegrationsEnabled: true },
    };
}

function normalizeKanbanData(data: KanbanData | undefined): KanbanData {
    const seed = createSeedKanbanData();
    const normalized: KanbanData = {
        projects: data?.projects?.length ? data.projects : seed.projects,
        boards: data?.boards?.length ? data.boards : seed.boards,
        columns: data?.columns?.length ? data.columns : seed.columns,
        cards: data?.cards ?? [],
        labels: data?.labels ?? [],
        settings: {
            contextualIntegrationsEnabled: data?.settings?.contextualIntegrationsEnabled ?? true,
        },
    };

    localizeLegacySeedData(normalized);
    return normalized;
}

function localizeLegacySeedData(data: KanbanData): void {
    data.projects.forEach((project) => {
        if (project.id === 'project-default' && project.name === 'Church Projects') project.name = 'ChurchTools Projekte';
        if (project.description === 'Default project for getting started with Kanban work tracking.') project.description = 'Standardprojekt zum Einstieg in die Kanban-Arbeit.';
    });
    data.boards.forEach((board) => {
        if (board.name === 'Default Board') board.name = 'Standard-Board';
    });
    const columnNames: Record<string, string> = { Todo: 'Zu erledigen', Doing: 'In Arbeit', Review: 'Prüfung', Done: 'Erledigt' };
    data.columns.forEach((column) => {
        column.name = columnNames[column.name] ?? column.name;
        if (column.name === 'Erledigt') column.isDoneColumn = true;
    });
    data.labels.forEach((label) => {
        if (label.name === 'Important') label.name = 'Wichtig';
        if (label.name === 'Event') label.name = 'Termin';
    });
    data.cards.forEach((card) => {
        if (card.title === 'Welcome to Kanban') card.title = 'Willkommen im Kanban-Board';
        if (card.description === 'Use this board to track projects and tasks for your church team.') card.description = 'Nutze dieses Board, um Projekte und Aufgaben im Gemeindeteam zu verfolgen.';
    });
}

function columnIdFor(name: string): string {
    return `column-${name.toLowerCase().replace(/\s+/g, '-')}`;
}

function useLocalStorageFallback(): boolean {
    const settings = (window as Window & typeof globalThis & { settings?: { base_url?: string } }).settings;
    return import.meta.env.MODE === 'development' && !settings?.base_url && !import.meta.env.VITE_BASE_URL;
}

function localStorageKey(extensionKey: string): string {
    return `${extensionKey}:kanban-state`;
}
