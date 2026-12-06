import cockpitImage from './da40-art-cockpit.js';
import pfdImage from './da40-art-pfd.js';
import mfdImage from './da40-art-mfd.js';

const artwork = {
  cockpit: {
    label: 'Cockpit',
    alt: 'Hand-drawn DA40 cockpit with standby gauges above the PFD, audio panel, and MFD',
    image: cockpitImage,
    spots: [
      ['lights', 13, 18, 20, 14], ['backupIas', 41, 16, 8, 15],
      ['backupAi', 49, 16, 8, 15], ['backupAlt', 57, 16, 8, 15], ['compass', 67, 19, 7, 13],
      ['pfd', 7, 34, 38, 46], ['audio', 46, 34, 6, 46], ['mfd', 53, 34, 39, 46],
      ['electrical', 12, 82, 12, 13], ['heatAndPump', 59, 82, 6, 12], ['flaps', 80, 82, 10, 13]
    ]
  },
  pfd: {
    label: 'Primary Flight Display',
    alt: 'Hand-drawn PFD with airspeed and altitude tapes, attitude display, vertical speed, and HSI',
    image: pfdImage,
    spots: [
      ['nav', 14, 5, 17, 9], ['gpsInfo', 31, 5, 38, 9], ['com', 69, 5, 18, 9],
      ['leftKnobs', 3, 16, 10, 34], ['rightKnobs', 88, 15, 10, 48],
      ['ias', 23, 23, 9, 38], ['ai', 35, 15, 32, 43],
      ['alt', 69, 23, 8, 38], ['vsi', 77, 27, 6, 31],
      ['hsi', 43, 58, 15, 21], ['cdi', 45, 80, 6, 10],
      ['softkeys', 15, 90, 72, 7], ['fms', 89, 65, 9, 32]
    ]
  },
  mfd: {
    label: 'Multifunction Display',
    alt: 'Hand-drawn MFD with engine indications on the left and navigation map area on the right',
    image: mfdImage,
    spots: [
      ['nav', 14, 4, 17, 10], ['gpsInfo', 31, 4, 38, 10], ['com', 69, 4, 18, 10],
      ['leftKnobs', 3, 16, 10, 34], ['rightKnobs', 88, 15, 10, 48],
      ['mp', 14, 14, 9, 12], ['rpm', 14, 26, 9, 13], ['flow', 14, 39, 9, 7],
      ['cht', 14, 46, 9, 5], ['oilTemp', 14, 51, 9, 5], ['oilPress', 14, 56, 9, 6],
      ['amps', 14, 62, 9, 7], ['volts', 14, 69, 9, 7], ['fuel', 14, 76, 9, 6],
      ['map', 23, 15, 64, 66], ['softkeys', 15, 82, 72, 13], ['fms', 89, 65, 9, 32]
    ]
  }
};

const supplemental = {
  lights: ['Lighting Controls', 'The upper left of the panel groups the lighting controls.'],
  electrical: ['Electrical Switches', 'The lower left of the drawing groups the essential bus, avionics master, alternator, and battery switches.'],
  heatAndPump: ['Fuel Pump and Pitot Heat', 'This part of the panel groups switches for the electric fuel pump and pitot heat.'],
  flaps: ['Flap Selector and Indicators', 'The selector and adjacent lights show the flap control and position indications.'],
  gpsInfo: ['GPS Information Strip', 'The strip at the top of the screen displays GPS navigation information or the active MFD page.'],
  leftKnobs: ['NAV and Heading Controls', 'The controls on the left bezel include NAV tuning and heading selection.'],
  rightKnobs: ['COM, CRS/BARO, and Range Controls', 'The right bezel groups communication tuning, course and barometric settings, and map range controls.'],
  softkeys: ['Softkeys', 'The row of physical keys beneath each screen follows the labels immediately above it. The labels depend on the active page.'],
  fms: ['FMS and Page Controls', 'The lower-right keys and FMS knob provide access to pages and menus.']
};

export function mountDA40Reference(root, instruments, mountSimulator) {
  root.innerHTML = `<h2 id="da40-instrument-title">DA40 Cockpit Instruments</h2>
    <p>Select an area on the original drawings to learn what it does.</p>
    <div class="da40-scenarios" aria-label="Instrument views">
      ${Object.entries(artwork).map(([id, view]) => `<button type="button" class="button secondary" data-reference-view="${id}">${view.label}</button>`).join('')}
      <button type="button" class="button secondary" data-reference-view="live">Live Simulation</button>
    </div>
    <div data-reference-image></div>
    <div class="da40-detail" role="status" data-reference-detail><h3></h3><p></p></div>
    <div data-reference-simulator hidden></div>`;

  const figure = root.querySelector('[data-reference-image]');
  const detail = root.querySelector('[data-reference-detail]');
  const simulator = root.querySelector('[data-reference-simulator]');
  const heading = detail.querySelector('h3');
  const description = detail.querySelector('p');
  const switches = [...root.querySelectorAll('[data-reference-view]')];

  function show(viewId) {
    for (const control of switches) control.setAttribute('aria-pressed', String(control.dataset.referenceView === viewId));
    const live = viewId === 'live';
    figure.hidden = live;
    detail.hidden = live;
    simulator.hidden = !live;
    if (live) {
      if (!simulator.hasChildNodes()) {
        mountSimulator(simulator);
        simulator.querySelector('h2').id = 'da40-simulation-title';
      }
      return;
    }

    const view = artwork[viewId];
    const name = key => artwork[key] ? artwork[key].label : (instruments[key] ?? supplemental[key])[0];
    figure.innerHTML = `<figure class="da40-reference-frame">
      <img src="${view.image}" alt="${view.alt}">
      ${view.spots.map(([key, x, y, width, height]) => `<button type="button" class="da40-reference-spot"
        data-reference-spot="${key}" aria-label="${name(key)}" aria-pressed="false"
        style="left:${x}%;top:${y}%;width:${width}%;height:${height}%"></button>`).join('')}
    </figure>`;
    heading.textContent = view.label;
    description.textContent = viewId === 'cockpit'
      ? 'Select the PFD or MFD for a close-up, or select another area for its function.'
      : 'Select an instrument or control to see its function.';
    const spots = [...figure.querySelectorAll('[data-reference-spot]')];
    for (const spot of spots) spot.addEventListener('click', () => {
      const key = spot.dataset.referenceSpot;
      if (artwork[key]) {
        show(key);
        switches.find(control => control.dataset.referenceView === key).focus();
        return;
      }
      for (const item of spots) item.setAttribute('aria-pressed', String(item === spot));
      [heading.textContent, description.textContent] = instruments[key] ?? supplemental[key];
    });
  }

  for (const control of switches) control.addEventListener('click', () => show(control.dataset.referenceView));
  show('cockpit');
}
