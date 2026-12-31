/* Tworzy api/_kryteria.js: listę wymagań dla funkcji oceniającej przez AI. Uruchom po zmianie src/skaly/dane.ts: npm run kryteria */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { SKALY, wymagania, type Tryb } from '../src/skaly/dane.ts'

export function plik() {
  const w: Record<string, unknown> = {}
  for (const s of SKALY) {
    const t = (x: Tryb) => { const y = wymagania(s, x); return { kryteria: y.kryteria.map((k) => k.t), bledy: y.bledy.map((k) => k.t), wzor: y.wzor } }
    w[s.id] = { nazwa: s.n, opis: s.opis.map(([a, b]) => `${a}: ${b}`), cechy: t('cechy'), geneza: s.gen.length ? t('geneza') : null }
  }
  return `// Plik tworzony automatycznie (npm run kryteria). Nie edytuj ręcznie.\nexport default ${JSON.stringify(w, null, 1)}\n`
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL('../api/_kryteria.js', import.meta.url), plik())
