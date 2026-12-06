import {mountDA40Reference} from './assets/da40-reference.js';

const instruments = {
  ias: ["Indicated Airspeed (IAS)","The tape on the left shows indicated airspeed in knots. Cross-check it against the standby airspeed indicator above."],
  ai: ["Primary Attitude Indicator","Blue represents sky and brown represents ground. Compare the fixed aircraft symbol with the horizon to read pitch and bank."],
  alt: ["Barometric Altitude","The tape to the right of the horizon shows altitude in feet. The barometric setting is displayed below the tape."],
  vsi: ["Vertical Speed (VSI)","The indicator to the right of the altitude tape shows the rate of climb or descent in feet per minute."],
  hsi: ["Horizontal Situation Indicator (HSI)","The compass rose sits at the bottom of the PFD. The top index shows magnetic heading, and the magenta arrow shows the selected GPS course."],
  cdi: ["Course Deviation Indicator (CDI)","The magenta bar moves sideways relative to the course arrow. The GPS label identifies the navigation source used in this exercise."],
  backupIas: ["Standby Airspeed Indicator (ASI)","The round gauge above the PFD uses a needle to show indicated airspeed."],
  backupAi: ["Standby Attitude Indicator (AI)","Use the small artificial horizon above the PFD to cross-check pitch and bank."],
  backupAlt: ["Standby Altimeter","The long hand indicates hundreds of feet and the short hand indicates thousands of feet."],
  compass: ["Magnetic Compass","The compass at the upper right of the cockpit shows magnetic heading."],
  nav: ["NAV Frequencies","Displays navigation receiver frequencies. Verify the CDI source before interpreting course deviation."],
  com: ["COM Frequencies","Displays active and standby communication frequencies."],
  audio: ["Audio Panel","The panel between the PFD and MFD selects which communication and navigation audio to transmit or monitor."],
  map: ["MFD Navigation Map","The right side of the MFD displays the map. The aircraft symbol rotates with heading on this sample route."],
  mp: ["Manifold Pressure","MAN IN shows manifold pressure in inches of mercury. Read it alongside engine RPM."],
  rpm: ["Engine Speed (RPM)","Shows engine speed in revolutions per minute."],
  flow: ["Fuel Flow","Shows fuel consumption in gallons per hour."],
  cht: ["Cylinder Head Temperature (CHT)","Shows cylinder head temperature so you can monitor engine heat."],
  oilTemp: ["Oil Temperature","Shows engine oil temperature. Cross-check it alongside oil pressure."],
  oilPress: ["Oil Pressure","Shows pressure in the engine lubrication system."],
  amps: ["Electrical Current","Shows electrical current in amperes."],
  volts: ["Voltage","Shows electrical system voltage in volts."],
  fuel: ["Fuel Quantity","Shows fuel remaining in the left and right tanks in gallons."]
};
const controls = [
  ['ias', 'Indicated Airspeed', 55, 150, 1, 'kt'], ['pitch', 'Pitch', -15, 15, 1, '°'],
  ['bank', 'Bank', -35, 35, 1, '°'], ['alt', 'Altitude', 0, 8000, 100, 'ft'],
  ['vsi', 'Vertical Speed', -1500, 1500, 50, 'ft/min'], ['hsi', 'Magnetic Heading', 0, 359, 1, '°'],
  ['cdi', 'Course Deviation', -2, 2, 0.5, 'dots'],
  ['mp', 'Manifold Pressure', 10, 30, .5, 'inHg'], ['rpm', 'Engine RPM', 1000, 2700, 50, 'RPM']
];
const presets = {
  level: ['Level Flight', 105, 0, 0, 3000, 0, 90, 0, 23, 2300],
  climb: ['Climb', 85, 8, 0, 3500, 650, 90, .5, 26, 2500],
  turn: ['Right Turn', 100, 2, 25, 3000, 0, 135, -1, 23, 2300],
  descent: ['Descent', 110, -4, 0, 2500, -500, 90, 1, 17, 2200]
};
const engine = [
  ['mp', 'MAN IN', '23.0 inHg'], ['rpm', 'RPM', '2300'],
  ['flow', 'FUEL FLOW', '9.2 GPH'], ['cht', 'CHT', '340 °F'],
  ['oilTemp', 'OIL TEMP', '180 °F'], ['oilPress', 'OIL PRESS', '70 PSI'],
  ['amps', 'AMPS', '12 A'], ['volts', 'VOLTS', '28.0 V'], ['fuel', 'FUEL QTY', 'L 15 · R 15 GAL']
];
const rose = Array.from({length: 24}, (_, i) => {
  const angle = i * 15;
  const label = ({0: 'N', 90: 'E', 180: 'S', 270: 'W'})[angle] ?? (i % 2 === 0 ? angle / 10 : '');
  return `<span style="--angle:${angle}deg">${label}</span>`;
}).join('');
const output = key => `<b data-reading="${key}"></b>`;
const dial = (key, content) => `<button type="button" class="da40-dial da40-${key}" data-dial="${key}" aria-label="${instruments[key][0]}" aria-pressed="false">${content}</button>`;
const tape = key => `<span class="da40-ticks" data-tape="${key}" aria-hidden="true"></span><span class="da40-window">${output(key)}</span>`;
const radio = title => `<div class="da40-radio">${dial('nav', 'NAV <b>115.20</b>')}<span>${title}</span>${dial('com', 'COM <b>121.850</b>')}</div>`;
const softkeys = labels => `<div class="da40-softkeys" aria-hidden="true">${labels.map(label => '<span>' + label + '</span>').join('')}</div>`;

export function mountDA40Instruments(root) {
  mountDA40Reference(root, instruments, mountLiveSimulation);
}

function mountLiveSimulation(root) {
  root.innerHTML = `<h2 id="da40-instrument-title">DA40 Cockpit Instruments</h2>
    <p>Select an instrument to learn how to read it. Choose a flight scenario or move the sliders to see the instruments respond.</p>
    <div class="da40-scenarios">${Object.entries(presets).map(([key, [name]]) =>
      `<button type="button" class="button secondary" data-scenario="${key}" aria-pressed="false">${name}</button>`).join('')}</div>
    <div class="da40-panel">
      <div class="da40-standby" aria-label="Standby Flight Instruments">
        ${dial('backupIas', '<i class="da40-needle"></i><small>ASI</small>' + output('ias'))}
        ${dial('backupAi', '<span class="da40-horizon" aria-hidden="true"></span><span class="da40-wings">━●━</span><small>AI</small>')}
        ${dial('backupAlt', '<i class="da40-needle"></i><i class="da40-needle short"></i><small>ALT</small>' + output('alt'))}
        ${dial('compass', '<small>Magnetic Compass</small>' + output('hsi'))}
      </div>
      <div class="da40-displays">
        <section class="da40-bezel" aria-label="Primary Flight Display, left">
          ${radio('PFD')}
          <div class="da40-pfd">
            <div class="da40-horizon" aria-hidden="true">
              ${[-20, -10, -5, 5, 10, 20].map(mark => `<span class="da40-pitch-mark" style="--mark:${mark}">${Math.abs(mark) % 10 === 0 ? Math.abs(mark) : ''}</span>`).join('')}
            </div>
            ${dial('ai', '<span class="da40-bank-scale">╲ ╵ ╵ △ ╵ ╵ ╱</span><span class="da40-wings">━●━</span>')}
            ${dial('ias', tape('ias') + '<small>IAS · kt</small>')}
            ${dial('alt', tape('alt') + '<small>29.92 inHg</small>')}
            ${dial('vsi', '<span class="da40-vsi-needle">◀</span><small>VSI</small>' + output('vsi'))}
            <div class="da40-hsi-group">
              ${dial('hsi', `<span class="da40-rose" aria-hidden="true">${rose}</span><span class="da40-heading-value">${output('hsi')}</span>`)}
              ${dial('cdi', '<span class="da40-course-arrow" aria-hidden="true"><i></i></span><small>GPS</small>')}
            </div>
          </div>
          ${softkeys(['INSET', 'PFD', 'CDI', 'XPDR', 'IDENT', 'TMR/REF', 'NRST'])}
        </section>
        ${dial('audio', '<span>AUDIO</span><span>COM</span><span>NAV</span><span>MIC</span>')}
        <section class="da40-bezel" aria-label="Multifunction Display, right">
          ${radio('MFD')}
          <div class="da40-mfd">
            <div class="da40-engine" aria-label="Engine and Electrical Readouts">
              ${engine.map(([key, name, value]) => dial(key, `<span>${name}</span>${key === "mp" || key === "rpm" ? `<i aria-hidden="true"></i>${output(key)}` : `<b>${value}</b>`}`)).join('')}
            </div>
            ${dial('map', '<span>MAP · NAVIGATION MAP</span><i class="da40-map-route"></i><i class="da40-map-plane">▲</i><small>Sample Map</small>')}
          </div>
          ${softkeys(['ENGINE', 'MAP', 'DCLTR', 'CHKLIST'])}
        </section>
      </div>
    </div>
    <div class="da40-detail" aria-live="polite"><h3></h3><p></p></div>
    <div class="da40-controls">${controls.map(([key, label, min, max, step]) =>
      `<label>${label}<output data-control-output="${key}"></output><input type="range" data-control="${key}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
    <p class="muted">For ground study. Sliders adjust each reading independently. The map, frequencies, and other engine readouts use sample data.</p>`;

  const panel = root.querySelector('.da40-panel');
  const title = root.querySelector('.da40-detail h3');
  const explanation = root.querySelector('.da40-detail p');
  const dials = [...root.querySelectorAll('[data-dial]')];
  const sliders = [...root.querySelectorAll('[data-control]')];
  const scenarioButtons = [...root.querySelectorAll('[data-scenario]')];
  const values = {};

  function select(key) {
    for (const button of dials) button.setAttribute('aria-pressed', String(button.dataset.dial === key));
    [title.textContent, explanation.textContent] = instruments[key];
  }

  function update() {
    const {ias, pitch, bank, alt, vsi, hsi, cdi, mp, rpm} = values;
    const styles = {
      pitch: pitch * .92 + '%', bank: -bank + 'deg', heading: -hsi + 'deg', course: 90 - hsi + 'deg',
      mapHeading: hsi + 'deg', mp: (-105 + (mp - 10) * 10.5) + 'deg', rpm: (-105 + (rpm - 1000) * 210 / 1700) + 'deg', vsi: (50 - vsi / 40) + '%', cdi: cdi * 11 + '%',
      asiNeedle: (ias * 1.65 - 145) + 'deg', altNeedle: (alt % 1000 * .36) + 'deg', altShort: (alt % 10000 * .036) + 'deg'
    };
    for (const [key, value] of Object.entries(styles)) panel.style.setProperty('--da-' + key, value);
    const readings = {...values, mp: mp.toFixed(1), hsi: String(hsi || 360).padStart(3, '0') + '°', vsi: vsi > 0 ? '+' + vsi : String(vsi)};
    for (const item of root.querySelectorAll('[data-reading]')) item.textContent = readings[item.dataset.reading];
    for (const [key, , , , , unit] of controls) {
      root.querySelector('[data-control-output="' + key + '"]').textContent = key === 'hsi' ? readings.hsi : readings[key] + ' ' + unit;
    }
    for (const [key, step] of [['ias', 10], ['alt', 100]]) {
      const center = Math.floor(values[key] / step) * step;
      const ticks = Array.from({length: 7}, (_, i) => {
        const number = center + (3 - i) * step;
        const tick = document.createElement('span');
        tick.textContent = number >= 0 ? number : '';
        tick.style.top = (50 + (values[key] - number) / step * 17) + '%';
        return tick;
      });
      root.querySelector('[data-tape="' + key + '"]').replaceChildren(...ticks);
    }
  }

  function applyPreset(key) {
    const [, ...numbers] = presets[key];
    sliders.forEach((slider, i) => {
      slider.value = numbers[i];
      values[slider.dataset.control] = slider.valueAsNumber;
    });
    scenarioButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scenario === key)));
    update();
  }

  dials.forEach(button => button.addEventListener('click', () => select(button.dataset.dial)));
  scenarioButtons.forEach(button => button.addEventListener('click', () => applyPreset(button.dataset.scenario)));
  sliders.forEach(slider => slider.addEventListener('input', () => {
    values[slider.dataset.control] = slider.valueAsNumber;
    scenarioButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    update();
  }));
  select('ai');
  applyPreset('level');
}
