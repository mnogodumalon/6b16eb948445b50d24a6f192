import type { EnrichedFahrtangebote } from '@/types/enriched';
import type { Fahrtangebote, Spielliste } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface FahrtangeboteMaps {
  spiellisteMap: Map<string, Spielliste>;
}

export function enrichFahrtangebote(
  fahrtangebote: Fahrtangebote[],
  maps: FahrtangeboteMaps
): EnrichedFahrtangebote[] {
  return fahrtangebote.map(r => ({
    ...r,
    spielName: resolveDisplay(r.fields.spiel, maps.spiellisteMap, 'mannschaft'),
  }));
}
