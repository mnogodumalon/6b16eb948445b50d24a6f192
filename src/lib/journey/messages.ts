/**
 * Required-field messages — WRITTEN BY THE BUILD AGENT, never by a heuristic.
 *
 * The layer knows two things about an empty required field: that it is
 * required and what its label is. Out of that it can only say „„Anreise" ist
 * ein Pflichtfeld". What the person should do instead („Bitte einen Gast
 * auswählen.") is meaning, and meaning is the agent's: the Phase-2 orchestrator
 * writes one short instruction per required field — what is needed, not why — to
 * `.intents-staging/messages.json`, the integration step validates it against
 * the app metadata and renders it into the block below. Scaffold updates keep
 * the block. Do not edit outside the markers.
 *
 * Every door reads this and nothing else: `useStepForm` (flows and public
 * pages), the generated {Entity}Dialog and the public form's server-error line.
 * A field without a sentence falls back to the label sentence — never to a
 * bare „Dieses Feld ist erforderlich".
 *
 * Required fields per entity (from the base view):
 *   - mitglieder: mitgliedsnummer (Mitgliedsnummer), vorname (Vorname), nachname (Nachname)
 *   - spielliste: mannschaft (Jugendmannschaft), gegner (Gegner), spieltermin (Datum und Uhrzeit des Spiels)
 *   - fahrtangebote: fahrer_vorname (Vorname), fahrer_nachname (Nachname), telefon (Telefonnummer), email (E-Mail), spiel (Spiel), abfahrtsort (Abfahrtsort), freie_plaetze (Freie Plätze), mitgliedsnummer_pruefung (Deine Mitgliedsnummer)
 */
import { t, tx } from '@/i18n';
import { labelOf, type EntityKey } from './rules';

/** The writable fields of each entity — the keys a message may address (generated). */
export interface MessageFields {
  "mitglieder": "mitgliedsnummer" | "vorname" | "nachname";
  "spielliste": "mannschaft" | "gegner" | "spielort" | "spieltermin";
  "fahrtangebote": "fahrer_vorname" | "fahrer_nachname" | "telefon" | "telefon_ausblenden" | "email" | "spiel" | "abfahrtsort" | "freie_plaetze" | "mitgliedsnummer_pruefung";
}
export type MessageFieldKey<E extends EntityKey> = E extends keyof MessageFields ? MessageFields[E] : never;

export const REQUIRED_MESSAGES: { [E in EntityKey]?: Partial<Record<MessageFieldKey<E>, string>> } = {
  // <custom:messages>
  mitglieder: { mitgliedsnummer: "Bitte die Mitgliedsnummer eingeben.", vorname: "Bitte den Vornamen eingeben.", nachname: "Bitte den Nachnamen eingeben." },
  spielliste: { mannschaft: "Bitte die Jugendmannschaft eingeben.", gegner: "Bitte den Gegner eingeben.", spieltermin: "Bitte Datum und Uhrzeit des Spiels wählen." },
  fahrtangebote: { fahrer_vorname: "Bitte den Vornamen eingeben.", fahrer_nachname: "Bitte den Nachnamen eingeben.", telefon: "Bitte die Telefonnummer eingeben.", email: "Bitte die E-Mail-Adresse eingeben.", spiel: "Bitte ein Spiel auswählen.", abfahrtsort: "Bitte den Abfahrtsort eingeben.", freie_plaetze: "Bitte die Anzahl freier Plätze eingeben.", mitgliedsnummer_pruefung: "Bitte die Mitgliedsnummer eingeben." },
  // </custom:messages>
};

/** The sentence shown when `key` of `entity` is required and empty — the
 *  agent's own text (translated at runtime like every page string), else the
 *  label sentence. Call it while rendering, not at module scope. */
export function requiredMessage(entity: EntityKey, key: string): string {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  if (own && own.trim()) return tx(own);
  return t('v_required', { label: labelOf(entity, key) });
}

/** True when the agent wrote a sentence for the field. */
export function hasOwnMessage(entity: EntityKey, key: string): boolean {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  return Boolean(own && own.trim());
}
