// Generic request state: loading / error / success, retry, and cancellation.
import { type DependencyList, useCallback, useEffect, useState } from 'react';

type RequestState<Data> =
  | { status: 'loading'; data: null; error: null }
  | { status: 'success'; data: Data; error: null }
  | { status: 'error'; data: null; error: Error };

export type UseRequestResult<Data> = RequestState<Data> & { retry: () => void };

const LOADING = { status: 'loading', data: null, error: null } as const;

// A rejection is not always an Error (it can be a string); callers always get an Error.
const toError = (reason: unknown): Error =>
  reason instanceof Error ? reason : new Error(String(reason));

// Same comparison React uses for effect deps: Object.is on each item.
const haveChanged = (previous: DependencyList, next: DependencyList): boolean =>
  previous.length !== next.length || next.some((item, index) => !Object.is(item, previous[index]));

/** `deps` must keep the same length on every render, like the deps of any React hook. */
export function useRequest<Data>(
  request: (signal: AbortSignal) => Promise<Data>,
  deps: DependencyList,
): UseRequestResult<Data> {
  const [state, setState] = useState<RequestState<Data>>(LOADING);
  const [attempt, setAttempt] = useState(0);
  const [seenDeps, setSeenDeps] = useState(deps);

  // New deps mean new inputs: drop the old result now, during render, so no stale frame is shown.
  if (haveChanged(seenDeps, deps)) {
    setSeenDeps(deps);
    setState(LOADING);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    // An async wrapper turns a synchronous throw from `request` into a rejection, so it reaches `error`.
    (async () => request(signal))().then(
      (data) => {
        if (!signal.aborted) setState({ status: 'success', data, error: null });
      },
      (reason: unknown) => {
        if (!signal.aborted) setState({ status: 'error', data: null, error: toError(reason) });
      },
    );

    return () => controller.abort();
    // `deps` is the caller's list of inputs; `request` is left out on purpose, because callers
    // pass a new inline function on every render. `attempt` re-runs the effect on retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const retry = useCallback(() => {
    setState(LOADING);
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, retry };
}
