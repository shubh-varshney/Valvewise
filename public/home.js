/* Home page: what the tool does, a small live plant, and the steps of a study with their current status. */
(function () {
  'use strict';
  const { st, t, h, s } = App, { say } = Words;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = 0, paused = still, frame = still ? 9 : 0;

  /* The demo runs the real rules on the reactor sample: first with no trip, then with one. */
  const bare = Engine.normalise(Samples.reactor);
  const safe = Engine.normalise({ ...Samples.reactor, nodes: [...Samples.reactor.nodes, { id: 'TSH-101', type: 'trip', param: 'temp', limit: 'high', set: 100, x: 390, y: 320 }], edges: [...Samples.reactor.edges, { from: 'R-101', to: 'TSH-101', role: 'signal' }] });
  const runs = [Engine.trace(bare, 'V-101', 'shut'), Engine.trace(safe, 'V-101', 'shut')], end = runs[0].events.length, stop = Live.end(runs[1].events);
  const frames = [[0, 0], ...runs[0].events.map((e, i) => [0, i + 1]), [1, 0], ...runs[1].events.slice(0, stop).map((e, i) => [1, i + 1])];
  if (still) frame = frames.length - 1;
  function paint(svg, cap) {
    const w = t(), [k, n] = frames[frame], ev = runs[k].events, last = !k && n === end, held = k && n === stop;
    App.diagram.drawing(svg, 'home', k ? safe : bare, { run: n ? runs[k] : null, shown: n });
    cap.className = 'cap' + (held ? ' good' : last ? ' bad' : '');
    cap.textContent = held ? w.stopped('TSH-101') : last ? w.demoGap : n ? `${n}. ${say(st.lang, ev[n - 1])}` : k ? w.demoTrip : w.demoNormal;
  }
  const stopDemo = () => clearTimeout(timer);

  /* The steps of a study, in order. Used here and for the Next button on every page. */
  const STEPS = ['diagram', 'sheet', 'layers', 'actions', 'report'];
  function status(k) {
    const w = t(), n = App.totals(), done = App.hazards().filter(r => App.lopa(r).result).length;
    if (!st.ok) return k === 'diagram' ? [w.stNo, false] : ['', false];
    return { diagram: [`${w.stOk}, ${w.kGap}: ${n.gap}`, true], sheet: [w.ratedOf(n.rated, n.haz), n.haz > 0 && n.rated === n.haz], layers: [w.checkedOf(done, n.haz), n.haz > 0 && done === n.haz],
      actions: [`${w.kOpen}: ${n.open}`, st.actions.length > 0 && !n.open], report: [w.teamOf(st.team.length), false] }[k];
  }

  function home() {
    const w = t(), svg = s('svg', { role: 'img', 'aria-label': w.demoLabel }), cap = h('p', { class: 'cap' }), dirty = App.dirty();
    const tick = () => {
      stopDemo();
      timer = setTimeout(() => { if (st.view !== 'home' || paused) return; frame = (frame + 1) % frames.length; paint(svg, cap); tick(); }, frames[frame][1] === 0 ? 2600 : cap.className !== 'cap' ? 4200 : 1300);
    };
    const pause = h('button', { class: 'small', onclick: () => { paused = !paused; pause.textContent = paused ? w.play : w.pause; if (paused) stopDemo(); else tick(); } }, paused ? w.play : w.pause);
    paint(svg, cap); if (!paused) tick();
    const demo = () => { if (dirty) App.openStart(); else App.load(Samples.reactor, true, { sample: 'reactor' }); };
    const link = (href, name) => h('a', { href, target: '_blank', rel: 'noopener' }, name);
    return [
      h('section', { class: 'hero' }, [
        h('div', { class: 'pitch' }, [h('h2', {}, w.heroTitle), h('p', {}, w.heroText), h('div', { class: 'bar' }, [
          dirty && h('button', { class: 'white', onclick: () => App.go('diagram') }, w.resume(st.meta.title)),
          h('button', { class: dirty ? 'ghost' : 'white', onclick: demo }, w.tryDemo), h('button', { class: 'ghost', onclick: App.openStart }, w.startOwn)])]),
        h('div', { class: 'stage live' }, [svg, h('div', { class: 'capbar' }, [cap, pause])])]),
      h('section', { class: 'band' }, [h('h2', {}, w.stepsTitle), h('ol', { class: 'route' }, STEPS.map((k, i) => {
        const [text, ok] = status(k);
        return h('li', {}, h('button', { 'data-k': 'step' + k, onclick: () => App.go(k) }, [h('span', { class: 'no' + (ok ? ' tick' : '') }, ok ? '✓' : String(i + 1)),
          h('span', { class: 'what' }, [h('b', {}, w.pages[k][0]), h('small', {}, w.pages[k][1])]), h('span', { class: 'state' }, text)]));
      }))]),
      h('section', { class: 'band why' }, [h('div', { class: 'toll' }, [h('b', {}, '12'), h('span', {}, w.toll)]), h('div', {}, [h('h2', {}, w.whyTitle), h('p', {}, w.whyText), h('p', { class: 'hint' }, [w.whySource + ' ',
        link('https://www.downtoearth.org.in/pollution/vizag-gas-leak-curtain-calls-on-the-accountability-of-lg-polymers-72222', 'Down To Earth'), ', ',
        link('https://www.thenewsminute.com/amp/story/andhra-pradesh/vizag-gas-leak-govt-appointed-panel-finds-lg-polymers-guilty-negligence-128094', 'The News Minute')])])]),
      h('p', { class: 'hint foot' }, w.homeLimits)];
  }
  /* Title, purpose and Next button at the top of a page. */
  function head(k) {
    const w = t(), next = STEPS[STEPS.indexOf(k) + 1];
    return h('div', { class: 'pagehead noprint' }, [h('div', {}, [h('h2', {}, w.pages[k][0]), h('p', { class: 'hint' }, w.pages[k][1])]), next && h('button', { class: 'main', 'data-k': 'next' + k, onclick: () => App.go(next) }, w.nextStep(w.pages[next][0]))]);
  }
  App.views.home = home; App.head = head; App.stopDemo = stopDemo;
})();
