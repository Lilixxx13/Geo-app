import type { MouseEvent } from 'react'

/* Podwójne tapnięcie nie może wcisnąć przycisku, który właśnie pojawił się pod palcem. */
let doKiedy = 0
export const wstrzymaj = (ms = 350) => { doKiedy = performance.now() + ms }
export const zaWczesnie = () => performance.now() < doKiedy
/** Dla elementu, w którym zmieniają się przyciski: kliknięcia tuż po zmianie są pomijane. */
export const ochrona = { onClickCapture: (e: MouseEvent) => { if (zaWczesnie()) { e.preventDefault(); e.stopPropagation() } } }
