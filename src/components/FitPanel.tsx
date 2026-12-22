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

// One engine per page. The SDE comes straight from sde.evetech.net (patched in
// the browser and cached per build); type icons come from images.evetech.net.
function loadRuntime(): Promise<Runtime> {
  runtime ??= Promise.all([
    loadSdeFiles(),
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
    Promise.all([loadRuntime(), fetchEsi(killId)])
      .then(([rt, esi]) => {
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
