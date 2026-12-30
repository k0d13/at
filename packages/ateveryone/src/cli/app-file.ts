import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { App } from '#/app/app.js';

/** Module with a named `app` export, including Cloudflare Worker entry points. */
export class AppFile extends null {
  // Returns undefined when the module exports no app
  static async load(path: string) {
    this.#standInForWorkers();
    const { app }: { app?: App } = await import(pathToFileURL(resolve(path)).href);

    // An app from a second copy of ateveryone would fail an instanceof check
    if (!app?.describe || !app.fetchApplication) return;
    return app;
  }

  // Stub Workers-only imports so the CLI can load the app outside Workers. It only needs the
  // exported names and the token in env
  static #standInForWorkers() {
    const classes = [
      'DurableObject',
      'RpcStub',
      'RpcTarget',
      'WorkerEntrypoint',
      'WorkflowEntrypoint',
    ];
    const code = [
      'export const { env } = process;',
      ...classes.map((name) => `export class ${name} {}`),
      'export const connect = undefined, exports = {}, waitUntil = undefined;',
    ].join('');

    const url = `data:text/javascript,${encodeURIComponent(code)}`;
    registerHooks({
      resolve: (specifier, context, next) =>
        specifier.startsWith('cloudflare:')
          ? { url, shortCircuit: true }
          : next(specifier, context),
    });
  }
}
