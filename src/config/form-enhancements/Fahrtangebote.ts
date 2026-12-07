// Auto-generated. Per-entity form-enhancements config for "Fahrtangebote".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["fahrer_vorname", "fahrer_nachname"]}, "email", "telefon", "telefon_ausblenden", "spiel", "abfahrtsort", "freie_plaetze", "mitgliedsnummer_pruefung"],
  defaults: {
    'freie_plaetze': { kind: 'literal', value: 3 },
  },
  computed: {},
  numberFields: {
    'freie_plaetze': { max: 8 },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
