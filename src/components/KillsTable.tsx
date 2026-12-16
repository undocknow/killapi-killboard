import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { formatIsk, formatTime, relativeTime, securityClass, shipImage } from '../format';
import type { KillSummary } from '../types';
import { EmptyState, ErrorState, Loading } from './PageState';

export function KillsTable({ kills, loading = false, error = '', compact = false }: { kills: KillSummary[]; loading?: boolean; error?: string; compact?: boolean }) {
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!kills.length) return <EmptyState />;
  return (
    <div className={`kill-table-wrap${compact ? ' is-compact' : ''}`}>
      <table className="kill-table">
        <thead><tr><th>Ship</th><th>Victim</th><th>Location</th><th>Value</th><th>Time</th><th aria-label="Open" /></tr></thead>
        <tbody>
          {kills.map((kill) => (
            <tr key={kill.killmail_id}>
              <td>
                <Link className="ship-cell" to={`/killmail/${kill.killmail_id}`}>
                  {shipImage(kill.ship_type_id) && <img src={shipImage(kill.ship_type_id)} alt="" loading="lazy" />}
                  <span><strong>{kill.ship_name || 'Unknown ship'}</strong><small>{kill.ship_group_name || `Ship type ${kill.ship_type_id}`}</small></span>
                </Link>
              </td>
              <td>
                <div className="victim-cell">
                  {kill.victim_character_id ? <Link to={`/entity/character/${kill.victim_character_id}`}>{kill.victim_character_name || `Character ${kill.victim_character_id}`}</Link> : <span>{kill.is_npc ? 'NPC' : 'Unknown victim'}</span>}
                  {kill.victim_corporation_id ? <Link className="muted" to={`/entity/corporation/${kill.victim_corporation_id}`}>{kill.victim_corporation_name || `Corporation ${kill.victim_corporation_id}`}</Link> : <small>{kill.victim_alliance_id ? `Alliance ${kill.victim_alliance_id}` : 'No corporation'}</small>}
                </div>
              </td>
              <td>
                <div className="location-cell">
                  <Link to={`/entity/system/${kill.solar_system_id}`}>{kill.solar_system_name || `System ${kill.solar_system_id}`}</Link>
                  <small><span className={`security security-${securityClass(kill.solar_system_security)}`}>{kill.solar_system_security?.toFixed(1) ?? '—'}</span>{kill.region_name || 'Unknown region'}</small>
                </div>
              </td>
              <td className="value-cell">{formatIsk(kill.total_value)}</td>
              <td className="time-cell"><span>{relativeTime(kill.killmail_time)}</span><small>{formatTime(kill.killmail_time)}</small></td>
              <td className="open-cell"><Link to={`/killmail/${kill.killmail_id}`} aria-label={`Open killmail ${kill.killmail_id}`}><ChevronRight size={17} /></Link></td>
            </tr>
          ))}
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
