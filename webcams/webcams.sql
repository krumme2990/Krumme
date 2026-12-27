-- Webcam-database for Helsingør og omegn. Ret/tilføj her; server.py bygger webcams.db ud fra filen.
--
-- Kun kameraer som ejeren selv har offentliggjort.
--
-- omraade   'helsingor' (i kommunen) eller 'naerhed' (tæt på)
-- kilde     hvordan status tjekkes: nest | ipcamlive | youtube | windy | ingen
-- kilde_id  kameraets/kanalens id hos kilden
-- embed_url afspiller der må vises på kortet; NULL = kun link til ejerens side
-- opdatering 'video' eller 'stillbillede'
-- pos_ca    1 = placeringen er omtrentlig
CREATE TABLE webcams (
  id          INTEGER PRIMARY KEY,
  navn        TEXT NOT NULL,
  omraade     TEXT NOT NULL CHECK (omraade IN ('helsingor', 'naerhed')),
  sted        TEXT NOT NULL,
  beskrivelse TEXT NOT NULL,
  ejer        TEXT NOT NULL,
  lat         REAL NOT NULL,
  lon         REAL NOT NULL,
  pos_ca      INTEGER NOT NULL DEFAULT 0,
  kilde       TEXT NOT NULL CHECK (kilde IN ('nest', 'ipcamlive', 'youtube', 'windy', 'ingen')),
  kilde_id    TEXT,
  embed_url   TEXT,
  side_url    TEXT NOT NULL,
  opdatering  TEXT NOT NULL CHECK (opdatering IN ('video', 'stillbillede')),
  note        TEXT NOT NULL DEFAULT '',
  tjekket     TEXT NOT NULL
);

INSERT INTO webcams (navn, omraade, sted, beskrivelse, ejer, lat, lon, pos_ca, kilde, kilde_id, embed_url, side_url, opdatering, note, tjekket) VALUES
('Danhostel Helsingør – stranden', 'helsingor', 'Helsingør', 'Udsigt mod sydøst fra vandrerhjemmets have ned til stranden og Øresund.', 'Danhostel Helsingør',
 56.04815, 12.59821, 0, 'nest', '4VCYmNniLK', 'https://video.nest.com/embedded/live/4VCYmNniLK?autoplay=1', 'https://danhostelhelsingor.dk/', 'video', '', '2026-12-27'),
('Tun i Sundet – Øresund', 'helsingor', 'Helsingør Nordhavn', 'Kameraer ud over Øresund mod Sverige, sat op for at spotte springende tun og marsvin.', 'Marinbiologisk Sektion, Københavns Universitet',
 56.0436, 12.6126, 1, 'youtube', 'UC6W7YjSeoEgZ081R0EnhVnQ', 'https://www.youtube-nocookie.com/embed/live_stream?channel=UC6W7YjSeoEgZ081R0EnhVnQ', 'https://www.youtube.com/@TuniSundet/streams', 'video', 'De seneste streams, vi fandt, er fra august 2025 og tidligere.', '2026-12-27'),
('Ålsgårde – Langebro', 'helsingor', 'Ålsgårde', 'Stranden og bølgerne set fra surfklubbens hus.', 'Ålsgårde Surf- og Sejlklub',
 56.07615, 12.54664, 0, 'ipcamlive', 'aassx', NULL, 'https://www.ipcamlive.com/aassx', 'video', 'Ejeren tillader ikke indlejring, så kameraet åbner på sin egen side.', '2026-12-27'),
('Hornbæk Golfklub – hul 1', 'helsingor', 'Hornbæk', 'Golfbanens hul 1.', 'Hornbæk Golfklub',
 56.04631, 12.43634, 1, 'ingen', NULL, NULL, 'https://www.hbgk.dk/webkamera-paa-hul-1/', 'video', 'Klubben skriver, at kameraet er ude af drift efter et lynnedslag.', '2026-12-27'),
('Helsingør Havn – Webcamtaxi', 'helsingor', 'Helsingør', 'Havnen med domkirkens tårne.', 'Ukendt (vist via Webcamtaxi)',
 56.03722, 12.62036, 1, 'ingen', NULL, NULL, 'https://www.webcamtaxi.com/en/denmark/capital-region-of-denmark/helsingor-port.html', 'video', 'Webcamtaxi viser "Temporarily Offline".', '2026-12-27'),
('Helsingør Havn – mod domkirken', 'helsingor', 'Helsingør', 'Udsigt over havnen mod domkirken.', 'Helsingør Kommune (ifølge Webcam Galore)',
 56.03520, 12.61960, 1, 'ingen', NULL, NULL, 'https://www.webcamgalore.com/webcam/Denmark/Helsingoer/30506.html', 'stillbillede', 'Webcam Galore melder kameraet offline.', '2026-12-27'),
('Helsingør Nordhavn', 'helsingor', 'Helsingør Nordhavn', 'Udsigt over Nordhavnen.', 'Sjælland Rundt (ifølge Webcam Galore)',
 56.0425, 12.6165, 1, 'ingen', NULL, NULL, 'https://www.webcamgalore.com/webcam/Denmark/Helsingoer/6242.html', 'stillbillede', 'Webcam Galore melder kameraet offline.', '2026-12-27'),
('E47 Helsingør SV', 'helsingor', 'Kongevejen ved Snekkersten', 'Trafikkamera på Kongevejen mellem O2 og O3, mod Espergærde.', 'Vejdirektoratet',
 56.02460, 12.57970, 1, 'ingen', NULL, NULL, 'https://trafikkort.vejdirektoratet.dk/', 'stillbillede', 'Vejdirektoratets trafikkort viser ikke længere webkameraer.', '2026-12-27'),

('Nivå Havn', 'naerhed', 'Nivå', 'Lystbådehavnen.', 'Nivå Bådelaug',
 55.93875, 12.52797, 0, 'windy', '1605344183', 'https://webcams.windy.com/webcams/public/embed/player/1605344183/day', 'https://www.windy.com/webcams/1605344183', 'stillbillede', '', '2026-12-27'),
('Nivå Havn og Strandpark', 'naerhed', 'Nivå', 'Havnen, strandparken og stranden.', 'Nivå Bådelaug',
 55.93846, 12.52835, 0, 'windy', '1605344455', 'https://webcams.windy.com/webcams/public/embed/player/1605344455/day', 'https://www.windy.com/webcams/1605344455', 'stillbillede', '', '2026-12-27'),
('Rungsted Havn', 'naerhed', 'Rungsted', 'Havnen, mod nord.', 'Ukendt (vist via Windy)',
 55.88541, 12.54835, 0, 'windy', '1523939321', 'https://webcams.windy.com/webcams/public/embed/player/1523939321/day', 'https://www.windy.com/webcams/1523939321', 'stillbillede', '', '2026-12-27'),
('Höganäs', 'naerhed', 'Höganäs, Sverige', 'Mod vest.', 'Ukendt (vist via Windy)',
 56.18433, 12.58036, 0, 'windy', '1657223329', 'https://webcams.windy.com/webcams/public/embed/player/1657223329/day', 'https://www.windy.com/webcams/1657223329', 'stillbillede', '', '2026-12-27'),
('Helsingborg Södra – mod nord', 'naerhed', 'Helsingborg, Sverige', 'Trafikplads Helsingborg Södra, mod nord.', 'Ukendt (vist via Windy)',
 56.01870, 12.78115, 0, 'windy', '1469458008', 'https://webcams.windy.com/webcams/public/embed/player/1469458008/day', 'https://www.windy.com/webcams/1469458008', 'stillbillede', '', '2026-12-27'),
('Helsingborg Södra – mod vest', 'naerhed', 'Helsingborg, Sverige', 'Trafikplads Helsingborg Södra, mod vest.', 'Ukendt (vist via Windy)',
 56.01870, 12.78175, 0, 'windy', '1469458011', 'https://webcams.windy.com/webcams/public/embed/player/1469458011/day', 'https://www.windy.com/webcams/1469458011', 'stillbillede', '', '2026-12-27');
