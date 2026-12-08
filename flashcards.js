let decks;
let deckIndex = 0;
let positions = [];

function renderWhiteboard(root) {
  root.querySelector('.flashcard-pagination').insertAdjacentHTML('beforebegin', `<details class="flashcard-whiteboard">
    <summary>手寫白板</summary>
    <div class="whiteboard-home">
      <div class="whiteboard">
        <div class="flashcard-controls whiteboard-tools">
          <div class="whiteboard-drawing-tools">
            <button type="button" class="button secondary" data-undo disabled>復原</button>
            <button type="button" class="button secondary" data-clear disabled>清空</button>
            <label class="whiteboard-touch-option"><input type="checkbox">允許手指書寫</label>
          </div>
          <button type="button" class="button secondary" data-expand>全螢幕</button>
        </div>
        <div class="whiteboard-surface">
          <canvas width="1800" height="1200" aria-hidden="true"></canvas>
          <canvas class="whiteboard-ink" width="1800" height="1200" aria-label="可用滑鼠、手指或觸控筆書寫的白板"></canvas>
        </div>
        <textarea class="whiteboard-notes" aria-label="複習筆記" placeholder="在這裡輸入複習筆記"></textarea>
      </div>
    </div>
    <dialog class="whiteboard-dialog" aria-label="全螢幕手寫白板"></dialog>
  </details>`);
  const section = root.querySelector('.flashcard-whiteboard');
  const home = section.querySelector('.whiteboard-home');
  const board = section.querySelector('.whiteboard');
  const surface = board.querySelector('.whiteboard-surface');
  const canvas = surface.querySelector('.whiteboard-ink');
  const ink = canvas.getContext('2d');
  const paper = surface.querySelector('canvas').getContext('2d');
  const dialog = section.querySelector('dialog');
  const expand = board.querySelector('[data-expand]');
  const undo = board.querySelector('[data-undo]');
  const clear = board.querySelector('[data-clear]');
  const allowTouch = board.querySelector('.whiteboard-touch-option input');
  const strokes = [];
  let pointerId = null;
  let frame = 0;
  let paintedPoints = 0;
  let bounds;
  const updateButtons = () => {
    undo.disabled = clear.disabled = pointerId !== null || strokes.length === 0;
  };
  const point = event => [
    (event.clientX + window.scrollX - bounds.left) * bounds.scaleX,
    (event.clientY + window.scrollY - bounds.top) * bounds.scaleY,
  ];
  for (const layer of [paper, ink]) {
    layer.lineWidth = 6;
    layer.lineCap = 'round';
    layer.lineJoin = 'round';
    layer.strokeStyle = layer.fillStyle = '#172e29';
  }
  const paint = (context, stroke, start = 0) => {
    if (start >= stroke.length) return;
    context.beginPath();
    if (stroke.length > 1) {
      context.moveTo(...stroke[Math.max(0, start - 1)]);
      for (let index = Math.max(1, start); index < stroke.length; index++) {
        context.lineTo(...stroke[index]);
      }
      context.stroke();
    } else {
      context.arc(...stroke[0], context.lineWidth / 2, 0, 2 * Math.PI);
      context.fill();
    }
  };
  const flushStroke = () => {
    frame = 0;
    const stroke = strokes.at(-1);
    paint(ink, stroke, paintedPoints);
    paintedPoints = stroke.length;
  };
  const redraw = () => {
    paper.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(stroke => paint(paper, stroke));
    updateButtons();
  };
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointerId !== null || (event.pointerType === 'touch' && !allowTouch.checked)) return;
    pointerId = event.pointerId;
    canvas.setPointerCapture(pointerId);
    const rect = canvas.getBoundingClientRect();
    bounds = {
      left: rect.left + window.scrollX,
      top: rect.top + window.scrollY,
      scaleX: canvas.width / rect.width,
      scaleY: canvas.height / rect.height,
    };
    const stroke = [point(event)];
    strokes.push(stroke);
    paint(ink, stroke);
    paintedPoints = 1;
    updateButtons();
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointerId) return;
    const stroke = strokes.at(-1);
    const events = event.getCoalescedEvents?.();
    for (const sample of events?.length ? events : [event]) {
      stroke.push(point(sample));
    }
    if (!frame) frame = requestAnimationFrame(flushStroke);
  });
  const endStroke = event => {
    if (event.pointerId !== pointerId) return;
    if (event.type === 'pointerup') {
      const stroke = strokes.at(-1);
      const last = point(event);
      if (last[0] !== stroke.at(-1)[0] || last[1] !== stroke.at(-1)[1]) stroke.push(last);
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    paint(paper, strokes.at(-1));
    ink.clearRect(0, 0, canvas.width, canvas.height);
    pointerId = null;
    updateButtons();
  };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('lostpointercapture', endStroke);
  undo.addEventListener('click', () => {
    strokes.pop();
    redraw();
  });
  clear.addEventListener('click', () => {
    strokes.length = 0;
    redraw();
  });
  expand.addEventListener('click', () => {
    if (dialog.open) {
      dialog.close();
      return;
    }
    dialog.append(board);
    expand.textContent = '結束全螢幕';
    dialog.showModal();
    expand.focus();
  });
  dialog.addEventListener('close', () => {
    home.append(board);
    expand.textContent = '全螢幕';
    expand.focus({ preventScroll: true });
  });
  return () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    const activePointer = pointerId;
    pointerId = null;
    if (activePointer !== null && canvas.hasPointerCapture(activePointer)) {
      canvas.releasePointerCapture(activePointer);
    }
    ink.clearRect(0, 0, canvas.width, canvas.height);
    strokes.length = 0;
    redraw();
    board.querySelector('textarea').value = '';
  };
}

async function unlock(password) {
  const response = await fetch(new URL('./flashcards.enc.json', import.meta.url));
  if (!response.ok) throw new Error('資料載入失敗，請再試一次。');
  const { salt, iv, ciphertext } = await response.json();
  const bytes = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('請透過 HTTPS 網站或 localhost 開啟此頁。');
  const material = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await subtle.deriveKey({
    name: 'PBKDF2', salt: bytes(salt), iterations: 250000, hash: 'SHA-256',
  }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let payload;
  try {
    payload = await subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, key, bytes(ciphertext));
  } catch {
    throw new Error('密碼不正確，請再試一次。');
  }
  return JSON.parse(new TextDecoder().decode(payload));
}

export function renderFlashcards(root) {
  root.innerHTML = `<div class="section-heading"><h1>考試記憶卡</h1></div>
    <section class="panel flashcard-panel"></section>`;
  const panel = root.querySelector('.flashcard-panel');
  if (!decks) {
    panel.innerHTML = `<form class="flashcard-gate">
      <label for="flashcard-password">輸入密碼以開始複習</label>
      <input id="flashcard-password" type="password" autocomplete="current-password" required>
      <button class="button">解鎖</button>
      <p role="status"></p>
    </form>`;
    const form = panel.querySelector('form');
    const input = form.querySelector('input');
    const button = form.querySelector('button');
    const status = form.querySelector('[role="status"]');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled) return;
      if (input.value === 'eva86') {
        status.textContent = '這是舊密碼，已經換新密碼';
        input.select();
        return;
      }
      button.disabled = true;
      status.textContent = '解鎖中…';
      try {
        decks = await unlock(input.value);
        positions = decks.map(() => 0);
        if (panel.isConnected) {
          renderFlashcards(root);
          root.querySelector('select').focus();
        }
      } catch (error) {
        status.textContent = error.message;
        input.select();
      } finally {
        button.disabled = false;
      }
    });
    return;
  }
  panel.innerHTML = `<div class="flashcard-controls">
    <label>選擇牌組 <select></select></label>
    <button class="text-button" data-lock>鎖定</button>
    </div>
    <p class="muted" data-position aria-live="polite"></p>
    <h2 data-question lang="en"></h2>
    <p class="muted" data-prompt lang="en"></p>
    <figure class="flashcard-figure" hidden>
      <button type="button" aria-haspopup="dialog" aria-label="放大原圖"><img alt=""></button>
      <figcaption class="muted">點圖片放大原圖</figcaption>
    </figure>
    <dialog class="flashcard-image-dialog" aria-label="記憶卡原圖">
      <form method="dialog"><button class="button secondary">關閉</button></form>
      <img alt="">
    </dialog>
    <details class="flashcard-answer">
      <summary>顯示答案</summary>
      <div data-english lang="en"></div>
    </details>
    <p class="muted" data-source></p>
    <div class="flashcard-pagination">
      <button class="button secondary" data-step="-1">上一張</button>
      <button class="button" data-step="1">下一張</button>
      <button class="button secondary" type="button" data-random>隨機一題</button>
    </div>
    <section class="flashcard-index" aria-labelledby="flashcard-index-title">
      <h2 id="flashcard-index-title">搜尋與選擇題目</h2>
      <label for="flashcard-search">英文題名</label>
      <input id="flashcard-search" type="search" placeholder="例如 VSI 或 Fuel Injection">
      <p class="muted" data-result-count aria-live="polite"></p>
      <ul></ul>
    </section>`;
  const select = panel.querySelector('select');
  const answer = panel.querySelector('.flashcard-answer');
  const answerLabel = answer.querySelector('summary');
  const english = answer.querySelector('[data-english]');
  const titleHeading = panel.querySelector('[data-question]');
  titleHeading.tabIndex = -1;
  const figure = panel.querySelector('.flashcard-figure');
  const image = figure.querySelector('img');
  const imageDialog = panel.querySelector('.flashcard-image-dialog');
  const enlargedImage = imageDialog.querySelector('img');
  figure.querySelector('button').addEventListener('click', () => {
    enlargedImage.src = image.src;
    enlargedImage.alt = image.alt;
    imageDialog.showModal();
  });
  imageDialog.addEventListener('close', () => enlargedImage.removeAttribute('src'));
  decks.forEach((deck, index) => select.add(new Option(`${deck.name}（${deck.cards.length} 張）`, index)));
  const indexPanel = panel.querySelector('.flashcard-index');
  const search = indexPanel.querySelector('input');
  const list = indexPanel.querySelector('ul');
  let resultButtons = new Map();
  let currentResult;
  const markCurrentResult = () => {
    currentResult?.removeAttribute('aria-current');
    currentResult = resultButtons.get(positions[deckIndex]);
    if (!currentResult) return;
    currentResult.setAttribute('aria-current', 'true');
    const viewport = list.getBoundingClientRect();
    const row = currentResult.getBoundingClientRect();
    if (row.top < viewport.top) list.scrollTop += row.top - viewport.top;
    else if (row.bottom > viewport.bottom) list.scrollTop += row.bottom - viewport.bottom;
  };
  const searchResults = () => {
    const query = search.value.trim().toLowerCase().split(/\s+/);
    const deck = decks[deckIndex];
    const items = [];
    resultButtons = new Map();
    deck.cards.forEach(([title, , page], index) => {
      if (!query.every(word => title.toLowerCase().includes(word))) return;
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.lang = 'en';
      button.textContent = title;
      const reference = document.createElement('small');
      reference.lang = 'zh-Hant';
      reference.textContent = Number.isInteger(page) ? `第 ${page} 頁` : page;
      button.append(reference);
      button.addEventListener('click', () => jumpToCard(index));
      resultButtons.set(index, button);
      item.append(button);
      items.push(item);
    });
    list.replaceChildren(...items);
    list.scrollTop = 0;
    indexPanel.querySelector('[data-result-count]').textContent =
      items.length ? `${items.length} 個項目` : '找不到符合的題目';
    markCurrentResult();
  };
  search.addEventListener('input', searchResults);
  answer.addEventListener('toggle', () => {
    answerLabel.textContent = answer.open ? '收合答案' : '顯示答案';
  });
  const resetWhiteboard = renderWhiteboard(root);
  let displayedDeck;
  let displayedIndex;
  const draw = () => {
    const deck = decks[deckIndex];
    const index = positions[deckIndex];
    if (displayedDeck !== deckIndex || displayedIndex !== index) {
      if (displayedDeck !== undefined) resetWhiteboard();
      displayedDeck = deckIndex;
      displayedIndex = index;
    }
    const [title, text, page, figureId] = deck.cards[index];
    select.value = deckIndex;
    panel.querySelector('[data-position]').textContent = `第 ${index + 1} 張／共 ${deck.cards.length} 張`;
    titleHeading.textContent = title;
    panel.querySelector('[data-prompt]').textContent = title === 'VSI'
      ? 'What does it indicate, and how does it work?'
      : /\b(?:Check|Procedure)\b/i.test(title)
        ? 'Recall the steps and any limits.'
        : 'Recall the key points before revealing the answer.';
    const lines = text.split('\n');
    english.replaceChildren(...lines.map((line, lineIndex) => {
      const row = document.createElement('div');
      const step = line.match(/^\s*(?:\d+[.)]|[①-⑳]|[-·•])\s+/);
      const isHeading = !step && line.length <= 50 && (
        /[:：]$/.test(line) || /\b(?:Causes|Countermeasures|Pump|Valve|Nozzle|Unit)$/.test(line) ||
        /^(?:Pros|Cons)$/.test(line)
      );
      const body = document.createElement(isHeading ? 'strong' : 'span');
      const textStart = step?.[0].length ?? 0;
      const fragments = line.slice(textStart).split(/([−+±-]?\d[\d,.]*(?:\s*[–-]\s*\d[\d,.]*)?\s*(?:RPM|MHz|kHz|inHg|ft\/min|ft|kt|psi|ppm|GPH|NM|°[CF]|°|%)(?!\w))/gi);
      body.append(...fragments.map((fragment, index) => {
        if (index % 2 === 0) return fragment;
        const highlight = document.createElement('strong');
        highlight.textContent = fragment;
        return highlight;
      }));
      row.classList.toggle('flashcard-answer-space', !line.trim());
      row.classList.toggle('flashcard-answer-heading', isHeading);
      if (step) {
        row.classList.add('flashcard-answer-step');
        const marker = document.createElement('span');
        marker.textContent = step[0];
        row.append(marker);
      }
      row.append(body);
      if (lineIndex < lines.length - 1) row.append('\n');
      return row;
    }));
    answer.open = false;
    const artwork = deck.figures?.[figureId];
    figure.hidden = !artwork;
    if (['PFD', 'MFD', 'Knobs and Keys', 'Instrument Panel', 'Audio Panel'].includes(title)) {
      answer.before(figure);
    } else {
      answer.append(figure);
    }
    if (artwork) {
      image.src = artwork.src;
      image.alt = artwork.alt;
    } else {
      image.removeAttribute('src');
      image.alt = '';
    }
    const source = Number.isInteger(page) ? `PDF 第 ${page} 頁` : page;
    panel.querySelector('[data-source]').textContent = `${deck.name} · ${source}`;
    markCurrentResult();
  };
  const jumpToCard = index => {
    positions[deckIndex] = index;
    draw();
    titleHeading.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  panel.querySelector('[data-random]').addEventListener('click', () => {
    const length = decks[deckIndex].cards.length;
    const current = positions[deckIndex];
    const candidate = Math.floor(Math.random() * (length - 1));
    jumpToCard(candidate < current ? candidate : Math.min(candidate + 1, length - 1));
  });
  select.addEventListener('change', () => {
    deckIndex = Number(select.value);
    search.value = '';
    searchResults();
    draw();
  });
  panel.querySelector('[data-lock]').addEventListener('click', () => {
    decks = undefined;
    deckIndex = 0;
    positions = [];
    renderFlashcards(root);
    root.querySelector('input').focus();
  });
  panel.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
    const length = decks[deckIndex].cards.length;
    jumpToCard((positions[deckIndex] + Number(button.dataset.step) + length) % length);
  }));
  draw();
  searchResults();
}
