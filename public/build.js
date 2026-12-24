/* Build page: draw a plant from parts, run it, break it, then read the review. The numbers come from sim.js. */
(function (root) {
  'use strict';
  const TEXT = {
    en: {
      title: 'Build a plant', hint: 'Drag parts onto the board, join them, then press Run.', starters: { reactor: 'Cooled reactor', tank: 'Tank and pump', line: 'Reactor line', blank: 'Blank board' }, start: 'Start from',
      study: 'Send to HAZOP study', replaceQ: n => `This replaces your study “${n}”.`, replace: 'Replace it', replaced: 'Plant replaced', parts: 'Parts',
      kinds: { feed: 'Feed supply', cool: 'Cooling water', hot: 'Hot water', valve: 'Valve', pump: 'Pump', cooler: 'Cooler', reactor: 'Reactor', tank: 'Tank', relief: 'Relief valve', indicator: 'Indicator', alarm: 'Alarm', trip: 'Trip', out: 'Product outlet', flare: 'Flare' },
      groups: { flow: 'Supplies and outlets', move: 'Pipes and flow', vessel: 'Vessels', safe: 'Safety' },
      run: 'Run', pause: 'Pause', restart: 'Restart', speed: 'Speed', perSec: n => `${n} min per second`, clock: (h, m) => `${h} h ${m} min`, simulated: 'Simulated time',
      fields: { rate: 'Flow', temp: 'Temperature', open: 'Opening', size: 'Largest flow', auto: 'Hold the vessel level automatically', ua: 'Cooling strength', vol: 'Volume', level: 'Starting level', tmax: 'Highest safe temperature', pmax: 'Highest safe pressure', heat: 'Reaction heat', set: 'Acts at', param: 'Measures', limit: 'Acts when' },
      startTemp: 'Starting temperature', levelNote: 'With automatic control on, the vessel is held near its starting level.',
      units: { rate: 'm³/h', temp: '°C', open: '%', size: 'm³/h', ua: 'kW/K', vol: 'm³', level: '%', tmax: '°C', pmax: 'bar', heat: '°C rise', pressure: 'bar', flow: 'm³/h' },
      params: { temp: 'Temperature', pressure: 'Pressure', level: 'Level', flow: 'Flow' }, limits: { high: 'Too high', low: 'Too low' },
      idle: 'Select a part to change it. Pull the + beside a part to another part to join them.', name: 'Tag', joins: 'Connections', joinTo: 'Join to', join: 'Join', del: 'Delete part', remove: 'Remove connection', badLink: 'Those two parts cannot be joined that way.', dup: 'That tag is empty or already used.', deleted: n => `${n} deleted`, undo: 'Undo',
      breakIt: 'Break it', breaks: { lost: 'Supply is lost', shut: 'Fails shut', open: 'Fails open', stop: 'Stops', blocked: 'Gets blocked', off: 'Out of service' }, repair: 'Repair', broken: 'Broken',
      trends: 'Trends', limit: 'Limit', download: 'Download data (CSV)', noRun: 'Press Run to see how temperature, pressure and level change.', noVessel: 'Add a tank or reactor to see trends.', log: 'What happened', nothing: 'Nothing unusual yet.', tight: 'The run has paused so you can look. Press Run to go on.',
      ev: { temp: (n, v) => `${n} passed its highest safe temperature, ${v} °C`, pressure: (n, v) => `${n} passed its highest safe pressure, ${v} bar`, level: n => `${n} is overfilled`, empty: n => `${n} ran empty`, dry: n => `Pump ${n} is running with no liquid`, deadhead: n => `Pump ${n} is pushing against a closed line`, relief: (n, v, on) => `${n} opened to protect ${on}`, alarm: (n, v, on) => `Alarm ${n} sounded for ${on}`, trip: (n, v, on) => `Trip ${n} acted on ${on}`, fault: (n, v) => `${n}: ${v}` },
      reviewTitle: 'What can go wrong?', reviewText: 'Valvewise runs your plant normally, then breaks every part once and watches for 6 hours. It tests each suggested change the same way before offering it.', reviewBtn: 'Review my plant', again: 'Review again', testing: n => `Testing. ${n} runs done.`, stale: 'The plant has changed since this review.',
      held: (a, b) => `${a} of ${b} tests stayed within limits`, was: (a, b) => `Before the last change: ${a} of ${b}.`, unsteady: 'This plant does not run steadily, even with nothing broken. Fix that first; then each failure can be tested.', allHeld: 'Every single failure tested stayed within limits. Two failures at once were not tested.',
      problems: 'Problems found', changes: 'Suggested improvements', fine: n => `${n} tests stayed within limits`, watch: 'Watch it', normalRun: 'Normal running', after: t => `after ${t}`, peak: v => `peak ${v}`, use: 'Make this change', none: 'No further change was found that helps. Try changing the layout or the settings yourself.', noneNeeded: 'Nothing more to suggest.', also: 'Then',
      bad: { temp: n => `${n} gets too hot`, pressure: n => `${n} goes over its safe pressure`, level: n => `${n} overfills`, empty: n => `${n} runs empty`, dry: n => `Pump ${n} runs dry`, deadhead: n => `Pump ${n} pushes against a closed line`, trip: n => `Trip ${n} acts when nothing is wrong`, relief: n => `Relief valve ${n} opens when nothing is wrong` },
      modes: { lost: 'is lost', shut: 'fails shut', open: 'fails open', stop: 'stops', blocked: 'is blocked' },
      fix: {
        trip: f => `Add an automatic trip on ${f.node} for ${f.low ? 'low' : 'high'} ${{ temp: 'temperature', pressure: 'pressure', level: 'level', flow: 'flow' }[f.param]}, set at ${f.set} ${f.unit}`, relief: f => `Add a relief valve on ${f.node}, set at ${f.set} bar, piped to a flare`,
        open: f => `Change ${f.id} from ${f.from}% to ${f.to}% open`, rate: f => `Change the flow of ${f.id} from ${f.from} to ${f.to} m³/h`, ua: f => `Raise the cooling strength of ${f.id} from ${f.from} to ${f.to} kW/K`, auto: f => `Let ${f.id} hold the level of ${f.on} automatically${f.to ? `, and size it for ${f.to} m³/h` : ''}`, newvalve: f => `Add a valve after ${f.on} that holds its level automatically`
      },
      gain: { steady: (a, b) => `The plant then runs steadily, and ${a} of ${b} tests stay within limits.`, more: (a, b) => `${a} of ${b} tests then stay within limits.`, less: 'The same number of tests hold, but fewer limits are passed.', practice: 'Good practice: a closed vessel needs a last line of defence, even if no test needed it.' },
      layout: { novessel: 'Add at least one tank or reactor.', loose: n => `${n} is not connected.`, noin: n => `Nothing flows into ${n}.`, noout: n => `${n} has no way out.`, nofeed: n => `${n} has no feed.`, nocool: n => `${n} has no cooling water.`, novent: n => `${n} has nowhere to vent. Join it to a flare.`, wrongparam: n => `${n} cannot measure that here. Pumps have flow; vessels have temperature, pressure and level.` },
      note: 'This is a teaching model with water-like liquid and one simple reaction. Use it to learn and compare ideas, not to design or operate a real plant.', done: 'Change made', board: 'Plant board', connect: n => `Join from ${n}`,
      view: 'View', flat: '2D', solid: '3D', loading3: 'Loading the 3D view.', no3: 'The 3D view needs WebGL, which this browser has turned off. Staying in 2D.', zoomIn: 'Zoom in', zoomOut: 'Zoom out', left: 'Turn left', right: 'Turn right', reset: 'Reset view', full: 'Full screen', hint3: 'Drag the background to turn the plant. Drag a part to move it.', key: { feed: 'Feed', product: 'Product', cooling: 'Cooling water', heating: 'Hot water', relief: 'Vented gas' }
    },
    hi: {
      title: 'प्लांट बनाएँ', hint: 'पार्ट्स को बोर्ड पर खींचें, उन्हें जोड़ें, फिर चलाएँ दबाएँ।', starters: { reactor: 'कूल्ड रिएक्टर', tank: 'टैंक और पंप', line: 'रिएक्टर लाइन', blank: 'खाली बोर्ड' }, start: 'यहाँ से शुरू करें',
      study: 'HAZOP अध्ययन में भेजें', replaceQ: n => `इससे आपका अध्ययन “${n}” बदल जाएगा।`, replace: 'बदलें', replaced: 'प्लांट बदल दिया गया', parts: 'पार्ट्स',
      kinds: { feed: 'फ़ीड सप्लाई', cool: 'ठंडा पानी', hot: 'गर्म पानी', valve: 'वाल्व', pump: 'पंप', cooler: 'कूलर', reactor: 'रिएक्टर', tank: 'टैंक', relief: 'रिलीफ़ वाल्व', indicator: 'इंडिकेटर', alarm: 'अलार्म', trip: 'ट्रिप', out: 'प्रोडक्ट आउटलेट', flare: 'फ्लेयर' },
      groups: { flow: 'सप्लाई और आउटलेट', move: 'पाइप और फ्लो', vessel: 'वेसल', safe: 'सुरक्षा' },
      run: 'चलाएँ', pause: 'रोकें', restart: 'फिर से शुरू', speed: 'गति', perSec: n => `हर सेकंड ${n} मिनट`, clock: (h, m) => `${h} घंटे ${m} मिनट`, simulated: 'सिमुलेशन का समय',
      fields: { rate: 'फ्लो', temp: 'तापमान', open: 'कितना खुला', size: 'सबसे ज़्यादा फ्लो', auto: 'वेसल का लेवल अपने आप बनाए रखें', ua: 'कूलिंग क्षमता', vol: 'आयतन', level: 'शुरुआती लेवल', tmax: 'सुरक्षित तापमान की सीमा', pmax: 'सुरक्षित दबाव की सीमा', heat: 'रिएक्शन की गर्मी', set: 'इस पर काम करे', param: 'क्या मापता है', limit: 'कब काम करे' },
      startTemp: 'शुरुआती तापमान', levelNote: 'ऑटोमैटिक कंट्रोल चालू होने पर लेवल शुरुआती लेवल के पास रखा जाता है।',
      units: { rate: 'm³/h', temp: '°C', open: '%', size: 'm³/h', ua: 'kW/K', vol: 'm³', level: '%', tmax: '°C', pmax: 'bar', heat: '°C बढ़त', pressure: 'bar', flow: 'm³/h' },
      params: { temp: 'तापमान', pressure: 'दबाव', level: 'लेवल', flow: 'फ्लो' }, limits: { high: 'बहुत ज़्यादा', low: 'बहुत कम' },
      idle: 'बदलने के लिए कोई पार्ट चुनें। जोड़ने के लिए पार्ट के पास वाला + दूसरे पार्ट तक खींचें।', name: 'टैग', joins: 'कनेक्शन', joinTo: 'किससे जोड़ें', join: 'जोड़ें', del: 'पार्ट हटाएँ', remove: 'कनेक्शन हटाएँ', badLink: 'ये दोनों पार्ट इस तरह नहीं जुड़ सकते।', dup: 'यह टैग खाली है या पहले से इस्तेमाल में है।', deleted: n => `${n} हटाया गया`, undo: 'वापस लें',
      breakIt: 'इसे खराब करें', breaks: { lost: 'सप्लाई बंद', shut: 'बंद अटक जाए', open: 'खुला अटक जाए', stop: 'रुक जाए', blocked: 'जाम हो जाए', off: 'सेवा से बाहर' }, repair: 'ठीक करें', broken: 'खराब',
      trends: 'ट्रेंड', limit: 'सीमा', download: 'डेटा डाउनलोड करें (CSV)', noRun: 'तापमान, दबाव और लेवल का बदलाव देखने के लिए चलाएँ दबाएँ।', noVessel: 'ट्रेंड देखने के लिए टैंक या रिएक्टर जोड़ें।', log: 'क्या हुआ', nothing: 'अभी कुछ असामान्य नहीं हुआ।', tight: 'देखने के लिए सिमुलेशन रुका है। आगे बढ़ने के लिए चलाएँ दबाएँ।',
      ev: { temp: (n, v) => `${n} का तापमान सुरक्षित सीमा ${v} °C से ऊपर गया`, pressure: (n, v) => `${n} का दबाव सुरक्षित सीमा ${v} bar से ऊपर गया`, level: n => `${n} ज़रूरत से ज़्यादा भर गया`, empty: n => `${n} खाली हो गया`, dry: n => `पंप ${n} बिना तरल के चल रहा है`, deadhead: n => `पंप ${n} बंद लाइन पर दबाव डाल रहा है`, relief: (n, v, on) => `${on} को बचाने के लिए ${n} खुला`, alarm: (n, v, on) => `${on} के लिए अलार्म ${n} बजा`, trip: (n, v, on) => `ट्रिप ${n} ने ${on} पर काम किया`, fault: (n, v) => `${n}: ${v}` },
      reviewTitle: 'क्या गलत हो सकता है?', reviewText: 'Valvewise पहले प्लांट को सामान्य चलाता है, फिर हर पार्ट को एक-एक बार खराब करके 6 घंटे देखता है। हर सुझाव को दिखाने से पहले इसी तरह जाँचा जाता है।', reviewBtn: 'मेरे प्लांट की समीक्षा करें', again: 'फिर से समीक्षा करें', testing: n => `जाँच जारी है। ${n} रन पूरे।`, stale: 'इस समीक्षा के बाद प्लांट बदल गया है।',
      held: (a, b) => `${b} में से ${a} जाँचें सीमा के अंदर रहीं`, was: (a, b) => `पिछले बदलाव से पहले: ${b} में से ${a}।`, unsteady: 'कुछ भी खराब न होने पर भी यह प्लांट स्थिर नहीं चलता। पहले इसे ठीक करें, फिर हर खराबी जाँची जा सकती है।', allHeld: 'जाँची गई हर अकेली खराबी सीमा के अंदर रही। एक साथ दो खराबियाँ नहीं जाँची गईं।',
      problems: 'मिली समस्याएँ', changes: 'सुझाए गए सुधार', fine: n => `${n} जाँचें सीमा के अंदर रहीं`, watch: 'होते हुए देखें', normalRun: 'सामान्य संचालन', after: t => `${t} बाद`, peak: v => `अधिकतम ${v}`, use: 'यह बदलाव करें', none: 'मदद करने वाला कोई और बदलाव नहीं मिला। लेआउट या सेटिंग खुद बदलकर देखें।', noneNeeded: 'और कोई सुझाव नहीं।', also: 'फिर',
      bad: { temp: n => `${n} बहुत गर्म हो जाता है`, pressure: n => `${n} का दबाव सुरक्षित सीमा से ऊपर जाता है`, level: n => `${n} ज़रूरत से ज़्यादा भर जाता है`, empty: n => `${n} खाली हो जाता है`, dry: n => `पंप ${n} सूखा चलता है`, deadhead: n => `पंप ${n} बंद लाइन पर दबाव डालता है`, trip: n => `बिना खराबी के ट्रिप ${n} काम करता है`, relief: n => `बिना खराबी के रिलीफ़ वाल्व ${n} खुलता है` },
      modes: { lost: 'बंद हो जाए', shut: 'बंद अटक जाए', open: 'खुला अटक जाए', stop: 'रुक जाए', blocked: 'जाम हो जाए' },
      fix: {
        trip: f => `${f.node} पर ${f.low ? 'कम' : 'ज़्यादा'} ${{ temp: 'तापमान', pressure: 'दबाव', level: 'लेवल', flow: 'फ्लो' }[f.param]} के लिए ऑटोमैटिक ट्रिप लगाएँ, सेट ${f.set} ${f.unit}`, relief: f => `${f.node} पर ${f.set} bar पर खुलने वाला रिलीफ़ वाल्व लगाएँ और उसे फ्लेयर से जोड़ें`,
        open: f => `${f.id} को ${f.from}% से ${f.to}% खुला करें`, rate: f => `${f.id} का फ्लो ${f.from} से ${f.to} m³/h करें`, ua: f => `${f.id} की कूलिंग क्षमता ${f.from} से ${f.to} kW/K करें`, auto: f => `${f.id} से ${f.on} का लेवल अपने आप बनाए रखें${f.to ? `, और उसका फ्लो ${f.to} m³/h तक रखें` : ''}`, newvalve: f => `${f.on} के बाद ऐसा वाल्व लगाएँ जो उसका लेवल अपने आप बनाए रखे`
      },
      gain: { steady: (a, b) => `तब प्लांट स्थिर चलता है, और ${b} में से ${a} जाँचें सीमा में रहती हैं।`, more: (a, b) => `तब ${b} में से ${a} जाँचें सीमा में रहती हैं।`, less: 'सफल जाँचें उतनी ही रहती हैं, पर कम सीमाएँ पार होती हैं।', practice: 'अच्छा तरीका: बंद वेसल को आखिरी सुरक्षा चाहिए, भले ही किसी जाँच में उसकी ज़रूरत न पड़ी हो।' },
      layout: { novessel: 'कम से कम एक टैंक या रिएक्टर जोड़ें।', loose: n => `${n} जुड़ा नहीं है।`, noin: n => `${n} में कुछ नहीं आ रहा।`, noout: n => `${n} से निकलने का रास्ता नहीं है।`, nofeed: n => `${n} में फ़ीड नहीं है।`, nocool: n => `${n} में ठंडा पानी नहीं है।`, novent: n => `${n} के निकलने की जगह नहीं है। इसे फ्लेयर से जोड़ें।`, wrongparam: n => `${n} यहाँ यह नहीं माप सकता। पंप में फ्लो होता है; वेसल में तापमान, दबाव और लेवल।` },
      note: 'यह सीखने के लिए बना सरल मॉडल है, जिसमें पानी जैसा तरल और एक साधारण रिएक्शन है। इससे सीखें और विचारों की तुलना करें; असली प्लांट को डिज़ाइन करने या चलाने के लिए इस्तेमाल न करें।', done: 'बदलाव हो गया', board: 'प्लांट बोर्ड', connect: n => `${n} से जोड़ें`,
      view: 'दृश्य', flat: '2D', solid: '3D', loading3: '3D दृश्य खुल रहा है।', no3: '3D दृश्य के लिए WebGL चाहिए, जो इस ब्राउज़र में बंद है। 2D ही दिखेगा।', zoomIn: 'पास लाएँ', zoomOut: 'दूर करें', left: 'बाएँ घुमाएँ', right: 'दाएँ घुमाएँ', reset: 'दृश्य रीसेट करें', full: 'पूरी स्क्रीन', hint3: 'प्लांट घुमाने के लिए खाली जगह खींचें। पार्ट को खींचकर उसकी जगह बदलें।', key: { feed: 'फ़ीड', product: 'प्रोडक्ट', cooling: 'ठंडा पानी', heating: 'गर्म पानी', relief: 'निकली गैस' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = { TEXT }; return; }

  const { st, h, s, $, select, msg, toast } = App, { shape, route, half } = App.diagram, c = () => TEXT[st.lang], STORE = 'valvewise-plant';
  const GROUPS = { flow: ['feed', 'cool', 'hot', 'out', 'flare'], move: ['valve', 'pump', 'cooler'], vessel: ['reactor', 'tank'], safe: ['relief', 'indicator', 'alarm', 'trip'] };
  const TAGS = { feed: 'FEED', cool: 'CW', hot: 'HW', valve: 'V', pump: 'P', cooler: 'E', reactor: 'R', tank: 'T', relief: 'PSV', indicator: 'TI', alarm: 'AL', trip: 'TRIP', out: 'OUT', flare: 'FLARE' };
  const clone = x => JSON.parse(JSON.stringify(x)), num = (x, d) => (Math.abs(x) >= 100 ? Math.round(x) : Math.round(x * 10 ** (d || 0)) / 10 ** (d || 0)).toString();
  const W = 1100, H = 660;

  let g = null, sample = 'reactor', sel = null, undo = [], last = '';
  let sim = null, pl = null, hist = {}, playing = false, speed = 5, raf = 0, clock = 0, paused = false;
  let rev = null, revOf = '', before = null, busy = 0, job = 0, refs = {}, tv = null;

  const by = id => g.nodes.find(n => n.id === id), t = n => Sim.type(n);
  let solid = false, three = null;   // the 3D view, made the first time it is opened
  const box3 = h('div', { id: 'plant3d', hidden: true });
  function read() { try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; } }
  function save() { try { localStorage.setItem(STORE, JSON.stringify({ g, sample, solid })); } catch { /* storage may be off */ } }
  function open(raw, name) { stop(); job++; busy = 0; g = Sim.normalise(raw); sample = name || ''; sel = null; rev = null; before = null; undo = []; last = JSON.stringify(g); reset(); save(); }
  const old = read(); if (old && old.g) open(old.g, old.sample); else open(Sim.STARTERS.reactor, 'reactor');

  solid = !!(old && old.solid);

  /* ---- running ---- */
  function reset() { stop(); sim = Sim.begin(g); pl = Sim.plan(g); hist = {}; clock = 0; paused = false; record(); }
  function record() { for (const id in sim.ves) { const v = sim.ves[id], a = hist[id] = hist[id] || []; a.push([sim.t, v.temp, v.pressure, v.level]); if (a.length > 1500) hist[id] = a.filter((x, i) => i % 2 === 0 || i > 1400); } }
  function stop() { playing = false; cancelAnimationFrame(raf); }
  function play() {
    if (!sim) reset(); playing = true; paused = false; let then = performance.now(), owed = 0;
    const loop = now => {
      if (!playing || st.view !== 'build') return stop();
      owed += Math.min(0.2, (now - then) / 1000) * speed * 60; then = now;
      const n0 = sim.events.length; let mark = sim.t;
      while (owed >= 5) { Sim.step(pl, sim, 5); owed -= 5; if (sim.t - mark >= 60 || sim.events.length > n0) { record(); mark = sim.t; } if (sim.events.slice(n0).some(e => e.bad)) { stop(); paused = true; break; } }
      live(); if (now - clock > 120 || paused) { clock = now; record(); trends(); logs(); bar(); }
      if (paused) { trends(); logs(); board(); side(); }
      if (playing) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); bar(); board(); side();
  }
  function breakPart(id, mode) {
    if (mode) sim.fault[id] = mode; else delete sim.fault[id];
    sim.events.push({ t: sim.t, code: 'fault', node: id, mode }); board(); side(); logs();
    if (mode && !playing) play();
  }

  /* ---- changing the plant ---- */
  function commit(structure) {
    g = Sim.normalise(g); const now = JSON.stringify(g); if (now === last) return;
    undo.push(last); if (undo.length > 60) undo.shift(); last = now; sample = ''; save();
    if (structure) reset(); else { const keep = sim; pl = Sim.plan(g); sim = keep; }
    draw();
  }
  function back() { if (!undo.length) return; last = undo.pop(); g = JSON.parse(last); if (sel && !by(sel)) sel = null; save(); reset(); draw(); }
  function add(kind, at) {
    let i = 1, pre = TAGS[kind]; const bare = ['feed', 'out', 'flare', 'cool', 'hot'].includes(kind), id = () => (bare && i === 1 ? pre : `${pre}-${bare ? i : 100 + i}`); while (by(id())) i++;
    const near = sel && by(sel), p = at || Sim.place(g, near || { x: 500, y: 300 }, near ? 150 : 0, 0);
    g.nodes.push({ id: id(), kind, x: Math.round(p.x / 10) * 10, y: Math.round(p.y / 10) * 10, v: {} }); sel = id(); commit(true);
  }
  function join(a, b) {
    if (!a || !b || a === b) return;
    const x = by(a), y = by(b), tool = n => ['indicator', 'alarm', 'trip'].includes(t(n));
    const [p, q] = tool(x) && !tool(y) ? [y, x] : [x, y];   // pulling from an instrument works too
    if (!Sim.link(p, q)) return toast(c().badLink);
    if (tool(q)) { g.edges = g.edges.filter(e => e.to !== q.id); const flow = t(p) === 'pump'; if (flow !== (q.v.param === 'flow')) { q.v.param = flow ? 'flow' : 'temp'; q.v.limit = flow ? 'low' : 'high'; q.v.set = flow ? Math.round(p.v.rate * 3) / 10 : Math.round((p.v.temp + p.v.tmax) / 2); } }
    if (q.kind === 'relief' && q.v.set > p.v.pmax) q.v.set = Math.round(p.v.pmax * 8.5) / 10;
    g.edges.push({ from: p.id, to: q.id }); commit(true);
  }
  function drop(id) { g.nodes = g.nodes.filter(n => n.id !== id); g.edges = g.edges.filter(e => e.from !== id && e.to !== id); sel = null; commit(true); toast(c().deleted(id), c().undo, back); }

  /* ---- the board ---- */
  function follow(move, done) {
    const up = e => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); done(e); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  const point = e => new DOMPoint(e.clientX, e.clientY).matrixTransform($('#plant').getScreenCTM().inverse());
  const under = e => { const x = document.elementFromPoint(e.clientX, e.clientY), n = x && x.closest('#plant [data-id]'); return n ? n.dataset.id : null; };
  const BODY = 'M-47 -46C-47 -80 47 -80 47 -46V34C47 65 -47 65 -47 34Z', WIDE = 'M-54 -46C-54 -80 54 -80 54 -46V46C54 80 -54 80 -54 46Z';
  function icon(n) { return { id: n.id, type: t(n), ...n.v }; }
  /* ---- 3D view ---- */
  const status3 = n => {
    const w = c(), u = w.units, v = sim.ves[n.id], fault = sim.fault[n.id], k = t(n);
    if (v) return { value: `${num(v.temp)} ${u.temp}, ${num(v.pressure, 1)} ${u.pressure}, ${num(v.level)}%`, bad: v.temp > n.v.tmax || v.pressure > n.v.pmax || v.level >= Sim.FULL };
    return { value: readout(n), bad: !!fault };
  };
  function show(on) {
    solid = on; save(); face(); if (!on) return board();
    if (three) { board(); three.fit(); return; }
    box3.classList.add('wait'); box3.dataset.wait = c().loading3;
    Plant3D.load().then(() => { three = Plant3D.create(box3, { pick, move: (id, x, y) => { const n = by(id); if (!n) return; n.x = x; n.y = y; tidy(n); board(); }, drop: moved }); box3.classList.remove('wait'); if (st.view === 'build' && solid) { board(); three.fit(); } })
      .catch(() => { box3.replaceChildren(); box3.classList.remove('wait'); solid = false; save(); face(); board(); toast(c().no3); });
  }
  function face() {
    const svg = $('#plant'), top = $('#viewbar'), w = c(); if (!svg) return; svg.style.display = solid ? 'none' : ''; box3.hidden = !solid;
    const b = (key, label, text, fn) => h('button', { 'data-k': key, 'aria-label': label, title: label, onclick: fn }, text);
    App.keep(() => top.replaceChildren(h('div', { class: 'seg', role: 'group', 'aria-label': w.view }, [h('button', { 'data-k': 'v2', 'aria-pressed': String(!solid), onclick: () => show(false) }, w.flat), h('button', { 'data-k': 'v3', 'aria-pressed': String(solid), onclick: () => show(true) }, w.solid)]),
      ...(solid ? [h('ul', { class: 'key3' }, ['feed', 'product', 'cooling', 'heating'].map(k => h('li', {}, [h('i', { style: `background:#${Plant3D.COLOUR[k].toString(16).padStart(6, '0')}` }), w.key[k]]))), h('span', { class: 'gapfill' }), h('div', { class: 'seg' }, [b('z1', w.zoomIn, '+', () => three && three.zoom(0.85)), b('z2', w.zoomOut, '−', () => three && three.zoom(1.18)), b('t1', w.left, '↺', () => three && three.turn(0.35)), b('t2', w.right, '↻', () => three && three.turn(-0.35))]), h('button', { 'data-k': 'z0', onclick: () => three && three.fit() }, w.reset)] : [h('span', { class: 'gapfill' })]),
      ...(document.fullscreenEnabled ? [h('button', { 'data-k': 'fs', onclick: () => { if (document.fullscreenElement) document.exitFullscreen(); else $('.plantbox').requestFullscreen().catch(() => {}); }, 'aria-label': w.full, title: w.full }, '⛶')] : [])));
    const hint = $('#hint3'); if (hint) { hint.hidden = !solid; hint.textContent = w.hint3; }
  }
  function board() {
    const svg = $('#plant'); if (!svg) return;
    if (solid) {
      if (!three) return; const roles = Sim.roles(g);
      three.set(g, roles, g.edges.map((e, i) => route(icon2(by(e.from)), icon2(by(e.to)), roles[i]).d), sel, n => `${n.id}, ${c().kinds[n.kind]}${sim.fault[n.id] ? ', ' + c().broken : ''}`); return live();
    }
    App.keep(() => {
      svg.replaceChildren(s('defs', {}, s('pattern', { id: 'grid', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }, s('circle', { cx: 10, cy: 10, r: 1, class: 'dot' }))), s('rect', { width: W, height: H, fill: 'url(#grid)' }));
      refs = { pipe: [], ves: {}, read: {}, spin: {}, puff: {} };
      const roles = Sim.roles(g), shapes = g.edges.map((e, i) => route(icon2(by(e.from)), icon2(by(e.to)), roles[i]));
      const flows = { nodes: g.nodes.map(n => ({ id: n.id, exothermic: n.kind === 'reactor' })), edges: g.edges.map((e, i) => ({ ...e, role: roles[i] })) }, look = flows.edges.map(e => e.role + (App.diagram.made(flows, e) ? ' made' : ''));
      g.edges.forEach((e, i) => svg.append(s('path', { class: 'pipe ' + look[i], d: shapes[i].d })));
      g.edges.forEach((e, i) => { const f = roles[i] === 'signal' ? null : s('path', { class: 'fluid ' + look[i], d: shapes[i].d }); refs.pipe.push(f); if (f) svg.append(f, s('path', { class: 'arrow', d: shapes[i].arrow })); });
      for (const n of g.nodes) {
        const type = t(n), m = icon2(n), [w, hh] = half(m), jacket = type === 'vessel' && g.edges.some((e, i) => e.to === n.id && (roles[i] === 'cooling' || roles[i] === 'heating')), fault = sim.fault[n.id];
        const k = s('g', { class: ['node', type, n.kind, sel === n.id && 'sel', fault && 'origin lit'].filter(Boolean).join(' '), transform: `translate(${n.x} ${n.y})`, tabindex: 0, role: 'button', 'data-id': n.id, 'data-k': 'b' + n.id, 'aria-label': `${n.id}, ${c().kinds[n.kind]}${fault ? ', ' + c().broken : ''}` },
          s('rect', { class: 'halo', x: -w - 8, y: -hh - 14, width: 2 * w + 16, height: 2 * hh + 22, rx: 8 }));
        if (type === 'pump') { const r = refs.spin[n.id] = s('circle', { class: 'spin', r: 31 }); k.append(r); }
        if (type === 'sink') { const r = refs.puff[n.id] = s('g', {}, [-24, -8, 10, 26].map((x, j) => s('circle', { class: 'puff', cx: x, cy: -20, r: 7 + j % 2 * 3, style: `animation-delay:${-j * 0.45}s` }))); r.style.display = 'none'; k.append(r); }
        const parts = shape(m, jacket);
        if (type === 'vessel') {
          const d = jacket ? BODY : WIDE, i = g.nodes.indexOf(n); let wave = 'M-140 0'; for (let x = -140; x < 140; x += 40) wave += 'q10 -5 20 0t20 0';
          const rise = s('g', {}, [s('path', { class: 'wave', d: wave + 'V170H-140Z' }), ...[-32, -14, 6, 22, 36].map((x, j) => s('circle', { class: 'bubble', cx: x, cy: 44, r: 2.5 + j % 3, style: `animation-delay:${-j * 0.37}s` }))]), body = s('g', { 'clip-path': `url(#pb${i})`, class: 'liquid' }, rise), squeeze = s('path', { class: 'squeeze', d });
          const at = parts.findIndex(x => x && x.getAttribute('class').includes('seam'));
          k.append(...parts.slice(0, at).filter(Boolean), s('clipPath', { id: 'pb' + i }, s('path', { d })), body, squeeze, ...parts.slice(at).filter(x => x && x.tagName !== 'text'));
          const lines = [0, 1, 2].map(j => s('text', { y: -8 + j * 18, class: 'val' })); k.append(s('text', { class: 'tag', y: -30 }, n.id), ...lines); refs.ves[n.id] = { rise, body, squeeze, lines, k };
        } else {
          k.append(...parts.filter(Boolean), s('text', { class: 'tag under', y: hh + 21 }, n.id)); const r = refs.read[n.id] = s('text', { class: 'name under', y: hh + 37 }); k.append(r);
          if (n.v.auto) k.append(s('g', { class: 'autotag', transform: `translate(${w + 2} ${-hh - 8})` }, [s('circle', { r: 10 }), s('text', { y: 4.5 }, 'A')]));
        }
        if (Sim.type(n) !== 'sink' && !['indicator', 'alarm', 'trip'].includes(type)) {
          const p = s('g', { class: 'port', transform: `translate(${w + 13} ${type === 'vessel' ? -24 : 0})` }, [s('circle', { class: 'hit', r: 16 }), s('circle', { r: 9 }), s('path', { d: 'M-4 0H4M0 -4V4' })]);
          p.addEventListener('pointerdown', e => pull(e, n)); k.append(p);
        }
        k.addEventListener('pointerdown', e => grab(e, n));
        k.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n.id); } else if (e.key === 'Delete') { e.preventDefault(); drop(n.id); }
          else { const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; if (d) { e.preventDefault(); n.x += d[0]; n.y += d[1]; tidy(n); moved(); } }
        });
        svg.append(k);
      }
    });
    live();
  }
  const icon2 = n => ({ ...icon(n), x: n.x, y: n.y });
  const tidy = n => { n.x = Math.min(W - 40, Math.max(40, Math.round(n.x / 10) * 10)); n.y = Math.min(H - 50, Math.max(40, Math.round(n.y / 10) * 10)); };
  /* Moving a part does not change how the plant works, so the run and the review stay valid. */
  function moved() { const now = JSON.stringify(g); if (now !== last) { undo.push(last); if (revOf === key(JSON.parse(last))) revOf = key(g); last = now; save(); } board(); bar(); }
  const key = x => JSON.stringify([x.nodes.map(n => [n.id, n.kind, n.v]), x.edges]);
  function readout(n) {
    const u = c().units, k = t(n), fault = sim.fault[n.id]; let q = 0; g.edges.forEach((e, i) => { if (k === 'source' ? e.from === n.id : e.to === n.id) q += sim.flow[i] || 0; });
    return fault ? c().breaks[fault] : ['valve', 'pump', 'source'].includes(k) ? (sim.t ? `${num(q, 1)} ${u.flow}` : k === 'valve' ? (n.v.auto ? '' : `${n.v.open}%`) : `${n.v.rate} ${u.flow}`) : n.v.set !== undefined ? `${n.v.set} ${u[n.kind === 'relief' ? 'pressure' : n.v.param]}` : n.kind === 'cooler' || k === 'sink' ? '' : c().params[n.v.param];
  }
  function live() {
    if (solid) { if (three) three.update(sim, status3, playing); return; }
    const u = c().units;
    refs.pipe.forEach((f, i) => { if (!f) return; const e = g.edges[i], q = sim.flow[i] || 0, vent = by(e.to).kind === 'relief' ? sim.ves[e.from] && sim.ves[e.from].relief : by(e.from).kind === 'relief' && g.edges.some(x => x.to === e.from && sim.ves[x.from] && sim.ves[x.from].relief); const on = q > 0.05 || vent; f.style.display = on ? '' : 'none'; f.style.animationDuration = Math.max(0.35, 6 / Math.max(3, q)).toFixed(1) + 's'; f.style.animationPlayState = playing ? 'running' : 'paused'; });
    for (const id in refs.ves) {
      const r = refs.ves[id], v = sim.ves[id], n = by(id), top = -62, bot = 62; if (!v) continue;
      r.rise.setAttribute('transform', `translate(0 ${(bot - (bot - top) * Math.min(100, v.level) / 100).toFixed(1)})`);
      const hot = v.temp > n.v.tmax, press = v.pressure > n.v.pmax, over = v.level >= Sim.FULL;
      r.body.setAttribute('class', 'liquid' + (hot ? ' hot' : '')); r.body.classList.toggle('calm', v.temp < n.v.tmax * 0.85); r.squeeze.style.display = press ? '' : 'none'; r.k.classList.toggle('over', hot || press || over);
      [`${num(v.temp)} ${u.temp}`, `${num(v.pressure, 1)} ${u.pressure}`, `${num(v.level)} %`].forEach((x, i) => { r.lines[i].textContent = x; r.lines[i].classList.toggle('red', [hot, press, over][i]); });
    }
    for (const n of g.nodes) {
      const r = refs.read[n.id]; if (!r) continue; const k = t(n);
      let q = 0; g.edges.forEach((e, i) => { if (k === 'source' ? e.from === n.id : e.to === n.id) q += sim.flow[i] || 0; });
      r.textContent = readout(n);
      if (refs.spin[n.id]) refs.spin[n.id].style.display = playing && q > 0.05 ? '' : 'none';
      if (refs.puff[n.id]) refs.puff[n.id].style.display = g.edges.some(e => e.to === n.id && by(e.from).kind === 'relief' && g.edges.some(x => x.to === e.from && sim.ves[x.from] && sim.ves[x.from].relief)) ? '' : 'none';
      const el = r.parentNode; el.classList.toggle('acts', !!sim.tripped[n.id] && n.kind === 'trip'); el.classList.toggle('guard', !!sim.tripped[n.id] && n.kind === 'alarm');
    }
  }
  function pick(id) { sel = id; if (id && t(by(id)) === 'vessel') tv = id; board(); side(); trends(); }
  function grab(e, n) {
    if (e.button) return; e.stopPropagation(); const p0 = point(e), x0 = n.x, y0 = n.y; let go = false;
    follow(ev => { const p = point(ev); if (!go && Math.hypot(p.x - p0.x, p.y - p0.y) < 5) return; go = true; n.x = x0 + p.x - p0.x; n.y = y0 + p.y - p0.y; tidy(n); board(); }, ev => { if (go) moved(); else if (ev.type === 'pointerup') pick(n.id); });
  }
  function pull(e, n) {
    if (e.button) return; e.stopPropagation(); e.preventDefault(); const svg = $('#plant'), line = s('path', { class: 'pullline' }), a = [n.x, n.y]; svg.append(line);
    const ok = new Set(g.nodes.filter(m => m !== n && Sim.link(n, m)).map(m => m.id)); svg.classList.add('pulling'); svg.querySelectorAll('[data-id]').forEach(k => k.classList.toggle('target', ok.has(k.dataset.id)));
    follow(ev => { const p = point(ev); line.setAttribute('d', `M${a[0]} ${a[1]}L${p.x} ${p.y}`); }, ev => { svg.classList.remove('pulling'); const to = ev.type === 'pointerup' && under(ev); line.remove(); if (to && to !== n.id) join(n.id, to); else { board(); if (to) pick(n.id); } });
  }
  function fromPalette(e, kind) {
    if (e.button) return; const x0 = e.clientX, y0 = e.clientY; let ghost = null;
    follow(ev => { if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return; if (!ghost) { ghost = h('div', { class: 'ghostpart' }, thumb(kind)); document.body.append(ghost); } ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; },
      ev => { if (!ghost) return; ghost.remove(); dragged = true; setTimeout(() => { dragged = false; }, 0); const r = (solid ? box3 : $('#plant')).getBoundingClientRect(); if (ev.type === 'pointerup' && ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) { const p = solid ? three && three.boardAt(ev) : point(ev); if (!p) return; const n = { x: p.x, y: p.y }; tidy(n); add(kind, n); } });
  }
  let dragged = false;
  function thumb(kind) {
    const n = { id: '', type: Sim.KINDS[kind][0], param: 'temp', limit: 'high' }, big = n.type === 'vessel';
    return s('svg', { viewBox: big ? '-70 -84 140 170' : '-46 -36 92 72', 'aria-hidden': 'true', class: `node ${n.type} ${kind}` }, shape(n, kind === 'reactor').filter(Boolean));
  }

  /* ---- controls under the board ---- */
  function bar() {
    const w = c(), el = $('#runbar'); if (!el) return; const m = Math.floor(sim.t / 60);
    App.keep(() => el.replaceChildren(h('button', { class: 'main', 'data-k': 'run', disabled: !g.nodes.length, onclick: () => { if (playing) { stop(); live(); bar(); } else play(); } }, playing ? w.pause : w.run), h('button', { 'data-k': 'rst', onclick: () => { reset(); draw(); } }, w.restart),
      h('label', {}, [w.speed + ' ', select({ 1: w.perSec(1), 5: w.perSec(5), 15: w.perSec(15) }, String(speed), v => { speed = +v; }, w.speed)]), h('span', { class: 'gapfill' }), h('span', { class: 'time' }, [w.simulated + ' ', h('b', {}, w.clock(Math.floor(m / 60), m % 60))])));
  }

  /* ---- side panel ---- */
  function side() {
    const w = c(), el = $('#partpanel'), n = sel && by(sel); if (!el) return;
    if (!n) return el.replaceChildren(h('p', { class: 'hint' }, w.idle));
    const out = [h('div', { class: 'sidehead' }, [h('h3', {}, w.kinds[n.kind]), h('button', { class: 'small', onclick: () => pick(null) }, App.t().close)])];
    const kind = t(n), modes = Sim.FAILS[kind] || (['relief', 'alarm', 'trip'].includes(n.kind) ? ['off'] : []);
    if (modes.length) out.push(h('div', { class: 'gap broken' }, [h('h4', {}, w.breakIt), h('div', { class: 'modes' }, sim.fault[n.id] ? h('button', { class: 'main', 'data-k': 'fix', onclick: () => breakPart(n.id, null) }, w.repair) : modes.map(m => h('button', { 'data-k': 'br' + m, onclick: () => breakPart(n.id, m) }, w.breaks[m])))]));
    out.push(h('label', { class: 'f' }, [h('span', {}, w.name), h('input', { value: n.id, maxlength: 16, onchange: e => { const v = e.target.value.trim(); if (v === n.id) return; if (!v || by(v)) { msg(w.dup); e.target.value = n.id; return; } msg(''); g.edges.forEach(x => { if (x.from === n.id) x.from = v; if (x.to === n.id) x.to = v; }); n.id = v; sel = v; if (tv && !by(tv)) tv = v; commit(true); } })]));
    for (const k of Object.keys(Sim.KINDS[n.kind][1])) {
      if (k === 'param') { const pump = g.edges.some(e => e.to === n.id && t(by(e.from)) === 'pump'); out.push(h('label', { class: 'f' }, [h('span', {}, w.fields.param), select(pump ? { flow: w.params.flow } : { temp: w.params.temp, pressure: w.params.pressure, level: w.params.level }, n.v.param, v => { n.v.param = v; const e = g.edges.find(x => x.to === n.id), on = e && by(e.from); if (n.v.set !== undefined) n.v.set = v === 'level' ? 85 : v === 'pressure' ? Math.round((on ? on.v.pmax : 4) * 7) / 10 : Math.round((on ? (on.v.temp + on.v.tmax) / 2 : 100)); commit(true); }, w.fields.param)])); continue; }
      if (k === 'limit') { out.push(h('label', { class: 'f' }, [h('span', {}, w.fields.limit), select(w.limits, n.v.limit, v => { n.v.limit = v; commit(true); }, w.fields.limit)])); continue; }
      if (k === 'auto') { out.push(h('label', { class: 'check' }, [h('input', { type: 'checkbox', checked: !!n.v.auto, onchange: e => { n.v.auto = e.target.checked ? 1 : 0; commit(false); } }), h('span', {}, [w.fields.auto, h('small', {}, w.levelNote)])])); continue; }
      if (k === 'open' && n.v.auto) continue;
      const ves = kind === 'vessel', unit = k === 'set' ? w.units[n.kind === 'relief' ? 'pressure' : n.v.param] : w.units[k], [lo, hi] = Sim.RANGE[k], top = k === 'set' ? { pressure: 20, level: 100, flow: 60, temp: 300 }[n.kind === 'relief' ? 'pressure' : n.v.param] : k === 'temp' && !ves ? 120 : hi;
      const step = ['pressure', 'bar'].includes(unit) ? 0.1 : unit === w.units.flow ? 0.5 : 1, val = h('b', {}, `${n.v[k]} ${unit}`), startUp = ves && ['vol', 'level', 'temp'].includes(k);
      const label = k === 'temp' && ves ? w.startTemp : w.fields[k];
      out.push(h('label', { class: 'slide' }, [h('span', {}, [label, val]), h('input', { type: 'range', 'data-k': 'f' + k, min: lo, max: top, step, value: n.v[k], 'aria-label': label, 'aria-valuetext': `${n.v[k]} ${unit}`, oninput: e => { n.v[k] = +e.target.value; val.textContent = `${n.v[k]} ${unit}`; e.target.setAttribute('aria-valuetext', val.textContent); if (!startUp) live(); }, onchange: () => commit(startUp) })]));
    }
    const links = g.edges.filter(e => e.from === n.id || e.to === n.id), can = g.nodes.filter(m => m !== n && Sim.link(n, m) && !g.edges.some(e => (e.from === n.id && e.to === m.id) || (e.to === n.id && e.from === m.id)));
    if (links.length) out.push(h('h4', {}, w.joins), h('ul', { class: 'links' }, links.map(e => h('li', {}, [h('span', {}, `${e.from} → ${e.to}`), h('button', { 'aria-label': `${w.remove} ${e.from} → ${e.to}`, onclick: () => { g.edges = g.edges.filter(x => x !== e); commit(true); } }, '×')]))));
    if (can.length) { const to = select(Object.fromEntries(can.map(m => [m.id, m.id])), can[0].id, () => {}, w.joinTo); out.push(h('div', { class: 'addrow' }, [h('span', {}, w.joinTo), to, h('button', { onclick: () => join(n.id, to.value) }, w.join)])); }
    out.push(h('button', { onclick: () => drop(n.id) }, w.del));
    App.keep(() => el.replaceChildren(...out));
  }

  /* ---- trends: one small chart per measure, each on its own scale ---- */
  function trends() {
    const w = c(), el = $('#trends'); if (!el) return;
    const ves = g.nodes.filter(n => t(n) === 'vessel'); if (!ves.length) return el.replaceChildren(h('p', { class: 'hint' }, w.noVessel));
    if (!ves.some(n => n.id === tv)) tv = ves[0].id;
    const n = by(tv), data = hist[tv] || [], end = Math.max(3600, sim.t), head = h('div', { class: 'bar' }, [h('h3', {}, w.trends), ves.length > 1 ? h('div', { class: 'seg' }, ves.map(v => h('button', { 'data-k': 'tv' + v.id, 'aria-pressed': String(v.id === tv), onclick: () => { tv = v.id; trends(); } }, v.id))) : h('span', { class: 'hint' }, tv), h('span', { class: 'gapfill' }), h('button', { class: 'small', 'data-k': 'csv', disabled: data.length < 2, onclick: csv }, w.download)]);
    const time = x => { const m = Math.round(x / 60); return w.clock(Math.floor(m / 60), m % 60); };
    const chart = (i, param, limit, unit) => {
      const top = Math.max(limit * 1.2, ...data.map(d => d[i])) * 1.02, X = x => 4 + x / end * 292, Y = y => 96 - Math.max(0, y) / top * 88, now = data[data.length - 1] || [0, 0, 0, 0], over = now[i] >= limit;
      const line = s('path', { class: 'trend', d: data.map((d, j) => `${j ? 'L' : 'M'}${X(d[0]).toFixed(1)} ${Y(d[i]).toFixed(1)}`).join('') }), hair = s('path', { class: 'hair' }), dot = s('circle', { class: 'tdot', r: 4, cx: X(now[0]), cy: Y(now[i]) }), tip = h('span', { class: 'tip' }, `${w.limit} ${limit} ${unit}`);
      const svg = s('svg', { viewBox: '0 0 300 100', role: 'img', 'aria-label': `${tv}, ${w.params[param]}: ${num(now[i], 1)} ${unit}. ${w.limit} ${limit} ${unit}.` }, [s('path', { class: 'axis', d: 'M4 96H296' }), s('path', { class: 'lim', d: `M4 ${Y(limit)}H296` }), line, hair, dot]);
      svg.addEventListener('pointermove', e => { if (!data.length) return; const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * 300 - 4) / 292 * end, d = data.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)); hair.setAttribute('d', `M${X(d[0])} 4V96`); dot.setAttribute('cx', X(d[0])); dot.setAttribute('cy', Y(d[i])); tip.textContent = `${time(d[0])}: ${num(d[i], 1)} ${unit}`; });
      svg.addEventListener('pointerleave', () => { hair.setAttribute('d', ''); dot.setAttribute('cx', X(now[0])); dot.setAttribute('cy', Y(now[i])); tip.textContent = `${w.limit} ${limit} ${unit}`; });
      return h('figure', { class: over ? 'chart over' : 'chart' }, [h('figcaption', {}, [h('span', {}, w.params[param]), h('b', {}, `${num(now[i], param === 'pressure' ? 1 : 0)} ${unit}`)]), svg, tip]);
    };
    App.keep(() => el.replaceChildren(head, sim.t ? h('div', { class: 'charts' }, [chart(1, 'temp', n.v.tmax, w.units.temp), chart(2, 'pressure', n.v.pmax, w.units.pressure), chart(3, 'level', Sim.FULL, '%')]) : h('p', { class: 'hint' }, w.noRun)));
  }
  function csv() { const ids = Object.keys(sim.ves), rows = [['minutes', ...ids.flatMap(i => [`${i} temperature C`, `${i} pressure bar`, `${i} level %`])]]; (hist[ids[0]] || []).forEach((d, k) => rows.push([(d[0] / 60).toFixed(1), ...ids.flatMap(i => ((hist[i] || [])[k] || [0, '', '', '']).slice(1).map(x => (x === '' ? '' : x.toFixed(2))))])); App.download('valvewise-run.csv', 'text/csv', rows.map(r => r.map(x => (/^[=+@-]|[",]/.test(x) ? `"${/^[=+@]/.test(x) ? "'" : ''}${String(x).replace(/"/g, '""')}"` : x)).join(',')).join('\n')); }
  const mins = x => { const m = Math.max(1, Math.round(x / 60)); return m < 60 ? `${m} min` : c().clock(Math.floor(m / 60), m % 60); };
  function logs() {
    const w = c(), el = $('#simlog'); if (!el) return;
    const say = e => { const n = by(e.node), v = e.code === 'fault' ? (e.mode ? w.breaks[e.mode] : w.repair) : n && n.v[e.code === 'temp' ? 'tmax' : 'pmax']; return w.ev[e.code](e.node, v, e.on); };
    el.replaceChildren(h('h3', {}, w.log), sim.events.length ? h('ol', {}, [...sim.events].reverse().slice(0, 12).map(e => h('li', { class: e.bad || e.code === 'empty' ? 'bad' : e.code === 'trip' ? 'good' : undefined }, [h('small', {}, mins(e.t)), h('span', {}, say(e))]))) : h('p', { class: 'hint' }, w.nothing), ...(paused ? [h('p', { class: 'hint' }, w.tight)] : []));
  }

  /* ---- review ---- */
  function startReview(keepOld) {
    if (!keepOld) before = null; const mine = ++job, it = Sim.reviewing(clone(g)), mark = key(g); let n = 0; busy = 1; review();
    const work = () => { if (mine !== job) return; const t0 = performance.now(); let x; do { x = it.next(); if (!x.done) n++; } while (!x.done && performance.now() - t0 < 60); if (x.done) { rev = x.value; revOf = mark; busy = 0; review(); } else { busy = n; const p = $('#testing'); if (p) p.textContent = c().testing(n); setTimeout(work, 0); } };
    setTimeout(work, 20);
  }
  function watch(node, mode) {
    reset(); if (node) { Sim.run(pl, sim, Sim.SETTLE); sim.t = 0; for (const v of Object.values(sim.ves)) delete v.lifted; sim.events = []; sim.done = {}; hist = {}; record(); sel = node; const v = rev.tests.list.find(x => x.node === node && x.mode === mode); const b = v && v.bad.find(x => sim.ves[x.node]); if (b) tv = b.node; }
    draw(); $('#builder').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (node) breakPart(node, mode); else play();
  }
  function apply(f) { before = rev.tests && [rev.tests.held, rev.tests.list.length]; g = clone(f.g); sel = null; commit(true); toast(c().done, c().undo, back); startReview(true); }
  function review() {
    const w = c(), el = $('#review'); if (!el) return;
    const stale = rev && revOf !== key(g), out = [h('div', { class: 'reviewhead' }, [h('div', {}, [h('h2', {}, w.reviewTitle), h('p', {}, w.reviewText)]), h('button', { class: 'main', 'data-k': 'review', disabled: !!busy || !g.nodes.length, onclick: () => startReview() }, rev ? w.again : w.reviewBtn)])];
    if (busy) out.push(h('p', { id: 'testing', class: 'testing', role: 'status' }, w.testing(busy)));
    else if (rev) {
      if (stale) out.push(h('p', { class: 'gap' }, w.stale));
      if (rev.issues.length) out.push(h('ul', { class: 'layoutissues' }, rev.issues.map(i => h('li', {}, i.node ? h('button', { class: 'text', onclick: () => { pick(by(i.node) ? i.node : null); $('#builder').scrollIntoView({ block: 'start' }); } }, w.layout[i.code](i.node)) : w.layout[i.code]))));
      if (rev.tests) {
        const list = rev.tests.list, bad = list.filter(x => x.bad.length), n = list.length, unit = { temp: w.units.temp, pressure: w.units.pressure, level: '%', flow: w.units.flow };
        out.push(h('div', { class: 'score' }, [h('div', { class: 'cells', 'aria-hidden': 'true' }, list.map(x => h('i', { class: x.bad.length ? 'no' : 'yes' }))), h('p', {}, h('b', {}, rev.tests.steady ? w.held(rev.tests.held, n) : w.unsteady)), before && rev.tests.steady && before[1] > 1 && before.join() !== [rev.tests.held, n].join() && h('p', { class: 'hint' }, w.was(...before)), !bad.length && h('p', {}, w.allHeld)].filter(Boolean)));
        const by2 = id => (by(id) ? by(id).v.pmax : 0);   // a vessel far past its limit would have burst, so a peak means nothing
        const probs = bad.map(x => {
          const b = x.bad[0], pk = x.peak[b.node] && ['temp', 'pressure', 'level'].includes(b.param) && b.param !== 'level' && !(b.param === 'pressure' && x.peak[b.node].pressure > 2 * by2(b.node)) ? w.peak(`${num(x.peak[b.node][b.param], b.param === 'pressure' ? 1 : 0)} ${unit[b.param]}`) : '';
          return h('li', {}, [h('div', {}, [h('small', {}, x.node ? `${x.node} ${w.modes[x.mode]}` : w.normalRun), h('b', {}, w.bad[b.param](b.node)), h('span', {}, [w.after(mins(b.t)), pk].filter(Boolean).join(', ')), x.bad.length > 1 && h('span', {}, `${w.also}: ${x.bad.slice(1).map(y => w.bad[y.param](y.node)).join('; ')}`)].filter(Boolean)), h('button', { disabled: stale, onclick: () => watch(x.node, x.mode) }, w.watch)]);
        });
        const fixes = rev.fixes.map(f => h('li', {}, [h('div', {}, [h('b', {}, w.fix[f.code]({ ...f, unit: unit[f.param] }).replace(/(\d) (?=°|%|bar|m³|kW)/g, '$1\u00a0')), h('span', {}, f.practice ? w.gain.practice : !rev.tests.steady ? w.gain.steady(f.held, f.total) : f.held > rev.tests.held ? w.gain.more(f.held, f.total) : w.gain.less)]), h('button', { class: 'main', disabled: stale, onclick: () => apply(f) }, w.use)]));
        out.push(h('div', { class: 'findings' }, [bad.length > 0 && h('section', {}, [h('h3', {}, w.problems), h('ul', { class: 'finds' }, probs), rev.tests.held > 0 && h('p', { class: 'hint' }, w.fine(rev.tests.held))].filter(Boolean)), h('section', {}, [h('h3', {}, w.changes), fixes.length ? h('ul', { class: 'finds' }, fixes) : h('p', { class: 'hint' }, bad.length ? w.none : w.noneNeeded)])].filter(Boolean)));
      }
    }
    out.push(h('p', { class: 'hint' }, w.note)); App.keep(() => el.replaceChildren(...out));
  }

  /* ---- page ---- */
  function send() {
    const w = c(), go = () => { const p = Sim.plan(g), z = Sim.begin(g); Sim.run(p, z, Sim.SETTLE); const ok = !z.events.some(e => e.bad); App.load(Sim.toStudy(g, sample && w.starters[sample] ? TEXT.en.starters[sample] : 'My plant', ok ? z.ves : null), false); };
    if (App.dirty()) toast(w.replaceQ(st.meta.title), w.replace, go); else go();
  }
  function draw() { if (st.view !== 'build' || !$('#plant')) return; board(); side(); bar(); trends(); logs(); review(); const u = $('#bundo'); if (u) u.disabled = !undo.length; const x = $('#bstart'); if (x) x.value = sample; const z = $('#bsend'); if (z) z.disabled = !g.nodes.length; }
  function page() {
    const w = c(), start = select({ '': w.start, ...w.starters }, sample, v => { if (!v) return; const was = { g: clone(g), sample }; open(v === 'blank' ? { nodes: [], edges: [] } : Sim.STARTERS[v], v); tv = null; draw(); toast(w.replaced, w.undo, () => { open(was.g, was.sample); draw(); }); }, w.start); start.id = 'bstart';
    const svg = s('svg', { id: 'plant', viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': w.board }); svg.addEventListener('pointerdown', e => { if (!e.target.closest('[data-id]')) pick(null); });
    const kids = [h('div', { class: 'pagehead' }, [h('div', {}, [h('h2', {}, w.title), h('p', { class: 'hint' }, w.hint)]), h('div', { class: 'bar' }, [start, h('button', { id: 'bundo', onclick: back }, w.undo), h('button', { class: 'main', id: 'bsend', onclick: send }, w.study)])]),
      h('div', { id: 'builder' }, [
        h('nav', { class: 'palette', 'aria-label': w.parts }, Object.entries(GROUPS).map(([k, list]) => h('div', {}, [h('h4', {}, w.groups[k]), h('div', {}, list.map(x => h('button', { 'data-k': 'p' + x, onpointerdown: e => fromPalette(e, x), onclick: () => { if (!dragged) add(x); } }, [thumb(x), h('span', {}, w.kinds[x])])))]))),
        h('div', { class: 'plantbox live' }, [h('div', { id: 'viewbar', class: 'bar' }), svg, box3, h('p', { id: 'hint3', class: 'hint', hidden: true }), h('div', { id: 'runbar', class: 'bar' })]), h('aside', { id: 'partpanel' })]),
      h('div', { class: 'below' }, [h('section', { id: 'trends' }), h('section', { id: 'simlog' })]), h('section', { id: 'review' })];
    queueMicrotask(() => { if (st.view !== 'build' || !$('#plant')) return; face(); draw(); if (solid) show(true); }); return kids;
  }
  App.views.build = page;
  App.build = { undo: back, leave: stop, data: () => ({ g, sample }), restore: x => { if (x && x.g) open(x.g, x.sample); }, open };
})(typeof globalThis !== 'undefined' ? globalThis : this);
