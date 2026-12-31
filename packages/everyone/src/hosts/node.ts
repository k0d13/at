import type { IncomingMessage, ServerResponse } from 'node:http';
import type { App } from '#/app/app.js';

// Read before the signature is checked, so anyone can send a body. Relayed servers can take several
// megabytes, while Discord's own requests are far smaller
const maxBodySize = 10 * 1024 * 1024;

/**
 * Creates a Node.js HTTP request listener for `createServer`. Requests over 10 MB receive HTTP 413.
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
      let size = 0;
      // Stopping early would otherwise close the socket before the response is sent
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > maxBodySize) {
          res.writeHead(413, { connection: 'close' }).end();
          return;
        }
        chunks.push(chunk);
      }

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
