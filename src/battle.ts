import type {
  EsiKillmail,
  RelatedKill,
  RelatedPerson,
  RelatedResponse,
  RelatedTeam,
} from './types';

export const TEAM_COLORS = ['#4e86f5', '#ee6666', '#fac858', '#91cc75', '#f97316', '#8b5cf6', '#ec4899', '#06d6a0'];

export interface BattleAttacker extends RelatedPerson {
  damageDone: number;
}

export interface BattleKill {
  id: number;
  time: string;
  value: number;
  hash: string;
  attackerCount: number;
  npc: boolean;
  solo: boolean;
  victim: RelatedPerson;
  finalBlow: RelatedPerson | null;
  attackers: BattleAttacker[];
}

export interface ParticipantShip {
  typeId: number;
  name: string | null;
  groupId: number | null;
  groupName: string | null;
  uses: number;
  losses: number;
  lostValue: number;
  damage: number;
  destroyedValue: number;
}

export interface BattleParticipant {
  key: number;
  characterId: number | null;
  corporationId: number | null;
  allianceId: number | null;
  ships: Map<number, ParticipantShip>;
  kills: Set<number>;
  losses: Set<number>;
  damage: number;
  destroyedValue: number;
  lostValue: number;
  finalBlows: number;
}

export interface BattleShip extends ParticipantShip {
  participants: Set<number>;
}

export interface BattleGroup {
  groupId: number;
  name: string | null;
  participants: Set<number>;
  losses: number;
  lostValue: number;
  damage: number;
  destroyedValue: number;
}

export type FactionKind = 'alliance' | 'corporation' | 'character';

export interface BattleFaction {
  key: string;
  kind: FactionKind;
  id: number;
  participants: Set<number>;
  kills: Set<number>;
  losses: Set<number>;
  lostValue: number;
  destroyedValue: number;
  damage: number;
}

export interface BattleTeam {
  id: number;
  color: string;
  factions: BattleFaction[];
  participants: BattleParticipant[];
  ships: BattleShip[];
  groups: BattleGroup[];
  kills: Set<number>;
  losses: Set<number>;
  lostValue: number;
  destroyedValue: number;
  damage: number;
  efficiency: number;
}

interface FactionIdentity {
  key: string;
  kind: FactionKind;
  id: number;
}

interface MutableTeam {
  factions: Map<string, BattleFaction>;
  participants: Map<number, BattleParticipant>;
  ships: Map<number, BattleShip>;
  groups: Map<number, BattleGroup>;
  kills: Set<number>;
  losses: Set<number>;
  lostValue: number;
  destroyedValue: number;
  damage: number;
}

function factionIdentity(person: RelatedPerson): FactionIdentity | null {
  if (person.allianceID) return { key: `alliance:${person.allianceID}`, kind: 'alliance', id: person.allianceID };
  if (person.corporationID) return { key: `corporation:${person.corporationID}`, kind: 'corporation', id: person.corporationID };
  if (person.characterID) return { key: `character:${person.characterID}`, kind: 'character', id: person.characterID };
  return null;
}

function relatedTeams(related: RelatedResponse): RelatedTeam[] {
  return Object.values(related.summary).filter((team): team is RelatedTeam => (
    typeof team === 'object' && team !== null && 'kills' in team
  ));
}

export function mergeBattleKills(related: RelatedResponse, esiKills: EsiKillmail[]): BattleKill[] {
  const esiById = new Map(esiKills.map((kill) => [kill.killmail_id, kill]));
  const relatedById = new Map<number, RelatedKill>();
  for (const team of relatedTeams(related)) {
    for (const [id, kill] of Object.entries(team.kills)) relatedById.set(Number(id), kill);
  }
  return [...relatedById.values()].map((kill) => {
    const esi = esiById.get(kill.killID);
    const involved = kill.involved || [];
    const attackers = involved.filter((person) => !person.isVictim).map((person, index) => ({
      ...person,
      damageDone: Number(esi?.attackers[index]?.damage_done || 0),
    }));
    if (!attackers.length && esi) {
      for (const attacker of esi.attackers) {
        attackers.push({
          shipTypeID: attacker.ship_type_id ?? null,
          characterID: attacker.character_id ?? null,
          corporationID: attacker.corporation_id ?? null,
          allianceID: attacker.alliance_id ?? null,
          groupID: null,
          isVictim: false,
          finalBlow: Boolean(attacker.final_blow),
          shipName: null,
          groupName: null,
          characterName: null,
          corporationName: null,
          allianceName: null,
          damageDone: Number(attacker.damage_done || 0),
        });
      }
    }
    return {
      id: kill.killID,
      time: esi?.killmail_time || '',
      value: Number(kill.zkb.totalValue || 0),
      hash: kill.zkb.hash,
      attackerCount: kill.zkb.attackerCount,
      npc: kill.zkb.npc,
      solo: kill.zkb.solo,
      victim: kill.victim,
      finalBlow: kill.finalBlow,
      attackers,
    };
  }).sort((left, right) => right.time.localeCompare(left.time) || right.id - left.id);
}

function addDirectional(matrix: Map<string, Map<string, number>>, from: string, to: string, value: number): void {
  if (from === to || value <= 0) return;
  const targets = matrix.get(from) || new Map<string, number>();
  targets.set(to, (targets.get(to) || 0) + value);
  matrix.set(from, targets);
}

function pairKey(left: string, right: string): string {
  return left < right ? `${left}|${right}` : `${right}|${left}`;
}

function addCooperation(matrix: Map<string, number>, left: string, right: string, value: number): void {
  if (left === right || value <= 0) return;
  const key = pairKey(left, right);
  matrix.set(key, (matrix.get(key) || 0) + value);
}

function matrixValue(matrix: Map<string, Map<string, number>>, from: string, to: string): number {
  return matrix.get(from)?.get(to) || 0;
}

function participantKey(person: RelatedPerson, killId: number, index: number): number {
  return person.characterID || -(killId * 1000 + index + 1);
}

function makeParticipant(key: number, person: RelatedPerson): BattleParticipant {
  return {
    key,
    characterId: person.characterID,
    corporationId: person.corporationID,
    allianceId: person.allianceID,
    ships: new Map(),
    kills: new Set(),
    losses: new Set(),
    damage: 0,
    destroyedValue: 0,
    lostValue: 0,
    finalBlows: 0,
  };
}

function makeFaction(identity: FactionIdentity): BattleFaction {
  return { ...identity, participants: new Set(), kills: new Set(), losses: new Set(), lostValue: 0, destroyedValue: 0, damage: 0 };
}

function makeShip(person: RelatedPerson): BattleShip {
  return {
    typeId: person.shipTypeID || 0,
    name: person.shipName,
    groupId: person.groupID,
    groupName: person.groupName,
    uses: 0,
    losses: 0,
    lostValue: 0,
    damage: 0,
    destroyedValue: 0,
    participants: new Set(),
  };
}

function makeParticipantShip(person: RelatedPerson): ParticipantShip {
  return {
    typeId: person.shipTypeID || 0,
    name: person.shipName,
    groupId: person.groupID,
    groupName: person.groupName,
    uses: 0,
    losses: 0,
    lostValue: 0,
    damage: 0,
    destroyedValue: 0,
  };
}

function makeGroup(person: RelatedPerson): BattleGroup {
  return {
    groupId: person.groupID || 0,
    name: person.groupName,
    participants: new Set(),
    losses: 0,
    lostValue: 0,
    damage: 0,
    destroyedValue: 0,
  };
}

function inferTeams(kills: BattleKill[]): Array<Set<string>> {
  const identities = new Map<string, FactionIdentity>();
  const hostile = new Map<string, Map<string, number>>();
  const cooperation = new Map<string, number>();
  const totalAttack = new Map<string, number>();
  const totalLoss = new Map<string, number>();
  const victimsByAttacker = new Map<string, Map<string, number>>();
  const attackersByVictim = new Map<string, Map<string, number>>();
  let grandTotal = 0;

  for (const kill of kills) {
    grandTotal += kill.value;
    const victim = factionIdentity(kill.victim);
    if (victim) {
      identities.set(victim.key, victim);
      totalLoss.set(victim.key, (totalLoss.get(victim.key) || 0) + kill.value);
    }
    const totalDamage = kill.attackers.reduce((sum, attacker) => sum + attacker.damageDone, 0);
    const attackers = kill.attackers.map((attacker) => ({
      attacker,
      identity: factionIdentity(attacker),
      share: totalDamage > 0 ? attacker.damageDone / totalDamage : attacker.finalBlow ? 1 : 0,
    })).filter((entry): entry is { attacker: BattleAttacker; identity: FactionIdentity; share: number } => Boolean(entry.identity));
    for (const { attacker, identity, share } of attackers) {
      identities.set(identity.key, identity);
      const value = Math.max(kill.value * share, kill.value * 0.001);
      totalAttack.set(identity.key, (totalAttack.get(identity.key) || 0) + value);
      if (victim) {
        addDirectional(hostile, identity.key, victim.key, value);
        const victims = victimsByAttacker.get(identity.key) || new Map<string, number>();
        victims.set(victim.key, (victims.get(victim.key) || 0) + value);
        victimsByAttacker.set(identity.key, victims);
        const attackersForVictim = attackersByVictim.get(victim.key) || new Map<string, number>();
        attackersForVictim.set(identity.key, (attackersForVictim.get(identity.key) || 0) + value);
        attackersByVictim.set(victim.key, attackersForVictim);
      }
      void attacker;
    }
    for (let left = 0; left < attackers.length; left += 1) {
      for (let right = left + 1; right < attackers.length; right += 1) {
        const a = attackers[left];
        const b = attackers[right];
        addCooperation(cooperation, a.identity.key, b.identity.key, Math.max(kill.value * Math.min(a.share, b.share), kill.value * 0.001));
      }
    }
  }

  for (const victims of victimsByAttacker.values()) {
    const entries = [...victims.entries()];
    for (let left = 0; left < entries.length; left += 1) {
      for (let right = left + 1; right < entries.length; right += 1) {
        addCooperation(cooperation, entries[left][0], entries[right][0], Math.min(entries[left][1], entries[right][1]) * 0.5);
      }
    }
  }
  for (const attackers of attackersByVictim.values()) {
    const entries = [...attackers.entries()];
    for (let left = 0; left < entries.length; left += 1) {
      for (let right = left + 1; right < entries.length; right += 1) {
        addCooperation(cooperation, entries[left][0], entries[right][0], Math.min(entries[left][1], entries[right][1]));
      }
    }
  }

  const isHostile = (left: string, right: string): boolean => {
    const forward = matrixValue(hostile, left, right);
    const reverse = matrixValue(hostile, right, left);
    if (forward + reverse < grandTotal * 0.001) return false;
    const leftAttack = totalAttack.get(left) || 0;
    const rightAttack = totalAttack.get(right) || 0;
    const leftLoss = totalLoss.get(left) || 0;
    const rightLoss = totalLoss.get(right) || 0;
    return (leftAttack > 0 && forward / leftAttack >= 0.1)
      || (rightAttack > 0 && reverse / rightAttack >= 0.1)
      || (rightLoss > 0 && forward / rightLoss >= 0.1)
      || (leftLoss > 0 && reverse / leftLoss >= 0.1);
  };
  const teams = [...identities.keys()].sort().map((key) => new Set([key]));
  const compatible = (left: Set<string>, right: Set<string>): boolean => {
    for (const a of left) for (const b of right) if (isHostile(a, b)) return false;
    return true;
  };
  const merge = (leftIndex: number, rightIndex: number): void => {
    for (const key of teams[rightIndex]) teams[leftIndex].add(key);
    teams.splice(rightIndex, 1);
  };
  const edges = [...cooperation.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
  for (const [edge] of edges) {
    const [left, right] = edge.split('|');
    const leftIndex = teams.findIndex((team) => team.has(left));
    const rightIndex = teams.findIndex((team) => team.has(right));
    if (leftIndex >= 0 && rightIndex >= 0 && leftIndex !== rightIndex && compatible(teams[leftIndex], teams[rightIndex])) {
      merge(leftIndex, rightIndex);
    }
  }
  while (teams.length > 8) {
    let best: { left: number; right: number; score: number } | null = null;
    for (let left = 0; left < teams.length; left += 1) {
      for (let right = left + 1; right < teams.length; right += 1) {
        if (!compatible(teams[left], teams[right])) continue;
        let score = 0;
        for (const a of teams[left]) for (const b of teams[right]) score += cooperation.get(pairKey(a, b)) || 0;
        if (!best || score > best.score) best = { left, right, score };
      }
    }
    if (!best) break;
    merge(best.left, best.right);
  }
  return teams.filter((team) => team.size > 0);
}

function emptyTeam(): MutableTeam {
  return { factions: new Map(), participants: new Map(), ships: new Map(), groups: new Map(), kills: new Set(), losses: new Set(), lostValue: 0, destroyedValue: 0, damage: 0 };
}

export function analyzeBattle(kills: BattleKill[]): BattleTeam[] {
  const inferred = inferTeams(kills);
  const teamByFaction = new Map<string, number>();
  inferred.forEach((team, index) => team.forEach((key) => teamByFaction.set(key, index)));
  const teams = inferred.map(() => emptyTeam());

  for (const kill of kills) {
    const totalDamage = kill.attackers.reduce((sum, attacker) => sum + attacker.damageDone, 0);
    const addParticipant = (team: MutableTeam, identity: FactionIdentity, person: RelatedPerson, key: number): { participant: BattleParticipant; faction: BattleFaction } => {
      const faction = team.factions.get(identity.key) || makeFaction(identity);
      team.factions.set(identity.key, faction);
      faction.participants.add(key);
      const participant = team.participants.get(key) || makeParticipant(key, person);
      team.participants.set(key, participant);
      if (participant.corporationId === null) participant.corporationId = person.corporationID;
      if (participant.allianceId === null) participant.allianceId = person.allianceID;
      return { participant, faction };
    };
    const addShip = (team: MutableTeam, participant: BattleParticipant, person: RelatedPerson): { ship: BattleShip; participantShip: ParticipantShip; group: BattleGroup } | null => {
      if (!person.shipTypeID) return null;
      const ship = team.ships.get(person.shipTypeID) || makeShip(person);
      team.ships.set(person.shipTypeID, ship);
      ship.participants.add(participant.key);
      ship.uses += 1;
      const participantShip = participant.ships.get(person.shipTypeID) || makeParticipantShip(person);
      participant.ships.set(person.shipTypeID, participantShip);
      participantShip.uses += 1;
      const groupId = person.groupID || 0;
      const group = team.groups.get(groupId) || makeGroup(person);
      team.groups.set(groupId, group);
      group.participants.add(participant.key);
      return { ship, participantShip, group };
    };

    const victimIdentity = factionIdentity(kill.victim);
    if (victimIdentity) {
      const team = teams[teamByFaction.get(victimIdentity.key) ?? -1];
      if (team) {
        const key = participantKey(kill.victim, kill.id, 0);
        const { participant, faction } = addParticipant(team, victimIdentity, kill.victim, key);
        const ships = addShip(team, participant, kill.victim);
        participant.losses.add(kill.id);
        participant.lostValue += kill.value;
        faction.losses.add(kill.id);
        faction.lostValue += kill.value;
        team.losses.add(kill.id);
        team.lostValue += kill.value;
        if (ships) {
          ships.ship.losses += 1;
          ships.ship.lostValue += kill.value;
          ships.participantShip.losses += 1;
          ships.participantShip.lostValue += kill.value;
          ships.group.losses += 1;
          ships.group.lostValue += kill.value;
        }
      }
    }

    kill.attackers.forEach((attacker, index) => {
      const identity = factionIdentity(attacker);
      if (!identity) return;
      const team = teams[teamByFaction.get(identity.key) ?? -1];
      if (!team) return;
      const share = totalDamage > 0 ? attacker.damageDone / totalDamage : attacker.finalBlow ? 1 : 0;
      const destroyedValue = kill.value * share;
      const key = participantKey(attacker, kill.id, index + 1);
      const { participant, faction } = addParticipant(team, identity, attacker, key);
      const ships = addShip(team, participant, attacker);
      participant.kills.add(kill.id);
      participant.damage += attacker.damageDone;
      participant.destroyedValue += destroyedValue;
      if (attacker.finalBlow) participant.finalBlows += 1;
      faction.kills.add(kill.id);
      faction.damage += attacker.damageDone;
      faction.destroyedValue += destroyedValue;
      team.kills.add(kill.id);
      team.damage += attacker.damageDone;
      team.destroyedValue += destroyedValue;
      if (ships) {
        ships.ship.damage += attacker.damageDone;
        ships.ship.destroyedValue += destroyedValue;
        ships.participantShip.damage += attacker.damageDone;
        ships.participantShip.destroyedValue += destroyedValue;
        ships.group.damage += attacker.damageDone;
        ships.group.destroyedValue += destroyedValue;
      }
    });
  }

  return teams.sort((left, right) => right.participants.size - left.participants.size || (right.lostValue + right.destroyedValue) - (left.lostValue + left.destroyedValue)).map((team, id) => ({
    id,
    color: TEAM_COLORS[id % TEAM_COLORS.length],
    factions: [...team.factions.values()].sort((left, right) => right.participants.size - left.participants.size || (right.lostValue + right.destroyedValue) - (left.lostValue + left.destroyedValue)),
    participants: [...team.participants.values()].sort((left, right) => right.damage - left.damage || right.destroyedValue - left.destroyedValue),
    ships: [...team.ships.values()].sort((left, right) => right.participants.size - left.participants.size || right.losses - left.losses),
    groups: [...team.groups.values()].sort((left, right) => right.participants.size - left.participants.size || right.losses - left.losses),
    kills: team.kills,
    losses: team.losses,
    lostValue: team.lostValue,
    destroyedValue: team.destroyedValue,
    damage: team.damage,
    efficiency: team.lostValue + team.destroyedValue > 0 ? team.destroyedValue / (team.lostValue + team.destroyedValue) * 100 : 0,
  }));
}
