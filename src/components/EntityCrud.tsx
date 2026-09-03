/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'mitarbeiterverwaltung'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.mitarbeiterverwaltung.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.mitarbeiterverwaltung.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.mitarbeiterverwaltung.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.mitarbeiterverwaltung              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   mitarbeiterverwaltung: vorname, nachname, personalnummer, abteilung, email, telefon  ·  ← werkzeugzuweisung (list + contextual +) · ← wartungsprotokoll (list + contextual +)
 *   werkzeugverwaltung: seriennummer, anschaffungsdatum, status, standort, bemerkungen_werkzeug, werkzeugname, werkzeugnummer, kategorie, …  ·  ← werkzeugzuweisung (list + contextual +) · ← wartungsprotokoll (list + contextual +)
 *   werkzeugzuweisung: werkzeug, mitarbeiter, ausgabedatum, zustand_ausgabe, rueckgabedatum, zustand_rueckgabe, bemerkungen_zuweisung  ·  → werkzeugverwaltung · → mitarbeiterverwaltung
 *   wartungsprotokoll: werkzeug_wartung, wartungsart, wartungsdatum, pruefer, kosten, naechste_wartung, befund, bemerkungen_wartung  ·  → werkzeugverwaltung · → mitarbeiterverwaltung
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Mitarbeiterverwaltung, Werkzeugverwaltung, Werkzeugzuweisung, Wartungsprotokoll } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichWerkzeugzuweisung, enrichWartungsprotokoll } from '@/lib/enrich';
import type { EnrichedWerkzeugzuweisung, EnrichedWartungsprotokoll } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { MitarbeiterverwaltungDialog, type MitarbeiterverwaltungDialogDefaults } from '@/components/dialogs/MitarbeiterverwaltungDialog';
import { MitarbeiterverwaltungDetails } from '@/components/details/MitarbeiterverwaltungDetails';
import { WerkzeugverwaltungDialog, type WerkzeugverwaltungDialogDefaults } from '@/components/dialogs/WerkzeugverwaltungDialog';
import { WerkzeugverwaltungDetails } from '@/components/details/WerkzeugverwaltungDetails';
import { WerkzeugzuweisungDialog, type WerkzeugzuweisungDialogDefaults } from '@/components/dialogs/WerkzeugzuweisungDialog';
import { WerkzeugzuweisungDetails } from '@/components/details/WerkzeugzuweisungDetails';
import { WartungsprotokollDialog, type WartungsprotokollDialogDefaults } from '@/components/dialogs/WartungsprotokollDialog';
import { WartungsprotokollDetails } from '@/components/details/WartungsprotokollDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'mitarbeiterverwaltung'; record: Mitarbeiterverwaltung }
  | { type: 'werkzeugverwaltung'; record: Werkzeugverwaltung }
  | { type: 'werkzeugzuweisung'; record: EnrichedWerkzeugzuweisung }
  | { type: 'wartungsprotokoll'; record: EnrichedWartungsprotokoll };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  mitarbeiterverwaltung: EntityCrudApi<Mitarbeiterverwaltung, MitarbeiterverwaltungDialogDefaults>;
  werkzeugverwaltung: EntityCrudApi<Werkzeugverwaltung, WerkzeugverwaltungDialogDefaults>;
  werkzeugzuweisung: EntityCrudApi<Werkzeugzuweisung, WerkzeugzuweisungDialogDefaults>;
  wartungsprotokoll: EntityCrudApi<Wartungsprotokoll, WartungsprotokollDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { mitarbeiterverwaltung: Mitarbeiterverwaltung[]; werkzeugverwaltung: Werkzeugverwaltung[]; werkzeugzuweisung: EnrichedWerkzeugzuweisung[]; wartungsprotokoll: EnrichedWartungsprotokoll[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  const [mitarbeiterverwaltungDialog, setMitarbeiterverwaltungDialog] = useState<{ defaults?: MitarbeiterverwaltungDialogDefaults; editing?: Mitarbeiterverwaltung } | null>(null);
  const [werkzeugverwaltungDialog, setWerkzeugverwaltungDialog] = useState<{ defaults?: WerkzeugverwaltungDialogDefaults; editing?: Werkzeugverwaltung } | null>(null);
  const [werkzeugzuweisungDialog, setWerkzeugzuweisungDialog] = useState<{ defaults?: WerkzeugzuweisungDialogDefaults; editing?: Werkzeugzuweisung } | null>(null);
  const [wartungsprotokollDialog, setWartungsprotokollDialog] = useState<{ defaults?: WartungsprotokollDialogDefaults; editing?: Wartungsprotokoll } | null>(null);
  const enrichedWerkzeugzuweisung = useMemo(() => enrichWerkzeugzuweisung(data.werkzeugzuweisung, { werkzeugverwaltungMap: data.werkzeugverwaltungMap, mitarbeiterverwaltungMap: data.mitarbeiterverwaltungMap }), [data.werkzeugzuweisung, data.werkzeugverwaltungMap, data.mitarbeiterverwaltungMap]);
  const enrichedWartungsprotokoll = useMemo(() => enrichWartungsprotokoll(data.wartungsprotokoll, { werkzeugverwaltungMap: data.werkzeugverwaltungMap, mitarbeiterverwaltungMap: data.mitarbeiterverwaltungMap }), [data.wartungsprotokoll, data.werkzeugverwaltungMap, data.mitarbeiterverwaltungMap]);

  function detailMitarbeiterverwaltung(record: Mitarbeiterverwaltung, push = false) {
    const item: OverlayItem = { type: 'mitarbeiterverwaltung', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitMitarbeiterverwaltung(fields: Mitarbeiterverwaltung['fields']) {
    const editing = mitarbeiterverwaltungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setMitarbeiterverwaltung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateMitarbeiterverwaltungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('mitarbeiterverwaltung')} — ${t('crud_updated')}`, async () => {
        data.setMitarbeiterverwaltung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateMitarbeiterverwaltungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createMitarbeiterverwaltungEntry(fields);
      undoToast(`${appLabel('mitarbeiterverwaltung')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailWerkzeugverwaltung(record: Werkzeugverwaltung, push = false) {
    const item: OverlayItem = { type: 'werkzeugverwaltung', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitWerkzeugverwaltung(fields: Werkzeugverwaltung['fields']) {
    const editing = werkzeugverwaltungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setWerkzeugverwaltung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateWerkzeugverwaltungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('werkzeugverwaltung')} — ${t('crud_updated')}`, async () => {
        data.setWerkzeugverwaltung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateWerkzeugverwaltungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createWerkzeugverwaltungEntry(fields);
      undoToast(`${appLabel('werkzeugverwaltung')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailWerkzeugzuweisung(record: Werkzeugzuweisung, push = false) {
    const rec = enrichedWerkzeugzuweisung.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'werkzeugzuweisung', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitWerkzeugzuweisung(fields: Werkzeugzuweisung['fields']) {
    const editing = werkzeugzuweisungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setWerkzeugzuweisung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateWerkzeugzuweisungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('werkzeugzuweisung')} — ${t('crud_updated')}`, async () => {
        data.setWerkzeugzuweisung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateWerkzeugzuweisungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createWerkzeugzuweisungEntry(fields);
      undoToast(`${appLabel('werkzeugzuweisung')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailWartungsprotokoll(record: Wartungsprotokoll, push = false) {
    const rec = enrichedWartungsprotokoll.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'wartungsprotokoll', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitWartungsprotokoll(fields: Wartungsprotokoll['fields']) {
    const editing = wartungsprotokollDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setWartungsprotokoll(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateWartungsprotokollEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('wartungsprotokoll')} — ${t('crud_updated')}`, async () => {
        data.setWartungsprotokoll(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateWartungsprotokollEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createWartungsprotokollEntry(fields);
      undoToast(`${appLabel('wartungsprotokoll')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <MitarbeiterverwaltungDialog
        open={mitarbeiterverwaltungDialog !== null}
        onClose={() => setMitarbeiterverwaltungDialog(null)}
        onSubmit={submitMitarbeiterverwaltung}
        defaultValues={mitarbeiterverwaltungDialog?.defaults}
        recordId={mitarbeiterverwaltungDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Mitarbeiterverwaltung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Mitarbeiterverwaltung']}
      />
      <WerkzeugverwaltungDialog
        open={werkzeugverwaltungDialog !== null}
        onClose={() => setWerkzeugverwaltungDialog(null)}
        onSubmit={submitWerkzeugverwaltung}
        defaultValues={werkzeugverwaltungDialog?.defaults}
        recordId={werkzeugverwaltungDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugverwaltung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeugverwaltung']}
      />
      <WerkzeugzuweisungDialog
        open={werkzeugzuweisungDialog !== null}
        onClose={() => setWerkzeugzuweisungDialog(null)}
        onSubmit={submitWerkzeugzuweisung}
        defaultValues={werkzeugzuweisungDialog?.defaults}
        recordId={werkzeugzuweisungDialog?.editing?.record_id}
        werkzeugverwaltungList={data.werkzeugverwaltung}
        mitarbeiterverwaltungList={data.mitarbeiterverwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugzuweisung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeugzuweisung']}
      />
      <WartungsprotokollDialog
        open={wartungsprotokollDialog !== null}
        onClose={() => setWartungsprotokollDialog(null)}
        onSubmit={submitWartungsprotokoll}
        defaultValues={wartungsprotokollDialog?.defaults}
        recordId={wartungsprotokollDialog?.editing?.record_id}
        werkzeugverwaltungList={data.werkzeugverwaltung}
        mitarbeiterverwaltungList={data.mitarbeiterverwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['Wartungsprotokoll']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Wartungsprotokoll']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'mitarbeiterverwaltung') {
            return (
              <>
                <RecordHeader title={top.record.fields.vorname ?? appLabel('mitarbeiterverwaltung')} subtitle={undefined} />
                <MitarbeiterverwaltungDetails
                  record={top.record}
                  werkzeugzuweisungList={data.werkzeugzuweisung}
                  onOpenWerkzeugzuweisung={(r) => detailWerkzeugzuweisung(r, true)}
                  onAddWerkzeugzuweisung={() => setWerkzeugzuweisungDialog({ defaults: { mitarbeiter: createRecordUrl(APP_IDS.MITARBEITERVERWALTUNG, top.record.record_id) } })}
                  wartungsprotokollList={data.wartungsprotokoll}
                  onOpenWartungsprotokoll={(r) => detailWartungsprotokoll(r, true)}
                  onAddWartungsprotokoll={() => setWartungsprotokollDialog({ defaults: { pruefer: createRecordUrl(APP_IDS.MITARBEITERVERWALTUNG, top.record.record_id) } })}
                />
              </>
            );
          }
          if (top.type === 'werkzeugverwaltung') {
            return (
              <>
                <RecordHeader title={top.record.fields.seriennummer ?? appLabel('werkzeugverwaltung')} subtitle={top.record.fields.anschaffungsdatum ? formatDate(top.record.fields.anschaffungsdatum) : undefined} />
                <WerkzeugverwaltungDetails
                  record={top.record}
                  werkzeugzuweisungList={data.werkzeugzuweisung}
                  onOpenWerkzeugzuweisung={(r) => detailWerkzeugzuweisung(r, true)}
                  onAddWerkzeugzuweisung={() => setWerkzeugzuweisungDialog({ defaults: { werkzeug: createRecordUrl(APP_IDS.WERKZEUGVERWALTUNG, top.record.record_id) } })}
                  wartungsprotokollList={data.wartungsprotokoll}
                  onOpenWartungsprotokoll={(r) => detailWartungsprotokoll(r, true)}
                  onAddWartungsprotokoll={() => setWartungsprotokollDialog({ defaults: { werkzeug_wartung: createRecordUrl(APP_IDS.WERKZEUGVERWALTUNG, top.record.record_id) } })}
                />
              </>
            );
          }
          if (top.type === 'werkzeugzuweisung') {
            return (
              <>
                <RecordHeader title={appLabel('werkzeugzuweisung')} subtitle={top.record.fields.ausgabedatum ? formatDate(top.record.fields.ausgabedatum) : undefined} />
                <WerkzeugzuweisungDetails
                  record={top.record}
                  werkzeugverwaltungList={data.werkzeugverwaltung}
                  onOpenWerkzeugverwaltung={(r) => detailWerkzeugverwaltung(r, true)}
                  mitarbeiterverwaltungList={data.mitarbeiterverwaltung}
                  onOpenMitarbeiterverwaltung={(r) => detailMitarbeiterverwaltung(r, true)}
                />
              </>
            );
          }
          if (top.type === 'wartungsprotokoll') {
            return (
              <>
                <RecordHeader title={appLabel('wartungsprotokoll')} subtitle={top.record.fields.wartungsdatum ? formatDate(top.record.fields.wartungsdatum) : undefined} />
                <WartungsprotokollDetails
                  record={top.record}
                  werkzeugverwaltungList={data.werkzeugverwaltung}
                  onOpenWerkzeugverwaltung={(r) => detailWerkzeugverwaltung(r, true)}
                  mitarbeiterverwaltungList={data.mitarbeiterverwaltung}
                  onOpenMitarbeiterverwaltung={(r) => detailMitarbeiterverwaltung(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'mitarbeiterverwaltung') setMitarbeiterverwaltungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'werkzeugverwaltung') setWerkzeugverwaltungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'werkzeugzuweisung') setWerkzeugzuweisungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'wartungsprotokoll') setWartungsprotokollDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    mitarbeiterverwaltung: {
      openCreate: (defaults?: MitarbeiterverwaltungDialogDefaults) => setMitarbeiterverwaltungDialog({ defaults }),
      openEdit: (record: Mitarbeiterverwaltung) => setMitarbeiterverwaltungDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Mitarbeiterverwaltung) => detailMitarbeiterverwaltung(record, false),
    },
    werkzeugverwaltung: {
      openCreate: (defaults?: WerkzeugverwaltungDialogDefaults) => setWerkzeugverwaltungDialog({ defaults }),
      openEdit: (record: Werkzeugverwaltung) => setWerkzeugverwaltungDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Werkzeugverwaltung) => detailWerkzeugverwaltung(record, false),
    },
    werkzeugzuweisung: {
      openCreate: (defaults?: WerkzeugzuweisungDialogDefaults) => setWerkzeugzuweisungDialog({ defaults }),
      openEdit: (record: Werkzeugzuweisung) => setWerkzeugzuweisungDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Werkzeugzuweisung) => detailWerkzeugzuweisung(record, false),
    },
    wartungsprotokoll: {
      openCreate: (defaults?: WartungsprotokollDialogDefaults) => setWartungsprotokollDialog({ defaults }),
      openEdit: (record: Wartungsprotokoll) => setWartungsprotokollDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Wartungsprotokoll) => detailWartungsprotokoll(record, false),
    },
    enriched: { mitarbeiterverwaltung: data.mitarbeiterverwaltung, werkzeugverwaltung: data.werkzeugverwaltung, werkzeugzuweisung: enrichedWerkzeugzuweisung, wartungsprotokoll: enrichedWartungsprotokoll },
  };
}
