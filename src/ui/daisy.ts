import daisyStyles from './daisy.css?inline';

const STYLE_ELEMENT_ID = 'ct-projects-daisy-styles';

export function ensureDaisyStyles(): void {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ELEMENT_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ELEMENT_ID;
    style.textContent = daisyStyles;
    document.head.appendChild(style);
}

export function mountDaisy(): void {
    ensureDaisyStyles();
}
