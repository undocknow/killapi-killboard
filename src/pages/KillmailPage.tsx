import { Fragment, useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowLeft, Bot, Building2, Check, ChevronDown, Clock, Coins, Copy, ExternalLink, Flame, MapPin, Package, Star, Swords, UserRound, Users, Wrench, Zap } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { fetchEft, fetchEsi, fetchFitting, fetchKill } from '../api';
import { characterImage, entityImage, formatIsk, formatNumber, formatTime, relativeTime, securityClass, shipImage, shipRender } from '../format';
import { EmptyState, ErrorState, Loading } from '../components/PageState';
import { useEntityNames, type NameMap } from '../entityNames';
import type { Attacker, KillDetail, KillItem } from '../types';
import { isStructureGroupName, resolveStructureVictim, type VictimPrimaryKind } from '../victim';

type Tab = 'overview' | 'fitting' | 'raw' | 'eft';
type CopyTarget = 'hash' | 'eft';
type ItemSort = 'slot' | 'name' | 'dropped' | 'destroyed' | 'value';
type WheelGroup = 'top' | 'right' | 'bottom' | 'left' | 'sub';

interface FittingEntry { type_id: number; name: string | null; quantity: number; }
interface FittingGroup { slot: string; items: FittingEntry[]; }
interface WheelSlot { group: WheelGroup; position: CSSProperties; item?: KillItem; ammo?: KillItem; }

interface VictimView {
  primary: string;
  secondary: string | null;
  primaryKind: VictimPrimaryKind;
  character: string | null;
  corporation: string | null;
  alliance: string | null;
  structure: boolean;
}

function victimView(victim: KillDetail['victim'], names: NameMap, isNpc: boolean): VictimView {
  const character = (victim.character_id !== null ? names[victim.character_id] : '') || victim.character_name || null;
  const corporation = (victim.corporation_id !== null ? names[victim.corporation_id] : '') || victim.corporation_name || (victim.corporation_id !== null ? `Corporation ${victim.corporation_id}` : null);
  const alliance = (victim.alliance_id !== null ? names[victim.alliance_id] : '') || victim.alliance_name || (victim.alliance_id !== null ? `Alliance ${victim.alliance_id}` : null);
  const structure = victim.character_id === null && isStructureGroupName(victim.ship_group_name);
  if (structure) return { ...resolveStructureVictim({ corporation, alliance, isNpc }), character, corporation, alliance, structure };
  const primary = character || (victim.character_id !== null ? `Character ${victim.character_id}` : isNpc ? 'NPC' : 'Unknown victim');
  return { primary, secondary: null, primaryKind: character ? 'character' : 'none', character, corporation, alliance, structure: false };
}

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'fitting', label: 'Fitting' },
  { id: 'raw', label: 'Raw ESI JSON' },
  { id: 'eft', label: 'EFT' },
];

const wheelGroups: Array<{ group: WheelGroup; flag: number; count: number }> = [
  { group: 'top', flag: 27, count: 8 },
  { group: 'right', flag: 19, count: 8 },
  { group: 'bottom', flag: 11, count: 8 },
  { group: 'left', flag: 92, count: 3 },
  { group: 'sub', flag: 125, count: 4 },
];

function errorMessage(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}

function typeLabel(name: string | null, id: number | null, fallback: string, names: NameMap = {}): string {
  if (name) return name;
  if (id !== null && names[id]) return names[id];
  return id !== null ? `${fallback} ${id}` : `Unknown ${fallback.toLowerCase()}`;
}

function fittingGroups(record: Record<string, unknown> | null): FittingGroup[] {
  if (!record) return [];
  return Object.entries(record).flatMap(([slot, value]) => {
    if (!Array.isArray(value)) return [];
    const items = value.flatMap((entry): FittingEntry[] => {
      if (!entry || typeof entry !== 'object') return [];
      const item = entry as Record<string, unknown>;
      if (typeof item.type_id !== 'number') return [];
      return [{ type_id: item.type_id, name: typeof item.name === 'string' ? item.name : null, quantity: typeof item.quantity === 'number' ? item.quantity : 0 }];
    });
    return [{ slot, items }];
  });
}

const killSlotOrder = ['high', 'mid', 'low', 'rig', 'subsystem', 'service', 'drone', 'fighter', 'fighter_bay', 'cargo', 'fuel', 'fleet', 'ship_maintenance_bay', 'specialized', 'implant', 'booster', 'other'];

function slotLabel(slot: string): string {
  const labels: Record<string, string> = {
    high: 'High Slots', mid: 'Mid Slots', low: 'Low Slots', rig: 'Rig Slots', sub: 'Subsystems', subsystem: 'Subsystems',
    service: 'Service Slots', drone: 'Drone Bay', fighter: 'Fighters', fighter_bay: 'Fighter Bay', cargo: 'Cargo',
    fuel: 'Fuel Bay', fleet: 'Fleet Hangar', ship_maintenance_bay: 'Ship Maintenance Bay', specialized: 'Specialized Hold',
    implant: 'Implants', booster: 'Boosters', other: 'Other',
  };
  return labels[slot] || slot.replaceAll('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase());
}

function killSecurityClass(value: number | null): string {
  return securityClass(value).replace(/^security-/, '');
}

function damagePercent(damage: number, total: number): string {
  return total > 0 ? ((damage / total) * 100).toFixed(1) : '0.0';
}

function destroyedPercent(detail: KillDetail): number {
  const total = detail.destroyed_value + detail.dropped_value;
  return total > 0 ? (detail.destroyed_value / total) * 100 : 0;
}

function wheelPosition(group: WheelGroup, index: number): CSSProperties {
  let angle = index * 10.5;
  if (group === 'top') angle -= 125;
  else if (group === 'right') angle -= 37;
  else if (group === 'bottom') angle += 54;
  else if (group === 'left') angle += 196;
  else angle += 140;
  const radians = angle * Math.PI / 180;
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return { left: `${round(50 + 42 * Math.cos(radians))}%`, top: `${round(50 + 42 * Math.sin(radians))}%` };
}

function locationName(location: unknown, names: NameMap): string | null {
  if (typeof location === 'number') return names[location] || `Location ${location}`;
  if (!location || typeof location !== 'object') return null;
  const record = location as Record<string, unknown>;
  return asString(record.item_name) || asString(record.name) || asString(record.location_name);
}

function locationDistance(location: unknown): number | null {
  if (!location || typeof location !== 'object') return null;
  return asNumber((location as Record<string, unknown>).distance);
}

function SiblingsMenu({ siblings, names }: { siblings: Array<Record<string, unknown>>; names: NameMap }) {
  const entries = siblings.flatMap((sibling) => {
    const id = asNumber(sibling.killmail_id);
    if (id === null) return [];
    const typeId = asNumber(sibling.ship_type_id);
    const name = names[typeId ?? -1] || asString(sibling.ship_name) || `Ship ${typeId ?? 'unknown'}`;
    return [{ id, typeId, name, value: asNumber(sibling.total_value) || 0 }];
  });
  if (!entries.length) return null;
  if (entries.length === 1) return <Link className="kill-hero-button" to={`/killmail/${entries[0].id}`}>{entries[0].name}</Link>;
  return (
    <details className="kill-dropdown kill-siblings">
      <summary>Other kills <small>{entries.length}</small><ChevronDown size={12} /></summary>
      <div className="kill-siblings-menu">{entries.map((entry) => <Link to={`/killmail/${entry.id}`} key={entry.id}>{shipImage(entry.typeId, 32) && <img src={shipImage(entry.typeId, 32)} alt="" width="20" height="20" loading="lazy" />}<span>{entry.name}</span><em>{formatIsk(entry.value)}</em></Link>)}</div>
    </details>
  );
}

interface ToolLink { label: string; description: string; url: string; }
interface ToolGroup { name: string; links: ToolLink[]; }

function killToolGroups(detail: KillDetail, systemName: string): ToolGroup[] {
  const { victim } = detail;
  const ship = String(victim.ship_type_id);
  const group = victim.ship_group_id ? String(victim.ship_group_id) : '';
  const character = victim.character_id ? String(victim.character_id) : '';
  const corporation = victim.corporation_id ? String(victim.corporation_id) : '';
  const alliance = victim.alliance_id ? String(victim.alliance_id) : '';
  const region = detail.region_id ? String(detail.region_id) : '';
  const constellation = detail.constellation_id ? String(detail.constellation_id) : '';
  const system = String(detail.solar_system_id);
  const killId = String(detail.killmail_id);
  const hash = encodeURIComponent(detail.killmail_hash);
  const regionName = detail.region_name || '';
  const constellationName = detail.constellation_name || '';
  const finalBlow = detail.attackers.find((attacker) => attacker.final_blow);
  const topDamage = detail.attackers[0];
  const finalShip = finalBlow?.ship_type_id ? String(finalBlow.ship_type_id) : '';
  const topShip = topDamage?.ship_type_id ? String(topDamage.ship_type_id) : '';
  const mapName = (value: string) => encodeURIComponent(value.replaceAll(' ', '_'));
  const identity = (base: string): ToolLink[] => [
    ...(character ? [{ label: 'Character', description: victim.character_name || 'Character', url: `${base}/character/${character}` }] : []),
    ...(corporation ? [{ label: 'Corporation', description: victim.corporation_name || 'Corporation', url: `${base}/corporation/${corporation}` }] : []),
    ...(alliance ? [{ label: 'Alliance', description: victim.alliance_name || 'Alliance', url: `${base}/alliance/${alliance}` }] : []),
  ];
  const groups: ToolGroup[] = [];
  const add = (name: string, links: ToolLink[]) => { if (links.length) groups.push({ name, links }); };
  add('DOTLAN', [
    { label: 'System', description: systemName, url: `https://evemaps.dotlan.net/system/${encodeURIComponent(systemName)}` },
    ...(constellationName ? [{ label: 'Constellation', description: constellationName, url: `https://evemaps.dotlan.net/map/${encodeURIComponent(regionName)}/${encodeURIComponent(constellationName)}` }] : []),
    ...(regionName ? [{ label: 'Region', description: regionName, url: `https://evemaps.dotlan.net/region/${encodeURIComponent(regionName)}` }] : []),
  ]);
  if (regionName) add('EVEEye', [{ label: 'Region', description: regionName, url: `https://eveeye.com/?m=${encodeURIComponent(regionName)}` }]);
  add('Missioneer', [
    { label: 'System', description: systemName, url: `https://evemissioneer.com/system/${system}` },
    ...(region ? [{ label: 'Region', description: regionName, url: `https://evemissioneer.com/r/${region}` }] : []),
  ]);
  add('EveShip.fit', [{ label: 'Fitting', description: victim.ship_name || 'Ship', url: `https://eveship.fit/?fit=killmail:${killId}/${hash}` }]);
  add('EVERef', [
    ...(group ? [{ label: 'Ship Group', description: victim.ship_group_name || 'Ship group', url: `https://everef.net/group/${group}` }] : []),
    { label: 'Ship', description: victim.ship_name || 'Ship', url: `https://everef.net/type/${ship}` },
  ]);
  add('Jita.Space', [
    { label: 'System', description: systemName, url: `https://www.jita.space/system/${system}` },
    ...(constellation ? [{ label: 'Constellation', description: constellationName, url: `https://www.jita.space/constellation/${constellation}` }] : []),
    ...(region ? [{ label: 'Region', description: regionName, url: `https://www.jita.space/region/${region}` }] : []),
  ]);
  add('EVEWho', identity('https://evewho.com'));
  add('Capsuleers.app', [
    ...identity('https://capsuleers.app'),
    { label: 'Ship', description: victim.ship_name || 'Ship', url: `https://capsuleers.app/items/${ship}` },
    ...(regionName ? [{ label: 'Region', description: regionName, url: `https://capsuleers.app/tools/map/${mapName(regionName)}` }] : []),
    ...(regionName && systemName ? [{ label: 'System', description: systemName, url: `https://capsuleers.app/tools/map/${mapName(regionName)}?system=${mapName(systemName)}` }] : []),
  ]);
  add('zKillboard', [
    { label: 'Killmail', description: `#${killId}`, url: `https://zkillboard.com/kill/${killId}/` },
    { label: 'System', description: systemName, url: `https://zkillboard.com/system/${system}/` },
    ...(constellation ? [{ label: 'Constellation', description: constellationName, url: `https://zkillboard.com/constellation/${constellation}/` }] : []),
    ...(region ? [{ label: 'Region', description: regionName, url: `https://zkillboard.com/region/${region}/` }] : []),
    ...(group ? [{ label: 'Ship Group', description: victim.ship_group_name || 'Ship group', url: `https://zkillboard.com/group/${group}/` }] : []),
    { label: 'Ship', description: victim.ship_name || 'Ship', url: `https://zkillboard.com/ship/${ship}/` },
    ...identity('https://zkillboard.com').map((link) => ({ ...link, url: `${link.url}/` })),
  ]);
  add('kb.evetools', [
    { label: 'Killmail', description: `#${killId}`, url: `https://kb.evetools.org/kill/${killId}` },
    { label: 'Victim Ship', description: victim.ship_name || 'Ship', url: `https://kb.evetools.org/ship/${ship}` },
    ...(finalShip ? [{ label: 'Final Blow Ship', description: finalBlow?.ship_name || 'Ship', url: `https://kb.evetools.org/ship/${finalShip}` }] : []),
    ...(topShip ? [{ label: 'Top Damage Ship', description: topDamage?.ship_name || 'Ship', url: `https://kb.evetools.org/ship/${topShip}` }] : []),
    ...identity('https://kb.evetools.org'),
    { label: 'System', description: systemName, url: `https://kb.evetools.org/system/${system}` },
    ...(region ? [{ label: 'Region', description: regionName, url: `https://kb.evetools.org/region/${region}` }] : []),
  ]);
  add('SocketKill', [{ label: 'Killmail', description: `#${killId}`, url: `https://socketkill.com/kill/${killId}` }]);
  add('ESI', [{ label: 'Raw Killmail', description: 'JSON from CCP', url: `https://esi.evetech.net/latest/killmails/${killId}/${hash}/` }]);
  add('EVE-KILL', [{ label: 'Killmail', description: `#${killId}`, url: `https://eve-kill.com/kill/${killId}` }]);
  return groups;
}

function ToolLinks({ detail, systemName }: { detail: KillDetail; systemName: string }) {
  const tools = killToolGroups(detail, systemName);
  return <div className="kill-tool-grid">{tools.map((tool) => <div key={tool.name}><h3>{tool.name}</h3>{tool.links.map((link) => <a href={link.url} target="_blank" rel="noopener noreferrer nofollow" key={link.url}><span>{link.label}</span><small>{link.description}</small></a>)}</div>)}</div>;
}

function OpenInMenu({ detail, systemName }: { detail: KillDetail; systemName: string }) {
  const tools = killToolGroups(detail, systemName);
  return <details className="kill-dropdown kill-tools-menu"><summary><ExternalLink size={14} />Open in <small>{tools.length}</small><ChevronDown size={12} /></summary><div className="kill-tools-popover"><ToolLinks detail={detail} systemName={systemName} /></div></details>;
}

function KillWheel({ detail, names, onOpenFit }: { detail: KillDetail; names: NameMap; onOpenFit: () => void }) {
  const [hovered, setHovered] = useState<KillItem | null>(null);
  const slots = useMemo<WheelSlot[]>(() => {
    const result: WheelSlot[] = wheelGroups.flatMap(({ group, count }) => Array.from({ length: count }, (_, index) => ({ group, position: wheelPosition(group, index) })));
    const byFlag = new Map<number, number>();
    let slotIndex = 0;
    for (const { count, flag } of wheelGroups) for (let index = 0; index < count; index += 1) byFlag.set(flag + index, slotIndex++);
    for (const item of detail.items) {
      if (item.parent_index !== null || item.flag_id === null) continue;
      const index = byFlag.get(item.flag_id);
      if (index === undefined) continue;
      if (item.category_id === 8) result[index].ammo = item;
      else result[index].item = item;
    }
    return result;
  }, [detail.items]);
  const hasSubsystems = slots.some((slot) => slot.group === 'sub' && slot.item);
  const shipName = typeLabel(detail.victim.ship_name, detail.victim.ship_type_id, 'Ship type', names);
  const background = shipRender(detail.victim.ship_type_id, 512);
  return (
    <div className="kill-wheel-wrap">
      <button type="button" className="kill-load-fit" title="Open this fit in the editor" onClick={onOpenFit}><Wrench size={13} />Load in Editor</button>
      <div className="kill-wheel" data-kill-wheel>
        <div className="kill-wheel-background">{background && <img src={background} alt={shipName} width="512" height="512" fetchPriority="high" />}</div>
        <svg className="kill-wheel-outer" viewBox="24 24 464 464" aria-hidden="true"><circle cx="256" cy="256" r="224" fill="none" stroke="black" strokeWidth="16" /></svg>
        <svg className="kill-wheel-inner" viewBox="24 24 464 464" aria-hidden="true"><circle cx="256" cy="256" r="195" fill="none" stroke="black" strokeWidth="46" strokeOpacity="0.6" /></svg>
        <div className="kill-wheel-tooltip" hidden={!hovered}><div><strong>{hovered ? typeLabel(hovered.type_name, hovered.type_id, 'Type', names) : ''}</strong><span>{hovered ? `${formatNumber(hovered.quantity_dropped)} dropped / ${formatNumber(hovered.quantity_destroyed)} destroyed` : ''}</span></div></div>
        {(['top', 'right', 'bottom', 'left'] as WheelGroup[]).map((group) => <i className={`kill-wheel-dot ${group}`} style={wheelPosition(group, -1)} key={group} />)}
        {slots.map((slot, index) => (slot.group !== 'sub' || hasSubsystems) && <div className={`kill-wheel-slot ${slot.group}`} style={slot.position} key={`${slot.group}-${index}`}>{slot.item && <div className="kill-wheel-module" tabIndex={0} data-name={typeLabel(slot.item.type_name, slot.item.type_id, 'Type', names)} data-dropped={slot.item.quantity_dropped} data-destroyed={slot.item.quantity_destroyed} onMouseEnter={() => setHovered(slot.item || null)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(slot.item || null)} onBlur={() => setHovered(null)}>{shipImage(slot.item.type_id, 64) && <img src={shipImage(slot.item.type_id, 64)} alt={typeLabel(slot.item.type_name, slot.item.type_id, 'Type', names)} width="42" height="42" loading="lazy" />}{slot.ammo && shipImage(slot.ammo.type_id, 64) && <img className="kill-wheel-ammo" src={shipImage(slot.ammo.type_id, 64)} alt={typeLabel(slot.ammo.type_name, slot.ammo.type_id, 'Type', names)} width="20" height="20" loading="lazy" />}</div>}</div>)}
      </div>
    </div>
  );
}

function KillInfoStats({ detail, names, interactive = true }: { detail: KillDetail; names: NameMap; interactive?: boolean }) {
  const { victim } = detail;
  const shipName = typeLabel(victim.ship_name, victim.ship_type_id, 'Ship type', names);
  const systemName = names[detail.solar_system_id] || detail.solar_system_name || `System ${detail.solar_system_id}`;
  const constellationName = detail.constellation_id !== null ? names[detail.constellation_id] || detail.constellation_name || `Constellation ${detail.constellation_id}` : detail.constellation_name || 'Unknown constellation';
  const regionName = detail.region_id !== null ? names[detail.region_id] || detail.region_name || `Region ${detail.region_id}` : detail.region_name || 'Unknown region';
  const location = locationName(detail.location, names);
  const distance = locationDistance(detail.location);
  return (
    <>
      <div className="kill-info-stats">
        <div><span>Ship</span><strong>{shipImage(victim.ship_type_id, 16) && <img src={shipImage(victim.ship_type_id, 16)} alt="" width="16" height="16" />}<Link to={`/kills?ship_type_id=${victim.ship_type_id}`}>{shipName}</Link>{victim.ship_group_name && <small>({victim.ship_group_name})</small>}</strong></div>
        <div><span>System</span><strong><MapPin size={16} /><Link to={`/entity/system/${detail.solar_system_id}`}><em className={killSecurityClass(detail.solar_system_security)}>{detail.solar_system_security?.toFixed(1) ?? '—'}</em> {systemName}</Link></strong></div>
        <div><span>Constellation</span><strong>{detail.constellation_id !== null ? <Link to={`/entity/constellation/${detail.constellation_id}`}>{constellationName}</Link> : constellationName}</strong></div>
        <div><span>Region</span><strong>{detail.region_id !== null ? <Link to={`/entity/region/${detail.region_id}`}>{regionName}</Link> : regionName}</strong></div>
        {location && <div className="kill-info-location" title={location} aria-label={`Location: ${location}`}><span>Location</span><strong title={location}>{location}</strong></div>}
        {distance !== null && <div><span>Distance</span><strong>{formatNumber(distance)} m</strong></div>}
        <div><span>Time</span><strong>{interactive ? relativeTime(detail.killmail_time) : formatTime(detail.killmail_time)}</strong></div>
        <div><span>Damage Taken</span><strong className="red">{formatNumber(victim.damage_taken)}</strong></div>
        <div><span>Attackers</span><strong>{formatNumber(detail.attacker_count)}</strong></div>
      </div>
      <div className="kill-info-loss"><i style={{ width: `${destroyedPercent(detail)}%` }} /></div>
      <div className="kill-info-values">
        <div><span>Destroyed</span><strong className="red">{formatIsk(detail.destroyed_value)}</strong></div>
        <div><span>Dropped</span><strong className="green">{formatIsk(detail.dropped_value)}</strong></div>
        {detail.fitted_value > 0 && <div><span>Modules</span><strong>{formatIsk(detail.fitted_value)}</strong></div>}
        {victim.ship_price > 0 && <div><span>Ship</span><strong>{formatIsk(victim.ship_price)}</strong></div>}
        <div className="kill-info-total"><span>Total Value</span><strong>{formatIsk(detail.total_value)}</strong></div>
      </div>
    </>
  );
}

function VictimCard({ detail, names }: { detail: KillDetail; names: NameMap }) {
  const { victim } = detail;
  const view = victimView(victim, names, detail.is_npc);
  const victimName = view.primary;
  const primaryLink = view.primaryKind === 'character' && victim.character_id !== null
    ? `/entity/character/${victim.character_id}`
    : view.primaryKind === 'corporation' && victim.corporation_id !== null
      ? `/entity/corporation/${victim.corporation_id}`
      : view.primaryKind === 'alliance' && victim.alliance_id !== null
        ? `/entity/alliance/${victim.alliance_id}`
        : null;
  const portrait = characterImage(victim.character_id, 252);
  return (
    <div className="kill-victim-card">
      <div className="kill-victim-portrait">
        {portrait ? (victim.character_id !== null ? <Link to={`/entity/character/${victim.character_id}`} aria-label={`Character: ${victimName}`}><img src={portrait} alt={victimName} width="252" height="252" /></Link> : <img src={portrait} alt={victimName} width="252" height="252" />) : <div className="kill-no-portrait"><Building2 size={36} /></div>}
        <div className="kill-victim-badges">{detail.is_solo && <b>SOLO</b>}{detail.is_npc && <b>NPC</b>}{detail.total_value >= 1e9 && <b>{formatIsk(detail.total_value).replace(/ ISK$/, '')}</b>}</div>
        <div className="kill-victim-logos">{victim.corporation_id !== null && <Link to={`/entity/corporation/${victim.corporation_id}`}><img src={entityImage('corporation', victim.corporation_id, 64)} alt="" width="40" height="40" /></Link>}{victim.alliance_id !== null && <Link to={`/entity/alliance/${victim.alliance_id}`}><img src={entityImage('alliance', victim.alliance_id, 64)} alt="" width="40" height="40" /></Link>}</div>
        <div className="kill-victim-name"><strong>{primaryLink ? <Link to={primaryLink}>{victimName}</Link> : victimName}</strong>{view.primaryKind !== 'corporation' && victim.corporation_id !== null && <Link to={`/entity/corporation/${victim.corporation_id}`}>{view.corporation}</Link>}{view.primaryKind !== 'alliance' && victim.alliance_id !== null && <Link to={`/entity/alliance/${victim.alliance_id}`}>{view.alliance}</Link>}</div>
      </div>
      <KillInfoStats detail={detail} names={names} />
    </div>
  );
}

function VictimCompact({ detail, names }: { detail: KillDetail; names: NameMap }) {
  const { victim } = detail;
  const view = victimView(victim, names, detail.is_npc);
  const secondary = view.structure ? view.secondary : view.corporation || 'No corporation';
  return <div className="kill-victim-compact"><div className="kill-compact-identity">{characterImage(victim.character_id, 64) && <Link to={victim.character_id !== null ? `/entity/character/${victim.character_id}` : '#'}><img src={characterImage(victim.character_id, 64)} alt="" width="64" height="64" /></Link>}<div><strong>{view.primary}</strong>{secondary && <span>{secondary}</span>}{!view.structure && <small>{view.alliance || ''}</small>}</div>{victim.corporation_id !== null && <Link to={`/entity/corporation/${victim.corporation_id}`}><img src={entityImage('corporation', victim.corporation_id, 64)} alt="" width="64" height="64" /></Link>}{victim.alliance_id !== null && <Link to={`/entity/alliance/${victim.alliance_id}`}><img src={entityImage('alliance', victim.alliance_id, 64)} alt="" width="64" height="64" /></Link>}</div><KillInfoStats detail={detail} names={names} interactive={false} /></div>;
}

function attackerName(attacker: Attacker, names: NameMap): string {
  return attacker.character_name || names[attacker.character_id ?? -1] || (attacker.character_id !== null ? `Character ${attacker.character_id}` : attacker.ship_name || names[attacker.ship_type_id ?? -1] || 'NPC');
}

function FeaturedAttacker({ attacker, badge, className, total, names }: { attacker: Attacker; badge: string; className: string; total: number; names: NameMap }) {
  const name = attackerName(attacker, names);
  const shipName = typeLabel(attacker.ship_name, attacker.ship_type_id, 'Ship type', names);
  const weaponName = typeLabel(attacker.weapon_name, attacker.weapon_type_id, 'Weapon type', names);
  const ship = shipRender(attacker.ship_type_id, 512);
  return <div className={`kill-featured-card ${className}`}>{ship && <img className="kill-featured-ship" src={ship} alt={shipName} loading="lazy" />}<div className="kill-featured-shade" /><b>{badge}</b>{attacker.character_id !== null && <Link className="kill-featured-portrait" to={`/entity/character/${attacker.character_id}`}><img src={characterImage(attacker.character_id, 128)} alt={name} width="64" height="64" loading="lazy" /></Link>}<div className="kill-featured-label"><div className="kill-featured-label-title">{shipImage(attacker.ship_type_id, 64) && <img className="kill-featured-ship-icon" src={shipImage(attacker.ship_type_id, 64)} alt={shipName} width="40" height="40" loading="lazy" />}<strong>{attacker.character_id !== null ? <Link to={`/entity/character/${attacker.character_id}`}>{name}</Link> : name}</strong></div><div className="kill-featured-meta">{attacker.ship_type_id !== null ? <Link className="kill-featured-ship-link" to={`/kills?ship_type_id=${attacker.ship_type_id}`}>{shipName}</Link> : <span className="kill-featured-ship-link">{shipName}</span>}{attacker.weapon_name || attacker.weapon_type_id ? <span className="kill-featured-weapon">— {weaponName}</span> : null}</div><small>⚡ {formatNumber(attacker.damage_done)} ({damagePercent(attacker.damage_done, total)}%)</small></div></div>;
}

function AttackerRow({ attacker, index, total, highest, names, showAll }: { attacker: Attacker; index: number; total: number; highest: number; names: NameMap; showAll: boolean }) {
  const name = attackerName(attacker, names);
  const shipName = typeLabel(attacker.ship_name, attacker.ship_type_id, 'Ship type', names);
  const weaponName = typeLabel(attacker.weapon_name, attacker.weapon_type_id, 'Weapon type', names);
  const corporation = names[attacker.corporation_id ?? -1] || attacker.corporation_name || 'Unknown corporation';
  const portrait = characterImage(attacker.character_id, 48);
  return <div className={`kill-attacker-row${attacker.final_blow ? ' final' : ''}${index >= 10 ? ' extra' : ''}`} style={!showAll && index >= 10 ? { display: 'none' } : undefined} data-kill-attacker-index={index}><i className="kill-damage-bar" style={{ width: `${highest > 0 ? (attacker.damage_done / highest) * 100 : 0}%` }} /><div className="kill-attacker-inner">{portrait ? <Link to={`/entity/character/${attacker.character_id}`}><img src={portrait} alt={name} width="48" height="48" loading="lazy" /></Link> : shipImage(attacker.ship_type_id, 48) && <img src={shipImage(attacker.ship_type_id, 48)} alt={shipName} width="48" height="48" loading="lazy" />}{attacker.ship_type_id !== null && <Link to={`/kills?ship_type_id=${attacker.ship_type_id}`} title={attacker.weapon_name || ''}><img src={shipImage(attacker.ship_type_id, 48)} alt={shipName} width="48" height="48" loading="lazy" /></Link>}<div className="kill-attacker-info"><strong>{attacker.character_id !== null ? <Link to={`/entity/character/${attacker.character_id}`}>{name}</Link> : name}{attacker.final_blow && <b>Final blow</b>}</strong><span>{shipName}{attacker.weapon_name || attacker.weapon_type_id ? ` · ${weaponName}` : ''}</span><span>{attacker.corporation_id !== null && <Link to={`/entity/corporation/${attacker.corporation_id}`}>{corporation}</Link>}</span>{attacker.alliance_id !== null && <small><Link to={`/entity/alliance/${attacker.alliance_id}`}>{names[attacker.alliance_id] || attacker.alliance_name || `Alliance ${attacker.alliance_id}`}</Link></small>}</div><div className="kill-attacker-damage"><strong>{formatNumber(attacker.damage_done)}</strong><span>{damagePercent(attacker.damage_done, total)}%</span></div></div></div>;
}

function AttackerPanel({ detail, names }: { detail: KillDetail; names: NameMap }) {
  const [showAll, setShowAll] = useState(false);
  const finalBlow = detail.attackers.find((attacker) => attacker.final_blow);
  const topCandidate = detail.attackers[0];
  const topDamage = topCandidate && (!finalBlow || (topCandidate.character_id !== null ? topCandidate.character_id !== finalBlow.character_id : topCandidate.corporation_id !== finalBlow.corporation_id)) ? topCandidate : undefined;
  const highest = Math.max(0, ...detail.attackers.map((attacker) => attacker.damage_done));
  return <section className="kill-attacker-panel"><div className="kill-featured">{finalBlow && <FeaturedAttacker attacker={finalBlow} badge="Final blow" className="final" total={detail.total_damage} names={names} />}{topDamage && <FeaturedAttacker attacker={topDamage} badge="Top damage" className="top" total={detail.total_damage} names={names} />}</div><div className="kill-attackers-title">Attackers ({formatNumber(detail.attacker_count)})</div><div className="kill-attackers">{detail.attackers.map((attacker, index) => <AttackerRow key={`${attacker.character_id ?? 'unknown'}-${index}`} attacker={attacker} index={index} total={detail.total_damage} highest={highest} names={names} showAll={showAll} />)}</div>{detail.attackers.length > 10 && <button className="kill-show-more" type="button" onClick={() => setShowAll((value) => !value)}>{showAll ? 'Show less' : `Show more (${detail.attackers.length - 10} remaining)`}</button>}</section>;
}

function KillItemsTable({ detail, names }: { detail: KillDetail; names: NameMap }) {
  const [sortKey, setSortKey] = useState<ItemSort>('slot');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const groups = useMemo(() => {
    const itemName = (item: KillItem) => names[item.type_id] || item.type_name || `Type ${item.type_id}`;
    const itemValue = (item: KillItem) => item.is_container
      ? detail.items.filter((child) => child.parent_index === item.item_index).reduce((sum, child) => sum + child.price * (child.quantity_dropped + child.quantity_destroyed), 0)
      : item.total_value || item.price * (item.quantity_dropped + item.quantity_destroyed);
    const itemDropped = (item: KillItem) => item.is_container
      ? detail.items.filter((child) => child.parent_index === item.item_index).reduce((sum, child) => sum + child.price * child.quantity_dropped, 0)
      : item.price * item.quantity_dropped;
    const itemDestroyed = (item: KillItem) => item.is_container
      ? detail.items.filter((child) => child.parent_index === item.item_index).reduce((sum, child) => sum + child.price * child.quantity_destroyed, 0)
      : item.price * item.quantity_destroyed;
    const sorted = (items: KillItem[]) => sortKey === 'slot' ? items : [...items].sort((left, right) => {
      const a = sortKey === 'name' ? itemName(left) : sortKey === 'dropped' ? left.quantity_dropped : sortKey === 'destroyed' ? left.quantity_destroyed : left.total_value;
      const b = sortKey === 'name' ? itemName(right) : sortKey === 'dropped' ? right.quantity_dropped : sortKey === 'destroyed' ? right.quantity_destroyed : right.total_value;
      return (a < b ? -1 : a > b ? 1 : 0) * direction;
    });
    const bySlot = new Map<string, KillItem[]>();
    for (const item of detail.items) {
      if (item.slot === 'container_item') continue;
      const slot = item.slot || item.flag_name || 'other';
      const rows = bySlot.get(slot) || [];
      if (!item.is_container) {
        const existing = rows.find((row) => !row.is_container && row.type_id === item.type_id);
        if (existing) {
          existing.quantity_dropped += item.quantity_dropped;
          existing.quantity_destroyed += item.quantity_destroyed;
          existing.total_value += item.total_value;
          continue;
        }
      }
      rows.push({ ...item });
      bySlot.set(slot, rows);
    }
    return [...bySlot.entries()]
      .sort(([left], [right]) => killSlotOrder.indexOf(left) - killSlotOrder.indexOf(right))
      .map(([slot, rows]) => ({ slot, rows: sorted(rows), dropped: rows.reduce((sum, item) => sum + itemDropped(item), 0), destroyed: rows.reduce((sum, item) => sum + itemDestroyed(item), 0), value: rows.reduce((sum, item) => sum + itemValue(item), 0) }));
  }, [detail.items, direction, names, sortKey]);
  const otherValue = Math.max(0, detail.total_value - detail.victim.ship_price - detail.fitted_value);
  const sort = (key: ItemSort) => { if (sortKey === key) setDirection((value) => value === 1 ? -1 : 1); else { setSortKey(key); setDirection(1); } };
  const arrow = (key: ItemSort) => sortKey === key ? (direction === 1 ? '↑' : '↓') : '';
  const toggle = (slot: string) => setCollapsed((current) => { const next = new Set(current); if (next.has(slot)) next.delete(slot); else next.add(slot); return next; });
  const renderRow = (item: KillItem, child = false) => {
    const value = item.is_container
      ? detail.items.filter((child) => child.parent_index === item.item_index).reduce((sum, child) => sum + child.price * (child.quantity_dropped + child.quantity_destroyed), 0)
      : item.total_value || item.price * (item.quantity_dropped + item.quantity_destroyed);
    return <Link className={`kill-items-grid kill-item-row${item.quantity_destroyed ? ' destroyed' : ''}${item.quantity_dropped ? ' dropped' : ''}${child ? ' child' : ''}`} to={`/kills?ship_type_id=${item.type_id}`} data-name={names[item.type_id] || item.type_name || ''} data-dropped={item.quantity_dropped} data-destroyed={item.quantity_destroyed} data-value={value} key={`${item.item_index}-${child ? 'child' : 'row'}`}><img src={shipImage(item.type_id, 64)} alt="" width="24" height="24" loading="lazy" /><span>{names[item.type_id] || item.type_name || `Type ${item.type_id}`}</span><span>{item.quantity_dropped > 0 && <b className="green">{formatNumber(item.quantity_dropped)}</b>}</span><span>{item.quantity_destroyed > 0 && <b className="red">{formatNumber(item.quantity_destroyed)}</b>}</span><span className="kill-item-mobile-qty">{item.quantity_dropped > 0 && <b className="green">{formatNumber(item.quantity_dropped)}</b>}{item.quantity_dropped > 0 && item.quantity_destroyed > 0 && <i>/</i>}{item.quantity_destroyed > 0 && <b className="red">{formatNumber(item.quantity_destroyed)}</b>}</span><em>{value > 0 ? formatIsk(value) : ''}</em></Link>;
  };
  return <div className="kill-items-table"><div className="kill-items-grid kill-items-heading"><span /><button type="button" onClick={() => sort('name')}>Item <i>{arrow('name')}</i></button><button type="button" onClick={() => sort('dropped')}><span className="kill-sort-desktop">Dropped</span><span className="kill-sort-mobile">Drop</span> <i>{arrow('dropped')}</i></button><button type="button" onClick={() => sort('destroyed')}><span className="kill-sort-desktop">Destroyed</span><span className="kill-sort-mobile">Lost</span> <i>{arrow('destroyed')}</i></button><button type="button" className="kill-mobile-qty-heading" onClick={() => sort('destroyed')}>D/L <i>{arrow('destroyed')}</i></button><button type="button" className="kill-value-heading" onClick={() => sort('value')}>Value <i>{arrow('value')}</i></button></div><div className="kill-items-grid kill-hull-row"><img src={shipImage(detail.victim.ship_type_id, 64)} alt="" width="24" height="24" /><Link to={`/kills?ship_type_id=${detail.victim.ship_type_id}`}>{typeLabel(detail.victim.ship_name, detail.victim.ship_type_id, 'Ship type', names)} {detail.victim.ship_group_name && <small>({detail.victim.ship_group_name})</small>}</Link><span /><b>1</b><span className="kill-item-mobile-qty"><b className="red">1</b></span><em>{formatIsk(detail.victim.ship_price)}</em></div>{groups.map((group) => <section className="kill-item-group" data-kill-slot={group.slot} key={group.slot}><button className="kill-items-grid kill-group-heading" type="button" aria-expanded={!collapsed.has(group.slot)} onClick={() => toggle(group.slot)}><span><ChevronDown size={14} /></span><strong>{slotLabel(group.slot)} <small>({group.rows.length})</small></strong><em className="green">{group.dropped > 0 ? formatIsk(group.dropped) : ''}</em><em className="red">{group.destroyed > 0 ? formatIsk(group.destroyed) : ''}</em><em>{formatIsk(group.value)}</em><span className="kill-group-mobile-summary">{group.dropped > 0 && <b className="green">Dropped {formatIsk(group.dropped)}</b>}{group.destroyed > 0 && <b className="red">Lost {formatIsk(group.destroyed)}</b>}</span></button>{!collapsed.has(group.slot) && <div className="kill-group-rows">{group.rows.filter((item) => item.parent_index === null).map((item) => <Fragment key={item.item_index}>{renderRow(item)}{detail.items.filter((child) => child.parent_index === item.item_index).map((child) => renderRow(child, true))}</Fragment>)}</div>}</section>)}<div className="kill-items-footer">{detail.fitted_value > 0 && <div><span>Modules</span><strong>{formatIsk(detail.fitted_value)}</strong></div>}{detail.victim.ship_price > 0 && <div><span>Ship</span><strong>{formatIsk(detail.victim.ship_price)}</strong></div>}{otherValue > 0 && <div><span>Cargo &amp; other</span><strong>{formatIsk(otherValue)}</strong></div>}<div className="total"><span>Breakdown subtotal</span><strong>{formatIsk(detail.victim.ship_price + detail.fitted_value + otherValue)}</strong></div></div><p className="kill-items-valuation-note">Prices in the breakdown can differ from the recorded kill value.</p></div>;
}

export function KillmailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [reloadKey, setReloadKey] = useState(0);
  const [detail, setDetail] = useState<KillDetail | null>(null);
  const [esi, setEsi] = useState<Record<string, unknown> | null>(null);
  const [fitting, setFitting] = useState<Record<string, unknown> | null>(null);
  const [eft, setEft] = useState<string | null>(null);
  const [esiError, setEsiError] = useState('');
  const [fittingError, setFittingError] = useState('');
  const [eftError, setEftError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [copyStatus, setCopyStatus] = useState<{ target: CopyTarget; ok: boolean } | null>(null);
  const detailIds = useMemo(() => {
    if (!detail) return [];
    return [
      detail.victim.character_name ? null : detail.victim.character_id,
      detail.victim.corporation_name ? null : detail.victim.corporation_id,
      detail.victim.alliance_name ? null : detail.victim.alliance_id,
      detail.victim.ship_name ? null : detail.victim.ship_type_id,
      detail.solar_system_name ? null : detail.solar_system_id,
      detail.constellation_name ? null : detail.constellation_id,
      detail.region_name ? null : detail.region_id,
      asNumber(detail.location),
      ...detail.attackers.flatMap((attacker) => [
        attacker.character_name ? null : attacker.character_id,
        attacker.corporation_name ? null : attacker.corporation_id,
        attacker.alliance_name ? null : attacker.alliance_id,
        attacker.ship_name ? null : attacker.ship_type_id,
        attacker.weapon_name ? null : attacker.weapon_type_id,
      ]),
      ...detail.items.filter((item) => !item.type_name).map((item) => item.type_id),
      ...detail.siblings.map((sibling) => asNumber(sibling.ship_type_id)),
    ];
  }, [detail]);
  const names = useEntityNames(detailIds);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setDetail(null);
    setEsi(null);
    setFitting(null);
    setEft(null);
    setEsiError('');
    setFittingError('');
    setEftError('');
    setCopyStatus(null);
    if (!id) {
      setLoading(false);
      setError('A killmail ID is required.');
      return () => { active = false; };
    }
    Promise.allSettled([fetchKill(id), fetchEsi(id), fetchFitting(id), fetchEft(id)]).then(([detailResult, esiResult, fittingResult, eftResult]) => {
      if (!active) return;
      if (detailResult.status === 'fulfilled') setDetail(detailResult.value);
      else setError(errorMessage(detailResult.reason, 'The killmail could not be loaded.'));
      if (esiResult.status === 'fulfilled') setEsi(esiResult.value);
      else setEsiError(errorMessage(esiResult.reason, 'The ESI data could not be loaded.'));
      if (fittingResult.status === 'fulfilled') setFitting(fittingResult.value);
      else setFittingError(errorMessage(fittingResult.reason, 'The fitting could not be loaded.'));
      if (eftResult.status === 'fulfilled') setEft(eftResult.value);
      else setEftError(errorMessage(eftResult.reason, 'The EFT export could not be loaded.'));
      setLoading(false);
    }).catch((reason: unknown) => {
      if (!active) return;
      setError(errorMessage(reason, 'The killmail could not be loaded.'));
      setLoading(false);
    });
    return () => { active = false; };
  }, [id, reloadKey]);

  const copyText = async (value: string, target: CopyTarget) => {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
      setCopyStatus({ target, ok: true });
    } catch {
      setCopyStatus({ target, ok: false });
    }
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const current = tabs.findIndex((item) => item.id === tab);
    let next = current;
    if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    const nextTab = tabs[next].id;
    setTab(nextTab);
    document.getElementById(`killmail-tab-${nextTab}`)?.focus();
  };

  if (loading) return <Loading label="Loading killmail…" />;
  if (error) return <div className="killmail-page"><Link className="back-link" to="/kills"><ArrowLeft size={15} />Back to kills</Link><ErrorState message={error} retry={() => setReloadKey((value) => value + 1)} /></div>;
  if (!detail) return <div className="killmail-page"><Link className="back-link" to="/kills"><ArrowLeft size={15} />Back to kills</Link><EmptyState title="Killmail not found" body="The API returned no killmail detail." /></div>;

  const { victim } = detail;
  const finalBlow = detail.attackers.find((attacker) => attacker.final_blow);
  const victimName = victimView(victim, names, detail.is_npc).primary;
  const finalBlowName = finalBlow ? attackerName(finalBlow, names) : 'one attacker';
  const shipName = typeLabel(victim.ship_name, victim.ship_type_id, 'Ship type', names);
  const systemName = names[detail.solar_system_id] || detail.solar_system_name || `System ${detail.solar_system_id}`;
  const regionName = detail.region_id !== null ? names[detail.region_id] || detail.region_name || `Region ${detail.region_id}` : detail.region_name || 'Unknown region';
  const headline = detail.is_solo ? `${shipName} destroyed in ${systemName} solo by ${finalBlowName}` : `${shipName} destroyed in ${systemName} by ${detail.attacker_count} attacker${detail.attacker_count === 1 ? '' : 's'}`;
  const groups = fittingGroups(fitting);

  return (
    <div className="killmail-page kill-detail">
      <Link className="back-link" to="/kills"><ArrowLeft size={15} />Back to kills</Link>
      <section className="hero-surface glass-panel kill-hero" aria-labelledby="killmail-title">
        <div className="kill-hero-top">
          <div className="kill-hero-intro"><h1 id="killmail-title">{headline}</h1><div className="kill-hero-meta"><span><UserRound size={14} />{victimName}</span><Link to={`/entity/system/${detail.solar_system_id}`}><MapPin size={14} /><em className={killSecurityClass(detail.solar_system_security)}>{detail.solar_system_security?.toFixed(1) ?? '—'}</em> {systemName}</Link>{detail.region_id !== null && <Link to={`/entity/region/${detail.region_id}`}><small>{regionName}</small></Link>}<time dateTime={detail.killmail_time}><Clock size={14} />{formatTime(detail.killmail_time)}<small>({relativeTime(detail.killmail_time)})</small></time>{detail.points > 0 && <span className="kill-points"><Star size={14} />{formatNumber(detail.points)} pts</span>}</div></div>
          <div className="kill-hero-row">
            <div className="kill-hero-tiles">
              <div className="kill-tile"><span><Coins size={13} />Total value</span><strong className="total">{formatIsk(detail.total_value)}</strong></div>
              <div className="kill-tile"><span><Flame size={13} />Destroyed</span><strong className="destroyed">{formatIsk(detail.destroyed_value)}</strong></div>
              <div className="kill-tile"><span><Package size={13} />Dropped</span><strong className="dropped">{formatIsk(detail.dropped_value)}</strong></div>
              <div className="kill-tile"><span><Wrench size={13} />Hull &amp; fit</span><strong className="fitted">{formatIsk(detail.fitted_value)}</strong></div>
              <div className="kill-tile"><span><Zap size={13} />Damage</span><strong className="damage">{formatNumber(detail.total_damage)}</strong></div>
              <div className="kill-hero-tiles-secondary"><div className="kill-tile"><span><Users size={13} />Attackers</span><strong className="attackers">{formatNumber(detail.attacker_count)}</strong></div></div>
            </div>
            <div className="kill-hero-actions">{detail.is_solo && <span className="kill-hero-badge solo"><Swords size={13} />Solo</span>}{detail.is_npc && <span className="kill-hero-badge npc"><Bot size={13} />NPC</span>}<Link className="kill-hero-button" to={`/battle/${detail.killmail_id}?killmail=${detail.killmail_id}`}><Swords size={13} />Battle report</Link><SiblingsMenu siblings={detail.siblings} names={names} /><OpenInMenu detail={detail} systemName={systemName} /><button className="kill-hero-button" type="button" onClick={() => void copyText(detail.killmail_hash, 'hash')}>{copyStatus?.target === 'hash' && copyStatus.ok ? <Check size={13} /> : <Copy size={13} />}{copyStatus?.target === 'hash' ? (copyStatus.ok ? 'Hash copied' : 'Copy failed') : 'Copy hash'}</button></div>
          </div>
        </div>
        {detail.destroyed_value + detail.dropped_value > 0 && <div className="kill-loss-bar"><i style={{ width: `${destroyedPercent(detail)}%` }} /></div>}
      </section>
      <nav className="kill-mobile-tabs" aria-label="Killmail views"><button type="button" className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}><Swords size={14} />Kill</button><button type="button" className={tab !== 'overview' ? 'active' : ''} onClick={() => setTab('raw')}><ExternalLink size={14} />Tools</button><Link to={`/battle/${detail.killmail_id}?killmail=${detail.killmail_id}`}><Swords size={14} />Battle</Link></nav>
      <div className="tabs kill-data-tabs" role="tablist" aria-label="Killmail data">{tabs.map((item) => <button key={item.id} className={`tab${tab === item.id ? ' is-active' : ''}`} id={`killmail-tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id} aria-controls={`killmail-panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1} onClick={() => setTab(item.id)} onKeyDown={onTabKeyDown}>{item.label}</button>)}</div>
      {tab === 'overview' && <><div className="kill-identity-row"><KillWheel detail={detail} names={names} onOpenFit={() => setTab('fitting')} /><VictimCard detail={detail} names={names} /></div><div className="kill-columns" data-kill-main><div className="kill-left"><div className="kill-mobile-victim"><VictimCompact detail={detail} names={names} /></div><KillItemsTable detail={detail} names={names} /></div><div className="kill-right">{detail.is_solo && finalBlow?.ship_type_id && <div className="kill-matchup" data-kill-matchup><header><span>{typeLabel(finalBlow.ship_name, finalBlow.ship_type_id, 'Ship type', names)} vs {shipName}</span><small>Solo</small></header><div className="kill-matchup-hulls"><Link to={`/kills?ship_type_id=${finalBlow.ship_type_id}`}><img src={shipImage(finalBlow.ship_type_id, 32)} alt="" width="32" height="32" />{typeLabel(finalBlow.ship_name, finalBlow.ship_type_id, 'Ship type', names)}</Link><span>vs</span><Link to={`/kills?ship_type_id=${victim.ship_type_id}`}><img src={shipImage(victim.ship_type_id, 32)} alt="" width="32" height="32" />{shipName}</Link></div><div className="kill-matchup-rate"><span>{formatNumber(finalBlow.damage_done)} damage</span><small>{damagePercent(finalBlow.damage_done, detail.total_damage)}%</small></div></div>}<AttackerPanel detail={detail} names={names} /><section className="kill-comments"><div className="kill-comments-title">Comments</div><p className="muted">No comments recorded.</p></section></div></div></>}
      <div className="kill-mobile-tools"><Link className="kill-hero-button" to={`/battle/${detail.killmail_id}?killmail=${detail.killmail_id}`}>Battle Report</Link><SiblingsMenu siblings={detail.siblings} names={names} /><ToolLinks detail={detail} systemName={systemName} /></div>
      <section className="tab-panel" id={`killmail-panel-${tab}`} role="tabpanel" aria-labelledby={`killmail-tab-${tab}`} tabIndex={0}>
        {tab === 'fitting' && <section className="panel" aria-labelledby="fitting-heading"><div className="section-heading"><h2 id="fitting-heading">Fitting</h2></div>{fittingError ? <ErrorState message={fittingError} /> : groups.length ? <div className="fitting-groups">{groups.map((group) => <section className="fitting-group" key={group.slot} aria-labelledby={`fitting-slot-${group.slot}`}><h3 id={`fitting-slot-${group.slot}`}>{slotLabel(group.slot)}</h3>{group.items.length ? <ul>{group.items.map((item) => <li key={`${group.slot}-${item.type_id}`}>{shipImage(item.type_id, 32) && <img src={shipImage(item.type_id, 32)} alt="" loading="lazy" />}<span>{names[item.type_id] || item.name || `Type ${item.type_id}`}</span><span className="fitting-quantity">×{formatNumber(item.quantity)}</span></li>)}</ul> : <p className="muted">No items in this slot.</p>}</section>)}</div> : <EmptyState title="No fitting recorded" body="The fitting response has no slot groups." />}</section>}
        {tab === 'raw' && <section className="panel" aria-labelledby="raw-heading"><div className="section-heading"><h2 id="raw-heading">ESI JSON</h2></div>{esiError ? <ErrorState message={esiError} /> : esi ? <pre className="json-view">{JSON.stringify(esi, null, 2)}</pre> : <EmptyState title="No ESI data" body="The ESI response is empty." />}</section>}
        {tab === 'eft' && <section className="panel" aria-labelledby="eft-heading"><div className="section-heading"><h2 id="eft-heading">EFT export</h2><button className="button button-small button-ghost" type="button" onClick={() => void copyText(eft || '', 'eft')} disabled={eft === null || Boolean(eftError)}>{copyStatus?.target === 'eft' && copyStatus.ok ? <Check size={14} /> : <Copy size={14} />}{copyStatus?.target === 'eft' ? (copyStatus.ok ? 'Copied' : 'Copy failed') : 'Copy EFT'}</button></div>{eftError ? <ErrorState message={eftError} /> : eft !== null ? <pre className="eft-view">{eft}</pre> : <EmptyState title="No EFT export" body="The EFT response is empty." />}</section>}
      </section>
    </div>
  );
}
