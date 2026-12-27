import font from "@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2?url";
import type { Answer, Ask } from "./paint.worker";
import Work from "./paint.worker?worker&inline";
import { SHOWS, TH, TW } from "./shows";

export type Sheet = HTMLCanvasElement | ImageBitmap;
const bytes = async (url: string) => (url.startsWith("data:") ? Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0)).buffer : (await fetch(url, { cache: "force-cache" })).arrayBuffer());

/** Paints shows in the background, or on the page itself where a browser can't. `k` is the size: 1 is 4096 pixels wide. */
export function painter(k: number) {
  let work: Worker | null = null, ok = false, last = 0; let waiting: { id: number; done: (im: Sheet) => void; here: () => void } | null = null; const early: [string, HTMLImageElement][] = [];
  const say = (m: Ask, move: Transferable[] = []) => work?.postMessage(m, move);
  const give = async (name: string, el: HTMLImageElement) => { const im = await createImageBitmap(el); say({ pic: name, im }, [im]); };
  const stop = () => { work?.terminate(); work = null; ok = false; const w = waiting; waiting = null; w?.here(); };
  void (async () => {
    if (typeof OffscreenCanvas === "undefined") return;
    const file = await bytes(font); work = new Work(); work.onerror = stop;
    work.onmessage = ({ data: m }: MessageEvent<Answer>) => { if ("ok" in m) { if (m.ok) { ok = true; early.forEach((e) => void give(...e)); } else stop(); } else if (waiting?.id === m.id) { const { done } = waiting; waiting = null; done(m.im); } else m.im.close(); };
    say({ font: file, k }, [file]);
  })().catch(stop);

  return {
    /** A fetched picture that the shows need. */
    async picture(name: string, el: HTMLImageElement) { if (ok) await give(name, el).catch(() => {}); else early.push([name, el]); },
    /** Paint one step of a show. Only the latest wish is answered. */
    paint(own: HTMLCanvasElement, n: number, step: number, tall: boolean, done: (im: Sheet) => void) {
      const here = () => {
        const g = own.getContext("2d")!; g.setTransform(k, 0, 0, -k, 0, own.height); g.globalAlpha = 1; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.clearRect(0, 0, TW, TH); SHOWS[n].draw(g, step, tall); done(own);
      };
      if (ok) { waiting = { id: ++last, done, here }; say({ id: last, n, step, tall }); } else here();
    },
    end() { waiting = null; stop(); },
  };
}
