import { Link } from 'react-router-dom';
import { ArrowUpRight, Users } from 'lucide-react';
import { characterImage, formatIsk, formatNumber, formatTime, relativeTime, securityClass, shipImage } from '../format';
import type { KillSummary } from '../types';
import { EmptyState, ErrorState, Loading } from './PageState';

function Identity({ characterId, name, corporation, ship }: { characterId: number | null; name: string; corporation: string; ship?: string | null }) {
  return (
    <div className="person-cell">
      {characterImage(characterId, 40) && <img className="person-portrait" src={characterImage(characterId, 40)} alt="" loading="lazy" />}
      <span className="identity-copy">
        {characterId ? <Link to={`/entity/character/${characterId}`}>{name}</Link> : <span>{name}</span>}
        <small>{ship || corporation}</small>
      </span>
    </div>
  );
}

export function KillsTable({ kills, loading = false, error = '', compact = false }: { kills: KillSummary[]; loading?: boolean; error?: string; compact?: boolean }) {
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!kills.length) return <EmptyState />;
  return (
    <div className={`kill-table-wrap${compact ? ' is-compact' : ''}`}>
      <table className="kill-table">
        <thead><tr><th>Ship</th><th>Victim</th><th>Final Blow</th><th>Location</th><th>Details</th></tr></thead>
        <tbody>
          {kills.map((kill) => {
            const victimName = kill.victim_character_name || (kill.victim_character_id ? `Character ${kill.victim_character_id}` : kill.is_npc ? 'NPC' : 'Unknown victim');
            const victimCorp = kill.victim_corporation_name || (kill.victim_corporation_id ? `Corporation ${kill.victim_corporation_id}` : kill.victim_alliance_id ? `Alliance ${kill.victim_alliance_id}` : 'No corporation');
            const finalName = kill.final_blow_character_name || (kill.final_blow_character_id ? `Character ${kill.final_blow_character_id}` : 'Unknown attacker');
            const finalCorp = kill.final_blow_corporation_name || (kill.final_blow_corporation_id ? `Corporation ${kill.final_blow_corporation_id}` : 'Unknown corporation');
            return (
              <tr key={kill.killmail_id}>
                <td>
                  <Link className="ship-cell" to={`/killmail/${kill.killmail_id}`}>
                    {shipImage(kill.ship_type_id, 40) && <img src={shipImage(kill.ship_type_id, 40)} alt="" loading="lazy" />}
                    <span className="ship-copy"><strong>{kill.ship_name || 'Unknown ship'}</strong><small>{kill.ship_group_name || `Ship type ${kill.ship_type_id}`}</small><span className="ship-value">{formatIsk(kill.total_value)}</span></span>
                  </Link>
                </td>
                <td><Identity characterId={kill.victim_character_id} name={victimName} corporation={victimCorp} /></td>
                <td><Identity characterId={kill.final_blow_character_id} name={finalName} corporation={finalCorp} ship={kill.final_blow_ship_name} /></td>
                <td><div className="location-cell"><Link to={`/entity/system/${kill.solar_system_id}`}><span className={`security security-${securityClass(kill.solar_system_security)}`}>{kill.solar_system_security?.toFixed(1) ?? '—'}</span> {kill.solar_system_name || `System ${kill.solar_system_id}`}</Link><small>{kill.region_name || 'Unknown region'}</small></div></td>
                <td className="time-cell"><time dateTime={kill.killmail_time} title={formatTime(kill.killmail_time)}>{relativeTime(kill.killmail_time)}</time><small><Users size={12} />{formatNumber(kill.attacker_count)}</small></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function TopKills({ kills }: { kills: Array<{ killID: number; shipID: number; value: number; systemID: number; time: string; victimName: string | null }> }) {
  if (!kills.length) return <EmptyState title="No top kills yet" body="The rolling-hour window is empty." />;
  return (
    <div className="top-kills">
      {kills.slice(0, 10).map((kill, index) => (
        <Link className="top-kill" to={`/killmail/${kill.killID}`} key={kill.killID}>
          <span className="rank">{String(index + 1).padStart(2, '0')}</span>
          {shipImage(kill.shipID, 48) && <img src={shipImage(kill.shipID, 48)} alt="" loading="lazy" />}
          <span className="top-kill-copy"><strong>{kill.victimName || `Ship ${kill.shipID}`}</strong><small>{relativeTime(kill.time)} · System {kill.systemID}</small></span>
          <span className="top-kill-value">{formatIsk(kill.value)}<ArrowUpRight size={14} /></span>
        </Link>
      ))}
    </div>
  );
}
