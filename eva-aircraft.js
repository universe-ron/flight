const phak = 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak';
const afh = 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook';
const fleet = 'https://www.evafta.com/fleet/';

export const aircraftLessons = {
  da20: {
    name: 'Diamond DA20',
    focus: '單引擎基礎與能量管理',
    reading: [
      ['俯仰、空速與飛行路徑', '把空速和高度想成兩種可以互相轉換的能量。拉高機頭可能暫時改變飛行路徑，也會影響空速。用空速、高度趨勢和動力一起判讀，才能知道飛機正在增加、維持或消耗總能量。'],
      ['迎角與失速', '迎角（angle of attack, AOA）是翼弦線與相對氣流的夾角。機翼達到臨界迎角就可能失速。同一架飛機在不同載重與操縱條件下，可以在不同指示空速失速。'],
      ['飛行前的文件閱讀', '機型名稱相同仍可能有不同引擎、儀表和裝備。閱讀飛行員操作手冊（POH）或飛機飛行手冊（AFM）前，先核對適用的型號、序號及補充文件。']
    ],
    reference: ['FAA 飛行員航空知識手冊，第 5、9 章', phak],
    questions: [
      ['同時觀察到空速下降、高度上升。哪個概念最能描述這項變化？', ['速度能量的一部分轉為高度能量', '只要高度增加，總能量一定增加', '空速下降表示高度資料失效'], 0, '速度能量減少、高度能量增加。總能量還受動力和阻力影響。'],
      ['哪項因素直接決定翼面何時失速？', ['場面風速', '是否達到臨界迎角', '是否達到某一固定地速'], 1, '應以臨界迎角理解失速。地速是相對地面的速度。'],
      ['手上有兩份同系列手冊，該先看什麼？', ['頁數最多的版本', '照片與機身塗裝', '型號、適用序號與補充文件'], 2, '先確認文件適用性，才能解讀該架飛機的限制與設備。']
    ]
  },
  da40: {
    name: 'Diamond DA40',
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
  },
  da42: {
    name: 'Diamond DA42',
    focus: '雙引擎、不對稱推力與單發性能',
    reading: [
      ['不對稱推力如何形成偏航', '雙引擎飛機在兩側推力不同時，推力差會產生繞垂直軸的力矩。理解引擎相對於機身中心線的位置，有助於說明為何單發運作增加方向控制的負擔。'],
      ['方向控制與爬升能力', '最小控制速度（VMC）是與特定條件下方向控制有關的概念。單發能否爬升是另一項性能問題，與重量、密度高度及飛機構型等因素有關。'],
      ['比較單發性能圖表的條件', '讀圖時先確認圖表適用的飛機及假設條件，再比對載重、溫度和高度。在超出圖表範圍時，應標記資料不足，並與教官查閱適用文件。']
    ],
    reference: ['FAA Airplane Flying Handbook，第 13 章', afh],
    questions: [
      ['一側推力降低時，哪個概念最能解釋偏航？', ['高度表設定', '左右翼在任何情況下都有相同阻力', '兩側推力差在中心線兩側形成力矩'], 2, '引擎偏離機身中心線，左右推力差因此產生偏航力矩。'],
      ['某一飛行條件具方向控制能力。能否據此判定飛機可以單發爬升？', ['可以，只要仍有一具引擎運轉', '應另查該條件的單發爬升性能', '只要任何速度高於 VMC 就可以'], 1, '方向控制與可用爬升性能分別受不同條件限制。'],
      ['比較兩筆單發爬升資料時，應先核對什麼？', ['構型、重量、環境條件和圖表適用範圍', '圖表線條的顏色', '註冊號的最後一碼'], 0, '條件不同時，直接比較爬升數值容易得出錯誤結論。']
    ]
  }
};

const storageKey = 'flightdeck.eva-aircraft.v1';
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

export function renderAircraftTraining(app, route) {
  const id = route.split('/')[1];
  const lesson = Object.hasOwn(aircraftLessons, id) ? aircraftLessons[id] : null;

  if (!lesson) {
    app.innerHTML = `<h1>長榮訓練機</h1>
      <p>以長榮航空飛行學院在美國加州公開列出的 Diamond 機隊為範圍。學院列出 DA20，以及配有 Garmin G1000 的 DA40 和 DA42。</p>
      <div class="lesson-grid">${Object.entries(aircraftLessons).map(([key, item]) => {
        const progress = state[key];
        const correct = item.questions.filter((q, i) => progress?.answers?.[i] === q[2]).length;
        return `<article class="lesson-card"><h2>${item.name}</h2><p>${item.focus}</p>
          <p>${progress?.read === true ? '已讀' : '未讀'} · 答對 ${correct} / ${item.questions.length} 題</p>
          <a class="button secondary" href="#eva/${key}">學習 ${item.name} →</a></article>`;
      }).join('')}</div>
      <p><a class="text-button" href="${fleet}">查看長榮飛行學院官方機隊</a></p>
      <p class="muted">本站自編地面學習教材。實機操作、性能與程序依該機適用的核准文件及教官指導。</p>`;
    return;
  }

  const saved = state[id];
  const progress = { read: saved?.read === true, answers: {} };
  for (const [i, question] of lesson.questions.entries()) {
    const answer = saved?.answers?.[i];
    if (Number.isInteger(answer) && question[1][answer]) progress.answers[i] = answer;
  }

  app.innerHTML = `<p><a class="text-button" href="#eva">← 返回機型總覽</a></p>
    <h1>${lesson.name}</h1><p>${lesson.focus}</p>
    <article class="lesson-card" aria-labelledby="eva-reading">
      <h2 id="eva-reading">機型閱讀</h2>
      ${lesson.reading.map(([heading, body]) => `<h3>${heading}</h3><p>${body}</p>`).join('')}
      <p><a class="text-button" href="${lesson.reference[1]}">${lesson.reference[0]}</a></p>
      <label><input type="checkbox" id="eva-read" ${progress.read ? 'checked' : ''}> 標記閱讀完成</label>
    </article>
    <h2>理解練習</h2>
    <p id="eva-storage" role="status" class="muted">${storageAvailable ? '閱讀與作答紀錄保存在此瀏覽器。' : '瀏覽器目前無法儲存學習紀錄。'}</p>
    <div class="lesson-grid">${lesson.questions.map((q, i) => `<form class="lesson-card" data-eva-question="${i}">
      <fieldset><legend>${i + 1}. ${q[0]}</legend>
        ${q[1].map((option, value) => `<p><label><input type="radio" name="answer" value="${value}" required ${progress.answers[i] === value ? 'checked' : ''}> ${option}</label></p>`).join('')}
      </fieldset>
      <p><button class="button secondary" type="submit">確認答案</button></p>
      <div class="explanation" role="status">${feedback(q, progress.answers[i])}</div>
    </form>`).join('')}</div>`;

  function save() {
    state[id] = progress;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      storageAvailable = false;
      app.querySelector('#eva-storage').textContent = '瀏覽器目前無法儲存學習紀錄。';
    }
  }

  app.querySelector('#eva-read').addEventListener('change', event => {
    progress.read = event.target.checked;
    save();
  });

  for (const form of app.querySelectorAll('[data-eva-question]')) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const selected = form.querySelector('input:checked');
      if (!selected) return;
      const index = Number(form.dataset.evaQuestion);
      progress.answers[index] = Number(selected.value);
      form.querySelector('[role="status"]').innerHTML = feedback(lesson.questions[index], progress.answers[index]);
      save();
    });
  }
}
