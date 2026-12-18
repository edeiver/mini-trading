import { describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useRequest } from './useRequest';

// A promise the test settles by hand, so it controls the order in which requests finish.
function deferred<Value>() {
  let resolve!: (value: Value) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<Value>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

describe('useRequest', () => {
  it('starts loading, then returns the data', async () => {
    const pending = deferred<string>();
    const { result } = await renderHook(() => useRequest(() => pending.promise, []));
    expect(result.current).toMatchObject({ status: 'loading', data: null, error: null });

    await act(async () => pending.resolve('stocks'));
    expect(result.current).toMatchObject({ status: 'success', data: 'stocks', error: null });
  });

  it('returns the error when the request rejects', async () => {
    const failure = new Error('boom');
    const { result } = await renderHook(() => useRequest(() => Promise.reject(failure), []));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current).toMatchObject({ data: null, error: failure });
  });

  it('wraps a rejection that is not an Error', async () => {
    const { result } = await renderHook(() => useRequest(() => Promise.reject('plain text'), []));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toEqual(new Error('plain text'));
  });

  it('retry goes back to loading and runs the request again', async () => {
    const secondTry = deferred<string>();
    const request = jest
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('first try fails'))
      .mockReturnValueOnce(secondTry.promise);
    const { result } = await renderHook(() => useRequest(request, []));
    await waitFor(() => expect(result.current.status).toBe('error'));

    await act(async () => result.current.retry());
    expect(result.current).toMatchObject({ status: 'loading', data: null, error: null });

    await act(async () => secondTry.resolve('second try works'));
    expect(result.current).toMatchObject({ status: 'success', data: 'second try works' });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('does not update state after unmount and aborts the request', async () => {
    const pending = deferred<string>();
    let receivedSignal: AbortSignal | undefined;
    const { result, unmount } = await renderHook(() =>
      useRequest((signal) => {
        receivedSignal = signal;
        return pending.promise;
      }, []),
    );

    await unmount();
    expect(receivedSignal?.aborted).toBe(true);
    await act(async () => pending.resolve('too late'));

    expect(result.current.status).toBe('loading');
  });

  it('turns a synchronous throw from the request into the error state', async () => {
    const failure = new Error('thrown before any promise');
    const { result } = await renderHook(() =>
      useRequest(() => {
        throw failure;
      }, []),
    );
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe(failure);
  });

  it('retry while a request is in flight ignores the first request, even if it fails late', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const queue = [first, second];
    const { result } = await renderHook(() => useRequest(() => queue.shift()?.promise ?? Promise.reject(new Error('empty')), []));

    await act(async () => result.current.retry());
    await act(async () => first.reject(new Error('aborted late')));
    expect(result.current).toMatchObject({ status: 'loading', error: null });

    await act(async () => second.resolve('retried'));
    expect(result.current).toMatchObject({ status: 'success', data: 'retried' });
  });

  it('on deps change: aborts the old request, clears data and ignores the stale answer', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const answers = new Map([
      ['AAPL', first],
      ['TSLA', second],
    ]);
    const signals: AbortSignal[] = [];
    const { result, rerender } = await renderHook(
      ({ symbol }: { symbol: string }) =>
        useRequest((signal) => {
          signals.push(signal);
          return answers.get(symbol)?.promise ?? Promise.reject(new Error('unknown'));
        }, [symbol]),
      { initialProps: { symbol: 'AAPL' } },
    );
    await act(async () => first.resolve('apple data'));
    expect(result.current.data).toBe('apple data');

    await rerender({ symbol: 'TSLA' });
    expect(signals[0].aborted).toBe(true);
    expect(result.current).toMatchObject({ status: 'loading', data: null });

    await act(async () => second.resolve('tesla data'));
    expect(result.current.data).toBe('tesla data');
  });

  it('ignores an old answer that arrives after the newer request started', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const queue = [first, second];
    const { result, rerender } = await renderHook(
      ({ symbol }: { symbol: string }) =>
        useRequest(() => queue.shift()?.promise ?? Promise.reject(new Error('empty')), [symbol]),
      { initialProps: { symbol: 'AAPL' } },
    );
    await rerender({ symbol: 'TSLA' });

    await act(async () => first.resolve('stale'));
    expect(result.current).toMatchObject({ status: 'loading', data: null });
    await act(async () => second.resolve('fresh'));
    expect(result.current.data).toBe('fresh');
  });
});
