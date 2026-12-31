import type { IncomingMessage, ServerResponse } from 'node:http';
import type { App } from '#/app/app.js';

/**
 * Creates a Node.js HTTP request listener for `createServer`.
 *
 * @example
 * ```ts
 * createServer(toNodeHandler(app)).listen(3000);
 * ```
 */
export function toNodeHandler(app: Pick<App, 'handle'>) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const chunks: Uint8Array[] = [];
      for await (const chunk of req) chunks.push(chunk);

      const { method, url, headers } = req;
      const request = new Request(new URL(url!, `http://${headers.host ?? 'localhost'}`), {
        method,
        headers: headers as Record<string, string>,
        // GET requests cannot have a body, even an empty one
        body: chunks.length ? new Blob(chunks as BlobPart[]) : null,
      });

      const response = await app.handle(request);

      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
    } catch (error) {
      console.error(error);
      res.writeHead(500).end();
    }
  };
}
