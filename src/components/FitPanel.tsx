import { useEffect, useMemo, useState } from 'react';
import wasmUrl from '@eveshipfit/dogma-engine/esf_dogma_engine_bg.wasm?url';
import imagesUrl from '@eveshipfit/images/dist/images.dat?url';
import { createEngine } from '@eveshipfit/fitting';
import { EveImages } from '../sde/images';
import { loadSdeFiles } from '../sde';
import { Sde, Texts } from '@eveshipfit/sde-loader';
import { EveShipFitProvider, ImagesProvider, TextsProvider } from '@eveshipfit/react-hooks';
import { ShipStatistics, Wheel, WheelHull, WheelRackMarker, WheelSlot, slotAngle } from '@eveshipfit/ui-ingame';
import type { SlotState, WheelRack } from '@eveshipfit/ui-ingame';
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

type SimItem = { slot?: { type?: string; index?: number }; state?: string };
type SimFit = { items: SimItem[] };

const slotKey = (rack: string, index: number) => `${rack}-${index}`;
const TOGGLEABLE = new Set<string>(['high', 'medium', 'low']);

/** What a click does: active -> online -> offline -> active, or online <-> offline for a module that cannot be active. */
function nextState(current: SlotState, activatable: boolean): SlotState {
  if (current === 'active' || current === 'overload') return 'online';
  if (current === 'online') return 'offline';
  return activatable ? 'active' : 'online';
}

/** The fitting wheel itself needs no SDE; stats are added when the engine is ready. */
function FitWheel({ esi, sde, base, states, onCycle }: {
  esi: Record<string, unknown>;
  sde?: Sde;
  /** The engine's own state per slot, once it is ready; tells which modules can be active. */
  base: Record<string, string>;
  states: Record<string, SlotState>;
  onCycle: (key: string, next: SlotState) => void;
}) {
  const [images, setImages] = useState<EveImages | null>(null);
  const victim = victimOf(esi);
  const shipId = typeof victim.ship_type_id === 'number' ? victim.ship_type_id : 0;
  useEffect(() => {
    let cancelled = false;
    loadImages().then((loaded) => { if (!cancelled) setImages(loaded); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);
  if (!images) return <div className="kill-fit-wheel-loading">Loading fitting…</div>;

  const slots: Array<{ rack: WheelRack; index: number; typeId: number }> = [];
  for (const item of itemList(victim.items)) {
    const typeId = item.item_type_id;
    const flag = item.flag;
    if (typeof typeId !== 'number' || typeof flag !== 'number') continue;
    const rack = RACK_FLAGS.find((entry) => flag >= entry.first && flag < entry.first + entry.size);
    if (rack) slots.push({ rack: rack.rack, index: flag - rack.first, typeId });
  }
  return (
    <ImagesProvider images={images}>
      <Wheel label="Fitting" hideScales>
        {shipId > 0 && <WheelHull typeId={shipId} />}
        {(['high', 'medium', 'low'] as const).map((rack) => <WheelRackMarker key={rack} rack={rack} />)}
        {slots.map((slot) => {
          const key = slotKey(slot.rack, slot.index);
          const name = sde?.type(slot.typeId)?.name ?? `Module ${slot.typeId}`;
          const state = states[key] ?? 'online';
          const activatable = base[key] === 'active';
          const toggle = TOGGLEABLE.has(slot.rack);
          return (
            <WheelSlot key={key} rack={slot.rack} angle={slotAngle(slot.rack, slot.index)}
              typeId={slot.typeId} typeName={name} state={state} activatable={activatable} actions={false}
              tooltip={toggle ? `${name} (${state}) - click to change` : name}
              label={toggle ? `${name}: ${state}. Change state` : name}
              onPress={toggle ? () => onCycle(key, nextState(state, activatable)) : undefined} />
          );
        })}
      </Wheel>
    </ImagesProvider>
  );
}

export default function FitPanel({ killId }: { killId: string }) {
  const [esi, setEsi] = useState<Record<string, unknown> | null>(null);
  const [state, setState] = useState<{ runtime: Runtime; base: SimFit } | null>(null);
  const [overrides, setOverrides] = useState<Record<string, SlotState>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setEsi(null);
    setState(null);
    setOverrides({});
    setError('');
    fetchEsi(killId)
      .then((response) => {
        const document = response as Record<string, unknown>;
        if (cancelled) return;
        setEsi(document);
        loadRuntime().then((rt) => {
          if (!cancelled) {
            const base = rt.engine.loadText(JSON.stringify(withoutUnknownItems(document, rt.missing))) as unknown as SimFit;
            setState({ runtime: rt, base });
          }
        }).catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Fit unavailable'); });
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Fit unavailable'); });
    return () => { cancelled = true; };
  }, [killId]);

  // The engine's state per wheel slot, and the same with the clicked changes.
  const base = useMemo(() => {
    const result: Record<string, string> = {};
    for (const item of state?.base.items ?? []) {
      if (item.slot?.type && typeof item.slot.index === 'number' && item.state) result[slotKey(item.slot.type, item.slot.index)] = item.state;
    }
    return result;
  }, [state]);
  const states = useMemo(() => ({ ...base, ...overrides }) as Record<string, SlotState>, [base, overrides]);
  const fit = useMemo(() => {
    if (!state) return null;
    const items = state.base.items.map((item) => {
      const key = item.slot?.type && typeof item.slot.index === 'number' ? slotKey(item.slot.type, item.slot.index) : '';
      return key && overrides[key] ? { ...item, state: overrides[key] } : item;
    });
    return state.runtime.engine.createFit({ ...state.base, items } as never);
  }, [state, overrides]);

  const wheel = esi
    ? <FitWheel esi={esi} sde={state?.runtime.engine.sde} base={base} states={states}
        onCycle={(key, next) => setOverrides((current) => ({ ...current, [key]: next }))} />
    : <div className="kill-fit-wheel-loading">Loading fitting…</div>;
  return (
    <div className="kill-fit-panel">
      {wheel}
      {error
        ? <div className="kill-fit-stats-loading">{error}</div>
        : state && fit
          ? (
            <ImagesProvider images={state.runtime.images}>
              <TextsProvider texts={state.runtime.texts}>
                <EveShipFitProvider key={`${killId}:${JSON.stringify(overrides)}`} engine={state.runtime.engine} fit={fit}>
                  <ShipStatistics />
                </EveShipFitProvider>
              </TextsProvider>
            </ImagesProvider>
          )
          : <div className="kill-fit-stats-loading">Loading statistics…</div>}
    </div>
  );
}
