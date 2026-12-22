// In-memory SDE, a port of EVEShipFit/sde-patched internal/sde (MIT). Only
// English text is kept; the fit engine does not need the other languages.
export interface TypeDogmaAttribute { attributeId: number; value: number }
export interface TypeDogmaEffect { effectId: number; isDefault: boolean }
export interface TypeFighterAbility {
  slot: number;
  abilityId: number;
  cooldownSeconds: number;
  chargeCount: number;
  rearmTimeSeconds: number;
}
export interface SdeType {
  id: number;
  name: string;
  groupId: number;
  categoryId: number;
  published: boolean;
  factionId: number;
  marketGroupId: number;
  metaGroupId: number;
  raceId: number;
  variationParentTypeId: number;
  capacity?: number;
  mass?: number;
  radius?: number;
  volume?: number;
  attributes: TypeDogmaAttribute[];
  effects: TypeDogmaEffect[];
  abilities: TypeFighterAbility[];
}
export interface Group { id: number; name: string; categoryId: number; published: boolean }
export interface Category { id: number; name: string; published: boolean }
export interface MarketGroup { id: number; name: string; parentGroupId: number }
export interface MetaGroup { id: number; name: string }
export interface DogmaAttribute {
  id: number;
  name: string;
  displayName: string;
  defaultValue: number;
  highIsGood: boolean;
  stackable: boolean;
  published: boolean;
  unitId: number;
  minAttributeId: number;
  maxAttributeId: number;
  categoryId: number;
  iconId: number;
  tooltipTitle: string;
  tooltipDescription: string;
}
export interface DogmaUnit { id: number; name: string; displayName: string }
export interface DogmaAttributeCategory { id: number; name: string }
export interface Modifier {
  domain: number;
  func: number;
  operation: number;
  modifiedAttributeId: number;
  modifyingAttributeId: number;
  groupId: number;
  skillTypeId: number;
}
export interface DogmaEffect {
  id: number;
  name: string;
  displayName: string;
  category: number;
  published: boolean;
  electronicChance: boolean;
  isAssistance: boolean;
  isOffensive: boolean;
  isWarpSafe: boolean;
  propulsionChance: boolean;
  rangeChance: boolean;
  disallowAutoRepeat: boolean;
  dischargeAttributeId: number;
  durationAttributeId: number;
  falloffAttributeId: number;
  fittingUsageChanceAttributeId: number;
  rangeAttributeId: number;
  resistanceAttributeId: number;
  trackingSpeedAttributeId: number;
  modifiers: Modifier[];
  iconId: number;
}
export interface DbuffModifier { func: number; modifiedAttributeId: number; groupId: number; skillTypeId: number }
export interface DbuffCollection {
  id: number;
  displayName: string;
  aggregateMode: number;
  operation: number;
  display: number;
  modifiers: DbuffModifier[];
}
export interface MutaplasmidAttribute { attributeId: number; min: number; max: number }
export interface MutaplasmidMapping { applicableTypeIds: number[]; resultingTypeId: number }
export interface Mutaplasmid { id: number; attributes: MutaplasmidAttribute[]; mappings: MutaplasmidMapping[] }
export interface FighterAbility { id: number; name: string; effectId: number }
export interface TypeBonus { bonus?: number; text: string; unitId: number; importance: number }
export interface TypeBonusSkill { skillTypeId: number; bonuses: TypeBonus[] }
export interface TypeBonuses { id: number; skills: TypeBonusSkill[]; roleBonuses: TypeBonus[]; miscBonuses: TypeBonus[] }

export interface SdeData {
  buildNumber: number;
  majorVersion: number;
  releaseDate: string;
  types: Map<number, SdeType>;
  groups: Map<number, Group>;
  categories: Map<number, Category>;
  marketGroups: Map<number, MarketGroup>;
  metaGroups: Map<number, MetaGroup>;
  attributes: Map<number, DogmaAttribute>;
  units: Map<number, DogmaUnit>;
  attributeCategories: Map<number, DogmaAttributeCategory>;
  effects: Map<number, DogmaEffect>;
  dbuffCollections: Map<number, DbuffCollection>;
  mutaplasmids: Map<number, Mutaplasmid>;
  fighterAbilities: Map<number, FighterAbility>;
  typeBonuses: Map<number, TypeBonuses>;
}
