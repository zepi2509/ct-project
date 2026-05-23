export type StatusTone = 'info' | 'error' | 'empty';

const toneStyles: Record<StatusTone, { icon: string; role: string; live: string; cardClass: string; iconClass: string }> = {
    info: {
        icon: '⏳',
        role: 'status',
        live: 'polite',
        cardClass: 'border-blue-200 text-blue-700',
        iconClass: 'text-blue-600',
    },
    error: {
        icon: '⚠️',
        role: 'alert',
        live: 'assertive',
        cardClass: 'border-red-200 text-red-700',
        iconClass: 'text-red-600',
    },
    empty: {
        icon: '—',
        role: 'status',
        live: 'polite',
        cardClass: 'border-slate-200 text-slate-600',
        iconClass: 'text-slate-500',
    },
};

export function renderUiStyles(): string {
    return `
        <style>
            .ct-projects-shell *, .ct-projects-panel * { box-sizing: border-box; }
            .ct-projects-shell, .ct-projects-panel { font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
            .ct-projects-board-scroll { scrollbar-width: thin; scrollbar-color: rgb(148 163 184) transparent; }
            .ct-projects-card-lift { transition: transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease; }
            .ct-projects-card-lift:hover { transform: translateY(-1px); }
            .ct-projects-shell button:disabled, .ct-projects-panel button:disabled,
            .ct-projects-shell select:disabled, .ct-projects-panel select:disabled,
            .ct-projects-shell input:disabled, .ct-projects-panel input:disabled {
                opacity: 0.55;
                cursor: not-allowed;
            }
            .ct-projects-shell button:focus-visible, .ct-projects-panel button:focus-visible,
            .ct-projects-shell input:focus-visible, .ct-projects-panel input:focus-visible,
            .ct-projects-shell select:focus-visible, .ct-projects-panel select:focus-visible,
            .ct-projects-shell textarea:focus-visible, .ct-projects-panel textarea:focus-visible,
            .ct-projects-shell details:focus-visible, .ct-projects-panel details:focus-visible,
            .ct-projects-shell article:focus-visible, .ct-projects-panel article:focus-visible {
                outline: 3px solid rgb(147 197 253);
                outline-offset: 2px;
            }
            .ct-projects-muted { color: rgb(100 116 139); }
            .ct-projects-dialog-backdrop {
                position: fixed;
                inset: 0;
                z-index: 2147483000;
                display: grid;
                place-items: center;
                padding: 1rem;
                background: rgba(15, 23, 42, 0.44);
            }
            .ct-projects-dialog { width: min(100%, 32rem); }
            .ct-projects-sr-only {
                position: absolute;
                width: 1px;
                height: 1px;
                padding: 0;
                margin: -1px;
                overflow: hidden;
                clip: rect(0, 0, 0, 0);
                white-space: nowrap;
                border: 0;
            }
            @media (max-width: 760px) {
                .ct-projects-shell { padding: 1rem !important; }
                .ct-projects-responsive-grid { grid-template-columns: 1fr !important; }
                .ct-projects-dialog-backdrop { align-items: end; }
            }
        </style>
    `;
}

export function renderStatusCard(message: string, tone: StatusTone = 'info', detail = ''): string {
    const style = toneStyles[tone];
    return `
        <div role="${style.role}" aria-live="${style.live}" class="card border bg-base-100 shadow-sm ${style.cardClass}">
            <div class="card-body items-center p-8 text-center">
                <div aria-hidden="true" class="mb-1 text-3xl ${style.iconClass}">${style.icon}</div>
                <p class="m-0 font-semibold">${escapeHtml(message)}</p>
                ${detail ? `<p class="mt-2 mb-0 text-sm text-base-content/60">${escapeHtml(detail)}</p>` : ''}
            </div>
        </div>
    `;
}

export function renderPageShell(title: string, description: string, content: string): string {
    return `
        ${renderUiStyles()}
        <main data-theme="light" class="ct-projects-shell min-h-screen bg-base-200 px-4 py-6 text-base-content sm:px-6 lg:px-8">
            <div class="mx-auto max-w-7xl">
                <header class="hero mb-6 overflow-hidden rounded-3xl border border-base-300 bg-gradient-to-br from-primary/10 via-base-100 to-secondary/10 shadow-xl shadow-base-300/40">
                    <div class="hero-content w-full justify-start p-6 sm:p-8">
                        <div class="max-w-3xl">
                            <div class="badge badge-primary badge-outline mb-3 tracking-[0.18em]">ChurchTools Projects</div>
                            <h1 class="m-0 text-3xl font-bold tracking-tight text-base-content sm:text-4xl">${escapeHtml(title)}</h1>
                            <p class="mt-3 mb-0 text-base text-base-content/65">${escapeHtml(description)}</p>
                        </div>
                    </div>
                </header>
                ${content}
            </div>
        </main>
    `;
}

export const inputClass = 'input input-bordered w-full bg-base-100 focus:outline-primary';
export const primaryButtonClass = 'btn btn-primary shadow-sm';
export const secondaryButtonClass = 'btn btn-outline btn-neutral bg-base-100';
export const dangerButtonClass = 'btn btn-error btn-outline bg-base-100';
export const panelClass = 'card border border-base-300 bg-base-100 p-5 shadow-sm';

export function sanitizeCssColor(value: unknown, fallback = '#64748b'): string {
    const color = String(value ?? '').trim();
    return /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}

export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
