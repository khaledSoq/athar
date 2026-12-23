import { Coordinates, Qibla } from 'adhan'
import geomagnetism from 'geomagnetism'
import { kmBetween } from './cities'

export const KAABA = { lat: 21.4225241, lng: 39.8261818 }
type Point = { lat: number; lng: number }
/** Degrees from true north to the Ka'bah, along the shortest way. */
export const qiblaFrom = (p: Point) => Qibla(new Coordinates(p.lat, p.lng))
export const kmToKaaba = (p: Point) => kmBetween(p, KAABA)
/** How far magnetic north, which a compass shows, lies east of true north here. World Magnetic Model, on the phone. */
export const declination = (p: Point, on: Date) => geomagnetism.model(on, { allowOutOfBoundsModel: true }).point([p.lat, p.lng]).decl
export const trueHeading = (magnetic: number, p: Point, on: Date) => (magnetic + declination(p, on) + 360) % 360
/** Degrees to turn, from -180 to 180. Positive is to the right. */
export const turnTo = (heading: number, target: number) => ((((target - heading) % 360) + 540) % 360) - 180
/** Close enough to call it facing. Whoever is far from the Ka'bah faces its direction ('Umdat al-Fiqh, p. 23). */
export const FACING = 5
/** Nearer than this, an approximate place and a phone compass are too rough to trust. */
export const NEAR_KM = 25
export const pointOf = (deg: number) => (['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const)[Math.round(deg / 45) % 8]
