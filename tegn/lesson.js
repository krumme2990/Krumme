// Lektionernes tekster. Tegnene er beskrevet med egne ord efter Ordbog over Dansk
// Tegnsprog og heftet "30 tegn fra døves tegnsprog" (1985). Videoer og fotos er
// ophavsretligt beskyttet, så appen linker til dem i stedet for at kopiere dem.
const BOOKLET = 'https://dansktegnsprog.dk/fileadmin/user_upload/Editor/Artikler_og_boeger/30_tegn_fra_doeves_tegnsprog.pdf';
const dts = (id) => ({ link: `https://tegnsprog.dk/tegn/${id}`, see: 'Se et menneske gøre det (ordbogen)' });
const book = (page) => ({ link: `${BOOKLET}#page=${page}`, see: `Se fotoet i heftet, side ${page - 1} (50 MB)` });
export const LESSONS = [
  { title: 'Lektion 1: Hvem taler vi om?', question: true, signs: [
    { word: 'jeg', hand: 'Stræk pegefingeren, og peg ind på midten af dit eget bryst.', face: 'Neutralt ansigt og øjenkontakt.', ...dts(2209) },
    { word: 'du', hand: 'Peg med pegefingeren lige frem mod den, du taler med. De grønne ringe på figuren betyder, at fingeren peger ud mod dig.', face: 'Se på personen. Neutralt ansigt, når du bare fortæller noget.', ...dts(76) },
    { word: 'han eller hun', hand: 'Peg ud til siden mod personen. Er personen der ikke, vælger du et fast sted og peger på det igen senere.', face: 'Kast et kort blik mod stedet, og se så tilbage.', ...dts(76) },
  ] },
  { title: 'Lektion 2: Hils og vær høflig', signs: [
    { word: 'hej', hand: 'Hold en flad hånd op ved panden med håndfladen fremad, og før den ud til siden.', face: 'Smil, og se på personen. Munden siger "hej".', ...dts(3077) },
    { word: 'tak', hand: 'Stræk pegefinger og tommelfinger som et L. Peg ind foran kroppen, og drej så hånden, så pegefingeren svinger udad.', face: 'Venligt ansigt og øjenkontakt. Munden siger "tak".', ...dts(613) },
    { word: 'ja', hand: 'Stræk kun lillefingeren. Start med håndfladen fremad, og drej hånden, så håndfladen vender ind mod dig selv.', face: 'Munden siger "ja".', ...dts(879) },
    { word: 'nej', hand: 'Stræk pegefinger og tommelfinger som et L. Peg ind og lidt nedad, og sving så hånden op, mens pegefingeren bøjes ind mod dig selv.', face: 'Munden siger "nej".', ...dts(1179) },
    { word: 'undskyld', hand: 'Hold håndfladerne mod hinanden midt foran brystet, og før hænderne lidt op og ned.', face: 'Alvorligt eller beklagende ansigt. Munden siger "undskyld".', ...dts(1054) },
  ] },
  { title: 'Lektion 3: Hverdag', signs: [
    { word: 'hjælpe', hand: 'Hold begge hænder flade og samlede ved maven, og løft dem sammen op foran brystet.', face: 'Se på personen. Munden siger "hjælpe".', ...dts(525) },
    { word: 'mere', hand: 'Start med en flad hånd nede ved maven, og løft den op ved skulderen med håndfladen fremad.', face: 'Munden siger "mere". Løft øjenbrynene, hvis du spørger: "mere?"', ...dts(749) },
    { word: 'spise', hand: 'Saml fingerspidserne mod tommelfingeren, og før dem hen til munden et par gange.', face: 'Neutralt ansigt. Munden siger "spise".', ...dts(301) },
    { word: 'drikke', hand: 'Form hånden, som om du holder om et glas. Før glasset op til munden, og vip det.', face: 'Neutralt ansigt. Munden siger "drikke".', ...dts(108) },
  ] },
  { title: 'Lektion 4: Familie', signs: [
    { word: 'mor', hand: 'Hold pegefingeren på tværs foran panden, og stryg den ud til siden.', face: 'Venligt ansigt. Munden siger "mor".', ...dts(305) },
    { word: 'far', hand: 'Sæt pegefingeren ved siden af panden, og stryg den ned langs kinden til hagen.', face: 'Venligt ansigt. Munden siger "far".', ...dts(306) },
  ] },
  { title: 'Lektion 5: Tegn, døve selv bruger', signs: [
    { word: 'allerede', hand: 'Hold pegefingeren opad foran skulderen, og giv hånden et kort, spændt ryk nedad og fremad.', face: 'Lidt overrasket. Munden laver et kort, kraftigt "b" med tungen fremme bagefter.', ...book(25) },
    { word: 'nem', hand: 'Spred fingrene, og rør næsen med pegefingeren. Før så hånden ned i den anden hånds åbne håndflade.', face: 'Afslappet ansigt. Munden siger "nem".', ...book(32) },
    { word: 'nogenlunde', hand: 'Hold en åben hånd foran kroppen med håndfladen nedad, og vip den fra side til side.', face: 'Lidt skeptisk, fx med kyssemund.', ...dts(1219) },
    { word: 'endnu ikke', hand: 'Saml fingerspidserne let mod tommelfingeren foran skulderen, og før hånden skråt nedad og udad.', face: 'Alvorligt ansigt. Munden laver et kort, kraftigt "b" med et lille pust.', ...book(62) },
  ] },
];
export const QUESTION = {
  hand: 'Lav sætningen færdig, og hold det sidste tegn et øjeblik.',
  face: 'Løft øjenbrynene, læn dig lidt frem, og hold øjenkontakten, mens du venter på svar.',
};
export const ALPHABET = {
  link: 'https://tegnsprog.dk/se-ogsaa/haandalfabeter/',
  hand: 'Hvert bogstav har sin egen håndform. De fleste holdes stille, men J, Z, Ø og Å tegnes i luften.',
  face: 'Se på den, du staver til. Hold hånden rolig foran skulderen, og tag dig god tid.',
};
export const QUIZ = [
  { q: 'Du peger på den, du taler med, løfter øjenbrynene og læner dig frem. Hvad gør du?',
    a: ['Stiller et ja/nej-spørgsmål', 'Siger noget om dig selv', 'Siger nej'], right: 0,
    why: 'Løftede øjenbryn og kroppen lidt frem viser typisk et ja/nej-spørgsmål.' },
  { q: 'Hvilken finger strækker du i tegnet for "ja"?',
    a: ['Pegefingeren', 'Lillefingeren', 'Tommelfingeren'], right: 1,
    why: 'Lillefingeren er strakt, og så drejes hånden ind mod dig selv.' },
  { q: 'Hvad er dansk tegnsprog?',
    a: ['Talt dansk med hænderne', 'Et internationalt sprog', 'Et selvstændigt sprog med egen grammatik'], right: 2,
    why: 'Dansk tegnsprog har egen grammatik, og mimik og krop er en del af den.' },
];
