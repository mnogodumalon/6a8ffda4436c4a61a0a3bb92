import type { Werkzeugzuweisung, Werkzeugverwaltung, Mitarbeiterverwaltung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';

export interface WerkzeugzuweisungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Werkzeugzuweisung;
  /** N:1-Ziel „Werkzeugverwaltung": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  werkzeugverwaltungList: Werkzeugverwaltung[];
  /** Klick auf die Werkzeugverwaltung-Relation → overlay.push auf dessen Detail. */
  onOpenWerkzeugverwaltung?: (record: Werkzeugverwaltung) => void;
  /** N:1-Ziel „Mitarbeiterverwaltung": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitarbeiterverwaltungList: Mitarbeiterverwaltung[];
  /** Klick auf die Mitarbeiterverwaltung-Relation → overlay.push auf dessen Detail. */
  onOpenMitarbeiterverwaltung?: (record: Mitarbeiterverwaltung) => void;
}

export function WerkzeugzuweisungDetails({
  record,
  werkzeugverwaltungList,
  onOpenWerkzeugverwaltung,
  mitarbeiterverwaltungList,
  onOpenMitarbeiterverwaltung,
}: WerkzeugzuweisungDetailsProps) {
  const werkzeugTarget = werkzeugverwaltungList.find(r => r.record_id === extractRecordId(record.fields.werkzeug));
  const mitarbeiterTarget = mitarbeiterverwaltungList.find(r => r.record_id === extractRecordId(record.fields.mitarbeiter));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('werkzeugzuweisung', 'ausgabedatum')} value={record.fields.ausgabedatum} format="date" />
        <RecordField label={fieldLabel('werkzeugzuweisung', 'zustand_ausgabe')} value={record.fields.zustand_ausgabe} format="pill" />
        <RecordField label={fieldLabel('werkzeugzuweisung', 'rueckgabedatum')} value={record.fields.rueckgabedatum} format="date" />
        <RecordField label={fieldLabel('werkzeugzuweisung', 'zustand_rueckgabe')} value={record.fields.zustand_rueckgabe} format="pill" />
        <RecordField label={fieldLabel('werkzeugzuweisung', 'bemerkungen_zuweisung')} value={record.fields.bemerkungen_zuweisung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('werkzeugzuweisung', 'werkzeug')}
          name={werkzeugTarget?.fields.werkzeugname ?? '—'}
          meta={[werkzeugTarget?.fields.seriennummer, werkzeugTarget?.fields.standort].filter(Boolean).join(' · ') || undefined}
          onClick={werkzeugTarget && onOpenWerkzeugverwaltung ? () => onOpenWerkzeugverwaltung!(werkzeugTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('werkzeugzuweisung', 'mitarbeiter')}
          name={mitarbeiterTarget?.fields.vorname ?? '—'}
          meta={[mitarbeiterTarget?.fields.email, mitarbeiterTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={mitarbeiterTarget && onOpenMitarbeiterverwaltung ? () => onOpenMitarbeiterverwaltung!(mitarbeiterTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.WERKZEUGZUWEISUNG} recordId={record.record_id} />
    </>
  );
}
