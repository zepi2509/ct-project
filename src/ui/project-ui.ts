import fontAwesomeStyles from '@fortawesome/fontawesome-free/css/all.min.css?inline';
import projectUiStyles from './project-ui.css?inline';

const STYLE_ELEMENT_ID = 'ct-projects-ui-styles';

const combinedStyles = `${fontAwesomeStyles}\n${projectUiStyles}`;

export function ensureProjectUiStyles(): void {
    if (typeof document === 'undefined') return;

    const existing = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
    if (existing) {
        if (existing.textContent !== combinedStyles) existing.textContent = combinedStyles;
        return;
    }

    const style = document.createElement('style');
    style.id = STYLE_ELEMENT_ID;
    style.textContent = combinedStyles;
    document.head.appendChild(style);
}

export function mountProjectUi(): void {
    ensureProjectUiStyles();
}
