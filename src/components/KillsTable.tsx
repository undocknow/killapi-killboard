import { memo, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Users } from 'lucide-react';
import { characterImage, entityImage, formatIsk, formatNumber, formatTime, relativeTime, securityClass, shipImage } from '../format';
import { useEntityNames } from '../entityNames';
import type { KillSummary } from '../types';
import { EmptyState, ErrorState, Loading } from './PageState';
import { isStructureGroupName, resolveStructureVictim, type VictimPrimaryKind } from '../victim';

const Identity = memo(function Identity({ characterId, name, corporationId, corporation, allianceId, alliance, ship, shipTypeId, primaryKind = 'character' }: { characterId: number | null; name: string; corporationId: number | null; corporation: string; allianceId: number | null; alliance: string | null; ship?: string | null; shipTypeId?: number | null; primaryKind?: VictimPrimaryKind }) {
  const portrait = characterImage(characterId, 48);
  const shipIcon = shipImage(shipTypeId, 48);
  const primaryLink = primaryKind === 'character' && characterId
    ? `/entity/character/${characterId}`
    : primaryKind === 'corporation' && corporationId
      ? `/entity/corporation/${corporationId}`
      : primaryKind === 'alliance' && allianceId
        ? `/entity/alliance/${allianceId}`
        : null;
  return (
    <div className="kill-identity">
      {shipIcon && (shipTypeId ? <Link className="kill-identity-ship-link" to={`/kills?ship_type_id=${shipTypeId}`} aria-label={`Ship type: ${ship || `Ship ${shipTypeId}`}`}><img className="kill-identity-ship-icon" src={shipIcon} alt={ship || ''} width="48" height="48" loading="lazy" /></Link> : <img className="kill-identity-ship-icon" src={shipIcon} alt={ship || ''} width="48" height="48" loading="lazy" />)}
      {portrait && characterId ? <Link className="kill-portrait" to={`/entity/character/${characterId}`} aria-label={`Character: ${name}`}><img src={portrait} alt="" width="48" height="48" loading="lazy" /></Link> : <span className="kill-portrait">{portrait && <img src={portrait} alt="" width="48" height="48" loading="lazy" />}</span>}
      <div className="kill-identity-badges">
        {corporationId ? <Link to={`/entity/corporation/${corporationId}`} aria-label={`Corporation: ${corporation}`}><img src={entityImage('corporation', corporationId, 24)} alt="" width="24" height="24" loading="lazy" /></Link> : <span className="kill-badge-placeholder" aria-hidden="true" />}
        {allianceId ? <Link to={`/entity/alliance/${allianceId}`} aria-label={`Alliance: ${alliance || `Alliance ${allianceId}`}`}><img src={entityImage('alliance', allianceId, 24)} alt="" width="24" height="24" loading="lazy" /></Link> : <span className="kill-badge-placeholder" aria-hidden="true" />}
      </div>
      <div className="kill-identity-copy">
        <div className="identity-name-row">
          {primaryLink ? <Link className="identity-primary" to={primaryLink}>{name}</Link> : <span className={name === 'Unknown corporation' ? 'identity-placeholder' : 'identity-primary'}>{name}</span>}
          {ship && ship !== name && <span className="identity-ship">({shipTypeId ? <Link to={`/kills?ship_type_id=${shipTypeId}`}>{ship}</Link> : ship})</span>}
        </div>
        {primaryKind !== 'corporation' && (corporationId ? <Link className="kill-corporation" to={`/entity/corporation/${corporationId}`}>{corporation}</Link> : corporation && <span className="kill-corporation">{corporation}</span>)}
        {primaryKind !== 'alliance' && allianceId && <Link to={`/entity/alliance/${allianceId}`}>{alliance || `Alliance ${allianceId}`}</Link>}
      </div>
    </div>
  );
});

export const KillsTable = memo(function KillsTable({ kills, loading = false, error = '', compact = false }: { kills: KillSummary[]; loading?: boolean; error?: string; compact?: boolean }) {
  const ids = useMemo(() => kills.flatMap((kill) => [
    kill.ship_name ? null : kill.ship_type_id,
    kill.victim_character_name ? null : kill.victim_character_id,
    kill.victim_corporation_name ? null : kill.victim_corporation_id,
    kill.victim_alliance_name ? null : kill.victim_alliance_id,
    kill.final_blow_character_name ? null : kill.final_blow_character_id,
    kill.final_blow_corporation_name ? null : kill.final_blow_corporation_id,
    kill.final_blow_alliance_name ? null : kill.final_blow_alliance_id,
    kill.final_blow_ship_name ? null : kill.final_blow_ship_type_id,
    kill.solar_system_name ? null : kill.solar_system_id,
    kill.constellation_name ? null : kill.constellation_id,
    kill.region_name ? null : kill.region_id,
  ]), [kills]);
  const names = useEntityNames(ids);
  if (loading) return <Loading label="Loading killmails…" />;
  if (error) return <ErrorState message={error} />;
  if (!kills.length) return <EmptyState />;
  return (
    <div className={compact ? 'kill-rows compact' : 'kill-rows'}>
      <div className="kill-head"><span>Ship</span><span>Victim</span><span>Final Blow</span><span>Location</span><span>Details</span></div>
      {kills.map((kill, index) => {
        const shipName = kill.ship_name || names[kill.ship_type_id] || 'Unknown ship';
        const shipGroup = kill.ship_group_name === shipName ? null : kill.ship_group_name || names[kill.ship_group_id ?? -1] || `Ship type ${kill.ship_type_id}`;
        const victimCorpName = kill.victim_corporation_name || names[kill.victim_corporation_id ?? -1] || (kill.victim_corporation_id ? `Corporation ${kill.victim_corporation_id}` : null);
        const victimAllianceName = kill.victim_alliance_name || names[kill.victim_alliance_id ?? -1] || (kill.victim_alliance_id ? `Alliance ${kill.victim_alliance_id}` : null);
        const structureVictim = isStructureGroupName(kill.ship_group_name) && !kill.victim_character_id && !kill.victim_character_name
          ? resolveStructureVictim({ corporation: victimCorpName, alliance: victimAllianceName, isNpc: kill.is_npc })
          : null;
        const victimName = structureVictim?.primary || kill.victim_character_name || names[kill.victim_character_id ?? -1] || (kill.victim_character_id ? `Character ${kill.victim_character_id}` : kill.is_npc ? 'NPC' : 'Unknown victim');
        const victimCorp = structureVictim ? (victimCorpName || '') : (victimCorpName || 'No corporation');
        const victimAlliance = structureVictim?.primaryKind === 'alliance' ? null : victimAllianceName;
        const victimSecondary = structureVictim ? structureVictim.secondary : victimCorp;
        const finalShip = kill.final_blow_ship_name || names[kill.final_blow_ship_type_id ?? -1];
        const finalName = kill.final_blow_character_name || names[kill.final_blow_character_id ?? -1] || (kill.final_blow_character_id ? `Character ${kill.final_blow_character_id}` : finalShip || (kill.is_npc ? 'NPC' : 'Unknown attacker'));
        const finalCorp = kill.final_blow_corporation_name || names[kill.final_blow_corporation_id ?? -1] || (kill.final_blow_corporation_id ? `Corporation ${kill.final_blow_corporation_id}` : 'Unknown corporation');
        const finalAlliance = kill.final_blow_alliance_name || names[kill.final_blow_alliance_id ?? -1] || (kill.final_blow_alliance_id ? `Alliance ${kill.final_blow_alliance_id}` : null);
        const systemName = kill.solar_system_name || names[kill.solar_system_id] || `System ${kill.solar_system_id}`;
        const constellationName = kill.constellation_name || names[kill.constellation_id ?? -1] || (kill.constellation_id ? `Constellation ${kill.constellation_id}` : null);
        const regionName = kill.region_name || names[kill.region_id ?? -1] || 'Unknown region';
        const shipImageUrl = shipImage(kill.ship_type_id, 48);
        const valueLabel = kill.total_value === null ? '—' : formatIsk(kill.total_value);
        return (
          <article className={`kill-row${index % 2 ? ' alternate' : ''}`} key={kill.killmail_id} data-kill-id={kill.killmail_id}>
            <Link className="kill-row-overlay" to={`/killmail/${kill.killmail_id}`} aria-label={`Killmail: ${shipName} — ${valueLabel}`} />
            <div className="kill-ship">
              {shipImageUrl ? <Link className="kill-portrait" to={`/killmail/${kill.killmail_id}`}><img src={shipImageUrl} alt={shipName} width="48" height="48" loading="lazy" /></Link> : <span className="kill-portrait kill-image-empty" />}
              <div className="kill-ship-copy">
                <Link to={`/killmail/${kill.killmail_id}`}>{shipName}</Link>
                {shipGroup && <span className="kill-ship-group">{shipGroup}</span>}
                <span className="kill-ship-isk">{valueLabel}</span>
                <span className="kill-mobile-summary">{victimName}{victimSecondary ? ` · ${victimSecondary}` : ''}</span>
                <span className="kill-mobile-isk">{valueLabel}</span>
              </div>
            </div>
            <Identity characterId={kill.victim_character_id} name={victimName} corporationId={kill.victim_corporation_id} corporation={victimCorp} allianceId={kill.victim_alliance_id} alliance={victimAlliance} primaryKind={structureVictim?.primaryKind} />
            <Identity characterId={kill.final_blow_character_id} name={finalName} corporationId={kill.final_blow_corporation_id} corporation={finalCorp} allianceId={kill.final_blow_alliance_id} alliance={finalAlliance} ship={finalShip} shipTypeId={kill.final_blow_ship_type_id} />
            <div className="kill-location">
              <span className="kill-location-icon"><MapPin size={14} aria-hidden="true" /></span>
              <div>
                <span className="kill-system-line"><Link to={`/entity/system/${kill.solar_system_id}`}>{systemName}</Link><em className={`security-${securityClass(kill.solar_system_security)}`}>{kill.solar_system_security?.toFixed(1) ?? '—'}</em></span>
                {constellationName && (kill.constellation_id ? <Link className="kill-constellation" to={`/kills?constellation=${kill.constellation_id}`}>{constellationName}</Link> : <span className="kill-constellation">{constellationName}</span>)}
                {kill.region_id ? <Link className="kill-region" to={`/kills?region_id=${kill.region_id}`}>{regionName}</Link> : <span className="kill-region">{regionName}</span>}
              </div>
            </div>
            <div className="kill-details"><span>{relativeTime(kill.killmail_time)}</span><span className="kill-attacker-count"><Users size={12} aria-hidden="true" />{formatNumber(kill.attacker_count)}</span></div>
          </article>
        );
      })}
    </div>
  );
});

export const TopKills = memo(function TopKills({ kills }: { kills: Array<{ killID: number; shipID: number; value: number; systemID: number; time: string; victimName: string | null }> }) {
  const ids = useMemo(() => kills.map((kill) => kill.shipID), [kills]);
  const names = useEntityNames(ids);
  return (
    <div className="top-kills">
      {kills.map((kill) => <Link className="top-kill" to={`/killmail/${kill.killID}`} key={kill.killID}><span className="top-kill-image">{shipImage(kill.shipID, 64) && <img src={shipImage(kill.shipID, 64)} alt="" loading="lazy" />}</span><span className="top-kill-copy"><strong>{names[kill.shipID] || kill.victimName || `Ship ${kill.shipID}`}</strong><small>{formatTime(kill.time)}</small><span className="isk">{formatIsk(kill.value)}</span></span><ArrowUpRight size={14} /></Link>)}
    </div>
  );
});
