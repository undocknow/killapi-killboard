import { useEffect, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, Check, Copy, MapPin, Swords, Users } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { fetchEft, fetchEsi, fetchFitting, fetchKill } from '../api';
import { characterImage, formatIsk, formatNumber, formatTime, relativeTime, securityClass, shipImage } from '../format';
import { EmptyState, ErrorState, Loading } from '../components/PageState';
import type { Attacker, KillDetail } from '../types';

type Tab = 'overview' | 'fitting' | 'raw' | 'eft';
type CopyTarget = 'hash' | 'eft';

interface FittingEntry {
  type_id: number;
  name: string | null;
  quantity: number;
}

interface FittingGroup {
  slot: string;
  items: FittingEntry[];
}

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'fitting', label: 'Fitting' },
  { id: 'raw', label: 'Raw ESI JSON' },
  { id: 'eft', label: 'EFT' },
];

function errorMessage(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

function typeLabel(name: string | null, id: number | null, fallback: string): string {
  if (name) return name;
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
      return [{
        type_id: item.type_id,
        name: typeof item.name === 'string' ? item.name : null,
        quantity: typeof item.quantity === 'number' ? item.quantity : 0,
      }];
    });
    return [{ slot, items }];
  });
}

function slotLabel(slot: string): string {
  return slot.replaceAll('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase());
}

function AttackerPilot({ attacker }: { attacker: Attacker }) {
  const name = attacker.character_name || (attacker.character_id !== null ? `Character ${attacker.character_id}` : 'Unknown attacker');
  return (
    <div className="table-entity">
      {attacker.character_id !== null ? (
        <Link to={`/entity/character/${attacker.character_id}`}>{name}</Link>
      ) : <span>{name}</span>}
      {attacker.corporation_id !== null ? (
        <Link className="muted" to={`/entity/corporation/${attacker.corporation_id}`}>
          {attacker.corporation_name || `Corporation ${attacker.corporation_id}`}
        </Link>
      ) : attacker.corporation_name ? <small>{attacker.corporation_name}</small> : null}
    </div>
  );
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
      if (detailResult.status === 'fulfilled') {
        setDetail(detailResult.value);
      } else {
        setError(errorMessage(detailResult.reason, 'The killmail could not be loaded.'));
      }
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
  if (error) {
    return (
      <div className="killmail-page">
        <Link className="back-link" to="/kills"><ArrowLeft size={15} />Back to kills</Link>
        <ErrorState message={error} retry={() => setReloadKey((value) => value + 1)} />
      </div>
    );
  }
  if (!detail) {
    return (
      <div className="killmail-page">
        <Link className="back-link" to="/kills"><ArrowLeft size={15} />Back to kills</Link>
        <EmptyState title="Killmail not found" body="The API returned no killmail detail." />
      </div>
    );
  }

  const { victim } = detail;
  const finalBlow = detail.attackers.find((attacker) => attacker.final_blow);
  const victimName = victim.character_name || (victim.character_id !== null ? `Character ${victim.character_id}` : detail.is_npc ? 'NPC' : 'Unknown victim');
  const finalBlowName = finalBlow?.character_name || (finalBlow?.character_id !== null && finalBlow?.character_id !== undefined ? `Character ${finalBlow.character_id}` : 'Unknown attacker');
  const groups = fittingGroups(fitting);

  return (
    <div className="killmail-page">
      <Link className="back-link" to="/kills"><ArrowLeft size={15} />Back to kills</Link>
      <section className="kill-hero panel" aria-labelledby="killmail-title">
        <div className="kill-hero-main">
          {shipImage(victim.ship_type_id, 128) && <img className="kill-hero-ship" src={shipImage(victim.ship_type_id, 128)} alt="" />}
          <div className="kill-hero-copy">
            <span className="eyebrow">Killmail #{detail.killmail_id}</span>
            <h1 id="killmail-title">{victim.ship_name || `Ship type ${victim.ship_type_id}`}</h1>
            <p className="kill-hero-time">
              <time dateTime={detail.killmail_time}>{formatTime(detail.killmail_time)}</time>
              {relativeTime(detail.killmail_time) && <span>{relativeTime(detail.killmail_time)}</span>}
            </p>
            <div className="kill-hero-location">
              <MapPin size={15} aria-hidden="true" />
              <Link to={`/entity/system/${detail.solar_system_id}`}>{detail.solar_system_name || `System ${detail.solar_system_id}`}</Link>
              <span className={`security security-${securityClass(detail.solar_system_security)}`}>{detail.solar_system_security?.toFixed(1) ?? '—'}</span>
              {detail.region_id !== null ? (
                <Link to={`/kills?region_id=${detail.region_id}`}>{detail.region_name || `Region ${detail.region_id}`}</Link>
              ) : <span>{detail.region_name || 'Unknown region'}</span>}
            </div>
          </div>
        </div>
        <div className="kill-hero-stats">
          <div><span>Total value</span><strong>{formatIsk(detail.total_value)}</strong></div>
          <div><span>Attackers</span><strong>{formatNumber(detail.attacker_count)}</strong></div>
        </div>
        <div className="kill-hero-actions">
          <button className="button button-small button-ghost" type="button" onClick={() => void copyText(detail.killmail_hash, 'hash')}>
            {copyStatus?.target === 'hash' && copyStatus.ok ? <Check size={14} /> : <Copy size={14} />}
            {copyStatus?.target === 'hash' ? (copyStatus.ok ? 'Hash copied' : 'Copy failed') : 'Copy hash'}
          </button>
        </div>
      </section>

      <section className="kill-parties" aria-label="Killmail participants">
        <article className="panel kill-party-card">
          <div className="party-card-heading"><span className="eyebrow">Victim</span><Swords size={17} aria-hidden="true" /></div>
          <div className="party-card-body">
            {characterImage(victim.character_id, 96) && <img src={characterImage(victim.character_id, 96)} alt="" loading="lazy" />}
            <div>
              {victim.character_id !== null ? <Link className="party-name" to={`/entity/character/${victim.character_id}`}>{victimName}</Link> : <strong className="party-name">{victimName}</strong>}
              <div className="party-affiliations">
                {victim.corporation_id !== null ? <Link to={`/entity/corporation/${victim.corporation_id}`}>{victim.corporation_name || `Corporation ${victim.corporation_id}`}</Link> : victim.corporation_name ? <span>{victim.corporation_name}</span> : null}
                {victim.alliance_id !== null ? <Link className="muted" to={`/entity/alliance/${victim.alliance_id}`}>{victim.alliance_name || `Alliance ${victim.alliance_id}`}</Link> : victim.alliance_name ? <span className="muted">{victim.alliance_name}</span> : null}
              </div>
              <small>{formatNumber(victim.damage_taken)} damage taken</small>
            </div>
          </div>
        </article>
        <article className="panel kill-party-card">
          <div className="party-card-heading"><span className="eyebrow">Final blow</span><Users size={17} aria-hidden="true" /></div>
          {finalBlow ? (
            <div className="party-card-body">
              {characterImage(finalBlow.character_id, 96) && <img src={characterImage(finalBlow.character_id, 96)} alt="" loading="lazy" />}
              <div>
                {finalBlow.character_id !== null ? <Link className="party-name" to={`/entity/character/${finalBlow.character_id}`}>{finalBlowName}</Link> : <strong className="party-name">{finalBlowName}</strong>}
                <div className="party-affiliations">
                  {finalBlow.corporation_id !== null ? <Link to={`/entity/corporation/${finalBlow.corporation_id}`}>{finalBlow.corporation_name || `Corporation ${finalBlow.corporation_id}`}</Link> : finalBlow.corporation_name ? <span>{finalBlow.corporation_name}</span> : null}
                  {finalBlow.alliance_id !== null ? <Link className="muted" to={`/entity/alliance/${finalBlow.alliance_id}`}>{finalBlow.alliance_name || `Alliance ${finalBlow.alliance_id}`}</Link> : finalBlow.alliance_name ? <span className="muted">{finalBlow.alliance_name}</span> : null}
                </div>
                <small>{typeLabel(finalBlow.ship_name, finalBlow.ship_type_id, 'Ship type')} · {formatNumber(finalBlow.damage_done)} damage</small>
              </div>
            </div>
          ) : <p className="party-empty">No final blow recorded.</p>}
        </article>
      </section>

      <div className="tabs" role="tablist" aria-label="Killmail data">
        {tabs.map((item) => (
          <button
            key={item.id}
            className={`tab${tab === item.id ? ' is-active' : ''}`}
            id={`killmail-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`killmail-panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => setTab(item.id)}
            onKeyDown={onTabKeyDown}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="tab-panel" id={`killmail-panel-${tab}`} role="tabpanel" aria-labelledby={`killmail-tab-${tab}`} tabIndex={0}>
        {tab === 'overview' && (
          <div className="kill-overview">
            <section className="panel" aria-labelledby="attackers-heading">
              <div className="section-heading"><h2 id="attackers-heading">Attackers</h2><span>{formatNumber(detail.attacker_count)}</span></div>
              {detail.attackers.length ? (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead><tr><th scope="col">Pilot</th><th scope="col">Ship</th><th scope="col">Weapon</th><th scope="col">Damage</th><th scope="col">Final blow</th></tr></thead>
                    <tbody>
                      {detail.attackers.map((attacker, index) => (
                        <tr key={`${attacker.character_id ?? 'unknown'}-${index}`}>
                          <td><AttackerPilot attacker={attacker} /></td>
                          <td>{typeLabel(attacker.ship_name, attacker.ship_type_id, 'Ship type')}</td>
                          <td>{typeLabel(attacker.weapon_name, attacker.weapon_type_id, 'Weapon type')}</td>
                          <td className="numeric-cell">{formatNumber(attacker.damage_done)}</td>
                          <td>{attacker.final_blow ? <span className="final-blow-label">Final blow</span> : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <EmptyState title="No attackers recorded" body="The killmail has no attacker entries." />}
            </section>
            <section className="panel" aria-labelledby="items-heading">
              <div className="section-heading"><h2 id="items-heading">Items</h2><span>{formatNumber(detail.items.length)}</span></div>
              {detail.items.length ? (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead><tr><th scope="col">Item</th><th scope="col">Slot</th><th scope="col">Destroyed</th><th scope="col">Dropped</th><th scope="col">Value</th></tr></thead>
                    <tbody>
                      {detail.items.map((item) => (
                        <tr key={item.item_index}>
                          <td><div className="item-cell">{shipImage(item.type_id, 32) && <img src={shipImage(item.type_id, 32)} alt="" loading="lazy" />}<span>{item.type_name || `Type ${item.type_id}`}</span></div></td>
                          <td>{item.slot || item.flag_name || 'Unspecified slot'}</td>
                          <td className="numeric-cell">{formatNumber(item.quantity_destroyed)}</td>
                          <td className="numeric-cell">{formatNumber(item.quantity_dropped)}</td>
                          <td className="numeric-cell">{formatIsk(item.total_value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <EmptyState title="No items recorded" body="The killmail has no destroyed or dropped items." />}
            </section>
          </div>
        )}

        {tab === 'fitting' && (
          <section className="panel" aria-labelledby="fitting-heading">
            <div className="section-heading"><h2 id="fitting-heading">Fitting</h2></div>
            {fittingError ? <ErrorState message={fittingError} /> : groups.length ? (
              <div className="fitting-groups">
                {groups.map((group) => (
                  <section className="fitting-group" key={group.slot} aria-labelledby={`fitting-slot-${group.slot}`}>
                    <h3 id={`fitting-slot-${group.slot}`}>{slotLabel(group.slot)}</h3>
                    {group.items.length ? (
                      <ul>
                        {group.items.map((item) => (
                          <li key={`${group.slot}-${item.type_id}`}>
                            {shipImage(item.type_id, 32) && <img src={shipImage(item.type_id, 32)} alt="" loading="lazy" />}
                            <span>{item.name || `Type ${item.type_id}`}</span>
                            <span className="fitting-quantity">×{formatNumber(item.quantity)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="muted">No items in this slot.</p>}
                  </section>
                ))}
              </div>
            ) : <EmptyState title="No fitting recorded" body="The fitting response has no slot groups." />}
          </section>
        )}

        {tab === 'raw' && (
          <section className="panel" aria-labelledby="raw-heading">
            <div className="section-heading"><h2 id="raw-heading">ESI JSON</h2></div>
            {esiError ? <ErrorState message={esiError} /> : esi ? <pre className="json-view">{JSON.stringify(esi, null, 2)}</pre> : <EmptyState title="No ESI data" body="The ESI response is empty." />}
          </section>
        )}

        {tab === 'eft' && (
          <section className="panel" aria-labelledby="eft-heading">
            <div className="section-heading"><h2 id="eft-heading">EFT export</h2><button className="button button-small button-ghost" type="button" onClick={() => void copyText(eft || '', 'eft')} disabled={eft === null || Boolean(eftError)}>{copyStatus?.target === 'eft' && copyStatus.ok ? <Check size={14} /> : <Copy size={14} />}{copyStatus?.target === 'eft' ? (copyStatus.ok ? 'Copied' : 'Copy failed') : 'Copy EFT'}</button></div>
            {eftError ? <ErrorState message={eftError} /> : eft !== null ? <pre className="eft-view">{eft}</pre> : <EmptyState title="No EFT export" body="The EFT response is empty." />}
          </section>
        )}
      </section>
    </div>
  );
}
