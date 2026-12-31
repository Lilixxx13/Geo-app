/* Postęp: trzymany na urządzeniu, a po zalogowaniu także na koncie. */
import { useSyncExternalStore } from 'react'
import { numerDnia, poOdpowiedzi, type Wpis } from './powtorki.ts'

export interface Postep {
  v: 1
  /** stan nauki każdej rzeczy, np. "rzeki:Wisła" */
  p: Record<string, Wpis>
  /** pomyłki: "warstwa|A|B" → ile razy A pomylono z B */
  m: Record<string, number>
  /** liczba odpowiedzi w danym dniu */
  dni: Record<string, number>
}
const KLUCZ = 'geo-app-postep'
export const pusty = (): Postep => ({ v: 1, p: {}, m: {}, dni: {} })

export function poprawny(x: any): Postep {
  const w = pusty()
  if (!x || typeof x !== 'object') return w
  const licz = (n: unknown): n is number => typeof n === 'number' && isFinite(n)
  for (const [k, s] of Object.entries<any>(x.p ?? {})) if (s && [s.l, s.d, s.o, s.z, s.t].every(licz)) w.p[k] = { l: Math.max(0, Math.min(6, s.l)), d: s.d, o: s.o, z: s.z, t: s.t }
  for (const pole of ['m', 'dni'] as const) for (const [k, n] of Object.entries(x[pole] ?? {})) if (licz(n)) w[pole][k] = n
  return w
}
/** Łączy postęp z dwóch urządzeń: dla każdej rzeczy wygrywa nowsza odpowiedź. */
export function polacz(a: Postep, b: Postep): Postep {
  const w: Postep = { v: 1, p: { ...a.p }, m: { ...a.m }, dni: { ...a.dni } }
  for (const [k, s] of Object.entries(b.p)) if (!w.p[k] || s.t > w.p[k].t) w.p[k] = s
  for (const pole of ['m', 'dni'] as const) for (const [k, n] of Object.entries(b[pole])) w[pole][k] = Math.max(w[pole][k] ?? 0, n)
  return w
}

let stan: Postep = pusty()
/** false, gdy przeglądarka nie pozwala zapisywać (np. tryb prywatny) */
export let zapisDziala = true
try { stan = poprawny(JSON.parse(localStorage.getItem(KLUCZ) ?? 'null')) } catch { /* uszkodzony zapis: zaczynamy od pustego */ }
const sluchacze = new Set<() => void>()
const poZmianie = new Set<() => void>()

function utrwal() { try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); zapisDziala = true } catch { zapisDziala = false } }
function ustaw(n: Postep, zewnetrzna = false) { stan = n; utrwal(); sluchacze.forEach((f) => f()); if (!zewnetrzna) poZmianie.forEach((f) => f()) }

export const postep = () => stan
export const usePostep = () => useSyncExternalStore((f) => { sluchacze.add(f); return () => sluchacze.delete(f) }, postep)
/** Wywoływane po każdej zmianie zrobionej na tym urządzeniu (używa tego zapis na koncie). */
export const naZmiane = (f: () => void) => { poZmianie.add(f); return () => { poZmianie.delete(f) } }

export function zapiszOdpowiedz(id: string, dobrze: boolean, pomylonoZ?: string): Wpis {
  const w = poOdpowiedzi(stan.p[id], dobrze), dz = String(numerDnia())
  const m = { ...stan.m }
  if (pomylonoZ) {
    const i = id.indexOf(':'), para = [id.slice(i + 1), pomylonoZ].sort((a, b) => a.localeCompare(b, 'pl')), k = `${id.slice(0, i)}|${para[0]}|${para[1]}`
    m[k] = (m[k] ?? 0) + 1
  }
  ustaw({ v: 1, p: { ...stan.p, [id]: w }, m, dni: { ...stan.dni, [dz]: (stan.dni[dz] ?? 0) + 1 } })
  return w
}
export function dolacz(b: Postep) { ustaw(polacz(stan, b), true) }
export function wyczysc() { ustaw(pusty(), true) }
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KLUCZ && e.newValue) { try { stan = polacz(stan, poprawny(JSON.parse(e.newValue))); sluchacze.forEach((f) => f()) } catch { /* pomijamy */ } } })
