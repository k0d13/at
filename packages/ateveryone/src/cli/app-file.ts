import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { App } from '#/app/app.js';

/** A file that exports an app by that name, which may be made for Workers. */
export class AppFile {
  readonly #path: string;

  constructor(path: string) {
    this.#path = path;
  }

  // Undefined if it exports no app
  async load() {
    this.#standInForWorkers();
    const { app }: { app?: App } = await import(pathToFileURL(resolve(this.#path)).href);

    // Not instanceof, as the app can come from another copy of ateveryone
    if (!app?.describe || !app.fetchApplication) return;
    return app;
  }

  // These only exist inside Workers, so an app that imports one would not load. Nothing in it is
  // run here, so it only needs the names to be there, and env for the token
  #standInForWorkers() {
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
