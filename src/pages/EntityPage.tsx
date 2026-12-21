import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { fetchEntityKills, fetchEntityProfile, fetchEntityStatus } from '../api';
import { entityImage, securityClass } from '../format';
import { KillsTable } from '../components/KillsTable';
import { ErrorState } from '../components/PageState';
import { useEntityNames } from '../entityNames';
import type { EntityKind, EntityProfile, EntitySide, EntityStatus, KillListResponse, KillSummary } from '../types';

const kinds: EntityKind[] = ['character', 'corporation', 'alliance', 'system', 'constellation', 'region'];
const labels: Record<EntityKind, string> = {
  character: 'Character',
  corporation: 'Corporation',
  alliance: 'Alliance',
  system: 'System',
  constellation: 'Constellation',
  region: 'Region',
};
const sides: Array<{ id: EntitySide; label: string }> = [
  { id: 'kills', label: 'Kills' },
  { id: 'losses', label: 'Losses' },
];

function positiveId(value: string | null | undefined): string | null {
  if (!value || !/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? value : null;
}

function firstEntityName(kills: KillSummary[], kind: EntityKind, id: string): string | null {
  const numericId = Number(id);
  for (const kill of kills) {
    if (kind === 'character') {
      if (kill.victim_character_id === numericId && kill.victim_character_name) return kill.victim_character_name;
      if (kill.final_blow_character_id === numericId && kill.final_blow_character_name) return kill.final_blow_character_name;
    } else if (kind === 'corporation') {
      if (kill.victim_corporation_id === numericId && kill.victim_corporation_name) return kill.victim_corporation_name;
    } else if (kind === 'alliance') {
      if (kill.victim_alliance_id === numericId && kill.victim_alliance_name) return kill.victim_alliance_name;
    } else if (kind === 'constellation') {
      if (kill.constellation_id === numericId && kill.constellation_name) return kill.constellation_name;
    } else if (kind === 'region') {
      if (kill.region_id === numericId && kill.region_name) return kill.region_name;
    } else if (kind === 'system' && kill.solar_system_id === numericId && kill.solar_system_name) {
      return kill.solar_system_name;
    }
  }
  return null;
}

function profileDate(value: string | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function EntityStatusBar({ status }: { status: EntityStatus }) {
  const total = status.destroyed + status.lost;
  if (total === 0) return null;
  const danger = Math.floor((status.destroyed / total) * 100);
  const snugly = 100 - danger;
  const gang = status.destroyed > 0
    ? 100 - Math.floor((status.soloKills / status.destroyed) * 100)
    : 0;
  const solo = 100 - gang;
  return (
    <section className="entity-status panel" aria-label="Recent entity activity">
      <div className="entity-status-grid">
        <div className="entity-status-item">
          <div className="entity-meter" aria-hidden="true">
            <span className="entity-meter-danger" style={{ width: `${danger}%` }}>{danger > 10 ? `${danger}%` : ''}</span>
            <span className="entity-meter-safe" style={{ width: `${snugly}%` }}>{snugly > 10 ? `${snugly}%` : ''}</span>
          </div>
          <div className="entity-meter-labels"><span className="entity-meter-danger-text">{danger}% Dangerous</span><span className="entity-meter-safe-text">{snugly}% Snugly</span></div>
        </div>
        <div className="entity-status-item">
          <div className="entity-meter" aria-hidden="true">
            <span className="entity-meter-gang" style={{ width: `${gang}%` }}>{gang > 10 ? `${gang}%` : ''}</span>
            <span className="entity-meter-solo" style={{ width: `${solo}%` }}>{solo > 10 ? `${solo}%` : ''}</span>
          </div>
          <div className="entity-meter-labels"><span className="entity-meter-danger-text">{status.avgGangSize.toFixed(1)} avg · {gang}% Gangs</span><span className="entity-meter-safe-text">{status.soloKills} Solo Kills</span></div>
        </div>
      </div>
    </section>
  );
}

export function EntityPage() {
  const params = useParams<{ kind: string; id: string }>();
  const rawKind = params.kind || '';
  const rawId = params.id || '';
  const kind: EntityKind | null = kinds.includes(rawKind as EntityKind) ? rawKind as EntityKind : null;
  const id = positiveId(rawId);
  const [searchParams, setSearchParams] = useSearchParams();
  const side: EntitySide = searchParams.get('side') === 'losses' ? 'losses' : 'kills';
  const before = positiveId(searchParams.get('before'));
  const [response, setResponse] = useState<KillListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<EntityProfile | null>(null);
  const [status, setStatus] = useState<EntityStatus | null>(null);

  const validationError = !kind
    ? 'Entity kind must be character, corporation, alliance, system, constellation, or region.'
    : !id ? 'Entity ID must be a positive integer.' : '';

  useEffect(() => {
    let active = true;
    setResponse(null);
    setError('');
    setLoading(true);
    if (!kind || !id) {
      setLoading(false);
      setError(validationError);
      return () => { active = false; };
    }

    const request = fetchEntityKills(kind, id, side, before || undefined);
    request.then((result) => {
      if (!active) return;
      if (!result || !Array.isArray(result.data)) throw new Error('The API returned an invalid kill list.');
      setResponse(result);
      setLoading(false);
    }).catch((reason: unknown) => {
      if (!active) return;
      setError(reason instanceof Error ? reason.message : 'The entity kills could not be loaded.');
      setLoading(false);
    });
    return () => { active = false; };
  }, [kind, id, side, before, validationError]);

  useEffect(() => {
    if (!kind || !id) {
      setProfile(null);
      setStatus(null);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setProfile(null);
    fetchEntityProfile(kind, id, controller.signal).then((result) => {
      if (active) setProfile(result);
    }).catch(() => {
      if (active) setProfile(null);
    });
    if (['character', 'corporation', 'alliance'].includes(kind)) {
      setStatus(null);
      fetchEntityStatus(kind, id).then((result) => {
        if (active) setStatus(result);
      }).catch(() => {
        if (active) setStatus(null);
      });
    } else {
      setStatus(null);
    }
    return () => {
      active = false;
      controller.abort();
    };
  }, [kind, id]);

  const changeSide = (nextSide: EntitySide) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('side', nextSide);
      next.delete('before');
      return next;
    });
  };

  const changeCursor = (cursor: string | null) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('side', side);
      if (cursor) next.set('before', cursor);
      else next.delete('before');
      return next;
    });
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const current = sides.findIndex((item) => item.id === side);
    let next = current;
    if (event.key === 'ArrowRight') next = (current + 1) % sides.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + sides.length) % sides.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = sides.length - 1;
    else return;
    event.preventDefault();
    const nextSide = sides[next].id;
    changeSide(nextSide);
    document.getElementById(`entity-tab-${nextSide}`)?.focus();
  };

  const kills = response?.data || [];
  const nameIds = useMemo(() => [
    id ? Number(id) : null,
    ...(profile ? [profile.corporation_id, profile.alliance_id, profile.constellation_id, profile.region_id] : []),
    ...kills.flatMap((kill) => [
      kill.victim_character_name ? null : kill.victim_character_id,
      kill.victim_corporation_name ? null : kill.victim_corporation_id,
      kill.victim_alliance_name ? null : kill.victim_alliance_id,
      kill.solar_system_name ? null : kill.solar_system_id,
      kill.constellation_name ? null : kill.constellation_id,
      kill.region_name ? null : kill.region_id,
    ]),
  ], [id, kills, profile]);
  const names = useEntityNames(nameIds);
  const entityName = kind && id ? names[Number(id)] || profile?.name || firstEntityName(kills, kind, id) : null;
  const heading = entityName || (kind ? `${labels[kind]} ${id || rawId || 'unknown'}` : 'Unknown entity');
  const image = kind && ['character', 'corporation', 'alliance'].includes(kind) && id ? entityImage(kind, Number(id), 128) : undefined;
  const nextCursor = response?.pagination?.hasMore && response.pagination.cursor !== null && response.pagination.cursor !== undefined
    ? String(response.pagination.cursor)
    : null;

  return (
    <div className="entity-page">
      <Link className="back-link" to="/kills"><ArrowLeft size={15} />Back to kills</Link>
      <section className="entity-hero panel" aria-labelledby="entity-title">
        <div className="entity-hero-identity">
          {image ? <img src={image} alt="" /> : <span className="entity-system-icon"><MapPin size={28} aria-hidden="true" /></span>}
          <div>
            <span className="eyebrow">{kind ? labels[kind] : 'Entity'}</span>
            <h1 id="entity-title">{heading}</h1>
            <p className="muted">ID {id || rawId || 'unknown'}</p>
            {profile && (
              <div className="entity-profile-meta">
                {profile.corporation_id && <span>Corporation <Link to={`/entity/corporation/${profile.corporation_id}`}>{names[profile.corporation_id] || `Corporation ${profile.corporation_id}`}</Link></span>}
                {profile.alliance_id && <span>Alliance <Link to={`/entity/alliance/${profile.alliance_id}`}>{names[profile.alliance_id] || `Alliance ${profile.alliance_id}`}</Link></span>}
                {typeof profile.security_status === 'number' && <span>Security Status <strong className={`security-${securityClass(profile.security_status)}`}>{profile.security_status.toFixed(2)}</strong></span>}
                {profile.birthday && <span>Birthday <strong>{profileDate(profile.birthday)}</strong></span>}
                {profile.date_founded && <span>Founded <strong>{profileDate(profile.date_founded)}</strong></span>}
                {profile.constellation_id && <span>Constellation <Link to={`/entity/constellation/${profile.constellation_id}`}>{names[profile.constellation_id] || `Constellation ${profile.constellation_id}`}</Link></span>}
                {profile.region_id && <span>Region <Link to={`/entity/region/${profile.region_id}`}>{names[profile.region_id] || `Region ${profile.region_id}`}</Link></span>}
              </div>
            )}
          </div>
        </div>
      </section>

      {status && <EntityStatusBar status={status} />}

      {validationError && <ErrorState message={validationError} />}
      {!validationError && (
        <>
          <div className="tabs" role="tablist" aria-label="Entity kill lists">
            {sides.map((item) => (
              <button
                key={item.id}
                className={`tab${side === item.id ? ' is-active' : ''}`}
                id={`entity-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={side === item.id}
                aria-controls={`entity-panel-${item.id}`}
                tabIndex={side === item.id ? 0 : -1}
                onClick={() => changeSide(item.id)}
                onKeyDown={onTabKeyDown}
              >
                {item.label}
              </button>
            ))}
          </div>
          <section className="tab-panel kill-list" id={`entity-panel-${side}`} role="tabpanel" aria-labelledby={`entity-tab-${side}`} aria-busy={loading} tabIndex={0}>
            <KillsTable kills={kills} loading={loading} error={error} />
            {(before || nextCursor) && (
              <nav className="pagination" aria-label="Kill list pagination">
                {before && <button className="button button-small button-ghost" type="button" onClick={() => changeCursor(null)} disabled={loading}>First page</button>}
                {nextCursor && <button className="button button-small" type="button" onClick={() => changeCursor(nextCursor)} disabled={loading}>Next page</button>}
              </nav>
            )}
          </section>
        </>
      )}
    </div>
  );
}
