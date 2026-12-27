import { SHOWS, TH, TW, pics } from "./shows";

/* Paints the wall's pictures away from the page, so scrolling never waits for them. */
export type Ask = { font: ArrayBuffer; k: number } | { pic: string; im: ImageBitmap } | { id: number; n: number; step: number; tall: boolean };
export type Answer = { ok: boolean } | { id: number; im: ImageBitmap };

const post = postMessage as (m: Answer, move?: Transferable[]) => void;
let c: OffscreenCanvas, g: OffscreenCanvasRenderingContext2D, k = 1;
onmessage = async ({ data: m }: MessageEvent<Ask>) => {
  if ("font" in m) {
    k = m.k; c = new OffscreenCanvas(TW * k, Math.round(TH * k)); 
    // painted by the processor: reading a picture back from the graphics card is what stops the page
    g = c.getContext("2d", { willReadFrequently: true })!;
    try {
      const f = new FontFace("Mona Sans Variable", m.font, { weight: "200 900", stretch: "75% 125%" }); await f.load(); (self as unknown as { fonts: FontFaceSet }).fonts.add(f);
      post({ ok: "letterSpacing" in g && "fontStretch" in g });
    } catch { post({ ok: false }); }
  } else if ("pic" in m) pics[m.pic] = m.im;
  else {
    // upside down, because a finished picture can't be turned over on its way to the graphics card
    g.setTransform(k, 0, 0, -k, 0, c.height); g.globalAlpha = 1; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.clearRect(0, 0, TW, TH);
    SHOWS[m.n].draw(g as unknown as CanvasRenderingContext2D, m.step, m.tall); const im = c.transferToImageBitmap(); post({ id: m.id, im }, [im]);
  }
};
