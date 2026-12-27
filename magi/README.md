# Magi-kamera

`magi.html` lægger ild, is, lyn og stjernestøv oven på dit webcam og styres med hænderne.
Intet skal installeres. Åbn filen i Chrome eller Edge, og tryk **Tænd kameraet**.

## Brug det i TikTok LIVE

1. Luk andre programmer, der bruger kameraet, og start magi-kameraet i browseren.
2. Tryk **V** for lodret billede og **H** for at skjule menuen.
3. Tilføj browservinduet som kilde (vindues- eller skærmoptagelse) i TikTok LIVE Studio eller OBS, og beskær kanterne.
   Vælg ikke webcammet som kilde. Så kommer effekterne ikke med.
4. Browservinduet må ikke minimeres eller dækkes helt. Så kan browseren sætte billedet på pause.

## Bevægelser

| Bevægelse | Effekt |
|---|---|
| ✋ Åben hånd | Oplader en energikugle |
| 💨 Hurtigt sving med opladt kugle | Kaster den |
| ✊ → ✋ Knyt med opladt kugle, åbn igen | Eksplosion |
| ☝️ Peg | Tegner med lys |
| ✌️ To fingre | Magisk skjold |
| 🙌 To åbne hænder tæt på hinanden | Lyn mellem fingrene. Knyt en hånd for at sprænge det |
| 🤘 Horn | Skifter element |

Taster: **1-4** element, **V** lodret, **M** spejl, **D** mørkere baggrund, **F** fuld skærm, **H** menu.

## Privatliv

Videoen behandles i browseren. Siden henter [MediaPipe](https://www.npmjs.com/package/@mediapipe/tasks-vision)
og håndmodellen fra nettet, så den kræver internet. Dens CSP blokerer bibliotekets statistik-kald.

## Hvis det hakker

Brug `magi-let.html`. Det er samme kode som `magi.html`, men når filnavnet indeholder "let", tegner den i halv opløsning
med færre gnister og højst 30 billeder i sekundet. Begge måler ved start, om grafikkortet eller processoren finder
hænderne hurtigst. Resultatet står nederst i menuen.
