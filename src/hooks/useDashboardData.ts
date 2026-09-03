import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Mitarbeiterverwaltung, Werkzeugverwaltung, Werkzeugzuweisung, Wartungsprotokoll } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { t } from '@/i18n';

/** Dashboard data + the OPTIMISTIC-WRITE API.
 *
 *  The per-entity setters (`set<Entity>`) are exported for exactly one job:
 *  optimistic updates on drag writes (onEventDrop / onEventResize /
 *  onCardMove). Call the setter FIRST — the bar/card lands instantly — then
 *  fire the PATCH in the background and call `fetchAll()` ONLY in the catch.
 *  Never await the PATCH before updating state (the UI freezes for the full
 *  round-trip on every drag) and never refetch after a successful write.
 *  There is no other mechanism (no `__optimistic`, no `mutate`).
 */
/** Entities this hook can load — the same keys the journey layer uses. */
export type DashboardEntity = 'mitarbeiterverwaltung' | 'werkzeugverwaltung' | 'werkzeugzuweisung' | 'wartungsprotokoll';

export interface DashboardDataOptions {
  /** Entities this page does NOT need (picked through useRecordSearch instead).
   *  Every flow page mounts this hook on its own route, so without `omit` a
   *  page that searches 3.000 guests server-side would still pull all 3.000
   *  through the side door. */
  omit?: DashboardEntity[];
}

export function useDashboardData(options: DashboardDataOptions = {}) {
  // A string key, not the array: an inline `omit={['gaeste']}` is a new array
  // on every render and would restart the fetch forever.
  const omitKey = (options.omit ?? []).slice().sort().join('|');
  const [mitarbeiterverwaltung, setMitarbeiterverwaltung] = useState<Mitarbeiterverwaltung[]>([]);
  const [werkzeugverwaltung, setWerkzeugverwaltung] = useState<Werkzeugverwaltung[]>([]);
  const [werkzeugzuweisung, setWerkzeugzuweisung] = useState<Werkzeugzuweisung[]>([]);
  const [wartungsprotokoll, setWartungsprotokoll] = useState<Wartungsprotokoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    const omit = new Set(omitKey ? omitKey.split('|') : []);
    try {
      const [mitarbeiterverwaltungData, werkzeugverwaltungData, werkzeugzuweisungData, wartungsprotokollData] = await Promise.all([
        omit.has('mitarbeiterverwaltung') ? Promise.resolve([] as Mitarbeiterverwaltung[]) : LivingAppsService.getMitarbeiterverwaltung(),
        omit.has('werkzeugverwaltung') ? Promise.resolve([] as Werkzeugverwaltung[]) : LivingAppsService.getWerkzeugverwaltung(),
        omit.has('werkzeugzuweisung') ? Promise.resolve([] as Werkzeugzuweisung[]) : LivingAppsService.getWerkzeugzuweisung(),
        omit.has('wartungsprotokoll') ? Promise.resolve([] as Wartungsprotokoll[]) : LivingAppsService.getWartungsprotokoll(),
      ]);
      setMitarbeiterverwaltung(mitarbeiterverwaltungData);
      setWerkzeugverwaltung(werkzeugverwaltungData);
      setWerkzeugzuweisung(werkzeugzuweisungData);
      setWartungsprotokoll(wartungsprotokollData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(t('data_load_failed')));
    } finally {
      setLoading(false);
    }
  }, [omitKey]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    const omit = new Set(omitKey ? omitKey.split('|') : []);
    async function silentRefresh() {
      try {
        const [mitarbeiterverwaltungData, werkzeugverwaltungData, werkzeugzuweisungData, wartungsprotokollData] = await Promise.all([
          omit.has('mitarbeiterverwaltung') ? Promise.resolve([] as Mitarbeiterverwaltung[]) : LivingAppsService.getMitarbeiterverwaltung(),
          omit.has('werkzeugverwaltung') ? Promise.resolve([] as Werkzeugverwaltung[]) : LivingAppsService.getWerkzeugverwaltung(),
          omit.has('werkzeugzuweisung') ? Promise.resolve([] as Werkzeugzuweisung[]) : LivingAppsService.getWerkzeugzuweisung(),
          omit.has('wartungsprotokoll') ? Promise.resolve([] as Wartungsprotokoll[]) : LivingAppsService.getWartungsprotokoll(),
        ]);
        setMitarbeiterverwaltung(mitarbeiterverwaltungData);
        setWerkzeugverwaltung(werkzeugverwaltungData);
        setWerkzeugzuweisung(werkzeugzuweisungData);
        setWartungsprotokoll(wartungsprotokollData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    // assistant:data-changed comes from the assistant (<la-klar-assistant>)
    // after every mutation. The element additionally fires the legacy
    // dashboard-refresh event for OLD deployed bundles — do NOT subscribe to
    // both here, or every mutation fetches twice.
    window.addEventListener('assistant:data-changed', handleRefresh);
    return () => window.removeEventListener('assistant:data-changed', handleRefresh);
  }, [omitKey]);

  const mitarbeiterverwaltungMap = useMemo(() => {
    const m = new Map<string, Mitarbeiterverwaltung>();
    mitarbeiterverwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [mitarbeiterverwaltung]);

  const werkzeugverwaltungMap = useMemo(() => {
    const m = new Map<string, Werkzeugverwaltung>();
    werkzeugverwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [werkzeugverwaltung]);

  return { mitarbeiterverwaltung, setMitarbeiterverwaltung, werkzeugverwaltung, setWerkzeugverwaltung, werkzeugzuweisung, setWerkzeugzuweisung, wartungsprotokoll, setWartungsprotokoll, loading, error, fetchAll, mitarbeiterverwaltungMap, werkzeugverwaltungMap };
}

/** The hook's return — the `data` prop of DashboardOverview in the Ready-Wrapper form. */
export type DashboardData = ReturnType<typeof useDashboardData>;