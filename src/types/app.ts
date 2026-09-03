import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Mitarbeiterverwaltung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    personalnummer?: string;
    abteilung?: string;
    email?: string;
    telefon?: string;
  };
}

export interface Werkzeugverwaltung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    seriennummer?: string;
    anschaffungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    status?: LookupValue;
    standort?: string;
    bemerkungen_werkzeug?: string;
    werkzeugname?: string;
    werkzeugnummer?: string;
    kategorie?: LookupValue;
    hersteller?: string;
    modell?: string;
  };
}

export interface Werkzeugzuweisung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug?: RecordUrl; // applookup -> URL zu 'Werkzeugverwaltung' Record
    mitarbeiter?: RecordUrl; // applookup -> URL zu 'Mitarbeiterverwaltung' Record
    ausgabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    zustand_ausgabe?: LookupValue;
    rueckgabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    zustand_rueckgabe?: LookupValue;
    bemerkungen_zuweisung?: string;
  };
}

export interface Wartungsprotokoll {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug_wartung?: RecordUrl; // applookup -> URL zu 'Werkzeugverwaltung' Record
    wartungsart?: LookupValue;
    wartungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    pruefer?: RecordUrl; // applookup -> URL zu 'Mitarbeiterverwaltung' Record
    kosten?: number;
    naechste_wartung?: string; // Format: YYYY-MM-DD oder ISO String
    befund?: string;
    bemerkungen_wartung?: string;
  };
}

export const APP_IDS = {
  MITARBEITERVERWALTUNG: '6a8ffd83e440f37839fa58ce',
  WERKZEUGVERWALTUNG: '6a8ffd8750ab47cca3b86899',
  WERKZEUGZUWEISUNG: '6a8ffd884412a711ee8ff8ca',
  WARTUNGSPROTOKOLL: '6a8ffd88fe0a43c191832879',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'werkzeugverwaltung': {
    status: [{ key: "verfuegbar", get label() { return lookupLabel('werkzeugverwaltung', 'status', "verfuegbar") ?? "Verfügbar"; } }, { key: "ausgegeben", get label() { return lookupLabel('werkzeugverwaltung', 'status', "ausgegeben") ?? "Ausgegeben"; } }, { key: "in_wartung", get label() { return lookupLabel('werkzeugverwaltung', 'status', "in_wartung") ?? "In Wartung"; } }, { key: "geprueft", get label() { return lookupLabel('werkzeugverwaltung', 'status', "geprueft") ?? "Geprüft"; } }, { key: "defekt", get label() { return lookupLabel('werkzeugverwaltung', 'status', "defekt") ?? "Defekt"; } }],
    kategorie: [{ key: "handwerkzeug", get label() { return lookupLabel('werkzeugverwaltung', 'kategorie', "handwerkzeug") ?? "Handwerkzeug"; } }, { key: "elektrowerkzeug", get label() { return lookupLabel('werkzeugverwaltung', 'kategorie', "elektrowerkzeug") ?? "Elektrowerkzeug"; } }, { key: "messwerkzeug", get label() { return lookupLabel('werkzeugverwaltung', 'kategorie', "messwerkzeug") ?? "Messwerkzeug"; } }, { key: "hebewerkzeug", get label() { return lookupLabel('werkzeugverwaltung', 'kategorie', "hebewerkzeug") ?? "Hebewerkzeug"; } }, { key: "sonstiges", get label() { return lookupLabel('werkzeugverwaltung', 'kategorie', "sonstiges") ?? "Sonstiges"; } }],
  },
  'werkzeugzuweisung': {
    zustand_ausgabe: [{ key: "neuwertig", get label() { return lookupLabel('werkzeugzuweisung', 'zustand_ausgabe', "neuwertig") ?? "Neuwertig"; } }, { key: "gut", get label() { return lookupLabel('werkzeugzuweisung', 'zustand_ausgabe', "gut") ?? "Gut"; } }, { key: "gebraucht", get label() { return lookupLabel('werkzeugzuweisung', 'zustand_ausgabe', "gebraucht") ?? "Gebraucht"; } }, { key: "beschaedigt", get label() { return lookupLabel('werkzeugzuweisung', 'zustand_ausgabe', "beschaedigt") ?? "Beschädigt"; } }],
    zustand_rueckgabe: [{ key: "neuwertig_r", get label() { return lookupLabel('werkzeugzuweisung', 'zustand_rueckgabe', "neuwertig_r") ?? "Neuwertig"; } }, { key: "gut_r", get label() { return lookupLabel('werkzeugzuweisung', 'zustand_rueckgabe', "gut_r") ?? "Gut"; } }, { key: "gebraucht_r", get label() { return lookupLabel('werkzeugzuweisung', 'zustand_rueckgabe', "gebraucht_r") ?? "Gebraucht"; } }, { key: "beschaedigt_r", get label() { return lookupLabel('werkzeugzuweisung', 'zustand_rueckgabe', "beschaedigt_r") ?? "Beschädigt"; } }],
  },
  'wartungsprotokoll': {
    wartungsart: [{ key: "inspektion", get label() { return lookupLabel('wartungsprotokoll', 'wartungsart', "inspektion") ?? "Inspektion"; } }, { key: "reparatur", get label() { return lookupLabel('wartungsprotokoll', 'wartungsart', "reparatur") ?? "Reparatur"; } }, { key: "kalibrierung", get label() { return lookupLabel('wartungsprotokoll', 'wartungsart', "kalibrierung") ?? "Kalibrierung"; } }, { key: "reinigung", get label() { return lookupLabel('wartungsprotokoll', 'wartungsart', "reinigung") ?? "Reinigung"; } }, { key: "verschleissteile", get label() { return lookupLabel('wartungsprotokoll', 'wartungsart', "verschleissteile") ?? "Austausch von Verschleißteilen"; } }, { key: "sonstige_wartung", get label() { return lookupLabel('wartungsprotokoll', 'wartungsart', "sonstige_wartung") ?? "Sonstige Wartung"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'mitarbeiterverwaltung': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'personalnummer': 'string/text',
    'abteilung': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
  },
  'werkzeugverwaltung': {
    'seriennummer': 'string/text',
    'anschaffungsdatum': 'date/date',
    'status': 'lookup/select',
    'standort': 'string/text',
    'bemerkungen_werkzeug': 'string/textarea',
    'werkzeugname': 'string/text',
    'werkzeugnummer': 'string/text',
    'kategorie': 'lookup/select',
    'hersteller': 'string/text',
    'modell': 'string/text',
  },
  'werkzeugzuweisung': {
    'werkzeug': 'applookup/select',
    'mitarbeiter': 'applookup/select',
    'ausgabedatum': 'date/date',
    'zustand_ausgabe': 'lookup/select',
    'rueckgabedatum': 'date/date',
    'zustand_rueckgabe': 'lookup/select',
    'bemerkungen_zuweisung': 'string/textarea',
  },
  'wartungsprotokoll': {
    'werkzeug_wartung': 'applookup/select',
    'wartungsart': 'lookup/select',
    'wartungsdatum': 'date/date',
    'pruefer': 'applookup/select',
    'kosten': 'number',
    'naechste_wartung': 'date/date',
    'befund': 'string/textarea',
    'bemerkungen_wartung': 'string/textarea',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMitarbeiterverwaltung = StripLookup<Mitarbeiterverwaltung['fields']>;
export type CreateWerkzeugverwaltung = StripLookup<Werkzeugverwaltung['fields']>;
export type CreateWerkzeugzuweisung = StripLookup<Werkzeugzuweisung['fields']>;
export type CreateWartungsprotokoll = StripLookup<Wartungsprotokoll['fields']>;