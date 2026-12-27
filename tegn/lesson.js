// Lektionernes tekster. Tegnene er beskrevet med egne ord efter Ordbog over Dansk
// Tegnsprog og heftet "30 tegn fra døves tegnsprog" (1985). Videoer og fotos er
// ophavsretligt beskyttet og er ikke med; figuren i appen viser tegnene i stedet.
export const LESSONS = [
  { title: 'Lektion 1: Hvem taler vi om?', question: true, signs: [
    { word: 'jeg', mimic: 'neutral', hand: 'Stræk pegefingeren, og peg ind på midten af dit eget bryst.', face: 'Neutralt ansigt og øjenkontakt.' },
    { word: 'du', mimic: 'neutral', hand: 'Peg med pegefingeren lige frem mod den, du taler med. De grønne ringe på figuren betyder, at fingeren peger ud mod dig.', face: 'Se på personen. Neutralt ansigt, når du bare fortæller noget.' },
    { word: 'han eller hun', mimic: 'neutral', hand: 'Peg ud til siden mod personen. Er personen der ikke, vælger du et fast sted og peger på det igen senere.', face: 'Kast et kort blik mod stedet, og se så tilbage.' },
  ] },
  { title: 'Lektion 2: Hils og vær høflig', signs: [
    { word: 'hej', mimic: 'smile', hand: 'Hold en flad hånd op ved panden med håndfladen fremad, og før den ud til siden.', face: 'Smil, og se på personen. Munden siger "hej".' },
    { word: 'tak', mimic: 'smile', hand: 'Stræk pegefinger og tommelfinger som et L. Peg ind foran kroppen, og drej så hånden, så pegefingeren svinger udad.', face: 'Venligt ansigt og øjenkontakt. Munden siger "tak".' },
    { word: 'ja', mimic: 'neutral', hand: 'Stræk kun lillefingeren. Start med håndfladen fremad, og drej hånden, så håndfladen vender ind mod dig selv.', face: 'Munden siger "ja".' },
    { word: 'nej', mimic: 'neutral', hand: 'Stræk pegefinger og tommelfinger som et L. Peg ind og lidt nedad, og sving så hånden op, mens pegefingeren bøjes ind mod dig selv.', face: 'Munden siger "nej".' },
    { word: 'undskyld', mimic: 'sorry', hand: 'Hold håndfladerne mod hinanden midt foran brystet, og før hænderne lidt op og ned.', face: 'Alvorligt eller beklagende ansigt. Munden siger "undskyld".' },
  ] },
  { title: 'Lektion 3: Hverdag', signs: [
    { word: 'hjælpe', mimic: 'neutral', hand: 'Hold begge hænder flade og samlede ved maven, og løft dem sammen op foran brystet.', face: 'Se på personen. Munden siger "hjælpe".' },
    { word: 'mere', mimic: 'neutral', hand: 'Start med en flad hånd nede ved maven, og løft den op ved skulderen med håndfladen fremad.', face: 'Munden siger "mere". Løft øjenbrynene, hvis du spørger: "mere?"' },
    { word: 'spise', mimic: 'neutral', hand: 'Saml fingerspidserne mod tommelfingeren, og før dem hen til munden et par gange.', face: 'Neutralt ansigt. Munden siger "spise".' },
    { word: 'drikke', mimic: 'neutral', hand: 'Form hånden, som om du holder om et glas. Før glasset op til munden, og vip det.', face: 'Neutralt ansigt. Munden siger "drikke".' },
  ] },
  { title: 'Lektion 4: Familie', signs: [
    { word: 'mor', mimic: 'smile', hand: 'Hold pegefingeren på tværs foran panden, og stryg den ud til siden.', face: 'Venligt ansigt. Munden siger "mor".' },
    { word: 'far', mimic: 'smile', hand: 'Sæt pegefingeren ved siden af panden, og stryg den ned langs kinden til hagen.', face: 'Venligt ansigt. Munden siger "far".' },
  ] },
  { title: 'Lektion 5: Tegn, døve selv bruger', signs: [
    { word: 'allerede', mimic: 'surprised', hand: 'Hold pegefingeren opad foran skulderen, og giv hånden et kort, spændt ryk nedad og fremad.', face: 'Lidt overrasket. Munden laver et kort, kraftigt "b" med tungen fremme bagefter.' },
    { word: 'nem', mimic: 'neutral', hand: 'Spred fingrene, og rør næsen med pegefingeren. Før så hånden ned i den anden hånds åbne håndflade.', face: 'Afslappet ansigt. Munden siger "nem".' },
    { word: 'nogenlunde', mimic: 'doubt', hand: 'Hold en åben hånd foran kroppen med håndfladen nedad, og vip den fra side til side.', face: 'Lidt skeptisk, fx med kyssemund.' },
    { word: 'endnu ikke', mimic: 'serious', hand: 'Saml fingerspidserne let mod tommelfingeren foran skulderen, og før hånden skråt nedad og udad.', face: 'Alvorligt ansigt. Munden laver et kort, kraftigt "b" med et lille pust.' },
  ] },
];
export const QUESTION = [
  { mood: 'neutral', title: 'Fortæller', text: 'Neutralt ansigt: du siger noget om personen.' },
  { mood: 'question', title: 'Spørger', text: 'Løftede øjenbryn, kroppen lidt frem og øjenkontakt: du stiller et ja/nej-spørgsmål.' },
];
