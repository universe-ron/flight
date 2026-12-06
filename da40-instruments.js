const instruments = {
  ias: ['指示空速', '左側空速帶顯示 IAS，單位為節。可與上方備用空速表交叉檢查。'],
  ai: ['主姿態儀', '藍色是天空，棕色是地面。固定的飛機符號與地平線之間的角度顯示俯仰與坡度。'],
  alt: ['氣壓高度', '高度帶位於地平線右側，顯示英尺。高度帶下方顯示氣壓設定。'],
  vsi: ['垂直速度', '高度帶右邊的指標顯示每分鐘爬升或下降多少英尺。'],
  hsi: ['航向與航道 HSI', '圓形羅盤在 PFD 下方。頂端對準目前磁航向，洋紅色箭頭顯示選定的 GPS 航道。'],
  cdi: ['航道偏差 CDI', '羅盤中間的洋紅色偏差線相對航道箭頭左右移動。畫面標示 GPS，表示本練習使用 GPS 航道作為參考。'],
  backupIas: ['備用空速表 ASI', '上方圓形儀表以指針顯示指示空速。'],
  backupAi: ['備用姿態儀 AI', '上方圓形地平線提供俯仰與坡度的交叉檢查。'],
  backupAlt: ['備用高度表 ALT', '長針讀取百位英尺，短針讀取千位英尺。'],
  compass: ['磁羅盤', '座艙上方最右側的小型羅盤顯示磁航向。'],
  nav: ['NAV 頻率', '顯示導航接收機頻率。確認 CDI 的導航來源後，再解讀航道偏差。'],
  com: ['COM 頻率', '顯示通訊接收機的使用中及待用頻率。'],
  audio: ['音訊面板', '位於 PFD 與 MFD 之間，用來選擇要使用或監聽的通訊與導航音訊。'],
  map: ['MFD 導航地圖', 'MFD 右側顯示導航地圖。此練習使用示意航線，機位符號會隨航向旋轉。'],
  mp: ['進氣歧管壓力', 'MAN IN 以英吋汞柱顯示歧管壓力，可與 RPM 一起閱讀。'],
  rpm: ['引擎轉速', 'RPM 顯示每分鐘轉數，與歧管壓力是不同的引擎讀數。'],
  flow: ['燃油流量', '以加侖／小時顯示消耗速率。'],
  cht: ['汽缸頭溫度', '用來觀察汽缸頭的熱狀態。'],
  oilTemp: ['機油溫度', '顯示潤滑油溫度，可與機油壓力交叉檢查。'],
  oilPress: ['機油壓力', '顯示引擎潤滑系統的油壓。'],
  amps: ['電流', '顯示電氣系統的電流，單位為安培。'],
  volts: ['電壓', '顯示電氣系統的電壓，單位為伏特。'],
  fuel: ['剩餘燃油', '分開顯示左右油箱的油量，單位為加侖。']
};
const controls = [
  ['ias', '指示空速', 55, 150, 1, 'kt'], ['pitch', '俯仰', -15, 15, 1, '°'],
  ['bank', '坡度', -35, 35, 1, '°'], ['alt', '高度', 0, 8000, 100, 'ft'],
  ['vsi', '垂直速度', -1500, 1500, 50, 'ft/min'], ['hsi', '磁航向', 0, 359, 1, '°'],
  ['cdi', '航道偏差', -2, 2, 0.5, '點'],
  ['mp', '歧管壓力', 10, 30, .5, 'inHg'], ['rpm', '引擎轉速', 1000, 2700, 50, 'RPM']
];
const presets = {
  level: ['平飛', 105, 0, 0, 3000, 0, 90, 0, 23, 2300],
  climb: ['爬升', 85, 8, 0, 3500, 650, 90, .5, 26, 2500],
  turn: ['右轉', 100, 2, 25, 3000, 0, 135, -1, 23, 2300],
  descent: ['下降', 110, -4, 0, 2500, -500, 90, 1, 17, 2200]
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
  root.innerHTML = `<h2 id="da40-instrument-title">DA40 座艙儀表</h2>
    <p>點選儀表查看讀法，切換情境或調整滑桿觀察變化。</p>
    <div class="da40-scenarios">${Object.entries(presets).map(([key, [name]]) =>
      `<button type="button" class="button secondary" data-scenario="${key}" aria-pressed="false">${name}</button>`).join('')}</div>
    <div class="da40-panel">
      <div class="da40-standby" aria-label="備用飛行儀表">
        ${dial('backupIas', '<i class="da40-needle"></i><small>ASI</small>' + output('ias'))}
        ${dial('backupAi', '<span class="da40-horizon" aria-hidden="true"></span><span class="da40-wings">━●━</span><small>AI</small>')}
        ${dial('backupAlt', '<i class="da40-needle"></i><i class="da40-needle short"></i><small>ALT</small>' + output('alt'))}
        ${dial('compass', '<small>磁羅盤</small>' + output('hsi'))}
      </div>
      <div class="da40-displays">
        <section class="da40-bezel" aria-label="左側主飛行顯示器">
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
        <section class="da40-bezel" aria-label="右側多功能顯示器">
          ${radio('MFD')}
          <div class="da40-mfd">
            <div class="da40-engine" aria-label="引擎與電氣讀數">
              ${engine.map(([key, name, value]) => dial(key, `<span>${name}</span>${key === "mp" || key === "rpm" ? `<i aria-hidden="true"></i>${output(key)}` : `<b>${value}</b>`}`)).join('')}
            </div>
            ${dial('map', '<span>MAP · NAVIGATION MAP</span><i class="da40-map-route"></i><i class="da40-map-plane">▲</i><small>示意地圖</small>')}
          </div>
          ${softkeys(['ENGINE', 'MAP', 'DCLTR', 'CHKLIST'])}
        </section>
      </div>
    </div>
    <div class="da40-detail" aria-live="polite"><h3></h3><p></p></div>
    <div class="da40-controls">${controls.map(([key, label, min, max, step]) =>
      `<label>${label}<output data-control-output="${key}"></output><input type="range" data-control="${key}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
    <p class="muted">地面學習示意。滑桿各自調整，地圖、頻率與其餘引擎數值使用範例資料。</p>`;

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
      pitch: pitch * 1.25 + '%', bank: -bank + 'deg', heading: -hsi + 'deg', course: 90 - hsi + 'deg',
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
