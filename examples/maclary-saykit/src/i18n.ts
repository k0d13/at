import { AsyncLocalStorage } from 'node:async_hooks';
import { createCatalogue, createScope } from 'saykit';
import en from './locales/en.js';
import fr from './locales/fr.js';

export const catalogue = createCatalogue({ en, fr });
export const scope = createScope(new AsyncLocalStorage());
export const { say } = scope;
