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
};

let runtime: Promise<Runtime> | null = null;
let runtimeKey = '';

// One engine per page. The SDE comes straight from sde.evetech.net (patched in
// the browser and cached per build); type icons come from images.evetech.net.
function loadRuntime(typeIds: number[]): Promise<Runtime> {
  const key = typeIds.slice().sort((a, b) => a - b).join(',');
  if (runtimeKey === key) return runtime ?? (runtime = loadEngine(typeIds));
  runtimeKey = key;
  return runtime = loadEngine(typeIds);
}

function loadEngine(typeIds: number[]): Promise<Runtime> {
  runtime ??= Promise.all([
    loadSdeFiles(typeIds),
    fetch(imagesUrl).then(async (response) => new Uint8Array(await response.arrayBuffer())),
  ]).then(async ([files, imageIndex]) => ({
    engine: await createEngine(new Sde(files.sde), { wasm: wasmUrl }),
    images: new EveImages(imageIndex, { baseUrl: '/esf-images/' }),
    texts: new Texts(files.texts),
  }));
  runtime.catch(() => { runtime = null; });
  return runtime;
}

export default function FitPanel({ killId }: { killId: string }) {
  const [state, setState] = useState<{ runtime: Runtime; fit: ReturnType<Runtime['engine']['createFit']> } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setState(null);
    setError('');
    fetchEsi(killId)
      .then(async (esi) => {
        const victim = typeof esi.victim === 'object' && esi.victim !== null ? esi.victim as Record<string, unknown> : {};
        const items = Array.isArray(esi.items) ? esi.items : [];
        const typeIds = [typeof victim.ship_type_id === 'number' ? victim.ship_type_id : 0, ...items.map((item) => {
          if (typeof item !== 'object' || item === null) return 0;
          const typeId = (item as Record<string, unknown>).item_type_id;
          return typeof typeId === 'number' ? typeId : 0;
        })].filter((id) => id > 0);
        const rt = await loadRuntime(typeIds);
        if (!cancelled) setState({ runtime: rt, fit: rt.engine.createFit(rt.engine.loadText(JSON.stringify(esi))) });
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Fit unavailable'); });
    return () => { cancelled = true; };
  }, [killId]);

  if (error) return <div className="kill-fit-panel kill-fit-status">{error}</div>;
  if (!state) return <div className="kill-fit-panel kill-fit-status">Loading fit…</div>;
  const { runtime: rt, fit } = state;
  return (
    <div className="kill-fit-panel">
      <ImagesProvider images={rt.images}>
        <TextsProvider texts={rt.texts}>
          <EveShipFitProvider key={killId} engine={rt.engine} fit={fit}>
            <FittingWheel readOnly />
            <ShipStatistics />
          </EveShipFitProvider>
        </TextsProvider>
      </ImagesProvider>
    </div>
  );
}
