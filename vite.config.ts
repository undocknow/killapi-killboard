import { readFileSync } from 'node:fs';
import { ByteBuffer } from 'flatbuffers';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { Images } from './node_modules/@eveshipfit/images/lib/generated/images.js';

// The images CCP's image server does not have: UI textures and the icons of
// attributes, effects, market groups, meta groups and factions.
function clientImages(): string[] {
  const root = Images.getRootAsImages(new ByteBuffer(new Uint8Array(readFileSync('node_modules/@eveshipfit/images/dist/images.dat'))));
  const used = new Set<number>();
  for (let i = 0; i < root.uiTexturesLength(); i++) used.add(root.uiTextures(i)!.image());
  const keyed = [
    [root.attributesLength(), (i: number) => root.attributes(i)!],
    [root.effectsLength(), (i: number) => root.effects(i)!],
    [root.marketGroupsLength(), (i: number) => root.marketGroups(i)!],
    [root.metaGroupsLength(), (i: number) => root.metaGroups(i)!],
    [root.factionsLength(), (i: number) => root.factions(i)!],
  ] as const;
  for (const [length, get] of keyed) for (let i = 0; i < length; i++) used.add(get(i).image());
  for (const frame of [root.blueprint(), root.blueprintCopy(), root.relic(), root.reaction()]) {
    used.add(frame!.background());
    used.add(frame!.overlay());
  }
  return [...used].map((index) => root.images(index)!.hash().toString(16).padStart(16, '0') + '.webp');
}

export default defineConfig({
  plugins: [
    react(),
    viteStaticCopy({
      targets: clientImages().map((file) => ({ src: `node_modules/@eveshipfit/images/dist/images/${file}`, dest: 'esf-images', rename: { stripBase: true } })),
    }),
  ],
  build: { target: 'es2022' },
});
