import type { Fahrtangebote } from './app';

export type EnrichedFahrtangebote = Fahrtangebote & {
  spielName: string;
};
