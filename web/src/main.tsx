import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

const root = createRoot(document.getElementById("root")!);

async function start(): Promise<void> {
  if (location.hash === '#sfx') {
    const [{ SfxBoard }] = await Promise.all([import('./ui/SfxBoard'), import('./index.css')]);
    root.render(<StrictMode><SfxBoard /></StrictMode>);
    return;
  }

  // Keep the HTML boot screen independent of the game bundle. The title, simulation, and
  // atlas can now load in parallel, and stylesheet download no longer blocks the first paint.
  const [{ default: App }, { loadItemAtlas }, { ScreenFit }, { Veil }] = await Promise.all([
    import('./App'),
    import('./game/item-atlas'),
    import('./ui/ScreenFit'),
    import('./ui/veil'),
    import('./index.css'),
  ]);
  await loadItemAtlas();
  root.render(<StrictMode><><App /><Veil /><ScreenFit /></></StrictMode>);
  void import('./game/audio').then(({ prefetchSfx }) => prefetchSfx());
}

void start().catch(error => {
  console.error('[soh] startup failed', error);
  const message = error instanceof Error ? error.message : String(error);
  root.render(<div className="boot" role="alert">
    <div className="boot__name" data-notr>SOUL OF HERO</div>
    <div className="boot__line">The island could not be opened.</div>
    <div className="boot__line" style={{ maxWidth: 520, fontSize: 16, overflowWrap: 'anywhere' }}>{message}</div>
    <button className="btn gold" onClick={() => window.location.reload()}>Retry</button>
  </div>);
});
