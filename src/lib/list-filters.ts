import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

type Filters = Record<string, string>;
type Options = Record<string, readonly string[]>;

export function useListFilters(options: Options, defaults: Filters = {}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Filters | null>(null);
  const pending = useRef<Filters | null>(null);
  const values: Filters = {};
  for (const [key, choices] of Object.entries(options)) {
    const raw = router.query[key];
    const value = (Array.isArray(raw) ? raw[0] : raw) ?? '';
    values[key] = !choices.length || choices.includes(value) ? value : defaults[key] ?? '';
  }

  const invalid = Object.entries(options)
    .filter(([key, choices]) => choices.length && router.query[key] !== undefined && router.query[key] !== values[key])
    .map(([key]) => key).join(',');
  useEffect(() => {
    if (!invalid || !router.isReady) return;
    const query = { ...router.query };
    for (const name of invalid.split(',')) delete query[name];
    void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
  }, [invalid, router]);

  // Navigation owns the filters. Only direct user edits write the address.
  useEffect(() => {
    pending.current = null;
    setDraft(null);
  }, [router.asPath]);

  function field(key: string) {
    return (value: string) => {
      const next = { ...(pending.current ?? values), [key]: value };
      pending.current = next;
      setDraft(next);
      queueMicrotask(() => {
        if (pending.current !== next) return;
        const query = { ...router.query };
        for (const [name, v] of Object.entries(next)) {
          if (!v || v === defaults[name]) delete query[name];
          else query[name] = v;
        }
        void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
      });
    };
  }
  return { filters: draft ?? values, field };
}
