// Walks the installed test build on an emulator: first run, reminders, a tapped reminder, the back button, a restart
// of the phone, and use without internet. Needs one running emulator and athar-test.apk. Run by the Android workflow.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { _android } from 'playwright-core'

const PKG = 'io.github.khaledsoq.athar.test'
mkdirSync('screens', { recursive: true })
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1e8 }), sh = (c) => adb('shell', c).toString().trim()
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), shot = (n) => writeFileSync(`screens/${n}.png`, adb('exec-out', 'screencap', '-p'))
process.on('uncaughtException', (e) => { console.log('STOPPED', e.message); try { shot('99-stopped') } catch {} process.exit(1) })
const fails = [], check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) fails.push(name) }
const until = async (f, ms = 30000) => { const end = Date.now() + ms; for (;;) { const x = await f().catch(() => null); if (x) return x; if (Date.now() > end) return null; await wait(700) } }

let device, page
const connect = async () => {
  device = (await _android.devices())[0]
  page = await (await device.webView({ pkg: PKG }, { timeout: 60000 })).page()
  page.on('pageerror', (e) => check('no page error', false, e.message)); page.on('console', (m) => m.type() === 'error' && !/^\{message: (none|denied|off),/.test(m.text()) && check('no console error', false, m.text()))
}
const start = () => sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`)
const h1 = () => page.locator('h1').first().innerText(), tab = (i) => page.locator('nav button').nth(i).click(), back = () => { sh('input keyevent 4'); return wait(900) }
/** ملفي has no place in the bar: a button on top of اليوم opens it. */
const me = async () => { await tab(0); await page.locator('.me-btn').click(); await page.locator('main.me').waitFor() }
const pending = () => page.evaluate(async () => (await window.Capacitor.Plugins.LocalNotifications.getPending()).notifications.map((n) => ({ id: n.id, title: n.title, at: n.schedule?.at })))
/** Taps a system button by its id, as a person would. */
const tapId = async (id) => { const m = await until(async () => { sh('uiautomator dump /sdcard/u.xml'); return sh('cat /sdcard/u.xml').match(new RegExp(`resource-id="[^"]*${id}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`)) }, 15000); if (m) sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`); await wait(1500); return !!m }
const shade = () => sh('dumpsys notification --noredact')

adb('root'); await wait(3000); adb('wait-for-device')
sh('settings put global auto_time 0; settings put global auto_time_zone 0; settings put global window_animation_scale 0; setprop persist.sys.timezone Asia/Riyadh; cmd alarm set-timezone Asia/Riyadh')
adb('install', '-r', 'athar-test.apk')
sh(`cmd locale set-app-locales ${PKG} --locales ar`)
start(); await wait(1200); shot('00-splash'); await connect(); await page.locator('h1').first().waitFor(); await wait(1500); shot('01-welcome')
const box = await page.evaluate(() => { const r = document.querySelector('.foot .go').getBoundingClientRect(); return [innerHeight - r.bottom, document.documentElement.scrollWidth - innerWidth, navigator.userAgent] })
check('start button clear of the bottom edge', box[0] > 8 && box[1] <= 0, box.join(' '))
await page.locator('.foot .go').click(); await page.locator('.foot .go').click(); await page.locator('nav').waitFor(); await wait(800); shot('02-today')

// reminders: off at first, asked for only on the first choice
await me(); check('nothing planned at first', (await pending()).length === 0)
await page.locator('.remind').scrollIntoViewIfNeeded(); await page.locator('.remind .chips button').nth(2).click(); await wait(2500); shot('03-permission')
check('asks for permission on the first choice', /permissioncontroller/.test(sh('dumpsys window | grep mCurrentFocus')))
check('allow tapped', await tapId('permission_allow_button'))
for (const i of [3]) await page.locator('.remind .chips button').nth(i).click()
for (const i of [0, 1, 2, 3]) await page.locator('.remind input[type=checkbox]').nth(i).click()
const n = await until(async () => { const p = await pending(); return p.length > 170 ? p.length : null }); check('a month planned', !!n, `${n} reminders`)
await page.locator('.remind h2').scrollIntoViewIfNeeded(); await wait(500); shot('04-reminders')
check('closing the day is planned after Isha', !!(await until(async () => (await pending()).some((x) => /ختام اليوم/.test(x.title)), 15000)))
await page.locator('.remind .tries .line').click(); await page.locator('.remind .tries .line').scrollIntoViewIfNeeded(); await wait(500); shot('05-reminders-end')
check('the sample arrives', !!(await until(async () => /من تطبيق أثر/.test(shade()), 40000))); sh('cmd statusbar expand-notifications'); await wait(1500); shot('06-sample'); sh('cmd statusbar collapse')

// sounds: each choice has its own channel, and the phone plays the file
const channels = () => shade().match(/NotificationChannel\{[^}]*mId='(?:prayer|adhkar)[^}]*\}/g)?.filter((x) => !/mDeleted=true/.test(x)) ?? []
for (const [v, want] of [['vibrate', 'prayer-vibrate'], ['madinah', 'prayer-madinah-fajr'], ['makkah', 'prayer-makkah-fajr']]) {
  await page.locator('.remind .sound select').selectOption(v); await wait(2500); const xs = channels(), x = xs.find((y) => y.includes(`'${want}'`)) ?? ''
  check(`${v}: its own channel`, v === 'vibrate' ? /mSound=null/.test(x) && /mVibrationEnabled=true/.test(x) : /raw\/fajr_/.test(x), x.slice(0, 260)); check(`${v}: only its own`, new Set(xs.map((y) => y.match(/mId='([^']+)/)[1])).size === (v === 'vibrate' ? 2 : 3))
}
await page.locator('.remind .sound').scrollIntoViewIfNeeded(); await wait(400); shot('05b-sound')
sh('logcat -c'); await page.locator('.remind .tries .line').nth(1).click(); check('the Fajr sample arrives', !!(await until(async () => /تذكير الفجر/.test(shade()), 20000)))
const played = await until(async () => { const x = sh('dumpsys audio').split('\n').filter((l) => /USAGE_NOTIFICATION/.test(l) && /state:started|event:started/.test(l)); return x.length ? x[0].trim() : null }, 9000); console.log('     sound:', played, '|', sh('logcat -d -s NotificationPlayer RingtonePlayer MediaPlayer Ringtone').split('\n').slice(-4).join(' / ')); sh('cmd statusbar expand-notifications'); await wait(1200); shot('06b-fajr'); sh('cmd statusbar collapse'); await wait(600)

// exact time, with the app closed and the screen off
sh('input keyevent 3'); await wait(800); sh(`appops set ${PKG} SCHEDULE_EXACT_ALARM allow`); await wait(1500); start(); await wait(2000); await connect(); await page.locator('nav').waitFor(); await wait(2500)
check('the late warning goes once exact time is allowed', !!(await until(async () => (await page.locator('.remind .aside').count()) === 0)))
// The reminders are being set again at this moment, which takes a few seconds on a slow test phone.
const at = await until(() => page.evaluate(async () => { const p = (await window.Capacitor.Plugins.LocalNotifications.getPending()).notifications; const x = p.filter((n) => n.title.includes('أذكار المساء')).sort((a, b) => new Date(a.schedule.at) - new Date(b.schedule.at))[0]; return +new Date(x.schedule.at) }))
const stamp = new Date(at - 25000); sh('input keyevent 3'); sh('input keyevent 223')
sh(`date -u ${String(stamp.getUTCMonth() + 1).padStart(2, '0')}${String(stamp.getUTCDate()).padStart(2, '0')}${String(stamp.getUTCHours()).padStart(2, '0')}${String(stamp.getUTCMinutes()).padStart(2, '0')}${stamp.getUTCFullYear()}.${String(stamp.getUTCSeconds()).padStart(2, '0')}`)
const came = await until(async () => /أذكار المساء/.test(shade()) && Number(sh('date +%s')) * 1000, 90000); check('evening adhkar arrives on time with the screen off', !!came && came - at < 15000, `${(came - at) / 1000}s after`)
sh('input keyevent 224; wm dismiss-keyguard'); await wait(800); sh('cmd statusbar expand-notifications'); await wait(1800); shot('07-evening')
const tapAt = (text) => { sh('uiautomator dump /sdcard/u.xml'); const m = sh('cat /sdcard/u.xml').match(new RegExp(`text="${text}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`)); if (!m) return false; sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`); return true }
check('the reminder can be tapped', tapAt('أذكار المساء')); await wait(3000); await connect(); await page.locator('h1').first().waitFor(); check('tapping it opens the evening adhkar', (await page.locator('.flow').count()) === 1, await h1()); shot('08-opened'); if (await page.locator('.flow').count()) { await back(); check('back closes the adhkar', (await page.locator('nav').count()) === 1) }

// place and qibla
await me(); await page.locator('.place-pick > .line').click(); await wait(2500); shot('12-place-ask')
check('asks for approximate place only', /permissioncontroller/.test(sh('dumpsys window | grep mCurrentFocus')) && !/ACCESS_FINE_LOCATION|ACCESS_BACKGROUND/.test(sh(`dumpsys package ${PKG}`)))
check('no tapped', await tapId('permission_deny_button')); console.log('     after saying no:', await page.locator('.place-pick [role=status]').innerText().catch(() => 'nothing shown'))
sh(`pm grant ${PKG} android.permission.ACCESS_COARSE_LOCATION`); sh('cmd location set-location-enabled true'); await wait(1000)
for (let i = 0; i < 5; i++) { adb('emu', 'geo', 'fix', '50.2081', '26.2874'); await wait(300) }
await page.locator('.place-pick > .line').click()
const feed = setInterval(() => { try { adb('emu', 'geo', 'fix', '50.2081', '26.2874') } catch {} }, 1500)
const here = await until(async () => { const x = await page.evaluate(() => JSON.parse(localStorage['athar.v1']).place); return x ?? null }, 60000); clearInterval(feed)
check('finds the place', !!here && Math.abs(here.lat - 26.29) < 0.1 && Math.abs(here.lng - 50.21) < 0.1 && here.method === 'UmmAlQura', JSON.stringify(here)); if (!here) console.log('     says:', await page.locator('.place-pick').innerText())
await page.locator('.place-pick').scrollIntoViewIfNeeded(); await wait(400); shot('13-place')
await tab(0); await page.locator('.to-qibla').click(); await wait(3500); shot('14-qibla'); const q1 = await page.locator('.dial .turning').getAttribute('transform'); console.log('     qibla:', q1, '|', (await page.locator('.qibla').innerText()).replace(/\n+/g, ' | ').slice(0, 220))
// Lay the phone flat and point its top at a known heading, by giving it the magnetic field it would feel there.
// The emulator's fused sensor drifts to a new heading slowly, so wait for it to arrive.
const off = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180)
const point = async (truth) => {
  const r = ((truth - 3.6) * Math.PI) / 180 // 3.6: magnetic declination in the Riyadh and Khobar area
  adb('emu', 'sensor', 'set', 'acceleration', '0:0:9.81'); adb('emu', 'sensor', 'set', 'magnetic-field', `${(-25 * Math.sin(r)).toFixed(2)}:${(25 * Math.cos(r)).toFixed(2)}:-35`)
  const read = async () => -parseFloat((await page.locator('.dial .turning').getAttribute('transform')).slice(7))
  await until(async () => { const x = await read(); await wait(2500); const y = await read(); return off(x, y) < 0.3 && off(y, truth) < 4 }, 100000)
  const h = await read(); return { off: off(h, truth), says: await page.locator('.qibla [role=status]').innerText(), h: (((h % 360) + 360) % 360).toFixed(1) }
}
const target = Number((await page.locator('.dial').getAttribute('aria-label')).match(/[٠-٩]+/)[0].replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
const left = await point(target + 50); check('says turn left when the qibla is to the left', left.off < 4 && /اليسار/.test(left.says), JSON.stringify(left))
const facing = await point(target); check('says facing when the phone points to the qibla', facing.off < 4 && /أنت باتجاه القبلة/.test(facing.says), `${target}: ${JSON.stringify(facing)}`); shot('15-qibla-facing')
const right = await point(target - 50); check('says turn right when it is to the right', right.off < 4 && /اليمين/.test(right.says), JSON.stringify(right))
await back(); check('back closes the qibla', (await page.locator('nav').count()) === 1); const sensors = sh('dumpsys sensorservice'); check('the compass stops when closed', !new RegExp(`${PKG}[^\\n]*\\n?`).test(sensors.split('Previous Registrations')[0].split('active connections')[1] ?? ''))

// the mushaf: a page as it is printed, and a recitation that goes on by itself
const leaf = (n) => page.waitForSelector(`.m-pane[aria-hidden=false] [data-page="${n}"][data-ready]`, { timeout: 30000 }).then(() => wait(1200)), kept = () => page.evaluate(() => JSON.parse(localStorage['athar.v1']).mushaf)
const t0 = Date.now(); await tab(1); await leaf(1); console.log('     first page in', Date.now() - t0 - 1200, 'ms'); shot('35-mushaf-1')
await page.locator('.m-where').click(); await wait(500); await page.locator('.rise .find').fill('الإخلاص'); await page.locator('.m-list .row').first().click(); await leaf(604); shot('36-mushaf-604')
await page.locator('header .x').first().click(); await wait(500); await page.locator('.rise .go').click(); await wait(1500); shot('37-listening')
const heard = await until(async () => { const x = (await kept()).heard; return x?.[1] >= 2 ? x : null }, 60000); check('the recitation moves on to the next ayah', !!heard, JSON.stringify(heard)); await page.locator('.m-play .x').last().click().catch(() => {})
await tab(0)

// back button
start(); await wait(800); check('app still open', (await page.locator('nav').count()) === 1)
await tab(4); const home = await h1(); await page.locator('.row').nth(3).click(); const course = await h1(); await page.locator('.row').first().click(); const lesson = await h1(); await wait(500); shot('09-lesson')
await back(); const b1 = await h1(); await back(); const b2 = await h1(); check('back goes up one page at a time', b1 === course && b2 === home && lesson !== course, `${lesson} > ${b1} > ${b2}`)
await tab(2); await page.locator('.row').first().click(); await page.evaluate(() => scrollTo(0, 700)); await wait(500); shot('16-adhkar-page'); await page.locator('.tap').nth(2).click(); await back(); check('back works in the adhkar tab', (await page.locator('.find').count()) === 1)
await back(); check('back goes to the tab before', (await h1()) === home, await h1())
await tab(0); await wait(600); await page.evaluate(() => scrollTo(0, 260)); await wait(500); shot('17-strip'); check('nothing shows behind the clock', await page.evaluate(() => { const r = document.querySelector('.strip'), old = Number(navigator.userAgent.match(/Chrome\/(\d+)/)[1]) < 140; return getComputedStyle(r).opacity === '1' && (old ? r.offsetHeight === 0 : r.offsetHeight > 10) }))
await back(); await wait(400); shot('18-leave'); check('back on Today asks first', (await page.locator('.askbox').count()) === 1 && sh('dumpsys window | grep mCurrentFocus').includes(PKG))
await back(); check('back again stays in the app', (await page.locator('.askbox').count()) === 0 && (await page.locator('.sky').count()) === 1)
await back(); await page.locator('.askbox .go').click({ noWaitAfter: true }).catch(() => {}); await wait(1500); check('yes closes the app', !sh('dumpsys window | grep mCurrentFocus').includes(PKG))

// the garden: every juz is on the phone, a passage of a far juz opens without internet, and recording works
sh(`am kill ${PKG}`); await wait(1500); start(); await wait(4000); await until(async () => { await connect(); await page.locator('nav').waitFor({ timeout: 4000 }); return true }, 60000); sh('svc wifi disable; svc data disable'); await wait(1500)
await tab(4); await page.locator('.row').first().click(); await wait(800); shot('19-garden'); check('thirty groves', (await page.locator('.every .juzes button').count()) === 30)
await page.locator('.every .juzes button').nth(14).click(); await wait(600); shot('20-juz'); await page.locator('.grove button').first().click(); await wait(600); shot('21-palm'); await page.locator('.rise .two .line').first().click(); await wait(500); await page.locator('.grove button').first().click(); await wait(500); await page.locator('.rise .go').click(); await wait(900)
check('juz 15 opens without internet', (await page.locator('.gap').count()) > 5); await page.locator('.rec').click(); await wait(2000); shot('22-mic-ask'); check('asks for the microphone on the tap', /permissioncontroller/.test(sh('dumpsys window | grep mCurrentFocus')))
await tapId('permission_allow_foreground_only_button'); const on = await until(async () => (await page.locator('.rec.on').count()) === 1, 12000); check('it records', !!on, on ? '' : await page.locator('.record').innerText()); await wait(3000); shot('23-recording')
await page.locator('.flow .foot .go').click(); await wait(1200); check('the recording can be heard', (await page.locator('.record .tap').count()) === 1); await page.locator('.record .tap').click().catch(() => {}); await wait(1200); check('it plays', Number(await page.locator('.record .tap').evaluate((x) => x.style.getPropertyValue('--p')).catch(() => 0)) > 0); shot('24-mark')
await back(); check('the microphone is free again', !/Session.*active:\s*true/i.test(sh('dumpsys audio | grep -A3 -i "RecordActivityMonitor"')))
await back(); await back(); await back(); await page.locator('.row', { hasText: 'الأربعون النووية' }).click(); check('the Forty are listed', (await page.locator('main section .row').count()) === 42); await page.locator('main section .row').nth(18).click(); await wait(500); shot('25-forty'); check('a hadith lesson opens without internet', /احفظ الله/.test(await h1()))

// the games, still without internet: the race runs, and a stop of the journey is played to its end
const { journeys } = JSON.parse(readFileSync('src/content/play.json')), answers = new Map(journeys[0].stops[0].qs.map((q) => [q.q.ar, q.o[0].ar]))
await tab(5); await page.locator('.tiles').waitFor(); await wait(500); shot('26-games'); await page.locator('.t-race').click(); await page.locator('.foot .go').click(); await wait(1200); shot('27-race'); await page.locator('.say.yes').click()
const t1 = await page.locator('.secs').innerText(); await wait(2500); check('the race counts down', t1 !== (await page.locator('.secs').innerText())); await back(); check('back leaves the game', (await page.locator('.tiles').count()) === 1)
const { people, said } = JSON.parse(readFileSync('src/content/play.json'))
await page.locator('.t-who').click(); await page.locator('.foot .go').click(); await wait(500); await page.locator('.hintbar .line').click(); await wait(500); shot('31-who')
const clues = await page.locator('.clues li').allInnerTexts(), him = people.find((x) => x.clue.ar === clues[0]) ?? {}; await page.locator('.names button', { hasText: him.name?.ar }).first().click(); await wait(500); shot('32-who-story'); check('a person is found and the story opens', (await page.locator('.met').innerText()).includes(him.name.ar) && (await page.locator('.verdict.yes').count()) === 1); await back()
await page.locator('.t-said').click(); await page.locator('.foot .go').click(); await wait(600); shot('33-narrator'); const text = await page.locator('.hadith p').first().innerText(), one = said.find((x) => x.ar === text), teller = people.find((x) => x.id === one?.who)?.name.ar
await page.locator('.names button', { hasText: teller }).first().click(); await wait(500); shot('34-narrator-done'); check('the narrator is found', (await page.locator('.names .yes').innerText()) === teller, teller); await back()
await page.locator('.jrow').first().click(); await wait(600); shot('28-map'); await page.locator('.stop').first().click(); await wait(600); shot('29-stop'); await page.locator('.rise > .go').click(); await wait(500)
for (let i = 0; i < 9 && (await page.locator('.play .ask').count()); i++) { const want = answers.get(await page.locator('.play .ask').innerText()); await page.locator('.opts .pickone', { hasText: want }).first().click(); await page.locator('.play > .go').click(); await wait(400) }
await page.locator('.after').waitFor(); await wait(500); shot('30-after'); const won = await page.evaluate(() => JSON.parse(localStorage['athar.v1']).play.stars.hj1); check('a stop is won and kept without internet', won === 3, String(won)); check('every question has its story', (await page.locator('.review details').count()) === answers.size)
await page.locator('.foot .quiet').click(); await wait(400); await back()
// the mushaf without internet: it opens where it was left, turns with a swipe, and explains a word
await tab(1); await leaf(604); check('the mushaf opens where it was left', (await kept()).page === 604)
await page.locator('.m-where').click(); await wait(400); await page.locator('.rise .find').fill('67'); await page.locator('.m-list .row').first().click(); await leaf(562); shot('38-mulk'); check('any page opens without internet', true)
const px = await page.evaluate(() => devicePixelRatio), size = await page.evaluate(() => [innerWidth, innerHeight]); sh(`input swipe ${Math.round(size[0] * 0.25 * px)} ${Math.round(size[1] * 0.45 * px)} ${Math.round(size[0] * 0.8 * px)} ${Math.round(size[1] * 0.45 * px)} 180`); await leaf(563).catch(() => {}); check('a finger to the right turns to the next page', (await kept()).page === 563, JSON.stringify(await kept())); shot('39-swiped')
sh(`input tap ${Math.round(size[0] * 0.5 * px)} ${Math.round(size[1] * 0.4 * px)}`); await wait(1500); shot('40-word'); check('a tap opens the card', (await page.locator('.m-tabs [aria-selected=true]').count()) === 1 && (await page.locator('.m-mean').innerText()).length > 20); await page.locator('.rise .m-tabs button').nth(1).click(); await wait(400); shot('41-tafsir'); await back(); check('back closes the card', (await page.locator('.rise').count()) === 0 && (await page.locator('main.mushaf').count()) === 1)
await page.locator('header .x').nth(1).click(); await wait(400); await page.locator('.rise fieldset').first().locator('button').nth(1).click(); await back(); await wait(900); shot('42-larger'); await page.locator('header .x').nth(1).click(); await wait(400); await page.locator('.rise fieldset').first().locator('button').first().click(); await back()
sh('svc wifi enable; svc data enable')

// restart of the phone
sh('settings put global hide_error_dialogs 1')
adb('reboot'); await wait(15000); adb('wait-for-device'); await until(async () => sh('getprop sys.boot_completed') === '1', 240000); await wait(20000); adb('root'); await wait(3000); adb('wait-for-device')
const alarms = await until(async () => { const x = (sh('dumpsys alarm').match(new RegExp(`${PKG}`, 'g')) ?? []).length; return x > 100 ? x : null }, 60000); check('reminders survive a restart', !!alarms, `${alarms} mentions`)

// no internet
// The emulator's own System UI is slow after a restart and its "isn't responding" box would take the back key.
sh('settings put global hide_error_dialogs 1'); sh('svc wifi disable; svc data disable'); await wait(2000); sh('input keyevent 224; wm dismiss-keyguard'); start(); await connect(); await page.locator('nav').waitFor(); await me()
check('settings kept', (await page.locator('.remind .chips [aria-pressed=true]').count()) === 2); await tab(4); await page.locator('.row', { hasText: 'حاسبة الزكاة' }).click(); check('works without internet', (await page.locator('.zakat').count()) === 1); await wait(500); shot('10-offline')
await back(); await me(); await page.locator('.link').first().click(); await wait(1500); shot('11-privacy'); check('privacy page opens', /سياسة الخصوصية/.test(await h1())); await back(); check('and closes', !!(await until(async () => (await page.locator('nav').count()) === 1)))
console.log(fails.length ? `FAILED: ${fails.join(', ')}` : 'All checks passed'); await device.close(); process.exit(fails.length ? 1 : 0)
