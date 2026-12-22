import { useEffect, useState } from 'react';
import wasmUrl from '@eveshipfit/dogma-engine/esf_dogma_engine_bg.wasm?url';
import imagesUrl from '@eveshipfit/images/dist/images.dat?url';
import { createEngine } from '@eveshipfit/fitting';
import { EveImages } from '../sde/images';
import { loadSdeFiles } from '../sde';
import { Sde, Texts } from '@eveshipfit/sde-loader';
import { EveShipFitProvider, ImagesProvider, TextsProvider } from '@eveshipfit/react-hooks';
import { FittingWheel, ShipStatistics, Wheel, WheelHull, WheelRackMarker, WheelSlot, slotAngle } from '@eveshipfit/ui-ingame';
import type { WheelRack } from '@eveshipfit/ui-ingame';
import '@eveshipfit/ui-ingame/theme.css';
import { fetchEsi } from '../api';

type Runtime = {
  engine: Awaited<ReturnType<typeof createEngine>>;
  images: EveImages;
  texts: Texts;
  missing: Set<number>;
};

let runtime: Promise<Runtime> | null = null;
let imagesPromise: Promise<EveImages> | null = null;

function loadImages(): Promise<EveImages> {
  imagesPromise ??= fetch(imagesUrl)
    .then(async (response) => new Uint8Array(await response.arrayBuffer()))
    .then((imageIndex) => new EveImages(imageIndex, { baseUrl: '/esf-images/' }));
  return imagesPromise;
}

// One engine per page: the wasm Sde can only be loaded once. Reuse it for
// every kill; the FitStore is what changes.
function loadRuntime(): Promise<Runtime> {
  if (runtime) return runtime;
  runtime = Promise.all([loadSdeFiles(), loadImages()]).then(async ([files, images]) => ({
    engine: await createEngine(new Sde(files.sde), { wasm: wasmUrl }),
    images,
    texts: new Texts(files.texts),
    missing: files.missing,
  }));
  const promise = runtime;
  promise.catch(() => { runtime = null; });
  return promise;
}

function loadPreviewRuntime(): Promise<Runtime> {
  // createEngine() is a page-wide singleton: use the same Sde for both stages.
  return loadRuntime();
}

type EsiItem = Record<string, unknown>;

function victimOf(esi: Record<string, unknown>): Record<string, unknown> {
  return typeof esi.victim === 'object' && esi.victim !== null ? esi.victim as Record<string, unknown> : {};
}

/** Killmail ESI keeps the lost items under `victim.items`; containers nest more under `items`. */
function itemList(value: unknown): EsiItem[] {
  return Array.isArray(value) ? value.filter((item): item is EsiItem => typeof item === 'object' && item !== null) : [];
}

function withoutUnknownItems(esi: Record<string, unknown>, missing: Set<number>): Record<string, unknown> {
  const victim = victimOf(esi);
  if (!missing.size || !Array.isArray(victim.items)) return esi;
  const keep = (items: EsiItem[]): EsiItem[] => items
    .filter((item) => typeof item.item_type_id !== 'number' || !missing.has(item.item_type_id))
    .map((item) => Array.isArray(item.items) ? { ...item, items: keep(itemList(item.items)) } : item);
  return { ...esi, victim: { ...victim, items: keep(itemList(victim.items)) } };
}

/** Racks a killmail item flag can sit in, and their first and last flag. */
const RACK_FLAGS: Array<{ rack: WheelRack; first: number; size: number }> = [
  { rack: 'low', first: 11, size: 8 },
  { rack: 'high', first: 19, size: 8 },
  { rack: 'medium', first: 27, size: 8 },
  { rack: 'rig', first: 92, size: 3 },
  { rack: 'subsystem', first: 125, size: 4 },
];

/** The fitting wheel itself needs no SDE; stats are added when the engine is ready. */
function FitPreview({ esi }: { esi: Record<string, unknown> }) {
  const [images, setImages] = useState<EveImages | null>(null);
  const victim = victimOf(esi);
  const shipId = typeof victim.ship_type_id === 'number' ? victim.ship_type_id : 0;
  useEffect(() => {
    let cancelled = false;
    loadImages().then((loaded) => { if (!cancelled) setImages(loaded); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);
  if (!images) return <div className="kill-fit-panel kill-fit-status">Loading fitting…</div>;

  const slots: Array<{ rack: WheelRack; index: number; typeId: number }> = [];
  for (const item of itemList(victim.items)) {
    const typeId = item.item_type_id;
    const flag = item.flag;
    if (typeof typeId !== 'number' || typeof flag !== 'number') continue;
    const rack = RACK_FLAGS.find((entry) => flag >= entry.first && flag < entry.first + entry.size);
    if (rack) slots.push({ rack: rack.rack, index: flag - rack.first, typeId });
  }
  return (
    <div className="kill-fit-panel">
      <div className="kill-fit-preview">
        <ImagesProvider images={images}>
          <Wheel label="Fitting" hideScales>
            {shipId > 0 && <WheelHull typeId={shipId} />}
            {(['high', 'medium', 'low'] as const).map((rack) => <WheelRackMarker key={rack} rack={rack} />)}
            {slots.map((slot) => (
              <WheelSlot key={`${slot.rack}-${slot.index}`} rack={slot.rack} angle={slotAngle(slot.rack, slot.index)}
                typeId={slot.typeId} state="online" actions={false} label={`Module ${slot.typeId}`} />
            ))}
          </Wheel>
        </ImagesProvider>
        <div className="kill-fit-stats-loading">Loading statistics…</div>
      </div>
    </div>
  );
}

export default function FitPanel({ killId }: { killId: string }) {
  const [esi, setEsi] = useState<Record<string, unknown> | null>(null);
  const [state, setState] = useState<{ runtime: Runtime; fit: ReturnType<Runtime['engine']['createFit']>; full: boolean } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setEsi(null);
    setState(null);
    setError('');
    fetchEsi(killId)
      .then(async (response) => {
        const esi = response as Record<string, unknown>;
        if (cancelled) return;
        setEsi(esi);
        let fullShown = false;
        loadPreviewRuntime().then((rt) => {
          if (!cancelled && !fullShown) {
            const fit = rt.engine.createFit(rt.engine.loadText(JSON.stringify(withoutUnknownItems(esi, rt.missing))));
            setState({ runtime: rt, fit, full: false });
          }
        }).catch(() => { /* The full engine may still succeed. */ });
        loadRuntime().then((rt) => {
          setTimeout(() => {
            if (!cancelled) {
              fullShown = true;
              const fit = rt.engine.createFit(rt.engine.loadText(JSON.stringify(withoutUnknownItems(esi, rt.missing))));
              setState({ runtime: rt, fit, full: true });
            }
          }, 0);
        }).catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Fit unavailable'); });
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Fit unavailable'); });
    return () => { cancelled = true; };
  }, [killId]);

  if (error) return <div className="kill-fit-panel kill-fit-status">{error}</div>;
  if (!state) return esi ? <FitPreview esi={esi} /> : <div className="kill-fit-panel kill-fit-status">Loading fit…</div>;
  const { runtime: rt, fit } = state;
  return (
    <div className="kill-fit-panel">
      <ImagesProvider images={rt.images}>
        <TextsProvider texts={rt.texts}>
          <EveShipFitProvider key={killId} engine={rt.engine} fit={fit}>
            <FittingWheel readOnly hideStats={!state.full} />
            {state.full ? <ShipStatistics /> : <div className="kill-fit-stats-loading">Loading statistics…</div>}
          </EveShipFitProvider>
        </TextsProvider>
      </ImagesProvider>
    </div>
  );
}
