// Lektion 1. Kun indhold, der er sikkert at beskrive i tekst; konkrete ordtegn
// slås op i ordbogen i stedet for at blive gættet.
export const SIGNS = [
  { word: 'jeg', hand: 'Stræk pegefingeren, fold de andre fingre, og peg på midten af dit eget bryst.',
    face: 'Neutralt ansigt, rolig krop og øjenkontakt.' },
  { word: 'du', hand: 'Samme håndform. Peg roligt frem mod den, du taler med. De grønne ringe på figuren betyder, at fingeren peger lige ud mod dig.',
    face: 'Se på personen. Neutralt ansigt, når du bare fortæller noget.' },
  { word: 'han eller hun', hand: 'Samme håndform. Peg ud til siden mod personen. Er personen der ikke, vælger du et fast sted og peger på det igen senere.',
    face: 'Kast et kort blik mod stedet, og se så tilbage på den, du taler med.' },
];
export const QUESTION = {
  hand: 'Lav sætningen færdig, og hold det sidste tegn et øjeblik.',
  face: 'Løft øjenbrynene, læn dig lidt frem, og hold øjenkontakten, mens du venter på svar.',
};
export const QUIZ = [
  { q: 'Du peger på den, du taler med, løfter øjenbrynene og læner dig frem. Hvad gør du?',
    a: ['Stiller et ja/nej-spørgsmål', 'Siger noget om dig selv', 'Siger nej'], right: 0,
    why: 'Løftede øjenbryn og kroppen lidt frem viser typisk et ja/nej-spørgsmål.' },
  { q: 'Hvordan viser du "han" i forhold til "hun", når du peger?',
    a: ['Med to forskellige fingre', 'Det er samme pegning', 'Med venstre og højre hånd'], right: 1,
    why: 'Pegningen viser, hvem du mener. Den siger ikke noget om køn.' },
  { q: 'Hvad er dansk tegnsprog?',
    a: ['Talt dansk med hænderne', 'Et internationalt sprog', 'Et selvstændigt sprog med egen grammatik'], right: 2,
    why: 'Dansk tegnsprog har egen grammatik, og mimik og krop er en del af den.' },
];

// Lektion 2 og frem linker til kilderne. Fotos og videoer er ophavsretligt
// beskyttet, så de kopieres ikke. Håndform og sted i lektion 3-5 er fra
// Ordbog over Dansk Tegnsprog; bevægelse og mimik ses i videoen.
export const BOOKLET = 'https://dansktegnsprog.dk/fileadmin/user_upload/Editor/Artikler_og_boeger/30_tegn_fra_doeves_tegnsprog.pdf';
const FACE = 'Se ansigt og mund i videoen, og efterlign dem samtidig med hånden.';
const sign = (word, id, hand) => ({
  word, hand: `${hand} Se bevægelsen i videoen.`, face: FACE,
  link: `https://tegnsprog.dk/tegn/${id}`, see: 'Se videoen i ordbogen',
});
const FLAT = 'Flad hånd med samlede fingre';
export const LESSONS = [
  { title: 'Lektion 2: Tegn, døve selv bruger',
    note: 'Kilde: "30 tegn fra døves tegnsprog", Døves Center for Total Kommunikation, 1985. Heftet er gammelt, og tegn kan ændre sig. Det fylder 50 MB, så det kan tage lidt tid at åbne.',
    signs: [
    { word: 'allerede', link: `${BOOKLET}#page=25`, see: 'Se fotoet i heftet (side 24)', hand: 'Stræk pegefingeren opad foran skulderen. Før hånden et kort, spændt ryk nedad og fremad, og stop brat.',
      face: 'Lidt overrasket. Munden laver et kort, kraftigt "b" med tungen fremme bagefter.' },
    { word: 'nem', link: `${BOOKLET}#page=32`, see: 'Se fotoet i heftet (side 31)', hand: 'Spred fingrene, og rør næsen med pegefingeren. Før så hånden ned, så den lander i den anden hånds åbne håndflade.',
      face: 'Afslappet ansigt. Munden former ordet "nem".' },
    { word: 'nogenlunde', link: `${BOOKLET}#page=36`, see: 'Se fotoet i heftet (side 35)', hand: 'Hold en åben hånd med spredte fingre foran maven, og vip den fra side til side.',
      face: 'Lidt skeptisk, fx med kyssemund. Jo hurtigere og mere spændt bevægelsen er, jo mere negativt er det ment.' },
    { word: 'endnu ikke', link: `${BOOKLET}#page=62`, see: 'Se fotoet i heftet (side 61)', hand: 'Saml fingerspidserne let mod tommelfingeren foran skulderen, og før hånden skråt nedad og udad.',
      face: 'Alvorligt ansigt. Munden laver et kort, kraftigt "b" med et lille pust.' },
    ] },
  { title: 'Lektion 3: Hils og vær høflig',
    signs: [
      sign('hej', 3077, `${FLAT} ved panden.`),
      sign('tak', 613, 'Stræk pegefinger og tommelfinger, så hånden ligner et L. Tegnet laves foran kroppen.'),
      sign('ja', 879, 'Stræk kun lillefingeren, og fold resten. Tegnet laves foran kroppen.'),
      sign('nej', 1179, 'Stræk pegefinger og tommelfinger, så hånden ligner et L. Tegnet laves foran kroppen.'),
      sign('undskyld', 1054, `${FLAT} mod den anden hånds håndflade.`),
    ] },
  { title: 'Lektion 4: Hverdag',
    signs: [
      sign('hjælpe', 525, `${FLAT} ved den anden hånds fingre.`),
      sign('mere', 749, `${FLAT}. Tegnet laves foran kroppen.`),
      sign('spise', 301, 'Saml fingerspidserne mod tommelfingeren, som om du holder en blyant. Tegnet laves ved munden.'),
      sign('drikke', 108, 'Form hånden som et C, som om du holder om et glas. Tegnet laves foran ansigtet.'),
    ] },
  { title: 'Lektion 5: Familie og dit navn',
    signs: [
      sign('mor', 305, 'Stræk pegefingeren, og fold resten. Tegnet laves ved panden.'),
      sign('far', 306, 'Stræk pegefingeren, og fold resten. Tegnet laves ved kinden.'),
    ],
    alphabet: true },
];
export const ALPHABET = {
  link: 'https://tegnsprog.dk/se-ogsaa/haandalfabeter/',
  hand: 'Hvert bogstav har sin egen håndform. De fleste holdes stille, men J, Z, Ø og Å tegnes i luften: J med lillefingeren, Z i zigzag, Ø skråt op mod højre og Å i en lille cirkel.',
  face: 'Se på den, du staver til. Hold hånden rolig foran skulderen, og tag dig god tid.',
};
