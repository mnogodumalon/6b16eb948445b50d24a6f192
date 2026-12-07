import { useMemo, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { IconCar, IconPlus, IconUserPlus } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { extractRecordId } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { CalendarWidget, useCalendar, type CalendarEvent } from '@/components/widgets/CalendarWidget';

type Filter = 'all' | 'ohne' | 'mit';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { spielliste, fahrtangebote } = data;
  const crud = useEntityCrud(data);
  const enrichedFahrtangebote = crud.enriched.fahrtangebote;
  const clock = useClock();
  const cal = useCalendar({ initialView: 'month' });
  const [filter, setFilter] = useState<Filter>('all');

  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");

  // Nur kommende Spiele, nach Termin sortiert
  const upcoming = useMemo(
    () =>
      spielliste
        .filter(s => !!s.fields.spieltermin && s.fields.spieltermin >= nowKey)
        .sort((a, b) => (a.fields.spieltermin ?? '').localeCompare(b.fields.spieltermin ?? '')),
    [spielliste, nowKey],
  );

  const offersByGame = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of fahrtangebote) {
      const id = extractRecordId(f.fields.spiel);
      if (id) m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [fahrtangebote]);

  const gameName = (s: (typeof spielliste)[number]) =>
    `${s.fields.mannschaft ?? ''} – ${s.fields.gegner ?? ''}`;

  const ohne = upcoming.filter(s => !offersByGame.get(s.record_id));
  const mit = upcoming.filter(s => !!offersByGame.get(s.record_id));
  const upcomingIds = new Set(upcoming.map(s => s.record_id));

  const upcomingOffers = enrichedFahrtangebote.filter(f => {
    const id = extractRecordId(f.fields.spiel);
    return !!id && upcomingIds.has(id);
  });
  const freiePlaetze = upcomingOffers.reduce((sum, f) => sum + (f.fields.freie_plaetze ?? 0), 0);

  const weekAgo = format(subDays(clock, 7), 'yyyy-MM-dd');
  const neu = upcomingOffers
    .filter(f => (f.createdat ?? '').slice(0, 10) >= weekAgo)
    .sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? ''));

  const shown = filter === 'ohne' ? ohne : filter === 'mit' ? mit : upcoming;

  const events: CalendarEvent[] = shown.map(s => {
    const n = offersByGame.get(s.record_id) ?? 0;
    return {
      id: `spielliste:${s.record_id}`,
      start: s.fields.spieltermin!,
      title: gameName(s),
      subtitle: n > 0 ? countOf('fahrtangebote', n, appLabel('fahrtangebote')) : tx('Noch keine Fahrt'),
      tone: n > 0 ? 'success' : 'warning',
    };
  });

  const nextGame = upcoming[0];
  const nextCount = nextGame ? offersByGame.get(nextGame.record_id) ?? 0 : 0;
  let context: string;
  if (!nextGame) {
    context = tx`Noch keine kommenden Spiele — trage das nächste Spiel der Jugendmannschaften ein.`;
  } else if (ohne.length > 0 && nextCount === 0) {
    context = tx`Fürs nächste Spiel ${gameName(nextGame)} am ${formatDate(nextGame.fields.spieltermin)} fehlt noch eine Mitfahrgelegenheit — auch bei ${namen(ohne.slice(1).map(s => s.fields.gegner ?? ''))} ist noch nichts angeboten.`;
  } else if (ohne.length > 0) {
    context = tx`${gameName(nextGame)} am ${formatDate(nextGame.fields.spieltermin)} hat Fahrten — ohne Angebot sind noch ${namen(ohne.map(s => s.fields.gegner ?? ''))}.`;
  } else {
    context = tx`Alle kommenden Spiele haben Fahrtangebote — zuletzt ${gameName(nextGame)} am ${formatDate(nextGame.fields.spieltermin)}.`;
  }

  const openGame = (id: string) => {
    const r = spielliste.find(s => s.record_id === id);
    if (r) crud.spielliste.openDetail(r);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {crud.spielliste.canWrite && (
            <Button onClick={() => crud.spielliste.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />
              <span>{tx('Spiel anlegen')}</span>
            </Button>
          )}
          {crud.mitglieder.canWrite && (
            <Button variant="outline" onClick={() => crud.mitglieder.openCreate({})}>
              <IconUserPlus size={16} className="shrink-0" />
              <span>{tx('Mitglied anlegen')}</span>
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="split"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Ohne Fahrtangebot')}
              value={ohne.length}
              tone={ohne.length > 0 ? 'warning' : 'default'}
              icon={<IconCar size={18} className="text-muted-foreground" />}
              onClick={() => setFilter(f => (f === 'ohne' ? 'all' : 'ohne'))}
              active={filter === 'ohne'}
            />
            <StatStripItem
              title={tx('Spiele mit Fahrt')}
              value={mit.length}
              tone={mit.length > 0 ? 'success' : 'default'}
              onClick={() => setFilter(f => (f === 'mit' ? 'all' : 'mit'))}
              active={filter === 'mit'}
            />
            <StatStripItem title={tx('Freie Plätze')} value={freiePlaetze} />
          </StatStrip>
        }
        aside={
          <>
            <WorkList
              title={tx('Spiele ohne Fahrtangebot')}
              items={ohne.map(s => ({
                id: s.record_id,
                title: gameName(s),
                secondLine: (
                  <>
                    <span className="font-medium text-amber-600">{tx('Keine Fahrt')}</span>
                    <span className="text-muted-foreground"> · {formatDate(s.fields.spieltermin)}</span>
                  </>
                ),
                action: crud.fahrtangebote.canWrite
                  ? { label: tx('Fahrt anbieten'), onClick: () => crud.fahrtangebote.openCreate({ spiel: s.record_id }) }
                  : undefined,
              }))}
              onItemClick={openGame}
              max={5}
              empty={{ text: tx('Alle kommenden Spiele haben mindestens eine Fahrt.') }}
            />
            <WorkList
              title={tx('Neue Fahrtangebote')}
              items={neu.map(f => ({
                id: f.record_id,
                title: `${f.fields.fahrer_vorname ?? ''} ${f.fields.fahrer_nachname ?? ''}`.trim(),
                secondLine: (
                  <span className="text-muted-foreground">
                    {f.spielName} · {tx`${f.fields.freie_plaetze ?? 0} Plätze ab ${f.fields.abfahrtsort ?? ''}`}
                  </span>
                ),
              }))}
              onItemClick={id => {
                const r = fahrtangebote.find(f => f.record_id === id);
                if (r) crud.fahrtangebote.openDetail(r);
              }}
              max={5}
              empty={{ text: tx('In den letzten 7 Tagen kam kein neues Angebot dazu.') }}
            />
          </>
        }
        primary={
          <CalendarWidget
            events={events}
            view={cal.view}
            referenceDate={cal.cursor}
            locale={dateFnsLocale()}
            onViewChange={cal.setView}
            onCursorChange={cal.setCursor}
            onEventClick={ev => openGame(ev.id.split(':')[1] ?? '')}
            onEmptyClick={date => {
              if (crud.spielliste.canWrite) {
                crud.spielliste.openCreate({ spieltermin: format(date, "yyyy-MM-dd'T'HH:mm") });
              }
            }}
          />
        }
      />
      {crud.surfaces}
    </div>
  );
}
