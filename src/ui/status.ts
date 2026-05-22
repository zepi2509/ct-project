export type StatusTone = 'info' | 'error' | 'empty';

const toneStyles: Record<StatusTone, { border: string; color: string; icon: string }> = {
    info: { border: '#bfdbfe', color: '#1d4ed8', icon: '⏳' },
    error: { border: '#fecaca', color: '#b91c1c', icon: '⚠️' },
    empty: { border: '#e5e7eb', color: '#475569', icon: '—' },
};

export function renderStatusCard(message: string, tone: StatusTone = 'info', detail = ''): string {
    const style = toneStyles[tone];
    return `
        <div style="background: #fff; border: 1px solid ${style.border}; border-radius: 10px; padding: 2rem; text-align: center; color: ${style.color}; box-shadow: 0 1px 2px rgba(15,23,42,0.08);">
            <div style="font-size: 2rem; margin-bottom: 0.75rem;">${style.icon}</div>
            <p style="margin: 0; font-weight: 600;">${escapeHtml(message)}</p>
            ${detail ? `<p style="margin: 0.5rem 0 0; color: #64748b; font-size: 0.9rem;">${escapeHtml(detail)}</p>` : ''}
        </div>
    `;
}

export function renderPageShell(title: string, description: string, content: string): string {
    return `
        <div style="min-height: 100vh; background: #f8fafc; padding: 2rem; color: #0f172a;">
            <div style="max-width: 1200px; margin: 0 auto;">
                <header style="background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 1px 2px rgba(15,23,42,0.08);">
                    <h1 style="margin: 0 0 0.5rem; font-size: 1.8rem;">${escapeHtml(title)}</h1>
                    <p style="margin: 0; color: #64748b;">${escapeHtml(description)}</p>
                </header>
                ${content}
            </div>
        </div>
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
