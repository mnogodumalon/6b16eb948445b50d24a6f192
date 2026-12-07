/**
 * useMitfahrboersePage — the workings of the public page „mitfahrboerse“, generated from the plan.
 *
 * Mitglieder bieten eine Fahrt zu einem kommenden Spiel an: Name, Telefon, E-Mail, Spiel aus der Spielliste, Abfahrtsort, freie Plätze und Mitgliedsnummer. Das Angebot wird nur gespeichert, wenn die Mitgliedsnummer zu einem Mitglied passt. Die Seite zeigt nur Spiele mit kommendem Termin und die Liste aller Angebote mit Name, E-Mail, Spiel, Abfahrtsort und freien Plätzen.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port,
 * reads no link and sends nothing itself.
 *
 *   const page = useMitfahrboersePage();
 *   switch (page.state) { case 'open': …; case 'sent': …; case 'empty': …; … }
 *
 * States: loading · unavailable (not published, or it could not be read — `retry`) ·
 * missing-link (opened without its record, or the record is gone) · empty (nothing to answer
 * right now) · open (the visitor makes the entry) · sent (just sent — `entry.another()`).
 */
import type { JourneyRecord } from '@/lib/journey';
import { usePublicEntry, type PublicEntryView } from '@/lib/journey/usePublicEntry';
import type { EntityKey } from '@/lib/journey/rules';
import type { PublicPageBase } from '@/lib/journey/usePublicPage';
import { frameHeading, frameState, usePageFacts, usePageFrame } from '@/lib/journey/pageFrame';
import { ENTRIES } from '@/config/entries';

export const MitfahrboerseSlug = 'mitfahrboerse';

export type MitfahrboerseState = 'loading' | 'unavailable' | 'missing-link' | 'empty' | 'open' | 'sent';
export type MitfahrboerseFactKey = never;

export interface MitfahrboerseFact {
  key: MitfahrboerseFactKey;
  /** the field's label in the structure */
  label: string;
  /** the value as text (dates and choices formatted); never empty — an empty field is no fact */
  text: string;
}

export interface MitfahrboersePage {
  state: MitfahrboerseState;
  /** the link record's name, else the page's own title */
  heading: string;
  /** the page's sentence under the heading (the owner's words, Seitenverwaltung) */
  lead: string;
  /** what the page says about its link record, in the plan's order; only filled fields */
  facts: MitfahrboerseFact[];
  fact(key: MitfahrboerseFactKey): string;
  /** the link record, once read */
  record: JourneyRecord | null;
  /** the entry: the shown record, the visitor's input and send, what was sent, the entries so far */
  entry: PublicEntryView;
  retry(): void;
  base: PublicPageBase;
}

const FACTS: Array<{ key: MitfahrboerseFactKey; label: string }> = [];
const HEAD: EntityKey | null = null;
/** the design's steps: the visitor fields each step asks — [] = one card (checked against the page before the code) */
const STEPS: string[][] = [["fahrer_vorname", "fahrer_nachname", "mitgliedsnummer_pruefung"], ["telefon", "telefon_ausblenden", "email"], ["abfahrtsort", "freie_plaetze"]];
/** the design's last step „Alles richtig?“ before the send */
const REVIEW = false;

export function useMitfahrboersePage(): MitfahrboersePage {
  // the frame (base, door, link record, facts), then the page's one section with its send
  const frame = usePageFrame(MitfahrboerseSlug, HEAD);
  const { base, record } = frame;
  const entry = usePublicEntry({ port: base.port, spec: ENTRIES[MitfahrboerseSlug], linkedId: base.linkedId, draftKey: MitfahrboerseSlug, steps: STEPS, review: REVIEW });
  const { facts, fact } = usePageFacts(record, FACTS);
  const state: MitfahrboerseState = frameState(base, frame.head)
    ?? (entry.status === 'loading' ? 'loading'
      : entry.status === 'error' ? 'unavailable'
        : entry.status === 'done' ? 'sent'
          : entry.status === 'empty' ? 'empty' : 'open');
  return {
    state,
    heading: frameHeading(base, record, null),
    lead: base.description,
    facts,
    fact,
    record,
    entry,
    retry: () => { frame.reloadHead(); entry.reload(); },
    base,
  };
}
