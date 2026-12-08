# Phase 10, Stage B — Marathi strings for the owner to approve

Every Marathi string that Stage B changed or added. The owner approves each one; anything that reads wrong is changed in the next stage. Hindi follows the same words.

Word table used (from the plan, section 10): कंटेंट → पोस्ट · ड्राफ्ट → अजून न दाखवलेली · स्टोरीबोर्ड → रीलचे सीन · व्हॉइसओव्हर → आवाज · कॅरोसेल → फोटोंची मालिका (स्वाइप पोस्ट) · ऑटोपायलट → दर आठवड्याला आपोआप पोस्ट · मीडिया → फोटो आणि व्हिडिओ · विश्लेषण → किती लोकांनी पाहिलं · प्रकाशित करा → लोकांना दाखवा · शेड्यूल → वेळ ठरलेली / वेळ ठरवा · opt-in → ग्राहकाची परवानगी.

Totals: **249 changed**, **202 new**.

## 1. Most visible (menus, statuses, main buttons)

| Where | Before | Now |
|---|---|---|
| `nav.content` | कंटेंट | **माझ्या पोस्ट** |
| `nav.publishing` | पोस्ट्स | **पाठवलेल्या पोस्ट** |
| `nav.media` | मीडिया | **फोटो आणि व्हिडिओ** |
| `nav.analytics` | विश्लेषण | **किती लोकांनी पाहिलं** |
| `nav.autopilot` | ऑटोपायलट | **आपोआप पोस्ट** |
| `nav.group.create` | मजकूर बनवा | **पोस्ट बनवा** |
| `contentStatus.DRAFT` | ड्राफ्ट | **अजून न दाखवलेली** |
| `contentStatus.READY` | तयार | **दाखवायला तयार** |
| `contentStatus.SCHEDULED` | नियोजित | **वेळ ठरलेली** |
| `contentStatus.PUBLISHED` | प्रकाशित | **लोकांना दाखवली** |
| `contentStatus.ARCHIVED` | संग्रहित | **बाजूला ठेवलेली** |
| `contentType.CAROUSEL` | कॅरोसेल | **फोटोंची मालिका** |
| `contentType.FESTIVAL` | सण कंटेंट | **सणाची पोस्ट** |
| `composer.label` | काय post करायचा? | **काय सांगायचं आहे?** |
| `create.saveDraft` | ड्राफ्ट म्हणून जतन करा | **जतन करा, नंतर दाखवा** |
| `publishing.publishButton` | प्रकाशित करा | **लोकांना दाखवा** |
| `publishing.form.now` | आत्ता प्रकाशित करा | **आत्ता दाखवा** |
| `publishing.form.schedule` | शेड्यूल करा | **वेळ ठरवा** |
| `publishing.tab.scheduled` | शेड्यूल | **वेळ ठरलेल्या** |
| `publishing.tab.published` | प्रकाशित | **दाखवलेल्या** |
| `publishing.tab.failed` | अयशस्वी | **न गेलेल्या** |
| `analytics.refresh.button` | आकडे रिफ्रेश करा | **नवीन आकडे आणा** |
| `reel.title` | रील स्टोरीबोर्ड | **रीलचे सीन** |
| `voiceover.title` | व्हॉइसओव्हर (आवाज) | **आवाज (रीलमध्ये बोलणं)** |
| `voiceover.make` | व्हॉइसओव्हर बनवा | **आवाज बनवा** |
| `carousel.title` | कॅरोसेल | **फोटोंची मालिका (स्वाइप पोस्ट)** |
| `autopilot.title` | ऑटोपायलट | **दर आठवड्याला आपोआप पोस्ट** |
| `media.title` | मीडिया | **फोटो आणि व्हिडिओ** |
| `analytics.title` | विश्लेषण | **किती लोकांनी पाहिलं** |

## 2. All changed strings


### dashboard

| Key | Before | Now |
|---|---|---|
| `dashboard.recent` | अलीकडील कंटेंट | अलीकडच्या पोस्ट |
| `dashboard.autopilotReady` | ऑटोपायलट: {n} पोस्ट तुमच्या मंजुरीसाठी तयार आहेत | आपोआप पोस्ट: {n} पोस्ट तुमच्या मंजुरीसाठी तयार आहेत |
| `dashboard.insightsEmpty` | अजून माहिती नाही. कंटेंट बनवायला सुरुवात केली की निकाल इथे दिसतील. | अजून माहिती नाही. पोस्ट बनवायला सुरुवात केली की निकाल इथे दिसतील. |
| `dashboard.overview` | तुमचा कंटेंट | तुमच्या पोस्ट |
| `dashboard.count.total` | एकूण कंटेंट | एकूण पोस्ट |
| `dashboard.count.drafts` | ड्राफ्ट | अजून न दाखवलेल्या |
| `dashboard.completeBusinessBody` | तुमची माहिती जोडा, म्हणजे पुढचा मार्केटिंग कंटेंट अधिक अचूक होईल. | तुमच्या दुकानाची माहिती भरा, म्हणजे पुढच्या पोस्ट अधिक अचूक बनतील. |

### ai

| Key | Before | Now |
|---|---|---|
| `ai.resultTitle` | AI ने तयार केलेला मजकूर | AI ने लिहिलेला मजकूर |
| `ai.copyExists` | या कंटेंटसाठी AI मजकूर आधीच आहे. नवीन आवृत्तीसाठी "बदला" वापरा. | या पोस्टसाठी AI ने मजकूर आधीच लिहिला आहे. नवीन मजकुरासाठी "बदला" वापरा. |
| `ai.notice` | शेवटच्या पायरीवर AI ने मार्केटिंग मजकूर बनवा — किंवा तुमची कल्पना ड्राफ्ट म्हणून जतन करा. | शेवटच्या पायरीवर AI ने जाहिरातीचा मजकूर लिहा — किंवा तुमची कल्पना फक्त जतन करा. |
| `ai.generateHint` | तुमच्या व्यवसाय प्रोफाइल आणि पसंतीनुसार मार्केटिंग कंटेंट बनवा. | तुमच्या दुकानाची माहिती आणि पसंतीनुसार जाहिरातीचा मजकूर लिहा. |
| `ai.usesSavedDetails` | या कंटेंटसाठी जतन केलेली माहिती वापरली जाते. गरज असल्यास आधी वर ती बदला. | या पोस्टसाठी जतन केलेली माहिती वापरली जाते. गरज असल्यास आधी वर ती बदला. |
| `ai.saveCopy` | AI कंटेंट जतन करा | AI चा मजकूर जतन करा |
| `ai.copySaved` | AI कंटेंट जतन केला. | AI चा मजकूर जतन केला. |
| `ai.noContentYet` | अजून AI कंटेंट नाही. | अजून AI ने मजकूर लिहिलेला नाही. |
| `ai.noContentHint` | या कंटेंटसाठी मार्केटिंग मजकूर बनवण्यासाठी 'बदला' उघडा. | या पोस्टसाठी जाहिरातीचा मजकूर लिहायला 'बदला' उघडा. |
| `ai.error.failed` | AI कंटेंट बनवणं सध्या उपलब्ध नाही. कृपया पुन्हा प्रयत्न करा. | AI आत्ता मजकूर लिहू शकत नाही. थोड्या वेळाने पुन्हा प्रयत्न करा. |
| `ai.error.blocked` | AI हा कंटेंट लिहू शकलं नाही. माहिती बदलून पुन्हा प्रयत्न करा. | AI हा मजकूर लिहू शकलं नाही. माहिती बदलून पुन्हा प्रयत्न करा. |

### reel

| Key | Before | Now |
|---|---|---|
| `reel.create` | रील स्टोरीबोर्ड बनवा | रीलचे सीन बनवा |
| `reel.save` | स्टोरीबोर्ड सेव्ह करा | सीन जतन करा |
| `reel.videoBelow` | स्टोरीबोर्ड सेव्ह करा, मग खाली MP4 व्हिडिओ बनवा. | सीन जतन करा, मग खाली व्हिडिओ बनवा. |
| `reel.open` | रील स्टोरीबोर्ड उघडा | रीलचे सीन उघडा |
| `reel.generate` | स्टोरीबोर्ड बनवा | सीन बनवा |
| `reel.generating` | स्टोरीबोर्ड बनत आहे… | सीन बनत आहेत… |
| `reel.rebuildTitle` | स्टोरीबोर्ड पुन्हा बनवायचा? | सीन पुन्हा बनवायचे? |
| `reel.rebuildWarning` | तुम्ही सीनमध्ये केलेले बदल जाऊन, जतन केलेल्या रील स्क्रिप्टमधून नवीन स्टोरीबोर्ड बनेल. | तुम्ही सीनमध्ये केलेले बदल जातील, आणि जतन केलेल्या रील स्क्रिप्टमधून नवीन सीन बनतील. |
| `reel.saved` | स्टोरीबोर्ड जतन केला. | सीन जतन केले. |
| `reel.error.noCopy` | आधी 'बदला' पानावर AI ने रील स्क्रिप्ट लिहा, मग स्टोरीबोर्ड बनवा. | आधी 'बदला' पानावर AI ने रीलची स्क्रिप्ट लिहा, मग सीन बनवा. |

### billing

| Key | Before | Now |
|---|---|---|
| `billing.limit.ai_text_generation` | तुमची या महिन्याची AI मजकूर मर्यादा संपली आहे. पुढे मजकूर तयार करण्यासाठी प्लॅन अपग्रेड करा. | या महिन्यात AI ने लिहायच्या पोस्टची मर्यादा संपली. आणखी पोस्टसाठी प्लॅन वाढवा. |
| `billing.feature.social_publishing` | प्रकाशित पोस्ट | लोकांना दाखवलेल्या पोस्ट |
| `billing.limit.social_publishing` | तुमची या महिन्याची प्रकाशन मर्यादा संपली आहे. आणखी प्रकाशित करण्यासाठी प्लॅन अपग्रेड करा. | या महिन्यात पोस्ट दाखवण्याची मर्यादा संपली आहे. आणखी पोस्ट दाखवायच्या असतील तर मोठा प्लॅन घ्या. |
| `billing.feature.voiceover` | रील व्हॉइसओव्हर | रीलसाठी आवाज |
| `billing.limit.voiceover` | या महिन्यातले तुमच्या प्लॅनमधले सगळे रील व्हॉइसओव्हर वापरले गेले. आणखी बनवण्यासाठी प्लॅन वाढवा. | या महिन्यातले तुमच्या प्लॅनमधले सगळे रील-आवाज वापरले गेले. आणखी बनवण्यासाठी प्लॅन वाढवा. |
| `billing.entitlement.voiceover` | महिन्याला {n} रील व्हॉइसओव्हर | महिन्याला {n} रील-आवाज |
| `billing.autopilot` | ऑटोपायलट: दर आठवड्याला {n} तयार पोस्ट | आपोआप पोस्ट: दर आठवड्याला {n} तयार पोस्ट |
| `billing.feature.ai_text_generation` | AI कंटेंट | AI ने लिहिलेल्या पोस्ट |
| `billing.feature.reel_generation` | रील स्टोरीबोर्ड | रीलचे सीन |
| `billing.entitlement.ai_text_generation` | महिन्याला {n} AI कंटेंट | महिन्याला {n} AI ने लिहिलेल्या पोस्ट |
| `billing.entitlement.reel_generation` | महिन्याला {n} रील स्टोरीबोर्ड | महिन्याला {n} रीलचे सीन |
| `billing.limit.reel_generation` | या महिन्याची रील स्टोरीबोर्डची मर्यादा संपली. आणखी स्टोरीबोर्डसाठी प्लॅन अपग्रेड करा. | या महिन्यातली रीलच्या सीनची मर्यादा संपली. आणखी रीलसाठी प्लॅन वाढवा. |

### publishing

| Key | Before | Now |
|---|---|---|
| `publishing.notice` | येथील शेड्यूल फक्त कॅलेंडरमध्ये तारीख ठरवते. त्या वेळी चॅनेलवर पोस्ट करण्यासाठी प्रकाशित करा › शेड्यूल वापरा. | इथे ठरवलेली तारीख फक्त कॅलेंडरमध्ये दिसते. त्या वेळी Facebook/Instagram वर आपोआप टाकायची असेल तर "लोकांना दाखवा" › "वेळ ठरवा" वापरा. |
| `publishing.title` | पोस्ट्स | पाठवलेल्या पोस्ट |
| `publishing.subtitle` | तुम्ही प्रकाशित किंवा शेड्यूल केलेल्या पोस्ट आणि त्यांचे निकाल. | तुम्ही लोकांना दाखवलेल्या किंवा वेळ ठरवलेल्या पोस्ट, आणि त्यांचं काय झालं. |
| `publishing.status.SCHEDULED` | शेड्यूल | वेळ ठरलेली |
| `publishing.status.PUBLISHED` | प्रकाशित | लोकांना दाखवली |
| `publishing.status.FAILED` | अयशस्वी | गेली नाही |
| `publishing.scheduledFor` | {date} ला शेड्यूल | {date} ला जाईल |
| `publishing.publishedAt` | {date} ला प्रकाशित | {date} ला दाखवली |
| `publishing.history` | प्रकाशन | कुठे दाखवली |
| `publishing.historyEmpty` | अजून प्रकाशित केलेले नाही. | अजून कुठेही दाखवलेली नाही. |
| `publishing.form.title` | “{title}” प्रकाशित करा | “{title}” लोकांना दाखवा |
| `publishing.form.subtitle` | कुठे प्रकाशित करायचे ते निवडा, पोस्ट तपासा, मग लगेच प्रकाशित करा किंवा शेड्यूल करा. | कुठे दाखवायची ते निवडा, पोस्ट तपासा, मग लगेच दाखवा किंवा वेळ ठरवा. |
| `publishing.form.confirm` | मी ही पोस्ट तपासली आहे आणि {account} वर प्रकाशित करायची आहे. | मी ही पोस्ट तपासली आहे आणि ती {account} वर दाखवायची आहे. |
| `publishing.form.submitNow` | आत्ता प्रकाशित करा | आत्ता लोकांना दाखवा |
| `publishing.form.submitSchedule` | पोस्ट शेड्यूल करा | या वेळी दाखवा |
| `publishing.form.published` | {channel} वर प्रकाशित झाले. | {channel} वर दाखवली. |
| `publishing.form.scheduled` | शेड्यूल झाले. निवडलेल्या वेळी प्रकाशित होईल. | वेळ ठरली. निवडलेल्या वेळी पोस्ट आपोआप जाईल. |
| `publishing.form.failed` | प्रकाशन अयशस्वी झाले. खाली तपशील पहा. | काहीतरी अडलं — पोस्ट गेली नाही. खाली कारण पाहा. |
| `publishing.form.fixIssues` | प्रकाशित करण्यापूर्वी हे दुरुस्त करा: | पोस्ट दाखवण्याआधी हे दुरुस्त करा: |
| `publishing.validation.needsVideo` | YouTube साठी रील व्हिडिओ लागतो. रीलच्या स्टोरीबोर्ड पानावर व्हिडिओ बनवा आणि इथे निवडा. | YouTube साठी रीलचा व्हिडिओ लागतो. रीलच्या सीनच्या पानावर व्हिडिओ बनवा आणि इथे निवडा. |
| `publishing.error.ENTITLEMENT_LIMIT` | या महिन्याची प्रकाशन मर्यादा संपली. अधिक प्रकाशनासाठी प्लॅन अपग्रेड करा. | या महिन्यात पोस्ट दाखवण्याची मर्यादा संपली. आणखी पोस्टसाठी मोठा प्लॅन घ्या. |
| `publishing.error.contentNotReady` | प्रकाशित करण्यापूर्वी मजकूर “तयार” म्हणून चिन्हांकित करा. | लोकांना दाखवण्यापूर्वी पोस्टला “दाखवायला तयार” अशी खूण करा. |
| `publishing.contacts.policy` | ग्राहकाला संदेश पाठवण्यापूर्वी WhatsApp त्यांची परवानगी (opt-in) मागते. आधी विचारा, इथे जोडा आणि STOP उत्तराचा आदर करा. | ग्राहकाला संदेश पाठवण्यापूर्वी WhatsApp त्यांची परवानगी मागतं. आधी ग्राहकाला विचारा, मग इथे जोडा. ग्राहकाने "STOP" पाठवलं तर त्याला संदेश पाठवणं बंद करा. |
| `publishing.form.youtubePrivate` | Google app मंजूर करेपर्यंत, नवीन app ने upload केलेले video YouTube private ठेवतो. YouTube Studio मधून तुम्ही तो public करू शकता. | Google ने आमचं app मंजूर करेपर्यंत YouTube नवीन व्हिडिओ "Private" (फक्त तुम्हाला दिसणारा) ठेवतं. YouTube Studio मध्ये जाऊन तुम्ही तो "Public" (सगळ्यांना दिसणारा) करू शकता. |
| `publishing.empty.scheduled` | काहीही शेड्यूल केलेलं नाही. | एकाही पोस्टची वेळ ठरलेली नाही. |
| `publishing.empty.published` | अजून काहीही प्रकाशित झालेलं नाही. | अजून एकही पोस्ट लोकांना दाखवलेली नाही. |
| `publishing.emptyHint` | कोणताही तयार कंटेंट उघडा आणि 'प्रकाशित करा' निवडा. | दाखवायला तयार असलेली कोणतीही पोस्ट उघडा आणि 'लोकांना दाखवा' निवडा. |
| `publishing.cancelBody` | ती प्रकाशित होणार नाही. नंतर तुम्ही ती पुन्हा बनवू शकता. | ती लोकांना दाखवली जाणार नाही. नंतर तुम्ही ती पुन्हा बनवू शकता. |
| `publishing.deletedContent` | हटवलेला कंटेंट | हटवलेली पोस्ट |
| `publishing.form.noMedia` | या कंटेंटचा अजून कोणताही फोटो किंवा पोस्टर जतन केलेला नाही. | या पोस्टसाठी अजून कोणताही फोटो किंवा पोस्टर जतन केलेला नाही. |
| `publishing.form.alreadyPublished` | हा कंटेंट या खात्यावर आधीच प्रकाशित झाला आहे. | ही पोस्ट या खात्यावर आधीच दाखवली आहे. |
| `publishing.form.allowRepeat` | तरीही पुन्हा प्रकाशित करा | तरीही पुन्हा दाखवा |
| `publishing.error.alreadyPublished` | हा कंटेंट या खात्यावर आधीच प्रकाशित झाला आहे. पुन्हा पोस्ट करण्यासाठी “तरीही पुन्हा प्रकाशित करा” निवडा. | ही पोस्ट या खात्यावर आधीच दाखवली आहे. पुन्हा टाकायची असेल तर “तरीही पुन्हा दाखवा” निवडा. |
| `publishing.accounts.youtubeHint` | तुमचे रील व्हिडिओ YouTube Shorts म्हणून प्रकाशित करण्यासाठी चॅनेल जोडा. | तुमचे रील व्हिडिओ YouTube Shorts म्हणून दाखवण्यासाठी चॅनेल जोडा. |
| `publishing.accounts.disconnectBody` | या खात्याच्या शेड्यूल केलेल्या पोस्ट रद्द होतील आणि त्याची परवानगी Dukaan Sathi मधून हटवली जाईल. | या खात्यावर वेळ ठरलेल्या पोस्ट रद्द होतील आणि त्याची परवानगी Dukaan Sathi मधून काढली जाईल. |
| `publishing.accounts.permissions` | मागितलेल्या परवानग्या | इथे Dukaan Sathi काय करू शकतं? |
| `publishing.form.carouselBadge` | कॅरोसेल · {n} स्लाइड्स | फोटोंची मालिका · {n} फोटो |

### analytics

| Key | Before | Now |
|---|---|---|
| `analytics.subtitle` | तुम्ही काय तयार केले, प्रकाशित केले आणि वापरले — Dukaan Sathi मधील खऱ्या कामावरून. | तुम्ही काय बनवलं, काय लोकांना दाखवलं आणि काय वापरलं — Dukaan Sathi मधल्या खऱ्या कामावरून. |
| `analytics.insight.noChannels` | अजून कोणतेही प्रकाशन चॅनेल जोडलेले नाही. इथून प्रकाशित करण्यासाठी Facebook किंवा Instagram जोडा. | अजून एकही खातं जोडलेलं नाही. इथून पोस्ट दाखवण्यासाठी Facebook किंवा Instagram जोडा. |
| `analytics.insight.readyNotScheduled` | तुमच्याकडे {ready} पोस्ट तयार आहेत पण फक्त {scheduled} शेड्यूल आहेत. | तुमच्याकडे {ready} पोस्ट तयार आहेत, पण फक्त {scheduled} पोस्टची वेळ ठरली आहे. |
| `analytics.insight.mostlyDrafts` | तुमचा बहुतेक मजकूर अजून ड्राफ्टमध्ये आहे ({total} पैकी {n}). | तुमच्या बहुतेक पोस्ट अजून कुणालाही दाखवलेल्या नाहीत ({total} पैकी {n}). |
| `analytics.insight.upcoming` | {n} पोस्ट लवकरच प्रकाशित होण्यासाठी शेड्यूल आहेत. | {n} पोस्टची वेळ ठरली आहे; त्या लवकरच लोकांना दिसतील. |
| `analytics.insight.publishedMore` | मागील काळापेक्षा जास्त प्रकाशित केले ({n} विरुद्ध {previous}). | आधीपेक्षा जास्त पोस्ट लोकांना दाखवल्या ({n}, आधी {previous}). |
| `analytics.insight.publishedLess` | मागील काळापेक्षा कमी प्रकाशित केले ({n} विरुद्ध {previous}). | आधीपेक्षा कमी पोस्ट लोकांना दाखवल्या ({n}, आधी {previous}). |
| `analytics.insight.topChannel` | {channel} हे तुमचे सर्वात सक्रिय चॅनेल आहे ({n} प्रकाशित). | {channel} वर तुम्ही सर्वात जास्त पोस्ट दाखवल्या ({n}). |
| `analytics.card.created` | तयार केलेला मजकूर | बनवलेल्या पोस्ट |
| `analytics.card.published` | प्रकाशित | दाखवलेल्या |
| `analytics.card.scheduled` | शेड्यूल | वेळ ठरलेल्या |
| `analytics.card.successHint` | {published} प्रकाशित, {failed} अयशस्वी | {published} दाखवल्या, {failed} गेल्या नाहीत |
| `analytics.card.noFinished` | अजून काहीही प्रकाशित किंवा अयशस्वी नाही | अजून एकही पोस्ट गेलेली नाही |
| `analytics.card.ai` | AI मजकूर | AI ने लिहिलेल्या पोस्ट |
| `analytics.series.created` | तयार केलेला मजकूर | बनवलेल्या पोस्ट |
| `analytics.series.published` | प्रकाशित पोस्ट | दाखवलेल्या पोस्ट |
| `analytics.series.ai` | तयार केलेला AI मजकूर | AI ने लिहिलेल्या पोस्ट |
| `analytics.content` | मजकूर | पोस्ट |
| `analytics.contentNow` | आतापर्यंत: {total} — {draft} ड्राफ्ट, {ready} तयार, {published} प्रकाशित. | आतापर्यंत: {total} — {draft} अजून न दाखवलेल्या, {ready} तयार, {published} लोकांना दाखवल्या. |
| `analytics.engagementHint` | तुमच्या प्रकाशित पोस्टसाठी Facebook आणि Instagram ने दिलेले आकडे. नवीन आकड्यांसाठी रिफ्रेश करा. | तुम्ही दाखवलेल्या पोस्टचे Facebook आणि Instagram कडून आलेले आकडे. नवीन आकड्यांसाठी "नवीन आकडे आणा" दाबा. |
| `analytics.export.content` | मजकूर यादी | पोस्टची यादी |
| `analytics.empty.created` | या तारखांमध्ये कोणताही मजकूर तयार झाला नाही. | या तारखांमध्ये एकही पोस्ट बनली नाही. |
| `analytics.empty.published` | या तारखांमध्ये काहीही प्रकाशित झाले नाही. | या तारखांमध्ये एकही पोस्ट दाखवली नाही. |
| `analytics.empty.ai` | या तारखांमध्ये AI मजकूर तयार झाला नाही. | या तारखांमध्ये AI ने एकही पोस्ट लिहिली नाही. |
| `analytics.empty.content` | या तारखांमध्ये मजकूर नाही. | या तारखांमध्ये पोस्ट नाहीत. |
| `analytics.empty.engagement` | अजून लाइक्स किंवा कमेंट्स नाहीत. Facebook किंवा Instagram वर प्रकाशित करा, मग आकडे रिफ्रेश करा. | अजून लाइक्स किंवा कमेंट्स नाहीत. Facebook किंवा Instagram वर पोस्ट दाखवा, मग नवीन आकडे आणा. |
| `analytics.error.load` | विश्लेषण लोड झाले नाही. पुन्हा प्रयत्न करा. | ही माहिती उघडली नाही. पुन्हा प्रयत्न करा. |
| `analytics.avgDelay` | शेड्यूल केलेल्या पोस्ट सरासरी ठरलेल्या वेळेनंतर {minutes} मिनिटांनी गेल्या. | वेळ ठरलेल्या पोस्ट सरासरी ठरलेल्या वेळेनंतर {minutes} मिनिटांनी गेल्या. |
| `analytics.recentPublished` | अलीकडे प्रकाशित | अलीकडे दाखवलेल्या |

### composer

| Key | Before | Now |
|---|---|---|
| `composer.openDraft` | जतन केलेला ड्राफ्ट उघडा | जतन केलेली पोस्ट उघडा |
| `composer.created` | तुमचा पोस्ट तयार आहे. एकदा तपासा, हवं तर बदला, मग प्रकाशित करा. | तुमची पोस्ट तयार आहे. एकदा तपासा, हवं तर बदला, मग लोकांना दाखवा. |

### directPoster

| Key | Before | Now |
|---|---|---|
| `directPoster.confirmed` | पोस्टर निश्चित झाला. आता तुम्ही तो प्रकाशित करू शकता. | पोस्टर निश्चित झाला. आता तुम्ही तो लोकांना दाखवू शकता. |
| `directPoster.reviewFirst` | हा AI पोस्टर प्रकाशित करण्यापूर्वी त्याच्या मीडिया पानावर तपासून निश्चित करा. | हा AI पोस्टर लोकांना दाखवण्यापूर्वी त्याच्या पानावर तपासून पक्का करा. |

### progress

| Key | Before | Now |
|---|---|---|
| `progress.summary` | {created} बनवले · {published} प्रकाशित | {created} बनवल्या · {published} दाखवल्या |

### voiceover

| Key | Before | Now |
|---|---|---|
| `voiceover.body` | जतन केलेल्या स्टोरीबोर्डमधील तुमच्या व्हॉइसओव्हर ओळी, त्या ज्या भाषेत लिहिल्या आहेत त्याच भाषेत नैसर्गिक भारतीय आवाजात वाचल्या जातात. शब्दशः, काहीही जोडलं जात नाही. | जतन केलेल्या सीनमधल्या तुमच्या "बोलायच्या ओळी", त्या ज्या भाषेत लिहिल्या आहेत त्याच भाषेत, भारतीय आवाजात वाचल्या जातात. शब्दशः — काहीही जोडलं जात नाही. |
| `voiceover.suggest.lines` | तुमच्या voiceover ओळी {language} मध्ये आहेत. “शिफारस केलेला” आवाज वापरा — तो त्यांना सर्वात योग्य आहे. | तुमच्या बोलायच्या ओळी {language} मध्ये आहेत. “शिफारस केलेला” आवाज निवडा — तो त्यांना सर्वात योग्य आहे. |
| `voiceover.error.voiceLanguage` | हा आवाज दुसऱ्या भाषेचा आहे. तुमच्या voiceover ओळींच्या भाषेचा आवाज निवडा. | हा आवाज दुसऱ्या भाषेचा आहे. तुमच्या बोलायच्या ओळी ज्या भाषेत आहेत, त्या भाषेचा आवाज निवडा. |
| `voiceover.again` | नवीन व्हॉइसओव्हर बनवा | नवीन आवाज बनवा |
| `voiceover.making` | व्हॉइसओव्हर बनत आहे… | आवाज बनत आहे… |
| `voiceover.ready` | तुमचा व्हॉइसओव्हर तयार आहे. रीलसोबत ऐकण्यासाठी प्रिव्ह्यूवर Play दाबा. | तुमचा आवाज तयार आहे. रीलसोबत ऐकण्यासाठी पूर्वदृश्यावर Play (▶) दाबा. |
| `voiceover.current` | सध्याचा व्हॉइसओव्हर (प्रिव्ह्यूसोबत वाजतो) | सध्याचा आवाज (पूर्वदृश्यासोबत वाजतो) |
| `voiceover.player` | रील व्हॉइसओव्हर | रीलचा आवाज |
| `voiceover.costOne` | तुमच्या प्लॅनमधला 1 व्हॉइसओव्हर वापरला जाईल | तुमच्या प्लॅनमधला 1 रील-आवाज वापरला जाईल |
| `voiceover.cost` | 1 व्हॉइसओव्हर वापरला जाईल · या महिन्यात {remaining} शिल्लक | 1 रील-आवाज वापरला जाईल · या महिन्यात {remaining} शिल्लक |
| `voiceover.needLines` | आधी किमान एका सीनमध्ये व्हॉइसओव्हर ओळ लिहा आणि स्टोरीबोर्ड जतन करा. | आधी किमान एका सीनमध्ये बोलायची ओळ लिहा आणि सीन जतन करा. |
| `voiceover.error.notConfigured` | व्हॉइसओव्हर अजून उपलब्ध नाही. | आवाज बनवणं अजून उपलब्ध नाही. |
| `voiceover.error.noLines` | जतन केलेल्या स्टोरीबोर्डमध्ये व्हॉइसओव्हर ओळी नाहीत. त्या लिहून आधी जतन करा. | जतन केलेल्या सीनमध्ये बोलायच्या ओळी नाहीत. त्या लिहून आधी जतन करा. |
| `voiceover.error.tooLong` | व्हॉइसओव्हर ओळी खूप मोठ्या आहेत. त्या लहान करून पुन्हा जतन करा. | बोलायच्या ओळी खूप मोठ्या आहेत. त्या लहान करून पुन्हा जतन करा. |

### autopilot

| Key | Before | Now |
|---|---|---|
| `autopilot.description` | दर आठवड्याला AI तुमचे पोस्ट तयार करतं. प्रत्येक पोस्ट तुम्ही एका टॅपने मंजूर करा; मंजूर पोस्ट ठरलेल्या दिवशी आपोआप जातात. | दर आठवड्याला AI तुमच्या पोस्ट तयार करतं. प्रत्येक पोस्ट तुम्ही एका टॅपने मंजूर करा; मंजूर पोस्ट ठरलेल्या दिवशी आपोआप जातात. |
| `autopilot.upsellTitle` | ऑटोपायलट या प्लॅनमध्ये आहे: {plans} | दर आठवड्याला आपोआप पोस्ट या प्लॅनमध्ये आहे: {plans} |
| `autopilot.settings` | ऑटोपायलट सेटिंग्ज | आपोआप पोस्टची सेटिंग |
| `autopilot.settingsHint` | दर सोमवारी त्या आठवड्याचे {n} पोस्ट तयार होतात. | दर सोमवारी त्या आठवड्याच्या {n} पोस्ट तयार होतात. |
| `autopilot.turnOn` | ऑटोपायलट चालू करा | आपोआप पोस्ट चालू करा |
| `autopilot.savedOn` | ऑटोपायलट चालू झालं. या आठवड्याचे पोस्ट एका तासात तयार होतील. | आपोआप पोस्ट चालू झालं. या आठवड्याच्या पोस्ट एका तासात तयार होतील. |
| `autopilot.savedOff` | ऑटोपायलट सेटिंग्ज जतन झाल्या (बंद). | सेटिंग जतन झाली (आपोआप पोस्ट बंद). |
| `autopilot.week` | या आठवड्याचे पोस्ट | या आठवड्याच्या पोस्ट |
| `autopilot.weekOff` | ऑटोपायलट बंद आहे. या आठवड्याचे पोस्ट मिळवण्यासाठी चालू करा. | आपोआप पोस्ट बंद आहे. या आठवड्याच्या पोस्ट मिळवण्यासाठी चालू करा. |
| `autopilot.approveAll` | सगळे {n} मंजूर करा | सगळ्या {n} मंजूर करा |
| `autopilot.status.SKIPPED` | वगळला | वगळली |
| `autopilot.error.plan` | ऑटोपायलट Premium प्लॅनमध्ये आहे. | दर आठवड्याला आपोआप पोस्ट Premium प्लॅनमध्ये आहे. |
| `autopilot.error.decided` | हा पोस्ट आधीच मंजूर किंवा वगळला आहे. | ही पोस्ट आधीच मंजूर केली आहे किंवा वगळली आहे. |
| `autopilot.reelHint` | मंजूर दाबलं की या फोनवर व्हिडिओ बनेल (पान उघडं ठेवा) आणि रील म्हणून शेड्यूल होईल. आधी तुमचा आवाज जोडायचा असेल तर बदला दाबा. | मंजूर दाबलं की या फोनवर व्हिडिओ बनेल (पान उघडं ठेवा) आणि रीलची वेळ ठरेल. आधी तुमचा आवाज जोडायचा असेल तर बदला दाबा. |
| `autopilot.reelVideoReady` | व्हिडिओ तयार आहे. मंजूर दाबलं की रील म्हणून शेड्यूल होईल. | व्हिडिओ तयार आहे. मंजूर दाबलं की रीलची वेळ ठरेल. |

### reelVideo

| Key | Before | Now |
|---|---|---|
| `reelVideo.body` | सेव्ह केलेल्या स्टोरीबोर्डमधून तुमचा फोनच व्हिडिओ बनवतो: फोटो, स्क्रीनवरचा मजकूर, दुकानाचं नाव आणि व्हॉइसओव्हर. मोफत — तयार होईपर्यंत काहीही फोनबाहेर जात नाही. | जतन केलेल्या सीनमधून तुमचा फोनच व्हिडिओ बनवतो: फोटो, स्क्रीनवरचा मजकूर, दुकानाचं नाव आणि आवाज. मोफत — तयार होईपर्यंत काहीही फोनबाहेर जात नाही. |
| `reelVideo.publish` | रील / Short म्हणून प्रकाशित करा | रील / Short म्हणून लोकांना दाखवा |
| `reelVideo.saveFirst` | आधी स्टोरीबोर्ड सेव्ह करा. व्हिडिओ सेव्ह केलेल्या स्टोरीबोर्ड मधूनच बनतो. | आधी सीन जतन करा. व्हिडिओ जतन केलेल्या सीनमधूनच बनतो. |
| `reelVideo.withVoice` | सेव्ह केलेला व्हॉइसओव्हर व्हिडिओमध्ये जोडला जाईल. | जतन केलेला आवाज व्हिडिओमध्ये जोडला जाईल. |
| `reelVideo.noVoice` | अजून व्हॉइसओव्हर नाही: व्हिडिओ आवाजाशिवाय बनेल. आवाज हवा असेल तर वर व्हॉइसओव्हर बनवा. | अजून आवाज नाही: व्हिडिओ आवाजाशिवाय बनेल. आवाज हवा असेल तर वर "आवाज बनवा" दाबा. |
| `reelVideo.error.audioUnsupported` | या ब्राउझरमध्ये व्हिडिओमध्ये व्हॉइसओव्हर जोडता येत नाही. कृपया फोनवरचा Chrome वापरा. | या ब्राउझरमध्ये व्हिडिओत आवाज जोडता येत नाही. कृपया फोनवरचा Chrome वापरा. |
| `reelVideo.error.picture` | स्टोरीबोर्डमधला एक फोटो उघडला नाही. फोटो तपासून पुन्हा प्रयत्न करा. | सीनमधला एक फोटो उघडला नाही. फोटो तपासून पुन्हा प्रयत्न करा. |
| `reelVideo.error.audio` | व्हॉइसओव्हर वाचता आला नाही. व्हॉइसओव्हर पुन्हा बनवून प्रयत्न करा. | आवाज वाचता आला नाही. आवाज पुन्हा बनवून प्रयत्न करा. |
| `reelVideo.error.noStoryboard` | आधी स्टोरीबोर्ड सेव्ह करा. | आधी सीन जतन करा. |

### landing

| Key | Before | Now |
|---|---|---|
| `landing.point2` | पोस्टर बनवा आणि Facebook, Instagram वर प्रकाशित करा | पोस्टर बनवा आणि Facebook, Instagram वर लोकांना दाखवा |

### business

| Key | Before | Now |
|---|---|---|
| `business.subtitle` | ही माहिती तुमच्या मार्केटिंग कंटेंटवर दिसते. | ही माहिती तुमच्या पोस्टवर दिसते. |

### field

| Key | Before | Now |
|---|---|---|
| `field.languageHint` | ॲपसाठी आणि तुमच्या मार्केटिंग कंटेंटसाठी वापरली जाते. | ॲपसाठी आणि तुमच्या पोस्टसाठी वापरली जाते. |

### errors

| Key | Before | Now |
|---|---|---|
| `errors.contentNotFound` | हा कंटेंट सापडला नाही. | ही पोस्ट सापडली नाही. |
| `errors.archivedReadOnly` | संग्रहित कंटेंट बदलता येत नाही. | बाजूला ठेवलेली पोस्ट बदलता येत नाही. |

### create

| Key | Before | Now |
|---|---|---|
| `create.saved` | ड्राफ्ट म्हणून जतन केलं. | जतन केलं. अजून कुणालाही दिसत नाही. |

### content

| Key | Before | Now |
|---|---|---|
| `content.title` | कंटेंट | माझ्या पोस्ट |
| `content.emptyTitle` | तुमचा पहिला मार्केटिंग कंटेंट इथून सुरू होतो. | तुमची पहिली पोस्ट इथून सुरू होते. |
| `content.emptyBody` | Dukaan Sathi ला सांगा तुम्हाला काय प्रमोट करायचं आहे आणि ड्राफ्ट म्हणून जतन करा. | Dukaan Sathi ला सांगा तुम्हाला कशाची जाहिरात करायची आहे, आणि पोस्ट जतन करा. |
| `content.noMatchTitle` | जुळणारा कंटेंट नाही | जुळणारी पोस्ट नाही |
| `content.deleteTitle` | हा कंटेंट हटवायचा? | ही पोस्ट हटवायची? |
| `content.deleteBody` | “{title}” कायमचा काढला जाईल. हे परत आणता येणार नाही. | “{title}” कायमची काढली जाईल. ती परत आणता येणार नाही. |
| `content.deleted` | कंटेंट हटवला. | पोस्ट हटवली. |
| `content.editTitle` | कंटेंट बदला | पोस्ट बदला |
| `content.noActions` | या कंटेंटसाठी स्थिती बदल उपलब्ध नाहीत. | या पोस्टची स्थिती आत्ता बदलता येत नाही. |
| `content.archivedNote` | संग्रहित कंटेंट फक्त वाचता येतो. तरीही तुम्ही तो हटवू शकता. | बाजूला ठेवलेली पोस्ट फक्त वाचता येते. तरीही तुम्ही ती हटवू शकता. |
| `content.action.READY` | तयार म्हणून खूण करा | दाखवायला तयार म्हणून खूण करा |
| `content.action.DRAFT` | परत ड्राफ्टमध्ये न्या | परत "अजून न दाखवलेली" करा |
| `content.action.ARCHIVED` | संग्रहित करा | बाजूला ठेवा |
| `content.archiveTitle` | हा कंटेंट संग्रहित करायचा? | ही पोस्ट बाजूला ठेवायची? |
| `content.archiveBody` | संग्रहित कंटेंट फक्त वाचता येतो. तरीही तुम्ही तो पाहू किंवा हटवू शकता. | बाजूला ठेवलेली पोस्ट फक्त वाचता येते. तरीही तुम्ही ती पाहू किंवा हटवू शकता. |
| `content.archiveConfirm` | हो, संग्रहित करा | हो, बाजूला ठेवा |
| `content.notFoundTitle` | कंटेंट सापडला नाही | पोस्ट सापडली नाही |
| `content.notFoundBody` | तो हटवला गेला असेल, किंवा तो दुसऱ्या खात्याचा असेल. | ती हटवली गेली असेल, किंवा ती दुसऱ्या खात्याची असेल. |
| `content.backToList` | कंटेंटवर परत | माझ्या पोस्टवर परत |

### contentField

| Key | Before | Now |
|---|---|---|
| `contentField.title` | कंटेंटचं शीर्षक | पोस्टचं नाव |
| `contentField.language` | कंटेंटची भाषा | पोस्टची भाषा |
| `contentField.type` | कंटेंटचा प्रकार | पोस्टचा प्रकार |
| `contentField.templateHint` | ऐच्छिक — या कंटेंटसाठी रचना निवडा. | ऐच्छिक — या पोस्टसाठी रचना निवडा. |

### calendar

| Key | Before | Now |
|---|---|---|
| `calendar.subtitle` | तुम्ही ठरवलेला कंटेंट आणि चॅनेलवर शेड्यूल केलेल्या पोस्ट, तारखेनुसार. | तुम्ही ठरवलेल्या पोस्ट आणि Facebook/Instagram वर वेळ ठरवलेल्या पोस्ट, तारखेनुसार. |
| `calendar.scheduleOnDay` | या दिवशी पोस्ट शेड्यूल करा | या दिवशी पोस्टची वेळ ठरवा |
| `calendar.noReadyPosts` | अजून एकही पोस्ट तयार नाही. पोस्ट बनवा, "तयार" करा, मग इथे शेड्यूल करा. | अजून एकही पोस्ट तयार नाही. पोस्ट बनवा, "तयार" करा, मग इथे तिची वेळ ठरवा. |
| `calendar.draftsHint` | ड्राफ्ट "तयार" केल्यावर इथे दिसतील. | पोस्ट "दाखवायला तयार" केल्यावर इथे दिसतील. |
| `calendar.notice` | एखाद्या तारखेवर टॅप करा — त्या दिवशी ठरलेल्या पोस्ट दिसतील. आजपासून पुढच्या दिवशी तिथूनच तयार पोस्ट निवडून शेड्यूल करता येते. | एखाद्या तारखेवर टॅप करा — त्या दिवशी ठरलेल्या पोस्ट दिसतील. आजपासून पुढच्या दिवशी तिथूनच तयार पोस्ट निवडून तिची वेळ ठरवता येते. |
| `calendar.emptyTitle` | अजून काहीही शेड्यूल केलेलं नाही. | अजून एकाही पोस्टची वेळ ठरलेली नाही. |
| `calendar.emptyBody` | प्रकाशन मधून पोस्ट शेड्यूल करा, किंवा कंटेंटसाठी तारीख ठरवा — ते इथे दिसेल. | "पाठवलेल्या पोस्ट" मधून वेळ ठरवा, किंवा पोस्टसाठी तारीख ठरवा — ती इथे दिसेल. |

### marketing

| Key | Before | Now |
|---|---|---|
| `marketing.subtitle` | यामुळे Dukaan Sathi तुमच्या व्यवसायाला शोभेल असा कंटेंट बनवतं. | यामुळे Dukaan Sathi तुमच्या दुकानाला शोभतील अशा पोस्ट बनवतं. |
| `marketing.contentLanguage` | कंटेंटची मूळ भाषा | पोस्टची मूळ भाषा |

### media

| Key | Before | Now |
|---|---|---|
| `media.filter` | मीडिया फिल्टर | फोटो आणि व्हिडिओ निवडा |
| `media.pagination` | मीडिया पाने | फोटो आणि व्हिडिओची पानं |
| `media.emptyTitle` | अजून मीडिया नाही | अजून फोटो किंवा व्हिडिओ नाही |
| `media.emptyHint` | एखादा कंटेंट उघडून “पोस्टर बनवा” निवडा, किंवा तुमच्या मालाचा फोटो अपलोड करा. | एखादी पोस्ट उघडून “पोस्टर बनवा” निवडा, किंवा तुमच्या मालाचा फोटो टाका. |
| `media.noContent` | कंटेंटशी जोडलेलं नाही | कुठल्याही पोस्टशी जोडलेलं नाही |
| `media.backToList` | मीडियावर परत | फोटो आणि व्हिडिओवर परत |
| `media.notFoundTitle` | मीडिया सापडला नाही | हा फोटो सापडला नाही |
| `media.deleteWarning` | फाइल कायमची काढली जाईल. ती वापरणाऱ्या रील स्टोरीबोर्डमध्ये त्या सीनला फोटो दिसणार नाही. | फाइल कायमची काढली जाईल. ज्या रीलच्या सीनमध्ये हा फोटो आहे, तिथे तो दिसणार नाही. |
| `media.previewAlt` | मीडियाचं पूर्वदृश्य | फोटोचं पूर्वदृश्य |
| `media.shareHint` | फाइल डाउनलोड करून स्वतः शेअर करा, किंवा कंटेंट पानावरून थेट प्रकाशित करा. | फाइल डाउनलोड करून स्वतः शेअर करा, किंवा पोस्टच्या पानावरून थेट लोकांना दाखवा. |
| `media.detail.content` | कंटेंट | पोस्ट |
| `media.forContent` | पोस्टर आणि मीडिया | पोस्टर, फोटो आणि व्हिडिओ |
| `media.forContentHint` | हा कंटेंट शेअर करण्यास तयार दृश्यात बदला. | ही पोस्ट शेअर करायला तयार चित्रात बदला. |

### poster

| Key | Before | Now |
|---|---|---|
| `poster.backToContent` | कंटेंटवर परत | पोस्टवर परत |
| `poster.textsHint` | तुमच्या कंटेंटमधून भरलेला. वाचायला सोपं जावं म्हणून छोटा ठेवा. | तुमच्या पोस्टमधून भरलेला. वाचायला सोपं जावं म्हणून छोटा ठेवा. |

### aiVideo

| Key | Before | Now |
|---|---|---|
| `aiVideo.error.saveFirst` | आधी स्टोरीबोर्ड सेव्ह करा, मग AI व्हिडिओ बनवा. | आधी सीन जतन करा, मग AI व्हिडिओ बनवा. |
| `aiVideo.error.partsOld` | भाग लिहिल्यानंतर स्टोरीबोर्ड बदलला आहे. भाग पुन्हा लिहा. | भाग लिहिल्यानंतर सीन बदलले आहेत. भाग पुन्हा लिहा. |
| `aiVideo.parts.stale` | भाग लिहिल्यानंतर तुम्ही स्टोरीबोर्ड बदलला आहे. व्हिडिओ तुमच्या सीनशी जुळावेत म्हणून भाग पुन्हा लिहा. | भाग लिहिल्यानंतर तुम्ही सीन बदलले आहेत. व्हिडिओ तुमच्या सीनशी जुळावा म्हणून भाग पुन्हा लिहा. |

### carousel

| Key | Before | Now |
|---|---|---|
| `carousel.wrongType` | कॅरोसेल फक्त “कॅरोसेल” प्रकारच्या मजकुरासाठी बनतो. नवीन कॅरोसेल मजकूर तयार करा, किंवा यासाठी पोस्टर बनवा. | फोटोंची मालिका फक्त “फोटोंची मालिका” प्रकारच्या पोस्टसाठी बनते. नवीन अशी पोस्ट बनवा, किंवा यासाठी पोस्टर बनवा. |
| `carousel.create` | कॅरोसेल बनवा | फोटोंची मालिका बनवा |
| `carousel.open` | कॅरोसेल बदला | फोटोंची मालिका बदला |
| `carousel.slidesHint` | कॅरोसेलमध्ये {min} ते {max} स्लाइड्स असतात. बदलण्यासाठी स्लाइडवर टॅप करा. | मालिकेत {min} ते {max} फोटो असतात. बदलण्यासाठी फोटोवर टॅप करा. |
| `carousel.roleDescription` | कॅरोसेल | फोटोंची मालिका |
| `carousel.fullHint` | एका कॅरोसेलमध्ये जास्तीत जास्त {max} स्लाइड्स असू शकतात. | एका मालिकेत जास्तीत जास्त {max} फोटो असू शकतात. |
| `carousel.save` | कॅरोसेल सेव्ह करा | मालिका जतन करा |
| `carousel.saveHint` | संपूर्ण कॅरोसेल तुमच्या प्लॅनमध्ये 1 सेव्ह केलेले पोस्टर म्हणून मोजले जाते. | पूर्ण मालिका तुमच्या प्लॅनमध्ये 1 जतन केलेला पोस्टर म्हणून मोजली जाते. |
| `carousel.saved` | कॅरोसेल सेव्ह झाला. आता तुम्ही तो प्रकाशित करू शकता. | मालिका जतन झाली. आता तुम्ही ती लोकांना दाखवू शकता. |
| `carousel.error.full` | एका कॅरोसेलमध्ये जास्तीत जास्त 10 स्लाइड्स असतात. जास्तीचे फोटो जोडले नाहीत. | एका मालिकेत जास्तीत जास्त 10 फोटो असतात. जास्तीचे फोटो जोडले नाहीत. |
| `carousel.error.slides` | कॅरोसेल सेव्ह झाला नाही. प्रत्येक स्लाइडवर मजकूर किंवा फोटो हवा (2 ते 10 स्लाइड्स). | मालिका जतन झाली नाही. प्रत्येक फोटोवर मजकूर किंवा चित्र हवं (2 ते 10 फोटो). |

### drafts

| Key | Before | Now |
|---|---|---|
| `drafts.title` | तुमचे ड्राफ्ट | तुमच्या पोस्ट (अजून न दाखवलेल्या) |
| `drafts.empty` | अजून ड्राफ्ट नाही. वर एक ओळ लिहा आणि 'बनवा' दाबा. | अजून पोस्ट नाही. वर एक ओळ लिहा आणि 'बनवा' दाबा. |

### chat

| Key | Before | Now |
|---|---|---|
| `chat.done` | झालं. ड्राफ्ट बदलला. | झालं. पोस्ट बदलली. |
| `chat.error.notEditable` | फक्त ड्राफ्ट आणि तयार पोस्ट बदलता येतात. | फक्त अजून न दाखवलेल्या आणि दाखवायला तयार पोस्ट बदलता येतात. |

## 3. New strings

Before Stage B these showed in English (staff pages, test payments, brand names) or did not exist (template names, setup statuses, public pages).


### common (4)

| Key | English | Marathi |
|---|---|---|
| `common.skipToContent` | Skip to main content | मुख्य मजकुरावर जा |
| `common.change` | Change | बदला |
| `common.remove` | Remove | काढा |
| `common.stepOf` | Step {current} of {total} | पायरी {current} / {total} |

### setup (7)

| Key | English | Marathi |
|---|---|---|
| `setup.status.NOT_STARTED` | Not started | सुरू झालं नाही |
| `setup.status.IN_PROGRESS` | In progress | काम सुरू आहे |
| `setup.status.YOUR_TURN` | Your turn | तुमची माहिती / मंजुरी हवी |
| `setup.status.BEING_CHECKED` | Being checked | तपासणी सुरू आहे |
| `setup.status.DONE` | Done | पूर्ण झालं |
| `setup.status.LATER` | Later | नंतर करतो |
| `setup.status.NEEDS_ATTENTION` | Needs attention | लक्ष द्या |

### mode (3)

| Key | English | Marathi |
|---|---|---|
| `mode.label` | Choose Lite or Pro | Lite किंवा Pro निवडा |
| `mode.lite` | Lite | Lite |
| `mode.pro` | Pro | Pro |

### template (21)

| Key | English | Marathi |
|---|---|---|
| `template.product-showcase.name` | Product Showcase | एका वस्तूची ओळख |
| `template.product-showcase.description` | Highlight one product: what it is, why it is good, and its price. | एक वस्तू दाखवा: ती काय आहे, का चांगली आहे आणि किंमत किती. |
| `template.product-showcase.cta` | Visit our shop today | आजच दुकानात या |
| `template.special-offer.name` | Special Offer | खास ऑफर |
| `template.special-offer.description` | Announce a discount or deal with a clear benefit for the customer. | सूट किंवा ऑफर सांगा — ग्राहकाला काय फायदा ते स्पष्ट लिहा. |
| `template.special-offer.cta` | Grab this offer now | ही ऑफर आजच घ्या |
| `template.new-arrival.name` | New Arrival | नवीन माल आला |
| `template.new-arrival.description` | Tell customers about new stock that just came in. | दुकानात नुकताच आलेला नवीन माल ग्राहकांना सांगा. |
| `template.new-arrival.cta` | Come and see it first | सगळ्यात आधी पाहायला या |
| `template.festival-offer.name` | Festival Offer | सणाची ऑफर |
| `template.festival-offer.description` | Festival greetings combined with a special festival deal. | सणाच्या शुभेच्छा आणि सणासाठी खास ऑफर एकत्र. |
| `template.festival-offer.cta` | Celebrate with us | आमच्यासोबत सण साजरा करा |
| `template.customer-attraction.name` | Customer Attraction | ग्राहक खेचणारं पोस्टर |
| `template.customer-attraction.description` | A bold poster to bring new customers into the shop. | नवीन ग्राहक दुकानात यावेत म्हणून ठळक पोस्टर. |
| `template.customer-attraction.cta` | Visit us today | आजच भेट द्या |
| `template.educational.name` | Educational Tip | उपयोगी टिप |
| `template.educational.description` | A useful tip related to your products that builds trust. | तुमच्या वस्तूंबद्दल एक उपयोगी माहिती — ग्राहकांचा विश्वास वाढतो. |
| `template.educational.cta` | Ask us for advice | सल्ल्यासाठी आम्हाला विचारा |
| `template.limited-time-offer.name` | Limited Time Offer | थोड्याच दिवसांची ऑफर |
| `template.limited-time-offer.description` | A deal that ends soon, to encourage quick action. | लवकर संपणारी ऑफर — ग्राहक लगेच येतात. |
| `template.limited-time-offer.cta` | Hurry, offer ends soon | घाई करा, ऑफर लवकरच संपेल |

### publishing (14)

| Key | English | Marathi |
|---|---|---|
| `publishing.accounts.access.meta` | Post what you approve to your Facebook Page and Instagram, and read their likes and comments. We never get your password. | तुम्ही मंजूर केलेल्या पोस्ट तुमच्या Facebook पेज आणि Instagram वर टाकणं, आणि त्यांचे लाइक्स व कमेंट्स वाचणं. तुमचा पासवर्ड आम्हाला कधीच मिळत नाही. |
| `publishing.accounts.access.whatsapp` | Send the messages you approve from your WhatsApp Business number, only to customers who agreed. We never get your password. | ज्या ग्राहकांनी परवानगी दिली आहे त्यांनाच तुमच्या WhatsApp Business नंबरवरून तुम्ही मंजूर केलेले संदेश पाठवणं. तुमचा पासवर्ड आम्हाला कधीच मिळत नाही. |
| `publishing.accounts.access.youtube` | Upload the reels you approve to your YouTube channel as Shorts. We never get your password. | तुम्ही मंजूर केलेल्या रील्स तुमच्या YouTube चॅनेलवर Shorts म्हणून टाकणं. तुमचा पासवर्ड आम्हाला कधीच मिळत नाही. |
| `publishing.accounts.access.google_business_profile` | Add the posts you approve to your Google Business Profile. We never get your password. | तुम्ही मंजूर केलेल्या पोस्ट तुमच्या Google बिझनेस प्रोफाइलवर टाकणं. तुमचा पासवर्ड आम्हाला कधीच मिळत नाही. |
| `publishing.accounts.technicalNames` | Technical names (for support): | तांत्रिक नावं (मदतीसाठी): |
| `publishing.channel.INSTAGRAM` | Instagram | Instagram |
| `publishing.channel.FACEBOOK` | Facebook | Facebook |
| `publishing.channel.WHATSAPP` | WhatsApp | WhatsApp |
| `publishing.channel.YOUTUBE` | YouTube | YouTube |
| `publishing.channel.GOOGLE_BUSINESS_PROFILE` | Google Business Profile | Google बिझनेस प्रोफाइल |
| `publishing.accounts.meta` | Facebook & Instagram | Facebook आणि Instagram |
| `publishing.accounts.whatsapp` | WhatsApp Business | WhatsApp Business |
| `publishing.accounts.youtube` | YouTube | YouTube |
| `publishing.accounts.google_business_profile` | Google Business Profile | Google बिझनेस प्रोफाइल |

### billing (6)

| Key | English | Marathi |
|---|---|---|
| `billing.paymentDetails` | Details | तपशील |
| `billing.paymentId` | Payment number (for support): {id} | पेमेंट नंबर (मदतीसाठी): {id} |
| `billing.mockTitle` | Test payment (no real money) | टेस्ट पेमेंट (खरे पैसे नाहीत) |
| `billing.mockBody` | This is the test payment provider. Choose what happens with the {price} payment. | हा टेस्ट पेमेंटचा मार्ग आहे. {price} पेमेंटचं काय करायचं ते निवडा. |
| `billing.mockPay` | Pay {price} (test) | {price} भरा (टेस्ट) |
| `billing.mockFail` | Simulate failed payment | पेमेंट अयशस्वी झाल्यासारखं करा |

### app (1)

| Key | English | Marathi |
|---|---|---|
| `app.name` | Dukaan Sathi | Dukaan Sathi |

### admin (101)

| Key | English | Marathi |
|---|---|---|
| `admin.badge` | Admin | ॲडमिन |
| `admin.backToApp` | Back to the app | ॲपवर परत |
| `admin.nav.overview` | Overview | सारांश |
| `admin.nav.businesses` | Businesses | दुकानं |
| `admin.nav.users` | Users | वापरकर्ते |
| `admin.nav.subscriptions` | Subscriptions | प्लॅन्स |
| `admin.nav.usage` | Usage | वापर |
| `admin.nav.publishing` | Publishing | पोस्टिंग |
| `admin.nav.system` | System | सिस्टम |
| `admin.overview.title` | Admin overview | ॲडमिन सारांश |
| `admin.overview.note` | {newUsers} new users in these dates · {onboarded} businesses finished onboarding · {attention} accounts need reconnecting. | या तारखांमध्ये {newUsers} नवीन वापरकर्ते · {onboarded} दुकानांनी माहिती पूर्ण भरली · {attention} खाती पुन्हा जोडायची आहेत. |
| `admin.card.users` | Total users | एकूण वापरकर्ते |
| `admin.card.businesses` | Total businesses | एकूण दुकानं |
| `admin.card.activeBusinesses` | Active businesses | सक्रिय दुकानं |
| `admin.card.channels` | Connected channels | जोडलेली खाती |
| `admin.card.subscriptions` | Active paid plans | चालू पैसे भरलेले प्लॅन्स |
| `admin.card.jobs` | Publishing jobs | पोस्टिंगची कामं |
| `admin.card.failedJobs` | Failed jobs | अयशस्वी कामं |
| `admin.card.ai` | AI content | AI ने लिहिलेल्या पोस्ट |
| `admin.connectedAccounts` | Connected accounts | जोडलेली खाती |
| `admin.activeSubscriptions` | Active paid plans | चालू पैसे भरलेले प्लॅन्स |
| `admin.jobsInRange` | Publishing jobs (created in these dates) | पोस्टिंगची कामं (या तारखांमध्ये बनवलेली) |
| `admin.usageInRange` | Usage in these dates | या तारखांमधला वापर |
| `admin.failedOperations` | Failed operations (not charged) | अयशस्वी कामं (पैसे लागले नाहीत) |
| `admin.empty` | No data. | माहिती नाही. |
| `admin.none` | Nothing in this window. | या काळात काहीही नाही. |
| `admin.unknown` | Unknown | माहीत नाही |
| `admin.search` | Search | शोधा |
| `admin.searchBusinesses` | Name, district or id | नाव, जिल्हा किंवा id |
| `admin.searchUsers` | Email or id | ईमेल किंवा id |
| `admin.category` | Category | प्रकार |
| `admin.plan` | Plan | प्लॅन |
| `admin.all` | All | सर्व |
| `admin.apply` | Apply | लागू करा |
| `admin.pagination` | Pages | पानं |
| `admin.pageOf` | Page {page} of {pages} · {total} total | पान {page} / {pages} · एकूण {total} |
| `admin.col.business` | Business | दुकान |
| `admin.col.content` | Content | पोस्ट |
| `admin.col.published` | Published | प्रकाशित |
| `admin.col.channels` | Channels | खाती |
| `admin.col.created` | Created | बनवलं |
| `admin.col.email` | Email | ईमेल |
| `admin.col.status` | Status | स्थिती |
| `admin.col.lastSignIn` | Last sign-in | शेवटचं लॉग इन |
| `admin.col.provider` | Provider | सेवा |
| `admin.col.periodEnd` | Period ends | कालावधी संपतो |
| `admin.col.cancelAtEnd` | Cancels at end | शेवटी रद्द |
| `admin.col.updated` | Updated | बदललं |
| `admin.col.name` | Name | नाव |
| `admin.col.connected` | Connected | जोडलं |
| `admin.col.attempts` | Attempts | प्रयत्न |
| `admin.col.lastError` | Last error | शेवटची अडचण |
| `admin.col.time` | Time | वेळ |
| `admin.col.event` | Event | घटना |
| `admin.col.admin` | Admin | ॲडमिन |
| `admin.col.action` | Action | काम |
| `admin.col.target` | Target | कशावर |
| `admin.col.businessesUsing` | Businesses | दुकानं |
| `admin.onboarded` | Onboarded | माहिती पूर्ण |
| `admin.notOnboarded` | Onboarding not finished | माहिती अपूर्ण |
| `admin.owner` | Owner | मालक |
| `admin.content` | Content by status | स्थितीनुसार पोस्ट |
| `admin.publishing` | Publishing by status | स्थितीनुसार पोस्टिंग |
| `admin.usageThisMonth` | Usage this month | या महिन्याचा वापर |
| `admin.paymentsSummary` | Payments: {captured} captured ({amount}), {failed} failed | पेमेंट: {captured} यशस्वी ({amount}), {failed} अयशस्वी |
| `admin.mediaSummary` | Media: {ready} saved, {failed} failed | फोटो: {ready} जतन, {failed} अयशस्वी |
| `admin.yes` | Yes | हो |
| `admin.no` | No | नाही |
| `admin.confirmed` | Email confirmed | ईमेल पडताळला |
| `admin.unconfirmed` | Email not confirmed | ईमेल पडताळला नाही |
| `admin.banned` | Banned | बंदी |
| `admin.activity.content` | Content (all time) | पोस्ट (आत्तापर्यंत) |
| `admin.activity.content30` | Content (30 days) | पोस्ट (30 दिवस) |
| `admin.activity.published` | Published posts | प्रकाशित पोस्ट |
| `admin.activity.ai30` | AI content (30 days) | AI पोस्ट (30 दिवस) |
| `admin.subscriptionsNote` | Read-only. Subscription and payment state changes only through signed payment webhooks. | फक्त पाहण्यासाठी. प्लॅन आणि पेमेंटची स्थिती फक्त सही केलेल्या पेमेंट webhooks मधूनच बदलते. |
| `admin.freeBusinesses` | Businesses on Free | Free प्लॅनवरची दुकानं |
| `admin.capturedPayments` | Captured payments | यशस्वी पेमेंट |
| `admin.failedPayments` | Failed payments | अयशस्वी पेमेंट |
| `admin.activeByPlan` | Active paid plans by plan | प्लॅननुसार चालू पैसे भरलेले प्लॅन्स |
| `admin.byStatus` | By status | स्थितीनुसार |
| `admin.byFeature` | By feature | सुविधेनुसार |
| `admin.topBusinesses` | Top businesses by usage | सगळ्यात जास्त वापर करणारी दुकानं |
| `admin.failed7d` | Failed in the last 7 days, by channel | गेल्या 7 दिवसांत अयशस्वी, खात्यानुसार |
| `admin.systemNote` | A lightweight view of recent problems. Full monitoring comes later. | अलीकडच्या अडचणींची छोटी झलक. पूर्ण देखरेख नंतर येईल. |
| `admin.window` | Time window | कालावधी |
| `admin.window.24` | Last 24 hours | गेले 24 तास |
| `admin.window.168` | Last 7 days | गेले 7 दिवस |
| `admin.window.720` | Last 30 days | गेले 30 दिवस |
| `admin.sys.publishingFailures` | Publishing failures | पोस्टिंगमधल्या अडचणी |
| `admin.sys.stuck` | Stuck in sending | पाठवताना अडकलेले |
| `admin.sys.mediaFailures` | Picture failures | फोटोमधल्या अडचणी |
| `admin.sys.scheduler` | Scheduler last ran | शेड्यूलर शेवटचा कधी चालला |
| `admin.sys.schedulerFailed` | The scheduler failed {n} time(s) in this window. | या काळात शेड्यूलर {n} वेळा अयशस्वी झाला. |
| `admin.sys.failuresByCode` | Publishing failures by reason | कारणानुसार पोस्टिंगमधल्या अडचणी |
| `admin.sys.failedOperations` | Failed operations (released credits) | अयशस्वी कामं (क्रेडिट परत केले) |
| `admin.sys.billingWebhooks` | Payment webhooks | पेमेंट webhooks |
| `admin.sys.metaWebhooks` | Meta webhooks | Meta webhooks |
| `admin.sys.recentPublishingFailures` | Recent publishing failures | अलीकडच्या पोस्टिंग अडचणी |
| `admin.sys.billingWebhookFailures` | Payment webhook failures | पेमेंट webhook अडचणी |
| `admin.sys.audit` | Recent admin views (audit log) | अलीकडे ॲडमिनने काय पाहिलं (नोंद) |

### legal (22)

| Key | English | Marathi |
|---|---|---|
| `legal.updated` | Last updated: {date} | शेवटचा बदल: {date} |
| `legal.summaryTitle` | In short | थोडक्यात (मराठीत) |
| `legal.bindingNote` | The full English text below is the legal version. | हा सारांश फक्त समजायला सोपा व्हावा म्हणून आहे. खाली इंग्रजीत दिलेला पूर्ण मजकूरच अधिकृत (कायदेशीर) आहे. |
| `legal.fullText` | Full text | पूर्ण मजकूर (इंग्रजीत) |
| `legal.title.terms` | Terms of Service | सेवेच्या अटी |
| `legal.privacy.s1` | We collect only what the app needs: your account, your shop details, the posts you make and the accounts you connect. | ॲपला लागते तेवढीच माहिती आम्ही ठेवतो: तुमचं खातं, दुकानाची माहिती, तुम्ही बनवलेल्या पोस्ट आणि तुम्ही जोडलेली खाती. |
| `legal.privacy.s2` | We do not sell your data, do not use it for ads and do not use your posts to train AI. | आम्ही तुमची माहिती विकत नाही, जाहिरातींसाठी वापरत नाही, आणि तुमच्या पोस्ट AI शिकवण्यासाठी वापरत नाही. |
| `legal.privacy.s3` | A few companies help us run the app (hosting, AI writing, voices, photos, payments). Each gets only what your request needs. | ॲप चालवायला काही कंपन्या मदत करतात (सर्व्हर, AI लिखाण, आवाज, फोटो, पेमेंट). प्रत्येकीला तुमच्या कामापुरतीच माहिती जाते. |
| `legal.privacy.s4` | Posts go only to the accounts you connect, and only when you tap or approve. | पोस्ट फक्त तुम्ही जोडलेल्या खात्यांवर जातात, आणि तुम्ही बटण दाबल्यावर किंवा मंजूर केल्यावरच. |
| `legal.privacy.s5` | You can delete your posts and photos at any time. To delete your whole account, write to us: it is done within 30 days. | तुमच्या पोस्ट आणि फोटो तुम्ही कधीही हटवू शकता. पूर्ण खातं हटवायचं असेल तर आम्हाला लिहा: 30 दिवसांत हटवलं जातं. |
| `legal.terms.s1` | By creating an account you agree to these terms. | खातं उघडलं की तुम्ही या अटी मान्य करता. |
| `legal.terms.s2` | Your posts are yours. AI can make mistakes: check the price and offer before you show a post to people. | तुमच्या पोस्ट तुमच्याच आहेत. AI चुकू शकतं: पोस्ट लोकांना दाखवण्यापूर्वी किंमत आणि ऑफर तपासा. |
| `legal.terms.s3` | Do not post anything illegal, false or hurtful. | बेकायदेशीर, खोटं किंवा कुणाला दुखावणारं काहीही टाकू नका. |
| `legal.terms.s4` | Paid plans renew every month until you cancel. Cancelling stops the next payment. | पैसे भरलेला प्लॅन तुम्ही रद्द करेपर्यंत दर महिन्याला पुढे चालू राहतो. रद्द केलं की पुढचं पेमेंट थांबतं. |
| `legal.terms.s5` | Indian law applies. | भारतीय कायदा लागू होतो. |
| `legal.refund.s1` | You can cancel at any time in the app (Billing). There is no fee. | तुम्ही ॲपमधून (बिलिंग) कधीही रद्द करू शकता. त्यासाठी काहीही शुल्क नाही. |
| `legal.refund.s2` | After you cancel, your paid plan stays until the paid month ends; then you move to the free plan. | रद्द केल्यावर, पैसे भरलेला महिना संपेपर्यंत तुमचा प्लॅन चालू राहतो; मग मोफत प्लॅन सुरू होतो. |
| `legal.refund.s3` | A month that has already started is not refunded. | सुरू झालेल्या महिन्याचे पैसे परत मिळत नाहीत. |
| `legal.refund.s4` | Charged twice, charged after cancelling, or your plan did not start? Write within 30 days: the full amount comes back to the same payment method in 5–7 working days. | दोनदा पैसे कापले, रद्द केल्यावर कापले, किंवा प्लॅन सुरूच झाला नाही? 30 दिवसांत लिहा: पूर्ण पैसे 5–7 कामाच्या दिवसांत त्याच पद्धतीने (UPI/कार्ड) परत येतात. |
| `legal.shipping.s1` | Dukaan Sathi is an online service: nothing is shipped to you. | Dukaan Sathi ही ऑनलाइन सेवा आहे: तुम्हाला काहीही पार्सलने पाठवलं जात नाही. |
| `legal.shipping.s2` | Your plan starts by itself a few minutes after Razorpay confirms your payment. | Razorpay ने पेमेंट पक्कं केल्यावर काही मिनिटांत तुमचा प्लॅन आपोआप सुरू होतो. |
| `legal.shipping.s3` | Not active within 24 hours? Write to us with your account email and the payment ID. If it cannot start, you get all your money back. | 24 तासांत सुरू झाला नाही? खात्याचा ईमेल आणि पेमेंट ID घेऊन आम्हाला लिहा. सुरू होऊच शकला नाही तर पूर्ण पैसे परत मिळतात. |

### about (13)

| Key | English | Marathi |
|---|---|---|
| `about.intro` | {name} is a marketing assistant for small local shops in rural and semi-urban India: kirana stores, agri shops, medical stores, salons, mobile shops and more. Most shop owners have no time or training for digital marketing. Dukaan Sathi helps them reach customers from their phone. | {name} हा गावातल्या आणि छोट्या शहरांतल्या दुकानांसाठी जाहिरातीचा मदतनीस आहे: किराणा, कृषी केंद्र, मेडिकल, सलून, मोबाईल शॉप आणि इतर. बहुतेक दुकानदारांकडे ऑनलाइन जाहिरातीसाठी वेळ किंवा प्रशिक्षण नसतं. Dukaan Sathi त्यांना फोनवरूनच ग्राहकांपर्यंत पोहोचायला मदत करतं. |
| `about.whatTitle` | What you can do with Dukaan Sathi | Dukaan Sathi ने तुम्ही काय करू शकता |
| `about.what1` | Write posts, offers, festival greetings and WhatsApp messages with the help of AI, in {languages}. | AI च्या मदतीने पोस्ट, ऑफर, सणाच्या शुभेच्छा आणि WhatsApp संदेश लिहा — {languages} मध्ये. |
| `about.what2` | Make posters and short reel videos with your own text, photos and voice. | तुमचा स्वतःचा मजकूर, फोटो आणि आवाज वापरून पोस्टर आणि छोटे रील व्हिडिओ बनवा. |
| `about.what3` | Publish or schedule them to the Facebook, Instagram and other accounts you connect, and see a calendar of what is planned. | तुम्ही जोडलेल्या Facebook, Instagram आणि इतर खात्यांवर त्या लगेच किंवा ठरलेल्या वेळी दाखवा, आणि काय ठरलं आहे ते कॅलेंडरमध्ये पाहा. |
| `about.approval` | Nothing is published without your action or your approval. | तुम्ही बटण दाबल्याशिवाय किंवा मंजूर केल्याशिवाय काहीही लोकांना दाखवलं जात नाही. |
| `about.plansTitle` | Plans | प्लॅन |
| `about.plansBody` | You can start with the free plan. Paid monthly plans add more posts, pictures, reel videos and accounts. | तुम्ही मोफत प्लॅनने सुरुवात करू शकता. पैसे भरलेल्या मासिक प्लॅनमध्ये जास्त पोस्ट, फोटो, रील व्हिडिओ आणि खाती मिळतात. |
| `about.plansLink` | See all plans and prices | सगळे प्लॅन आणि किंमती पाहा |
| `about.whoTitle` | Who we are | आम्ही कोण |
| `about.whoNamed` | Dukaan Sathi is built and run in India by {legalName}. | Dukaan Sathi भारतात {legalName} बनवतात आणि चालवतात. |
| `about.who` | Dukaan Sathi is built and run in India. | Dukaan Sathi भारतात बनवलं जातं आणि चालवलं जातं. |
| `about.contactLink` | Questions or ideas? Contact us | प्रश्न किंवा कल्पना? आमच्याशी संपर्क करा |

### contact (10)

| Key | English | Marathi |
|---|---|---|
| `contact.intro` | Questions about your account, your plan or a payment? Write to us and we will help you. | तुमचं खातं, प्लॅन किंवा पेमेंटबद्दल प्रश्न आहे? आम्हाला लिहा, आम्ही मदत करू. |
| `contact.service` | Service | सेवा |
| `contact.operatedBy` | Operated by | चालवणारे |
| `contact.email` | Email | ईमेल |
| `contact.phone` | Phone / WhatsApp | फोन / WhatsApp |
| `contact.address` | Address | पत्ता |
| `contact.paymentTitle` | For payment questions | पेमेंटबद्दल प्रश्न असेल तर |
| `contact.paymentBody` | Please send the email address of your Dukaan Sathi account and the Razorpay payment ID (it starts with pay_ and is in the payment message from Razorpay). It helps us find your payment quickly. | तुमच्या Dukaan Sathi खात्याचा ईमेल आणि Razorpay पेमेंट ID पाठवा (तो pay_ ने सुरू होतो आणि Razorpay च्या पेमेंट मेसेजमध्ये असतो). त्यामुळे तुमचं पेमेंट पटकन सापडतं. |
| `contact.otherTitle` | Other pages | इतर पानं |
| `contact.privacyNote` | (including how to delete your account) | (खातं कसं हटवायचं, तेही) |
