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
            .ct-projects-shell, .ct-projects-panel {
                --ct-base-100: #ffffff;
                --ct-base-200: #f3f7fb;
                --ct-base-300: #d8e1ee;
                --ct-base-content: #0b1f3a;
                --ct-primary: #0063ad;
                --ct-primary-content: #ffffff;
                --ct-secondary: #4d7cff;
                --ct-success: #00b050;
                --ct-error: #c42536;
                --ct-muted: #6b7f99;
                --ct-navy: #082350;
                --ct-panel-border: #cfd9e8;
                color: var(--ct-base-content);
                font-family: "Lato", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            }
            .ct-projects-shell .grid, .ct-projects-panel .grid { display: grid; }
            .ct-projects-shell .flex, .ct-projects-panel .flex, .ct-projects-shell .inline-flex, .ct-projects-panel .inline-flex { display: flex; }
            .ct-projects-shell .inline-flex, .ct-projects-panel .inline-flex { display: inline-flex; }
            .ct-projects-shell .flex-wrap, .ct-projects-panel .flex-wrap { flex-wrap: wrap; }
            .ct-projects-shell .items-center, .ct-projects-panel .items-center { align-items: center; }
            .ct-projects-shell .items-start, .ct-projects-panel .items-start { align-items: flex-start; }
            .ct-projects-shell .items-end, .ct-projects-panel .items-end { align-items: flex-end; }
            .ct-projects-shell .justify-between, .ct-projects-panel .justify-between { justify-content: space-between; }
            .ct-projects-shell .justify-end, .ct-projects-panel .justify-end { justify-content: flex-end; }
            .ct-projects-shell .justify-start, .ct-projects-panel .justify-start { justify-content: flex-start; }
            .ct-projects-shell .mx-auto, .ct-projects-panel .mx-auto { margin-left: auto; margin-right: auto; }
            .ct-projects-shell .m-0, .ct-projects-panel .m-0 { margin: 0; }
            .ct-projects-shell .mt-1, .ct-projects-panel .mt-1 { margin-top: .25rem; }
            .ct-projects-shell .mt-2, .ct-projects-panel .mt-2 { margin-top: .5rem; }
            .ct-projects-shell .mt-3, .ct-projects-panel .mt-3 { margin-top: .75rem; }
            .ct-projects-shell .mb-0, .ct-projects-panel .mb-0 { margin-bottom: 0; }
            .ct-projects-shell .mb-1, .ct-projects-panel .mb-1 { margin-bottom: .25rem; }
            .ct-projects-shell .mb-3, .ct-projects-panel .mb-3 { margin-bottom: .75rem; }
            .ct-projects-shell .mb-4, .ct-projects-panel .mb-4 { margin-bottom: 1rem; }
            .ct-projects-shell .mb-5, .ct-projects-panel .mb-5 { margin-bottom: 1.25rem; }
            .ct-projects-shell .mb-6, .ct-projects-panel .mb-6 { margin-bottom: 1.5rem; }
            .ct-projects-shell .mr-1, .ct-projects-panel .mr-1 { margin-right: .25rem; }
            .ct-projects-shell .gap-1\.5, .ct-projects-panel .gap-1\.5 { gap: .375rem; }
            .ct-projects-shell .gap-2, .ct-projects-panel .gap-2 { gap: .5rem; }
            .ct-projects-shell .gap-3, .ct-projects-panel .gap-3 { gap: .75rem; }
            .ct-projects-shell .gap-4, .ct-projects-panel .gap-4 { gap: 1rem; }
            .ct-projects-shell .gap-5, .ct-projects-panel .gap-5 { gap: 1.25rem; }
            .ct-projects-shell .p-1, .ct-projects-panel .p-1 { padding: .25rem; }
            .ct-projects-shell .p-3, .ct-projects-panel .p-3 { padding: .75rem; }
            .ct-projects-shell .p-4, .ct-projects-panel .p-4 { padding: 1rem; }
            .ct-projects-shell .p-5, .ct-projects-panel .p-5 { padding: 1.25rem; }
            .ct-projects-shell .p-6, .ct-projects-panel .p-6 { padding: 1.5rem; }
            .ct-projects-shell .p-8, .ct-projects-panel .p-8 { padding: 2rem; }
            .ct-projects-shell .px-1, .ct-projects-panel .px-1 { padding-left: .25rem; padding-right: .25rem; }
            .ct-projects-shell .px-2, .ct-projects-panel .px-2 { padding-left: .5rem; padding-right: .5rem; }
            .ct-projects-shell .px-3, .ct-projects-panel .px-3 { padding-left: .75rem; padding-right: .75rem; }
            .ct-projects-shell .px-4, .ct-projects-panel .px-4 { padding-left: 1rem; padding-right: 1rem; }
            .ct-projects-shell .py-1\.5, .ct-projects-panel .py-1\.5 { padding-top: .375rem; padding-bottom: .375rem; }
            .ct-projects-shell .py-3, .ct-projects-panel .py-3 { padding-top: .75rem; padding-bottom: .75rem; }
            .ct-projects-shell .py-6, .ct-projects-panel .py-6 { padding-top: 1.5rem; padding-bottom: 1.5rem; }
            .ct-projects-shell .pb-3, .ct-projects-panel .pb-3 { padding-bottom: .75rem; }
            .ct-projects-shell .w-full, .ct-projects-panel .w-full { width: 100%; }
            .ct-projects-shell .max-w-3xl, .ct-projects-panel .max-w-3xl { max-width: 48rem; }
            .ct-projects-shell .max-w-7xl, .ct-projects-panel .max-w-7xl { max-width: 80rem; }
            .ct-projects-shell .max-w-full, .ct-projects-panel .max-w-full { max-width: 100%; }
            .ct-projects-shell .min-h-screen { min-height: 100vh; }
            .ct-projects-shell .min-h-28, .ct-projects-panel .min-h-28 { min-height: 7rem; }
            .ct-projects-shell .min-w-\[220px\], .ct-projects-panel .min-w-\[220px\] { min-width: 220px; }
            .ct-projects-shell .min-w-\[260px\], .ct-projects-panel .min-w-\[260px\] { min-width: 260px; }
            .ct-projects-shell .grid-cols-2, .ct-projects-panel .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .ct-projects-shell .grid-cols-\[minmax\(220px\\2c 1fr\)_auto\], .ct-projects-panel .grid-cols-\[minmax\(220px\\2c 1fr\)_auto\] { grid-template-columns: minmax(220px, 1fr) auto; }
            .ct-projects-shell .grid-cols-\[minmax\(180px\\2c 1fr\)_minmax\(160px\\2c 220px\)_auto\], .ct-projects-panel .grid-cols-\[minmax\(180px\\2c 1fr\)_minmax\(160px\\2c 220px\)_auto\] { grid-template-columns: minmax(180px, 1fr) minmax(160px, 220px) auto; }
            .ct-projects-shell .grid-cols-\[1fr_2fr_auto\], .ct-projects-panel .grid-cols-\[1fr_2fr_auto\] { grid-template-columns: 1fr 2fr auto; }
            .ct-projects-shell .grid-cols-\[1fr_110px_130px_auto_auto\], .ct-projects-panel .grid-cols-\[1fr_110px_130px_auto_auto\] { grid-template-columns: 1fr 110px 130px auto auto; }
            .ct-projects-shell .grid-cols-\[1fr_110px_auto\], .ct-projects-panel .grid-cols-\[1fr_110px_auto\] { grid-template-columns: 1fr 110px auto; }
            .ct-projects-shell .overflow-hidden, .ct-projects-panel .overflow-hidden { overflow: hidden; }
            .ct-projects-shell .overflow-x-auto, .ct-projects-panel .overflow-x-auto { overflow-x: auto; }
            .ct-projects-shell .whitespace-pre-wrap, .ct-projects-panel .whitespace-pre-wrap { white-space: pre-wrap; }
            .ct-projects-shell .cursor-pointer, .ct-projects-panel .cursor-pointer { cursor: pointer; }
            .ct-projects-shell .rounded, .ct-projects-panel .rounded { border-radius: .25rem; }
            .ct-projects-shell .rounded-lg, .ct-projects-panel .rounded-lg { border-radius: .5rem; }
            .ct-projects-shell .rounded-box, .ct-projects-panel .rounded-box { border-radius: .75rem; }
            .ct-projects-shell .rounded-3xl, .ct-projects-panel .rounded-3xl { border-radius: 1.5rem; }
            .ct-projects-shell .border, .ct-projects-panel .border { border: 1px solid var(--ct-base-300); }
            .ct-projects-shell .border-0, .ct-projects-panel .border-0 { border: 0; }
            .ct-projects-shell .border-dashed, .ct-projects-panel .border-dashed { border-style: dashed; }
            .ct-projects-shell .bg-base-100, .ct-projects-panel .bg-base-100, .ct-projects-shell .bg-white, .ct-projects-panel .bg-white { background: var(--ct-base-100); }
            .ct-projects-shell .bg-base-200, .ct-projects-panel .bg-base-200, .ct-projects-shell .bg-slate-50, .ct-projects-panel .bg-slate-50 { background: var(--ct-base-200); }
            .ct-projects-shell .bg-slate-100, .ct-projects-panel .bg-slate-100 { background: #f1f5f9; }
            .ct-projects-shell .bg-gradient-to-br, .ct-projects-panel .bg-gradient-to-br { background-image: linear-gradient(to bottom right, rgba(29,78,216,.10), var(--ct-base-100), rgba(219,39,119,.10)); }
            .ct-projects-shell .shadow-sm, .ct-projects-panel .shadow-sm { box-shadow: 0 1px 2px rgba(15,23,42,.08); }
            .ct-projects-shell .shadow-xl, .ct-projects-panel .shadow-xl { box-shadow: 0 20px 25px -5px rgba(15,23,42,.12), 0 8px 10px -6px rgba(15,23,42,.12); }
            .ct-projects-shell .shadow-2xl, .ct-projects-panel .shadow-2xl { box-shadow: 0 25px 50px -12px rgba(15,23,42,.25); }
            .ct-projects-shell .text-xs, .ct-projects-panel .text-xs { font-size: .75rem; line-height: 1rem; }
            .ct-projects-shell .text-sm, .ct-projects-panel .text-sm { font-size: .875rem; line-height: 1.25rem; }
            .ct-projects-shell .text-base, .ct-projects-panel .text-base { font-size: 1rem; line-height: 1.5rem; }
            .ct-projects-shell .text-lg, .ct-projects-panel .text-lg { font-size: 1.125rem; line-height: 1.75rem; }
            .ct-projects-shell .text-xl, .ct-projects-panel .text-xl { font-size: 1.25rem; line-height: 1.75rem; }
            .ct-projects-shell .text-3xl, .ct-projects-panel .text-3xl { font-size: 1.875rem; line-height: 2.25rem; }
            .ct-projects-shell .font-normal, .ct-projects-panel .font-normal { font-weight: 400; }
            .ct-projects-shell .font-medium, .ct-projects-panel .font-medium { font-weight: 500; }
            .ct-projects-shell .font-semibold, .ct-projects-panel .font-semibold { font-weight: 600; }
            .ct-projects-shell .font-bold, .ct-projects-panel .font-bold { font-weight: 700; }
            .ct-projects-shell .uppercase, .ct-projects-panel .uppercase { text-transform: uppercase; }
            .ct-projects-shell .tracking-\[0\.18em\], .ct-projects-panel .tracking-\[0\.18em\] { letter-spacing: .18em; }
            .ct-projects-shell .text-center, .ct-projects-panel .text-center { text-align: center; }
            .ct-projects-shell .text-base-content, .ct-projects-panel .text-base-content, .ct-projects-shell .text-slate-950, .ct-projects-panel .text-slate-950 { color: var(--ct-base-content); }
            .ct-projects-shell .text-base-content\/55, .ct-projects-panel .text-base-content\/55, .ct-projects-shell .text-slate-500, .ct-projects-panel .text-slate-500 { color: #64748b; }
            .ct-projects-shell .text-base-content\/60, .ct-projects-panel .text-base-content\/60, .ct-projects-shell .text-slate-600, .ct-projects-panel .text-slate-600 { color: #475569; }
            .ct-projects-shell .text-base-content\/65, .ct-projects-panel .text-base-content\/65, .ct-projects-shell .text-base-content\/75, .ct-projects-panel .text-base-content\/75, .ct-projects-shell .text-slate-700, .ct-projects-panel .text-slate-700 { color: #334155; }
            .ct-projects-shell .text-blue-600, .ct-projects-panel .text-blue-600 { color: #2563eb; }
            .ct-projects-shell .text-green-700, .ct-projects-panel .text-green-700 { color: #15803d; }
            .ct-projects-shell .text-white, .ct-projects-panel .text-white { color: #fff; }
            .ct-projects-shell .card, .ct-projects-panel .card { border-radius: .75rem; background: var(--ct-base-100); }
            .ct-projects-shell .card-body, .ct-projects-panel .card-body { display: flex; flex-direction: column; gap: .75rem; padding: 1.25rem; }
            .ct-projects-shell .hero-content, .ct-projects-panel .hero-content { display: flex; align-items: center; }
            .ct-projects-shell .btn, .ct-projects-panel .btn { display: inline-flex; min-height: 2.5rem; align-items: center; justify-content: center; gap: .375rem; border-radius: .5rem; border: 1px solid var(--ct-base-300); padding: .5rem 1rem; font-weight: 600; background: var(--ct-base-100); color: var(--ct-base-content); cursor: pointer; text-decoration: none; }
            .ct-projects-shell .btn-primary, .ct-projects-panel .btn-primary { border-color: var(--ct-primary); background: var(--ct-primary); color: var(--ct-primary-content); }
            .ct-projects-shell .btn-error, .ct-projects-panel .btn-error { border-color: var(--ct-error); color: var(--ct-error); }
            .ct-projects-shell .btn-neutral, .ct-projects-panel .btn-neutral { border-color: #94a3b8; color: #0f172a; }
            .ct-projects-shell .input, .ct-projects-panel .input, .ct-projects-shell .select, .ct-projects-panel .select, .ct-projects-shell .textarea, .ct-projects-panel .textarea { min-height: 2.5rem; width: 100%; border: 1px solid var(--ct-base-300); border-radius: .5rem; background: var(--ct-base-100); padding: .5rem .75rem; color: var(--ct-base-content); }
            .ct-projects-shell .textarea, .ct-projects-panel .textarea { min-height: 7rem; }
            .ct-projects-shell .join, .ct-projects-panel .join { display: inline-flex; align-items: stretch; }
            .ct-projects-shell .join-item:first-child, .ct-projects-panel .join-item:first-child { border-top-right-radius: 0; border-bottom-right-radius: 0; }
            .ct-projects-shell .join-item:last-child, .ct-projects-panel .join-item:last-child { border-top-left-radius: 0; border-bottom-left-radius: 0; }
            .ct-projects-shell .badge, .ct-projects-panel .badge { display: inline-flex; align-items: center; justify-content: center; min-height: 1.25rem; border-radius: 999px; border: 1px solid var(--ct-base-300); padding: .125rem .5rem; font-size: .75rem; font-weight: 700; }
            .ct-projects-shell .badge-primary, .ct-projects-panel .badge-primary { border-color: var(--ct-primary); color: var(--ct-primary); }
            .ct-projects-shell .badge-neutral, .ct-projects-panel .badge-neutral { border-color: #334155; color: #334155; }
            .ct-projects-shell .badge-info, .ct-projects-panel .badge-info { border-color: #0284c7; color: #0284c7; }
            .ct-projects-shell .badge-ghost, .ct-projects-panel .badge-ghost { background: #f1f5f9; color: #475569; }
            .ct-projects-shell .stats, .ct-projects-panel .stats { display: grid; grid-template-columns: 1fr; }
            .ct-projects-shell .stat, .ct-projects-panel .stat { padding: .75rem 1rem; }
            .ct-projects-shell .stat-title, .ct-projects-panel .stat-title { color: #64748b; font-size: .875rem; }
            .ct-projects-shell .stat-value, .ct-projects-panel .stat-value { font-size: 1.875rem; line-height: 2.25rem; font-weight: 800; }
            .ct-projects-shell .text-primary, .ct-projects-panel .text-primary { color: var(--ct-primary); }
            .ct-projects-shell .text-secondary, .ct-projects-panel .text-secondary { color: var(--ct-secondary); }
            .ct-projects-shell .text-success, .ct-projects-panel .text-success { color: var(--ct-success); }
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
            .ct-app-frame {
                min-height: 100vh;
                display: grid;
                grid-template-rows: 3.55rem 1fr;
                background: var(--ct-base-200);
            }
            .ct-module-tabs {
                display: flex;
                align-items: stretch;
                gap: 0;
                padding: 0 1.35rem;
                border-bottom: 1px solid var(--ct-panel-border);
                background: #fff;
                box-shadow: 0 1px 2px rgba(8,35,80,.04);
            }
            .ct-module-tab {
                display: inline-flex;
                align-items: center;
                gap: .5rem;
                min-height: 3.55rem;
                padding: 0 .95rem;
                border-bottom: 3px solid transparent;
                color: #30445f;
                font-size: 1rem;
                font-weight: 800;
            }
            .ct-module-tab.is-active { border-bottom-color: #1268fb; color: #001b3f; }
            .ct-module-icon, .ct-content-heading-icon {
                display: inline-grid;
                place-items: center;
                width: 1.55rem;
                height: 1.55rem;
                border-radius: .38rem;
                background: linear-gradient(135deg,#dbeafe,#eff6ff);
                color: #1268fb;
                box-shadow: inset 0 0 0 1px #c8ddff;
            }
            .ct-module-icon svg, .ct-content-heading-icon svg { width: .95rem; height: .95rem; fill: currentColor; }
            .ct-module-icon i, .ct-content-heading-icon i { font-size: .95rem; line-height: 1; }
            .ct-content-heading-icon i { font-size: 1.15rem; }
            .ct-module-divider { width: 1px; height: 1.45rem; align-self: center; background: var(--ct-panel-border); }
            .ct-module-body {
                min-height: 0;
                display: grid;
                grid-template-columns: 16.5rem minmax(0, 1fr);
            }
            .ct-sidebar {
                border-right: 1px solid var(--ct-panel-border);
                background: #fff;
                padding: 1rem .65rem;
                overflow: auto;
            }
            .ct-sidebar-section { margin-bottom: 1.35rem; }
            .ct-sidebar-title { margin: 0 0 .5rem; padding: 0 .65rem; color: #001b3f; font-size: .78rem; font-weight: 900; }
            .ct-sidebar-item {
                display: flex;
                align-items: center;
                gap: .55rem;
                width: 100%;
                min-height: 2.25rem;
                border-radius: .45rem;
                padding: .45rem .65rem;
                color: #0b1f3a;
                font-size: .88rem;
                text-decoration: none;
            }
            .ct-sidebar-item-icon {
                display: inline-grid;
                place-items: center;
                width: 1rem;
                min-width: 1rem;
                color: #1268fb;
            }
            .ct-sidebar-item-icon svg { width: .95rem; height: .95rem; fill: currentColor; }
            .ct-sidebar-item-icon i { font-size: .95rem; line-height: 1; }
            .ct-sidebar-item.is-active { background: #dbeafe; color: #003f8f; font-weight: 800; }
            .ct-content {
                min-width: 0;
                min-height: 0;
                display: grid;
                grid-template-rows: auto auto 1fr;
                gap: .65rem;
                padding: 1rem 1.5rem 1rem;
                overflow: hidden;
            }
            .ct-content-heading {
                min-height: 2.35rem;
                display: grid;
                grid-template-columns: auto 1fr auto;
                align-items: center;
                gap: .8rem;
            }
            .ct-content-heading-icon { width: 2.25rem; height: 2.25rem; border-radius: .5rem; }
            .ct-content-heading-icon svg { width: 1.2rem; height: 1.2rem; }
            .ct-content-heading h1 { margin: 0; color: #001b3f; font-size: 1.35rem; font-weight: 900; letter-spacing: -.02em; }
            .ct-content-heading p { margin: 0; color: #6b7f99; font-size: .84rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .ct-board-toolbar {
                display: grid;
                grid-template-columns: minmax(160px, 220px) minmax(280px, 1fr) auto;
                gap: .65rem;
                align-items: center;
            }
            .ct-board-select {
                height: 2.55rem;
                border: 1px solid #b8c5d8;
                border-radius: .25rem;
                background: #fff;
                color: #0b1f3a;
                padding: .45rem .7rem;
                font-size: .86rem;
            }
            .ct-search-create {
                position: relative;
                display: grid;
                grid-template-columns: 1fr auto;
            }
            .ct-search-create::before {
                content: '';
                position: absolute;
                left: .8rem;
                top: 50%;
                width: .95rem;
                height: .95rem;
                transform: translateY(-50%);
                border: 2px solid #30445f;
                border-radius: 999px;
                opacity: .85;
            }
            .ct-search-create::after {
                content: '';
                position: absolute;
                left: 1.55rem;
                top: 1.55rem;
                width: .45rem;
                height: 2px;
                transform: rotate(45deg);
                background: #30445f;
                opacity: .85;
            }
            .ct-search-create input {
                height: 2.55rem;
                border: 1px solid #b8c5d8;
                border-right: 0;
                border-radius: .25rem 0 0 .25rem;
                background: #fff;
                color: #0b1f3a;
                padding: .5rem .8rem .5rem 2.35rem;
                font-size: .86rem;
                box-shadow: inset 0 1px 2px rgba(8,35,80,.05);
            }
            .ct-search-create button, .ct-board-tools button, .ct-column-meta button, .ct-collapse {
                height: 2.55rem;
                border: 1px solid #b8c5d8;
                background: #fff;
                color: #30445f;
                cursor: pointer;
            }
            .ct-icon { width: 1rem; min-width: 1rem; display: inline-block; vertical-align: -.08em; font-size: .95rem; line-height: 1; text-align: center; }
            .ct-search-create button { min-width: 2.55rem; border-radius: 0 .25rem .25rem 0; background: #00b050; color: #fff; font-weight: 800; }
            .ct-board-tools { display: inline-flex; align-items: center; gap: .45rem; color: #6b7f99; font-size: .82rem; white-space: nowrap; }
            .ct-board-tools span { padding-inline: .2rem; }
            .ct-board-tools button { width: 2.25rem; border-radius: 999px; }
            .ct-board {
                min-height: 0;
                display: grid;
                gap: 1rem;
                overflow: auto;
                align-items: stretch;
                justify-content: start;
            }
            .ct-column {
                width: 20rem;
                min-width: 20rem;
                min-height: 100%;
                border: 1px solid #d8e1ee;
                border-radius: .32rem;
                background: #e8edf4;
                overflow: hidden;
                box-shadow: 0 1px 2px rgba(8,35,80,.06);
            }
            .ct-column::before { content: ''; display: block; height: 3px; background: var(--ct-column-color, #89888d); }
            .ct-column-header {
                min-height: 2.35rem;
                display: grid;
                grid-template-columns: auto 1fr auto;
                align-items: center;
                gap: .35rem;
                padding: .35rem .45rem;
                color: #535158;
            }
            .ct-collapse { width: 1.6rem; height: 1.6rem; border: 0; background: transparent; }
            .ct-column-title { margin: 0; color: #0b1f3a; font-size: .84rem; font-weight: 800; line-height: 1.2; }
            .ct-column-meta { display: inline-flex; align-items: center; justify-content: flex-end; gap: .3rem; color: #6b7f99; font-size: .78rem; }
            .ct-column-meta button { width: 1.65rem; height: 1.65rem; border-radius: .2rem; padding: 0; opacity: 1; transition: background 120ms ease; }
            .ct-column-cards { display: grid; align-content: start; gap: .55rem; padding: .45rem; }
            .ct-empty-drop, .ct-column-add { width: 100%; border: 1px dashed transparent; border-radius: .25rem; background: transparent; padding: .55rem; color: #73717a; font-size: .82rem; text-align: left; cursor: pointer; opacity: 0; transition: opacity 120ms ease, border-color 120ms ease, background 120ms ease; }
            .ct-empty-drop { opacity: .75; text-align: center; background: rgba(255,255,255,.35); }
            .ct-column-add:hover, .ct-empty-drop:hover { border-color: #b9b9c3; background: rgba(255,255,255,.62); color: #333238; }
            .ct-column:hover .ct-column-add, .ct-column:focus-within .ct-column-add { opacity: 1; }
            .ct-task-card {
                position: relative;
                border: 1px solid #ccd7e6;
                border-radius: .32rem;
                background: #fff;
                box-shadow: 0 1px 2px rgba(8,35,80,.08);
                overflow: hidden;
                cursor: pointer;
            }
            .ct-task-card:hover, .ct-task-card:focus-within { border-color: #9fb4d0; box-shadow: 0 2px 5px rgba(8,35,80,.14); }
            .ct-task-main { display: grid; gap: .5rem; padding: .75rem .8rem .65rem; }
            .ct-task-header { display: flex; gap: .6rem; align-items: flex-start; justify-content: space-between; }
            .ct-task-title { margin: 0; color: #001b3f; font-size: .9rem; font-weight: 800; line-height: 1.25; }
            .ct-task-description { margin: 0; color: #30445f; font-size: .79rem; line-height: 1.35; white-space: pre-wrap; }
            .ct-task-meta { display: flex; flex-wrap: wrap; gap: .35rem; align-items: center; color: #6b7f99; font-size: .76rem; }
            .ct-card-ref { color: #6b7f99; font-weight: 600; }
            .ct-label, .ct-pill {
                display: inline-flex;
                align-items: center;
                min-height: 1.05rem;
                border-radius: .55rem;
                padding: .05rem .38rem;
                font-size: .68rem;
                font-weight: 700;
            }
            .ct-label { background: color-mix(in srgb, var(--ct-label-color, #1f75cb) 18%, white); border: 1px solid var(--ct-label-color, #1f75cb); color: #333238; }
            .ct-pill { color: #626168; background: transparent; padding-inline: .1rem; }
            .ct-avatar { margin-left: auto; display: inline-flex; width: 1.35rem; height: 1.35rem; align-items: center; justify-content: center; border-radius: 999px; background: #d9f0de; color: #24663b; font-size: .65rem; font-weight: 800; }
            .ct-card-hover-actions {
                display: inline-flex;
                gap: .2rem;
                opacity: 0;
                transition: opacity 120ms ease;
            }
            .ct-task-card:hover .ct-card-hover-actions, .ct-task-card:focus-within .ct-card-hover-actions { opacity: 1; }
            .ct-card-hover-actions button, .ct-move-actions button {
                display: inline-grid;
                place-items: center;
                width: 1.65rem;
                height: 1.65rem;
                border: 0;
                border-radius: .25rem;
                background: rgba(255,255,255,.9);
                color: #626168;
                cursor: pointer;
            }
            .ct-card-hover-actions button:hover, .ct-move-actions button:hover { color: #1f75cb; background: #eef5ff; }
            .ct-card-hover-actions button[data-action="archive"]:hover { color: #b91c1c; background: #fef2f2; }
            .ct-move-actions {
                position: absolute;
                right: .45rem;
                bottom: .4rem;
                display: inline-flex;
                gap: .2rem;
                opacity: 0;
                transition: opacity 120ms ease;
            }
            .ct-task-card:hover .ct-move-actions, .ct-task-card:focus-within .ct-move-actions { opacity: 1; }
            .ct-move-actions button { width: 1.45rem; height: 1.45rem; background: rgba(248,250,252,.96); box-shadow: inset 0 0 0 1px #e2e8f0; }
            .ct-move-actions button:disabled { display: none; }

            /* ChurchTools Gruppen reference: compact white chrome, rounded-sm controls, c-card-like surfaces. */
            .ct-app-frame {
                grid-template-rows: 3.5rem 1fr;
                background: #f1f5f9;
            }
            .ct-module-tabs {
                min-height: 3.5rem;
                padding: .25rem 1.5rem;
                border-bottom: 1px solid #e2e8f0;
                background: #ffffff;
                box-shadow: 0 1px 2px rgba(15, 23, 42, .04);
            }
            .ct-module-tab {
                min-height: 2.5rem;
                align-self: center;
                border-bottom: 0;
                border-radius: .25rem;
                padding: 0 .75rem;
                color: #475569;
                font-size: .94rem;
                font-weight: 800;
            }
            .ct-module-tab:hover { background: #f1f5f9; }
            .ct-module-tab.is-active { border-bottom-color: transparent; color: #0f172a; }
            .ct-module-icon {
                width: 1.5rem;
                height: 1.5rem;
                border-radius: 0;
                background: transparent;
                color: #94a3b8;
                box-shadow: none;
            }
            .ct-content-heading-icon {
                border-radius: 999px;
                background: #dbeafe;
                color: #0063ad;
                box-shadow: none;
            }
            .ct-module-body { grid-template-columns: 263px minmax(0, 1fr); }
            .ct-sidebar {
                border-right: 1px solid #e2e8f0;
                background: #ffffff;
                padding: .75rem .5rem;
            }
            .ct-sidebar-section::before {
                content: 'Projektmanagement';
                display: block;
                padding: .25rem .75rem .5rem;
                color: #64748b;
                font-size: .75rem;
                font-weight: 700;
            }
            .ct-sidebar-item {
                min-height: 2.25rem;
                border-radius: .5rem;
                padding: .45rem .75rem;
                color: #0f172a;
                font-size: .88rem;
                transition: background 120ms ease, color 120ms ease;
            }
            .ct-sidebar-item:hover { background: #f1f5f9; }
            .ct-sidebar-item.is-active {
                background: #dbeafe;
                color: #003f8f;
                font-weight: 800;
            }
            .ct-content {
                gap: 1rem;
                padding: 1rem 1.5rem 1.5rem;
                background: #f8fafc;
            }
            .ct-content-heading {
                min-height: 3.75rem;
                grid-template-columns: auto minmax(0, 1fr);
                gap: .75rem;
                padding: .5rem .25rem;
            }
            .ct-content-heading-icon { width: 2.5rem; height: 2.5rem; }
            .ct-content-heading h1 { color: #0f172a; font-size: 1.75rem; font-weight: 900; }
            .ct-content-heading p { grid-column: 2; color: #64748b; font-size: .9rem; }
            .ct-board-toolbar {
                border: 1px solid #e2e8f0;
                border-radius: .5rem;
                background: #ffffff;
                padding: .5rem;
            }
            .ct-board-select,
            .ct-search-create input,
            .ct-search-create button,
            .ct-board-tools button,
            .ct-column-meta button,
            .ct-collapse {
                border-color: #e2e8f0;
                border-radius: .25rem;
            }
            .ct-board-select {
                height: 2.25rem;
                border: 0;
                background: #ffffff;
                color: #0f172a;
                font-size: .875rem;
                font-weight: 700;
            }
            .ct-search-create {
                min-height: 2.25rem;
                align-items: center;
                border: 1px solid #e2e8f0;
                border-radius: .25rem;
                background: #ffffff;
            }
            .ct-search-create::before {
                left: .75rem;
                width: .85rem;
                height: .85rem;
                border-color: #94a3b8;
            }
            .ct-search-create::after {
                left: 1.42rem;
                top: 1.37rem;
                width: .38rem;
                background: #94a3b8;
            }
            .ct-search-create input {
                height: 1.75rem;
                border: 0;
                border-radius: .25rem 0 0 .25rem;
                background: #ffffff;
                color: #0f172a;
                padding: .25rem .5rem .25rem 2.25rem;
                font-size: 1rem;
            }
            .ct-search-create button {
                height: 1.75rem;
                min-width: 1.75rem;
                margin-right: .25rem;
                border: 0;
                border-radius: .25rem;
                background: transparent;
                color: #64748b;
            }
            .ct-search-create button:hover { background: #f1f5f9; color: #0063ad; }
            .ct-board-tools button {
                width: 2rem;
                height: 2rem;
                border: 0;
                background: transparent;
                color: #64748b;
            }
            .ct-board-tools button:hover { background: #f1f5f9; color: #0063ad; }
            .ct-board { gap: .75rem; padding-bottom: .35rem; }
            .ct-column {
                border-color: #e2e8f0;
                border-radius: .5rem;
                background: #eef2f7;
                box-shadow: none;
            }
            .ct-column::before { height: .2rem; }
            .ct-column-header { padding: .5rem .55rem; }
            .ct-column-title { font-size: .88rem; color: #0f172a; }
            .ct-task-card {
                border-color: #e2e8f0;
                border-radius: .25rem;
                box-shadow: 0 1px 2px rgba(15, 23, 42, .06);
            }
            .ct-task-card:hover, .ct-task-card:focus-within {
                border-color: #94a3b8;
                background: #f8fafc;
                box-shadow: 0 2px 4px rgba(15, 23, 42, .08);
            }
            .ct-task-title { color: #0f172a; font-size: .9rem; }
            .ct-task-description, .ct-task-meta, .ct-card-ref { color: #64748b; }
            .ct-label {
                border-radius: .375rem;
                background: color-mix(in srgb, var(--ct-label-color, #0063ad) 10%, white);
                color: #475569;
            }
            .card.border, .ct-projects-panel .card.border {
                border-color: #e2e8f0;
                border-radius: .5rem;
                box-shadow: 0 1px 2px rgba(15, 23, 42, .05);
            }
            @media (max-width: 900px) {
                .ct-module-body { grid-template-columns: 1fr; }
                .ct-sidebar { display: none; }
                .ct-content { padding: 1rem; }
            }
            @media (max-width: 760px) {
                .ct-module-tabs { padding: 0 1rem; }
                .ct-board-toolbar { grid-template-columns: 1fr; }
                .ct-board-tools { justify-content: flex-start; flex-wrap: wrap; }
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
        <main data-theme="light" class="ct-projects-shell min-h-screen bg-base-200 text-base-content">
            <div class="ct-app-frame">
                <nav class="ct-module-tabs" aria-label="Projektbereiche">
                    <div class="ct-module-tab is-active"><span class="ct-module-icon" aria-hidden="true"><i class="fas fa-table-columns"></i></span>Projekte</div>
                </nav>
                <div class="ct-module-body">
                    <aside class="ct-sidebar" aria-label="Projekt-Navigation">
                        <section class="ct-sidebar-section">
                            <div class="ct-sidebar-item is-active" aria-current="page"><span class="ct-sidebar-item-icon" aria-hidden="true"><i class="fas fa-table-columns"></i></span>Board</div>
                        </section>
                    </aside>
                    <section class="ct-content" aria-label="${escapeHtml(title)}">
                        <header class="ct-content-heading">
                            <span class="ct-content-heading-icon" aria-hidden="true"><i class="fas fa-table-columns"></i></span>
                            <h1>${escapeHtml(title)}</h1>
                            <p>${escapeHtml(description)}</p>
                        </header>
                        ${content}
                    </section>
                </div>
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
