import { App } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'
import { cityById } from './cities'
import type { SetId } from './content'
import { tr } from './i18n'
import { anyOn, NONE, planReminders } from './reminders'
import { getState } from './store'

/** True in the installed Android app, false on the web. Everything here is a no-op or a web fallback there. */
export const isApp = Capacitor.isNativePlatform()

export type Allowed = 'yes' | 'no' | 'ask'
const word = (x: string): Allowed => (x === 'granted' ? 'yes' : x === 'denied' ? 'no' : 'ask')
export const allowed = async (): Promise<Allowed> => (isApp ? word((await LocalNotifications.checkPermissions()).display) : 'no')
export const askToNotify = async (): Promise<Allowed> => (isApp ? word((await LocalNotifications.requestPermissions()).display) : 'no')
/** Without this Android may deliver a reminder some minutes late. The person allows it on a phone settings page. */
export const isExact = async () => !isApp || (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted'
export const askExact = async () => { if (isApp) await LocalNotifications.changeExactNotificationSetting() }

let queue: Promise<unknown> = Promise.resolve()
/** Replaces every planned reminder with a fresh plan from the current settings. One run at a time. */
export function syncReminders() {
  if (!isApp) return
  queue = queue.then(async () => {
    const s = getState(), r = s.remind ?? NONE, t = tr(s.lang)
    await LocalNotifications.cancelAll()
    if (!anyOn(r) || (await allowed()) !== 'yes') return
    await LocalNotifications.createChannel({ id: 'prayer', name: t('rPrayers'), importance: 4 })
    await LocalNotifications.createChannel({ id: 'adhkar', name: t('dhikr'), importance: 3 })
    await LocalNotifications.schedule({ notifications: planReminders(r, cityById(s.city), s.lang, new Date()).map((x) => note(x.id, x.title, x.body, x.at, x.channel, x.set)) })
  }).catch((e) => console.warn('reminders', e))
  return queue
}
const note = (id: number, title: string, body: string, at: Date, channelId: string, set?: SetId) => ({ id, title, body, channelId, schedule: { at, allowWhileIdle: true }, extra: { set: set ?? null } })
/** One reminder ten seconds from now, so the person can see what it looks like. */
export async function tryReminder(title: string, body: string) {
  await LocalNotifications.createChannel({ id: 'prayer', name: title, importance: 4 })
  await LocalNotifications.schedule({ notifications: [note(1, title, body, new Date(Date.now() + 10_000), 'prayer')] })
}

/** Hands text to the phone's share sheet. Returns how it went, for the message on screen. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (isApp) { await Share.share({ text }); return 'shared' }
    if (navigator.share) { await navigator.share({ text }); return 'shared' }
    await navigator.clipboard.writeText(text); return 'copied'
  } catch { return 'failed' }
}

export const barsFor = (dark: boolean) => { if (isApp) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {}) }

/** Back button, coming back to the app, and tapping a reminder. */
export function startApp(openSet: (id: SetId) => void) {
  if (!isApp) return
  App.addListener('backButton', () => { const s = history.state; if (s && Object.values(s).some(Boolean)) history.back(); else App.minimizeApp() })
  App.addListener('resume', () => { syncReminders() })
  LocalNotifications.addListener('localNotificationActionPerformed', (a) => { const id = a.notification.extra?.set as SetId | null; if (id) openSet(id) })
  syncReminders()
}
