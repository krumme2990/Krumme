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

// Lektion 2 er beskrevet med egne ord ud fra heftet nedenfor. Fotos og tekst i
// heftet er ophavsretligt beskyttet, så appen linker til siderne i stedet.
export const BOOKLET = 'https://dansktegnsprog.dk/fileadmin/user_upload/Editor/Artikler_og_boeger/30_tegn_fra_doeves_tegnsprog.pdf';
export const LESSON2 = [
  { word: 'allerede', page: 25, hand: 'Stræk pegefingeren opad foran skulderen. Før hånden et kort, spændt ryk nedad og fremad, og stop brat.',
    face: 'Lidt overrasket. Munden laver et kort, kraftigt "b" med tungen fremme bagefter.' },
  { word: 'nem', page: 32, hand: 'Spred fingrene, og rør næsen med pegefingeren. Før så hånden ned, så den lander i den anden hånds åbne håndflade.',
    face: 'Afslappet ansigt. Munden former ordet "nem".' },
  { word: 'nogenlunde', page: 36, hand: 'Hold en åben hånd med spredte fingre foran maven, og vip den fra side til side.',
    face: 'Lidt skeptisk, fx med kyssemund. Jo hurtigere og mere spændt bevægelsen er, jo mere negativt er det ment.' },
  { word: 'endnu ikke', page: 62, hand: 'Saml fingerspidserne let mod tommelfingeren foran skulderen, og før hånden skråt nedad og udad.',
    face: 'Alvorligt ansigt. Munden laver et kort, kraftigt "b" med et lille pust.' },
];
