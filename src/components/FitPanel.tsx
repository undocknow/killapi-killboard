import { useEffect, useState } from 'react';
import wasmUrl from '@eveshipfit/dogma-engine/esf_dogma_engine_bg.wasm?url';
import imagesUrl from '@eveshipfit/images/dist/images.dat?url';
import { createEngine } from '@eveshipfit/fitting';
import { EveImages } from '../sde/images';
import { loadSdeFiles } from '../sde';
import { Sde, Texts } from '@eveshipfit/sde-loader';
import { EveShipFitProvider, ImagesProvider, TextsProvider } from '@eveshipfit/react-hooks';
import { FittingWheel, ShipStatistics } from '@eveshipfit/ui-ingame';
import '@eveshipfit/ui-ingame/theme.css';
import { fetchEsi } from '../api';

type Runtime = {
  engine: Awaited<ReturnType<typeof createEngine>>;
  images: EveImages;
  texts: Texts;
  missing: Set<number>;
};

let runtime: Promise<Runtime> | null = null;
let runtimeKey = '';
let imagesPromise: Promise<EveImages> | null = null;

function loadImages(): Promise<EveImages> {
  imagesPromise ??= fetch(imagesUrl)
    .then(async (response) => new Uint8Array(await response.arrayBuffer()))
    .then((imageIndex) => new EveImages(imageIndex, { baseUrl: '/esf-images/' }));
  return imagesPromise;
}

// The full engine is reused for the same fit. The preview uses the same images.
function loadRuntime(typeIds: number[]): Promise<Runtime> {
  const key = typeIds.slice().sort((a, b) => a - b).join(',');
  if (runtimeKey === key && runtime) return runtime;
  runtimeKey = key;
  runtime = Promise.all([loadSdeFiles(typeIds), loadImages()]).then(async ([files, images]) => ({
    engine: await createEngine(new Sde(files.sde), { wasm: wasmUrl }),
    images,
    texts: new Texts(files.texts),
    missing: files.missing,
  }));
  const promise = runtime;
  promise.catch(() => { runtime = null; });
  return promise;
}

function loadPreviewRuntime(typeIds: number[]): Promise<Runtime> {
  // createEngine() is a page-wide singleton: use the same Sde for both stages.
  return loadRuntime(typeIds);
}

function withoutUnknownItems(esi: Record<string, unknown>, missing: Set<number>): Record<string, unknown> {
  if (!missing.size || !Array.isArray(esi.items)) return esi;
  return { ...esi, items: esi.items.filter((item) => {
    if (typeof item !== 'object' || item === null) return true;
    const typeId = (item as Record<string, unknown>).item_type_id;
    return typeof typeId !== 'number' || !missing.has(typeId);
  }) };
}

/** The wheel, hull and module icons need no SDE; show them while the engine loads. */
function FitPreview({ esi }: { esi: Record<string, unknown> }) {
  const victim = typeof esi.victim === 'object' && esi.victim !== null ? esi.victim as Record<string, unknown> : {};
  const shipId = typeof victim.ship_type_id === 'number' ? victim.ship_type_id : 0;
  const items = Array.isArray(esi.items) ? esi.items : [];
  return (
    <div className="kill-fit-panel">
      <div className="kill-fit-preview">
        <div className="kill-fit-preview-wheel">
          {shipId > 0 && <img src={`https://images.evetech.net/types/${shipId}/render?size=512`} alt="" />}
        </div>
        <div className="kill-fit-preview-items">
          {items.map((item, index) => {
            if (typeof item !== 'object' || item === null) return null;
            const typeId = (item as Record<string, unknown>).item_type_id;
            return typeof typeId === 'number'
              ? <img key={`${typeId}-${index}`} src={`https://images.evetech.net/types/${typeId}/icon?size=64`} alt="" />
              : null;
          })}
        </div>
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
        const victim = typeof esi.victim === 'object' && esi.victim !== null ? esi.victim as Record<string, unknown> : {};
        const items = Array.isArray(esi.items) ? esi.items : [];
        const typeIds = [typeof victim.ship_type_id === 'number' ? victim.ship_type_id : 0, ...items.map((item) => {
          if (typeof item !== 'object' || item === null) return 0;
          const typeId = (item as Record<string, unknown>).item_type_id;
          return typeof typeId === 'number' ? typeId : 0;
        })].filter((id) => id > 0);
        let fullShown = false;
        loadPreviewRuntime(typeIds).then((rt) => {
          if (!cancelled && !fullShown) {
            const fit = rt.engine.createFit(rt.engine.loadText(JSON.stringify(withoutUnknownItems(esi, rt.missing))));
            setState({ runtime: rt, fit, full: false });
          }
        }).catch(() => { /* The full engine may still succeed. */ });
        loadRuntime(typeIds).then((rt) => {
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
