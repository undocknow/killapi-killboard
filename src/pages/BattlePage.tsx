import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Activity, ArrowLeft, BarChart3, Clock3, Info, Layers, MapPin, Search, Shield, Swords, Users } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { fetchBattleKillmails, fetchKill, fetchRelated } from '../api';
import { analyzeBattle, mergeBattleKills } from '../battle';
import type { BattleKill, BattleParticipant, BattleTeam } from '../battle';
import { useEntityNames } from '../entityNames';
import type { NameMap } from '../entityNames';
import { characterImage, entityImage, formatIsk, formatNumber, formatTime, shipImage } from '../format';
import type { KillDetail, RelatedPerson, RelatedResponse } from '../types';
import { EmptyState, ErrorState, Loading } from '../components/PageState';

const EMPTY_KILLS: BattleKill[] = [];
const EMPTY_TEAMS: BattleTeam[] = [];
const FEED_FILTERS = [
  { value: 0, label: 'All' },
  { value: 10_000_000, label: '10M+' },
  { value: 100_000_000, label: '100M+' },
  { value: 1_000_000_000, label: '1B+' },
  { value: 10_000_000_000, label: '10B+' },
];
type BattleTab = 'overview' | 'participants' | 'composition' | 'timeline' | 'feed';

interface LoadedBattle {
  anchor: KillDetail;
  related: RelatedResponse;
  kills: BattleKill[];
  teams: BattleTeam[];
}

function relatedTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('The killmail has an invalid timestamp.');
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}00`;
}

function clock(value: string): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC', hour12: false });
}

function dateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function duration(start: number, end: number): string {
  const minutes = Math.max(0, Math.round((end - start) / 60_000));
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function shortIsk(value: number): string {
  return formatIsk(value).replace(' ISK', '');
}

function teamCode(team: BattleTeam): string {
  return team.id < 26 ? String.fromCharCode(65 + team.id) : String(team.id + 1);
}

function resolved(names: NameMap, id: number | null | undefined, fallback: string | null | undefined, prefix: string): string {
  return fallback || (id ? names[id] : '') || (id ? `${prefix} ${id}` : 'Unknown');
}

function personName(person: RelatedPerson, names: NameMap): string {
  return resolved(names, person.characterID, person.characterName, 'Character');
}

function factionName(team: BattleTeam, names: NameMap): string {
  const faction = team.factions[0];
  return faction ? resolved(names, faction.id, null, faction.kind) : `Team ${teamCode(team)}`;
}

function personFaction(person: RelatedPerson, names: NameMap): string {
  if (person.allianceID) return resolved(names, person.allianceID, person.allianceName, 'Alliance');
  if (person.corporationID) return resolved(names, person.corporationID, person.corporationName, 'Corporation');
  return 'Unaffiliated';
}

function teamStyle(team: BattleTeam): CSSProperties {
  return { '--team-color': team.color } as CSSProperties;
}

function TeamIdentity({ team, names }: { team: BattleTeam; names: NameMap }) {
  const faction = team.factions[0];
  const image = faction ? entityImage(faction.kind, faction.id, 64) : undefined;
  return <div className="battle-team-identity">
    {image ? <img className="battle-team-logo" src={image} alt="" width="44" height="44" /> : <span className="battle-team-logo battle-team-logo-empty"><Shield size={22} /></span>}
    <div className="battle-team-title"><strong>{factionName(team, names)}</strong><span>Team {teamCode(team)} <b>·</b> {team.factions.length} {team.factions.length === 1 ? 'force' : 'forces'}</span></div>
  </div>;
}

function TeamCard({ team, names }: { team: BattleTeam; names: NameMap }) {
  const [expanded, setExpanded] = useState(false);
  const groups = expanded ? team.groups : team.groups.slice(0, 8);
  return <section className="battle-team panel" style={teamStyle(team)}>
    <div className="battle-team-heading"><TeamIdentity team={team} names={names} /><span className="battle-team-tag">INFERRED</span></div>
    <div className="battle-team-lost"><strong>{shortIsk(team.lostValue)}</strong><span>LOST</span></div>
    <div className="battle-team-stats">
      <div><strong>{formatNumber(team.participants.length)}</strong><span>Pilots</span></div>
      <div><strong>{formatNumber(team.losses.size)}</strong><span>Ships lost</span></div>
      <div><strong>{shortIsk(team.destroyedValue)}</strong><span>Destroyed</span></div>
      <div><strong>{formatNumber(team.kills.size)}</strong><span>Kills</span></div>
    </div>
    <div className="battle-efficiency"><div className="battle-efficiency-track"><span style={{ width: `${Math.min(100, Math.max(0, team.efficiency))}%` }} /></div><span>{team.efficiency.toFixed(0)}% efficiency</span></div>
    <div className="battle-force-list" aria-label="Participating forces">
      {team.factions.slice(0, 7).map((faction) => <Link className="battle-force" to={`/entity/${faction.kind}/${faction.id}`} key={faction.key}>
        <img src={entityImage(faction.kind, faction.id, 32)} alt="" width="20" height="20" loading="lazy" />
        <span>{resolved(names, faction.id, null, faction.kind)}</span><small>{faction.participants.size}{faction.losses.size ? ` · −${faction.losses.size}` : ''}</small>
      </Link>)}
      {team.factions.length > 7 && <span className="battle-force-more">+{team.factions.length - 7} forces</span>}
    </div>
    <div className="battle-group-table"><div className="battle-group-head"><span>Group</span><span>Pilots</span><span>Lost</span><span>ISK</span></div>
      {groups.map((group) => <div className="battle-group-row" key={group.groupId}>
        <span title={group.name || undefined}>{group.groupId ? resolved(names, group.groupId, group.name, 'Group') : 'Other ships'}</span>
        <span>{formatNumber(group.participants.size)}</span><span className="battle-loss">−{formatNumber(group.losses)}</span><span className="battle-isk">{shortIsk(group.lostValue)}</span>
      </div>)}
      {!groups.length && <p className="battle-muted">No ship data</p>}
    </div>
    {team.groups.length > 8 && <button className="battle-more" type="button" onClick={() => setExpanded((value) => !value)}>{expanded ? 'Show fewer groups' : `Show all ${team.groups.length} groups`}</button>}
  </section>;
}

function BattleFeed({ kills, teams, names }: { kills: BattleKill[]; teams: BattleTeam[]; names: NameMap }) {
  const [filter, setFilter] = useState(0);
  const [teamId, setTeamId] = useState('all');
  const selectedTeam = teamId === 'all' ? null : teams.find((team) => String(team.id) === teamId);
  const visible = kills.filter((kill) => kill.value >= filter && (!selectedTeam || selectedTeam.kills.has(kill.id) || selectedTeam.losses.has(kill.id)));
  return <section className="panel battle-feed-panel">
    <div className="battle-feed-heading"><div><span className="eyebrow">CHRONOLOGICAL KILL LIST</span><h2>Kill feed <small>{visible.length}</small></h2></div><Swords size={18} /></div>
    <div className="battle-feed-controls"><div className="battle-feed-filters" aria-label="ISK filter">{FEED_FILTERS.map((item) => <button type="button" className={filter === item.value ? 'active' : ''} aria-pressed={filter === item.value} onClick={() => setFilter(item.value)} key={item.value}>{item.label}</button>)}</div>
      <label className="battle-feed-team"><span className="sr-only">Filter by team</span><select value={teamId} onChange={(event) => setTeamId(event.target.value)}><option value="all">All teams</option>{teams.map((team) => <option value={team.id} key={team.id}>Team {teamCode(team)} · {factionName(team, names)}</option>)}</select></label>
    </div>
    <div className="battle-feed-head"><span>Time</span><span>Ship / victim</span><span>Team</span><span>Value</span></div>
    <div className="battle-feed-list">{visible.map((kill) => {
      const killTeams = teams.filter((team) => team.kills.has(kill.id) || team.losses.has(kill.id));
      return <Link className="battle-feed-row" to={`/killmail/${kill.id}`} key={kill.id}>
        <time dateTime={kill.time || undefined}>{clock(kill.time)}</time>
        <div className="battle-feed-ship">{shipImage(kill.victim.shipTypeID, 40) ? <img src={shipImage(kill.victim.shipTypeID, 40)} alt="" width="36" height="36" loading="lazy" /> : <span />}<div><strong>{resolved(names, kill.victim.shipTypeID, kill.victim.shipName, 'Ship')}</strong><span>{personName(kill.victim, names)} <small>· {personFaction(kill.victim, names)}</small></span></div></div>
        <div className="battle-feed-teams">{killTeams.map((team) => <span className="battle-team-dot" style={{ backgroundColor: team.color }} title={`Team ${teamCode(team)}`} key={team.id}>{teamCode(team)}</span>)}</div>
        <div className="battle-feed-value"><strong>{shortIsk(kill.value)}</strong><span><Users size={11} />{formatNumber(kill.attackerCount)}</span></div>
      </Link>;
    })}</div>
    {!visible.length && <EmptyState title="No kills in this filter" body="Choose a lower ISK threshold or another team." />}
  </section>;
}

function ParticipantShips({ participant, names }: { participant: BattleParticipant; names: NameMap }) {
  const ships = [...participant.ships.values()].sort((left, right) => right.uses - left.uses);
  return <div className="battle-participant-ships">{ships.map((ship) => <span className="battle-participant-ship" key={ship.typeId}>
    {shipImage(ship.typeId, 32) && <img src={shipImage(ship.typeId, 32)} alt="" width="22" height="22" loading="lazy" />}<span>{resolved(names, ship.typeId, ship.name, 'Ship')}</span><b>×{ship.uses}</b>{ship.losses > 0 && <em>−{ship.losses}</em>}
  </span>)}</div>;
}

function ParticipantsView({ teams, names }: { teams: BattleTeam[]; names: NameMap }) {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toLowerCase();
  return <div className="battle-participants-view"><label className="battle-participant-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter pilots, corporations, alliances, or ships" aria-label="Filter participants" /></label>
    {teams.map((team) => {
      const participants = team.participants.filter((participant) => {
        if (!normalized) return true;
        const shipText = [...participant.ships.values()].map((ship) => resolved(names, ship.typeId, ship.name, 'Ship')).join(' ');
        return `${participant.characterId || ''} ${resolved(names, participant.characterId, null, 'Character')} ${resolved(names, participant.corporationId, null, 'Corporation')} ${resolved(names, participant.allianceId, null, 'Alliance')} ${shipText}`.toLowerCase().includes(normalized);
      });
      return <section className="panel battle-participants-team" style={teamStyle(team)} key={team.id}><div className="battle-subview-heading"><TeamIdentity team={team} names={names} /><span>{participants.length} / {team.participants.length} pilots</span></div>
        <div className="battle-table-scroll"><table className="battle-table battle-participant-table"><thead><tr><th>Pilot</th><th>Ships flown</th><th>Kills</th><th>Losses</th><th>Damage</th><th>Final blows</th></tr></thead><tbody>{participants.map((participant) => <tr key={participant.key}><td><div className="battle-pilot"><span className="battle-pilot-portrait">{characterImage(participant.characterId, 40) ? <img src={characterImage(participant.characterId, 40)} alt="" width="32" height="32" loading="lazy" /> : <Shield size={18} />}</span><div><strong>{participant.characterId ? <Link to={`/entity/character/${participant.characterId}`}>{resolved(names, participant.characterId, null, 'Character')}</Link> : 'NPC / unknown'}</strong><span>{resolved(names, participant.allianceId, null, 'Alliance')}<small> · {resolved(names, participant.corporationId, null, 'Corporation')}</small></span></div></div></td><td><ParticipantShips participant={participant} names={names} /></td><td className="battle-number">{participant.kills.size}</td><td className="battle-number battle-loss">{participant.losses.size}</td><td className="battle-number">{formatNumber(participant.damage)}</td><td className="battle-number">{participant.finalBlows}</td></tr>)}</tbody></table></div>
        {!participants.length && <EmptyState title="No matching pilots" body="Try a different participant filter." />}
      </section>;
    })}
  </div>;
}

function CompositionView({ teams, names }: { teams: BattleTeam[]; names: NameMap }) {
  return <div className="battle-composition-view"><p className="battle-explanation"><Layers size={15} />Ship counts are distinct participants per type. A pilot flying several types appears once in each.</p>{teams.map((team) => <section className="panel battle-composition-team" style={teamStyle(team)} key={team.id}><div className="battle-subview-heading"><TeamIdentity team={team} names={names} /><span>{team.ships.length} ship types</span></div><div className="battle-table-scroll"><table className="battle-table battle-composition-table"><thead><tr><th>Ship type</th><th>Group</th><th>Pilots</th><th>Losses</th><th>Lost</th><th>Destroyed</th></tr></thead><tbody>{team.ships.map((ship) => <tr key={ship.typeId}><td><div className="battle-ship-type">{shipImage(ship.typeId, 40) && <img src={shipImage(ship.typeId, 40)} alt="" width="30" height="30" loading="lazy" />}<strong>{resolved(names, ship.typeId, ship.name, 'Ship')}</strong></div></td><td>{ship.groupId ? resolved(names, ship.groupId, ship.groupName, 'Group') : 'Other ships'}</td><td className="battle-number">{ship.participants.size}</td><td className="battle-number battle-loss">{ship.losses}</td><td className="battle-number battle-isk">{shortIsk(ship.lostValue)}</td><td className="battle-number battle-isk">{shortIsk(ship.destroyedValue)}</td></tr>)}</tbody></table></div></section>)}</div>;
}

function TimelineView({ kills, teams, names }: { kills: BattleKill[]; teams: BattleTeam[]; names: NameMap }) {
  const timed = kills.filter((kill) => kill.time && !Number.isNaN(new Date(kill.time).getTime())).sort((left, right) => left.time.localeCompare(right.time));
  if (!timed.length) return <EmptyState title="No timeline data" body="Killmail timestamps are unavailable for this report." />;
  const start = new Date(timed[0].time).getTime();
  const end = Math.max(start + 1, new Date(timed[timed.length - 1].time).getTime());
  const cumulative = new Map<number, number>(teams.map((team) => [team.id, 0]));
  const points = timed.map((kill) => {
    for (const team of teams) if (team.losses.has(kill.id)) cumulative.set(team.id, (cumulative.get(team.id) || 0) + kill.value);
    return { time: new Date(kill.time).getTime(), values: teams.map((team) => cumulative.get(team.id) || 0) };
  });
  const maxValue = Math.max(1, ...points.flatMap((point) => point.values));
  const x = (time: number) => 56 + (time - start) / (end - start) * 860;
  const y = (value: number) => 220 - value / maxValue * 180;
  return <section className="panel battle-timeline-panel"><div className="panel-heading"><div><span className="eyebrow">BY TEAM · ACROSS THE SELECTED SCOPE</span><h2>Cumulative ISK lost</h2></div><BarChart3 size={18} /></div><div className="battle-timeline-legend">{teams.map((team, index) => <span key={team.id}><i style={{ backgroundColor: team.color }} />{teamCode(team)} <b>{shortIsk(points[points.length - 1]?.values[index] || 0)}</b><small>{factionName(team, names)}</small></span>)}</div><div className="battle-timeline-scroll"><svg className="battle-timeline" viewBox="0 0 960 270" role="img" aria-label="Cumulative ISK lost by inferred team"><title>Cumulative ISK lost by inferred team</title>{[0, 1, 2, 3, 4].map((tick) => { const value = maxValue * tick / 4; return <g key={tick}><line x1="56" x2="916" y1={y(value)} y2={y(value)} className="battle-chart-grid" /><text x="48" y={y(value) + 4} textAnchor="end" className="battle-chart-label">{shortIsk(value)}</text></g>; })}{teams.map((team, index) => { const path = points.map((point, pointIndex) => `${pointIndex ? 'L' : 'M'}${x(point.time).toFixed(2)},${y(point.values[index]).toFixed(2)}`).join(' '); return <path d={`M56,220 ${path}`} fill="none" stroke={team.color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" key={team.id} />; })}{[0, 1, 2, 3, 4].map((tick) => { const time = start + (end - start) * tick / 4; return <text x={x(time)} y="247" textAnchor={tick === 0 ? 'start' : tick === 4 ? 'end' : 'middle'} className="battle-chart-label" key={tick}>{new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC', hour12: false })}</text>; })}</svg></div><p className="battle-explanation"><Activity size={15} />Each line rises when that team loses a ship. Team colors match the overview.</p></section>;
}

export function BattlePage() {
  const { id = '' } = useParams<{ id: string }>();
  const [report, setReport] = useState<LoadedBattle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<BattleTab>('overview');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setReport(null);
    void (async () => {
      const anchor = await fetchKill(id);
      const related = await fetchRelated(anchor.solar_system_id, relatedTime(anchor.killmail_time));
      const middle = related.unixtime * 1000;
      const from = new Date(middle - 3_600_000).toISOString();
      const to = new Date(middle + 7_200_000).toISOString();
      const esiKills = await fetchBattleKillmails(anchor.solar_system_id, from, to);
      const kills = mergeBattleKills(related, esiKills);
      if (active) setReport({ anchor, related, kills, teams: analyzeBattle(kills) });
    })().catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'The battle report could not be loaded.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id, reload]);

  const kills = report?.kills || EMPTY_KILLS;
  const teams = report?.teams || EMPTY_TEAMS;
  const nameIds = useMemo(() => {
    const ids: Array<number | null | undefined> = [
      report?.anchor.solar_system_name ? null : report?.anchor.solar_system_id,
      report?.anchor.region_name ? null : report?.anchor.region_id,
    ];
    for (const kill of kills) {
      const people = [kill.victim, ...(kill.finalBlow ? [kill.finalBlow] : []), ...kill.attackers];
      for (const person of people) ids.push(person.characterID, person.corporationID, person.allianceID, person.shipTypeID);
    }
    for (const team of teams) for (const faction of team.factions) ids.push(faction.id);
    return ids;
  }, [kills, teams, report?.anchor]);
  const names = useEntityNames(nameIds);
  const times = useMemo(() => kills.map((kill) => new Date(kill.time).getTime()).filter((time) => Number.isFinite(time)), [kills]);
  const start = useMemo(() => times.length ? Math.min(...times) : report?.related.unixtime ? (report.related.unixtime - 3600) * 1000 : 0, [times, report?.related.unixtime]);
  const end = useMemo(() => times.length ? Math.max(...times) : report?.related.unixtime ? (report.related.unixtime + 7200) * 1000 : start, [times, report?.related.unixtime, start]);
  const totalParticipants = useMemo(() => new Set(teams.flatMap((team) => team.participants.map((participant) => participant.key))).size, [teams]);
  const totalLost = useMemo(() => kills.reduce((sum, kill) => sum + kill.value, 0), [kills]);

  if (loading) return <Loading label="Loading related killmails…" />;
  if (error) return <div className="page-view"><ErrorState message={error} retry={() => setReload((value) => value + 1)} /></div>;
  if (!report) return <EmptyState title="Battle report not found" body="The killmail has no battle context." />;
  const systemName = resolved(names, report.anchor.solar_system_id, report.related.systemName || report.anchor.solar_system_name, 'System');
  const regionName = report.related.regionName || report.anchor.region_name || 'Unknown region';
  const tabs: Array<{ id: BattleTab; label: string; icon: typeof Swords }> = [
    { id: 'overview', label: 'Overview', icon: Swords },
    { id: 'participants', label: 'Participants', icon: Users },
    { id: 'composition', label: 'Composition', icon: Layers },
    { id: 'timeline', label: 'Timeline', icon: BarChart3 },
    { id: 'feed', label: 'Kill feed', icon: Clock3 },
  ];
  return <div className="page-view battle-page">
    <Link className="back-link" to={`/killmail/${report.anchor.killmail_id}`}><ArrowLeft size={15} />Back to killmail</Link>
    <section className="battle-summary panel"><div className="battle-summary-location"><span className="battle-system-mark"><MapPin size={25} /></span><div><span className="eyebrow">BATTLE REPORT / {report.anchor.solar_system_id}</span><h1><Link to={`/entity/system/${report.anchor.solar_system_id}`}>{systemName}</Link></h1><p>{regionName}<span>ET {clock(times.length ? new Date(start).toISOString() : '')} — {clock(times.length ? new Date(end).toISOString() : '')}</span></p><small>{times.length ? `${dateLabel(new Date(start).toISOString())} · ${formatTime(new Date(end).toISOString())}` : formatTime(report.anchor.killmail_time)}</small></div></div><div className="battle-summary-stats"><div><strong className="battle-total-isk">{shortIsk(totalLost)}</strong><span>Lost</span></div><div><strong>{formatNumber(kills.length)}</strong><span>Ships lost</span></div><div><strong>{formatNumber(totalParticipants)}</strong><span>Participants</span></div><div><strong>{duration(start, end)}</strong><span>Duration</span></div></div></section>
    <p className="battle-inference-note"><Info size={14} />Teams are inferred from attacker and victim relationships, not saved fleet assignments. Window: {dateLabel(new Date((report.related.unixtime - 3600) * 1000).toISOString())}, {clock(new Date((report.related.unixtime - 3600) * 1000).toISOString())} — {clock(new Date((report.related.unixtime + 7200) * 1000).toISOString())} EVE.</p>
    <nav className="tabs battle-tabs" aria-label="Battle report views" role="tablist">{tabs.map(({ id: tabId, label, icon: Icon }) => <button className={`tab${tab === tabId ? ' is-active' : ''}`} type="button" role="tab" aria-selected={tab === tabId} onClick={() => setTab(tabId)} key={tabId}><Icon size={14} />{label}</button>)}</nav>
    {!kills.length && <EmptyState title="No related kills" body="No other killmails were found in this system and time window." />}
    {!!kills.length && tab === 'overview' && <div className="battle-team-grid">{teams.map((team) => <TeamCard team={team} names={names} key={team.id} />)}</div>}
    {!!kills.length && tab === 'participants' && <ParticipantsView teams={teams} names={names} />}
    {!!kills.length && tab === 'composition' && <CompositionView teams={teams} names={names} />}
    {!!kills.length && tab === 'timeline' && <TimelineView kills={kills} teams={teams} names={names} />}
    {!!kills.length && tab === 'feed' && <BattleFeed kills={kills} teams={teams} names={names} />}
  </div>;
}
