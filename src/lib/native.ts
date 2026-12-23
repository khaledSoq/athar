import { App } from '@capacitor/app'
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle, type PluginListenerHandle } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'
import { cityOf, kmBetween, placeAt } from './cities'
import { tr } from './i18n'
import { anyOn, channelsFor, planReminders, remindOf, type Channel, type Opens } from './reminders'
import { getState, update } from './store'
import { spot } from '../ui/page'

/** True in the installed Android app, false on the web. Everything here is a no-op or a web fallback there. */
export const isApp = Capacitor.isNativePlatform()

export type Allowed = 'yes' | 'no' | 'ask'
const word = (x: string): Allowed => (x === 'granted' ? 'yes' : x === 'denied' ? 'no' : 'ask')
export const allowed = async (): Promise<Allowed> => (isApp ? word((await LocalNotifications.checkPermissions()).display) : 'no')
export const askToNotify = async (): Promise<Allowed> => (isApp ? word((await LocalNotifications.requestPermissions()).display) : 'no')
/** Without this Android may deliver a reminder some minutes late. The person allows it on a phone settings page. */
export const isExact = async () => !isApp || (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted'
export const askExact = async () => { if (isApp) await LocalNotifications.changeExactNotificationSetting() }

export interface Heading { heading: number; tilt: number; accuracy: number }
/** android/app/src/main/java/.../DevicePlugin.java */
const Device = registerPlugin<{
  locate(o: { ask: boolean }): Promise<{ lat: number; lng: number }>
  startHeading(): Promise<{ available: boolean }>
  stopHeading(): Promise<void>
  /** Makes these notification channels and removes our other ones. */
  channels(o: { list: Channel[] }): Promise<void>
  addListener(e: 'heading', f: (h: Heading) => void): Promise<PluginListenerHandle>
}>('AtharDevice')

export type NoPlace = 'denied' | 'off' | 'none'
/** Saves the phone's approximate place in the app. Nothing is sent anywhere. Null when it worked. */
export async function savePlace(ask = true): Promise<NoPlace | null> {
  try {
    const p = isApp ? await Device.locate({ ask }) : await new Promise<{ lat: number; lng: number }>((ok, no) => navigator.geolocation.getCurrentPosition((x) => ok({ lat: x.coords.latitude, lng: x.coords.longitude }), (e) => no({ code: e.code === 1 ? 'denied' : 'none' }), { timeout: 30000, maximumAge: 6e5 }))
    const next = placeAt(p.lat, p.lng, Intl.DateTimeFormat().resolvedOptions().timeZone), old = getState().place
    if (ask || !old || old.tz !== next.tz || kmBetween(old, next) > 5) update((s) => ({ ...s, place: next }))
    return null
  } catch (e) { const code = (e as { code?: string }).code; return code === 'denied' || code === 'off' ? code : 'none' }
}
/** When the app opens and a place is in use: follow the phone if it has moved, without asking anything. */
async function refreshPlace() {
  if (!getState().place) return
  if (!isApp && (await navigator.permissions?.query({ name: 'geolocation' }).catch(() => null))?.state !== 'granted') return
  await savePlace(false)
}

/** Starts the compass. Calls back with the heading from magnetic north, or null when there is no compass. Returns a stop function. */
export function watchHeading(f: (h: Heading | null) => void): () => void {
  let live = true
  if (isApp) {
    const on = Device.addListener('heading', (h) => live && f(h)), start = () => Device.startHeading().then((r) => { if (!r.available && live) f(null) }).catch(() => live && f(null))
    start(); const again = App.addListener('resume', start)
    return () => { live = false; on.then((x) => x.remove()); again.then((x) => x.remove()); Device.stopHeading().catch(() => {}) }
  }
  const see = (e: Event) => {
    const o = e as DeviceOrientationEvent & { webkitCompassHeading?: number }
    const heading = o.webkitCompassHeading ?? (o.absolute && o.alpha !== null ? 360 - o.alpha : null)
    if (heading !== null && live) f({ heading, tilt: Math.max(Math.abs(o.beta ?? 0), Math.abs(o.gamma ?? 0)), accuracy: -1 })
  }
  const names = ['deviceorientationabsolute', 'deviceorientation']
  const Ask = globalThis.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined
  const start = () => names.forEach((n) => addEventListener(n, see))
  if (Ask?.requestPermission) Ask.requestPermission().then((x) => (x === 'granted' ? start() : f(null))).catch(() => f(null)); else start()
  return () => { live = false; names.forEach((n) => removeEventListener(n, see)) }
}

let queue: Promise<unknown> = Promise.resolve()
/** Replaces every planned reminder with a fresh plan from the current settings. One run at a time. */
export function syncReminders() {
  if (!isApp) return
  queue = queue.then(async () => {
    const s = getState(), r = remindOf(s)
    await LocalNotifications.cancelAll()
    if (!anyOn(r) || (await allowed()) !== 'yes') return
    await Device.channels({ list: channelsFor(r, s.lang) })
    const exact = await isExact()
    await LocalNotifications.schedule({ notifications: planReminders(r, cityOf(s), s.lang, new Date(), (d) => !!s.days[d]?.closed).map((x) => note(exact, x.id, x.title, x.body, x.at, x.channel, x.set)) })
  }).catch((e) => console.warn('reminders', e))
  return queue
}
// Asking for an exact alarm that is not allowed would open a settings page by itself. We ask on a tap instead.
const note = (exact: boolean, id: number, title: string, body: string, at: Date, channelId: string, set?: Opens) => ({ id, title, body, channelId, group: channelId.split('-')[0], isExactNotification: exact, schedule: { at, allowWhileIdle: true }, extra: { set: set ?? null } })
/** One reminder now, so the person can see and hear what it is like. */
export async function tryReminder(fajr = false) {
  const s = getState(), t = tr(s.lang), list = channelsFor(remindOf(s), s.lang)
  await queue; await Device.channels({ list })
  await LocalNotifications.schedule({ notifications: [{ id: fajr ? 2 : 1, title: t(fajr ? 'rTryFajr' : 'rTryT'), body: t('rTryB'), channelId: list[fajr ? 1 : 0].id, extra: { set: null }, isExactNotification: false }] })
}

/** Hands text to the phone's share sheet. Returns how it went, for the message on screen. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (isApp) { await Share.share({ text }); return 'shared' }
    if (navigator.share) { await navigator.share({ text }); return 'shared' }
    await navigator.clipboard.writeText(text); return 'copied'
  } catch { return 'failed' }
}

/** Before WebView 140 the page stops below the clock, on the light window colour, so the clock stays dark there. */
const under = Number(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 999) >= 140
export const barsFor = (dark: boolean) => { if (isApp) SystemBars.setStyle({ style: dark && under ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {}) }

/** Runs f each time the person comes back to the app, as after changing a phone setting. */
export function onReturn(f: () => void): () => void {
  if (!isApp) return () => {}
  const h = App.addListener('resume', f)
  return () => { h.then((x) => x.remove()) }
}

export const leaveApp = () => App.exitApp()
/** Back button, coming back to the app, and tapping a reminder. `ask` runs when there is no page to go back to. */
export function startApp(openIt: (id: Opens) => void, ask: () => void) {
  refreshPlace()
  if (!isApp) return
  App.addListener('backButton', () => { if (spot().depth) history.back(); else ask() })
  App.addListener('resume', () => { refreshPlace(); syncReminders() })
  LocalNotifications.addListener('localNotificationActionPerformed', (a) => { const id = a.notification.extra?.set as Opens | null; if (id) openIt(id) })
  syncReminders()
}
