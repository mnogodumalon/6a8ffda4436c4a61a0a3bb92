/**
 * Werkzeug zurückgeben — 3-Schritt-Wizard.
 * Steps: 1) Offene Zuweisung wählen → 2) Rückgabe erfassen → 3) Prüfen & abschließen.
 * Reads: werkzeugzuweisung (gefiltert: kein Rückgabedatum via useRecordSearch),
 *        werkzeugverwaltung + mitarbeiterverwaltung (Maps für Displaynamen).
 * Writes: werkzeugzuweisung (updateWerkzeugzuweisungEntry — rueckgabedatum + zustand_rueckgabe + bemerkungen_zuweisung),
 *         werkzeugverwaltung (updateWerkzeugverwaltungEntry — status → 'verfuegbar').
 * Composes: IntentWizardShell, WizardStep, EntitySelectStep, StepNav, SummaryStep, SuccessStep, ChoiceGroup.
 */
import { useState } from 'react';
import { format } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { Field } from '@/components/blocks/Field';
import { DatePicker } from '@/components/DatePicker';
import {
  useStepForm,
  useJourneySubmit,
  useRecordSearch,
  fieldDate,
  fieldRef,
  todayIso,
} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LivingAppsService } from '@/services/livingAppsService';
import { tx } from '@/i18n';
import { Textarea } from '@/components/ui/textarea';

export default function WerkzeugZurueckgabenPage() {
  // Lade die Lookup-Maps für Werkzeug- und Mitarbeiternamen; die Zuweisungsliste
  // kommt über useRecordSearch (server-gefiltert auf offene Zuweisungen).
  const data = useDashboardData({ omit: ['werkzeugzuweisung'] });
  const { werkzeugverwaltungMap, mitarbeiterverwaltungMap } = data;

  // Offene Zuweisungen: Werkzeugzuweisung ist eine Link-Entität ohne eigene
  // Textsuchfelder → searchFields: [] + filter hält die Menge klein.
  const zuweisungen = useRecordSearch(servicePort, 'werkzeugzuweisung', {
    filter: 'r.v_rueckgabedatum is None',
    where: r => !fieldDate(r, 'rueckgabedatum'),
    searchFields: [],
    toItem: r => {
      const werkzeugId = fieldRef(r, 'werkzeug');
      const mitarbeiterId = fieldRef(r, 'mitarbeiter');
      const werkzeug = werkzeugId ? werkzeugverwaltungMap.get(werkzeugId) : undefined;
      const mitarbeiter = mitarbeiterId ? mitarbeiterverwaltungMap.get(mitarbeiterId) : undefined;
      const werkzeugName = werkzeug
        ? [werkzeug.fields.werkzeugname, werkzeug.fields.werkzeugnummer].filter(Boolean).join(' · ')
        : tx('Unbekanntes Werkzeug');
      const mitarbeiterName = mitarbeiter
        ? [mitarbeiter.fields.vorname, mitarbeiter.fields.nachname].filter(Boolean).join(' ')
        : tx('Unbekannte Person');
      const ausgabedatum = fieldDate(r, 'ausgabedatum');
      return {
        id: r.id,
        title: werkzeugName,
        subtitle: mitarbeiterName,
        avatar: 'none' as const,
        stats: ausgabedatum
          ? [{ label: tx('Ausgegeben am'), value: format(new Date(ausgabedatum), 'dd.MM.yyyy') }]
          : [],
      };
    },
  });

  const [step, setStep] = useState(1);

  // Formular für Schritt 2 — nur die Rückgabefelder der bestehenden Zuweisung.
  // _zuweisungId, _werkzeugId, _werkzeugName, _mitarbeiterName sind interne
  // Kontextfelder (Unterstrich-Präfix), die nicht an die API gesendet werden.
  const rueckgabeForm = useStepForm('werkzeugzuweisung', {
    initial: { rueckgabedatum: todayIso() },
    steps: {
      rueckgabedatum: 2,
      zustand_rueckgabe: 2,
      bemerkungen_zuweisung: 2,
    },
  });

  // Plan: zwei run-Schritte (Update-only Journey)
  // Schritt a) Zuweisung mit Rückgabedaten abschließen
  // Schritt b) Werkzeug wieder auf 'verfuegbar' setzen
  const submit = useJourneySubmit(servicePort, [
    {
      key: 'zuweisung',
      run: async () => {
        const zuweisungId = rueckgabeForm.get('_zuweisungId') as string;
        return LivingAppsService.updateWerkzeugzuweisungEntry(zuweisungId, {
          rueckgabedatum: rueckgabeForm.get('rueckgabedatum') as string,
          zustand_rueckgabe: rueckgabeForm.get('zustand_rueckgabe') as string,
          bemerkungen_zuweisung: (rueckgabeForm.get('bemerkungen_zuweisung') as string) || undefined,
        });
      },
    },
    {
      key: 'werkzeugstatus',
      run: async () => {
        const werkzeugId = rueckgabeForm.get('_werkzeugId') as string;
        if (!werkzeugId) return;
        return LivingAppsService.updateWerkzeugverwaltungEntry(werkzeugId, {
          status: 'verfuegbar',
        });
      },
    },
  ], { draftKey: 'werkzeug-zurueckgaben' });

  const restart = () => {
    submit.reset();
    rueckgabeForm.reset();
    setStep(1);
  };

  return (
    <IntentWizardShell
      title={tx('Werkzeug zurückgeben')}
      currentStep={step}
      onStepChange={setStep}
      loading={data.loading}
      error={data.error}
      onRetry={data.fetchAll}
      forms={[rueckgabeForm]}
      draftKey="werkzeug-zurueckgaben"
      intro={{
        description: tx('Eine offene Zuweisung abschließen und das Werkzeug wieder freigeben.'),
        needs: [tx('Offene Werkzeugzuweisung'), tx('Zustand bei Rückgabe')],
      }}
    >
      {/* Schritt 1: Offene Zuweisung wählen */}
      <WizardStep
        label={tx('Zuweisung')}
        heading={tx('Offene Zuweisung wählen')}
        description={tx('Nur Zuweisungen ohne Rückgabedatum werden angezeigt.')}
      >
        <EntitySelectStep
          {...zuweisungen.select}
          selectedId={rueckgabeForm.get('_zuweisungId') as string}
          emptyText={tx('Keine offenen Zuweisungen vorhanden.')}
          onSelect={id => {
            const rec = zuweisungen.recordOf(id);
            const werkzeugId = rec ? fieldRef(rec, 'werkzeug') : null;
            const mitarbeiterId = rec ? fieldRef(rec, 'mitarbeiter') : null;

            // Werkzeug- und Mitarbeiterdaten aus den Maps auslösen
            const werkzeug = werkzeugId ? werkzeugverwaltungMap.get(werkzeugId) : undefined;
            const mitarbeiter = mitarbeiterId ? mitarbeiterverwaltungMap.get(mitarbeiterId) : undefined;
            const werkzeugName = werkzeug
              ? [werkzeug.fields.werkzeugname, werkzeug.fields.werkzeugnummer].filter(Boolean).join(' · ')
              : tx('Unbekanntes Werkzeug');
            const mitarbeiterName = mitarbeiter
              ? [mitarbeiter.fields.vorname, mitarbeiter.fields.nachname].filter(Boolean).join(' ')
              : '';

            rueckgabeForm.set('_zuweisungId', id, id);
            if (werkzeugId) rueckgabeForm.set('_werkzeugId', werkzeugId, werkzeugId);
            rueckgabeForm.set('_werkzeugName', werkzeugName, werkzeugName);
            rueckgabeForm.set('_mitarbeiterName', mitarbeiterName, mitarbeiterName);
            setStep(2);
          }}
        />
      </WizardStep>

      {/* Schritt 2: Rückgabedetails erfassen */}
      <WizardStep
        label={tx('Rückgabe')}
        heading={tx('Rückgabe erfassen')}
        description={tx('Datum, Zustand und optionale Bemerkungen zur Rückgabe festhalten.')}
      >
        {rueckgabeForm.get('_zuweisungId') ? (
          <div className="space-y-5">
            {/* Ausgewähltes Werkzeug + Mitarbeiter als Kontext */}
            {(() => {
              const wName = rueckgabeForm.get('_werkzeugName') as string;
              const mName = rueckgabeForm.get('_mitarbeiterName') as string;
              return (
                <div className="rounded-xl bg-secondary px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-medium text-foreground">{wName}</span>
                  {mName && (
                    <span className="text-muted-foreground">
                      {tx('von')} {mName}
                    </span>
                  )}
                  <StatusBadge statusKey="ausgegeben" label={tx('Ausgegeben')} />
                </div>
              );
            })()}

            <Field form={rueckgabeForm} name="rueckgabedatum">
              <DatePicker {...rueckgabeForm.date('rueckgabedatum')} />
            </Field>

            <Field form={rueckgabeForm} name="zustand_rueckgabe">
              <ChoiceGroup {...rueckgabeForm.choice('zustand_rueckgabe')} />
            </Field>

            <Field form={rueckgabeForm} name="bemerkungen_zuweisung">
              <Textarea {...rueckgabeForm.field('bemerkungen_zuweisung')} rows={3} />
            </Field>

            <StepNav
              onBack={() => setStep(1)}
              onNext={() => rueckgabeForm.validate(['rueckgabedatum', 'zustand_rueckgabe'])}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Bitte zuerst eine Zuweisung aus Schritt 1 wählen.')}
          </StepNav>
        )}
      </WizardStep>

      {/* Schritt 3: Zusammenfassung & Bestätigung */}
      <WizardStep label={tx('Prüfen')}>
        {!submit.done && (
          <SummaryStep
            forms={[rueckgabeForm]}
            submit={submit}
            whatHappensNext={tx('Die Zuweisung wird abgeschlossen und das Werkzeug steht wieder als verfügbar zur Verfügung.')}
            items={[
              {
                key: 'werkzeug',
                label: tx('Werkzeug'),
                value: rueckgabeForm.get('_werkzeugName') as string,
                keys: ['_zuweisungId'],
                fieldId: '_werkzeugName',
              },
              {
                key: 'mitarbeiter',
                label: tx('Mitarbeiter'),
                value: rueckgabeForm.get('_mitarbeiterName') as string,
                keys: ['_zuweisungId'],
                fieldId: '_mitarbeiterName',
              },
            ]}
          />
        )}
      </WizardStep>

      {/* Erfolgsschritt */}
      {submit.result && (
        <SuccessStep
          result={submit.result}
          forms={[rueckgabeForm]}
          verb="updated"
          actions={{ copy: false, print: false }}
          whatHappensNext={tx('Das Werkzeug ist jetzt wieder verfügbar und kann neu zugewiesen werden.')}
          next={[
            { label: tx('Weitere Rückgabe'), onClick: restart },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
