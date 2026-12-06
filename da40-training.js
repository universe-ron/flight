import {mountDA40Instruments} from './da40-instruments.js';

const phak = 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak';

const lesson = {
  focus: '單引擎與 Garmin G1000 儀表判讀',
  reading: [
    ['從主飛行顯示器讀趨勢', '在主飛行顯示器（PFD）上，姿態、空速與高度提供不同線索。姿態描述機身方向，高度及垂直速度提供垂直路徑資訊。單看機頭朝上，無法判斷飛機正在爬升。'],
    ['辨識導航來源', '航道偏差指示器（CDI）可呈現來自不同來源的偏差信息。先確認畫面所標示的導航來源，再解讀偏差。即使指針在中央，也仍要確認它對應的是自己預期的航道。'],
    ['從顯示回推感測來源', '空速和氣壓高度依賴空氣資料，姿態則來自姿態參考系統。交叉檢查時要留意兩個顯示是否共用感測來源，以免把同一套資料當成兩項獨立證據。']
  ],
  reference: ['FAA 飛行員航空知識手冊，第 8 章', phak],
  questions: [
    ['若要確認是否正在爬升，應優先觀察哪一組資訊？', ['機頭是否朝上', '高度趨勢與垂直速度', '地圖比例尺'], 1, '爬升描述垂直路徑。高度變化和垂直速度比單看俯仰更直接。'],
    ['CDI 指針置中，還應確認什麼？', ['顯示器亮度', '地圖是否朝北', '導航來源及所選航道'], 2, '指針只對當前導航來源及航道提供偏差資訊。'],
    ['兩個畫面使用同一空氣資料來源。兩個空速讀值一致代表什麼？', ['兩個畫面顯示相同資料，仍須考慮共同來源是否可靠', '兩套獨立感測器都通過驗證', '可以判定真空速等於地速'], 0, '共用感測來源時，同一故障也可能影響兩個畫面。']
  ]
};

const storageKey = 'flightdeck.da40.v1';
let state = {};
let storageAvailable = true;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) state = saved;
} catch {
  storageAvailable = false;
}

function feedback(question, answer) {
  if (!Number.isInteger(answer) || !question[1][answer]) return '';
  return '<b>' + (answer === question[2] ? '✓ 答對了' : '可以再試一次') + '</b><p>' + question[3] + '</p>';
}

export function renderDA40Training(app) {
  const saved = state;
  const progress = { read: saved?.read === true, answers: {} };
  for (const [i, question] of lesson.questions.entries()) {
    const answer = saved?.answers?.[i];
    if (Number.isInteger(answer) && question[1][answer]) progress.answers[i] = answer;
  }

  app.innerHTML = `<p><a class="text-button" href="#learn">← 返回教材學習</a></p>
    <h1>DA40 訓練機</h1><p>${lesson.focus}</p>
    <section id="da40-lab" class="lesson-card da40-lab" aria-labelledby="da40-instrument-title"></section>
    <article class="lesson-card" aria-labelledby="da40-reading">
      <h2 id="da40-reading">機型閱讀</h2>
      ${lesson.reading.map(([heading, body]) => `<h3>${heading}</h3><p>${body}</p>`).join('')}
      <p><a class="text-button" href="${lesson.reference[1]}">${lesson.reference[0]}</a></p>
      <label><input type="checkbox" id="da40-read" ${progress.read ? 'checked' : ''}> 標記閱讀完成</label>
    </article>
    <h2>理解練習</h2>
    <p id="da40-storage" role="status" class="muted">${storageAvailable ? '閱讀與作答紀錄保存在此瀏覽器。' : '瀏覽器目前無法儲存學習紀錄。'}</p>
    <div class="lesson-grid">${lesson.questions.map((q, i) => `<form class="lesson-card" data-da40-question="${i}">
      <fieldset><legend>${i + 1}. ${q[0]}</legend>
        ${q[1].map((option, value) => `<p><label><input type="radio" name="answer" value="${value}" required ${progress.answers[i] === value ? 'checked' : ''}> ${option}</label></p>`).join('')}
      </fieldset>
      <p><button class="button secondary" type="submit">確認答案</button></p>
      <div class="explanation" role="status">${feedback(q, progress.answers[i])}</div>
    </form>`).join('')}</div>`;

  mountDA40Instruments(app.querySelector('#da40-lab'));

  function save() {
    state = progress;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      storageAvailable = false;
      app.querySelector('#da40-storage').textContent = '瀏覽器目前無法儲存學習紀錄。';
    }
  }

  app.querySelector('#da40-read').addEventListener('change', event => {
    progress.read = event.target.checked;
    save();
  });

  for (const form of app.querySelectorAll('[data-da40-question]')) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const selected = form.querySelector('input:checked');
      if (!selected) return;
      const index = Number(form.dataset.da40Question);
      progress.answers[index] = Number(selected.value);
      form.querySelector('[role="status"]').innerHTML = feedback(lesson.questions[index], progress.answers[index]);
      save();
    });
  }
}
