/* Fakty o skałach: co jest prawdą, a co fałszem. Dzięki nim każde nieprawdziwe twierdzenie z odpowiedzi da się wskazać.
 * Zapis wzorców jest opisany w ocena.ts. Skała spoza list „prawda” i „falsz” jest obojętna: nic się wtedy nie dzieje. */

const GL = 'granit sjenit dioryt gabro', WY = 'bazalt andezyt porfir pumeks obsydian tuf', OK = 'zwir piasek zlepieniec piaskowiec ilowiec less glina', OR = 'wapien kreda wegiel-kamienny wegiel-brunatny torf',
  CH = 'sol gips dolomit trawertyn', PR = 'gnejs marmur lupek kwarcyt', MI = 'kwarc ortoklaz muskowit biotyt kalcyt oliwin amfibol piryt', WEGLE = 'wegiel-kamienny wegiel-brunatny torf'
const WSZYSTKIE = [GL, WY, OK, OR, CH, PR, MI].join(' ')

import * as S from './slowa.ts'

export interface Fakt {
  gdzie: 'cechy' | 'gen' | 'oba'
  /** wzorce: uczeń twierdzi, że tak jest */
  tak: string[]
  /** wzorce: uczeń twierdzi, że tak nie jest */
  nie: string[]
  prawda: Set<string>
  falsz: Set<string>
  /** co powiedzieć, gdy twierdzi, że tak jest, a to nieprawda */
  mTak: string
  /** co powiedzieć, gdy zaprzecza prawdzie */
  mNie: string
  /** wzorce, przy których nie ma błędu */
  chyba: string[]
}
/** W tekstach: przed „//” wersja dla skały, po nim dla minerału; {N} to nazwa. */
const f = (gdzie: Fakt['gdzie'], tak: string[], nie: string[], prawda: string, falsz: string, mTak: string, mNie = '', chyba: string[] = [], obojetne = ''): Fakt => {
  const p = new Set(prawda.split(' ').filter(Boolean)), o = new Set(obojetne.split(' ')), z = (falsz === '*' ? WSZYSTKIE : falsz).split(' ').filter((x) => x && !p.has(x) && !o.has(x))
  return { gdzie, tak, nie, prawda: p, falsz: new Set(z), mTak, mNie, chyba }
}
const PAZNOK = 'paznok|paznokc', { ZIARNA, WIDAC, DUZE, MALE, ZASTYGA, POWOLI, SZYBKO, GLEBOKO, NA_WIERZCH, RYSUJE, NIE_RYSUJE } = S

export const FAKTY: Fakt[] = [
  // reakcja z kwasem i skład
  f('cechy', S.KWAS_BURZY, S.KWAS_NIC, 'wapien kreda marmur trawertyn kalcyt less', '*',
    '{N} nie burzy się pod wpływem kwasu solnego.', '{N} burzy się pod wpływem kwasu solnego, bo zawiera węglan wapnia.', [], 'dolomit zlepieniec piaskowiec ilowiec glina tuf zwir piasek'),
  f('cechy', ['~burz|reag|pien slab|ledwo|=prawie|delikatn'], [], '', 'wapien kreda marmur kalcyt', '{N} burzy się z kwasem solnym silnie, słabo reaguje dolomit.'),
  f('cechy', ['~burz|reag|pien|musuj siln|mocn|gwaltown|intensywn|bardzo|energiczn'], [], '', 'dolomit', '{N} reaguje z zimnym kwasem solnym słabo, silnie burzy się wapień.', '', ['proszk', 'sproszk', 'podgrz', 'goracy', 'goracym', 'cieply|cieplym']),
  f('cechy', ['weglan', 'zbudowan|sklada|zawiera|sklad kalcyt'], ['!weglan', '!kalcyt'], 'wapien kreda marmur trawertyn kalcyt less dolomit', '*', '{N} nie zawiera węglanu wapnia.', '{N} zawiera węglan wapnia.', ['siarczan'], 'zlepieniec piaskowiec ilowiec glina tuf zwir piasek bazalt wegiel-kamienny wegiel-brunatny'),
  f('cechy', ['kwarc'], ['!kwarc'], 'granit gnejs kwarcyt piaskowiec piasek', 'gabro sjenit bazalt wapien kreda marmur sol gips trawertyn obsydian', '{N} nie zawiera kwarcu albo ma go tylko śladowo.', '{N} zawiera kwarc.', ['kwarc malo|niewiel|prawie|sladow|mniej|odrobin|troch', 'rysuj kwarc', '~twardy|twarda|twardosc jak|=ma|=miec kwarc'], ''),
  f('cechy', ['skalen'], ['!skalen'], 'granit gnejs sjenit gabro dioryt', 'marmur wapien kreda kwarcyt sol gips obsydian trawertyn', '{N} nie zawiera skaleni.', '{N} zawiera skalenie.'),
  f('cechy', ['lyszczyk|=mika|=miki|=mike|=mika|biotyt|muskowit'], ['!lyszczyk', '!mika', '!miki', '!biotyt'], 'granit gnejs lupek', 'marmur wapien kreda sol gips obsydian bazalt trawertyn', '{N} nie zawiera łyszczyków.', '{N} zawiera łyszczyki.'),

  // budowa
  f('oba', ['jawnokryst', 'pelnokryst'], ['skrytokryst', 'afanit'], 'granit sjenit dioryt gabro gnejs', 'bazalt andezyt porfir pumeks obsydian', '{N} nie ma struktury jawnokrystalicznej.', '{N} ma strukturę jawnokrystaliczną: ziarna widać gołym okiem.'),
  f('cechy', ['gruboziarn', ZIARNA + ' ' + WIDAC + '|' + DUZE], ['drobnoziarn', 'drobnokryst', '!krysztal|!ziarn|!ziaren|!mineral', '!widac|!widoczn|!golym|mikroskop ' + ZIARNA, 'struktur szklist', ZIARNA + ' malutk|malenk|malenst|drobniutk'], GL + ' gnejs', 'bazalt obsydian pumeks',
    'Kryształów tej skały nie widać gołym okiem.', 'Ziarna minerałów tej skały widać gołym okiem.', ['rozn|jedn|podobn wielk', '!kwarc'], ''),
  f('cechy', ['krysztal|kryszt', 'krystaliczn'], ['!krysztal', '!kryszt', 'szklist struktur|budow'], '', 'obsydian', 'Obsydian to szkło: nie ma w nim kryształów.'),
  f('cechy', ['porfirow', 'prakryszt'], ['jednakow|rown|=tej_samej|wszystk ziarn|ziaren|krysztal duz|wielk|wielkosc', '!wieksz|!duz krysztal|ziarn|ziaren|!krysztal|!ziaren', '!porfirow'], 'andezyt porfir', GL + ' obsydian pumeks tuf ' + PR, '{N} nie ma struktury porfirowej.', '{N} ma strukturę porfirową: pojedyncze duże kryształy w drobnym tle.'),
  f('cechy', [], ['!krysztal|!kryszt'], 'andezyt porfir', '', '', '{N} ma strukturę porfirową: pojedyncze duże kryształy w drobnym tle.', ['duz|wieksz|wielk krysztal|kryszt|ziarn', 'porfirow', '=masa|=masie|=tlo|=tle']),
  f('cechy', ['szklist', 'jest|calkiem|jak szklem|szklo'], ['!szklist', '!szklo'], 'obsydian', GL + ' bazalt andezyt porfir ' + PR + ' wapien kreda', '{N} nie ma struktury szklistej.', 'Obsydian ma strukturę szklistą.', ['rysuj', 'polysk', 'blyszcz', 'odlamk', 'potluczon', '~szklist kwarc']),
  f('cechy', ['warstwow', 'uwarstw', 'lupkow', 'gnejsow', 'ma|widac|widoczn|uklad|ulozon|sa|jest|tworz|wyrazn|dziel|biegn warstw|smug|pask|pasm|warstew|warstewk', 'rownolegl|kierunkow|uporzadk|rowniutk|rowno uklad|ulozon|uloz|lez', 'smug|smugi|paski'], ['!warstw', '!smug', '!lupkow', '!uporzadk', 'bezlad', 'chaotyczn', 'bezkierunk', 'przypadkow', 'byle_jak', 'losow', '!rownolegl', 'rozrzucon'], 'gnejs lupek', GL + ' glina',
    'W tej skale nie ma warstw ani smug, ziarna leżą bezładnie.', 'W tej skale minerały układają się w równoległe smugi albo płytki, a nie bezładnie.', ['wymiesz|pomiesz warstw']),
  f('cechy', ['skamien', 'skamienial', 'muszl|muszel|muszelk', 'amonit', 'odcisk'], ['!skamien', '!muszl', '!muszel', '!amonit'], '', GL + ' bazalt andezyt porfir pumeks obsydian tuf gnejs kwarcyt lupek marmur sol gips ' + MI, 'W tej skale nie ma skamieniałości.//W minerale nie ma skamieniałości.', '', ['muszlow przelam|pek|lup', 'muszlow', 'przelam', 'jak_muszl']),
  f('cechy', ['luzn|=luzem', 'sypk', 'przesypuj', '!spojon', '!zespolon', '!sklejon', '!zlepion', '!scementow', '!zwiazan', '!spoiw', '!polaczon', '!zlaczon', '!lepiszcz'], ['!luzn', '!sypk', 'spoiw', 'scementow', 'zlepion', 'sklejon|poskle', 'spojon', 'zespolon', 'lepiszcz', 'zwiezl', '=lita|=lity'], 'zwir piasek', 'zlepieniec piaskowiec ' + GL + ' bazalt andezyt porfir obsydian ' + PR + ' wapien sol gips dolomit trawertyn',
    'Ta skała jest zwięzła, a nie luźna.', 'Ta skała jest luźna: ziarna nie są ze sobą sklejone.', ['!musi|!musza']),
  f('cechy', ['okruch|ziarn|ziaren|ziarenk|kamyk|kamien|kawalk duz|grub|wielk|spor|ogromn', 'gruboziarn', 'gruboklast', 'otoczak', 'zwir'], ['okruch|ziarn|ziaren|ziarenk drobn|malutk|malenk|male|malych', 'drobnoziarn', '=pyl|=pylu'], 'zwir zlepieniec', 'piasek piaskowiec ilowiec less kreda', 'Ziarna tej skały są drobne, mniejsze niż 2 mm.', 'Okruchy tej skały są duże, większe niż 2 mm.', ['tl|tlo|tle|spoiw|miedzy|masie']),
  f('cechy', ['ostrokraw', 'ostr kraw|brzeg|kant|okruch|kamien|kamyk|kawalk', 'kanciast', '!zaokragl', '!obtocz', '!okragl'], ['zaokragl', 'obtocz', 'okragl', '=oble|=obla|=obly'], 'obsydian', 'zwir zlepieniec', 'Okruchy tej skały są obtoczone. Z ostrokrawędzistych powstaje brekcja.'),
  f('oba', ['=wysortowan|=wysortowany|=wysortowana|=wysortowane|=posortowane|=posortowany|=posortowana|dobrze_wysort|dobrze_posort|segreg', 'jednakow|jednej|rown|=tej wielkosc|rozmiar|frakcj'], ['!wysort', '!posort', 'niewysort'], '', 'glina', 'Glina lodowcowa jest niewysortowana: okruchy różnej wielkości są wymieszane.'),
  f('cechy', ['porowat', 'pecherz', 'dziur', 'gabczast', '=pory|=porow|=porami', 'gabk'], ['!porowat', '!pecherz', '!dziur', '!por', '=zbity|=zbita|=zwarty|=zwarta'], 'pumeks trawertyn', GL + ' obsydian marmur kwarcyt gnejs lupek ' + MI + ' sol', '{N} nie ma porów ani pęcherzyków.', '{N} ma w sobie dużo porów.'),
  f('cechy', ['=lekka|=lekki|=lekkie|=leciutka|=leciutki', 'mal|niewielk|nisk gestosc|ciezar|waga', '=malo wazy'], ['ciezk', '!lekk', 'duz|wysok gestosc|ciezar', 'ciezsz_od_wod'], 'pumeks torf wegiel-brunatny wegiel-kamienny', GL + ' bazalt kwarcyt marmur gnejs piryt obsydian andezyt', '{N} to skała ciężka, a nie lekka.//{N} to minerał ciężki, a nie lekki.', '{N} to skała lekka, a nie ciężka.'),
  f('cechy', ['plywa', 'unosi wod|wody|wodzie', 'utrzym wod|wody|wodzie', '!tonie'], ['=tonie', '!plywa', '!unosi', 'idzie|opada|spada =na_dno'], 'pumeks', '*', '{N} nie pływa po wodzie.', 'Pumeks jest tak lekki, że pływa po wodzie.', ['wyplywa'], 'torf wegiel-kamienny wegiel-brunatny'),
  f('cechy', ['przepuszcz|przepusc|przesiak|przenika|przecieka|przelatuj|przelewa|przeplywa|=ucieka =wod|=woda|=wody|=wode', 'wod|wody|wode =sito|=sita'], ['!przepuszcz|!przepusc', '!przesiak|!przejdzie|!przecieka'], 'piasek zwir', 'ilowiec glina', '{N} prawie nie przepuszcza wody.', 'Ta skała łatwo przepuszcza wodę.', ['slab', 'prawie']),
  f('cechy', [], ['!chlon|!wchlan|!przyjmuj|!pije =wode|=wody|=woda|!=wode|!=wody', '!nasiak'], 'torf', '', '', 'Torf chłonie bardzo dużo wody.'),
  f('cechy', ['przede|glownie|=sam|samego|czystego|sklada|zbudowan kalcyt'], [], '', 'piasek piaskowiec', '{N} składa się głównie z kwarcu, a nie z kalcytu.'),
  f('cechy', ['=samych|=same|samymi|glownie|zbudowan|sklada muszl|muszel|koral'], [], '', 'piasek piaskowiec zlepieniec ilowiec less', 'Z muszli zbudowany bywa wapień.'),
  f('cechy', [], ['!magnez'], 'dolomit', '', '', 'Dolomit zawiera magnez.'),
  f('cechy', ['szklist'], [], '', 'piryt kreda torf wegiel-brunatny', '{N} nie ma szklistego połysku.'),
  f('cechy', ['=lawy|=lawa|magm|wulkan'], [], '', [OK, OR, CH, PR].join(' '), 'Ta skała nie powstaje z lawy ani magmy.'),
  f('cechy', ['krusz|rozsyp|rozpada|=lamie =latwo|palc|=rekach|=dloni'], [], '', 'kwarcyt granit bazalt gabro sjenit dioryt kwarc', '{N} się tak nie kruszy.', ''),
  f('cechy', ['@=rysa|=ryse|=rysy zlot|zolt|bial|jasn|zielon|bezbarw'], [], '', 'piryt', 'Piryt ma czarną rysę.'),
  f('cechy', ['czarn', 'ciemn', '!przezrocz|!przeswiec|!przejrzyst'], [], '', 'muskowit', 'Muskowit jest jasny i przezroczysty, ciemny łyszczyk to biotyt.'),
  f('cechy', ['jasn|srebrn|srebrzyst|bezbarw|przezrocz blaszk|listk|platk|plytk'], [], '', 'biotyt', 'Biotyt jest ciemny, jasny łyszczyk to muskowit.'),
  f('cechy', ['widac|widoczn|wyrazn|ma|uklad|ulozon|rowno|tworz warstw'], [], '', 'glina', 'Glina lodowcowa nie ma warstw: wszystko jest w niej wymieszane.'),
  f('cechy', ['granit|granic', 'piaskow'], [], '', 'oliwin', 'Oliwin występuje w bazaltach, a nie w granitach ani piaskowcach.', '', ['niz granit|granic|piaskow']),
  f('cechy', [], ['!scian', '!pionow'], 'less', '', '', 'Less tworzy pionowe ściany.'),
  f('cechy', ['wyzsz|wieksz|wiecej|lepsz|lepiej kaloryczn|ciepl|=pali|wartosc|opalow'], [], '', 'wegiel-brunatny torf', 'Najwięcej ciepła daje węgiel kamienny.'),
  f('cechy', ['nizsz|mniejsz|mniej|gorsz|gorzej kaloryczn|ciepl|=pali|wartosc|opalow'], [], '', 'wegiel-kamienny', 'Węgiel kamienny daje więcej ciepła niż brunatny.'),
  f('cechy', ['kras', 'jaskin'], [], '', GL + ' bazalt andezyt porfir obsydian piaskowiec kwarcyt gnejs lupek ' + WEGLE, '{N} nie ulega krasowieniu.'),
  f('cechy', ['jaskolcz'], [], 'gips', '*', 'Jaskółcze ogony tworzy gips.'),
  f('cechy', ['=slony|=slona|=slone|=slono|slonaw|slonosc|=slonym'], ['!slony|!slona', '!smak'], 'sol', '*', 'Słony smak ma sól kamienna.', 'Sól kamienna ma słony smak.'),
  f('cechy', ['rozpuszcz|rozpuszczaln wod|wodzie|wody'], ['!rozpuszcz'], 'sol', '*', '{N} nie rozpuszcza się łatwo w wodzie.', 'Sól kamienna łatwo rozpuszcza się w wodzie.', ['kwas', 'dwutlen'], 'gips wapien dolomit kreda trawertyn marmur kalcyt'),
  f('cechy', ['=pali|=palna|=palny|=palne|=spalic|=spala|=spalania|=opal|=zapalic|=palic|=opalu|=palimy'], ['!pali', '!palna', '!palny', 'niepaln', '!spal'], WEGLE, '*', '{N} się nie pali.', '{N} się pali.'),
  f('cechy', ['metaliczn', 'metalow', 'jak_metal'], ['!metaliczn'], 'piryt', '*', '{N} nie ma metalicznego połysku.', 'Piryt ma metaliczny połysk.', ['zapach|dzwiek'], 'lupek'),
  f('cechy', ['blyszcz', 'polysk', 'polyskuj', '=lsni|=lsniaca|=lsniacy|=lsniace', 'migocz', 'blysk'], ['matow', '!blyszcz', '!polysk', '!lsni', '!blysk'], 'obsydian wegiel-kamienny lupek piryt kwarc muskowit oliwin', 'wegiel-brunatny torf kreda less glina', '{N} jest skałą matową, bez połysku.', '{N} błyszczy.', ['matow_polysk', '@polysk matow', 'mniej|slab|lekko|troch|prawie']),
  f('cechy', ['przelam', 'muszlow'], ['!muszlow'], 'obsydian kwarc', 'kalcyt ortoklaz muskowit biotyt amfibol sol gips granit', '{N} nie ma przełamu muszlowego.', '{N} ma przełam muszlowy.'),
  f('cechy', ['=popiol|=popiolu|=popiolem|=popioly|popiol', 'piroklast'], ['!popiol'], 'tuf', '*', 'Z popiołu wulkanicznego składa się tuf.', 'Tuf składa się z popiołu wulkanicznego.', ['kolor|barw|jak|szar|po_spal|spal'], 'pumeks'),

  // twardość i łupliwość
  f('cechy', ['=twardy|=twarda|=twarde|=twardziel', 'duz|wysok|znaczn twardosc', 'odporn scier|zniszcz|wietrz|rysow'], ['!twardy', '!twarda', '!twarde'], 'kwarcyt kwarc granit bazalt oliwin gabro', 'kreda gips sol muskowit biotyt torf ilowiec less tuf', 'To skała miękka, a nie twarda.//To minerał miękki, a nie twardy.', 'To skała twarda.//To minerał twardy.', ['twardosc_1|twardosc_2', 'mniej|malo|srednio|niezbyt|niewiel|dosc_miekk', 'tward_niz|tward_od']),
  f('cechy', ['miekk', 'mal|nisk|niewielk twardosc'], ['!miekk'], 'kreda gips sol muskowit biotyt torf ilowiec', GL + ' bazalt kwarcyt gnejs obsydian kwarc ortoklaz oliwin piryt', 'To skała twarda, a nie miękka.//To minerał twardy, a nie miękki.', 'To skała miękka.//To minerał miękki.'),
  f('cechy', ['@' + PAZNOK + ' ' + RYSUJE + '|slad|sciera'], ['@' + PAZNOK + ' ' + NIE_RYSUJE, '!paznok', '!paznokc'], 'kreda gips sol muskowit ilowiec torf', GL + ' bazalt andezyt porfir obsydian kwarcyt gnejs marmur wapien dolomit piaskowiec kwarc ortoklaz kalcyt oliwin amfibol piryt', 'Paznokieć jej nie zarysuje, jest twardsza.//Paznokieć go nie zarysuje, jest twardszy.', 'Paznokieć ją zarysuje, bo jest miękka.//Paznokieć go zarysuje, bo jest miękki.', ['=ale_nie']),
  f('cechy', ['@' + RYSUJE + ' szkl|szyb|stal', 'twardsz_od|twardsz_niz szkl|szyb|stal', 'rysa|ryse|slad =na_szkl|=na_szyb'], ['@' + NIE_RYSUJE + ' szkl|szyb|!szkl|!szyb'], 'kwarc kwarcyt oliwin piryt ortoklaz', 'kalcyt gips sol kreda marmur wapien muskowit biotyt dolomit torf ilowiec', '{N} nie rysuje szkła.', '{N} rysuje szkło.'),
  f('cechy', ['@=noz|=nozem|=nozyk|=nozykiem|=noza ' + RYSUJE], ['@=noz|=nozem|=nozyk|=nozykiem|!noz|!nozem ' + NIE_RYSUJE, '!nozem'], 'kalcyt gips sol marmur kreda muskowit biotyt', 'kwarc kwarcyt oliwin piryt', 'Nóż nie zostawia tu rysy.', 'Nóż bez trudu zostawia tu rysę.', ['=noz_!rysuj']),
  f('cechy', ['lupliw'], ['!lupliw'], 'ortoklaz muskowit biotyt kalcyt amfibol sol', 'kwarc', 'Kwarc nie ma łupliwości.', '{N} ma dobrą łupliwość.'),
  f('cechy', ['blaszk', 'listk', 'platk', 'luszcz', 'cienk plytk|warstew|warstw|arkusz'], ['!blaszk', '!plytk'], 'muskowit biotyt lupek', 'kwarc ortoklaz oliwin piryt kalcyt amfibol obsydian ' + GL + ' kwarcyt marmur sol', '{N} nie dzieli się na blaszki.', '{N} dzieli się na cienkie blaszki.', ['=mika|=miki|=mike|lyszczyk|biotyt|muskowit blaszk']),
  f('cechy', ['szescian|szescien', 'kostk|kostek|kosteczk'], ['!szescian'], 'sol piryt', 'kwarc kalcyt gips oliwin amfibol ortoklaz muskowit biotyt', 'Kryształy tego minerału nie są sześcianami.', '', ['romb', 'skosn|ukosn|pochyl|krzyw|przekrzyw']),
  f('cechy', ['romb'], ['!romb'], 'kalcyt', 'sol piryt kwarc muskowit biotyt oliwin amfibol', 'Na romboedry pęka kalcyt.', 'Kalcyt pęka na romboedry.'),
  f('cechy', ['slup|kolumn'], ['!slup'], 'bazalt', 'granit gnejs wapien kreda piaskowiec marmur gips oliwin muskowit biotyt piryt', 'Słupów tu nie zobaczysz.', ''),

  // przynależność do grupy
  f('oba', ['magmow', 'skal wulkaniczn'], ['!magmow'], GL + ' ' + WY, OK + ' ' + OR + ' ' + CH, 'To nie jest skała magmowa.', 'To skała magmowa.', ['=ze_starsz|=z_skal|=ze_skal|przeobraz|powstal|powstaj|okruch|metamorf']),
  f('cechy', ['magmow', 'skal wulkaniczn'], [], '', PR, 'To nie jest skała magmowa.', 'To skała magmowa.', ['=ze_starsz|=z_skal|=ze_skal|przeobraz|powstal|powstaj|okruch|metamorf']),
  f('oba', ['glebinow', 'pluton'], ['!glebinow'], GL, [WY, OK, OR, CH].join(' '), 'To nie jest skała głębinowa.', 'To skała magmowa głębinowa.', ['=ze_skal|przeobraz|metamorf']),
  f('cechy', ['glebinow', 'pluton'], [], '', PR, 'To nie jest skała głębinowa.', 'To skała magmowa głębinowa.', ['=ze_skal|przeobraz|metamorf']),
  f('oba', ['wylewn'], ['!wylewn'], WY, [GL, OK, OR, CH].join(' '), 'To nie jest skała wylewna.', 'To skała magmowa wylewna.'),
  f('cechy', ['wylewn'], [], '', PR, 'To nie jest skała wylewna.', 'To skała magmowa wylewna.'),
  f('oba', ['osadow'], ['!osadow'], [OK, OR, CH].join(' '), GL + ' bazalt andezyt porfir pumeks obsydian ' + MI, 'To nie jest skała osadowa.//To minerał, a nie skała osadowa.', 'To skała osadowa.', ['=ze_skal|=z_skal|=ze_starsz|przeobraz|powstal|powstaj|metamorf|=z_osadow']),
  f('cechy', ['osadow'], [], '', PR, 'To nie jest skała osadowa.//To minerał, a nie skała osadowa.', 'To skała osadowa.', ['=ze_skal|=z_skal|=ze_starsz|przeobraz|powstal|powstaj|metamorf|=z_osadow']),
  f('oba', ['przeobraz', 'metamorf'], ['!przeobraz', '!metamorf'], PR, [GL, WY, OK, 'wapien kreda', CH].join(' '), 'To nie jest skała przeobrażona.', 'To skała przeobrażona.'),

  // powstanie
  f('gen', [POWOLI + ' ' + ZASTYGA, '!szybk ' + ZASTYGA + '|!zastyg|!styg'], [SZYBKO + ' ' + ZASTYGA, '!powol|!wolno', SZYBKO + ' krysztal|kryszt'], GL, 'bazalt obsydian pumeks', 'Lawa zastygała tu szybko, a nie powoli.', 'Magma stygła tu powoli, a nie szybko.', ['!zdaz']),
  f('gen', ['=law|=lawa|=lawy|=lawe|=lawie', NA_WIERZCH + ' ' + ZASTYGA, 'wyplyn|wyplyw|wylal|wylew|wybuch|erupc|wulkan'], ['!wydost', '!dotar|!dotarl|!wyplyn|!wyszl', GLEBOKO + ' ' + ZASTYGA], 'bazalt obsydian pumeks', GL, 'Ta skała powstaje głęboko pod ziemią, a nie z lawy na powierzchni.', 'Ta skała powstaje z lawy na powierzchni, a nie w głębi Ziemi.', ['=nie_wydost', 'potem|pozniej|erozj|odslon|odsloni']),
  f('gen', ['krysztal|kryszt|ziarn|ziaren urosl|urosn|uros|widoczn|widac|' + DUZE], ['krysztal|kryszt|ziarn|ziaren ' + MALE, '!zdaz', '!urosl|!urosn|!uros', '!widac'], GL, 'bazalt obsydian pumeks', 'Przy szybkim stygnięciu kryształy nie zdążą urosnąć.', 'Przy powolnym stygnięciu powstają duże kryształy.'),
  f('gen', ['=law|=lawa|=lawy|=lawe|=lawie|magm', 'wulkan|erupc'], [], GL + ' ' + WY, [OK, OR, CH].join(' '), 'Ta skała nie powstaje z magmy ani lawy.', '', ['=z_skal|=ze_skal magmow', 'skal|skaly magmow', 'wulkan|geoterm zrodl', '=przypomina']),
  f('gen', ['=law|=lawa|=lawy|=lawe|=lawie', 'magm ' + ZASTYGA, 'stop|stopi|stopil|roztop|roztopi|przetop|przetopi|topi|topil|topni|uplynn|plynn'], ['!stop|!topi|!topni|!roztop|!przetop'], '', PR, 'Skała przeobraża się w stanie stałym: nie topi się i nie zastyga z magmy.', '', ['=z_granit|=ze_skal|=z_skal|stopn|=stopien|stopniow', 'wyniku|przez|obok|kontakt|sasiedztw|blisk|pobliz magm']),
  f('gen', [ZASTYGA.replace('|krystaliz|wykrystaliz', '') + ' law|magm|=lawa|=lawy'], [], '', 'tuf', 'Tuf powstaje z popiołu i okruchów, a nie z zastygłej lawy.'),
  f('gen', ['nisk temperatur|cisnien', '!wysok|!duz temperatur|cisnien', '!temperatur', '!cisnien'], [], '', PR, 'Przeobrażenie wymaga wysokiej temperatury i ciśnienia.'),
  f('gen', [POWOLI + ' ' + ZASTYGA + ' ' + GLEBOKO, 'nigdy|=nie !wydost|!wyszl|!dotar|!wyplyn'], [], '', 'andezyt porfir', 'To skała wylewna: większość lawy zastyga szybko, na powierzchni.', '', ['krysztal|kryszt|=najpierw|reszt|czesc|czesci|potem|pozniej|wczesniej|etap']),
  f('gen', ['krysztal|kryszt|ziarn|ziaren urosl|uros|urosn|wyrosl|wyros|rosly|rosna|powst =dopiero|=potem|pozniej'], [], '', 'porfir andezyt', 'Duże kryształy rosną najpierw, w głębi. Reszta zastyga potem, na powierzchni.', '', ['reszt|tlo']),
  f('gen', ['osadz|nagromadz|=dnie|=dno|sedyment', 'nanios|nanies|nawia'], [], '', GL + ' bazalt andezyt porfir pumeks obsydian ' + PR, 'To nie jest skała osadowa: nic się tu nie osadza.', '', ['skal|skaly|przeobraz']),
  f('gen', ['sklej|cement|spoiw|=piasku|=piasek|=zwiru', 'zlepi okruch|ziarn|ziaren'], [], '', GL + ' bazalt andezyt porfir pumeks obsydian', 'Ta skała powstaje z magmy, a nie z okruchów.', '', ['=jak_piasek', 'jak_w_piask']),
  f('gen', ['wapien|wapni', 'granit', 'marmur'], [], '', [WEGLE, GL, WY, 'sol gips'].join(' '), 'Ta skała nie powstaje z innej skały.', '', ['siarczan', 'weglan']),
  f('gen', ['wysok|bardzo|duz|ogromn cisnien|temperatur', 'przeobraz', 'metamorf', 'uwegl'], [], '', 'torf', 'Torf nie przeszedł przez wysokie ciśnienie ani temperaturę: to dopiero początek drogi do węgla.'),
  f('gen', ['=law|=lawa|=lawy ' + POWOLI + ' ' + ZASTYGA], [], '', 'andezyt porfir', 'Lawa na powierzchni zastyga szybko.', '', [GLEBOKO]),
  f('gen', ['spoiw', 'sklej|sklei|zlepi|cement|scement', 'scisn|sprasow|zgnio'], [], '', 'zwir piasek', 'To skała luźna: nic jej nie skleiło ani nie ścisnęło.', '', ['piaskowiec|piaskowc|piaskowca', 'zlepien', 'dopiero|potem|pozniej =powstan|=powstanie|=bedzie|=zmieni']),
  f('gen', ['stopi|stopil|roztop|roztopi|przetop|przetopi|topil|=topi', 'krystaliz|wykrystaliz'], [], '', 'piaskowiec zlepieniec ilowiec zwir piasek less', 'Skała osadowa nie topi się i nie krystalizuje: okruchy tylko się zbierają i zlepiają.', '', ['lodow|ladolod|=lod|=lodu|=lodowiec', 'wczesniej|najpierw|=ze_skal']),
  f('gen', ['coraz|robi|staj|bardziej kanciast|ostr|ostrokraw'], [], '', 'zwir zlepieniec', 'Woda ściera krawędzie, więc okruchy stają się zaokrąglone.', '', ['mniej']),
  f('gen', ['wysech|wyschl|wyschn|wysych|wysusz'], [], '', PR, 'Przeobrażenie wymaga wysokiej temperatury i ciśnienia, a nie wysychania.'),
  f('gen', ['siarczan'], [], 'gips', 'wapien kreda sol dolomit trawertyn marmur', 'Siarczan wapnia tworzy gips, a nie tę skałę.'),
  f('gen', ['pustyn'], [], '', [GL, WY, OR, 'zwir zlepieniec glina ilowiec', CH].join(' '), 'Pustynia nie ma tu nic do rzeczy.'),
  f('gen', ['rwac|bystr|wartk =nurt|=nurcie|rzek|rzec|prad'], [], '', 'ilowiec', 'Najdrobniejsze cząstki opadają tylko w spokojnej wodzie.'),
  f('gen', ['wiatr|wichur|wicher', 'eoliczn', 'wywiew', 'wywia', 'nawia', 'nawiew'], ['!wiatr'], 'less', 'zwir glina wapien kreda sol gips zlepieniec trawertyn ' + WEGLE, 'Tego osadu nie odłożył wiatr.', 'Less odłożył wiatr.'),
  f('gen', ['rzek|rzecz|rzeczn'], [], 'zwir', 'less glina wapien kreda sol gips', 'Tego osadu nie odłożyła rzeka.', '', ['skaly|zwietrz']),
  f('gen', ['=morz|morze|morza|morzu|morsk|ocean'], [], 'wapien kreda', 'less glina trawertyn torf wegiel-brunatny', 'Ta skała nie powstaje na dnie morza.'),
  f('gen', ['lodow|ladolod|=lod przynios|nanios|osadz|zostaw|przywlek|topn'], ['!lodow|!ladolod'], 'glina', 'less zlepieniec wapien kreda sol gips trawertyn ' + WEGLE, 'Tego osadu nie zostawił lodowiec.', 'Glinę lodowcową zostawił lądolód.', ['wiatr', 'przedpol', 'przed_lodow|przed_czol|przy_lodow', 'klimat|klimac']),
  f('gen', ['roslin', 'drzew', '=las|=lasy|=lasow|=lasu', 'paproc', 'skrzyp'], ['!roslin', '!drzew'], WEGLE, [GL, WY, 'wapien kreda sol gips zwir piasek zlepieniec piaskowiec glina', PR].join(' '), 'Ta skała nie powstaje ze szczątków roślin.', 'Ta skała powstaje ze szczątków roślin.'),
  f('gen', ['muszl|muszel', 'koral', 'zwierz', 'plankton', 'skorupiak', 'otwornic', 'kokolit', 'dinozaur', '=ryb|=ryby'], ['!muszl|!muszel', '!organizm'], 'wapien kreda', [GL, WY, WEGLE, 'sol gips kwarcyt gnejs'].join(' '), 'Ta skała nie powstaje z muszli ani szczątków zwierząt.', 'Ta skała powstaje ze szkieletów i muszli organizmów.', ['roslin i_zwierz']),
  f('gen', ['dostep|obecnosc|duz|udzial|pomoc tlen|powietrz', '=przy_tlen|=z_tlen|=na_powietrz', 'utlen'], ['!tlen', '!powietrz', 'beztlen'], '', WEGLE, 'Szczątki roślin musiały leżeć bez dostępu tlenu, inaczej by zgniły.', '', ['brak|ogranicz|utrudnion|malo|odciet|odcin|odciec|malym']),
  f('gen', ['odparow', 'wyparow', 'parow', 'paruj', 'parowan'], ['!parow', '!paruj', '!odparow'], 'sol gips', [GL, WY, OK, WEGLE, PR, 'wapien kreda'].join(' '), 'Ta skała nie powstaje przez parowanie wody.', 'Ta skała powstaje przez parowanie wody.'),
  f('gen', ['zimn|chlodn|mrozn|wilgotn|polarn klimat|klimac|morz|woda|wodzie|warunk'], [], '', 'sol gips wapien', 'Potrzebny był ciepły klimat.', '', ['!zimn']),
  f('gen', ['ciepl|goracy|goracym|wilgotn|tropik|tropikaln|rownikow klimat|klimac|warunk'], [], '', 'less', 'Less odkładał się w zimnym, suchym klimacie.'),
  f('gen', ['granit', 'bazalt', 'piaskow', '=gnejs|=gnejsu|=gnejsow'], [], '', 'marmur', 'Marmur powstaje z wapienia lub dolomitu.'),
  f('gen', ['granit', 'bazalt', 'wapien|wapni', 'marmur', '=il|=ilu|=ily|=ilow|ilowc'], [], 'marmur', 'kwarcyt', 'Kwarcyt powstaje z piaskowca kwarcowego.'),
  f('gen', ['wapien|wapni', 'marmur', 'bazalt', 'wegl', '=sol|=soli'], [], '', 'gnejs', 'Gnejs powstaje ze skał takich jak granit, a nie z tej.'),
  f('gen', ['granit', 'wapien|wapni', 'marmur', 'bazalt', 'piaskow'], [], '', 'lupek', 'Łupek łyszczykowy powstaje ze skał ilastych.'),
  f('gen', ['=zwir|=zwiru|=zwirem|otoczak'], [], '', 'piaskowiec ilowiec', 'Ze żwiru powstaje zlepieniec.'),
  f('gen', ['granit', 'marmur', 'piaskow'], [], '', 'dolomit wapien kreda', 'Ta skała powstaje z osadu wapiennego na dnie morza.'),
]

/** Barwy całej skały, które się nie zgadzają. Barwa samego składnika („ciemna mika”) nie jest tu brana pod uwagę. */
export const BARWY: [string, RegExp][] = [
  ['czarny', /^(czarn(?!oz)|hebanow|smolist)/], ['ciemny', /^ciemn/], ['szary', /^(szar|popielat|siw)/], ['bialy', /^(bial|sniezn)/], ['jasny', /^jasn/], ['rozowy', /^rozow/], ['czerwony', /^(czerwon|rudy|ruda|bordow)/], ['brazowy', /^(brazow|brunatn|brazy)/],
  ['zolty', /^zolt/], ['kremowy', /^(krem|bezow)/], ['zielony', /^(zielon|oliwkow|seledyn)/], ['niebieski', /^(niebiesk|blekitn|granatow)/], ['srebrny', /^srebr/], ['zloty', /^(zlot[aeiyo]|zlocist|mosiez|mosiaz)/], ['fioletowy', /^fiolet/], ['bezbarwny', /^(bezbarw|przezroczyst|przejrzyst)/],
]
const NIEB = 'zielony niebieski'
export const ZLE_BARWY: Record<string, string> = {
  granit: 'czarny ciemny brazowy zolty ' + NIEB, sjenit: 'czarny zolty ' + NIEB, dioryt: 'rozowy czerwony zolty brazowy ' + NIEB, gabro: 'jasny bialy rozowy czerwony zolty kremowy bezbarwny', bazalt: 'jasny bialy rozowy czerwony zolty kremowy bezbarwny ' + NIEB,
  andezyt: 'bialy zolty ' + NIEB, porfir: 'czarny bialy zolty ' + NIEB, pumeks: 'czarny ciemny ' + NIEB, obsydian: 'bialy jasny rozowy zolty kremowy', tuf: 'czarny niebieski', less: 'czarny bialy czerwony szary rozowy ciemny ' + NIEB, glina: 'bialy czarny ' + NIEB,
  wapien: 'czarny ciemny ' + NIEB, kreda: 'czarny ciemny brazowy szary zolty rozowy czerwony ' + NIEB, 'wegiel-kamienny': 'brazowy bialy jasny zolty szary czerwony ' + NIEB, 'wegiel-brunatny': 'czarny bialy jasny zolty szary ' + NIEB, torf: 'bialy jasny zolty czerwony szary ' + NIEB,
  sol: 'czarny brazowy zielony', gips: 'czarny ciemny ' + NIEB, dolomit: 'czarny ' + NIEB, trawertyn: 'czarny ' + NIEB, gnejs: 'czarny ' + NIEB, lupek: 'rozowy bialy czerwony', kwarcyt: 'czarny ciemny ' + NIEB,
  kwarc: 'czarny', ortoklaz: 'czarny ciemny ' + NIEB, muskowit: 'czarny ciemny brazowy czerwony', biotyt: 'jasny bialy srebrny bezbarwny rozowy zolty', kalcyt: 'czarny ciemny czerwony ' + NIEB, oliwin: 'czarny bialy rozowy czerwony niebieski srebrny zloty szary brazowy bezbarwny',
  amfibol: 'bialy jasny rozowy bezbarwny zolty srebrny czerwony', piryt: 'bialy czarny zielony rozowy czerwony niebieski srebrny brazowy bezbarwny szary',
}
/** Barwa, której zaprzeczenie jest błędem. */
export const PEWNE_BARWY: Record<string, string> = { bazalt: 'czarny ciemny', gabro: 'ciemny', 'wegiel-kamienny': 'czarny ciemny', porfir: 'czerwony brazowy', kreda: 'bialy jasny', oliwin: 'zielony', piryt: 'zloty zolty', biotyt: 'ciemny czarny', muskowit: 'jasny', obsydian: 'czarny' }
export const CZESCI = /^(=?mik[aieę]|lyszczyk|biotyt|amfibol|hornblend|skalen|plagioklaz|piroksen|kwarc|krysztal|kryszt|ziarn|ziaren|mineral|zylk|zyl[aye]?$|smug|smuz|pask|paski|pasy|pasem|pasm|kropk|kropecz|plam|ciapk|=?rysa$|rysy$|rysk|rys[ea]$|slad|tlo$|tle$|nalot|warstw|warstew|okruch|kamien|kamyk|popiol|otoczak|element|skladnik|law[aye]$|magm|fragment|lamin|drobink|prakryszt|odcien|miejsc|domieszk|proszk|dym|kwas|ogon|osad|muszl|drewn|kresk|kawalk|igl|igiel|slupk|blaszk)/

/** Twardość skał, dla których uczeń może ją podać liczbą (minerały mają ją w danych). */
export const TWARDOSC: Record<string, [number, number]> = { kreda: [1, 3], wapien: [3, 4], marmur: [3, 4], kwarcyt: [7, 7], granit: [5.5, 7], bazalt: [5, 7], obsydian: [5, 6], sol: [2, 2.5], gips: [1.5, 2], dolomit: [3.5, 4], muskowit: [2, 3], biotyt: [2, 3], oliwin: [6, 7], amfibol: [5, 6], piryt: [6, 6.5] }
/** Wielkość okruchów w milimetrach. */
export const OKRUCHY: Record<string, [number, number]> = { zwir: [2, 1000], zlepieniec: [2, 1000], piasek: [0.05, 2], piaskowiec: [0.05, 2], ilowiec: [0, 0.02], less: [0, 0.1] }
/** Liczba kierunków łupliwości. */
export const KIERUNKI: Record<string, number> = { ortoklaz: 2, amfibol: 2, kalcyt: 3, muskowit: 1, biotyt: 1, sol: 3 }
