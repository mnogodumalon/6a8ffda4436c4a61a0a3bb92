import type { Wartungsprotokoll, Werkzeugzuweisung } from './app';

export type EnrichedWerkzeugzuweisung = Werkzeugzuweisung & {
  werkzeugName: string;
  mitarbeiterName: string;
};

export type EnrichedWartungsprotokoll = Wartungsprotokoll & {
  werkzeug_wartungName: string;
  prueferName: string;
};
