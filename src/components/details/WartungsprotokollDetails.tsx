import type { Wartungsprotokoll, Werkzeugverwaltung, Mitarbeiterverwaltung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';

export interface WartungsprotokollDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Wartungsprotokoll;
  /** N:1-Ziel „Werkzeugverwaltung": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  werkzeugverwaltungList: Werkzeugverwaltung[];
  /** Klick auf die Werkzeugverwaltung-Relation → overlay.push auf dessen Detail. */
  onOpenWerkzeugverwaltung?: (record: Werkzeugverwaltung) => void;
  /** N:1-Ziel „Mitarbeiterverwaltung": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  mitarbeiterverwaltungList: Mitarbeiterverwaltung[];
  /** Klick auf die Mitarbeiterverwaltung-Relation → overlay.push auf dessen Detail. */
  onOpenMitarbeiterverwaltung?: (record: Mitarbeiterverwaltung) => void;
}

export function WartungsprotokollDetails({
  record,
  werkzeugverwaltungList,
  onOpenWerkzeugverwaltung,
  mitarbeiterverwaltungList,
  onOpenMitarbeiterverwaltung,
}: WartungsprotokollDetailsProps) {
  const werkzeug_wartungTarget = werkzeugverwaltungList.find(r => r.record_id === extractRecordId(record.fields.werkzeug_wartung));
  const prueferTarget = mitarbeiterverwaltungList.find(r => r.record_id === extractRecordId(record.fields.pruefer));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('wartungsprotokoll', 'wartungsart')} value={record.fields.wartungsart} format="pill" />
        <RecordField label={fieldLabel('wartungsprotokoll', 'wartungsdatum')} value={record.fields.wartungsdatum} format="date" />
        <RecordField label={fieldLabel('wartungsprotokoll', 'kosten')} value={record.fields.kosten} format="text" />
        <RecordField label={fieldLabel('wartungsprotokoll', 'naechste_wartung')} value={record.fields.naechste_wartung} format="date" />
        <RecordField label={fieldLabel('wartungsprotokoll', 'befund')} value={record.fields.befund} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('wartungsprotokoll', 'bemerkungen_wartung')} value={record.fields.bemerkungen_wartung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('wartungsprotokoll', 'werkzeug_wartung')}
          name={werkzeug_wartungTarget?.fields.werkzeugname ?? '—'}
          meta={[werkzeug_wartungTarget?.fields.seriennummer, werkzeug_wartungTarget?.fields.standort].filter(Boolean).join(' · ') || undefined}
          onClick={werkzeug_wartungTarget && onOpenWerkzeugverwaltung ? () => onOpenWerkzeugverwaltung!(werkzeug_wartungTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('wartungsprotokoll', 'pruefer')}
          name={prueferTarget?.fields.vorname ?? '—'}
          meta={[prueferTarget?.fields.email, prueferTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={prueferTarget && onOpenMitarbeiterverwaltung ? () => onOpenMitarbeiterverwaltung!(prueferTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.WARTUNGSPROTOKOLL} recordId={record.record_id} />
    </>
  );
}
