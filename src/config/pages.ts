/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "mitfahrboerse": {
    "slug": "mitfahrboerse",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [
      {
        "role": "subject",
        "entity": "spielliste",
        "parentRef": null,
        "mode": "all",
        "conditions": [],
        "maxRecords": null,
        "title": "gegner",
        "body": [
          "mannschaft",
          "spielort"
        ],
        "scopedByDoor": false
      },
      {
        "role": "entries",
        "entity": "fahrtangebote",
        "columns": [
          "fahrer_vorname",
          "fahrer_nachname",
          "email",
          "abfahrtsort",
          "freie_plaetze"
        ],
        "by": "shown",
        "ref": "spiel"
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "fahrtangebote",
        "fields": [
          {
            "key": "fahrer_vorname",
            "required": true
          },
          {
            "key": "fahrer_nachname",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "telefon_ausblenden",
            "required": false
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "abfahrtsort",
            "required": true
          },
          {
            "key": "freie_plaetze",
            "required": true
          },
          {
            "key": "mitgliedsnummer_pruefung",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": "spiel"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "spiel",
        "source": "spielliste"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "spielliste": [],
      "fahrtangebote": [
        "spiel"
      ]
    },
    "choices": []
  }
};
