// Copyright (c) Meta Platforms, Inc. and affiliates.

// Off the startup graph. Only small material/scene shells are built here;
// the worker transfers the reviewed geometry's exact attribute/index buffers.
import { restoreLuminaireMeshes } from './luminaires.js';

export function buildLuminaireMeshes(id, emitter, ceilingY, { budgetMs, signal } = {}) {
  if (typeof Worker !== 'function') return Promise.reject(new Error('worker-unavailable'));
  if (!(budgetMs > 0)) return Promise.reject(new Error('missing-worker-budget'));
  if (signal?.aborted) return Promise.reject(new Error('construction-cancelled'));
  return new Promise((resolve, reject) => {
    const started = performance.now();
    let worker = null, timer = 0, done = false, requestMs = 0;
    const stop = () => {
      clearTimeout(timer); signal?.removeEventListener('abort', abort);
      if (worker) { worker.onmessage = null; worker.onerror = null; worker.onmessageerror = null; worker.terminate(); }
    };
    const fail = (reason) => { if (!done) { done = true; stop(); reject(new Error(reason)); } };
    const abort = () => fail('construction-cancelled');
    try {
      worker = new Worker(new URL('./luminaireworker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => {
        if (done) return;
        if (data?.protocol !== 1) { fail('worker-protocol'); return; }
        if (data.error) { fail(data.error); return; }
        try {
          const t0 = performance.now();
          const built = restoreLuminaireMeshes(id, emitter, data.packet);
          built.workerMs = data.workerMs;
          built.workerWaitMs = t0 - started - requestMs;
          done = true; stop();
          built.mainThreadMs = requestMs + performance.now() - t0;
          resolve(built);
        } catch (error) { fail(error?.message || 'worker-packet-error'); }
      };
      worker.onerror = (event) => { event.preventDefault?.(); fail('worker-load-error'); };
      worker.onmessageerror = () => fail('worker-message-error');
      signal?.addEventListener('abort', abort, { once: true });
      timer = setTimeout(() => fail('worker-timeout'), budgetMs);
      worker.postMessage({ protocol: 1, id, emitter, ceilingY });
      requestMs = performance.now() - started;
    } catch { fail('worker-start-error'); }
  });
}
