/**
 * Wartung erfassen — 5-Schritt-Wizard.
 * Steps: 1) Werkzeug wählen → 2) Prüfer wählen → 3) Wartungsdetails → 4) Werkzeug-Status → 5) Prüfen & anlegen.
 * Reads: werkzeugverwaltung, mitarbeiterverwaltung. Writes: wartungsprotokoll (createWartungsprotokollEntry), werkzeugverwaltung (updateWerkzeugverwaltungEntry).
 * Composes: IntentWizardShell, EntitySelectStep, ChoiceGroup, Field, Bound, StepNav, SummaryStep, SuccessStep, StatusBadge.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Field } from '@/components/blocks/Field';
import { Bound } from '@/components/blocks/Bound';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { useStepForm, useJourneySubmit, useRecordSearch, fieldText, fieldLookup, todayIso } from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { tx } from '@/i18n';

export default function WartungErfassenPage() {
  const data = useDashboardData({ omit: ['werkzeugverwaltung', 'mitarbeiterverwaltung', 'wartungsprotokoll'] });

  const werkzeuge = useRecordSearch(servicePort, 'werkzeugverwaltung', {
    searchFields: ['werkzeugname', 'werkzeugnummer', 'hersteller'],
    toItem: w => ({
      id: w.id,
      title: fieldText(w, 'werkzeugname'),
      subtitle: fieldText(w, 'werkzeugnummer'),
      status: fieldLookup(w, 'status') ?? undefined,
      stats: [
        { label: tx('Kategorie'), value: fieldText(w, 'kategorie') },
        { label: tx('Hersteller'), value: fieldText(w, 'hersteller') },
      ],
    }),
  });

  const pruefer = useRecordSearch(servicePort, 'mitarbeiterverwaltung', {
    searchFields: ['vorname', 'nachname', 'personalnummer', 'abteilung'],
    toItem: m => ({
      id: m.id,
      title: `${fieldText(m, 'vorname')} ${fieldText(m, 'nachname')}`.trim(),
      subtitle: fieldText(m, 'abteilung'),
    }),
  });

  const [step, setStep] = useState(1);

  const protokoll = useStepForm('wartungsprotokoll', {
    steps: {
      wartungsart: 3,
      wartungsdatum: 3,
      befund: 3,
      kosten: 3,
      naechste_wartung: 3,
      bemerkungen_wartung: 3,
    },
    initial: { wartungsdatum: todayIso() },
  });

  // Status step form — only the status field from werkzeugverwaltung
  const statusForm = useStepForm('werkzeugverwaltung', {
    steps: { status: 4 },
    required: { status: true },
  });

  // Track picked IDs in local state (not form fields — these are applookup selects, not text inputs)
  const [werkzeugId, setWerkzeugId] = useState<string | null>(null);
  const [werkzeugName, setWerkzeugName] = useState<string>('');
  const [prueferId, setPrueferId] = useState<string | null>(null);
  const [prueferName, setPrueferName] = useState<string>('');

  const submit = useJourneySubmit(servicePort, [
    {
      key: 'protokoll',
      entity: 'wartungsprotokoll',
      form: protokoll,
      primary: true,
      values: {
        werkzeug_wartung: werkzeugId ?? '',
        pruefer: prueferId ?? '',
      },
    },
    {
      key: 'statusUpdate',
      run: async () => {
        const newStatus = statusForm.get('status') as string | null;
        if (werkzeugId && newStatus) {
          return LivingAppsService.updateWerkzeugverwaltungEntry(werkzeugId, { status: newStatus });
        }
      },
    },
  ], { draftKey: 'wartung-erfassen' });

  const restart = () => {
    submit.reset();
    protokoll.reset();
    statusForm.reset();
    setWerkzeugId(null);
    setWerkzeugName('');
    setPrueferId(null);
    setPrueferName('');
    setStep(1);
  };

  const selectedWerkzeugRec = werkzeugId ? werkzeuge.recordOf(werkzeugId) : null;
  const currentStatus = selectedWerkzeugRec ? fieldLookup(selectedWerkzeugRec, 'status') : null;

  const statusOptions = LOOKUP_OPTIONS['werkzeugverwaltung']?.['status'] ?? [];
  const postMaintenanceStatuses = statusOptions.filter(o =>
    (['verfuegbar', 'geprueft', 'in_wartung', 'defekt'] as string[]).includes(o.key)
  );

  // Extra summary items for the picked records (applookup refs, not form fields)
  const werkzeugFieldId = `werkzeug-pick`;
  const prueferFieldId = `pruefer-pick`;

  return (
    <IntentWizardShell
      title={tx('Wartung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      loading={data.loading}
      error={data.error}
      onRetry={data.fetchAll}
      forms={[protokoll, statusForm]}
      draftKey="wartung-erfassen"
      intro={{
        description: tx('Wartungsprotokoll für ein Werkzeug anlegen und Status aktualisieren.'),
        needs: [tx('Werkzeug'), tx('Prüfer'), tx('Wartungsart und Befund')],
      }}
    >
      {/* Step 1 — Werkzeug wählen */}
      <WizardStep
        label={tx('Werkzeug')}
        description={tx('Werkzeug auswählen, für das die Wartung erfasst wird.')}
      >
        <EntitySelectStep
          {...werkzeuge.select}
          selectedId={werkzeugId ?? undefined}
          onSelect={id => {
            const rec = werkzeuge.recordOf(id);
            setWerkzeugId(id);
            setWerkzeugName(rec ? fieldText(rec, 'werkzeugname') : (werkzeuge.labelOf(id) ?? id));
            setStep(2);
          }}
          searchPlaceholder={tx('Werkzeugname, Nummer oder Hersteller suchen …')}
          emptyText={tx('Kein Werkzeug gefunden.')}
        />
      </WizardStep>

      {/* Step 2 — Prüfer wählen */}
      <WizardStep
        label={tx('Prüfer')}
        description={tx('Mitarbeiter auswählen, der die Wartung durchgeführt hat.')}
      >
        {werkzeugId ? (
          <EntitySelectStep
            {...pruefer.select}
            selectedId={prueferId ?? undefined}
            onSelect={id => {
              setPrueferId(id);
              setPrueferName(pruefer.labelOf(id) ?? id);
              setStep(3);
            }}
            searchPlaceholder={tx('Name, Personalnummer oder Abteilung suchen …')}
            emptyText={tx('Kein Mitarbeiter gefunden.')}
          />
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Bitte zuerst ein Werkzeug auswählen.')}
          </StepNav>
        )}
      </WizardStep>

      {/* Step 3 — Wartungsdetails */}
      <WizardStep
        label={tx('Wartungsdetails')}
        description={tx('Wartungsart, Ergebnis und Kosten festhalten.')}
      >
        {werkzeugId && prueferId ? (
          <div className="space-y-5">
            <Field form={protokoll} name="wartungsart">
              <ChoiceGroup {...protokoll.choice('wartungsart')} />
            </Field>
            <Bound form={protokoll} name="wartungsdatum" />
            <Bound form={protokoll} name="befund" rows={4} />
            <Bound form={protokoll} name="kosten" hint={tx('Optional — in EUR')} />
            <Bound form={protokoll} name="naechste_wartung" />
            <Bound form={protokoll} name="bemerkungen_wartung" rows={3} />
            <StepNav
              onBack={() => setStep(2)}
              onNext={() => protokoll.validate(['wartungsart', 'wartungsdatum'])}
              nextStepLabel={tx('Status')}
            />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Bitte zuerst Werkzeug und Prüfer auswählen.')}
          </StepNav>
        )}
      </WizardStep>

      {/* Step 4 — Werkzeug-Status aktualisieren */}
      <WizardStep
        label={tx('Status')}
        description={tx('Werkzeug-Status nach der Wartung festlegen.')}
      >
        {werkzeugId ? (
          <div className="space-y-5">
            {currentStatus && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-secondary">
                <span className="text-sm text-muted-foreground">{tx('Aktueller Status:')}</span>
                <StatusBadge statusKey={currentStatus.key} label={currentStatus.label} />
              </div>
            )}
            <Field form={statusForm} name="status" label={tx('Neuer Status')}>
              <ChoiceGroup
                {...statusForm.choice('status')}
                options={postMaintenanceStatuses}
              />
            </Field>
            <StepNav
              onBack={() => setStep(3)}
              onNext={() => statusForm.validate(['status'])}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Bitte zuerst ein Werkzeug auswählen.')}
          </StepNav>
        )}
      </WizardStep>

      {/* Step 5 — Prüfen & anlegen */}
      <WizardStep label={tx('Prüfen')}>
        {!submit.done && (
          <SummaryStep
            forms={[protokoll, statusForm]}
            submit={submit}
            whatHappensNext={tx('Das Wartungsprotokoll wird angelegt und der Werkzeug-Status aktualisiert.')}
            items={[
              {
                key: 'werkzeug_wartung',
                label: tx('Werkzeug'),
                value: werkzeugName,
                step: 1,
                keys: ['werkzeug_wartung'],
                fieldId: werkzeugFieldId,
              },
              {
                key: 'pruefer',
                label: tx('Prüfer'),
                value: prueferName,
                step: 2,
                keys: ['pruefer'],
                fieldId: prueferFieldId,
              },
            ]}
          />
        )}
      </WizardStep>

      {submit.result && (
        <SuccessStep
          result={submit.result}
          forms={[protokoll, statusForm]}
          next={[
            { label: tx('Weitere Wartung erfassen'), onClick: restart },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Das Protokoll erscheint in der Wartungsübersicht des Werkzeugs.')}
        />
      )}
    </IntentWizardShell>
  );
}
