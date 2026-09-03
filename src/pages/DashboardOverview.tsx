import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { tx, appLabel } from '@/i18n';
import { lookupKey, formatDate } from '@/lib/formatters';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { LOOKUP_OPTIONS, lookupOption, APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import { DashboardGrid } from '@/components/DashboardGrid';
import { HeroBanner } from '@/components/HeroBanner';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { KanbanWidget, type KanbanCard, type KanbanColumn, type KanbanTone } from '@/components/widgets/KanbanWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';
import { useMemo, useState } from 'react';
import { format, parseISO, isBefore, addDays } from 'date-fns';
import {
  IconAlertTriangle,
  IconTool,
  IconUsers,
  IconCircleCheck,
  IconPackage,
} from '@tabler/icons-react';
import type { Werkzeugverwaltung } from '@/types/app';

function toneForStatus(status: string | undefined): KanbanTone {
  if (status === 'verfuegbar') return 'success';
  if (status === 'ausgegeben') return 'primary';
  if (status === 'in_wartung') return 'warning';
  if (status === 'geprueft') return 'default';
  if (status === 'defekt') return 'destructive';
  return 'default';
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const {
    mitarbeiterverwaltung,
    werkzeugverwaltung,
    setWerkzeugverwaltung,
    werkzeugzuweisung,
    wartungsprotokoll,
    mitarbeiterverwaltungMap,
    werkzeugverwaltungMap,
    fetchAll,
  } = data;

  const crud = useEntityCrud(data);
  const enrichedWerkzeugzuweisung = crud.enriched.werkzeugzuweisung;
  const enrichedWartungsprotokoll = crud.enriched.wartungsprotokoll;

  const clock = useClock();
  const today = format(clock, 'yyyy-MM-dd');

  // Filter state for KPI strip
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  // KPI counts per status
  const verfuegbar = useMemo(() => werkzeugverwaltung.filter(w => lookupKey(w.fields.status) === 'verfuegbar'), [werkzeugverwaltung]);
  const ausgegeben = useMemo(() => werkzeugverwaltung.filter(w => lookupKey(w.fields.status) === 'ausgegeben'), [werkzeugverwaltung]);
  const inWartung = useMemo(() => werkzeugverwaltung.filter(w => lookupKey(w.fields.status) === 'in_wartung'), [werkzeugverwaltung]);
  const defekt = useMemo(() => werkzeugverwaltung.filter(w => lookupKey(w.fields.status) === 'defekt'), [werkzeugverwaltung]);

  // Overdue / soon-due maintenance
  const overdueWartung = useMemo(() =>
    wartungsprotokoll.filter(w =>
      w.fields.naechste_wartung &&
      isBefore(parseISO(w.fields.naechste_wartung), clock)
    ),
    [wartungsprotokoll, clock]
  );

  const soonWartung = useMemo(() =>
    wartungsprotokoll.filter(w =>
      w.fields.naechste_wartung &&
      !isBefore(parseISO(w.fields.naechste_wartung), clock) &&
      isBefore(parseISO(w.fields.naechste_wartung), addDays(clock, 14))
    ),
    [wartungsprotokoll, clock]
  );

  // Current active tool assignments (no return date yet or not returned)
  const activeAssignments = useMemo(() =>
    enrichedWerkzeugzuweisung
      .filter(z => !z.fields.rueckgabedatum)
      .sort((a, b) => {
        const da = a.fields.ausgabedatum ?? '';
        const db = b.fields.ausgabedatum ?? '';
        return da < db ? 1 : -1;
      }),
    [enrichedWerkzeugzuweisung]
  );

  // Context line: name tools checked out + who
  const contextLine = useMemo(() => {
    if (werkzeugverwaltung.length === 0) return tx('Noch keine Werkzeuge erfasst — lege jetzt das erste an.');
    if (activeAssignments.length > 0) {
      const mitarbeiterNames = [...new Set(activeAssignments.map(z => z.mitarbeiterName).filter(Boolean))];
      return tx`${activeAssignments.length} Werkzeuge ausgegeben an ${namen(mitarbeiterNames)}.`;
    }
    if (overdueWartung.length > 0) {
      const names = overdueWartung.map(w => {
        const e = enrichedWartungsprotokoll.find(ew => ew.record_id === w.record_id);
        return e?.werkzeug_wartungName ?? '';
      }).filter(Boolean);
      return tx`${namen(names)} — Wartung überfällig.`;
    }
    return tx`${verfuegbar.length} Werkzeuge verfügbar, alles im Griff.`;
  }, [werkzeugverwaltung.length, activeAssignments, overdueWartung, verfuegbar.length]);

  // Kanban columns from schema
  const columns = useMemo<KanbanColumn[]>(
    () => (LOOKUP_OPTIONS['werkzeugverwaltung']?.['status'] ?? []).map(o => ({ key: o.key, label: o.label, tone: toneForStatus(o.key) })),
    []
  );

  // Filter werkzeuge by statusFilter for display (only affects WorkList, kanban shows all)
  const filteredWerkzeuge = useMemo(() =>
    statusFilter ? werkzeugverwaltung.filter(w => lookupKey(w.fields.status) === statusFilter) : werkzeugverwaltung,
    [werkzeugverwaltung, statusFilter]
  );

  // Kanban cards
  const kanbanCards = useMemo<KanbanCard[]>(
    () =>
      werkzeugverwaltung.map(w => {
        const status = lookupKey(w.fields.status) ?? '';
        const assignee = enrichedWerkzeugzuweisung.find(z => {
          const wId = extractRecordId(z.fields.werkzeug);
          return wId === w.record_id && !z.fields.rueckgabedatum;
        });
        return {
          id: `werkzeug:${w.record_id}`,
          column: status,
          title: w.fields.werkzeugname ?? tx('Unbenanntes Werkzeug'),
          subtitle: assignee
            ? tx`${assignee.mitarbeiterName}`
            : w.fields.standort
              ? w.fields.standort
              : w.fields.kategorie?.label,
          tone: toneForStatus(status),
        };
      }),
    [werkzeugverwaltung, enrichedWerkzeugzuweisung]
  );

  // Card move handler
  const moveCard = async (cardId: string, newColumn: string) => {
    const rid = cardId.split(':')[1];
    if (!rid) return;

    const oldWerkzeug = werkzeugverwaltung.find(w => w.record_id === rid);
    const oldStatus = lookupKey(oldWerkzeug?.fields.status);

    // Optimistic update
    setWerkzeugverwaltung(prev =>
      prev.map(w =>
        w.record_id === rid
          ? { ...w, fields: { ...w.fields, status: lookupOption('werkzeugverwaltung', 'status', newColumn) } }
          : w
      )
    );

    const col = columns.find(c => c.key === newColumn);
    undoToast(
      tx`Status geändert zu ${col?.label ?? newColumn}`,
      async () => {
        setWerkzeugverwaltung(prev =>
          prev.map(w =>
            w.record_id === rid
              ? { ...w, fields: { ...w.fields, status: lookupOption('werkzeugverwaltung', 'status', oldStatus ?? '') } }
              : w
          )
        );
        await LivingAppsService.updateWerkzeugverwaltungEntry(rid, { status: oldStatus });
      }
    );

    try {
      await LivingAppsService.updateWerkzeugverwaltungEntry(rid, { status: newColumn });
    } catch {
      await fetchAll();
    }
  };

  // Return tool (mark as returned + set status to verfuegbar)
  const returnTool = async (assignmentId: string, toolId: string) => {
    const returnDate = format(clock, 'yyyy-MM-dd');

    // Optimistic
    const oldWerkzeug = werkzeugverwaltung.find(w => w.record_id === toolId);
    setWerkzeugverwaltung(prev =>
      prev.map(w =>
        w.record_id === toolId
          ? { ...w, fields: { ...w.fields, status: lookupOption('werkzeugverwaltung', 'status', 'verfuegbar') } }
          : w
      )
    );

    undoToast(
      tx('Werkzeug zurückgegeben'),
      async () => {
        setWerkzeugverwaltung(prev =>
          prev.map(w =>
            w.record_id === toolId
              ? { ...w, fields: { ...w.fields, status: lookupOption('werkzeugverwaltung', 'status', lookupKey(oldWerkzeug?.fields.status) ?? 'ausgegeben') } }
              : w
          )
        );
      }
    );

    try {
      await Promise.all([
        LivingAppsService.updateWerkzeugzuweisungEntry(assignmentId, { rueckgabedatum: returnDate }),
        LivingAppsService.updateWerkzeugverwaltungEntry(toolId, { status: 'verfuegbar' }),
      ]);
      await fetchAll();
    } catch {
      await fetchAll();
    }
  };

  // Hero: defective + overdue maintenance
  const heroItems = [...defekt, ...werkzeugverwaltung.filter(w => overdueWartung.some(ow => extractRecordId(ow.fields.werkzeug_wartung) === w.record_id))];
  const heroNames = [...new Set(heroItems.map(w => w.fields.werkzeugname ?? '').filter(Boolean))];

  // Chart rows for category distribution
  const chartRows = useMemo<ChartRow<Werkzeugverwaltung>[]>(
    () => werkzeugverwaltung.map(w => ({ id: `werkzeugverwaltung:${w.record_id}`, data: w })),
    [werkzeugverwaltung]
  );

  const hasData = werkzeugverwaltung.length > 0;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
        <p className="text-muted-foreground text-sm">{contextLine}</p>
      </div>

      {hasData ? (
        <DashboardGrid
          variant="wide"
          hero={
            heroItems.length > 0 ? (
              <HeroBanner
                icon={<IconAlertTriangle size={18} />}
                action={{
                  label: tx('Details ansehen'),
                  onClick: () => crud.werkzeugverwaltung.openDetail(heroItems[0]),
                }}
              >
                <b>{namen(heroNames)}</b>{' '}
                {defekt.length > 0 && overdueWartung.length > 0
                  ? tx`— defekt oder Wartung überfällig.`
                  : defekt.length > 0
                  ? tx`— als defekt markiert.`
                  : tx`— Wartung überfällig.`}
              </HeroBanner>
            ) : undefined
          }
          kpis={
            <StatStrip>
              <StatStripItem
                title={tx('Verfügbar')}
                value={verfuegbar.length}
                icon={<IconCircleCheck size={16} className="shrink-0" />}
                tone="success"
                onClick={() => setStatusFilter(f => f === 'verfuegbar' ? null : 'verfuegbar')}
                active={statusFilter === 'verfuegbar'}
              />
              <StatStripItem
                title={tx('Ausgegeben')}
                value={ausgegeben.length}
                icon={<IconPackage size={16} className="shrink-0" />}
                tone={ausgegeben.length > 0 ? 'primary' : 'default'}
                onClick={() => setStatusFilter(f => f === 'ausgegeben' ? null : 'ausgegeben')}
                active={statusFilter === 'ausgegeben'}
              />
              <StatStripItem
                title={tx('In Wartung')}
                value={inWartung.length}
                icon={<IconTool size={16} className="shrink-0" />}
                tone={inWartung.length > 0 ? 'warning' : 'default'}
                onClick={() => setStatusFilter(f => f === 'in_wartung' ? null : 'in_wartung')}
                active={statusFilter === 'in_wartung'}
              />
              <StatStripItem
                title={tx('Defekt')}
                value={defekt.length}
                icon={<IconAlertTriangle size={16} className="shrink-0" />}
                tone={defekt.length > 0 ? 'destructive' : 'default'}
                onClick={() => setStatusFilter(f => f === 'defekt' ? null : 'defekt')}
                active={statusFilter === 'defekt'}
              />
              <StatStripItem
                title={appLabel('mitarbeiterverwaltung')}
                value={mitarbeiterverwaltung.length}
                icon={<IconUsers size={16} className="shrink-0" />}
                tone="default"
              />
            </StatStrip>
          }
          aside={
            <>
              <WorkList
                title={tx('Aktuelle Ausleihen')}
                items={activeAssignments.slice(0, 8).map(z => {
                  const toolId = extractRecordId(z.fields.werkzeug);
                  return {
                    id: z.record_id,
                    title: z.werkzeugName || tx('Werkzeug'),
                    secondLine: (
                      <>
                        <span className="font-medium text-foreground">{z.mitarbeiterName}</span>
                        {z.fields.ausgabedatum && (
                          <span className="text-muted-foreground"> · {tx('seit')} {formatDate(z.fields.ausgabedatum)}</span>
                        )}
                      </>
                    ),
                    action: toolId
                      ? {
                          label: tx('Zurückgeben'),
                          onClick: () => void returnTool(z.record_id, toolId),
                        }
                      : undefined,
                  };
                })}
                onItemClick={id => {
                  const z = enrichedWerkzeugzuweisung.find(x => x.record_id === id);
                  if (z) crud.werkzeugzuweisung.openDetail(z);
                }}
                empty={{
                  text: tx('Aktuell keine Werkzeuge ausgeliehen.'),
                  action: {
                    label: tx('Werkzeug ausgeben'),
                    onClick: () => crud.werkzeugzuweisung.openCreate({}),
                  },
                }}
              />
              <ChartWidget
                title={tx('Werkzeuge nach Kategorie')}
                rows={chartRows}
                dimension={{
                  kind: 'category',
                  label: tx('Kategorie'),
                  accessor: r => r.data.fields.kategorie?.label ?? null,
                }}
              />
            </>
          }
          primary={
            <KanbanWidget
              cards={kanbanCards}
              columns={columns}
              defaultCollapsed={['defekt']}
              onCardClick={card => {
                const rid = card.id.split(':')[1];
                const w = werkzeugverwaltung.find(x => x.record_id === rid);
                if (w) crud.werkzeugverwaltung.openDetail(w);
              }}
              onCardMove={moveCard}
              onAddCard={column => crud.werkzeugverwaltung.openCreate({ status: column })}
            />
          }
        />
      ) : (
        // Empty state
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <IconTool size={48} className="text-muted-foreground" stroke={1.5} />
          <div>
            <h2 className="font-semibold text-lg">{tx('Noch keine Werkzeuge')}</h2>
            <p className="text-muted-foreground text-sm mt-1">{tx('Lege das erste Werkzeug an und starte die Verwaltung.')}</p>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            onClick={() => crud.werkzeugverwaltung.openCreate({})}
          >
            <IconPackage size={16} className="shrink-0" />
            {tx('Erstes Werkzeug anlegen')}
          </button>
        </div>
      )}

      {crud.surfaces}
    </div>
  );
}
