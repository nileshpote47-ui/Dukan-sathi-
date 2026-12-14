# Reel background music

Owner's request, 2026-12-14 (Marathi): add background music to the reel maker, mixed with the voiceover. The songs
must be downloaded to the phone (not streamed), use no AI tool and cost nothing per use, and be premium quality.

## What the owner sees (reel maker, folded card "Background music" under the scenes, after "Voiceover")

- **Background music** card: "No music" or one of twelve songs in four groups — festive and Indian, full of energy,
  modern, calm — each with a line on which shops it suits. ▶ plays a song; a tick shows it is on the phone.
- Choosing or playing a song keeps it on the phone. "Keep all songs on this phone (12.5 MB)" saves all of them; after
  that the music works without internet. "Remove from phone" frees the space.
- **Music level** slider (10–100 %, default 60 %) and **Lower the music while the voice speaks** (on by default;
  needs a voiceover).
- **Listen with the voice** plays the exact sound the video will get (same mixing code).
- The video card says which song and level will be used. The music goes into the video when it is made (or made
  again).

## How it works

| Part | File |
| --- | --- |
| Track list, sizes, mixing settings | `lib/config/music.ts` |
| Keep on phone / load / decode | `lib/media/music-library.ts` (Cache Storage `dukaansathi-music-v1`) |
| The owner's choice per reel (phone only) | `lib/media/music-choice.ts`, `components/media/use-music-choice.ts` |
| Mixing voice + music | `lib/media/music-mix.ts` (`mixReelAudio`) |
| Video | `lib/media/reel-render.ts` (stereo AAC when the phone can encode it, else mono) |
| Screen | `components/media/music-panel.tsx`, `components/media/reel-video-panel.tsx` |
| The songs and how they were made | `public/music/`, `scripts/music/` |

Mixing: the music fades in (0.35 s) and out (up to 2 s), goes down to 30 % (about −10 dB) while the voice speaks
(looks 60 ms ahead, holds 250 ms after a word, comes back over about half a second), repeats with a 1.5 s
cross-fade if a reel is ever longer than the song, and peaks are rounded off softly. The voice is never changed;
without music the sound is exactly what it was before.

## The songs

Music sites could not be reached from the build environment, and a song shipped inside a paid app needs a licence
that allows exactly that. So the twelve songs were composed for DukaanSathi in code: synthesized instruments
(plucked strings such as santoor, tumbi, tuntune and guitar; tabla, dhol, dholak, manjira; bansuri and harmonium
voices with meend and vibrato; piano, electric piano, pads, drums), original melodies (several in ragas Yaman and
Bhupali), mixed and mastered to about −15 LUFS. No recordings, samples or melodies from anyone else, so no copyright
owner can claim them and no music-recognition system has them registered. Licence: `public/music/LICENSE.md`.

To change or add a song: edit `scripts/music/tracks.py`, raise the version (`VERSION` in `scripts/music/compose.py`
and `MUSIC_VERSION` in `lib/config/music.ts`), run `python3 scripts/music/compose.py` (needs numpy, scipy, ffmpeg),
then update sizes and lengths in `lib/config/music.ts` (the unit test checks them) and the words in
`lib/i18n/messages/*`.

## Checks

- Unit: `tests/unit/reel-music.test.ts` (files, sizes, licence, words in en/mr/hi, mixing, ducking, fades, repeat,
  the stored choice).
- Each song: loudness about −15 LUFS (calm songs −16.5 to −17), no clipping, frequency balance checked.
