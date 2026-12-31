import type { App } from '#/app/app.js';

/** Lambda request fields used by the function URL and HTTP API adapters. */
export interface LambdaRequest {
  rawPath: string;
  rawQueryString: string;
  headers: Record<string, string | undefined>;
  cookies?: string[];
  body?: string;
  isBase64Encoded: boolean;
  requestContext: { http: { method: string } };
}

/**
 * Creates an AWS Lambda handler for function URLs and HTTP APIs. The handler waits for background
 * work to finish before returning the response.
 *
 * @example
 * ```ts
 * export const handler = toLambdaHandler(app);
 * ```
 */
export function toLambdaHandler(app: Pick<App, 'handle'>) {
  return async (event: LambdaRequest) => {
    const headers = new Headers(event.headers as Record<string, string>);
    if (event.cookies) headers.set('cookie', event.cookies.join('; '));

    const { rawPath, rawQueryString, body, isBase64Encoded } = event;
    const query = rawQueryString && `?${rawQueryString}`;
    const url = `https://${headers.get('host') ?? 'localhost'}${rawPath}${query}`;
    const request = new Request(url, {
      method: event.requestContext.http.method,
      headers,
      // GET requests cannot have a body, even an empty one
      body: body ? Buffer.from(body, isBase64Encoded ? 'base64' : 'utf8') : null,
    });

    const work: Promise<unknown>[] = [];
    const response = await app.handle(request, {
      waitUntil: (promise) => void work.push(promise.catch(console.error)),
    });
    const text = await response.text();
    // Drain the queue until pending work stops adding more work
    for (const promise of work) await promise;

    const cookies = response.headers.getSetCookie();
    response.headers.delete('set-cookie');
    return {
      statusCode: response.status,
      headers: Object.fromEntries(response.headers),
      cookies,
      body: text,
    };
  };
}
