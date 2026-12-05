import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { loadItemAtlas } from "./game/item-atlas";
import { getLang, setLang } from "./game/i18n";
import { CREATURES, ITEMS, RECIPES, STRUCTS } from "./game/catalog";
import { startDomI18n, setI18nAudit, untranslated } from "./ui/i18n-dom";
import { ScreenFit } from "./ui/ScreenFit";
import { Veil } from "./ui/veil";
import { SfxBoard } from "./ui/SfxBoard";
import { prefetchSfx } from './game/audio';

if (import.meta.env.VITE_SOH_QA === '1') setI18nAudit(true);
startDomI18n();
// Internal QA build only: lets the browser harness list on-screen text the Vietnamese phrase book does not cover.
if (import.meta.env.VITE_SOH_QA === '1') {
  const names = new Set<string>();
  for (const table of [ITEMS, STRUCTS, CREATURES, RECIPES]) for (const v of Object.values(table)) { const n = v?.name; if (typeof n === 'string') names.add(n); }
  (window as any).__sohI18n = { setLang, getLang, audit: setI18nAudit, missing: () => [...untranslated.entries()].filter(([k]) => !names.has(k)), names: () => [...names] };
}

// The approved item art is decoded before the first frame, so no screen ever shows a placeholder for a mapped item.
void loadItemAtlas().finally(() => createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {location.hash === '#sfx' ? <SfxBoard /> : <><App /><Veil /><ScreenFit /></>}
  </StrictMode>
));
// Sound for the first minute of play is fetched once the page is idle; nothing on screen waits for it.
if (location.hash !== '#sfx') prefetchSfx();
