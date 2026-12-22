// Port of EVEShipFit/sde-patched internal/patch (MIT): applies the YAML patches
// to the CCP data, so the fit engine finds the derived attributes it needs.
import { load } from 'js-yaml';
import type { DogmaAttribute, DogmaEffect, Modifier, SdeData, SdeType } from './model';

export interface PatchSources {
  ids: string;
  selectors: string;
  effects: string;
  units: string;
  abilities: string;
  /** Attribute patches by file path; the file name is the attribute name. */
  attributes: Record<string, string>;
}

type Select = { link(ctx: Context, at: string): void; matches(item: SdeType): boolean };

const effectCategories: Record<string, number> = {
  passive: 0, active: 1, target: 2, area: 3, online: 4, overload: 5, dungeon: 6, system: 7,
};
const modifierDomains: Record<string, number> = {
  itemID: 0, shipID: 1, charID: 2, otherID: 3, structureID: 4, target: 5, targetID: 6,
};
const modifierFuncs: Record<string, number> = {
  itemModifier: 0, locationGroupModifier: 1, locationModifier: 2, locationRequiredSkillModifier: 3,
  ownerRequiredSkillModifier: 4, effectStopper: 5,
};
const operations: Record<string, number> = {
  from: -1, mulFirst: 0, divFirst: 1, add: 2, sub: 3, mul: 4, div: 5, percent: 6, assign: 7,
};

// ---- Expressions -------------------------------------------------------

interface Token { kind: 'end' | 'word' | 'string' | 'open' | 'close' | 'comma'; text: string; pos: number }

function lex(text: string): Token[] {
  const tokens: Token[] = [];
  for (let i = 0; i < text.length;) {
    const start = i;
    const c = text[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '(') { tokens.push({ kind: 'open', text: c, pos: start }); i++; continue; }
    if (c === ')') { tokens.push({ kind: 'close', text: c, pos: start }); i++; continue; }
    if (c === ',') { tokens.push({ kind: 'comma', text: c, pos: start }); i++; continue; }
    if (c === '"') {
      i++;
      let value = '';
      while (i < text.length && text[i] !== '"') {
        if (text[i] === '\\' && i + 1 < text.length) i++;
        value += text[i++];
      }
      if (i === text.length) throw new Error(`unterminated string at position ${start + 1}`);
      i++;
      tokens.push({ kind: 'string', text: value, pos: start });
      continue;
    }
    if (/[\p{L}\p{N}_]/u.test(c)) {
      while (i < text.length && /[\p{L}\p{N}_]/u.test(text[i])) i++;
      tokens.push({ kind: 'word', text: text.slice(start, i), pos: start });
      continue;
    }
    throw new Error(`unexpected character ${c} at position ${start + 1}`);
  }
  tokens.push({ kind: 'end', text: 'end of expression', pos: text.length });
  return tokens;
}

type CallKind = 'category' | 'group' | 'name' | 'attribute' | 'effect' | 'published';
const callKinds = new Set<string>(['category', 'group', 'name', 'attribute', 'effect', 'published']);
// Attributes the SDE keeps on the type itself rather than in its dogma.
const fieldAttributes: Array<[number, keyof SdeType]> = [[4, 'mass'], [38, 'capacity'], [161, 'volume'], [162, 'radius']];

function call(kind: CallKind, args: string[]): Select {
  let ids = new Set<number>();
  return {
    link(ctx, at) {
      ids = new Set();
      for (const name of args) {
        if (kind === 'category') {
          const entry = ctx.categoryByName.get(name);
          if (!entry) ctx.error(at, `no category named "${name}"`); else ids.add(entry.id);
        } else if (kind === 'group') {
          const entries = ctx.groupsByName.get(name) ?? [];
          if (!entries.length) ctx.error(at, `no group named "${name}"`);
          for (const entry of entries) ids.add(entry.id);
        } else if (kind === 'name') {
          const entries = ctx.typesByName.get(name) ?? [];
          if (!entries.length) ctx.error(at, `no type named "${name}"`);
          for (const entry of entries) ids.add(entry.id);
        } else if (kind === 'attribute') {
          const entry = ctx.attributeByName.get(name);
          if (!entry) ctx.error(at, `no dogma attribute named "${name}"`); else ids.add(entry.id);
        } else if (kind === 'effect') {
          const entry = ctx.effectByName.get(name);
          if (!entry) ctx.error(at, `no dogma effect named "${name}"`); else ids.add(entry.id);
        }
      }
    },
    matches(item) {
      switch (kind) {
        case 'category': return ids.has(item.categoryId);
        case 'group': return ids.has(item.groupId);
        case 'name': return ids.has(item.id);
        case 'published': return item.published;
        case 'attribute':
          return item.attributes.some((a) => ids.has(a.attributeId))
            || fieldAttributes.some(([id, key]) => item[key] !== undefined && ids.has(id));
        default:
          return item.effects.some((e) => ids.has(e.effectId));
      }
    },
  };
}

interface NamedSelector { at: string; name: string; match: Select; state: 'unlinked' | 'linking' | 'linked' }

function parse(text: string): Select {
  const tokens = lex(text);
  if (tokens.length === 1) throw new Error('expression is empty');
  let at = 0;
  const peek = () => tokens[at];
  const next = () => tokens[at++];
  const keyword = (word: string) => {
    if (peek().kind === 'word' && peek().text === word) { at++; return true; }
    return false;
  };
  function sequence(word: string, term: () => Select): Select[] {
    const terms = [term()];
    while (keyword(word)) terms.push(term());
    return terms;
  }
  function parseOr(): Select {
    const terms = sequence('or', parseAnd);
    if (terms.length === 1) return terms[0];
    return {
      link: (ctx, src) => terms.forEach((t) => t.link(ctx, src)),
      matches: (item) => terms.some((t) => t.matches(item)),
    };
  }
  function parseAnd(): Select {
    const terms = sequence('and', parseUnary);
    if (terms.length === 1) return terms[0];
    return {
      link: (ctx, src) => terms.forEach((t) => t.link(ctx, src)),
      matches: (item) => terms.every((t) => t.matches(item)),
    };
  }
  function parseUnary(): Select {
    if (keyword('not')) {
      const inner = parseUnary();
      return { link: (ctx, src) => inner.link(ctx, src), matches: (item) => !inner.matches(item) };
    }
    return parsePrimary();
  }
  function parsePrimary(): Select {
    const t = next();
    if (t.kind === 'open') {
      const inner = parseOr();
      const close = next();
      if (close.kind !== 'close') throw new Error(`want ")" at position ${close.pos + 1}, got ${close.text}`);
      return inner;
    }
    if (t.kind !== 'word') throw new Error(`want a condition at position ${t.pos + 1}, got ${t.text}`);
    if (t.text === 'and' || t.text === 'or' || t.text === 'not') throw new Error(`unexpected "${t.text}" at position ${t.pos + 1}`);
    if (peek().kind !== 'open') return ref(t.text);
    next();
    const args: string[] = [];
    while (peek().kind !== 'close') {
      const arg = next();
      if (arg.kind !== 'string') throw new Error(`want a quoted name at position ${arg.pos + 1}, got ${arg.text}`);
      if (peek().kind === 'end') throw new Error(`missing ")" at position ${peek().pos + 1}`);
      args.push(arg.text);
      if (peek().kind === 'comma') next();
      else if (peek().kind !== 'close') throw new Error(`want "," or ")" at position ${peek().pos + 1}`);
    }
    next();
    if (!callKinds.has(t.text)) throw new Error(`unknown function "${t.text}" at position ${t.pos + 1}`);
    if (t.text === 'published' ? args.length !== 0 : args.length === 0) throw new Error(`bad arguments to ${t.text}()`);
    return call(t.text as CallKind, args);
  }
  const tree = parseOr();
  if (peek().kind !== 'end') throw new Error(`unexpected ${peek().text} at position ${peek().pos + 1}`);
  return tree;
}

function ref(name: string): Select {
  let target: NamedSelector | undefined;
  return {
    link(ctx, at) {
      target = ctx.selectorByName.get(name);
      if (!target) { ctx.error(at, `no selector named "${name}"`); return; }
      ctx.linkSelector(target);
    },
    matches: (item) => target !== undefined && target.match.matches(item),
  };
}

// ---- Spec --------------------------------------------------------------

interface Definition {
  displayName?: string; tooltipTitle?: string; tooltipDescription?: string; category?: string; unit?: string;
  default?: number; highIsGood?: boolean; stackable?: boolean; published?: boolean; min?: string; max?: string;
}
interface RuleRaw { [key: string]: string | undefined }
interface EffectRaw {
  name?: string; on: string; displayName?: string; category: string; asDefault?: boolean; published?: boolean;
  electronicChance?: boolean; isAssistance?: boolean; isOffensive?: boolean; isWarpSafe?: boolean;
  propulsionChance?: boolean; rangeChance?: boolean; dischargeAttribute?: string; durationAttribute?: string;
  falloffAttribute?: string; fittingUsageChanceAttribute?: string; rangeAttribute?: string;
  resistanceAttribute?: string; trackingSpeedAttribute?: string; rules?: RuleRaw[];
}
interface AttributeFile { new?: Definition; change?: Definition; effects?: EffectRaw[]; addTo?: Array<{ effect: string; rules: RuleRaw[] }> }
interface ChangeRaw { effect: string; category?: string; default?: boolean }
interface ActionRaw { removeEffect?: string; setAttribute?: string; value?: number; on: string }

interface EffectSpec { at: string; attribute: string; raw: EffectRaw; on: Select }
interface AttributeSpec { at: string; name: string; file: AttributeFile }

class Context {
  errors: string[] = [];
  attributeByName = new Map<string, DogmaAttribute>();
  dogmaCategoryByName = new Map<string, number>();
  dogmaUnitByName = new Map<string, number>();
  effectByName = new Map<string, DogmaEffect>();
  categoryByName = new Map<string, { id: number }>();
  groupsByName = new Map<string, Array<{ id: number }>>();
  typesByName = new Map<string, SdeType[]>();
  selectorByName = new Map<string, NamedSelector>();
  sortedTypes: SdeType[] = [];

  constructor(readonly data: SdeData, readonly partial = false) {}

  error(at: string, message: string): void { this.errors.push(`${at}: ${message}`); }

  linkSelector(selector: NamedSelector): void {
    if (selector.state === 'linked') return;
    if (selector.state === 'linking') {
      this.error(selector.at, `selector "${selector.name}" refers back to itself`);
      selector.state = 'linked';
      return;
    }
    selector.state = 'linking';
    selector.match.link(this, selector.at);
    selector.state = 'linked';
  }

  attributeId(at: string, name: string | undefined): number {
    if (!name) return 0;
    const entry = this.attributeByName.get(name);
    if (!entry) { this.error(at, `no dogma attribute named "${name}"`); return 0; }
    return entry.id;
  }

  unitId(at: string, name: string): number {
    const id = this.dogmaUnitByName.get(name);
    if (id === undefined) { this.error(at, `no dogma unit named "${name}"`); return 0; }
    return id;
  }

  categoryId(at: string, name: string): number {
    const id = this.dogmaCategoryByName.get(name);
    if (id === undefined) { this.error(at, `no dogma attribute category named "${name}"`); return 0; }
    return id;
  }

  groupId(at: string, name: string | undefined): number {
    if (!name) return 0;
    const entries = this.groupsByName.get(name) ?? [];
    if (entries.length === 1) return entries[0].id;
    this.error(at, entries.length ? `group "${name}" is ambiguous` : `no group named "${name}"`);
    return 0;
  }

  skillId(at: string, name: string | undefined): number {
    if (!name) return 0;
    if (name === '*') return -1;
    const entries = this.typesByName.get(name) ?? [];
    if (entries.length === 1) return entries[0].id;
    this.error(at, entries.length ? `type "${name}" is ambiguous` : `no type named "${name}"`);
    return 0;
  }

  rules(at: string, writes: string, rules: RuleRaw[]): Modifier[] {
    const result: Modifier[] = [];
    for (const rule of rules) {
      const words = Object.keys(rule).filter((key) => key in operations);
      if (words.length !== 1) { this.error(at, `a rule needs exactly one of ${Object.keys(operations).join(', ')}`); continue; }
      const domain = modifierDomains[rule.domain ?? 'itemID'];
      const func = modifierFuncs[rule.func ?? 'itemModifier'];
      if (domain === undefined) { this.error(at, `unknown modifier domain "${rule.domain}"`); continue; }
      if (func === undefined) { this.error(at, `unknown modifier func "${rule.func}"`); continue; }
      result.push({
        domain, func, operation: operations[words[0]],
        modifiedAttributeId: this.attributeId(at, writes),
        modifyingAttributeId: this.attributeId(at, rule[words[0]]),
        groupId: this.groupId(at, rule.group),
        skillTypeId: this.skillId(at, rule.skill),
      });
    }
    return result;
  }

  matching(on: Select): SdeType[] { return this.sortedTypes.filter((item) => on.matches(item)); }
}

function byLine<T>(text: string, key: string, parseEach: (raw: Record<string, unknown>, line: number) => T): T[] {
  const doc = load(text) as Record<string, Array<Record<string, unknown>>> | undefined;
  return (doc?.[key] ?? []).map((raw, index) => parseEach(raw, index + 1));
}

/** Apply every patch to the data, in place. Throws if a patch cannot be applied. */
export function applyPatch(data: SdeData, sources: PatchSources, partial = false): void {
  const ctx = new Context(data, partial);
  const ids = load(sources.ids) as { attributes: Record<string, number>; effects: Record<string, number>; units: Record<string, number> };

  // Index.
  for (const entry of data.attributes.values()) ctx.attributeByName.set(entry.name, entry);
  for (const entry of data.attributeCategories.values()) ctx.dogmaCategoryByName.set(entry.name, entry.id);
  for (const entry of data.units.values()) ctx.dogmaUnitByName.set(entry.name, entry.id);
  for (const entry of data.effects.values()) ctx.effectByName.set(entry.name, entry);
  for (const entry of data.categories.values()) ctx.categoryByName.set(entry.name, entry);
  for (const entry of data.groups.values()) ctx.groupsByName.set(entry.name, [...(ctx.groupsByName.get(entry.name) ?? []), entry]);
  for (const entry of data.types.values()) ctx.typesByName.set(entry.name, [...(ctx.typesByName.get(entry.name) ?? []), entry]);
  ctx.sortedTypes = [...data.types.values()].sort((a, b) => a.id - b.id);

  // Read the files. Attribute files go by name, everything else by line.
  const units = byLine(sources.units, 'units', (raw, line) => ({ at: `units.yaml:${line}`, ...raw as { name: string; displayName: string } }));
  const selectors: NamedSelector[] = byLine(sources.selectors, 'selectors', (raw, line) => {
    const at = `selectors.yaml:${line}`;
    const name = String(raw.name);
    try {
      return { at, name, match: parse(String(raw.match)), state: 'unlinked' as const };
    } catch (error) {
      throw new Error(`${at}: ${(error as Error).message}`);
    }
  });
  for (const selector of selectors) {
    if (ctx.selectorByName.has(selector.name)) ctx.error(selector.at, `there is already a selector named "${selector.name}"`);
    ctx.selectorByName.set(selector.name, selector);
  }
  const changes = byLine(sources.effects, 'changes', (raw, line) => ({ at: `effects.yaml:changes ${line}`, ...raw as unknown as ChangeRaw }));
  const actions = byLine(sources.effects, 'actions', (raw, line) => ({
    at: `effects.yaml:actions ${line}`, raw: raw as unknown as ActionRaw, on: parse(String((raw as unknown as ActionRaw).on)),
  }));
  const abilities = byLine(sources.abilities, 'abilities', (raw, line) => ({ at: `fighterAbilities.yaml:${line}`, ...raw as { ability: number; effect: string } }));

  const attributes: AttributeSpec[] = Object.keys(sources.attributes)
    .sort()
    .map((path) => {
      const name = path.replace(/^.*\//, '').replace(/\.yaml$/, '');
      return { at: `attributes/${name}.yaml`, name, file: (load(sources.attributes[path]) ?? {}) as AttributeFile };
    });
  const effects: EffectSpec[] = [];
  for (const attribute of attributes) {
    for (const raw of attribute.file.effects ?? []) {
      let on: Select;
      try { on = parse(raw.on); } catch (error) { throw new Error(`${attribute.at}: ${(error as Error).message}`); }
      if ((attribute.file.effects?.length ?? 0) > 1 && !raw.name) ctx.error(attribute.at, `"${attribute.name}" declares several effects, each needs a name`);
      effects.push({ at: attribute.at, attribute: attribute.name, raw, on });
    }
  }
  const effectName = (spec: EffectSpec) => spec.raw.name || spec.attribute;

  // create: units, attributes, effects.
  for (const unit of units) {
    if (ctx.dogmaUnitByName.has(unit.name)) { ctx.error(unit.at, `dogma unit "${unit.name}" already exists`); continue; }
    const id = ids.units[unit.name];
    if (id === undefined) { ctx.error(unit.at, `unit "${unit.name}" has no ID`); continue; }
    if (data.units.has(id)) { ctx.error(unit.at, `dogma unit ID ${id} is already taken`); continue; }
    data.units.set(id, { id, name: unit.name, displayName: unit.displayName });
    ctx.dogmaUnitByName.set(unit.name, id);
  }
  for (const attribute of attributes) {
    const definition = attribute.file.new;
    if (!definition) {
      if (!ctx.attributeByName.has(attribute.name)) ctx.error(attribute.at, `no dogma attribute named "${attribute.name}"; say "new:" to add one`);
      continue;
    }
    if (ctx.attributeByName.has(attribute.name)) { ctx.error(attribute.at, `dogma attribute "${attribute.name}" already exists`); continue; }
    const id = ids.attributes[attribute.name];
    if (id === undefined) { ctx.error(attribute.at, `attribute "${attribute.name}" has no ID`); continue; }
    if (data.attributes.has(id)) { ctx.error(attribute.at, `dogma attribute ID ${id} is already taken`); continue; }
    const entry: DogmaAttribute = {
      id, name: attribute.name, displayName: definition.displayName ?? '', defaultValue: definition.default ?? 0,
      highIsGood: definition.highIsGood === true, stackable: definition.stackable !== false,
      published: definition.published !== false, unitId: 0, minAttributeId: 0, maxAttributeId: 0, categoryId: 0, iconId: 0,
      tooltipTitle: definition.tooltipTitle || definition.displayName || '', tooltipDescription: definition.tooltipDescription ?? '',
    };
    if (definition.category) entry.categoryId = ctx.categoryId(attribute.at, definition.category);
    if (definition.unit) entry.unitId = ctx.unitId(attribute.at, definition.unit);
    data.attributes.set(id, entry);
    ctx.attributeByName.set(attribute.name, entry);
  }
  for (const spec of effects) {
    const name = effectName(spec);
    if (ctx.effectByName.has(name)) { ctx.error(spec.at, `dogma effect "${name}" already exists; use "addTo"`); continue; }
    const category = effectCategories[spec.raw.category];
    if (category === undefined) { ctx.error(spec.at, `unknown effect category "${spec.raw.category}"`); continue; }
    const id = ids.effects[name];
    if (id === undefined) { ctx.error(spec.at, `effect "${name}" has no ID`); continue; }
    if (data.effects.has(id)) { ctx.error(spec.at, `dogma effect ID ${id} is already taken`); continue; }
    const entry: DogmaEffect = {
      id, name, displayName: spec.raw.displayName ?? '', category, published: spec.raw.published === true,
      electronicChance: spec.raw.electronicChance === true, isAssistance: spec.raw.isAssistance === true,
      isOffensive: spec.raw.isOffensive === true, isWarpSafe: spec.raw.isWarpSafe !== false,
      propulsionChance: spec.raw.propulsionChance === true, rangeChance: spec.raw.rangeChance === true,
      disallowAutoRepeat: false, dischargeAttributeId: 0, durationAttributeId: 0, falloffAttributeId: 0,
      fittingUsageChanceAttributeId: 0, rangeAttributeId: 0, resistanceAttributeId: 0, trackingSpeedAttributeId: 0,
      modifiers: [], iconId: 0,
    };
    data.effects.set(id, entry);
    ctx.effectByName.set(name, entry);
  }

  // clamp: floor and cap attributes.
  for (const attribute of attributes) {
    const entry = ctx.attributeByName.get(attribute.name);
    if (!entry) continue;
    for (const definition of [attribute.file.new, attribute.file.change]) {
      if (!definition) continue;
      if (definition.min) entry.minAttributeId = ctx.attributeId(attribute.at, definition.min);
      if (definition.max) entry.maxAttributeId = ctx.attributeId(attribute.at, definition.max);
    }
  }

  // fillRules.
  for (const spec of effects) {
    const entry = ctx.effectByName.get(effectName(spec));
    if (!entry) continue;
    entry.dischargeAttributeId = ctx.attributeId(spec.at, spec.raw.dischargeAttribute);
    entry.durationAttributeId = ctx.attributeId(spec.at, spec.raw.durationAttribute);
    entry.falloffAttributeId = ctx.attributeId(spec.at, spec.raw.falloffAttribute);
    entry.fittingUsageChanceAttributeId = ctx.attributeId(spec.at, spec.raw.fittingUsageChanceAttribute);
    entry.rangeAttributeId = ctx.attributeId(spec.at, spec.raw.rangeAttribute);
    entry.resistanceAttributeId = ctx.attributeId(spec.at, spec.raw.resistanceAttribute);
    entry.trackingSpeedAttributeId = ctx.attributeId(spec.at, spec.raw.trackingSpeedAttribute);
    entry.modifiers.push(...ctx.rules(spec.at, spec.attribute, spec.raw.rules ?? []));
  }

  // link.
  for (const selector of selectors) ctx.linkSelector(selector);
  for (const spec of effects) spec.on.link(ctx, spec.at);
  for (const action of actions) action.on.link(ctx, action.at);
  if (ctx.errors.length) throw new Error(ctx.errors.join('\n'));

  for (const change of changes) {
    const entry = ctx.effectByName.get(change.effect);
    if (!entry) { ctx.error(change.at, `no dogma effect named "${change.effect}"`); continue; }
    if (change.category !== undefined) {
      const category = effectCategories[change.category];
      if (category === undefined) ctx.error(change.at, `unknown effect category "${change.category}"`); else entry.category = category;
    }
    if (change.default !== undefined) {
      for (const item of ctx.sortedTypes) for (const has of item.effects) if (has.effectId === entry.id) has.isDefault = change.default;
    }
  }
  for (const link of abilities) {
    const ability = data.fighterAbilities.get(link.ability);
    const entry = ctx.effectByName.get(link.effect);
    if (!ability) ctx.error(link.at, `no fighter ability with ID ${link.ability}`);
    else if (!entry) ctx.error(link.at, `no dogma effect named "${link.effect}"`);
    else ability.effectId = entry.id;
  }
  for (const item of ctx.sortedTypes) {
    for (const used of item.abilities) {
      const ability = data.fighterAbilities.get(used.abilityId);
      if (!ability || !item.effects.some((e) => e.effectId === ability.effectId)) {
        ctx.error('fighterAbilities.yaml', `fighter ability ${used.abilityId} of "${item.name}" is none of its effects`);
      }
    }
  }
  for (const attribute of attributes) {
    const edit = attribute.file.change;
    if (!edit) continue;
    const entry = ctx.attributeByName.get(attribute.name);
    if (!entry) { ctx.error(attribute.at, `no dogma attribute named "${attribute.name}"`); continue; }
    if (edit.default !== undefined) entry.defaultValue = edit.default;
    if (edit.highIsGood !== undefined) entry.highIsGood = edit.highIsGood;
    if (edit.stackable !== undefined) entry.stackable = edit.stackable;
    if (edit.displayName) entry.displayName = edit.displayName;
    if (edit.tooltipTitle) entry.tooltipTitle = edit.tooltipTitle;
    if (edit.tooltipDescription) entry.tooltipDescription = edit.tooltipDescription;
    if (edit.unit) entry.unitId = ctx.unitId(attribute.at, edit.unit);
    if (edit.category) entry.categoryId = ctx.categoryId(attribute.at, edit.category);
  }
  for (const attribute of attributes) {
    for (const added of attribute.file.addTo ?? []) {
      const entry = ctx.effectByName.get(added.effect);
      if (!entry) { ctx.error(attribute.at, `no dogma effect named "${added.effect}"`); continue; }
      entry.modifiers.push(...ctx.rules(attribute.at, attribute.name, added.rules));
    }
  }
  for (const spec of effects) {
    const matched = ctx.matching(spec.on);
    const name = effectName(spec);
    const entry = ctx.effectByName.get(name);
    if (!matched.length) { if (!partial) ctx.error(spec.at, `effect "${name}" matches no types`); continue; }
    if (!entry) continue;
    for (const item of matched) {
      if (item.effects.some((e) => e.effectId === entry.id)) { ctx.error(spec.at, `type "${item.name}" already has effect "${name}"`); break; }
      item.effects.push({ effectId: entry.id, isDefault: spec.raw.asDefault === true });
    }
  }
  for (const action of actions) {
    const matched = ctx.matching(action.on);
    if (!matched.length) { if (!partial) ctx.error(action.at, 'matches no types'); continue; }
    const { removeEffect, setAttribute } = action.raw;
    if (removeEffect) {
      const entry = ctx.effectByName.get(removeEffect);
      if (!entry) { ctx.error(action.at, `no dogma effect named "${removeEffect}"`); continue; }
      for (const item of matched) {
        const kept = item.effects.filter((e) => e.effectId !== entry.id);
        if (kept.length === item.effects.length) { ctx.error(action.at, `type "${item.name}" does not have effect "${removeEffect}"`); break; }
        item.effects = kept;
      }
    } else if (setAttribute) {
      const entry = ctx.attributeByName.get(setAttribute);
      if (!entry) { ctx.error(action.at, `no dogma attribute named "${setAttribute}"`); continue; }
      for (const item of matched) {
        const existing = item.attributes.find((a) => a.attributeId === entry.id);
        if (existing) existing.value = action.raw.value ?? 0;
        else item.attributes.push({ attributeId: entry.id, value: action.raw.value ?? 0 });
      }
    }
  }
  if (ctx.errors.length) throw new Error(ctx.errors.join('\n'));
}
