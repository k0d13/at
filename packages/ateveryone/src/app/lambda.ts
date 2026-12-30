import type { App } from './app.js';

/** The parts of what a function URL or an HTTP API gives a function that are used. */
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
 * Make what AWS Lambda calls for each request, from an app.
 *
 * It is for a function URL or an HTTP API. Lambda stops once it has a response, so that is only
 * given once everything is done.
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
      // Not even an empty one is allowed for GET
      body: body ? Buffer.from(body, isBase64Encoded ? 'base64' : 'utf8') : null,
    });

    const work: Promise<unknown>[] = [];
    const response = await app.handle(request, {
      waitUntil: (promise) => void work.push(promise.catch(console.error)),
    });
    const text = await response.text();
    // Work can add more work, which this gets to as well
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
