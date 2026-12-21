const STRUCTURE_GROUP_PATTERN = /structure|citadel|refinery|engineering complex|keepstar|fortizar|raitaru|azbel|athanor|tatara|sotiyo|pharolux|ansiblex|metenox|moon drill|skyhook|sovereignty hub|infrastructure hub|jump gate|cynosural|upwell/i;

export type VictimPrimaryKind = 'character' | 'corporation' | 'alliance' | 'none';

export interface VictimIdentity {
  primary: string;
  secondary: string | null;
  primaryKind: VictimPrimaryKind;
}

export function isStructureGroupName(value: string | null | undefined): boolean {
  return Boolean(value && STRUCTURE_GROUP_PATTERN.test(value));
}

export function resolveStructureVictim({
  corporation,
  alliance,
  isNpc = false,
}: {
  corporation: string | null | undefined;
  alliance: string | null | undefined;
  isNpc?: boolean;
}): VictimIdentity {
  const corp = corporation?.trim() || null;
  const ally = alliance?.trim() || null;
  if (corp) return { primary: corp, secondary: ally, primaryKind: 'corporation' };
  if (ally) return { primary: ally, secondary: null, primaryKind: 'alliance' };
  return { primary: isNpc ? 'NPC' : 'Unknown victim', secondary: null, primaryKind: 'none' };
}
