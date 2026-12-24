/* Made-up teaching diagrams. None of them is a real plant. */
(function (root) {
  const n = (id, type, x, y, label, extra) => Object.assign({ id, type, x, y, label }, extra);
  const e = (from, to, role) => ({ from, to, role: role || 'process' });
  const samples = {
    reactor: { name: 'Cooled reactor',
      nodes: [ n('FEED', 'source', 90, 150, 'Feed'), n('V-102', 'valve', 280, 150, 'Feed valve'), n('CW', 'source', 90, 400, 'Cooling water'),
        n('V-101', 'valve', 280, 400, 'Cooling valve'), n('R-101', 'vessel', 510, 340, 'Reactor', { exothermic: true, ops: { temp: [80, 120], pressure: [2, 6], level: [60, 85] } }),
        n('PSV-101', 'relief', 700, 110, 'Relief valve', { set: 5.5 }), n('FLARE', 'sink', 900, 110, 'To flare'),
        n('TI-101', 'indicator', 740, 260, '', { param: 'temp', limit: 'high' }), n('CWR', 'sink', 900, 400, 'Water return'),
        n('V-103', 'valve', 700, 550, 'Outlet valve'), n('PROD', 'sink', 900, 550, 'Product') ],
      edges: [ e('FEED', 'V-102'), e('V-102', 'R-101'), e('CW', 'V-101', 'cooling'), e('V-101', 'R-101', 'cooling'), e('R-101', 'CWR', 'cooling'),
        e('R-101', 'PSV-101', 'relief'), e('PSV-101', 'FLARE', 'relief'), e('R-101', 'TI-101', 'signal'), e('R-101', 'V-103'), e('V-103', 'PROD') ] },
    storage: { name: 'Chilled storage tank',
      nodes: [ n('SUPPLY', 'source', 90, 170, 'Monomer supply'), n('V-201', 'valve', 280, 170, 'Fill valve'), n('CH', 'source', 90, 470, 'Chilled water'),
        n('P-202', 'pump', 280, 470, 'Chiller pump'), n('T-201', 'vessel', 510, 330, 'Storage tank', { exothermic: true, ops: { temp: [15, 25], pressure: [0.1, 0.5], level: [70, 90] } }),
        n('TI-201', 'indicator', 390, 580, '', { param: 'temp', limit: 'high' }), n('LAH-201', 'alarm', 360, 60, '', { param: 'level', limit: 'high', set: 85 }),
        n('PSV-201', 'relief', 690, 110, 'Vent valve', { set: 0.4 }), n('ATM', 'sink', 900, 110, 'Vent'), n('CHR', 'sink', 900, 240, 'Chilled return'),
        n('P-201', 'pump', 690, 430, 'Transfer pump'), n('OUT', 'sink', 900, 430, 'To process') ],
      edges: [ e('SUPPLY', 'V-201'), e('V-201', 'T-201'), e('CH', 'P-202', 'cooling'), e('P-202', 'T-201', 'cooling'), e('T-201', 'CHR', 'cooling'), e('T-201', 'TI-201', 'signal'),
        e('T-201', 'LAH-201', 'signal'), e('T-201', 'PSV-201', 'relief'), e('PSV-201', 'ATM', 'relief'), e('T-201', 'P-201'), e('P-201', 'OUT') ] },
    transfer: { name: 'Drum, pump and cooler',
      nodes: [ n('IN', 'source', 70, 200, 'Solvent in'), n('V-301', 'valve', 200, 200, 'Inlet valve'), n('D-301', 'vessel', 370, 300, 'Feed drum', { ops: { temp: [40, 80], pressure: [1, 5], level: [50, 85] } }),
        n('PSV-301', 'relief', 530, 100, 'Relief valve', { set: 4.5 }), n('FL', 'sink', 740, 100, 'To flare'), n('LSH-301', 'trip', 200, 460, '', { param: 'level', limit: 'high', set: 80 }),
        n('P-301', 'pump', 530, 400, 'Feed pump'), n('E-301', 'exchanger', 690, 400, 'Cooler'), n('CW3', 'source', 690, 560, 'Cooling water'),
        n('V-302', 'valve', 820, 400, 'Outlet valve'), n('OUT3', 'sink', 940, 400, 'To unit') ],
      edges: [ e('IN', 'V-301'), e('V-301', 'D-301'), e('D-301', 'PSV-301', 'relief'), e('PSV-301', 'FL', 'relief'), e('D-301', 'LSH-301', 'signal'),
        e('D-301', 'P-301'), e('P-301', 'E-301'), e('CW3', 'E-301', 'cooling'), e('E-301', 'V-302'), e('V-302', 'OUT3') ] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = samples; else root.Samples = samples;
})(typeof globalThis !== 'undefined' ? globalThis : this);
