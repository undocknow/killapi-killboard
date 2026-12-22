// Port of EVEShipFit/sde-patched internal/fbs/write.go (MIT): serialises the
// patched SDE into the two flatbuffer files the fit engine loads.
import * as flatbuffers from 'flatbuffers';
import {
  Category, DbuffCollection, DbuffModifier, DogmaAttribute, DogmaAttributeCategory, DogmaAttributeText,
  DogmaEffect, DogmaUnit, FighterAbility, Group, MarketGroup, MetaGroup, Modifier, Mutaplasmid,
  MutaplasmidAttribute, MutaplasmidMapping, SdeTable, TextsTable, Type, TypeBonus, TypeBonuses,
  TypeBonusSkill, TypeDogmaAttribute, TypeDogmaEffect, TypeFighterAbility,
} from './fbs';
import type { SdeData, TypeBonus as BonusData } from './model';

const CATEGORY_SHIP = 6;
const GROUP_SHIP_MODIFIERS = 1306;

function sorted<T>(map: Map<number, T>): T[] {
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([, value]) => value);
}

function offsetVector(builder: flatbuffers.Builder, offsets: number[]): number {
  builder.startVector(4, offsets.length, 4);
  for (let i = offsets.length - 1; i >= 0; i--) builder.addOffset(offsets[i]);
  return builder.endVector();
}

/** Zero (absent) for an empty list. */
function int32Vector(builder: flatbuffers.Builder, values: number[]): number {
  if (values.length === 0) return 0;
  builder.startVector(4, values.length, 4);
  for (let i = values.length - 1; i >= 0; i--) builder.addInt32(values[i]);
  return builder.endVector();
}

function structVector<T>(builder: flatbuffers.Builder, size: number, items: T[], write: (item: T) => void): number {
  builder.startVector(size, items.length, 4);
  for (let i = items.length - 1; i >= 0; i--) write(items[i]);
  return builder.endVector();
}

/** A mode is named after its ship, like "Confessor Defense Mode". */
function shipModes(data: SdeData): Map<number, number[]> {
  const byName = new Map<string, SdeData['types'] extends Map<number, infer T> ? T : never>();
  for (const type of sorted(data.types)) {
    const existing = byName.get(type.name);
    if (!existing || (!existing.published && type.published)) byName.set(type.name, type);
  }
  const modes = new Map<number, number[]>();
  for (const mode of sorted(data.types)) {
    if (mode.groupId !== GROUP_SHIP_MODIFIERS) continue;
    const words = mode.name.split(' ');
    for (let count = words.length - 1; count > 0; count--) {
      const ship = byName.get(words.slice(0, count).join(' '));
      if (ship && ship.categoryId === CATEGORY_SHIP) {
        modes.set(ship.id, [...(modes.get(ship.id) ?? []), mode.id]);
        break;
      }
    }
  }
  return modes;
}

function typeIdsBy(data: SdeData, by: (type: SdeData['types'] extends Map<number, infer T> ? T : never) => number): Map<number, number[]> {
  const ids = new Map<number, number[]>();
  for (const type of sorted(data.types)) {
    const key = by(type);
    const list = ids.get(key);
    if (list) list.push(type.id); else ids.set(key, [type.id]);
  }
  return ids;
}

export function createSdeFile(data: SdeData): Uint8Array {
  const builder = new flatbuffers.Builder(1 << 24);
  const modes = shipModes(data);

  const types = sorted(data.types).map((entry) => {
    const name = builder.createString(entry.name);
    let attributes = 0;
    if (entry.attributes.length) {
      attributes = structVector(builder, 8, entry.attributes, (a) => TypeDogmaAttribute.createTypeDogmaAttribute(builder, a.attributeId, a.value));
    }
    let effects = 0;
    if (entry.effects.length) {
      effects = structVector(builder, 8, entry.effects, (e) => TypeDogmaEffect.createTypeDogmaEffect(builder, e.effectId, e.isDefault));
    }
    let abilities = 0;
    if (entry.abilities.length) {
      abilities = structVector(builder, 20, entry.abilities, (a) => TypeFighterAbility.createTypeFighterAbility(
        builder, a.slot, a.abilityId, a.cooldownSeconds, a.chargeCount, a.rearmTimeSeconds));
    }
    const modeTypeIds = int32Vector(builder, modes.get(entry.id) ?? []);
    Type.startType(builder);
    Type.addId(builder, entry.id);
    Type.addName(builder, name);
    Type.addGroupId(builder, entry.groupId);
    Type.addCategoryId(builder, entry.categoryId);
    Type.addPublished(builder, entry.published);
    Type.addFactionId(builder, entry.factionId);
    Type.addMarketGroupId(builder, entry.marketGroupId);
    Type.addMetaGroupId(builder, entry.metaGroupId);
    Type.addRaceId(builder, entry.raceId);
    Type.addVariationParentTypeId(builder, entry.variationParentTypeId);
    if (entry.capacity !== undefined) Type.addCapacity(builder, entry.capacity);
    if (entry.mass !== undefined) Type.addMass(builder, entry.mass);
    if (entry.radius !== undefined) Type.addRadius(builder, entry.radius);
    if (entry.volume !== undefined) Type.addVolume(builder, entry.volume);
    if (attributes) Type.addDogmaAttributes(builder, attributes);
    if (effects) Type.addDogmaEffects(builder, effects);
    if (abilities) Type.addFighterAbilities(builder, abilities);
    if (modeTypeIds) Type.addModeTypeIds(builder, modeTypeIds);
    return Type.endType(builder);
  });

  const typesByGroup = typeIdsBy(data, (t) => t.groupId);
  const groups = sorted(data.groups).map((entry) => {
    const name = builder.createString(entry.name);
    const typeIds = int32Vector(builder, typesByGroup.get(entry.id) ?? []);
    Group.startGroup(builder);
    Group.addId(builder, entry.id);
    Group.addName(builder, name);
    Group.addCategoryId(builder, entry.categoryId);
    Group.addPublished(builder, entry.published);
    if (typeIds) Group.addTypeIds(builder, typeIds);
    return Group.endGroup(builder);
  });

  const categories = sorted(data.categories).map((entry) => {
    const name = builder.createString(entry.name);
    Category.startCategory(builder);
    Category.addId(builder, entry.id);
    Category.addName(builder, name);
    Category.addPublished(builder, entry.published);
    return Category.endCategory(builder);
  });

  const typesByMarketGroup = typeIdsBy(data, (t) => t.marketGroupId);
  const marketGroups = sorted(data.marketGroups).map((entry) => {
    const name = builder.createString(entry.name);
    const typeIds = int32Vector(builder, typesByMarketGroup.get(entry.id) ?? []);
    MarketGroup.startMarketGroup(builder);
    MarketGroup.addId(builder, entry.id);
    MarketGroup.addName(builder, name);
    MarketGroup.addParentGroupId(builder, entry.parentGroupId);
    if (typeIds) MarketGroup.addTypeIds(builder, typeIds);
    return MarketGroup.endMarketGroup(builder);
  });

  const metaGroups = sorted(data.metaGroups).map((entry) => {
    const name = builder.createString(entry.name);
    MetaGroup.startMetaGroup(builder);
    MetaGroup.addId(builder, entry.id);
    MetaGroup.addName(builder, name);
    return MetaGroup.endMetaGroup(builder);
  });

  const fighterAbilities = sorted(data.fighterAbilities).map((entry) => {
    const name = builder.createString(entry.name);
    FighterAbility.startFighterAbility(builder);
    FighterAbility.addId(builder, entry.id);
    FighterAbility.addName(builder, name);
    FighterAbility.addEffectId(builder, entry.effectId);
    return FighterAbility.endFighterAbility(builder);
  });

  const attributes = sorted(data.attributes).map((entry) => {
    const name = builder.createString(entry.name);
    const displayName = builder.createString(entry.displayName);
    DogmaAttribute.startDogmaAttribute(builder);
    DogmaAttribute.addId(builder, entry.id);
    DogmaAttribute.addName(builder, name);
    DogmaAttribute.addDisplayName(builder, displayName);
    DogmaAttribute.addDefaultValue(builder, entry.defaultValue);
    DogmaAttribute.addHighIsGood(builder, entry.highIsGood);
    DogmaAttribute.addStackable(builder, entry.stackable);
    DogmaAttribute.addPublished(builder, entry.published);
    DogmaAttribute.addUnitId(builder, entry.unitId);
    DogmaAttribute.addMinAttributeId(builder, entry.minAttributeId);
    DogmaAttribute.addMaxAttributeId(builder, entry.maxAttributeId);
    DogmaAttribute.addCategoryId(builder, entry.categoryId);
    DogmaAttribute.addIconId(builder, entry.iconId);
    return DogmaAttribute.endDogmaAttribute(builder);
  });

  const units = sorted(data.units).map((entry) => {
    const name = builder.createString(entry.name);
    const displayName = builder.createString(entry.displayName);
    DogmaUnit.startDogmaUnit(builder);
    DogmaUnit.addId(builder, entry.id);
    DogmaUnit.addName(builder, name);
    DogmaUnit.addDisplayName(builder, displayName);
    return DogmaUnit.endDogmaUnit(builder);
  });

  const attributeCategories = sorted(data.attributeCategories).map((entry) => {
    const name = builder.createString(entry.name);
    DogmaAttributeCategory.startDogmaAttributeCategory(builder);
    DogmaAttributeCategory.addId(builder, entry.id);
    DogmaAttributeCategory.addName(builder, name);
    return DogmaAttributeCategory.endDogmaAttributeCategory(builder);
  });

  const effects = sorted(data.effects).map((entry) => {
    const name = builder.createString(entry.name);
    const displayName = builder.createString(entry.displayName);
    const modifiers = structVector(builder, 20, entry.modifiers, (m) => Modifier.createModifier(
      builder, m.domain, m.func, m.operation, m.modifiedAttributeId, m.modifyingAttributeId, m.groupId, m.skillTypeId));
    DogmaEffect.startDogmaEffect(builder);
    DogmaEffect.addId(builder, entry.id);
    DogmaEffect.addName(builder, name);
    DogmaEffect.addDisplayName(builder, displayName);
    DogmaEffect.addEffectCategory(builder, entry.category);
    DogmaEffect.addPublished(builder, entry.published);
    DogmaEffect.addElectronicChance(builder, entry.electronicChance);
    DogmaEffect.addIsAssistance(builder, entry.isAssistance);
    DogmaEffect.addIsOffensive(builder, entry.isOffensive);
    DogmaEffect.addIsWarpSafe(builder, entry.isWarpSafe);
    DogmaEffect.addPropulsionChance(builder, entry.propulsionChance);
    DogmaEffect.addRangeChance(builder, entry.rangeChance);
    DogmaEffect.addDisallowAutoRepeat(builder, entry.disallowAutoRepeat);
    DogmaEffect.addDischargeAttributeId(builder, entry.dischargeAttributeId);
    DogmaEffect.addDurationAttributeId(builder, entry.durationAttributeId);
    DogmaEffect.addFalloffAttributeId(builder, entry.falloffAttributeId);
    DogmaEffect.addFittingUsageChanceAttributeId(builder, entry.fittingUsageChanceAttributeId);
    DogmaEffect.addRangeAttributeId(builder, entry.rangeAttributeId);
    DogmaEffect.addResistanceAttributeId(builder, entry.resistanceAttributeId);
    DogmaEffect.addTrackingSpeedAttributeId(builder, entry.trackingSpeedAttributeId);
    DogmaEffect.addModifiers(builder, modifiers);
    DogmaEffect.addIconId(builder, entry.iconId);
    return DogmaEffect.endDogmaEffect(builder);
  });

  const dbuffCollections = sorted(data.dbuffCollections).map((entry) => {
    const displayName = builder.createString(entry.displayName);
    const modifiers = structVector(builder, 16, entry.modifiers, (m) => DbuffModifier.createDbuffModifier(
      builder, m.func, m.modifiedAttributeId, m.groupId, m.skillTypeId));
    DbuffCollection.startDbuffCollection(builder);
    DbuffCollection.addId(builder, entry.id);
    DbuffCollection.addDisplayName(builder, displayName);
    DbuffCollection.addAggregateMode(builder, entry.aggregateMode);
    DbuffCollection.addOperation(builder, entry.operation);
    DbuffCollection.addDisplay(builder, entry.display);
    DbuffCollection.addModifiers(builder, modifiers);
    return DbuffCollection.endDbuffCollection(builder);
  });

  const mutaplasmids = sorted(data.mutaplasmids).map((entry) => {
    const mappings = entry.mappings.map((mapping) => {
      const applicable = int32Vector(builder, mapping.applicableTypeIds);
      MutaplasmidMapping.startMutaplasmidMapping(builder);
      if (applicable) MutaplasmidMapping.addApplicableTypeIds(builder, applicable);
      MutaplasmidMapping.addResultingTypeId(builder, mapping.resultingTypeId);
      return MutaplasmidMapping.endMutaplasmidMapping(builder);
    });
    const mappingVector = offsetVector(builder, mappings);
    const attributeVector = structVector(builder, 12, entry.attributes, (a) => MutaplasmidAttribute.createMutaplasmidAttribute(
      builder, a.attributeId, a.min, a.max));
    Mutaplasmid.startMutaplasmid(builder);
    Mutaplasmid.addId(builder, entry.id);
    Mutaplasmid.addAttributes(builder, attributeVector);
    Mutaplasmid.addMappings(builder, mappingVector);
    return Mutaplasmid.endMutaplasmid(builder);
  });

  const root = SdeTable.createSde(
    builder, data.buildNumber, offsetVector(builder, types), offsetVector(builder, groups),
    offsetVector(builder, categories), offsetVector(builder, attributes), offsetVector(builder, effects),
    offsetVector(builder, mutaplasmids), offsetVector(builder, dbuffCollections), offsetVector(builder, marketGroups),
    offsetVector(builder, metaGroups), offsetVector(builder, units), offsetVector(builder, attributeCategories),
    builder.createString(data.releaseDate), offsetVector(builder, fighterAbilities), data.majorVersion);
  SdeTable.finishSdeBuffer(builder, root);
  return builder.asUint8Array();
}

/** Bonuses in the order EVE shows them. */
function bonusList(builder: flatbuffers.Builder, bonuses: BonusData[]): number {
  const offsets = [...bonuses].sort((a, b) => a.importance - b.importance).map((bonus) => {
    const text = builder.createString(bonus.text);
    return TypeBonus.createTypeBonus(builder, bonus.bonus ?? null, bonus.unitId, text);
  });
  return offsetVector(builder, offsets);
}

export function createTextsFile(data: SdeData): Uint8Array {
  const builder = new flatbuffers.Builder(1 << 20);

  const tooltips: number[] = [];
  for (const entry of sorted(data.attributes)) {
    if (!entry.tooltipTitle && !entry.tooltipDescription) continue;
    const title = entry.tooltipTitle ? builder.createString(entry.tooltipTitle) : 0;
    const description = entry.tooltipDescription ? builder.createString(entry.tooltipDescription) : 0;
    tooltips.push(DogmaAttributeText.createDogmaAttributeText(builder, entry.id, title, description));
  }

  const typeBonuses: number[] = [];
  for (const entry of sorted(data.typeBonuses)) {
    if (!data.types.has(entry.id)) continue;
    const skills = entry.skills.map((skill) => {
      const bonuses = bonusList(builder, skill.bonuses);
      return TypeBonusSkill.createTypeBonusSkill(builder, skill.skillTypeId, bonuses);
    });
    const skillVector = skills.length ? offsetVector(builder, skills) : 0;
    const role = entry.roleBonuses.length ? bonusList(builder, entry.roleBonuses) : 0;
    const misc = entry.miscBonuses.length ? bonusList(builder, entry.miscBonuses) : 0;
    typeBonuses.push(TypeBonuses.createTypeBonuses(builder, entry.id, skillVector, role, misc));
  }

  const root = TextsTable.createTexts(
    builder, data.buildNumber, offsetVector(builder, tooltips), builder.createString(data.releaseDate),
    offsetVector(builder, typeBonuses));
  TextsTable.finishTextsBuffer(builder, root);
  return builder.asUint8Array();
}
