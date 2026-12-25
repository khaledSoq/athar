declare const __VERSION__: string
/** The parts of quran.ws's page engine that this app uses. */
declare module '@quran.ws/engine' {
  export interface EnginePage {
    width: number; height: number; page: number
    words: { surah: number; ayah: number; word: number; text: string }[]
    attachLetters(b: Uint8Array): boolean
    layout(spec: object): { scale: number; contentW: number; contentH: number; fitScale: number; fitX: number; fitY: number }
    zoomAtStep(spec: object, step: number): number
    theme(t: Record<string, string>): number
    setDefaultColor(c: string): void
    styleTajweed(t: Tajweed, o: { classIndex: number; color: string }): number
    removeStyle(h: number): void
    tajweedClassAt(t: Tajweed, word: number, at: number): number | null
    highlight(target: string, o: object): number
    removeHighlight(h: number): void
    hitTestView(x: number, y: number, o?: object): { word: number; decoration: number; ayahKey?: string } | null
    viewToLayout(v: View, x: number, y: number): { x: number; y: number }
    wordBoundsView(i: number): { x0: number; y0: number; x1: number; y1: number }
    tick(now: number): boolean
    free(): void
  }
  export interface View { scale: number; offsetX: number; offsetY: number }
  export interface Tajweed { classes: { index: number; id: string; label: { ar: string; en: string } }[] }
  export class QvpEngine { static init(b: Uint8Array): Promise<QvpEngine>; loadPage(b: Uint8Array): EnginePage; loadTajweed(b: Uint8Array): Tajweed }
  export class CanvasRenderer { constructor(c: HTMLCanvasElement); draw(p: EnginePage, v: View, dpr: number): void }
  export const wasmUrl: URL
}
