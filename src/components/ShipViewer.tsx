import { useEffect, useRef, useState } from 'react';
import type { Tny, TnyObject } from '@carbonenginejs/runtime/wrap';

// Built by scripts/ship-assets/build.mjs: every resource is served from this site.
const INDEX_URL = '/ship-index.json';
const BUNDLE_ROOT = '/ships/';
const RESOURCE_ROOT = '/ships/res/';
const SCENE_PATH = 'res:/dx9/scene/preview/generic.red';

type ShipIndex = {
  build: string;
  /** [file name, chunk count] */
  bundles: Array<[string, number]>;
  common: number[];
  hulls: Record<string, number[]>;
  types: Record<string, string>;
};

/** Resource path -> file body, filled from the bundles loaded so far. */
const resources = new Map<string, Uint8Array<ArrayBuffer>>();
const bundleLoads = new Map<number, Promise<void>>();
let indexPromise: Promise<ShipIndex> | null = null;
let canvas: HTMLCanvasElement | null = null;
let clientPromise: Promise<Tny> | null = null;
let currentShip: TnyObject | null = null;
let generation = 0;

function getIndex(): Promise<ShipIndex> {
  indexPromise ??= fetch(INDEX_URL).then((response) => {
    if (!response.ok) throw new Error(`${INDEX_URL}: HTTP ${response.status}`);
    return response.json() as Promise<ShipIndex>;
  });
  return indexPromise;
}

async function readBundle([name, chunks]: [string, number]): Promise<void> {
  const parts = await Promise.all(Array.from({ length: chunks }, async (_, chunk) => {
    const response = await fetch(`${BUNDLE_ROOT}${name}.${chunk}`);
    if (!response.ok) throw new Error(`${name}.${chunk}: HTTP ${response.status}`);
    return response.blob();
  }));
  const raw = new Uint8Array(await new Response(
    new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer());
  const headerLength = new DataView(raw.buffer).getUint32(4, true);
  const { entries } = JSON.parse(new TextDecoder().decode(raw.subarray(8, 8 + headerLength))) as {
    entries: Record<string, [number, number]>;
  };
  const dataStart = 8 + headerLength;
  for (const [path, [offset, size]] of Object.entries(entries)) {
    resources.set(path, raw.subarray(dataStart + offset, dataStart + offset + size));
  }
}

function loadBundles(index: ShipIndex, ids: number[]): Promise<unknown> {
  return Promise.all(ids.map((id) => {
    let load = bundleLoads.get(id);
    if (!load) {
      load = readBundle(index.bundles[id]);
      load.catch(() => bundleLoads.delete(id));
      bundleLoads.set(id, load);
    }
    return load;
  }));
}

/** The engine's fetch: resources come from the loaded bundles, never the network. */
async function bundleFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
  if (!url.pathname.startsWith(RESOURCE_ROOT)) return fetch(input, init);
  const body = resources.get(decodeURIComponent(url.pathname.slice(RESOURCE_ROOT.length)).toLowerCase());
  return body
    ? new Response(body, { status: 200, headers: { 'Content-Type': 'application/octet-stream' } })
    : new Response(null, { status: 404 });
}

function getClient(target: HTMLCanvasElement, index: ShipIndex): Promise<Tny> {
  clientPromise ??= (async () => {
    const [{ Tny }] = await Promise.all([
      import('@carbonenginejs/runtime/wrap'),
      loadBundles(index, index.common),
    ]);
    const client = new Tny();
    await client.Initialize({
      canvas: target,
      resources: { paths: { res: new URL(RESOURCE_ROOT, location.href).href }, fetch: bundleFetch },
      preference: ['webgl2'],
      scene: SCENE_PATH,
    });
    let previous = performance.now();
    let lastInteraction = 0;
    target.addEventListener('pointerdown', () => { lastInteraction = performance.now(); });
    target.addEventListener('wheel', () => { lastInteraction = performance.now(); }, { passive: true });
    client.SetRenderHandler((instance) => {
      const now = performance.now();
      const dt = Math.min(now - previous, 50) / 1000;
      previous = now;
      // Idle spin goes through the same orbit spring the user's drag uses,
      // and waits a moment after the last drag or zoom.
      if (client.controls._gesture) lastInteraction = now;
      else if (dt > 0 && now - lastInteraction > 3000) client.controls.Orbit(dt * 67, 0);
      instance.RenderScene();
    });
    return client;
  })();
  clientPromise.catch(() => { clientPromise = null; });
  return clientPromise;
}

/** CCP CarbonEngineJS ship viewer over the client resources bundled with this site. */
export default function ShipViewer({ shipId }: { shipId: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!canvas) canvas = document.createElement('canvas');
    const target = canvas;
    const current = ++generation;
    setReady(false);

    (async () => {
      const index = await getIndex();
      const dna = index.types[shipId];
      if (current !== generation) return;
      if (currentShip && clientPromise) {
        (await clientPromise).scene.RemoveObject(currentShip);
        currentShip = null;
      }
      // Ships without a SOF model keep the 2D render.
      if (!dna) return;
      target.setAttribute('aria-label', `3D ship ${shipId}`);
      host.append(target);
      const [client] = await Promise.all([getClient(target, index), loadBundles(index, index.hulls[dna])]);
      if (current !== generation) return;
      const ship = await client.scene.Fetch({ dna, awaitResources: true });
      if (current !== generation) {
        client.scene.RemoveObject(ship);
        return;
      }
      currentShip = ship;
      for (let i = 0; i < 80 && current === generation; i++) {
        if (client.Focus(ship)) {
          setReady(true);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    })().catch((reason: unknown) => {
      console.error('[ShipViewer]', reason);
    });

    return () => {
      if (target.parentNode === host) target.remove();
    };
  }, [shipId]);

  return (
    <div ref={hostRef} className="kill-hull-viewer" data-ready={ready || undefined}>
      <img src={`/ships/renders/${shipId}.jpg`} alt="" />
    </div>
  );
}
