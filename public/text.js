/* All wording, in English and Hindi. The wording is fixed too; no AI writes it. */
(function (root) {
  const T = {
    en: {
      tagline: 'Click a failure. See how it spreads.', upload: 'Read a diagram photo', open: 'Open file', save: 'Save file', sample: 'Sample', custom: 'Your diagram',
      fail: 'Failure', edit: 'Edit diagram', confirm: 'Confirm diagram', needConfirm: 'Check this diagram, then confirm it. Failures run only on a confirmed diagram.',
      pick: 'Choose a part with an orange outline on the diagram, then a failure.', noFail: 'This part has no failure to test. Choose a valve, pump, cooler or supply.', ifx: 'If', replay: 'Replay',
      gap: 'Gap found', nogap: 'Every hazard on this path has a trip before it.', nohaz: 'No hazard found by the rules', gapText: 'Nothing acts on its own at this point. Safeguards here:', nothing: 'none',
      suggest: 'Ask the review team: is an independent trip needed on',
      study: 'Worksheet', runAll: 'Run every failure', csv: 'Download CSV', print: 'Print', draft: 'Draft for review. A qualified engineer must check and sign any safety study.',
      cPart: 'Part', cFail: 'Failure', cPath: 'What happens', cHaz: 'Hazard', cSafe: 'Safeguards', cStatus: 'Status', sGap: 'Gap', sTrip: 'Trip in place', sNone: 'No hazard',
      add: 'Add part', type: 'Type', id: 'Tag', label: 'Name', exo: 'Contents can heat up on their own', measures: 'Measures', limit: 'Acts at', del: 'Delete part', link: 'Connect from this part',
      linking: 'Now click the part to connect to. Press Esc to cancel.', role: 'Connection', links: 'Connections', selectEdit: 'Select a part to edit it, or drag parts to move them.', dupId: 'That tag is empty or already used.',
      reading: 'Reading the diagram. This can take a minute.', readFail: 'Could not read the diagram.', needServer: 'Diagram reading needs the local server. Run "npm start" and open http://localhost:8000.',
      badFile: 'That file is not a Valvewise diagram.', empty: 'No parts were found in that image.', sum: (g, n) => `${g} gaps across ${n} failures tested`,
      issues: { unconnected: 'is not connected', norelief: 'has no relief path', unsure: 'was hard to read; check it' },
      types: { source: 'Supply', sink: 'Outlet', valve: 'Valve', pump: 'Pump', exchanger: 'Heat exchanger', vessel: 'Vessel', relief: 'Relief valve', indicator: 'Indicator', alarm: 'Alarm', trip: 'Trip' },
      roles: { process: 'Process', cooling: 'Cooling', heating: 'Heating', relief: 'Relief', signal: 'Instrument' },
      params: { temp: 'Temperature', pressure: 'Pressure', level: 'Level', flow: 'Flow' }, limits: { high: 'High', low: 'Low' },
      modes: { shut: 'fails shut', open: 'fails open', stop: 'stops', lost: 'is lost', blocked: 'is blocked' },
      ev: { 'fail-shut': '{n} fails shut and flow stops', 'fail-open': '{n} fails open and flow rises', 'fail-stop': '{n} stops and flow stops', 'fail-lost': '{n} supply is lost', 'fail-blocked': '{n} is blocked and flow stops',
        'flow.low': 'Flow through {n} stops', 'flow.high': 'Flow through {n} rises', 'level.high': 'Level in {n} rises', 'level.low': 'Level in {n} falls', 'temp.high': 'Temperature in {n} rises', 'temp.low': 'Temperature in {n} falls',
        'pressure.high': 'Pressure in {n} rises', 'pressure.low': 'Pressure in {n} falls', 'lift.high': 'Relief valve {n} opens', 'dry.low': 'Pump {n} runs dry', deadhead: 'Pump {n} pushes against a closed line and pressure rises' }
    },
    hi: {
      tagline: 'खराबी चुनें। देखें कि असर कहाँ तक जाता है।', upload: 'डायग्राम की फ़ोटो पढ़ें', open: 'फ़ाइल खोलें', save: 'फ़ाइल सहेजें', sample: 'नमूना', custom: 'आपका डायग्राम',
      fail: 'खराबी', edit: 'डायग्राम बदलें', confirm: 'डायग्राम की पुष्टि करें', needConfirm: 'डायग्राम जाँचें और पुष्टि करें। पुष्टि के बाद ही खराबी जाँची जा सकती है।',
      pick: 'डायग्राम पर नारंगी घेरे वाला पुर्ज़ा चुनें, फिर खराबी चुनें।', noFail: 'इस पुर्ज़े की कोई खराबी जाँचने के लिए नहीं है। वाल्व, पंप, कूलर या सप्लाई चुनें।', ifx: 'यदि', replay: 'फिर से दिखाएँ',
      gap: 'सुरक्षा में कमी मिली', nogap: 'इस रास्ते पर हर खतरे से पहले ट्रिप मौजूद है।', nohaz: 'नियमों के अनुसार कोई खतरा नहीं मिला', gapText: 'यहाँ कुछ भी अपने-आप काम नहीं करता। मौजूद सुरक्षा उपाय:', nothing: 'कोई नहीं',
      suggest: 'समीक्षा टीम से पूछें, क्या यहाँ अलग ट्रिप चाहिए:',
      study: 'वर्कशीट', runAll: 'सभी खराबियाँ जाँचें', csv: 'CSV डाउनलोड करें', print: 'प्रिंट', draft: 'समीक्षा के लिए मसौदा। हर सुरक्षा अध्ययन की जाँच और हस्ताक्षर योग्य इंजीनियर करें।',
      cPart: 'पुर्ज़ा', cFail: 'खराबी', cPath: 'क्या होता है', cHaz: 'खतरा', cSafe: 'सुरक्षा उपाय', cStatus: 'स्थिति', sGap: 'कमी', sTrip: 'ट्रिप मौजूद', sNone: 'खतरा नहीं',
      add: 'पुर्ज़ा जोड़ें', type: 'प्रकार', id: 'टैग', label: 'नाम', exo: 'सामग्री अपने-आप गर्म हो सकती है', measures: 'क्या मापता है', limit: 'कब काम करता है', del: 'पुर्ज़ा हटाएँ', link: 'यहाँ से जोड़ें',
      linking: 'अब वह पुर्ज़ा चुनें जिससे जोड़ना है। रद्द करने के लिए Esc दबाएँ।', role: 'कनेक्शन', links: 'कनेक्शन', selectEdit: 'बदलने के लिए पुर्ज़ा चुनें, या खींचकर जगह बदलें।', dupId: 'यह टैग खाली है या पहले से मौजूद है।',
      reading: 'डायग्राम पढ़ा जा रहा है। इसमें एक मिनट लग सकता है।', readFail: 'डायग्राम पढ़ा नहीं जा सका।', needServer: 'फ़ोटो पढ़ने के लिए लोकल सर्वर चाहिए। "npm start" चलाएँ और http://localhost:8000 खोलें।',
      badFile: 'यह Valvewise डायग्राम फ़ाइल नहीं है।', empty: 'इस फ़ोटो में कोई पुर्ज़ा नहीं मिला।', sum: (g, n) => `${n} खराबियों की जाँच में ${g} कमियाँ`,
      issues: { unconnected: 'किसी से जुड़ा नहीं है', norelief: 'में रिलीफ़ का रास्ता नहीं है', unsure: 'साफ़ नहीं पढ़ा गया; जाँचें' },
      types: { source: 'सप्लाई', sink: 'निकास', valve: 'वाल्व', pump: 'पंप', exchanger: 'हीट एक्सचेंजर', vessel: 'टैंक / रिएक्टर', relief: 'रिलीफ़ वाल्व', indicator: 'इंडिकेटर', alarm: 'अलार्म', trip: 'ट्रिप' },
      roles: { process: 'प्रोसेस', cooling: 'कूलिंग', heating: 'हीटिंग', relief: 'रिलीफ़', signal: 'यंत्र' },
      params: { temp: 'तापमान', pressure: 'दबाव', level: 'स्तर', flow: 'प्रवाह' }, limits: { high: 'अधिक', low: 'कम' },
      modes: { shut: 'बंद अवस्था में अटक जाए', open: 'खुली अवस्था में अटक जाए', stop: 'रुक जाए', lost: 'की सप्लाई बंद हो जाए', blocked: 'जाम हो जाए' },
      ev: { 'fail-shut': '{n} बंद अटक जाता है और प्रवाह रुक जाता है', 'fail-open': '{n} खुला अटक जाता है और प्रवाह बढ़ता है', 'fail-stop': '{n} रुक जाता है और प्रवाह बंद हो जाता है', 'fail-lost': '{n} की सप्लाई बंद हो जाती है', 'fail-blocked': '{n} जाम हो जाता है और प्रवाह रुक जाता है',
        'flow.low': '{n} में प्रवाह रुक जाता है', 'flow.high': '{n} में प्रवाह बढ़ता है', 'level.high': '{n} में स्तर बढ़ता है', 'level.low': '{n} में स्तर घटता है', 'temp.high': '{n} में तापमान बढ़ता है', 'temp.low': '{n} में तापमान घटता है',
        'pressure.high': '{n} में दबाव बढ़ता है', 'pressure.low': '{n} में दबाव घटता है', 'lift.high': 'रिलीफ़ वाल्व {n} खुल जाता है', 'dry.low': 'पंप {n} बिना तरल के चलता है', deadhead: 'पंप {n} बंद लाइन पर दबाव डालता है और दबाव बढ़ता है' }
    }
  };
  const say = (lang, ev) => { const m = T[lang].ev; return (m[ev.kind] || m[ev.param + '.' + ev.dir]).split('{n}').join(ev.node); };
  const api = { T, say };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Words = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
