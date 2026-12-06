import {mountDA40Instruments} from './da40-instruments.js';

const phak = 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak';

const lesson = {
  "focus": "Single-engine flight instruments and G1000 display interpretation",
  "reading": [
    [
      "Reading the Primary Flight Display",
      "Attitude, airspeed, and altitude each tell you something different. Attitude describes how the aircraft is oriented. The altitude trend and vertical speed show whether the flight path is climbing or descending. A nose-up attitude alone does not establish a climb."
    ],
    [
      "Checking the Navigation Source",
      "The course deviation indicator (CDI) can display deviation from different navigation sources. Verify the active source and selected course before interpreting the indication. A centered CDI means the aircraft is on the course associated with the current source and selection."
    ],
    [
      "Cross-Checking Shared Sensors",
      "Indicated airspeed and barometric altitude depend on air data. Attitude comes from the attitude reference system. When two displays agree, check whether they share a sensor. Both displays can show the same error if they use the same faulty data."
    ]
  ],
  "reference": [
    "FAA Pilot’s Handbook of Aeronautical Knowledge, Chapter 8",
    phak
  ],
  "questions": [
    [
      "Which indications best confirm that the aircraft is climbing?",
      [
        "A nose-up attitude",
        "Altitude trend and vertical speed",
        "The navigation map scale"
      ],
      1,
      "A climb describes the vertical flight path. Rising altitude and positive vertical speed indicate a climb more directly than pitch attitude."
    ],
    [
      "The CDI is centered. What else should you verify?",
      [
        "Display brightness",
        "Whether the map is oriented north-up",
        "The active navigation source and selected course"
      ],
      2,
      "The CDI shows deviation only for its current navigation source and selected course."
    ],
    [
      "Two displays share the same air data source and show the same indicated airspeed. What does that tell you?",
      [
        "The displays agree, but the shared source still needs to be considered",
        "Two independent sensors have confirmed the reading",
        "True airspeed equals groundspeed"
      ],
      0,
      "A fault in a shared source can affect both displays."
    ]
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
  return '<b>' + (answer === question[2] ? '✓ Correct' : 'Try again') + '</b><p>' + question[3] + '</p>';
}

export function renderDA40Training(app) {
  const saved = state;
  const progress = { read: saved?.read === true, answers: {} };
  for (const [i, question] of lesson.questions.entries()) {
    const answer = saved?.answers?.[i];
    if (Number.isInteger(answer) && question[1][answer]) progress.answers[i] = answer;
  }

  app.innerHTML = `<p><a class="text-button" href="#learn">← Back to Learning Library</a></p>
    <h1>DA40 Training</h1><p>${lesson.focus}</p>
    <section id="da40-lab" class="lesson-card da40-lab" aria-labelledby="da40-instrument-title"></section>
    <article class="lesson-card" aria-labelledby="da40-reading">
      <h2 id="da40-reading">Aircraft Systems Reading</h2>
      ${lesson.reading.map(([heading, body]) => `<h3>${heading}</h3><p>${body}</p>`).join('')}
      <p><a class="text-button" href="${lesson.reference[1]}">${lesson.reference[0]}</a></p>
      <label><input type="checkbox" id="da40-read" ${progress.read ? 'checked' : ''}> Mark as read</label>
    </article>
    <h2>Knowledge Check</h2>
    <p id="da40-storage" role="status" class="muted">${storageAvailable ? 'Your reading and quiz progress is saved in this browser.' : 'This browser could not save your progress.'}</p>
    <div class="lesson-grid">${lesson.questions.map((q, i) => `<form class="lesson-card" data-da40-question="${i}">
      <fieldset><legend>${i + 1}. ${q[0]}</legend>
        ${q[1].map((option, value) => `<p><label><input type="radio" name="answer" value="${value}" required ${progress.answers[i] === value ? 'checked' : ''}> ${option}</label></p>`).join('')}
      </fieldset>
      <p><button class="button secondary" type="submit">Check Answer</button></p>
      <div class="explanation" role="status">${feedback(q, progress.answers[i])}</div>
    </form>`).join('')}</div>`;

  mountDA40Instruments(app.querySelector('#da40-lab'));

  function save() {
    state = progress;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      storageAvailable = false;
      app.querySelector('#da40-storage').textContent = 'This browser could not save your progress.';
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
