import type { SdeData, Modifier, DogmaEffect, DbuffCollection, TypeFighterAbility, TypeBonus, SdeType } from './model';

export const SDE_BASE = 'https://sde.evetech.net/tranquility/latest/';
export const SDE_MAJOR_VERSION = 14;

type Json = Record<string, unknown>;
const n = (value: unknown): number => typeof value === 'number' ? value : 0;
const s = (value: unknown): string => typeof value === 'string' ? value : '';
const b = (value: unknown): boolean => typeof value === 'boolean' ? value : false;
const obj = (value: unknown): Json => typeof value === 'object' && value !== null ? value as Json : {};
const arr = (value: unknown): Json[] => Array.isArray(value) ? value as Json[] : [];
const en = (value: unknown): string => s(obj(value).en);
const nullable = (value: unknown): number | undefined => typeof value === 'number' ? value : undefined;

const TABLES = [
  '_sde', 'categories', 'groups', 'marketGroups', 'metaGroups', 'types',
  'dogmaAttributes', 'dogmaUnits', 'dogmaAttributeCategories', 'dogmaEffects',
  'dbuffCollections', 'typeDogma', 'fighterAbilities', 'fighterAbilitiesByType',
  'dynamicItemAttributes', 'typeBonus',
] as const;

export interface Release {
  release: string;
  buildNumber: number;
  releaseDate: string;
  tables: Record<string, { jsonl: { url: string }; record?: { urlTemplate: string } }>;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url);
    if (response.ok || attempt >= 4 || (response.status < 500 && response.status !== 429)) return response;
    await sleep(300 * 2 ** attempt + Math.random() * 200);
  }
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetchWithRetry(url);
  if (!response.ok) throw new Error(`SDE ${url}: HTTP ${response.status}`);
  return response.json() as unknown;
}

async function eachLimited<T>(items: Iterable<T>, limit: number, run: (item: T) => Promise<void>): Promise<void> {
  const list = [...items];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, list.length) }, async () => {
    for (;;) {
      const index = next++;
      if (index >= list.length) return;
      await run(list[index]);
    }
  }));
}

/** Stream one JSON Lines table, so types.jsonl (~100 MB) never stays a string. */
async function lines(url: string, each: (record: Json) => void): Promise<void> {
  const response = await fetchWithRetry(url);
  if (!response.ok) throw new Error(`SDE ${url}: HTTP ${response.status}`);
  if (!response.body) {
    for (const line of (await response.text()).split('\n')) if (line.trim()) each(JSON.parse(line) as Json);
    return;
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    rest += value ?? '';
    const parts = rest.split('\n');
    rest = parts.pop() ?? '';
    for (const line of parts) if (line.trim()) each(JSON.parse(line) as Json);
    if (done) break;
  }
  if (rest.trim()) each(JSON.parse(rest) as Json);
}

const modifierDomains: Record<string, number> = {
  itemID: 0, shipID: 1, charID: 2, otherID: 3, structureID: 4, target: 5, targetID: 6,
};
const modifierFuncs: Record<string, number> = {
  ItemModifier: 0, LocationGroupModifier: 1, LocationModifier: 2,
  LocationRequiredSkillModifier: 3, OwnerRequiredSkillModifier: 4, EffectStopper: 5,
};
const dbuffDisplays: Record<string, number> = { ShowNormal: 0, ShowInverted: 1, Hide: 2 };
const dbuffOperations: Record<string, number> = { PreAssignment: -1, PostAssignment: 7 };
const modifierOperations: Record<string, number> = {
  PreAssign: -1, PreMul: 0, PreDiv: 1, ModAdd: 2, ModSub: 3,
  PostMul: 4, PostDiv: 5, PostPercent: 6, PostAssign: 7,
};
const aggregateModes: Record<string, number> = { Maximum: 0, Minimum: 1 };

function effect(record: Json): DogmaEffect {
  const modifiers: Modifier[] = arr(record.modifierInfo).map((raw) => ({
    domain: modifierDomains[s(raw.domain)] ?? 0,
    func: modifierFuncs[s(raw.func)] ?? 0,
    operation: typeof raw.operation === 'number' ? raw.operation : -2,
    modifiedAttributeId: n(raw.modifiedAttributeID),
    modifyingAttributeId: n(raw.modifyingAttributeID),
    groupId: n(raw.groupID),
    skillTypeId: n(raw.skillTypeID),
  }));
  return {
    id: n(record.effectID), name: s(record.name), displayName: en(record.displayName),
    category: n(record.effectCategoryID), published: b(record.published),
    electronicChance: b(record.electronicChance), isAssistance: b(record.isAssistance),
    isOffensive: b(record.isOffensive), isWarpSafe: b(record.isWarpSafe),
    propulsionChance: b(record.propulsionChance), rangeChance: b(record.rangeChance),
    disallowAutoRepeat: b(record.disallowAutoRepeat), dischargeAttributeId: n(record.dischargeAttributeID),
    durationAttributeId: n(record.durationAttributeID), falloffAttributeId: n(record.falloffAttributeID),
    fittingUsageChanceAttributeId: n(record.fittingUsageChanceAttributeID), rangeAttributeId: n(record.rangeAttributeID),
    resistanceAttributeId: n(record.resistanceAttributeID), trackingSpeedAttributeId: n(record.trackingSpeedAttributeID),
    modifiers, iconId: n(record.iconID),
  };
}

function dbuff(record: Json): DbuffCollection {
  const operationName = s(record.operationName);
  const operation = dbuffOperations[operationName] ?? modifierOperations[operationName];
  if (operation === undefined) throw new Error(`unknown buff operation ${operationName}`);
  const aggregateMode = aggregateModes[s(record.aggregateMode)];
  if (aggregateMode === undefined) throw new Error(`unknown buff aggregate mode ${s(record.aggregateMode)}`);
  const display = dbuffDisplays[s(record.showOutputValueInUI)];
  if (display === undefined) throw new Error(`unknown buff display ${s(record.showOutputValueInUI)}`);
  const modifiers: DbuffCollection['modifiers'] = [];
  for (const raw of arr(record.itemModifiers)) {
    modifiers.push({ func: 0, modifiedAttributeId: n(raw.dogmaAttributeID), groupId: 0, skillTypeId: 0 });
  }
  for (const raw of arr(record.locationModifiers)) {
    modifiers.push({ func: 2, modifiedAttributeId: n(raw.dogmaAttributeID), groupId: 0, skillTypeId: 0 });
  }
  for (const raw of arr(record.locationGroupModifiers)) {
    modifiers.push({ func: 1, modifiedAttributeId: n(raw.dogmaAttributeID), groupId: n(raw.groupID), skillTypeId: 0 });
  }
  for (const raw of arr(record.locationRequiredSkillModifiers)) {
    modifiers.push({ func: 3, modifiedAttributeId: n(raw.dogmaAttributeID), groupId: 0, skillTypeId: n(raw.skillID) });
  }
  return { id: n(record.dbuffCollectionID), displayName: en(record.displayName), aggregateMode, operation, display, modifiers };
}

function typeRecord(raw: Json, groups: Map<number, { categoryId: number }>): SdeType {
  return {
    id: n(raw.typeID), name: en(raw.name), groupId: n(raw.groupID),
    categoryId: groups.get(n(raw.groupID))?.categoryId ?? 0, published: b(raw.published),
    factionId: n(raw.factionID), marketGroupId: n(raw.marketGroupID), metaGroupId: n(raw.metaGroupID),
    raceId: n(raw.raceID), variationParentTypeId: n(raw.variationParentTypeID),
    capacity: nullable(raw.capacity), mass: nullable(raw.mass), radius: nullable(raw.radius), volume: nullable(raw.volume),
    attributes: [], effects: [], abilities: [],
  };
}

/** Fetch the CCP tables for the current release and merge them in memory. */
export async function fetchRelease(): Promise<Release> {
  return await getJson(SDE_BASE) as Release;
}

export async function fetchSde(release: Release, onTable?: (name: string) => void, onlyDogma?: Set<number>): Promise<SdeData> {
  const data: SdeData = {
    buildNumber: release.buildNumber,
    majorVersion: SDE_MAJOR_VERSION,
    releaseDate: '',
    types: new Map(), groups: new Map(), categories: new Map(), marketGroups: new Map(), metaGroups: new Map(),
    attributes: new Map(), units: new Map(), attributeCategories: new Map(), effects: new Map(),
    dbuffCollections: new Map(), mutaplasmids: new Map(), fighterAbilities: new Map(), typeBonuses: new Map(),
  };
  for (const table of TABLES) {
    if (onlyDogma?.size === 0 && (table === 'typeDogma' || table === 'fighterAbilitiesByType')) continue;
    const url = release.tables[table]?.jsonl?.url;
    if (!url) throw new Error(`SDE release ${release.release} has no ${table} table`);
    onTable?.(table);
    await lines(url, (raw) => {
      switch (table) {
        case '_sde':
          if (raw.key === 'sde') data.releaseDate = s(raw.releaseDate);
          break;
        case 'categories':
          data.categories.set(n(raw.categoryID), { id: n(raw.categoryID), name: en(raw.name), published: b(raw.published) });
          break;
        case 'groups':
          data.groups.set(n(raw.groupID), { id: n(raw.groupID), name: en(raw.name), categoryId: n(raw.categoryID), published: b(raw.published) });
          break;
        case 'marketGroups':
          data.marketGroups.set(n(raw.marketGroupID), { id: n(raw.marketGroupID), name: en(raw.name), parentGroupId: n(raw.parentGroupID) });
          break;
        case 'metaGroups':
          data.metaGroups.set(n(raw.metaGroupID), { id: n(raw.metaGroupID), name: en(raw.name) });
          break;
        case 'types': {
          const item = typeRecord(raw, data.groups);
          data.types.set(item.id, item);
          break;
        }
        case 'dogmaAttributes':
          data.attributes.set(n(raw.attributeID), {
            id: n(raw.attributeID), name: s(raw.name), displayName: en(raw.displayName),
            defaultValue: n(raw.defaultValue), highIsGood: b(raw.highIsGood), stackable: b(raw.stackable),
            published: b(raw.published), unitId: n(raw.unitID), minAttributeId: n(raw.minAttributeID),
            maxAttributeId: n(raw.maxAttributeID), categoryId: n(raw.attributeCategoryID), iconId: n(raw.iconID),
            tooltipTitle: en(raw.tooltipTitle), tooltipDescription: en(raw.tooltipDescription),
          });
          break;
        case 'dogmaUnits':
          data.units.set(n(raw.unitID), { id: n(raw.unitID), name: s(raw.name), displayName: en(raw.displayName) });
          break;
        case 'dogmaAttributeCategories':
          data.attributeCategories.set(n(raw.categoryID), { id: n(raw.categoryID), name: s(raw.name) });
          break;
        case 'dogmaEffects':
          data.effects.set(n(raw.effectID), effect(raw));
          break;
        case 'dbuffCollections':
          data.dbuffCollections.set(n(raw.dbuffCollectionID), dbuff(raw));
          break;
        case 'typeDogma': {
          if (onlyDogma && !onlyDogma.has(n(raw.typeID))) break;
          const item = data.types.get(n(raw.typeID));
          if (!item) break;
          item.attributes = arr(raw.dogmaAttributes).map((a) => ({ attributeId: n(a.attributeID), value: n(a.value) }));
          item.effects = arr(raw.dogmaEffects).map((e) => ({ effectId: n(e.effectID), isDefault: b(e.isDefault) }));
          break;
        }
        case 'fighterAbilities':
          data.fighterAbilities.set(n(raw.fighterAbilityID), { id: n(raw.fighterAbilityID), name: en(raw.displayName), effectId: 0 });
          break;
        case 'fighterAbilitiesByType': {
          if (onlyDogma && !onlyDogma.has(n(raw.typeID))) break;
          const item = data.types.get(n(raw.typeID));
          if (!item) break;
          for (let slot = 0; slot < 3; slot++) {
            const rawAbility = raw[`abilitySlot${slot}`];
            if (!rawAbility) continue;
            const ability = obj(rawAbility);
            const charges = obj(ability.charges);
            const entry: TypeFighterAbility = {
              slot, abilityId: n(ability.abilityID), cooldownSeconds: n(ability.cooldownSeconds),
              chargeCount: n(charges.chargeCount), rearmTimeSeconds: n(charges.rearmTimeSeconds),
            };
            item.abilities.push(entry);
          }
          break;
        }
        case 'dynamicItemAttributes':
          data.mutaplasmids.set(n(raw.typeID), {
            id: n(raw.typeID),
            attributes: arr(raw.attributeIDs).map((a) => ({ attributeId: n(a.attributeID), min: n(a.min), max: n(a.max) })),
            mappings: arr(raw.inputOutputMapping).map((m) => ({
              applicableTypeIds: (Array.isArray(m.applicableTypes) ? m.applicableTypes as number[] : []).slice().sort((x, y) => x - y),
              resultingTypeId: n(m.resultingType),
            })),
          });
          break;
        case 'typeBonus':
          data.typeBonuses.set(n(raw.typeID), {
            id: n(raw.typeID),
            skills: arr(raw.types).map((skill) => ({ skillTypeId: n(skill.typeID), bonuses: bonusList(skill.bonuses) })),
            roleBonuses: bonusList(raw.roleBonuses),
            miscBonuses: bonusList(raw.miscBonuses),
          });
          break;
      }
    });
  }
  for (const item of data.types.values()) item.categoryId = data.groups.get(item.groupId)?.categoryId ?? 0;
  return data;
}

/** A small preview SDE: only the types needed to draw a fit before the full index is ready. */
export async function fetchPreviewSde(release: Release, typeIds: number[]): Promise<SdeData> {
  const data: SdeData = {
    buildNumber: release.buildNumber, majorVersion: SDE_MAJOR_VERSION, releaseDate: release.releaseDate,
    types: new Map(), groups: new Map(), categories: new Map(), marketGroups: new Map(), metaGroups: new Map(),
    attributes: new Map(), units: new Map(), attributeCategories: new Map(), effects: new Map(),
    dbuffCollections: new Map(), mutaplasmids: new Map(), fighterAbilities: new Map(), typeBonuses: new Map(),
  };
  await Promise.all([
    lines(release.tables.groups.jsonl.url, (raw) => {
      data.groups.set(n(raw.groupID), { id: n(raw.groupID), name: en(raw.name), categoryId: n(raw.categoryID), published: b(raw.published) });
    }),
    lines(release.tables.categories.jsonl.url, (raw) => {
      data.categories.set(n(raw.categoryID), { id: n(raw.categoryID), name: en(raw.name), published: b(raw.published) });
    }),
  ]);
  await eachLimited([...new Set(typeIds)], 8, async (id) => {
    const response = await fetchWithRetry(recordUrl(release, 'types', id));
    if (!response.ok) throw new Error(`SDE types/${id}: HTTP ${response.status}`);
    const raw = await response.json() as Json;
    data.types.set(id, typeRecord(raw, data.groups));
  });
  return data;
}

export async function fetchBaseSde(release: Release, onTable?: (name: string) => void): Promise<SdeData> {
  // load_sde() can only run once per page, so the engine needs every type's
  // dogma up front; the full typeDogma table is only ~1.3 MB compressed.
  return fetchSde(release, onTable);
}

function recordUrl(release: Release, table: string, id: number): string {
  const template = release.tables[table]?.record?.urlTemplate;
  return template ? template.replace('{key}', String(id)) : release.tables[table].jsonl.url.replace(/\.jsonl$/, `/${id}.json`);
}

/** Fetch only the type dogma needed for this fit; the index contains the other types. */
export async function fetchTypeDogma(data: SdeData, release: Release, ids: Set<number>): Promise<Set<number>> {
  const missing = new Set<number>();
  await eachLimited(ids, 8, async (id) => {
    const item = data.types.get(id);
    if (!item) { missing.add(id); return; }
    const response = await fetchWithRetry(recordUrl(release, 'typeDogma', id));
    if (response.status === 404) { item.attributes = []; item.effects = []; missing.add(id); return; }
    if (!response.ok) throw new Error(`SDE typeDogma/${id}: HTTP ${response.status}`);
    const raw = await response.json() as Json;
    item.attributes = arr(raw.dogmaAttributes).map((a) => ({ attributeId: n(a.attributeID), value: n(a.value) }));
    item.effects = arr(raw.dogmaEffects).map((e) => ({ effectId: n(e.effectID), isDefault: b(e.isDefault) }));
    if (item.categoryId !== 9) return;
    try {
      const abilities = await getJson(recordUrl(release, 'fighterAbilitiesByType', id)) as Json;
      for (let slot = 0; slot < 3; slot++) {
        const rawAbility = abilities[`abilitySlot${slot}`];
        if (!rawAbility) continue;
        const ability = obj(rawAbility);
        const charges = obj(ability.charges);
        item.abilities.push({ slot, abilityId: n(ability.abilityID), cooldownSeconds: n(ability.cooldownSeconds),
          chargeCount: n(charges.chargeCount), rearmTimeSeconds: n(charges.rearmTimeSeconds) });
      }
    } catch { /* Fighter has no ability slot in this release. */ }
  });
  return missing;
}

function bonusList(value: unknown): TypeBonus[] {
  return arr(value).map((raw) => ({
    bonus: nullable(raw.bonus), text: en(raw.bonusText), unitId: n(raw.unitID), importance: n(raw.importance),
  }));
}
