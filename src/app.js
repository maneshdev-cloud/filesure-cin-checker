import {
  cleanInput,
  formatPlainEnglishSummary,
  validateAndDecode,
} from './cin.js';
import { GUIDED_EXAMPLES } from './codes.js';

const inputEl = document.getElementById('cin-input');
const formEl = document.getElementById('cin-form');
const clearBtn = document.getElementById('clear-btn');
const charCountPill = document.getElementById('char-count-pill');
const examplesList = document.getElementById('examples-list');
const resultsRegion = document.getElementById('results-region');

let selectedPartKey = null;
let lastResult = null;

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (text !== undefined) {
    el.textContent = text;
  }
  return el;
}

function updateCharCounter(raw) {
  const { cleaned } = cleanInput(raw);
  const count = cleaned.length;
  if (count === 0) {
    charCountPill.textContent = '0 characters';
    return;
  }
  if (/^[A-Z]{3}\d{4}$/.test(cleaned)) {
    charCountPill.textContent = '7 chars (LLPIN format)';
    return;
  }
  charCountPill.textContent = `${count} / 21 characters`;
}

function renderExamples() {
  examplesList.replaceChildren();
  for (const example of GUIDED_EXAMPLES) {
    const btn = createEl('button', 'example-chip', example.label);
    btn.type = 'button';
    btn.title = `${example.value} — ${example.hint}`;
    btn.addEventListener('click', () => {
      inputEl.value = example.value;
      selectedPartKey = null;
      evaluateAndRender();
      inputEl.focus();
    });
    examplesList.appendChild(btn);
  }
}

function renderEmptyState() {
  const box = createEl('div', 'empty-state');
  box.appendChild(
    createEl('h3', '', 'Paste a CIN above or pick one of the examples to begin')
  );
  const list = createEl('ul');
  const points = [
    'Cleans lowercase letters, extra spaces, and hyphens automatically while showing what changed.',
    'Separates 21-character company CINs from 7-character LLPINs (such as AAA-1234).',
    'Explains all 6 CIN parts in plain English — or points directly to the broken character.',
  ];
  for (const text of points) {
    list.appendChild(createEl('li', '', text));
  }
  box.appendChild(list);
  resultsRegion.appendChild(box);
}

function renderInputEcho(result) {
  const echo = createEl('div', 'echo-card');
  const displayNormalized =
    result.status === 'llpin_recognized'
      ? result.llpinFormatted
      : result.cleaned;
  const displayChanged = displayNormalized !== result.raw;

  const rawRow = createEl('div', 'echo-row');
  rawRow.appendChild(createEl('span', 'echo-label', 'Value you pasted:'));
  rawRow.appendChild(createEl('code', 'echo-value', result.raw));
  echo.appendChild(rawRow);

  if (displayChanged) {
    const cleanedRow = createEl('div', 'echo-row');
    cleanedRow.appendChild(
      createEl('span', 'echo-label', 'Cleaned value used for checking:')
    );
    cleanedRow.appendChild(createEl('code', 'echo-value', displayNormalized));
    echo.appendChild(cleanedRow);
    echo.appendChild(
      createEl(
        'div',
        'echo-note',
        'Leading/trailing spaces, inner spaces, hyphens, or lowercase letters were normalized for checking without altering numbers or letters.'
      )
    );
  } else {
    echo.appendChild(
      createEl(
        'div',
        'echo-note',
        'Checked exactly as typed (no formatting cleanup was needed).'
      )
    );
  }

  resultsRegion.appendChild(echo);
}

const SHORT_SLOT_LABELS = {
  listing: 'Listing',
  industry: 'Industry',
  state: 'State',
  year: 'Year',
  companyType: 'Type',
  regNo: 'Reg. no.',
};

function renderAnatomyStrip(result) {
  if (!result.slots || result.slots.length === 0) {
    return;
  }

  const card = createEl('section', 'card anatomy-card');
  card.setAttribute('aria-label', 'Interactive 6-part CIN anatomy');

  const header = createEl('div', 'anatomy-header');
  header.appendChild(
    createEl(
      'h3',
      '',
      result.status === 'valid_cin'
        ? 'Visual 6-part anatomy (click any group to highlight)'
        : 'Where the 21-character CIN failed'
    )
  );
  header.appendChild(
    createEl(
      'span',
      'anatomy-hint',
      '6 parts = 21 characters total'
    )
  );
  card.appendChild(header);

  const strip = createEl('div', 'anatomy-strip');
  for (const slot of result.slots) {
    const btn = createEl('button', 'anatomy-slot');
    btn.type = 'button';
    btn.dataset.part = slot.key;
    if (slot.isError) {
      btn.classList.add('is-error');
    }
    if (selectedPartKey === slot.key) {
      btn.classList.add('is-selected');
    }
    btn.setAttribute('aria-pressed', String(selectedPartKey === slot.key));
    btn.title = `${slot.label} (characters ${slot.positions})`;

    const shortLabel = SHORT_SLOT_LABELS[slot.key] ?? slot.label;
    btn.appendChild(
      createEl('span', 'slot-meta', `${slot.positions} · ${shortLabel}`)
    );

    const charsEl = createEl('span', 'slot-chars');
    for (const chObj of slot.chars) {
      const charSpan = createEl('span', 'slot-char', chObj.char);
      if (chObj.isErrorChar) {
        charSpan.classList.add('is-error-char');
      }
      charsEl.appendChild(charSpan);
    }
    btn.appendChild(charsEl);

    btn.addEventListener('click', () => {
      selectedPartKey = selectedPartKey === slot.key ? null : slot.key;
      renderResults(lastResult);
    });

    strip.appendChild(btn);
  }

  card.appendChild(strip);

  if (selectedPartKey) {
    const activeSlot = result.slots.find((s) => s.key === selectedPartKey);
    if (activeSlot) {
      const detail = createEl(
        'div',
        'echo-note',
        `Selected group: ${activeSlot.label} (positions ${activeSlot.positions}) — ${activeSlot.role}.`
      );
      card.appendChild(detail);
    }
  }

  resultsRegion.appendChild(card);
}

function renderPartsGrid(result) {
  if (!result.parts || result.parts.length === 0) {
    return;
  }

  const grid = createEl('div', 'parts-grid');
  grid.setAttribute('aria-label', 'Decoded CIN parts');

  for (const part of result.parts) {
    const card = createEl('article', 'part-card');
    card.dataset.part = part.key;
    if (selectedPartKey === part.key) {
      card.classList.add('is-selected');
    }

    const top = createEl('div', 'part-card-top');
    top.appendChild(createEl('span', 'part-title', part.label));
    top.appendChild(createEl('span', 'part-pos', `Pos ${part.positions}`));
    card.appendChild(top);

    card.appendChild(createEl('div', 'part-value', part.value));
    card.appendChild(createEl('div', 'part-meaning', part.meaning));
    if (part.note) {
      card.appendChild(createEl('div', 'part-note', part.note));
    }

    grid.appendChild(card);
  }

  resultsRegion.appendChild(grid);
}

function renderFormatLimitCallout(note) {
  const box = createEl('div', 'limit-callout');
  box.setAttribute('role', 'note');
  const icon = createEl('span', '', '⚠');
  icon.setAttribute('aria-hidden', 'true');
  const textWrap = createEl('div');
  const strong = createEl('strong', '', 'Format check limit: ');
  textWrap.appendChild(strong);
  textWrap.appendChild(document.createTextNode(note));
  box.appendChild(icon);
  box.appendChild(textWrap);
  resultsRegion.appendChild(box);
}

function renderValidOrLlpin(result) {
  const isCin = result.status === 'valid_cin';
  const verdict = createEl(
    'section',
    `verdict-card ${isCin ? 'verdict-valid' : 'verdict-llpin'}`
  );

  const top = createEl('div', 'verdict-top');
  const badgeRow = createEl('div', 'verdict-badge-row');
  const icon = createEl('span', 'verdict-icon', isCin ? '✓' : 'i');
  icon.setAttribute('aria-hidden', 'true');
  badgeRow.appendChild(icon);

  const titleWrap = createEl('div');
  titleWrap.appendChild(
    createEl(
      'div',
      'verdict-eyebrow',
      isCin ? 'Valid 21-character company CIN' : '7-character LLPIN recognized'
    )
  );
  titleWrap.appendChild(
    createEl(
      'h2',
      'verdict-heading',
      isCin
        ? result.cleaned
        : `${result.llpinFormatted} — Limited Liability Partnership`
    )
  );
  badgeRow.appendChild(titleWrap);
  top.appendChild(badgeRow);

  const copyRow = createEl('div', 'copy-row');
  const copyBtn = createEl(
    'button',
    'btn btn-secondary',
    'Copy plain-English summary'
  );
  copyBtn.type = 'button';
  const copyStatus = createEl('span', 'copy-status');
  copyStatus.setAttribute('aria-live', 'polite');

  copyBtn.addEventListener('click', async () => {
    const summaryText = formatPlainEnglishSummary(result);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      copyStatus.textContent = 'Copied summary';
    } catch {
      const textarea = createEl('textarea');
      textarea.value = summaryText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      copyStatus.textContent = 'Copied summary';
    }
  });

  copyRow.appendChild(copyBtn);
  copyRow.appendChild(copyStatus);
  top.appendChild(copyRow);
  verdict.appendChild(top);

  verdict.appendChild(createEl('p', 'verdict-story', result.summaryStory));
  resultsRegion.appendChild(verdict);

  if (isCin) {
    renderAnatomyStrip(result);
    renderPartsGrid(result);
  }

  renderFormatLimitCallout(result.formatLimitNote);
}

function renderInvalid(result) {
  const verdict = createEl('section', 'verdict-card verdict-error');

  const badgeRow = createEl('div', 'verdict-badge-row');
  const icon = createEl('span', 'verdict-icon', '!');
  icon.setAttribute('aria-hidden', 'true');
  badgeRow.appendChild(icon);

  const titleWrap = createEl('div');
  titleWrap.appendChild(createEl('div', 'verdict-eyebrow', 'Format check failed'));
  titleWrap.appendChild(
    createEl('h2', 'verdict-heading', result.error.heading)
  );
  badgeRow.appendChild(titleWrap);
  verdict.appendChild(badgeRow);

  verdict.appendChild(createEl('p', 'verdict-story', result.error.message));

  const actionBox = createEl('div', 'next-step-box');
  actionBox.appendChild(createEl('strong', '', 'What to check next: '));
  actionBox.appendChild(document.createTextNode(result.error.action));
  verdict.appendChild(actionBox);

  resultsRegion.appendChild(verdict);

  renderAnatomyStrip(result);
}

function renderResults(result) {
  lastResult = result;
  resultsRegion.replaceChildren();

  if (!result || (result.status === 'invalid' && result.error.code === 'empty_input')) {
    renderEmptyState();
    return;
  }

  renderInputEcho(result);

  if (result.status === 'invalid') {
    renderInvalid(result);
  } else {
    renderValidOrLlpin(result);
  }
}

function evaluateAndRender() {
  const raw = inputEl.value;
  clearBtn.hidden = raw.length === 0;
  updateCharCounter(raw);
  const result = validateAndDecode(raw);
  if (result.status === 'invalid' && result.error.partKey) {
    selectedPartKey = result.error.partKey;
  }
  renderResults(result);
}

inputEl.addEventListener('input', () => {
  selectedPartKey = null;
  evaluateAndRender();
});

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  evaluateAndRender();
});

clearBtn.addEventListener('click', () => {
  inputEl.value = '';
  selectedPartKey = null;
  evaluateAndRender();
  inputEl.focus();
});

renderExamples();
evaluateAndRender();
