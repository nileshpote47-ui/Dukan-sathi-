# Competitor features stage 34 — Marathi words for simpler reel and carousel screens

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-16). The owner can ask for any word to be changed.**

This file lists every Marathi string that stage 34 adds, changes or removes. Hindi uses the same words (`lib/i18n/messages/hi.ts`).

Totals: **10 new, 1 changed, 4 removed.**

## Points for the owner to check

- The reel and carousel pages show the steps in a strip of numbered circles:
  - reel: **"सीन → व्हिडिओ → लोकांना दाखवा"**
  - carousel: **"स्लाइड्स → लोकांना दाखवा"**

  The post's own page starts with a card **"पुढची पायरी"** that has one big button.
- The main button on the reel video card is now shorter: **"रील लोकांना दाखवा"**. It was "रील / Short म्हणून लोकांना दाखवा", which needed two lines on a phone.
- Rarely used scene settings (scene type, transition, what to show) are inside **"या सीनचे अजून पर्याय"**.
- The carousel arrows that move a slide now carry the label **"जागा बदला"**, so they are not mistaken for "next slide".
- A post that is not yet ready shows the button **"दाखवायला तयार करा आणि पुढे चला"** on the publish page. This replaces the old dead end.

## New words

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `make.steps` | Steps | पायऱ्या | चरण |
| `make.done` | (done) | (झालं) | (हो गया) |
| `make.next` | Next step | पुढची पायरी | अगला कदम |
| `make.reel.scenes` | Scenes | सीन | सीन |
| `make.reel.video` | Video | व्हिडिओ | वीडियो |
| `make.carousel.slides` | Slides | स्लाइड्स | स्लाइड्स |
| `make.show` | Show people | लोकांना दाखवा | लोगों को दिखाएं |
| `reel.sceneMore` | More for this scene | या सीनचे अजून पर्याय | इस सीन के और विकल्प |
| `carousel.order` | Move | जागा बदला | जगह बदलें |
| `publishing.form.markReadyGo` | Mark it ready and continue | दाखवायला तयार करा आणि पुढे चला | दिखाने के लिए तैयार करें और आगे बढ़ें |

`make.done` is read aloud by screen readers only; it is not shown on screen.

## Changed

| Key | Before (mr / hi) | Now (mr / hi) |
|---|---|---|
| `reelVideo.publish` | रील / Short म्हणून लोकांना दाखवा / Reel / Short के रूप में पब्लिश करें | रील लोकांना दाखवा / रील लोगों को दिखाएं |

English stays "Publish as Reel / Short".

## Removed

Voice and music are now folded inside the video card, right above "व्हिडिओ बनवा", and each fold shows its own one-line status. The four lines below said "open it below the scenes", which is no longer true, so they were removed:

| Key | Marathi (removed) |
|---|---|
| `reelVideo.withVoice` | जतन केलेला आवाज व्हिडिओमध्ये जोडला जाईल. |
| `reelVideo.noVoice` | अजून आवाज नाही, त्यामुळे व्हिडिओत कुणी बोलणार नाही. आवाज हवा असेल तर सीनच्या खाली "आवाज" उघडा. |
| `reelVideo.withMusic` | संगीत: {name}, आवाज {percent}%. |
| `reelVideo.noMusic` | संगीत नाही. गाणं हवं असेल तर सीनच्या खाली "पार्श्वसंगीत" उघडा. |
