/* Home page reading: real accidents with sources, what they have in common, how a HAZOP works, and common questions.
   Every figure comes from the linked source. Photo credits are shown on the page and in photos/CREDITS.md. */
(function (root) {
  'use strict';
  const commons = f => 'https://commons.wikimedia.org/wiki/File:' + f;
  const PHOTOS = {
    plant: ['Secl', 'CC BY 3.0', commons('TASNEE_001.jpg')],
    bhopal: ['Julian Nyča', 'CC BY-SA 3.0', commons('Bhopal_Plant_13.JPG')],
    texas: ['U.S. Chemical Safety Board', 'public domain', commons('BP_Texas_City_Explosion_Aftermath.png')],
    buncefield: ['Peter Dean', 'public domain', commons('BuncefieldFire.jpg')],
    t2: ['U.S. Chemical Safety Board', 'public domain', commons('Aerial_view_of_T2_Laboratories.jpg')],
    works: ['Goku4711', 'CC BY-SA 4.0', commons('BASF_Schwarzheide_GmbH_Werksansicht_01.jpg')],
    tanks: ['Methem (Mikko J. Putkonen)', 'CC BY 3.0', commons('Kemira_factory_in_Oulu_Jun2011_001.jpg')]
  };
  /* try: [sample, part, failure] opens a similar failure on an invented sample plant. */
  const STORIES = [
    { id: 'bhopal', big: '~2,000', src: [['UK Health and Safety Executive', 'https://www.hse.gov.uk/comah/sragtech/caseuncarbide84.htm']] },
    { id: 'texas', big: '15', src: [['U.S. Chemical Safety Board', 'https://www.csb.gov/csb-issues-preliminary-findings-in-bp-texas-city-refinery-accident-investigators-present-data-in-public-meeting']] },
    { id: 'buncefield', big: '40+', try: ['storage', 'V-201', 'open'], src: [['Official report, “Buncefield: Why did it happen?”', 'https://www.icheme.org/media/10706/buncefield-report.pdf']] },
    { id: 't2', big: '10', try: ['reactor', 'V-101', 'shut'], src: [['U.S. Chemical Safety Board', 'https://www.csb.gov/csb-finds-t2-laboratories-explosion-caused-by-failure-of-cooling-system-resulting-in-runaway-chemical-reaction-report-notes-company-did-not-recognize-hazards-of-chemical-process/']] },
    { id: 'vizag', big: '12', src: [['Down To Earth', 'https://www.downtoearth.org.in/pollution/vizag-gas-leak-curtain-calls-on-the-accountability-of-lg-polymers-72222'], ['The News Minute', 'https://www.thenewsminute.com/amp/story/andhra-pradesh/vizag-gas-leak-govt-appointed-panel-finds-lg-polymers-guilty-negligence-128094']] }
  ];
  const TEXT = {
    en: {
      introTitle: 'It has happened before', introText: 'Five real accidents. In each one, something that should have stopped the failure was broken, switched off, missing or never studied.',
      source: 'Source:', photo: 'Photo:', tryIt: 'Run a similar failure', tryNote: 'Opens an invented sample plant, not a model of this accident.',
      s: {
        bhopal: { place: 'Bhopal, India, 1984', unit: 'people died within a short period', title: 'The protection was there, but switched off', text: 'Water got into a tank of methyl isocyanate and started a reaction that gave off heat. The flare system had been out of use for about three months, the tank’s refrigeration had been taken out of service, and the gas scrubber was not ready to run.', caption: 'The abandoned plant' },
        texas: { place: 'Texas City, USA, 2005', unit: 'workers died when a refinery unit was restarted', title: 'The level instruments were already faulty', text: 'A tower was overfilled during start-up. Investigators said it should not have been started, because its level indicator, level alarm and a control valve were already faulty.', caption: 'The refinery after the explosion' },
        buncefield: { place: 'Buncefield, UK, 2005', unit: 'people were injured, and the fire burned for days', title: 'The gauge stuck, and the backup did not work', text: 'Petrol kept flowing into Tank 912. The level gauge had stuck, and the separate high-level switch that should have stopped the filling was inoperable. Over 250,000 litres escaped before the vapour ignited.', caption: 'Smoke from the fire, seen from about 23 km away' },
        t2: { place: 'Jacksonville, USA, 2007', unit: 'minutes from the first cooling problem to the explosion', title: 'The reactor lost its cooling', text: 'Operators at T2 Laboratories reported a cooling problem, probably a blocked water pipe or a failed valve. The reaction ran away and the reactor burst. Four employees died, and investigators found that the company had not recognised the hazard.', caption: 'The site after the explosion' },
        vizag: { place: 'Visakhapatnam, India, 2020', unit: 'people died after a styrene leak on 7 May 2020', title: 'The company had not submitted a hazard study', text: 'A government committee found that a runaway reaction in a styrene tank caused the leak at LG Polymers. It also found that the company had failed to submit a hazard and operability (HAZOP) study.' }
      },
      linkTitle: 'What these accidents teach', linkHead: ['What went wrong', 'Seen at', 'How Valvewise helps you look for it'],
      links: [
        ['A cooling failure spread quickly', 'Jacksonville', 'Shut a cooling valve and follow the effect, step by step.'],
        ['A safeguard was out of service', 'Bhopal, Buncefield', 'Mark any safeguard as out of service and see which gaps open.'],
        ['People relied on one level reading', 'Texas City, Buncefield', 'A display on its own never counts as protection.'],
        ['The hazard was not studied', 'Visakhapatnam, Jacksonville', 'Every failure on the drawing gets a row in the worksheet.']],
      hzTitle: 'How a HAZOP finds trouble early', hzText: 'A HAZOP (hazard and operability study) is a structured team review. The team takes one part of the plant at a time and asks what happens if the flow, temperature, pressure or level is not what it should be.',
      hz: [['Ask', 'More temperature in reactor R-101?'], ['Cause', 'Cooling valve V-101 fails shut.'], ['Consequence', 'The reactor overheats and its pressure rises.'], ['Safeguard', 'TI-101 only displays the temperature. Nothing acts on it.'], ['Action', 'Consider a high-temperature trip, and give the task an owner.']],
      hzNote: 'One worksheet row, taken from the Cooled reactor sample.',
      faqTitle: 'Common questions',
      faq: [
        ['Does AI decide what is dangerous?', 'No. AI only reads a photo of your drawing. You check and confirm the diagram, then fixed rules trace each failure, so the same diagram always gives the same answer.'],
        ['What if the photo is read wrongly?', 'You can add, move, rename or delete any part. No failure can be run until you confirm the diagram, and any later edit removes that confirmation.'],
        ['Can I use it for a real plant?', 'Only to prepare a first draft. The rules are simplified and have not been checked against a real study. A qualified team must carry out the actual HAZOP.'],
        ['Where is my work kept?', 'In this browser, on this computer. Use Save file to keep a copy. If you read a photo, that image is sent to Google’s Gemini service.']],
      endTitle: 'Find the gap before the failure does', endText: 'Start with a sample plant. No sign-up is needed.'
    },
    hi: {
      introTitle: 'ऐसा पहले भी हो चुका है', introText: 'पाँच असली दुर्घटनाएँ। हर एक में खराबी को रोकने वाली कोई चीज़ खराब थी, बंद थी, थी ही नहीं, या उसका अध्ययन नहीं हुआ था।',
      source: 'स्रोत:', photo: 'फ़ोटो:', tryIt: 'ऐसी ही खराबी चलाकर देखें', tryNote: 'यह एक काल्पनिक नमूना प्लांट खोलता है, इस दुर्घटना का मॉडल नहीं।',
      s: {
        bhopal: { place: 'भोपाल, भारत, 1984', unit: 'लोगों की थोड़े ही समय में मौत हुई', title: 'सुरक्षा उपाय थे, पर बंद पड़े थे', text: 'मिथाइल आइसोसाइनेट के टैंक में पानी चला गया और गर्मी छोड़ने वाला रिएक्शन शुरू हो गया। फ्लेयर सिस्टम करीब तीन महीने से बंद था, टैंक का रेफ्रिजरेशन हटा दिया गया था, और गैस स्क्रबर चलने की हालत में नहीं था।', caption: 'बंद पड़ा प्लांट' },
        texas: { place: 'टेक्सस सिटी, अमेरिका, 2005', unit: 'कर्मचारियों की मौत रिफ़ाइनरी यूनिट दोबारा चालू करते समय हुई', title: 'लेवल बताने वाले उपकरण पहले से खराब थे', text: 'चालू करते समय एक टावर ज़रूरत से ज़्यादा भर गया। जाँचकर्ताओं ने कहा कि उसे चालू ही नहीं करना चाहिए था, क्योंकि उसका लेवल इंडिकेटर, लेवल अलार्म और एक कंट्रोल वाल्व पहले से खराब थे।', caption: 'विस्फोट के बाद रिफ़ाइनरी' },
        buncefield: { place: 'बन्सफ़ील्ड, ब्रिटेन, 2005', unit: 'लोग घायल हुए, और आग कई दिन तक जलती रही', title: 'गेज अटक गया, और बैकअप ने काम नहीं किया', text: 'टैंक 912 में पेट्रोल भरता रहा। लेवल गेज अटक चुका था, और भराई रोकने वाला अलग हाई-लेवल स्विच काम नहीं कर रहा था। भाप में आग लगने से पहले 2,50,000 लीटर से ज़्यादा पेट्रोल बह चुका था।', caption: 'करीब 23 किमी दूर से दिखता आग का धुआँ' },
        t2: { place: 'जैक्सनविल, अमेरिका, 2007', unit: 'मिनट में कूलिंग की पहली गड़बड़ी विस्फोट तक पहुँच गई', title: 'रिएक्टर की कूलिंग बंद हो गई', text: 'T2 Laboratories में ऑपरेटरों ने कूलिंग की समस्या बताई। वजह शायद पानी के पाइप में रुकावट या खराब वाल्व थी। रिएक्शन बेकाबू हुआ और रिएक्टर फट गया। चार कर्मचारियों की मौत हुई, और जाँच में पाया गया कि कंपनी ने इस खतरे को पहचाना ही नहीं था।', caption: 'विस्फोट के बाद की जगह' },
        vizag: { place: 'विशाखापत्तनम, भारत, 2020', unit: 'लोगों की मौत 7 मई 2020 के स्टाइरीन रिसाव के बाद हुई', title: 'कंपनी ने खतरा अध्ययन जमा नहीं किया था', text: 'सरकारी समिति ने पाया कि LG Polymers में रिसाव स्टाइरीन टैंक में बेकाबू रिएक्शन से हुआ। समिति ने यह भी पाया कि कंपनी ने HAZOP अध्ययन जमा नहीं किया था।' }
      },
      linkTitle: 'ये दुर्घटनाएँ क्या सिखाती हैं', linkHead: ['क्या गलत हुआ', 'कहाँ', 'Valvewise इसे ढूँढने में कैसे मदद करता है'],
      links: [
        ['कूलिंग की खराबी तेज़ी से फैली', 'जैक्सनविल', 'कूलिंग वाल्व बंद करें और असर को एक-एक चरण में देखें।'],
        ['सुरक्षा उपाय बंद था', 'भोपाल, बन्सफ़ील्ड', 'किसी भी सुरक्षा उपाय को बंद मानें और देखें कि कौन सी कमियाँ सामने आती हैं।'],
        ['लोग एक ही लेवल रीडिंग पर निर्भर थे', 'टेक्सस सिटी, बन्सफ़ील्ड', 'सिर्फ़ डिस्प्ले को कभी सुरक्षा नहीं गिना जाता।'],
        ['खतरे का अध्ययन नहीं हुआ', 'विशाखापत्तनम, जैक्सनविल', 'डायग्राम की हर खराबी को वर्कशीट में एक पंक्ति मिलती है।']],
      hzTitle: 'HAZOP खतरे को पहले कैसे पकड़ता है', hzText: 'HAZOP (खतरा और संचालन अध्ययन) टीम की एक व्यवस्थित समीक्षा है। टीम प्लांट का एक-एक हिस्सा लेकर पूछती है कि अगर फ्लो, तापमान, दबाव या लेवल सही न हो, तो क्या होगा।',
      hz: [['सवाल', 'रिएक्टर R-101 में अधिक तापमान?'], ['कारण', 'कूलिंग वाल्व V-101 बंद अवस्था में अटक जाए।'], ['परिणाम', 'रिएक्टर ज़्यादा गर्म होता है और उसका दबाव बढ़ता है।'], ['सुरक्षा उपाय', 'TI-101 सिर्फ़ तापमान दिखाता है। उस पर कोई अपने आप कार्रवाई नहीं करता।'], ['कार्रवाई', 'हाई-टेम्परेचर ट्रिप पर विचार करें और इसकी ज़िम्मेदारी किसी को दें।']],
      hzNote: 'वर्कशीट की एक पंक्ति, Cooled reactor नमूने से।',
      faqTitle: 'आम सवाल',
      faq: [
        ['क्या AI तय करता है कि खतरनाक क्या है?', 'नहीं। AI सिर्फ़ आपके डायग्राम की फ़ोटो पढ़ता है। आप डायग्राम जाँचकर पुष्टि करते हैं, फिर तय नियम हर खराबी का असर निकालते हैं। इसलिए एक ही डायग्राम से हमेशा एक ही जवाब मिलता है।'],
        ['अगर फ़ोटो गलत पढ़ी गई तो?', 'आप कोई भी हिस्सा जोड़, हिला, बदल या हटा सकते हैं। पुष्टि किए बिना कोई खराबी नहीं चलती, और बाद में बदलाव करने पर पुष्टि हट जाती है।'],
        ['क्या इसे असली प्लांट के लिए इस्तेमाल कर सकते हैं?', 'सिर्फ़ पहला मसौदा बनाने के लिए। नियम सरल हैं और किसी असली अध्ययन से जाँचे नहीं गए हैं। असली HAZOP योग्य टीम को ही करना चाहिए।'],
        ['मेरा काम कहाँ रहता है?', 'इसी कंप्यूटर के इसी ब्राउज़र में। कॉपी रखने के लिए "फ़ाइल सहेजें" का इस्तेमाल करें। फ़ोटो पढ़वाने पर वह तस्वीर Google की Gemini सेवा को भेजी जाती है।']],
      endTitle: 'खराबी से पहले कमी को ढूँढें', endText: 'किसी नमूना प्लांट से शुरू करें। साइन-अप की ज़रूरत नहीं।'
    }
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = { PHOTOS, STORIES, TEXT }; return; }
  const { st, h } = root.App;
  const w = () => TEXT[st.lang];
  const link = (href, name) => h('a', { href, target: '_blank', rel: 'noopener' }, name);
  const photo = (k, first) => h('img', { class: 'bg', src: `photos/${k}.jpg`, alt: '', loading: first ? undefined : 'lazy' });
  const credit = (k, caption) => h('p', { class: 'credit' }, [caption ? caption + '. ' : '', w().photo + ' ', link(PHOTOS[k][2], PHOTOS[k][0]), ', ' + PHOTOS[k][1]]);

  function story(x, i) {
    const c = w(), v = c.s[x.id], pic = PHOTOS[x.id], [sample, part, mode] = x.try || [];
    const go = () => { if (App.dirty()) return App.openStart(); App.load(Samples[sample], true, { sample }); App.diagram.start(part, mode); };
    const sources = x.src.flatMap(([name, href], n) => [n ? ', ' : ' ', link(href, name)]);
    return h('section', { class: `story ${pic ? 'dark' : 'plain'}${i % 2 ? ' flip' : ''} at-${x.id}` }, [pic && photo(x.id),
      h('div', { class: 'tale' }, [h('p', { class: 'place' }, v.place), h('p', { class: 'toll' }, [h('b', {}, x.big), h('span', {}, v.unit)]), h('h3', {}, v.title), h('p', {}, v.text),
        x.try && h('div', { class: 'trial' }, [h('button', { 'data-k': 'try' + x.id, onclick: go }, c.tryIt), h('small', {}, c.tryNote)]),
        h('p', { class: 'cite' }, [c.source, ...sources])]),
      pic && credit(x.id, v.caption)]);
  }
  function sections(demo, own) {
    const c = w();
    return [
      h('section', { class: 'band intro' }, [h('h2', {}, c.introTitle), h('p', {}, c.introText)]),
      ...STORIES.map(story),
      h('section', { class: 'band' }, [h('h2', {}, c.linkTitle), h('div', { class: 'lessons' }, [
        h('div', { class: 'top' }, c.linkHead.map(x => h('span', {}, x))), ...c.links.map(r => h('div', {}, [h('b', {}, r[0]), h('span', { class: 'where' }, r[1]), h('span', {}, r[2])]))])]),
      h('section', { class: 'dark method' }, [photo('works'), h('div', { class: 'inner' }, [h('h2', {}, c.hzTitle), h('p', { class: 'lead' }, c.hzText),
        h('dl', { class: 'row1' }, c.hz.map(([a, b]) => h('div', {}, [h('dt', {}, a), h('dd', {}, b)]))), h('p', { class: 'cite' }, c.hzNote)]), credit('works')]),
      h('section', { class: 'band faq' }, [h('h2', {}, c.faqTitle), h('div', {}, c.faq.map(([q, a]) => h('details', {}, [h('summary', {}, q), h('p', {}, a)])))]),
      h('section', { class: 'dark finish' }, [photo('tanks'), h('div', { class: 'inner' }, [h('h2', {}, c.endTitle), h('p', { class: 'lead' }, c.endText), h('div', { class: 'bar' }, [demo, own])]), credit('tanks')])];
  }
  root.App.stories = { sections, photo, credit };
})(typeof globalThis !== 'undefined' ? globalThis : this);
