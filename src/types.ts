export interface KillSummary {
  killmail_id: number;
  killmail_hash: string;
  killmail_time: string;
  total_value: number | null;
  attacker_count: number;
  is_npc: boolean;
  is_solo: boolean;
  ship_type_id: number;
  ship_name: string | null;
  ship_group_id: number | null;
  ship_group_name: string | null;
  ship_market_path: string | null;
  meta_group_id: number | null;
  victim_character_id: number | null;
  victim_character_name: string | null;
  victim_corporation_id: number | null;
  victim_corporation_name: string | null;
  victim_alliance_id: number | null;
  victim_alliance_name: string | null;
  victim_faction_id: number | null;
  final_blow_character_id: number | null;
  final_blow_character_name: string | null;
  final_blow_corporation_id: number | null;
  final_blow_corporation_name: string | null;
  final_blow_alliance_id: number | null;
  final_blow_alliance_name: string | null;
  final_blow_ship_type_id: number | null;
  final_blow_ship_name: string | null;
  solar_system_id: number;
  solar_system_name: string | null;
  solar_system_security: number | null;
  constellation_id: number | null;
  constellation_name: string | null;
  region_id: number | null;
  region_name: string | null;
}

export interface Pagination {
  cursor: number | null;
  hasMore: boolean;
}

export interface KillListResponse {
  data: KillSummary[];
  pagination: Pagination;
}

export interface Attacker {
  character_id: number | null;
  character_name: string | null;
  corporation_id: number | null;
  corporation_name: string | null;
  alliance_id: number | null;
  alliance_name: string | null;
  ship_type_id: number | null;
  ship_name: string | null;
  weapon_type_id: number | null;
  weapon_name: string | null;
  damage_done: number;
  final_blow: boolean;
  security_status: number | null;
}

export interface KillItem {
  item_index: number;
  type_id: number;
  type_name: string | null;
  group_id: number | null;
  category_id: number | null;
  flag_id: number | null;
  flag_name: string | null;
  quantity_dropped: number;
  quantity_destroyed: number;
  singleton: number;
  parent_index: number | null;
  is_container: boolean;
  slot: string;
  price: number;
  total_value: number;
}

export interface KillDetail {
  killmail_id: number;
  killmail_hash: string;
  killmail_time: string;
  victim: {
    character_id: number | null;
    character_name: string | null;
    corporation_id: number | null;
    corporation_name: string | null;
    alliance_id: number | null;
    alliance_name: string | null;
    ship_type_id: number;
    ship_name: string | null;
    ship_group_id: number | null;
    ship_group_name: string | null;
    damage_taken: number;
    ship_price: number;
  };
  solar_system_id: number;
  solar_system_name: string | null;
  solar_system_security: number | null;
  constellation_id: number | null;
  constellation_name: string | null;
  region_id: number | null;
  region_name: string | null;
  position_x: number | null;
  position_y: number | null;
  position_z: number | null;
  location: unknown;
  total_value: number;
  fitted_value: number;
  dropped_value: number;
  destroyed_value: number;
  points: number;
  attacker_count: number;
  is_npc: boolean;
  is_solo: boolean;
  total_damage: number;
  attackers: Attacker[];
  items: KillItem[];
  siblings: Array<Record<string, unknown>>;
}

export interface TopKill {
  killID: number;
  value: number;
  shipID: number;
  shipName: string | null;
  victimName: string | null;
  victimCharacterID?: number | null;
  victimCorporationID?: number | null;
  victimAllianceID?: number | null;
  systemID: number;
  time: string;
  category?: string | null;
  isStructure?: boolean | null;
  shipGroupName?: string | null;
  victimCorporationName?: string | null;
  victimAllianceName?: string | null;
}

export interface TopRank {
  id: number;
  count: number;
  name: string | null;
}

export interface Top10Response {
  window: string;
  k?: number;
  from?: string;
  to?: string;
  generatedAt: string;
  sampleSize: number;
  truncated?: boolean;
  activity?: {
    characters: number;
    corporations: number;
    alliances: number;
    ships: number;
    systems: number;
    regions: number;
    kills: number;
  };
  topValue: TopKill[];
  ships?: TopRank[];
  shipGroups?: TopRank[];
  systems?: TopRank[];
  regions?: TopRank[];
  victimCharacter?: TopRank[];
  victimCorp?: TopRank[];
  victimAlliance?: TopRank[];
  victimFaction?: TopRank[];
  killerCharacter?: TopRank[];
  killerShip?: TopRank[];
  killerCorp?: TopRank[];
  killerAlliance?: TopRank[];
  killerFaction?: TopRank[];
}

export type TopKResponse = Top10Response;

export interface UniversalHit {
  id: string;
  name: string;
  type: string;
  ticker: string | null;
}

export interface SearchResponse {
  hits: UniversalHit[];
  query: string;
  processingTimeMs: number;
  total: number;
  entityCounts: Record<string, number>;
}

export type EntityKind = 'character' | 'corporation' | 'alliance' | 'system' | 'constellation' | 'region';
export type EntitySide = 'kills' | 'losses';

export interface EntityProfile {
  name?: string;
  birthday?: string;
  date_founded?: string;
  corporation_id?: number;
  alliance_id?: number;
  security_status?: number;
  constellation_id?: number;
  region_id?: number;
}

export interface EntityStatus {
  destroyed: number;
  lost: number;
  soloKills: number;
  avgGangSize: number;
}

export interface RelatedPerson {
  shipTypeID: number | null;
  characterID: number | null;
  corporationID: number | null;
  allianceID: number | null;
  groupID: number | null;
  isVictim: boolean;
  finalBlow: boolean;
  shipName: string | null;
  groupName: string | null;
  characterName: string | null;
  corporationName: string | null;
  allianceName: string | null;
}

export interface RelatedKill {
  killID: number;
  labels: string[];
  zkb: {
    hash: string;
    totalValue: number;
    attackerCount: number;
    npc: boolean;
    solo: boolean;
    href?: string;
  };
  victim: RelatedPerson;
  finalBlow: RelatedPerson | null;
  involved: RelatedPerson[];
}

export interface RelatedTeam {
  kills: Record<string, RelatedKill>;
}

export interface RelatedResponse {
  summary: {
    teamA: RelatedTeam;
    teamB: RelatedTeam;
    [key: string]: RelatedTeam | unknown;
  };
  systemID: number;
  systemName: string | null;
  regionName: string | null;
  unixtime: number;
  startTime: string;
  endTime: string;
}

export interface EsiAttacker {
  character_id?: number | null;
  corporation_id?: number | null;
  alliance_id?: number | null;
  ship_type_id?: number | null;
  damage_done?: number | null;
  final_blow?: boolean;
}

export interface EsiVictim {
  character_id?: number | null;
  corporation_id?: number | null;
  alliance_id?: number | null;
  faction_id?: number | null;
  ship_type_id?: number | null;
  ship_group_id?: number | null;
  ship_group_name?: string | null;
  damage_taken?: number | null;
}

export interface EsiKillmail {
  killmail_id: number;
  killmail_hash?: string;
  killmail_time: string;
  solar_system_id: number;
  solar_system_name?: string | null;
  solar_system_security?: number | null;
  region_id?: number | null;
  region_name?: string | null;
  victim: EsiVictim;
  attackers: EsiAttacker[];
  zkb?: {
    hash: string;
    totalValue: number;
    attackerCount: number;
    npc: boolean;
    solo: boolean;
  } | null;
}

export interface EsiKillListResponse {
  data: EsiKillmail[];
  pagination: Pagination;
}

export interface QueueLane {
  lane: number;
  depth: number;
  oldest_age_seconds: number | null;
}

export interface BudgetBucket {
  remaining: number;
  capacity: number;
}

export interface QueueStatus {
  pending: number;
  max_pending: number;
  lanes: QueueLane[];
  esi?: {
    total: BudgetBucket;
    untrusted: BudgetBucket;
    peer: BudgetBucket;
  };
}

export interface StoreStatus {
  store_id: string;
  manifest_version: number;
  records: number;
  max_id: number;
  high_seq: number;
  sealed_seq: number;
  newest_ingested_at: number;
  lag_seconds: number;
}

export interface SearchStatus {
  extractor: string;
  docs: number;
  cursor_seq: number;
  lag_events: number;
  segments: number;
}

export interface FeedStatus {
  clients: number;
  latestSeq: number | null;
}
