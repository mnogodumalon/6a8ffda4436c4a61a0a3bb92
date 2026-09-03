import type { Werkzeugverwaltung, Werkzeugzuweisung, Wartungsprotokoll } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';

export interface WerkzeugverwaltungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Werkzeugverwaltung;
  /** 1:N „Werkzeugzuweisung" (werkzeug): VOLLE Liste — der Block filtert auf diesen Record. */
  werkzeugzuweisungList: Werkzeugzuweisung[];
  /** Zeilen-Klick → overlay.push auf das Werkzeugzuweisung-Detail (nie der Edit-Dialog). */
  onOpenWerkzeugzuweisung: (record: Werkzeugzuweisung) => void;
  /** Kontextuelles „+": öffnet den Werkzeugzuweisung-Dialog mit diesem Record vorgesetzt. */
  onAddWerkzeugzuweisung: () => void;
  /** 1:N „Wartungsprotokoll" (werkzeug_wartung): VOLLE Liste — der Block filtert auf diesen Record. */
  wartungsprotokollList: Wartungsprotokoll[];
  /** Zeilen-Klick → overlay.push auf das Wartungsprotokoll-Detail (nie der Edit-Dialog). */
  onOpenWartungsprotokoll: (record: Wartungsprotokoll) => void;
  /** Kontextuelles „+": öffnet den Wartungsprotokoll-Dialog mit diesem Record vorgesetzt. */
  onAddWartungsprotokoll: () => void;
}

export function WerkzeugverwaltungDetails({
  record,
  werkzeugzuweisungList,
  onOpenWerkzeugzuweisung,
  onAddWerkzeugzuweisung,
  wartungsprotokollList,
  onOpenWartungsprotokoll,
  onAddWartungsprotokoll,
}: WerkzeugverwaltungDetailsProps) {
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('werkzeugverwaltung', 'seriennummer')} value={record.fields.seriennummer} format="text" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'anschaffungsdatum')} value={record.fields.anschaffungsdatum} format="date" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'standort')} value={record.fields.standort} format="text" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'bemerkungen_werkzeug')} value={record.fields.bemerkungen_werkzeug} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'werkzeugname')} value={record.fields.werkzeugname} format="text" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'werkzeugnummer')} value={record.fields.werkzeugnummer} format="text" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'kategorie')} value={record.fields.kategorie} format="pill" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'hersteller')} value={record.fields.hersteller} format="text" />
        <RecordField label={fieldLabel('werkzeugverwaltung', 'modell')} value={record.fields.modell} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('werkzeugzuweisung')}
        items={werkzeugzuweisungList.filter(r => extractRecordId(r.fields.werkzeug) === record.record_id)}
        map={r => ({ name: appLabel('werkzeugzuweisung'), meta: r.fields.ausgabedatum })}
        onOpen={onOpenWerkzeugzuweisung}
        onAdd={onAddWerkzeugzuweisung}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('wartungsprotokoll')}
        items={wartungsprotokollList.filter(r => extractRecordId(r.fields.werkzeug_wartung) === record.record_id)}
        map={r => ({ name: appLabel('wartungsprotokoll'), meta: r.fields.wartungsdatum })}
        onOpen={onOpenWartungsprotokoll}
        onAdd={onAddWartungsprotokoll}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.WERKZEUGVERWALTUNG} recordId={record.record_id} />
    </>
  );
}
