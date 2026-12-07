/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'mitglieder'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.mitglieder.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.mitglieder.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.mitglieder.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.mitglieder              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   mitglieder: mitgliedsnummer, vorname, nachname
 *   spielliste: mannschaft, gegner, spielort, spieltermin  ·  ← fahrtangebote (list + contextual +)
 *   fahrtangebote: fahrer_vorname, fahrer_nachname, telefon, telefon_ausblenden, email, spiel, abfahrtsort, freie_plaetze, …  ·  → spielliste
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Mitglieder, Spielliste, Fahrtangebote } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichFahrtangebote } from '@/lib/enrich';
import type { EnrichedFahrtangebote } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { MitgliederDialog, type MitgliederDialogDefaults } from '@/components/dialogs/MitgliederDialog';
import { MitgliederDetails } from '@/components/details/MitgliederDetails';
import { SpiellisteDialog, type SpiellisteDialogDefaults } from '@/components/dialogs/SpiellisteDialog';
import { SpiellisteDetails } from '@/components/details/SpiellisteDetails';
import { FahrtangeboteDialog, type FahrtangeboteDialogDefaults } from '@/components/dialogs/FahrtangeboteDialog';
import { FahrtangeboteDetails } from '@/components/details/FahrtangeboteDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'mitglieder'; record: Mitglieder }
  | { type: 'spielliste'; record: Spielliste }
  | { type: 'fahrtangebote'; record: EnrichedFahrtangebote };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  mitglieder: EntityCrudApi<Mitglieder, MitgliederDialogDefaults>;
  spielliste: EntityCrudApi<Spielliste, SpiellisteDialogDefaults>;
  fahrtangebote: EntityCrudApi<Fahrtangebote, FahrtangeboteDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { mitglieder: Mitglieder[]; spielliste: Spielliste[]; fahrtangebote: EnrichedFahrtangebote[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [mitgliederDialog, setMitgliederDialog] = useState<{ defaults?: MitgliederDialogDefaults; editing?: Mitglieder } | null>(null);
  const [spiellisteDialog, setSpiellisteDialog] = useState<{ defaults?: SpiellisteDialogDefaults; editing?: Spielliste } | null>(null);
  const [fahrtangeboteDialog, setFahrtangeboteDialog] = useState<{ defaults?: FahrtangeboteDialogDefaults; editing?: Fahrtangebote } | null>(null);
  const enrichedFahrtangebote = useMemo(() => enrichFahrtangebote(data.fahrtangebote, { spiellisteMap: data.spiellisteMap }), [data.fahrtangebote, data.spiellisteMap]);

  function detailMitglieder(record: Mitglieder, push = false) {
    const item: OverlayItem = { type: 'mitglieder', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitMitglieder(fields: Mitglieder['fields']) {
    const editing = mitgliederDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setMitglieder(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateMitgliederEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('mitglieder')} — ${t('crud_updated')}`, async () => {
        data.setMitglieder(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateMitgliederEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('mitglieder', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createMitgliederEntry(fields);
      undoToast(`${appLabel('mitglieder')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('mitglieder', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailSpielliste(record: Spielliste, push = false) {
    const item: OverlayItem = { type: 'spielliste', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitSpielliste(fields: Spielliste['fields']) {
    const editing = spiellisteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setSpielliste(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateSpiellisteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('spielliste')} — ${t('crud_updated')}`, async () => {
        data.setSpielliste(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateSpiellisteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('spielliste', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createSpiellisteEntry(fields);
      undoToast(`${appLabel('spielliste')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('spielliste', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailFahrtangebote(record: Fahrtangebote, push = false) {
    const rec = enrichedFahrtangebote.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'fahrtangebote', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitFahrtangebote(fields: Fahrtangebote['fields']) {
    const editing = fahrtangeboteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setFahrtangebote(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateFahrtangeboteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('fahrtangebote')} — ${t('crud_updated')}`, async () => {
        data.setFahrtangebote(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateFahrtangeboteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('fahrtangebote', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createFahrtangeboteEntry(fields);
      undoToast(`${appLabel('fahrtangebote')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('fahrtangebote', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <MitgliederDialog
        open={mitgliederDialog !== null}
        onClose={() => setMitgliederDialog(null)}
        onSubmit={submitMitglieder}
        defaultValues={mitgliederDialog?.defaults}
        recordId={mitgliederDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Mitglieder']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Mitglieder']}
      />
      <SpiellisteDialog
        open={spiellisteDialog !== null}
        onClose={() => setSpiellisteDialog(null)}
        onSubmit={submitSpielliste}
        defaultValues={spiellisteDialog?.defaults}
        recordId={spiellisteDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Spielliste']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Spielliste']}
      />
      <FahrtangeboteDialog
        open={fahrtangeboteDialog !== null}
        onClose={() => setFahrtangeboteDialog(null)}
        onSubmit={submitFahrtangebote}
        defaultValues={fahrtangeboteDialog?.defaults}
        recordId={fahrtangeboteDialog?.editing?.record_id}
        spiellisteList={data.spielliste}
        enablePhotoScan={AI_PHOTO_SCAN['Fahrtangebote']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Fahrtangebote']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'mitglieder') {
            return (
              <>
                <RecordHeader title={displayNameOf('mitglieder', top.record.fields as Record<string, unknown>) || appLabel('mitglieder')} subtitle={undefined} />
                <MitgliederDetails
                  record={top.record}
                />
              </>
            );
          }
          if (top.type === 'spielliste') {
            return (
              <>
                <RecordHeader title={displayNameOf('spielliste', top.record.fields as Record<string, unknown>) || appLabel('spielliste')} subtitle={top.record.fields.spieltermin ? formatDate(top.record.fields.spieltermin) : undefined} />
                <SpiellisteDetails
                  record={top.record}
                  fahrtangeboteList={data.fahrtangebote}
                  onOpenFahrtangebote={(r) => detailFahrtangebote(r, true)}
                  onAddFahrtangebote={perms.canWrite('fahrtangebote') ? () => setFahrtangeboteDialog({ defaults: { spiel: createRecordUrl(APP_IDS.SPIELLISTE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'fahrtangebote') {
            return (
              <>
                <RecordHeader title={displayNameOf('fahrtangebote', top.record.fields as Record<string, unknown>) || appLabel('fahrtangebote')} subtitle={undefined} />
                <FahrtangeboteDetails
                  record={top.record}
                  spiellisteList={data.spielliste}
                  onOpenSpielliste={(r) => detailSpielliste(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'mitglieder') return perms.canWrite('mitglieder');
          if (top.type === 'spielliste') return perms.canWrite('spielliste');
          if (top.type === 'fahrtangebote') return perms.canWrite('fahrtangebote');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'mitglieder') setMitgliederDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'spielliste') setSpiellisteDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'fahrtangebote') setFahrtangeboteDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    mitglieder: {
      openCreate: (defaults?: MitgliederDialogDefaults) => (perms.canWrite('mitglieder') ? setMitgliederDialog({ defaults }) : refuse()),
      openEdit: (record: Mitglieder) => (perms.canWrite('mitglieder') ? setMitgliederDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Mitglieder) => detailMitglieder(record, false),
      canWrite: perms.canWrite('mitglieder'),
    },
    spielliste: {
      openCreate: (defaults?: SpiellisteDialogDefaults) => (perms.canWrite('spielliste') ? setSpiellisteDialog({ defaults }) : refuse()),
      openEdit: (record: Spielliste) => (perms.canWrite('spielliste') ? setSpiellisteDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Spielliste) => detailSpielliste(record, false),
      canWrite: perms.canWrite('spielliste'),
    },
    fahrtangebote: {
      openCreate: (defaults?: FahrtangeboteDialogDefaults) => (perms.canWrite('fahrtangebote') ? setFahrtangeboteDialog({ defaults }) : refuse()),
      openEdit: (record: Fahrtangebote) => (perms.canWrite('fahrtangebote') ? setFahrtangeboteDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Fahrtangebote) => detailFahrtangebote(record, false),
      canWrite: perms.canWrite('fahrtangebote'),
    },
    enriched: { mitglieder: data.mitglieder, spielliste: data.spielliste, fahrtangebote: enrichedFahrtangebote },
  };
}
