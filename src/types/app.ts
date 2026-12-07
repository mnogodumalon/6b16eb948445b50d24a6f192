// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Mitglieder {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mitgliedsnummer?: string;
    vorname?: string;
    nachname?: string;
  };
}

export interface Spielliste {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mannschaft?: string;
    gegner?: string;
    spielort?: string;
    spieltermin?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Fahrtangebote {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    fahrer_vorname?: string;
    fahrer_nachname?: string;
    telefon?: string;
    telefon_ausblenden?: boolean;
    email?: string;
    spiel?: RecordUrl; // applookup -> URL zu 'Spielliste' Record
    abfahrtsort?: string;
    freie_plaetze?: number;
    mitgliedsnummer_pruefung?: string;
  };
}

export const APP_IDS = {
  MITGLIEDER: '6b16eb6169a95bc106263d9a',
  SPIELLISTE: '6b16eb6f2f65e6c303f86013',
  FAHRTANGEBOTE: '6b16eb7721146da44b39282f',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'mitglieder': {
    'mitgliedsnummer': 'string/text',
    'vorname': 'string/text',
    'nachname': 'string/text',
  },
  'spielliste': {
    'mannschaft': 'string/text',
    'gegner': 'string/text',
    'spielort': 'string/text',
    'spieltermin': 'date/datetimeminute',
  },
  'fahrtangebote': {
    'fahrer_vorname': 'string/text',
    'fahrer_nachname': 'string/text',
    'telefon': 'string/tel',
    'telefon_ausblenden': 'bool',
    'email': 'string/email',
    'spiel': 'applookup/select',
    'abfahrtsort': 'string/text',
    'freie_plaetze': 'number',
    'mitgliedsnummer_pruefung': 'string/text',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMitglieder = StripLookup<Mitglieder['fields']>;
export type CreateSpielliste = StripLookup<Spielliste['fields']>;
export type CreateFahrtangebote = StripLookup<Fahrtangebote['fields']>;