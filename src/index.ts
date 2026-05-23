/**
 * ChurchTools Extension Boilerplate
 *
 * Main exports for the extension library
 */

import { ensureProjectUiStyles } from './ui/project-ui';

ensureProjectUiStyles();

// Core functionality
export { renderExtension, KEY } from './lib/main';

// Types
export type { ExtensionContext, EntryPoint, CleanupFunction } from './types/extension';
export type { ExtensionInstance } from './lib/main';

// Entry point loaders - work in both simple and advanced modes
export {
    loadEntryPoint,
    getAvailableEntryPoints,
    hasEntryPoint,
    registerEntryPoint,
    configureExtension,
} from './lib/loaders';

// Configuration types
export type { ExtensionConfig } from './lib/loaders';
