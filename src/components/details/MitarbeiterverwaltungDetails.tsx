import type { Mitarbeiterverwaltung, Werkzeugzuweisung, Wartungsprotokoll } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';

export interface MitarbeiterverwaltungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Mitarbeiterverwaltung;
  /** 1:N „Werkzeugzuweisung" (mitarbeiter): VOLLE Liste — der Block filtert auf diesen Record. */
  werkzeugzuweisungList: Werkzeugzuweisung[];
  /** Zeilen-Klick → overlay.push auf das Werkzeugzuweisung-Detail (nie der Edit-Dialog). */
  onOpenWerkzeugzuweisung: (record: Werkzeugzuweisung) => void;
  /** Kontextuelles „+": öffnet den Werkzeugzuweisung-Dialog mit diesem Record vorgesetzt. */
  onAddWerkzeugzuweisung: () => void;
  /** 1:N „Wartungsprotokoll" (pruefer): VOLLE Liste — der Block filtert auf diesen Record. */
  wartungsprotokollList: Wartungsprotokoll[];
  /** Zeilen-Klick → overlay.push auf das Wartungsprotokoll-Detail (nie der Edit-Dialog). */
  onOpenWartungsprotokoll: (record: Wartungsprotokoll) => void;
  /** Kontextuelles „+": öffnet den Wartungsprotokoll-Dialog mit diesem Record vorgesetzt. */
  onAddWartungsprotokoll: () => void;
}

export function MitarbeiterverwaltungDetails({
  record,
  werkzeugzuweisungList,
  onOpenWerkzeugzuweisung,
  onAddWerkzeugzuweisung,
  wartungsprotokollList,
  onOpenWartungsprotokoll,
  onAddWartungsprotokoll,
}: MitarbeiterverwaltungDetailsProps) {
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('mitarbeiterverwaltung', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('mitarbeiterverwaltung', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('mitarbeiterverwaltung', 'personalnummer')} value={record.fields.personalnummer} format="text" />
        <RecordField label={fieldLabel('mitarbeiterverwaltung', 'abteilung')} value={record.fields.abteilung} format="text" />
        <RecordField label={fieldLabel('mitarbeiterverwaltung', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('mitarbeiterverwaltung', 'telefon')} value={record.fields.telefon} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('werkzeugzuweisung')}
        items={werkzeugzuweisungList.filter(r => extractRecordId(r.fields.mitarbeiter) === record.record_id)}
        map={r => ({ name: appLabel('werkzeugzuweisung'), meta: r.fields.ausgabedatum })}
        onOpen={onOpenWerkzeugzuweisung}
        onAdd={onAddWerkzeugzuweisung}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('wartungsprotokoll')}
        items={wartungsprotokollList.filter(r => extractRecordId(r.fields.pruefer) === record.record_id)}
        map={r => ({ name: appLabel('wartungsprotokoll'), meta: r.fields.wartungsdatum })}
        onOpen={onOpenWartungsprotokoll}
        onAdd={onAddWartungsprotokoll}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.MITARBEITERVERWALTUNG} recordId={record.record_id} />
    </>
  );
}
