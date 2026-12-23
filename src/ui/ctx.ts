import { createContext } from 'preact'
import { useContext } from 'preact/hooks'
import type { City } from '../lib/cities'
import type { SetId } from '../lib/content'
import type { Lang, T } from '../lib/i18n'
import type { State } from '../lib/model'
import type { Now, Prayer } from '../lib/time'

export type Flow = { kind: 'learn' | 'practice'; id: string } | { kind: 'recall' | 'tafsir'; ids: string[] } | { kind: 'adhkar'; prayer: Prayer } | { kind: 'set'; id: SetId } | { kind: 'say'; id: string } | { kind: 'close' } | { kind: 'qibla' }
export interface Ctx { s: State; t: T; lang: Lang; city: City; now: Now; clock: Date; open: (f: Flow) => void; close: () => void }
export const AppCtx = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(AppCtx)
