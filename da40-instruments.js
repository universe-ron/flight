const instruments = {
  speed: ['空速 IAS', '顯示指示空速，單位為節（kt）。指示空速反映空速系統量到的壓力差，與地速可能不同。'],
  attitude: ['姿態儀', '地平線將天空與地面分開。俯仰刻度顯示機頭相對於地平線的角度，地平線的傾斜則反映坡度。機頭上仰時，飛機仍可能下降。'],
  altitude: ['高度 ALT', '顯示氣壓高度，單位為英尺（ft）。比對高度隨時間的變化，可交叉檢查垂直速度。'],
  vertical: ['垂直速度 VSI', '顯示高度變化率，單位為英尺／分鐘（ft/min）。正值代表爬升，負值代表下降。'],
  heading: ['航向 HSI', '羅盤刻度顯示機頭所指的磁航向。側風可能使地面航跡與機頭航向不同。'],
  course: ['航道偏差 CDI', '指針顯示偏離選定航道的方向與相對程度。先確認導航來源，再解讀指針位置。此示意以點數表示偏差。']
};

const settings = [
  ['speed', '指示空速', 55, 150, 1],
  ['pitch', '俯仰', -15, 15, 1],
  ['bank', '坡度', -35, 35, 1],
  ['altitude', '氣壓高度', 0, 8000, 100],
  ['vertical', '垂直速度', -1500, 1500, 50],
  ['heading', '磁航向', 0, 359, 1],
  ['course', 'CDI 偏差', -2, 2, 0.5]
];

const scenarios = {
  level: {speed: 105, pitch: 0, bank: 0, altitude: 3000, vertical: 0, heading: 90, course: 0},
  climb: {speed: 85, pitch: 8, bank: 0, altitude: 3500, vertical: 650, heading: 90, course: 0.5},
  turn: {speed: 100, pitch: 2, bank: 25, altitude: 3000, vertical: 0, heading: 135, course: -1},
  descent: {speed: 110, pitch: -4, bank: 0, altitude: 2500, vertical: -500, heading: 90, course: 1}
};

const scenarioNames = {level: '平飛', climb: '爬升', turn: '右轉', descent: '下降'};
const pitchMarks = [-20, -10, -5, 0, 5, 10, 20];
const signed = value => value > 0 ? '+' + value : String(value);

export function mountDA40Instruments(root) {
  const values = {...scenarios.level};
  const instrument = (key, content) =>
    `<button type="button" class="da40-dial da40-dial--${key}" data-dial="${key}" aria-label="${instruments[key][0]}" aria-pressed="false">${content}</button>`;
  const tape = key => `<span class="da40-dial-label">${key === 'speed' ? 'IAS' : 'ALT'}</span>
    <span class="da40-ticks" data-ticks="${key}" aria-hidden="true"></span>
    <span class="da40-value" data-display="${key}"></span>
    <span class="da40-unit">${key === 'speed' ? 'kt' : 'ft'}</span>`;

  root.innerHTML = `<h2 id="da40-instrument-title">互動飛行儀表</h2>
    <p>選擇情境或拖動滑桿，再點選儀表查看讀法與即時數值。</p>
    <div class="da40-scenarios" aria-label="飛行情境">${Object.entries(scenarioNames).map(([key, label]) =>
      `<button type="button" class="button secondary" data-scenario="${key}" aria-pressed="false">${label}</button>`).join('')}</div>
    <div class="da40-panel" aria-label="主飛行顯示器">
      ${instrument('speed', tape('speed'))}
      ${instrument('attitude', `<span class="da40-horizon" aria-hidden="true">
        <span class="da40-ladder">${pitchMarks.map(mark => `<span style="--pitch-mark:${mark}">${mark || ''}</span>`).join('')}</span>
      </span><span class="da40-wings" aria-hidden="true">━●━</span>
      <span class="da40-dial-label">ATT</span><span class="da40-att-value" data-display="attitude"></span>`)}
      ${instrument('altitude', tape('altitude'))}
      ${instrument('vertical', `<span class="da40-dial-label">VSI</span><span class="da40-vsi-track" aria-hidden="true"><span></span></span>
        <span class="da40-value" data-display="vertical"></span><span class="da40-unit">ft/min</span>`)}
      ${instrument('heading', `<span class="da40-dial-label">HDG</span><span class="da40-compass" data-ticks="heading" aria-hidden="true"></span>
        <span class="da40-value" data-display="heading"></span>`)}
      ${instrument('course', `<span class="da40-dial-label">CDI · GPS</span>
        <span class="da40-cdi-track" aria-hidden="true">○ · ○ · ◇ · ○ · ○<span></span></span>
        <span class="da40-value" data-display="course"></span>`)}
    </div>
    <div class="da40-detail" aria-live="polite"><h3></h3><p></p></div>
    <div class="da40-controls">${settings.map(([key, label, min, max, step]) =>
      `<label>${label} <output data-output="${key}"></output><input type="range" data-setting="${key}"
        min="${min}" max="${max}" step="${step}" value="${values[key]}"></label>`).join('')}</div>
    <p class="muted">儀表為地面學習示意。各滑桿獨立調整，情境提供一組示例讀數。</p>`;

  let activeDial = 'attitude';
  const dials = [...root.querySelectorAll('[data-dial]')];
  const scenarioButtons = [...root.querySelectorAll('[data-scenario]')];
  const sliders = [...root.querySelectorAll('[data-setting]')];
  const outputs = Object.fromEntries([...root.querySelectorAll('[data-output]')].map(element => [element.dataset.output, element]));
  const displays = Object.fromEntries([...root.querySelectorAll('[data-display]')].map(element => [element.dataset.display, element]));
  const ticks = Object.fromEntries([...root.querySelectorAll('[data-ticks]')].map(element => [element.dataset.ticks, element]));
  const panel = root.querySelector('.da40-panel');
  const detail = root.querySelector('.da40-detail');
  const title = detail.querySelector('h3');
  const description = detail.querySelector('p');

  function selectDial(key) {
    activeDial = key;
    dials.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.dial === key)));
    title.textContent = instruments[key][0];
    description.textContent = instruments[key][1];
  }

  function update() {
    const {speed, pitch, bank, altitude, vertical, heading, course} = values;
    panel.style.setProperty('--pitch-offset', pitch * 2.1 + 'px');
    panel.style.setProperty('--bank-rotation', -bank + 'deg');
    panel.style.setProperty('--vsi-position', (50 - vertical / 30) + '%');
    panel.style.setProperty('--cdi-position', (50 + course * 20) + '%');
    const headingText = angle => String((angle + 360) % 360).padStart(3, '0') + '°';
    const readings = {speed: speed + ' kt', attitude: '俯仰 ' + signed(pitch) + '° · 坡度 ' + signed(bank) + '°',
      altitude: altitude + ' ft', vertical: signed(vertical) + ' ft/min', heading: headingText(heading), course: signed(course) + ' 點'};
    for (const [key, element] of Object.entries(displays)) element.textContent = readings[key];
    for (const button of dials) {
      const key = button.dataset.dial;
      button.setAttribute('aria-label', instruments[key][0] + '，' + readings[key]);
    }
    for (const [key, element] of Object.entries(outputs)) {
      element.textContent = key === 'pitch' || key === 'bank' ? signed(values[key]) + '°' : readings[key];
    }
    for (const [key, step] of [['speed', 10], ['altitude', 100]]) {
      const value = values[key];
      const top = Math.floor(value / step) * step + step * 2;
      ticks[key].replaceChildren(...Array.from({length: 5}, (_, i) => {
        const mark = document.createElement('span');
        const number = top - i * step;
        mark.textContent = number;
        mark.style.top = (50 + (value - number) / step * 18) + '%';
        return mark;
      }));
    }
    ticks.heading.textContent = [heading - 30, heading - 15, heading + 15, heading + 30].map(headingText).join(' · ');
  }

  dials.forEach(button => button.addEventListener('click', () => selectDial(button.dataset.dial)));
  scenarioButtons.forEach(button => button.addEventListener('click', () => {
    Object.assign(values, scenarios[button.dataset.scenario]);
    sliders.forEach(slider => { slider.value = values[slider.dataset.setting]; });
    scenarioButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    update();
  }));
  sliders.forEach(slider => slider.addEventListener('input', () => {
    values[slider.dataset.setting] = slider.valueAsNumber;
    scenarioButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    update();
  }));

  selectDial(activeDial);
  scenarioButtons[0].click();
}
