# Competitor features stage 14 — Marathi words for reading the review aloud

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-14); the owner can ask for
any word to be changed.**

Every Marathi string that stage 14 adds ("Review reply ला बोलून review टाकणं"). Hindi follows the same words
(`lib/i18n/messages/hi.ts`).

Totals: **2 new, 0 changed.**

## Points for the owner to check

- **"माईक"** is used for the microphone button (the spoken word owners use); the existing error line keeps
  "मायक्रोफोन".
- **"मोठ्याने वाचा"** — read it out loud, the way it is written on Google.

## New words (2)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `reviewReply.speakLabel` | Or tap the mic and read the review aloud | किंवा माईक दाबा आणि review मोठ्याने वाचा | या माइक दबाएँ और review ज़ोर से पढ़ें |
| `reviewReply.speakLanguage` | Reading in | वाचायची भाषा | पढ़ने की भाषा |

Already existing words used on the same screen: `composer.speak` "बोला", `composer.stopSpeaking` "ऐकणं थांबवा",
`composer.listening` "ऐकत आहे… आता बोला", `composer.voiceError`.
