# Competitor features stage 11 — Marathi words for the simpler reel and carousel screens

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-13); the owner can ask for
any word to be changed.**

Every Marathi string that stage 11 adds or changes ("Reel आणि carousel screens सोपे"). Hindi follows the same words
(`lib/i18n/messages/hi.ts`). `{name}` is the chosen voice's name (for example "Ritu").

Totals: **6 new, 1 changed, 1 removed.**

## Points for the owner to check

- **"ऐच्छिक"** starts the line under "आवाज" and "AI व्हिडिओ": the owner can make the reel without them.
- **After a voice is made**, the line changes to "आवाज जोडला · Ritu", so the owner sees it without opening the card.
- The hint under the video button now says where the voice is: "सीनच्या खाली "आवाज" उघडा".

## New words (6)

| Key | English | Marathi |
|---|---|---|
| `reel.saveToMake` | Save the scenes; then the button to make the video comes here. | सीन जतन करा; मग इथे व्हिडिओ बनवण्याचं बटण येईल. |
| `reel.fold.voiceOff` | Optional · a natural Indian voice reads your lines | ऐच्छिक · तुमच्या ओळी भारतीय आवाजात वाचल्या जातात |
| `reel.fold.voiceOn` | Voice added · {name} | आवाज जोडला · {name} |
| `reel.fold.aiVideo` | Optional · a moving AI video behind your scenes | ऐच्छिक · सीनच्या मागे हलणारा AI व्हिडिओ |
| `carousel.moreText` | Offer badge and button text (optional) | ऑफर बॅज आणि आवाहन (ऐच्छिक) |
| `carousel.designFold` | Design, size and shop details | डिझाइन, आकार आणि दुकानाची माहिती |

Reused, not new: `common.moreOptions` ("अजून पर्याय") now also folds "Fit times" and "Rebuild from script" on the
reel screen.

## Changed (1)

| Key | Before (Marathi) | Now (Marathi) |
|---|---|---|
| `reelVideo.noVoice` | अजून आवाज नाही: व्हिडिओ आवाजाशिवाय बनेल. आवाज हवा असेल तर वर "आवाज बनवा" दाबा. | अजून आवाज नाही: व्हिडिओ आवाजाशिवाय बनेल. आवाज हवा असेल तर सीनच्या खाली "आवाज" उघडा. |

English: "No voiceover yet: the video will be silent. To add a voice, open "Voiceover" below the scenes."

## Removed (1)

| Key | Marathi | Why |
|---|---|---|
| `reel.videoBelow` | सीन जतन करा, मग खाली व्हिडिओ बनवा. | The video button now comes in the same place as "Save"; `reel.saveToMake` says so. |
