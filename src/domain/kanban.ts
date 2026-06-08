export type ChurchToolsContextType = 'appointment';

export interface ChurchToolsContextLink {
    type: ChurchToolsContextType;
    id: string;
    title: string;
    metadata?: Record<string, unknown>;
}

export interface Project {
    id: string;
    name: string;
    description: string;
    createdAt: string;
    updatedAt: string;
    archived: boolean;
}

export interface Board {
    id: string;
    projectId: string;
    name: string;
    columnIds: string[];
    createdAt: string;
    updatedAt: string;
}

export interface KanbanColumn {
    id: string;
    boardId: string;
    name: string;
    order: number;
    color: string;
    isDoneColumn: boolean;
}

export interface Label {
    id: string;
    projectId: string;
    name: string;
    color: string;
}

export interface Card {
    id: string;
    projectId: string;
    boardId: string;
    columnId: string;
    title: string;
    description: string;
    assigneePersonId: number | null;
    dueDate: string | null;
    labelIds: string[];
    churchToolsContext: ChurchToolsContextLink | null;
    order: number;
    createdAt: string;
    updatedAt: string;
    completedAt: string | null;
    archived: boolean;
}

export interface KanbanSettings {
    contextualIntegrationsEnabled: boolean;
}

export interface KanbanData {
    projects: Project[];
    boards: Board[];
    columns: KanbanColumn[];
    cards: Card[];
    labels: Label[];
    settings: KanbanSettings;
}

export const DEFAULT_COLUMN_NAMES = ['Backlog', 'Zu erledigen', 'In Arbeit', 'Prüfung', 'Erledigt'] as const;
