import type { EsiKillListResponse, EsiKillmail, KillListResponse, KillSummary } from './types';

export function entityKillSummary(kill: EsiKillmail): KillSummary {
  const finalBlow = kill.attackers.find((attacker) => attacker.final_blow);
  return {
    killmail_id: kill.killmail_id,
    killmail_hash: kill.killmail_hash || kill.zkb?.hash || '',
    killmail_time: kill.killmail_time,
    total_value: kill.zkb?.totalValue ?? 0,
    attacker_count: kill.zkb?.attackerCount ?? kill.attackers.length,
    is_npc: kill.zkb?.npc ?? false,
    is_solo: kill.zkb?.solo ?? false,
    ship_type_id: kill.victim.ship_type_id ?? 0,
    ship_name: null,
    ship_group_id: kill.victim.ship_group_id ?? null,
    ship_group_name: kill.victim.ship_group_name ?? null,
    ship_market_path: null,
    meta_group_id: null,
    victim_character_id: kill.victim.character_id ?? null,
    victim_character_name: null,
    victim_corporation_id: kill.victim.corporation_id ?? null,
    victim_corporation_name: null,
    victim_alliance_id: kill.victim.alliance_id ?? null,
    victim_alliance_name: null,
    victim_faction_id: kill.victim.faction_id ?? null,
    final_blow_character_id: finalBlow?.character_id ?? null,
    final_blow_character_name: null,
    final_blow_corporation_id: finalBlow?.corporation_id ?? null,
    final_blow_corporation_name: null,
    final_blow_alliance_id: finalBlow?.alliance_id ?? null,
    final_blow_alliance_name: null,
    final_blow_ship_type_id: finalBlow?.ship_type_id ?? null,
    final_blow_ship_name: null,
    solar_system_id: kill.solar_system_id,
    solar_system_name: kill.solar_system_name ?? null,
    solar_system_security: kill.solar_system_security ?? null,
    region_id: kill.region_id ?? null,
    region_name: kill.region_name ?? null,
  };
}

export function normalizeEntityKills(response: KillListResponse | EsiKillListResponse | EsiKillmail[]): KillListResponse {
  const envelope = Array.isArray(response)
    ? { data: response, pagination: { hasMore: false, cursor: null } }
    : response;
  return {
    ...envelope,
    data: envelope.data.map((kill: KillSummary | EsiKillmail) => 'victim' in kill ? entityKillSummary(kill) : kill),
  };
}
