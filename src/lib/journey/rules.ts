/**
 * Field rules — GENERATED from the app metadata. Do not edit.
 *
 * The mechanical truth about every field: what kind it is, whether the
 * platform's base view marks it required, which lookup keys exist, where an
 * applookup points, what the label is. `useStepForm` validates against these
 * rules and phrases its messages with the real labels; `toWirePayload` uses
 * them to shape the create payload; `SHAPES` tells a page which input FORM
 * fits the data (a date pair wants a calendar, not two fields) — it is a
 * signal, not a gate.
 */
import { appLabel, fieldLabel, lookupLabel } from '@/i18n';
import { LOOKUP_OPTIONS } from '@/types/app';

export type EntityKey = 'mitarbeiterverwaltung' | 'werkzeugverwaltung' | 'werkzeugzuweisung' | 'wartungsprotokoll';

/** The text fields of each entity — what a search may run over (generated;
 *  `never` for an entity without text of its own, e.g. a link table). */
export interface StringFields {
  "mitarbeiterverwaltung": "vorname" | "nachname" | "personalnummer" | "abteilung" | "email" | "telefon";
  "werkzeugverwaltung": "seriennummer" | "standort" | "bemerkungen_werkzeug" | "werkzeugname" | "werkzeugnummer" | "hersteller" | "modell";
  "werkzeugzuweisung": "bemerkungen_zuweisung";
  "wartungsprotokoll": "befund" | "bemerkungen_wartung";
}
export type StringFieldKey<E extends EntityKey> = E extends keyof StringFields ? StringFields[E] : never;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'multilookup'
  | 'record'
  | 'multirecord'
  | 'file'
  | 'geo';

export interface FieldRule {
  key: string;
  fulltype: string;
  kind: FieldKind;
  /** From the app's base view. A public page may override this per field. */
  required: boolean;
  /** Build-time label — `labelOf()` prefers the runtime i18n bundle. */
  label: string;
  /** Whether a journey may write it (`file` is upload-only, never via a journey). */
  writable: boolean;
  maxLength?: number;
  /** lookup / multilookup: the ONLY valid write values. */
  options?: string[];
  /** record / multirecord: the target app (always) and its entity key (when inside this appgroup). */
  targetAppId?: string;
  targetEntity?: EntityKey;
  format?: 'currency';
  /** HTML autocomplete token derived from the field name (given-name, email, tel, …). */
  autoComplete?: string;
}

export interface EntityInfo {
  key: EntityKey;
  appId: string;
  label: string;
  /** PascalCase plural — `get<pascal>()` on the service. */
  pascal: string;
  /** The single-record suffix — `create<single>()` on the service. */
  single: string;
}

/** Input-form signals per entity: which data shape each field (pair) has.
 *  `range`  — two date fields that form a stay/period → AvailabilityRangePicker
 *  `choice` — a lookup with few options → ChoiceGroup pills instead of a select
 *  `record` — an applookup → EntitySelectStep with search, never a raw id field
 *  `stock`  — a quantity that has a stock/capacity counterpart → show it, warn on overshoot */
export type Shape =
  | { kind: 'range'; from: string; to: string }
  | { kind: 'choice'; field: string; count: number }
  | { kind: 'record'; field: string; targetEntity?: EntityKey }
  | { kind: 'stock'; field: string };

export const ENTITIES: Record<EntityKey, EntityInfo> = {
  "mitarbeiterverwaltung": {
    "key": "mitarbeiterverwaltung",
    "appId": "6a8ffd83e440f37839fa58ce",
    "label": "Mitarbeiterverwaltung",
    "pascal": "Mitarbeiterverwaltung",
    "single": "MitarbeiterverwaltungEntry"
  },
  "werkzeugverwaltung": {
    "key": "werkzeugverwaltung",
    "appId": "6a8ffd8750ab47cca3b86899",
    "label": "Werkzeugverwaltung",
    "pascal": "Werkzeugverwaltung",
    "single": "WerkzeugverwaltungEntry"
  },
  "werkzeugzuweisung": {
    "key": "werkzeugzuweisung",
    "appId": "6a8ffd884412a711ee8ff8ca",
    "label": "Werkzeugzuweisung",
    "pascal": "Werkzeugzuweisung",
    "single": "WerkzeugzuweisungEntry"
  },
  "wartungsprotokoll": {
    "key": "wartungsprotokoll",
    "appId": "6a8ffd88fe0a43c191832879",
    "label": "Wartungsprotokoll",
    "pascal": "Wartungsprotokoll",
    "single": "WartungsprotokollEntry"
  }
};

export const FIELD_RULES: Record<EntityKey, Record<string, FieldRule>> = {
  "mitarbeiterverwaltung": {
    "vorname": {
      "key": "vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Vorname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "nachname": {
      "key": "nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Nachname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "personalnummer": {
      "key": "personalnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Personalnummer",
      "writable": true,
      "maxLength": 4000
    },
    "abteilung": {
      "key": "abteilung",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Abteilung",
      "writable": true,
      "maxLength": 4000
    },
    "email": {
      "key": "email",
      "fulltype": "string/email",
      "kind": "email",
      "required": false,
      "label": "E-Mail",
      "writable": true,
      "autoComplete": "email"
    },
    "telefon": {
      "key": "telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon",
      "writable": true,
      "autoComplete": "tel"
    }
  },
  "werkzeugverwaltung": {
    "seriennummer": {
      "key": "seriennummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Seriennummer",
      "writable": true,
      "maxLength": 4000
    },
    "anschaffungsdatum": {
      "key": "anschaffungsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Anschaffungsdatum",
      "writable": true
    },
    "status": {
      "key": "status",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Aktueller Status",
      "writable": true,
      "options": [
        "verfuegbar",
        "ausgegeben",
        "in_wartung",
        "geprueft",
        "defekt"
      ]
    },
    "standort": {
      "key": "standort",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Standort",
      "writable": true,
      "maxLength": 4000
    },
    "bemerkungen_werkzeug": {
      "key": "bemerkungen_werkzeug",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkungen",
      "writable": true
    },
    "werkzeugname": {
      "key": "werkzeugname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Werkzeugname",
      "writable": true,
      "maxLength": 4000
    },
    "werkzeugnummer": {
      "key": "werkzeugnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Inventarnummer",
      "writable": true,
      "maxLength": 4000
    },
    "kategorie": {
      "key": "kategorie",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Kategorie",
      "writable": true,
      "options": [
        "handwerkzeug",
        "elektrowerkzeug",
        "messwerkzeug",
        "hebewerkzeug",
        "sonstiges"
      ]
    },
    "hersteller": {
      "key": "hersteller",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Hersteller",
      "writable": true,
      "maxLength": 4000
    },
    "modell": {
      "key": "modell",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Modell",
      "writable": true,
      "maxLength": 4000
    }
  },
  "werkzeugzuweisung": {
    "werkzeug": {
      "key": "werkzeug",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Werkzeug",
      "writable": true,
      "targetAppId": "6a8ffd8750ab47cca3b86899",
      "targetEntity": "werkzeugverwaltung"
    },
    "mitarbeiter": {
      "key": "mitarbeiter",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Mitarbeiter",
      "writable": true,
      "targetAppId": "6a8ffd83e440f37839fa58ce",
      "targetEntity": "mitarbeiterverwaltung"
    },
    "ausgabedatum": {
      "key": "ausgabedatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Ausgabedatum",
      "writable": true
    },
    "zustand_ausgabe": {
      "key": "zustand_ausgabe",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Zustand bei Ausgabe",
      "writable": true,
      "options": [
        "neuwertig",
        "gut",
        "gebraucht",
        "beschaedigt"
      ]
    },
    "rueckgabedatum": {
      "key": "rueckgabedatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Rückgabedatum",
      "writable": true
    },
    "zustand_rueckgabe": {
      "key": "zustand_rueckgabe",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Zustand bei Rückgabe",
      "writable": true,
      "options": [
        "neuwertig_r",
        "gut_r",
        "gebraucht_r",
        "beschaedigt_r"
      ]
    },
    "bemerkungen_zuweisung": {
      "key": "bemerkungen_zuweisung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkungen",
      "writable": true
    }
  },
  "wartungsprotokoll": {
    "werkzeug_wartung": {
      "key": "werkzeug_wartung",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Werkzeug",
      "writable": true,
      "targetAppId": "6a8ffd8750ab47cca3b86899",
      "targetEntity": "werkzeugverwaltung"
    },
    "wartungsart": {
      "key": "wartungsart",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Wartungsart",
      "writable": true,
      "options": [
        "inspektion",
        "reparatur",
        "kalibrierung",
        "reinigung",
        "verschleissteile",
        "sonstige_wartung"
      ]
    },
    "wartungsdatum": {
      "key": "wartungsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Wartungsdatum",
      "writable": true
    },
    "pruefer": {
      "key": "pruefer",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Prüfer",
      "writable": true,
      "targetAppId": "6a8ffd83e440f37839fa58ce",
      "targetEntity": "mitarbeiterverwaltung"
    },
    "kosten": {
      "key": "kosten",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Kosten (€)",
      "writable": true,
      "format": "currency"
    },
    "naechste_wartung": {
      "key": "naechste_wartung",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Nächste Wartung",
      "writable": true
    },
    "befund": {
      "key": "befund",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Ergebnis / Befund",
      "writable": true
    },
    "bemerkungen_wartung": {
      "key": "bemerkungen_wartung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkungen",
      "writable": true
    }
  }
};

export const SHAPES: Record<EntityKey, Shape[]> = {
  "mitarbeiterverwaltung": [],
  "werkzeugverwaltung": [
    {
      "kind": "choice",
      "field": "status",
      "count": 5
    },
    {
      "kind": "choice",
      "field": "kategorie",
      "count": 5
    }
  ],
  "werkzeugzuweisung": [
    {
      "kind": "choice",
      "field": "zustand_ausgabe",
      "count": 4
    },
    {
      "kind": "choice",
      "field": "zustand_rueckgabe",
      "count": 4
    },
    {
      "kind": "record",
      "field": "werkzeug",
      "targetEntity": "werkzeugverwaltung"
    },
    {
      "kind": "record",
      "field": "mitarbeiter",
      "targetEntity": "mitarbeiterverwaltung"
    }
  ],
  "wartungsprotokoll": [
    {
      "kind": "choice",
      "field": "wartungsart",
      "count": 6
    },
    {
      "kind": "record",
      "field": "werkzeug_wartung",
      "targetEntity": "werkzeugverwaltung"
    },
    {
      "kind": "record",
      "field": "pruefer",
      "targetEntity": "mitarbeiterverwaltung"
    }
  ]
};

export function ruleOf(entity: EntityKey, key: string): FieldRule | undefined {
  return FIELD_RULES[entity]?.[key];
}

/** The field label as the user sees it — runtime bundle first, generated label second. */
export function labelOf(entity: EntityKey, key: string): string {
  const fromBundle = fieldLabel(entity, key);
  if (fromBundle !== key) return fromBundle;
  return ruleOf(entity, key)?.label ?? key;
}

export function entityLabel(entity: EntityKey): string {
  const fromBundle = appLabel(entity);
  if (fromBundle !== entity) return fromBundle;
  return ENTITIES[entity]?.label ?? entity;
}

/** Lookup options with runtime labels — the only legitimate source of `{key,label}` pairs. */
export function optionsOf(entity: EntityKey, key: string): Array<{ key: string; label: string }> {
  const generated = (LOOKUP_OPTIONS as Record<string, Record<string, Array<{ key: string; label: string }>>>)[entity]?.[key];
  if (generated && generated.length) return generated.map(o => ({ key: o.key, label: o.label }));
  const keys = ruleOf(entity, key)?.options ?? [];
  return keys.map(k => ({ key: k, label: lookupLabel(entity, key, k) ?? k }));
}

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object' && 'from' in (v as object) && 'to' in (v as object)) {
    const r = v as { from: unknown; to: unknown };
    return isEmptyValue(r.from) && isEmptyValue(r.to);
  }
  return false;
}
