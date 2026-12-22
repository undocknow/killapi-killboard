import { useEffect, useState } from 'react';
import wasmUrl from '@eveshipfit/dogma-engine/esf_dogma_engine_bg.wasm?url';
import imagesUrl from '@eveshipfit/images/dist/images.dat?url';
import sdeUrl from '@eveshipfit/sde/dist/sde.dat?url';
import textsUrl from '@eveshipfit/sde/dist/texts.dat?url';
import { createEngine } from '@eveshipfit/fitting';
import { loadImages } from '@eveshipfit/images';
import { loadSde, loadTexts } from '@eveshipfit/sde-loader';
import { EveShipFitProvider, ImagesProvider, TextsProvider } from '@eveshipfit/react-hooks';
import { FittingWheel, ShipStatistics } from '@eveshipfit/ui-ingame';
import '@eveshipfit/ui-ingame/theme.css';
import { fetchEsi } from '../api';

type Runtime = {
  engine: Awaited<ReturnType<typeof createEngine>>;
  images: Awaited<ReturnType<typeof loadImages>>;
  texts: Awaited<ReturnType<typeof loadTexts>>;
};

let runtime: Promise<Runtime> | null = null;

// One engine per page; data files load once, on first use.
function loadRuntime(): Promise<Runtime> {
  runtime ??= Promise.all([
    loadSde({ url: sdeUrl }).then((sde) => createEngine(sde, { wasm: wasmUrl })),
    loadImages({ url: imagesUrl }, { baseUrl: '/esf-images/' }),
    loadTexts({ url: textsUrl }),
  ]).then(([engine, images, texts]) => ({ engine, images, texts }));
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
