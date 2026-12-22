import type { PatchSources } from './patch';

// YAML patch files bundled as raw text (EVEShipFit sde-patched, MIT).
const top = import.meta.glob('./patches/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const patchSources: PatchSources = {
  ids: top['./patches/ids.yaml'],
  selectors: top['./patches/selectors.yaml'],
  effects: top['./patches/effects.yaml'],
  units: top['./patches/units.yaml'],
  abilities: top['./patches/fighterAbilities.yaml'],
  attributes: import.meta.glob('./patches/attributes/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
};
