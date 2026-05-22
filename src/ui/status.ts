export type StatusTone = 'info' | 'error' | 'empty';

const toneStyles: Record<StatusTone, { border: string; color: string; icon: string; role: string; live: string }> = {
    info: { border: '#bfdbfe', color: '#1d4ed8', icon: '⏳', role: 'status', live: 'polite' },
    error: { border: '#fecaca', color: '#b91c1c', icon: '⚠️', role: 'alert', live: 'assertive' },
    empty: { border: '#e5e7eb', color: '#475569', icon: '—', role: 'status', live: 'polite' },
};

export function renderUiStyles(): string {
    return `
        <style>
            .ct-projects-shell *, .ct-projects-panel * { box-sizing: border-box; }
            .ct-projects-shell button:disabled, .ct-projects-panel button:disabled,
            .ct-projects-shell select:disabled, .ct-projects-panel select:disabled {
                opacity: 0.55;
                cursor: not-allowed;
            }
            .ct-projects-shell button:focus-visible, .ct-projects-panel button:focus-visible,
            .ct-projects-shell input:focus-visible, .ct-projects-panel input:focus-visible,
            .ct-projects-shell select:focus-visible, .ct-projects-panel select:focus-visible,
            .ct-projects-shell details:focus-visible, .ct-projects-panel details:focus-visible,
            .ct-projects-shell article:focus-visible, .ct-projects-panel article:focus-visible {
                outline: 3px solid #93c5fd;
                outline-offset: 2px;
            }
            .ct-projects-muted { color: #64748b; }
            @media (max-width: 760px) {
                .ct-projects-shell { padding: 1rem !important; }
                .ct-projects-responsive-grid { grid-template-columns: 1fr !important; }
            }
        </style>
    `;
}

export function renderStatusCard(message: string, tone: StatusTone = 'info', detail = ''): string {
    const style = toneStyles[tone];
    return `
        <div role="${style.role}" aria-live="${style.live}" style="background: #fff; border: 1px solid ${style.border}; border-radius: 10px; padding: 2rem; text-align: center; color: ${style.color}; box-shadow: 0 1px 2px rgba(15,23,42,0.08);">
            <div aria-hidden="true" style="font-size: 2rem; margin-bottom: 0.75rem;">${style.icon}</div>
            <p style="margin: 0; font-weight: 600;">${escapeHtml(message)}</p>
            ${detail ? `<p style="margin: 0.5rem 0 0; color: #64748b; font-size: 0.9rem;">${escapeHtml(detail)}</p>` : ''}
        </div>
    `;
}

export function renderPageShell(title: string, description: string, content: string): string {
    return `
        ${renderUiStyles()}
        <main class="ct-projects-shell" style="min-height: 100vh; background: #f8fafc; padding: 2rem; color: #0f172a;">
            <div style="max-width: 1200px; margin: 0 auto;">
                <header style="background: linear-gradient(135deg, #fff 0%, #eff6ff 100%); border: 1px solid #e2e8f0; border-radius: 16px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 8px 24px rgba(15,23,42,0.08);">
                    <h1 style="margin: 0 0 0.5rem; font-size: clamp(1.5rem, 3vw, 2rem);">${escapeHtml(title)}</h1>
                    <p style="margin: 0; color: #64748b;">${escapeHtml(description)}</p>
                </header>
                ${content}
            </div>
        </main>
    `;
}

export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
