import "server-only";

/**
 * Next.js memoizes identical GET fetches within one server render, so a read → write → read of
 * the same query (e.g. list tasks, insert, list again) would return the stale first result in
 * production builds. Database reads must never be memoized or cached: give every request its
 * own AbortSignal (opts out of memoization) and `no-store`.
 */
export const noStoreFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store", signal: init?.signal ?? new AbortController().signal });
