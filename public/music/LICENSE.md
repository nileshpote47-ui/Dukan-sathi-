# DukaanSathi background music — licence

The twelve tracks in this folder were composed for DukaanSathi in December 2026 and made entirely from code
(`scripts/music/synth.py`, `scripts/music/tracks.py`): synthesized instruments, original melodies, rhythms and chord
patterns. They contain no recordings, samples, loops or melodies taken from anyone else, so no third party holds a
copyright in them and no music-recognition system has them registered.

**Use.** DukaanSathi and every DukaanSathi user may use these tracks, free and without attribution, in their own
posts, reels, videos, stories and paid ads, on any platform, for as long as they like. The tracks may not be sold or
offered as music on their own (for example in another app's or website's music library).

| File | Name | Feel |
| --- | --- | --- |
| `utsav-dhol.v1.mp3` | Utsav Dhol | Festive dhol, tumbi and bansuri (102 bpm) |
| `diwali-roshni.v1.mp3` | Diwali Roshni | Santoor, tabla, bells and bansuri (90 bpm) |
| `shubh-mangal.v1.mp3` | Shubh Mangal | Dadra 6/8 with dholak, manjira, harmonium and bansuri |
| `hirva-shivar.v1.mp3` | Hirva Shivar | Folk tuntune, dholki and bansuri in Bhupali (116 bpm) |
| `sale-dhamaka.v1.mp3` | Sale Dhamaka | High-energy dance beat (126 bpm) |
| `bazaar-beat.v1.mp3` | Bazaar Beat | Bright pop (118 bpm) |
| `mast-dhamal.v1.mp3` | Mast Dhamal | Ukulele, whistle and glockenspiel (124 bpm) |
| `boutique-groove.v1.mp3` | Boutique Groove | Deep-house groove (122 bpm) |
| `smart-shop.v1.mp3` | Smart Shop | Clean piano and beat (112 bpm) |
| `chai-lofi.v1.mp3` | Chai Lo-fi | Relaxed lo-fi (80 bpm) |
| `bhakti-shanti.v1.mp3` | Bhakti Shanti | Tanpura and bansuri in raga Yaman, soft tabla (66 bpm) |
| `sakal-acoustic.v1.mp3` | Sakal | Soft guitar and piano (96 bpm) |

To change a track, edit `scripts/music/tracks.py`, raise `VERSION` in `scripts/music/compose.py` and
`MUSIC_VERSION` in `lib/config/music.ts`, run `python3 scripts/music/compose.py`, and update the sizes and lengths in
`lib/config/music.ts`.
