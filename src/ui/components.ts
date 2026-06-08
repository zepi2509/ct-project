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
    const className = options.compact ? 'card border border-base-300 bg-base-100 p-4 shadow-sm' : panelClass;
    return `
        <section aria-labelledby="${escapeHtml(id)}" class="${className}">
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
            <section role="dialog" aria-modal="true" aria-labelledby="ct-projects-confirm-title" aria-describedby="ct-projects-confirm-description" class="ct-projects-dialog card border border-base-300 bg-base-100 shadow-2xl">
                <div class="card-body gap-4 p-5">
                    <div>
                        <h2 id="ct-projects-confirm-title" class="m-0 text-xl font-bold text-base-content">${escapeHtml(options.title)}</h2>
                        <p id="ct-projects-confirm-description" class="mt-2 mb-0 text-sm text-base-content/65">${escapeHtml(options.message)}</p>
                    </div>
                    <div class="flex flex-wrap justify-end gap-2">
                        <button type="button" data-dialog-action="cancel" class="${secondaryButtonClass}">${escapeHtml(options.cancelLabel ?? 'Abbrechen')}</button>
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
