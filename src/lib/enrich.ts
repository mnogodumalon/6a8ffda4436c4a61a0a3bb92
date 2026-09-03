import type { EnrichedWartungsprotokoll, EnrichedWerkzeugzuweisung } from '@/types/enriched';
import type { Mitarbeiterverwaltung, Wartungsprotokoll, Werkzeugverwaltung, Werkzeugzuweisung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface WerkzeugzuweisungMaps {
  werkzeugverwaltungMap: Map<string, Werkzeugverwaltung>;
  mitarbeiterverwaltungMap: Map<string, Mitarbeiterverwaltung>;
}

export function enrichWerkzeugzuweisung(
  werkzeugzuweisung: Werkzeugzuweisung[],
  maps: WerkzeugzuweisungMaps
): EnrichedWerkzeugzuweisung[] {
  return werkzeugzuweisung.map(r => ({
    ...r,
    werkzeugName: resolveDisplay(r.fields.werkzeug, maps.werkzeugverwaltungMap, 'werkzeugname'),
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeiterverwaltungMap, 'vorname', 'nachname'),
  }));
}

interface WartungsprotokollMaps {
  werkzeugverwaltungMap: Map<string, Werkzeugverwaltung>;
  mitarbeiterverwaltungMap: Map<string, Mitarbeiterverwaltung>;
}

export function enrichWartungsprotokoll(
  wartungsprotokoll: Wartungsprotokoll[],
  maps: WartungsprotokollMaps
): EnrichedWartungsprotokoll[] {
  return wartungsprotokoll.map(r => ({
    ...r,
    werkzeug_wartungName: resolveDisplay(r.fields.werkzeug_wartung, maps.werkzeugverwaltungMap, 'werkzeugname'),
    prueferName: resolveDisplay(r.fields.pruefer, maps.mitarbeiterverwaltungMap, 'vorname', 'nachname'),
  }));
}
