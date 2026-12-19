'use client';
import { useEffect, useState } from 'react';
import { useFactory } from './store';
import type { FactoryHistory, LoomHistory } from './data/types';

export function useFactoryHistory() {
  const source = useFactory((s) => s.source);
  const [h, setH] = useState<FactoryHistory | null>(null);
  useEffect(() => {
    if (!source) return;
    let alive = true;
    const load = () => source.getFactoryHistory().then((x) => alive && setH(x));
    load();
    const id = setInterval(load, 5 * 60_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [source]);
  return h;
}

export function useLoomHistory(id: string) {
  const source = useFactory((s) => s.source);
  const [h, setH] = useState<LoomHistory | null>(null);
  useEffect(() => {
    if (!source) return;
    let alive = true;
    source.getLoomHistory(id).then((x) => alive && setH(x));
    return () => {
      alive = false;
    };
  }, [source, id]);
  return h;
}
