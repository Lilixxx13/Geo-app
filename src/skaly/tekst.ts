/* Rozbiera odpowiedź ucznia na słowa i ustala, które są zaprzeczone, a które mówią o innej skale.
 * Każde słowo pamięta swoje miejsce w oryginale, żeby można było zacytować fragment. */
import { odleglosc, uprosc } from '../nauka/nazwy.ts'

export interface Slowo {
  s: string
  /** słowo jest zaprzeczone: „bez warstw”, „warstw nie widać” */
  nie: boolean
  od: number
  do: number
  /** numer członu zdania (od przecinka do przecinka, od „ale” do „ale”) */
  c: number
  /** przypuszczenie: „w rwącej rzece by nie opadł” */
  by?: boolean
}
interface Surowe extends Slowo { znak?: 'koniec' | 'przerwa'; /** „niespojony”: przeczenie dotyczy tylko tego słowa */ tylko?: boolean }

const zbior = (t: string) => new Set(t.split(/\s+/).filter(Boolean))
const zPoczatku = (t: string) => new RegExp('^(?:' + t.trim().split(/\s+/).join('|') + ')$')

const SKROTY = zbior('tward lupl kryszt barw np m in tj itd itp tzn tzw temp cisn pow ok tw min max ew tys mln wg ang lac')
const ROZWIN: Record<string, string> = {
  tward: 'twardosc', lupl: 'lupliwosc', kryszt: 'krysztaly', barw: 'barwa', szklany: 'szklisty', szklana: 'szklista', szklane: 'szkliste', szklanym: 'szklistym', szklanego: 'szklistego',
  temp: 'temperatura', cisn: 'cisnienie', pow: 'powierzchnia', tw: 'twardosc', caco: 'weglan', wegla: 'wegiel',
  milimetr: 'mm', milimetra: 'mm', milimetry: 'mm', milimetrow: 'mm', milimetrami: 'mm', milimetrowe: 'mm', centymetr: 'cm', centymetra: 'cm', centymetry: 'cm', centymetrow: 'cm', centymetrowe: 'cm', wiekrze: 'wieksze', wiekrza: 'wieksza', bombelki: 'babelki', bombelkow: 'babelkow', bombelkami: 'babelkami',
}
const WZORY: Record<string, string> = { 'camg(co3)2': 'weglan magnezu', caco3: 'weglan', mgco3: 'magnezu', sio2: 'kwarcu', caso4: 'siarczan', fes2: 'siarczek', co2: 'dwutlenek', h2o: 'woda', nacl: 'chlorek', kcl: 'chlorek', hcl: 'kwas', mg: 'magnez' }
/** „niema”, „niereaguje”: przeczenie sklejone z czasownikiem albo przymiotnikiem. */
const SKLEJONE = zPoczatku('ma maja widac widocz.* widzi.* burz.* reag.* pal[iae].* rozpuszcz.* rys.* plywa.* pien.* musuj.* syczy przepuszcz.* spojon.* scement.* sklej.* zlepion.* zlaczon.* polaczon.* zwiazan.* wysort.* posort.* uwarstw.* warstw.* przezrocz.* przeswit.* przejrz.* tward.* rozloz.* jest sa zawiera.* posiada.* dzieli.* lupi.* blyszcz.* lsni.* zdaz.* uporzadk.* ulozon.* uklada.* obtocz.* dostrzeg.* rozrozn.* zauwaz.* obecn.* powst.* styg.* zastyg.* magmow.* osadow.* jawno.* porowat.* zbyt pal.* zaokragl.* wielk.* lsni.* metal.* trzyma.*')
const CZAS_SKLEJONY = zPoczatku('ma maja widac widzi.* burzy reaguj[ea] pali plywa pieni musuje syczy rysuj[ea] jest sa zawiera.* posiada.* dzieli lupi.* blyszcz[ya].? lsni zdaz.* powst.* styg.* zastyg.* trzyma.*')
const PRZECZY = zbior('nie bez brak braku brakuje ani zaden zadna zadne zadnych zadnej zadnego pozbawiony pozbawiona pozbawione zero')
const PRZERWA = zbior('ale lecz natomiast tylko jednak a za bo poniewaz gdyz wiec dlatego czyli ktory ktora ktore ktorych ktorej w-ktorym zeby aby dzieki przez choc chociaz zas jedynie przy-czym ponadto dodatkowo poza oprocz')
/** Czasownik osobowy kończy zasięg przeczenia: „nie burzy się i jest twarda”. */
const CZASOWNIK = zPoczatku('ma maja mial[aoy]? miec jest sa byl[aoy]? widac widzimy widze burzy reaguj[ea] rysuj[ea] sklada zawiera zawieraja posiada posiadaja pali powstaj[ea] powstal[aoy]? dzieli peka tworzy tworza rozpuszcza blyszczy blyszcza lsni plywa styg.* zastyg.* krzep.* urosl.* zdazyl.* wystepuj[ea] leza lezy uklada ukladaja wyglada przypomina brudzi zostawia mozna daje wydostal.* wyplynel.* osadz[ai].* laczy trzyma.* rozpada lupie rosn.* .{3,}(?:esz|isz|ysz|emy|imy|ymy)')
/** Po tych słowach dopełnienie stoi zwykle przed przeczeniem: „warstw nie ma”, „kryształów nie widać gołym okiem”. */
const ISTNIENIE = zPoczatku('ma maja mial[aoy]? widac widze widzimy widoczn.* dostrzeg.* dostrzez.* dopatrz.* dojrz.* zobacz.* znajd.* uswiadcz.* rozrozn.* zauwaz.* posiada posiadaja zawiera zawieraja wystepuj[ea] stwierdz.* obecn.* da mozna jest')
const WYPELNIACZ = zbior('golym okiem gola oko tu tutaj tam w niej nim sie wcale prawie juz na zdjeciu przy pod lupa lupy lupe ogole zupelnie takich jak takiej nawet bliska praktycznie zadnego przyrzadu zobaczyc dostrzec zauwazyc albo lub rozroznic odroznic widac widoczne widoczna widocznych to jest sa tego tej ze soba osobno pojedynczo')
/** Dopełniacze, które po przecinku ciągną przeczenie dalej: „nie ma warstw, smug, pęcherzyków”. */
const DALEJ = zbior('warstw warstewek smug smugow paskow pasow krysztalow krysztalkow ziaren ziarenek skamienialosci muszli pecherzykow dziurek dziur porow lupliwosci polysku blysku kwarcu skaleni skalenia miki amfiboli spoiwa zylek uporzadkowania kierunku reakcji piany babelkow lyszczykow mineralow szczatkow')

/** Nazwy skał i minerałów w odmianie, do wyłapania porównań. */
const NAZWY: [string, RegExp][] = ([
  ['granit', 'granit(u|em|ow|y|owi)? granicie'], ['sjenit', 'sjenit(u|em|y|ow|owi)? sjenicie'], ['dioryt', 'dioryt(u|em|y|ow|owi)? diorycie'], ['gabro', 'gabb?r(o|a|em|ze|u)'], ['bazalt', 'bazalt(u|em|y|ow|owi)? bazalcie'],
  ['andezyt', 'andezyt(u|em|y|ow|owi)? andezycie'], ['porfir', 'porfir(u|em|y|ow|owi)? porfirze ryolit(u|em)? ryolicie'], ['pumeks', 'pumeks(u|em|y|ow|owi|ie)?'], ['obsydian', 'obsydian(u|em|y|ow|owi|ie)?'], ['tuf', 'tuf(u|em|y|ow|owi|ie)?'],
  ['zwir', 'zwir(u|em|y|ow|owi)? zwirze'], ['piasek', 'pias(ek|ku|kiem|ki|kow|kowi)'], ['zlepieniec', 'zlepie(niec|nca|ncem|ncu|ncow|nce)'], ['piaskowiec', 'piaskow(iec|ca|cem|cu|cow|ce|cowi)'], ['ilowiec', 'ilow(iec|ca|cem|cu|cow|ce)'],
  ['less', 'less(u|em|y|ow|owi|ie)?'], ['glina', 'glin(a|y|ie|e|a)'], ['wapien', 'wapie(n|nia|niem|niu|nie|ni|niowi)'], ['kreda', 'kred(a|y|zie|e)'], ['wegiel', 'weg(iel|la|lem|lu|le|li)'], ['torf', 'torf(u|em|y|ow|ie|owi)?'],
  ['sol', 'sol(i|a)?'], ['gips', 'gips(u|em|y|ow|ie|owi)?'], ['dolomit', 'dolomit(u|em|y|ow|owi)? dolomicie'], ['trawertyn', 'trawertyn(u|em|y|ow|ie|owi)?'], ['gnejs', 'gnejs(u|em|y|ow|ie|owi)?'], ['marmur', 'marmur(u|em|y|ow|owi)? marmurze'],
  ['lupek', 'lup(ek|ka|kiem|ku|ki|kow|kowi)'], ['kwarcyt', 'kwarcyt(u|em|y|ow|owi)? kwarcycie'], ['brekcja', 'brekcj(a|i|e)'],
  ['kwarc', 'kwarc(u|em|e|ow|owi)?'], ['ortoklaz', 'ortoklaz(u|em|y|ow|ie|owi)? skale(n|nia|niem|niu|nie|ni|niowi)'], ['muskowit', 'muskowit(u|em|y|ow|owi)? muskowicie'], ['biotyt', 'biotyt(u|em|y|ow|owi)? biotycie'], ['kalcyt', 'kalcyt(u|em|y|ow|owi)? kalcycie'],
  ['oliwin', 'oliwin(u|em|y|ow|ie|owi)?'], ['amfibol', 'amfibol(u|em|e|i|owi)?'], ['piryt', 'piryt(u|em|y|ow|owi)? pirycie'], ['topaz', 'topaz(u|em)?'], ['diament', 'diament(u|em)?'], ['zloto', 'zlota'], ['mika', 'mik(a|i|e)'], ['apatyt', 'apatyt(u|em)?'], ['fluoryt', 'fluoryt(u|em)?'], ['korund', 'korund(u|em)?'], ['talk', 'talk(u|iem)?'],
] as [string, string][]).map(([id, r]) => [id, new RegExp('^(?:' + r.split(' ').join('|') + ')$')])
const nazwa = (s: string) => NAZWY.find(([, r]) => r.test(s))?.[0]
/** Przymiotniki należące do nazwy: „węgiel brunatny”, „sól kamienna”. */
const DOPISEK: Record<string, RegExp> = { wegiel: /^(brunatn|kamienn)/, sol: /^kamienn/, lupek: /^(lyszczyk|ilast|krystal|mikow)/, glina: /^(lodowc|zwalow|moren)/, tuf: /^wulkan/, kwarc: /^$/ }
const ktora = (c: Surowe[], i: number) => { const n = nazwa(c[i]?.s ?? ''), d = c[i + 1]?.s ?? ''; return n === 'wegiel' && /^kamienn/.test(d) ? 'wegiel-kamienny' : n === 'wegiel' && /^brunatn/.test(d) ? 'wegiel-brunatny' : n }
const MINERALY = zbior('kwarc ortoklaz muskowit biotyt kalcyt oliwin amfibol piryt topaz diament zloto mika apatyt fluoryt korund talk')
const MOHS: Record<string, number> = { talk: 1, gips: 2, kalcyt: 3, fluoryt: 4, apatyt: 5, ortoklaz: 6, kwarc: 7, topaz: 8, korund: 9, diament: 10 }
const MIANOWNIK = zbior('granit sjenit dioryt gabro bazalt andezyt porfir pumeks obsydian tuf zwir piasek zlepieniec piaskowiec ilowiec less glina wapien kreda wegiel torf sol gips dolomit trawertyn gnejs marmur lupek kwarcyt kwarc ortoklaz skalen muskowit biotyt kalcyt oliwin amfibol piryt tamten tamta tamte')
const POROWNANIE = zbior('niz jak do od podobny podobna podobnie z ze zamiast wobec')
const KONTRAST = zPoczatku('przeciwienstw.* odroznieni.* odrozni.* rozni.* inacz.* inn[aeyi].* porownan.* zamiast')
const WTRACENIE = /^(ktor|gdzie|bo tam|w ktor|z ktor|bo on)/

const LICZBY: Record<string, number> = { jeden: 1, jedna: 1, jednym: 1, jednej: 1, jednego: 1, dwa: 2, dwie: 2, dwoch: 2, dwu: 2, dwom: 2, trzy: 3, trzech: 3, trojka: 3, cztery: 4, czterech: 4, piec: 5, pieciu: 5, szesc: 6, szesciu: 6, siedem: 7, siedmiu: 7, siodemka: 7, osiem: 8, osmiu: 8, dziewiec: 9, dziewieciu: 9, dziesiec: 10, kilka: 5, kilku: 5, pare: 3, paru: 3, kilkanascie: 15 }
export const liczba = (s: string): number | null => (/^\d+(\.\d+)?$/.test(s) ? Number(s) : LICZBY[s] ?? null)

/** „jasnożółty”, „ciemnobrązowa”: dwie barwy w jednym słowie. */
const ZLOZONE = /^(czekoladowo|jasno|ciemno|blado|szaro|czarno|bialo|rozowo|zielono|brunatno|zolto|srebrzysto|brazowo|kremowo|czerwono)((?:czarn|szar|bial|rozow|czerwon|braz|brunat|zolt|krem|bezow|zielon|niebiesk|srebr|zlot|fiolet).*)$/
function tokeny(t: string): Surowe[] {
  const w: Surowe[] = []
  for (const m of t.matchAll(/CaMg\(CO3\)2|(?:CaCO|SiO|CaSO|FeS|MgCO|CO|H)[2-4₂₃₄]O?|NaCl|KCl|HCl|Mg(?=\P{L}|$)|\d+(?:[.,]\d+)?|\p{L}+|[<>≤≥]|\s[-–—]+\s|[–—]|[.,;:!?()\n]/giu)) {
    const x = m[0], od = m.index, k = od + x.length, dodaj = (s: string) => w.push({ s, nie: false, od, do: k, c: 0 })
    if (/^[.;!?\n]$/.test(x)) {
      if (x === '.' && w.length && !w[w.length - 1].znak && SKROTY.has(uprosc(t.slice(w[w.length - 1].od, w[w.length - 1].do)))) continue
      w.push({ s: '', nie: false, od, do: k, c: 0, znak: 'koniec' })
    } else if (/^\s*[,:()–—-]+\s*$/.test(x)) w.push({ s: '', nie: false, od, do: k, c: 0, znak: 'przerwa' })
    else if (/[<≤]/.test(x)) dodaj('ponizej')
    else if (/[>≥]/.test(x)) dodaj('ponad')
    else if (WZORY[x.replace(/[₂₃₄]/g, (y) => String('₂₃₄'.indexOf(y) + 2)).toLowerCase()]) for (const y of WZORY[x.replace(/[₂₃₄]/g, (q) => String('₂₃₄'.indexOf(q) + 2)).toLowerCase()].split(' ')) dodaj(y)
    else if (/^\d/.test(x)) dodaj(x.replace(',', '.'))
    else {
      const s = uprosc(x).replace(/(.)\1{2,}/g, '$1').replace(/^cieniu[ts].*$/, 'cienkie').replace(/^bielu[ts]/, 'bialu'), r = ROZWIN[s] ?? s
      if (r.startsWith('nie') && r.length > 4 && !/^niewielk/.test(r) && SKLEJONE.test(r.slice(3))) { const y = r.slice(3); dodaj('nie'); if (!CZAS_SKLEJONY.test(y)) w[w.length - 1].tylko = true; dodaj(ROZWIN[y] ?? y) }
      else if (ZLOZONE.test(r)) { const [, a, b] = ZLOZONE.exec(r)!; dodaj(a); dodaj(b) }
      else if (r.startsWith('bez') && /^bez(warstw|lupliw|krysztal|reakcj|polysk|smug)/.test(r)) { dodaj('bez'); dodaj(r.slice(3)) }
      else if (r) dodaj(r)
    }
  }
  return w
}

const NIE_O_SKALE = /^(spraw[aey]?$|pytani|zadani|przeszlosc|orzech$|jazda$|okular|spokoj$|nerwy|humor)/
/** Usuwa zwroty z „nie”, które niczego nie zaprzeczają. */
const PUSTE = ['nie wiem', 'nie mam pojecia', 'nie pamietam', 'nie jestem pewna', 'nie jestem pewny', 'nie ma watpliwosci', 'nie da sie ukryc', 'nie da sie pomylic', 'nie mozna pomylic', 'nie da sie ukryc', 'bez watpienia', 'bez problemu', 'bez trudu', 'bez lupy', 'bez mikroskopu', 'nie potrzeba lupy', 'nie trzeba lupy', 'nie potrzeba mikroskopu', 'nie trzeba mikroskopu', 'nie bez powodu', 'nie tylko', 'nie bylo watpliwosci', 'nie pali mi sie', 'nie wszystko zloto'].map((x) => x.split(' '))

/** Dzieli tekst na zdania złożone ze słów, które mówią o ocenianej skale. `wlasne`: nazwy ocenianej skały; `zInnych`: nazwa innej skały może być częścią odpowiedzi (gnejs z granitu). */
export function rozbierz(tekst: string, wlasne: Set<string>, popraw: (s: string) => string, zInnych: boolean): Slowo[][] {
  let w = tokeny(tekst)
  for (const x of w) if (!x.znak && liczba(x.s) === null && !nazwa(x.s) && !PRZECZY.has(x.s) && !PRZERWA.has(x.s)) x.s = popraw(x.s)
  // „ciemna sprawa”, „twardy orzech do zgryzienia”: to nie o skale
  w = w.filter((_, i) => ![-2, -1, 0, 1].some((d) => w[i + d] && NIE_O_SKALE.test(w[i + d].s) && !w.slice(Math.min(i, i + d), Math.max(i, i + d)).some((y) => y.znak)))
  for (const p of PUSTE) for (let i = 0; i + p.length <= w.length; i++) if (p.every((y, j) => w[i + j].s === y)) w.splice(i, p.length)

  const zdania: Surowe[][] = [[]]
  for (const x of w) { if (x.znak === 'koniec') zdania.push([]); else zdania[zdania.length - 1].push(x) }
  const wynik: Slowo[][] = []
  for (const z of zdania) {
    // człony zdania: od przecinka do przecinka
    let czl: Surowe[][] = [[]]
    for (const x of z) { if (x.znak) czl.push([]); else czl[czl.length - 1].push(x) }
    czl = pominInne(czl.filter((c) => c.length), wlasne, zInnych)
    let ciag = false, odwroc = false, nr = 0
    for (const c of czl) {
      const o = odwroc
      odwroc = false
      // „nie jest tak, że…”, „nieprawda, że…”: odwraca sens tego, co dalej
      const i = c.findIndex((x, q) => (x.s === 'nie' && ((c[q + 1]?.s === 'jest' && c[q + 2]?.s === 'tak') || c[q + 1]?.s === 'prawda' || c[q + 1]?.s === 'mozna' && c[q + 2]?.s === 'powiedziec')) || x.s === 'nieprawda')
      if (i >= 0) { const d = c[i].s === 'nieprawda' ? 1 : c[i + 1].s === 'prawda' ? 2 : 3; c.splice(i, d + (c[i + d]?.s === 'ze' ? 1 : 0)); if (c.length <= i) odwroc = true; else { zaprzecz(c, false); ciag = false; odwrotnie(c.slice(i)) } }
      else { ciag = zaprzecz(c, ciag); if (o) { odwrotnie(c); ciag = false } }
      if (c.some((x) => x.s === 'by' || /l[aoy]?by$/.test(x.s))) {
        for (const x of c) x.by = true
        // „bez zwierząt by go nie było”: czyli zwierzęta były
        if (c.some((x) => /^(bez|gdyby)$/.test(x.s)) && c.some((x) => x.s === 'nie')) for (const x of c) x.nie = false
      }
      nr++
      for (const x of c) { if (PRZERWA.has(x.s)) nr++; x.c = nr }
    }
    w = czl.flat()
    if (w.length) wynik.push(w)
  }
  return wynik
}

/** „Nieprawda, że kwas nie działa” znaczy, że działa; „nieprawda, że działa” znaczy, że nie działa. */
const odwrotnie = (c: Slowo[]) => { const n = !c.some((x) => x.nie); for (const x of c) x.nie = n }

/** Wycina to, co uczeń mówi o innych skałach: „w przeciwieństwie do gnejsu, który ma smugi”, „a granit jest jasny”, „to nie bazalt”. */
function pominInne(czl: Surowe[][], wlasne: Set<string>, zInnych: boolean): Surowe[][] {
  const w: Surowe[][] = [], mineral = [...wlasne].some((x) => MINERALY.has(x))
  const obca = (c: Surowe[], i: number) => { const n = ktora(c, i); return n && !wlasne.has(n) && (!mineral || MINERALY.has(n)) ? n : undefined }
  let kontrast = false, gdyby = false
  for (const pelny of czl) {
    let c = pelny
    if (kontrast && WTRACENIE.test(c.slice(0, 2).map((x) => x.s).join(' '))) continue
    kontrast = false
    if (c.some((x) => x.s === 'gdyby') || (c[0].s === 'jakby' && c.some((x) => CZASOWNIK.test(x.s)))) { gdyby = true; continue }
    if (gdyby && c.some((x) => /^(by|toby)$|l(a|o|y)?by$/.test(x.s))) { gdyby = false; const i = c.findIndex((x) => x.s === 'a' || x.s === 'ale'); if (i < 0) continue; c = c.slice(i) }
    gdyby = false
    // podział członu na części przy „a”, „ale”, „natomiast”
    const cz: Surowe[][] = [[]]
    for (const x of c) { if (/^(a|ale|lecz|natomiast|zas|bo|gdy|podczas)$/.test(x.s) && cz[cz.length - 1].length) cz.push([]); cz[cz.length - 1].push(x) }
    const zostaje: Surowe[] = []
    for (const k of cz) {
      const p = k.findIndex((x) => !/^(a|ale|lecz|natomiast|zas|bo|gdy|podczas|to|sam|taki|zwykly|prawdziwe|np|tylko|i)$/.test(x.s))
      if (p >= 0 && !zInnych) {
        const n = obca(k, p), obcy = MIANOWNIK.has(k[p].s) && (!!n || /^tamt/.test(k[p].s)) || (mineral && k[p].s === 'zloto' && !/^glup/.test(k[p + 1]?.s ?? '')), orzeka = k.slice(p + 1).some((x) => CZASOWNIK.test(x.s) || /^(nie|to|bez|by)$/.test(x.s)) || /^(a|natomiast|zas)$/.test(k[0].s)
        const wObcym = /^(w|u)$/.test(k[p].s) && !!k[p + 1] && !!obca(k, p + 1) && !MINERALY.has(obca(k, p + 1)!)
        // „kwarc jest widoczny”, „skaleń ma różową barwę” to opis skały, więc minerał jako podmiot zostaje, chyba że oceniany jest minerał
        if ((obcy && orzeka && (!n || !MINERALY.has(n) || mineral)) || wObcym) continue
      }
      for (let i = 0; i < k.length; i++) {
        // „w przeciwieństwie do niego”, „w odróżnieniu od brunatnego”
        if (/^(do|od)$/.test(k[i].s) && /^(przeciwienstw|odroznieni|porownan)/.test(k[i - 1]?.s ?? '') && !obca(k, i + 1)) { kontrast = true; i++; continue }
        // „więcej ciepła niż brunatny”: mowa o drugim węglu
        if (/^(brunatn|kamienn)/.test(k[i].s) && /^(niz|od|jak)$/.test(k[i - 1]?.s ?? '') && [...wlasne].some((x) => x.startsWith('wegiel'))) continue
        // sama nazwa ocenianej skały („to węgiel brunatny”) nie jest cechą
        const sama = ktora(k, i)
        if (!zInnych && sama && wlasne.has(sama)) { if (DOPISEK[sama.split('-')[0]]?.test(k[i + 1]?.s ?? '')) i++; continue }
        const n = obca(k, i)
        if (n) {
          const dopisek = DOPISEK[n.split('-')[0]]?.test(k[i + 1]?.s ?? '') ? 1 : 0
          const przed = k.slice(Math.max(0, i - 4), i).map((x) => x.s), ost = przed[przed.length - 1], przedost = przed[przed.length - 2]
          const kontr = przed.some((x) => KONTRAST.test(x))
          if (ost === 'nie' && (i < 2 || /^(to|jest|a|ale|bo)$/.test(przedost ?? ''))) { zostaje.splice(-1); i += dopisek; continue }
          // „twardszy od apatytu” zostaje jako porównanie twardości
          const wzgl = MOHS[n], znak = przed.some((x) => /^twardsz/.test(x)) ? '>' : przed.some((x) => /^mieksz/.test(x)) ? '<' : ''
          if (wzgl && znak && /^(od|niz)$/.test(ost ?? '')) zostaje.push({ ...k[i], s: 'tw' + znak + wzgl })
          if (/^(w|we|na)$/.test(ost ?? '') && /^(niz|jak)$/.test(przedost ?? '')) { zostaje.splice(-1); i += dopisek; continue }
          if (kontr || ost === 'niz' || ost === 'jak' || (POROWNANIE.has(ost ?? '') && przed.some((x) => /^podobn|^porown/.test(x))) || (/^(od|niz)$/.test(ost ?? '') && przed.some((x) => /(sz|ejsz)(y|a|e|ej)$|bardziej|mniej/.test(x)))) { kontrast = true; i += dopisek; continue }
          if ((i > 0 && nazwa(k[i - 1].s) && kontrast) || (ost === 'i' && kontrast)) { i += dopisek; continue }
        }
        zostaje.push(k[i])
      }
    }
    if (zostaje.length) w.push(zostaje)
  }
  return w
}

/** Zaznacza słowa objęte przeczeniem. Zwraca true, gdy przeczenie dochodzi do końca członu i może ciągnąć się po przecinku. */
function zaprzecz(c: Surowe[], ciag: boolean): boolean {
  const s = c.map((x) => x.s), n = c.length
  let dalej = false
  if (ciag && DALEJ.has(s[0]) && !s.some((x) => CZASOWNIK.test(x))) {
    for (let i = 0; i < n && !PRZERWA.has(s[i]); i++) { c[i].nie = true; dalej = i === n - 1 }
  }
  for (let i = 0; i < n; i++) {
    if (!PRZECZY.has(s[i]) || (s[i] === 'nie' && s[i + 1] === 'tylko')) continue
    const rzeczownikowe = s[i] !== 'nie'
    if (rzeczownikowe && c[i].nie && !/^(ani|zad)/.test(s[i])) { // „nie jest pozbawiona pęcherzyków”
      for (let j = i + 1; j < n; j++) c[j].nie = false
      continue
    }
    if (c[i].tylko) { if (c[i + 1]) c[i + 1].nie = true; if (!ISTNIENIE.test(s[i + 1] ?? '')) continue }
    // „a paznokieć nie”, „kwarcu ani śladu”: przeczenie dotyczy tego, co stoi przed nim
    if ((s[i] === 'nie' && (i === n - 1 || PRZERWA.has(s[i + 1]))) || (s[i] === 'ani' && /^(slad|troch|gram|odrobin|jedn|widu)/.test(s[i + 1] ?? '') && (i + 2 >= n || PRZERWA.has(s[i + 2])))) { for (let q = i - 1; q >= 0 && !PRZERWA.has(s[q]); q--) c[q].nie = true; continue }
    // „wiatr nie miał z tym nic wspólnego”
    if (s[i] === 'nie' && /^mi?a/.test(s[i + 1] ?? '') && s.slice(i + 2, i + 7).some((x) => x.startsWith('wspoln'))) { for (let q = i - 1; q >= 0 && !PRZERWA.has(s[q]) && !/^(i|oraz)$/.test(s[q]); q--) c[q].nie = true }
    let j = i + 1, ile = 0
    for (; j < n; j++) {
      if (PRZERWA.has(s[j]) || (PRZECZY.has(s[j]) && s[j] !== 'zadnych' && s[j] !== 'zadnej' && s[j] !== 'zadnego' && j > i + 1)) break
      if (/^(i|oraz|lub|albo)$/.test(s[j]) && s.slice(j + 1, j + 3).some((x) => CZASOWNIK.test(x))) break
      if (rzeczownikowe && /^(z|ze|o|w|na|po|przy|pod)$/.test(s[j]) && j > i + 1) break
      // „bez tlenu później zasypane”: dalej jest już mowa o czymś innym
      if (ile >= 1 && (/^(potem|pozniej|nastepnie|wtedy|dopiero|zostal[aoy]?)$/.test(s[j]) || (rzeczownikowe && /(an|on|yt)[aey]$/.test(s[j])))) break
      if (ile >= 1 && CZASOWNIK.test(s[j]) && !(ile === 1 && s[j - 1] === 'sie')) { if (!/^(miec|jest)$/.test(s[j])) break }
      if (++ile > 7) break
      c[j].nie = true
    }
    if (j >= n) dalej = true
    // „warstw nie widać”, „łupliwości brak”: przeczenie obejmuje to, co stoi przed nim
    const reszta = s.slice(i + 1, j)
    const wstecz = s[i] === 'nie' ? ISTNIENIE.test(s[i + 1] ?? '') && reszta.slice(1).every((x) => WYPELNIACZ.has(x)) : /^(brak|zero)/.test(s[i]) && reszta.every((x) => WYPELNIACZ.has(x))
    if (wstecz) for (let q = i - 1, l = 0; q >= 0 && l < 7; q--, l++) { if (PRZERWA.has(s[q]) || PRZECZY.has(s[q]) || (CZASOWNIK.test(s[q]) && l > 0)) break; c[q].nie = true }
  }
  return dalej
}

/** Naprawia literówki: słowo, którego nie ma w słowniku rdzeni, zamienia na najbliższy rdzeń. Rdzeń z „=” to całe słowo. */
export function poprawiacz(slownik: string[], zwykle: Set<string>) {
  const cale = new Set(slownik.filter((x) => x[0] === '=').map((x) => x.slice(1))), rdzenie = [...new Set(slownik.filter((x) => x[0] !== '='))]
  // „ma”, „w” i podobne to za mało, żeby uznać dłuższe słowo za znane
  const dlugie = rdzenie.filter((x) => x.length > 2)
  const kand: [string, boolean][] = [...rdzenie.filter((x) => x.length >= 5 && !/\d/.test(x)).map((x): [string, boolean] => [x, false]), ...[...cale].filter((x) => x.length >= 5).map((x): [string, boolean] => [x, true])]
  const znane = (s: string) => zwykle.has(s) || cale.has(s) || dlugie.some((x) => s.startsWith(x)), pamiec = new Map<string, string>()
  return (s: string): string => {
    if (s.length < 5 || /\d/.test(s) || znane(s)) return s
    const z = pamiec.get(s)
    if (z !== undefined) return z
    let naj = s, nd = 9
    for (const [x, calosc] of kand) {
      if (s.length < x.length - 1 || (calosc && s.length > x.length + 2)) continue
      // inna pierwsza litera: tylko jedna pomyłka, i to na samym początku słowa (szybkie sprawdzenie bez liczenia odległości)
      if (s[0] !== x[0] && (x.length < 7 || !(s.slice(1).startsWith(x.slice(1)) || s.slice(1).startsWith(x) || s.startsWith(x.slice(1)) || (s[1] + s[0] + s.slice(2)).startsWith(x)))) continue
      const d = calosc ? odleglosc(s, x) : Math.min(...[-1, 0, 1].map((q) => odleglosc(s.slice(0, x.length + q), x)))
      if (d <= (x.length >= 9 ? 2 : 1) && (s[0] === x[0] || (x.length >= 7 && d === 1)) && (d < nd || (d === nd && x.length > naj.length))) { naj = x; nd = d }
    }
    // „wtemperaturze”, „zkwasem”: przyimek sklejony ze słowem
    if (nd === 9 && /^[wzoi]/.test(s) && s.length > 6 && znane(s.slice(1))) naj = s.slice(1)
    pamiec.set(s, naj)
    return naj
  }
}
