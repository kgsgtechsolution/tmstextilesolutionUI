import type { FactoryDataSource, FactoryHistory, FactorySnapshot, LoomHistory, LoomInfo, LoomLive } from './types';

/**
 * Adapter for real Warpline Nodes / edge gateway.
 *
 * Expected protocol (see README → "Connecting real looms"):
 *   GET  {apiBase}/looms                     -> LoomInfo[]
 *   GET  {apiBase}/looms/{id}/history        -> LoomHistory
 *   GET  {apiBase}/factory/history           -> FactoryHistory
 *   WS   {wsUrl}  messages:
 *        { "type": "snapshot", "data": FactorySnapshot }
 *        { "type": "patch", "ts": number, "looms": Partial<LoomLive> & { id: string }[] }
 *
 * Nothing in the UI changes when you switch from the simulator to this source:
 * set NEXT_PUBLIC_DATA_SOURCE=live, NEXT_PUBLIC_API_BASE and NEXT_PUBLIC_WS_URL.
 */
export async function createLiveSource(opts: { apiBase: string; wsUrl: string }): Promise<FactoryDataSource> {
  const looms: LoomInfo[] = await fetch(`${opts.apiBase}/looms`).then((r) => {
    if (!r.ok) throw new Error(`Loom register request failed: ${r.status}`);
    return r.json();
  });
  let latest: FactorySnapshot | null = null;
  const listeners = new Set<(s: FactorySnapshot) => void>();
  let ws: WebSocket | null = null;
  let retry = 0;

  const connect = () => {
    ws = new WebSocket(opts.wsUrl);
    ws.onopen = () => (retry = 0);
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data as string);
      if (msg.type === 'snapshot') latest = msg.data as FactorySnapshot;
      else if (msg.type === 'patch' && latest) {
        const next = { ...latest, ts: msg.ts, looms: { ...latest.looms } };
        for (const p of msg.looms as (Partial<LoomLive> & { id: string })[]) {
          next.looms[p.id] = { ...next.looms[p.id], ...p };
        }
        latest = next;
      }
      if (latest) listeners.forEach((l) => l(latest!));
    };
    ws.onclose = () => {
      if (!listeners.size) return;
      retry = Math.min(retry + 1, 6);
      setTimeout(connect, 500 * 2 ** retry);
    };
  };

  return {
    kind: 'live',
    label: 'Live plant feed',
    getLooms: () => looms,
    subscribe(listener) {
      listeners.add(listener);
      if (latest) listener(latest);
      if (!ws) connect();
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          ws?.close();
          ws = null;
        }
      };
    },
    getLoomHistory: (id) => fetch(`${opts.apiBase}/looms/${encodeURIComponent(id)}/history`).then((r) => r.json() as Promise<LoomHistory>),
    getFactoryHistory: () => fetch(`${opts.apiBase}/factory/history`).then((r) => r.json() as Promise<FactoryHistory>),
  };
}
