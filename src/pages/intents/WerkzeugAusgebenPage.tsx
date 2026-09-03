/**
 * Werkzeug ausgeben — 4-Schritt-Wizard.
 * Steps: 1) Werkzeug wählen (nur verfügbare) → 2) Mitarbeiter wählen → 3) Ausgabe erfassen → 4) Prüfen & anlegen.
 * Reads: werkzeugverwaltung (gefiltert: status = verfuegbar), mitarbeiterverwaltung.
 * Writes: werkzeugzuweisung (createWerkzeugzuweisungEntry) + werkzeugverwaltung status → 'ausgegeben' (updateWerkzeugverwaltungEntry via run step).
 * Composes: IntentWizardShell, WizardStep, EntitySelectStep, StepNav, SummaryStep, SuccessStep, ChoiceGroup, StatusBadge.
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
import { useStepForm, useJourneySubmit, useRecordSearch, fieldText, fieldLookup, todayIso } from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LivingAppsService } from '@/services/livingAppsService';
import { tx } from '@/i18n';
import { Textarea } from '@/components/ui/textarea';
import { DatePicker } from '@/components/DatePicker';
import { Field } from '@/components/blocks/Field';

const DRAFT_KEY = 'werkzeug-ausgeben';

export default function WerkzeugAusgebenPage() {
  const data = useDashboardData({ omit: ['werkzeugverwaltung', 'mitarbeiterverwaltung'] });
  const [step, setStep] = useState(1);

  // Step 1: Werkzeug — nur verfügbare (client-side filter + server-side vSQL)
  const werkzeuge = useRecordSearch(servicePort, 'werkzeugverwaltung', {
    filter: "r.v_status == 'verfuegbar'",
    where: r => fieldLookup(r, 'status')?.key === 'verfuegbar',
    searchFields: ['werkzeugname', 'werkzeugnummer', 'hersteller'],
    toItem: w => ({
      id: w.id,
      title: fieldText(w, 'werkzeugname') ?? tx('(Kein Name)'),
      subtitle: fieldText(w, 'werkzeugnummer') ?? undefined,
      status: fieldLookup(w, 'status') ?? undefined,
      stats: [
        { label: tx('Kategorie'), value: fieldLookup(w, 'kategorie')?.label ?? '—' },
        { label: tx('Hersteller'), value: fieldText(w, 'hersteller') ?? '—' },
      ],
    }),
  });

  // Step 2: Mitarbeiter — alle (263 records → server-side search)
  const mitarbeiter = useRecordSearch(servicePort, 'mitarbeiterverwaltung', {
    searchFields: ['vorname', 'nachname', 'personalnummer', 'abteilung'],
    toItem: m => ({
      id: m.id,
      title: `${fieldText(m, 'vorname') ?? ''} ${fieldText(m, 'nachname') ?? ''}`.trim() || tx('(Kein Name)'),
      subtitle: fieldText(m, 'abteilung') ?? undefined,
      stats: [
        { label: tx('Personal-Nr.'), value: fieldText(m, 'personalnummer') ?? '—' },
      ],
    }),
  });

  // Step 3: Ausgabe-Formular
  const ausgabeForm = useStepForm('werkzeugzuweisung', {
    steps: {
      werkzeug: 1,
      mitarbeiter: 2,
      ausgabedatum: 3,
      zustand_ausgabe: 3,
      bemerkungen_zuweisung: 3,
    },
    initial: {
      ausgabedatum: todayIso(),
    },
  });

  // Plan: 1) Zuweisung anlegen, 2) Werkzeug-Status auf 'ausgegeben' setzen
  const submit = useJourneySubmit(
    servicePort,
    [
      {
        key: 'zuweisung',
        entity: 'werkzeugzuweisung',
        form: ausgabeForm,
        primary: true,
        values: {
          werkzeug: ausgabeForm.get('werkzeug') as string,
          mitarbeiter: ausgabeForm.get('mitarbeiter') as string,
        },
      },
      {
        key: 'status_update',
        needs: ['zuweisung'],
        run: async () => {
          const werkzeugId = ausgabeForm.get('werkzeug') as string;
          if (werkzeugId) {
            await LivingAppsService.updateWerkzeugverwaltungEntry(werkzeugId, { status: 'ausgegeben' });
          }
        },
      },
    ],
    { draftKey: DRAFT_KEY }
  );

  const restart = () => {
    submit.reset();
    ausgabeForm.reset();
    setStep(1);
  };

  const selectedWerkzeugId = ausgabeForm.get('werkzeug') as string | undefined;
  const selectedMitarbeiterId = ausgabeForm.get('mitarbeiter') as string | undefined;

  return (
    <IntentWizardShell
      title={tx('Werkzeug ausgeben')}
      currentStep={step}
      onStepChange={setStep}
      loading={data.loading}
      error={data.error}
      onRetry={data.fetchAll}
      forms={[ausgabeForm]}
      draftKey={DRAFT_KEY}
      intro={{
        description: tx('Ein verfügbares Werkzeug einem Mitarbeiter zuweisen.'),
        needs: [tx('Werkzeugname oder Inventarnummer'), tx('Name des Mitarbeiters')],
      }}
    >
      {/* Schritt 1: Werkzeug wählen */}
      <WizardStep
        label={tx('Werkzeug')}
        description={tx('Nur verfügbare Werkzeuge werden angezeigt.')}
      >
        <EntitySelectStep
          {...werkzeuge.select}
          selectedId={selectedWerkzeugId}
          onSelect={id => {
            ausgabeForm.set('werkzeug', id, werkzeuge.labelOf(id));
            setStep(2);
          }}
          searchPlaceholder={tx('Werkzeugname, Inventarnummer oder Hersteller …')}
          emptyText={tx('Keine verfügbaren Werkzeuge gefunden.')}
          avatar="none"
        />
      </WizardStep>

      {/* Schritt 2: Mitarbeiter wählen */}
      <WizardStep
        label={tx('Mitarbeiter')}
        description={tx('Mitarbeiter auswählen, dem das Werkzeug übergeben wird.')}
      >
        <EntitySelectStep
          {...mitarbeiter.select}
          selectedId={selectedMitarbeiterId}
          onSelect={id => {
            ausgabeForm.set('mitarbeiter', id, mitarbeiter.labelOf(id));
            setStep(3);
          }}
          searchPlaceholder={tx('Name, Personalnummer oder Abteilung …')}
          emptyText={tx('Kein Mitarbeiter gefunden.')}
        />
      </WizardStep>

      {/* Schritt 3: Ausgabe erfassen */}
      <WizardStep
        label={tx('Ausgabe')}
        description={tx('Datum und Zustand bei der Übergabe festhalten.')}
      >
        {step === 3 && !selectedWerkzeugId ? (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Bitte zuerst ein Werkzeug wählen.')}
          </StepNav>
        ) : (
          <div className="space-y-5">
            {selectedWerkzeugId && (
              <div className="rounded-2xl border bg-secondary/40 p-4 flex flex-col gap-1">
                <span className="text-sm font-medium text-foreground">
                  {werkzeuge.labelOf(selectedWerkzeugId)}
                </span>
                {(() => {
                  const rec = werkzeuge.recordOf(selectedWerkzeugId);
                  const kat = rec ? fieldLookup(rec, 'kategorie') : null;
                  return kat ? (
                    <span className="text-xs text-muted-foreground">{kat.label}</span>
                  ) : null;
                })()}
              </div>
            )}

            <Field form={ausgabeForm} name="ausgabedatum">
              <DatePicker {...ausgabeForm.date('ausgabedatum')} />
            </Field>

            <Field form={ausgabeForm} name="zustand_ausgabe">
              <ChoiceGroup {...ausgabeForm.choice('zustand_ausgabe')} />
            </Field>

            <Field form={ausgabeForm} name="bemerkungen_zuweisung">
              <Textarea {...ausgabeForm.field('bemerkungen_zuweisung')} rows={3} placeholder={tx('Optionale Bemerkungen …')} />
            </Field>

            <StepNav
              onNext={() => ausgabeForm.validate(['ausgabedatum', 'zustand_ausgabe'])}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        )}
      </WizardStep>

      {/* Schritt 4: Prüfen & anlegen */}
      <WizardStep label={tx('Prüfen')}>
        {!submit.done ? (
          <SummaryStep
            forms={[ausgabeForm]}
            submit={submit}
            whatHappensNext={tx('Die Zuweisung wird angelegt und der Werkzeugstatus auf „Ausgegeben" gesetzt.')}
            confirmLabel={tx('Werkzeug ausgeben')}
          />
        ) : null}
      </WizardStep>

      {/* Erfolgsmeldung */}
      {submit.result && (
        <SuccessStep
          result={submit.result}
          forms={[ausgabeForm]}
          title={tx('Werkzeug ausgegeben')}
          whatHappensNext={tx('Für die Rückgabe den Ablauf „Werkzeug zurücknehmen" nutzen.')}
          next={[
            { label: tx('Weiteres Werkzeug ausgeben'), onClick: restart },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
