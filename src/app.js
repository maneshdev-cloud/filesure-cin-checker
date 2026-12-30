import {
  cleanInput,
  compareCins,
  formatComparisonSummary,
  formatPlainEnglishSummary,
  validateAndDecode,
} from './cin.js';
import {
  COMPANY_TYPES,
  GUIDED_EXAMPLES,
  STATE_CODES,
} from './codes.js';

const tabSingle = document.getElementById('tab-single');
const tabCompare = document.getElementById('tab-compare');
const panelSingle = document.getElementById('panel-single');
const panelCompare = document.getElementById('panel-compare');

const inputEl = document.getElementById('cin-input');
const formEl = document.getElementById('cin-form');
const pasteBtn = document.getElementById('paste-btn');
const clearBtn = document.getElementById('clear-btn');
const charCountPill = document.getElementById('char-count-pill');
const examplesList = document.getElementById('examples-list');

const compareForm = document.getElementById('compare-form');
const compareInputA = document.getElementById('compare-input-a');
const compareInputB = document.getElementById('compare-input-b');
const compareSampleDiffBtn = document.getElementById('compare-sample-diff');
const compareSampleSameBtn = document.getElementById('compare-sample-same');
const swapBtn = document.getElementById('swap-btn');
const clearCompareBtn = document.getElementById('clear-compare-btn');

const codeSearchInput = document.getElementById('code-search-input');
const codeExplorerResults = document.getElementById('code-explorer-results');
const resultsRegion = document.getElementById('results-region');

let activeMode = 'single';
let selectedPartKey = null;
let lastSingleResult = null;

const SHORT_SLOT_LABELS = {
  listing: 'Listing',
  industry: 'Industry',
  state: 'State',
  year: 'Year',
  companyType: 'Type',
  regNo: 'Reg. no.',
  llpinPrefix: 'Series prefix',
  llpinSerial: 'Serial number',
};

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

async function copyTextWithFallback(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to hidden textarea selection when Permissions API denies clipboard write
  }

  const textarea = createEl('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  textarea.remove();
  return ok;
}

function makeCopyControls({ summaryText, hashValue }) {
  const copyRow = createEl('div', 'copy-row');
  const statusEl = createEl('span', 'copy-status');
  statusEl.setAttribute('aria-live', 'polite');

  if (summaryText) {
    const copyBtn = createEl(
      'button',
      'btn btn-secondary',
      'Copy plain-English summary'
    );
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', async () => {
      await copyTextWithFallback(summaryText);
      statusEl.textContent = 'Copied summary';
    });
    copyRow.appendChild(copyBtn);
  }

  if (hashValue) {
    const linkBtn = createEl('button', 'btn btn-ghost', 'Copy share link');
    linkBtn.type = 'button';
    linkBtn.title = 'Creates a client-side # link (not sent to servers)';
    linkBtn.addEventListener('click', async () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}${hashValue}`;
      try {
        window.history.replaceState(null, '', hashValue);
      } catch {
        // Ignore if blocked in restricted embeds
      }
      await copyTextWithFallback(shareUrl);
      statusEl.textContent = 'Copied share link';
    });
    copyRow.appendChild(linkBtn);
  }

  copyRow.appendChild(statusEl);
  return copyRow;
}

function setMode(mode) {
  activeMode = mode === 'compare' ? 'compare' : 'single';
  const isSingle = activeMode === 'single';

  tabSingle.classList.toggle('is-active', isSingle);
  tabSingle.setAttribute('aria-selected', String(isSingle));
  tabCompare.classList.toggle('is-active', !isSingle);
  tabCompare.setAttribute('aria-selected', String(!isSingle));

  panelSingle.hidden = !isSingle;
  panelCompare.hidden = isSingle;

  if (isSingle) {
    evaluateAndRenderSingle();
  } else {
    evaluateAndRenderCompare();
  }
}

function updateCharCounter() {
  if (activeMode === 'compare') {
    const lenA = cleanInput(compareInputA.value).cleaned.length;
    const lenB = cleanInput(compareInputB.value).cleaned.length;
    charCountPill.textContent = `A: ${lenA} · B: ${lenB} chars`;
    return;
  }

  const { cleaned } = cleanInput(inputEl.value);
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
      evaluateAndRenderSingle();
      inputEl.focus();
    });
    examplesList.appendChild(btn);
  }
}

function renderEmptyState(isCompare = false) {
  const box = createEl('div', 'empty-state');
  box.appendChild(
    createEl(
      'h3',
      '',
      isCompare
        ? 'Paste two CIN or LLPIN values above to compare every part'
        : 'Paste a CIN or LLPIN to begin. Spaces, hyphens, and lowercase letters are fine.'
    )
  );
  const list = createEl('ul');
  const points = isCompare
    ? [
        'Cleans spaces, hyphens, and lowercase letters on both inputs independently.',
        'Shows which of the 6 CIN segments match identically and highlights differing characters.',
        'Detects format errors or CIN-vs-LLPIN mismatches cleanly.',
      ]
    : [
        'Cleans lowercase letters, extra spaces, hyphens, and typographic dashes automatically while showing what changed.',
        'Separates 21-character company CINs from 7-character LLPINs (such as AAA-1234).',
        'Explains all 6 CIN parts in plain English — or points directly to the broken or missing characters.',
      ];
  for (const text of points) {
    list.appendChild(createEl('li', '', text));
  }
  box.appendChild(list);
  resultsRegion.appendChild(box);
}

function renderInputEcho(result, prefixLabel = '') {
  const echo = createEl('div', 'echo-card');
  const displayNormalized =
    result.status === 'llpin_recognized'
      ? result.llpinFormatted
      : result.cleaned;
  const displayChanged = displayNormalized !== result.raw;

  const rawRow = createEl('div', 'echo-row');
  rawRow.appendChild(
    createEl('span', 'echo-label', `${prefixLabel}Value you pasted:`)
  );
  rawRow.appendChild(createEl('code', 'echo-value', result.raw));
  echo.appendChild(rawRow);

  if (displayChanged) {
    const cleanedRow = createEl('div', 'echo-row');
    cleanedRow.appendChild(
      createEl(
        'span',
        'echo-label',
        `${prefixLabel}Cleaned value used for checking:`
      )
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
        ? 'Visual 6-part anatomy (click any group or card below to highlight)'
        : 'Where the 21-character CIN failed'
    )
  );
  header.appendChild(createEl('span', 'anatomy-hint', '6 parts = 21 characters total'));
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
      renderSingleResults(lastSingleResult);
    });

    strip.appendChild(btn);
  }

  card.appendChild(strip);

  if (selectedPartKey) {
    const activeSlot = result.slots.find((s) => s.key === selectedPartKey);
    if (activeSlot) {
      card.appendChild(
        createEl(
          'div',
          'echo-note',
          `Selected group: ${activeSlot.label} (positions ${activeSlot.positions}) — ${activeSlot.role}.`
        )
      );
    }
  }

  resultsRegion.appendChild(card);
}

function renderLlpinAnatomy(result) {
  if (!result.llpinSlots || result.llpinSlots.length === 0) {
    return;
  }
  const card = createEl('section', 'card anatomy-card');
  card.setAttribute('aria-label', '2-part LLPIN structure');

  const header = createEl('div', 'anatomy-header');
  header.appendChild(createEl('h3', '', '2-part LLPIN structure'));
  header.appendChild(createEl('span', 'anatomy-hint', '3 letters + 4 digits'));
  card.appendChild(header);

  const strip = createEl('div', 'anatomy-strip');
  for (const slot of result.llpinSlots) {
    const box = createEl('div', 'anatomy-slot');
    box.dataset.part = slot.key;
    box.style.cursor = 'default';
    box.appendChild(
      createEl('span', 'slot-meta', `${slot.positions} · ${slot.label}`)
    );
    box.appendChild(createEl('span', 'slot-chars', slot.value));
    box.appendChild(createEl('span', 'echo-note', slot.role));
    strip.appendChild(box);
  }
  card.appendChild(strip);
  resultsRegion.appendChild(card);
}

function renderLengthAlignment(alignment) {
  if (!alignment) {
    return;
  }
  const card = createEl('section', 'card alignment-card');
  card.setAttribute('aria-label', '21-character length alignment preview');

  const header = createEl('div', 'anatomy-header');
  header.appendChild(
    createEl(
      'h3',
      '',
      '21-character alignment guide (see which slot ran short or overflowed)'
    )
  );
  header.appendChild(
    createEl(
      'span',
      'anatomy-hint',
      `${alignment.cleanedLength} found vs ${alignment.expectedLength} expected`
    )
  );
  card.appendChild(header);

  const strip = createEl('div', 'alignment-strip');
  for (const seg of alignment.segments) {
    const segBox = createEl(
      'div',
      `align-segment ${seg.missingCount > 0 ? 'has-gap' : ''}`
    );
    const shortLabel = SHORT_SLOT_LABELS[seg.key] ?? seg.label;
    segBox.appendChild(
      createEl(
        'span',
        'slot-meta',
        `${seg.positions} · ${shortLabel} (${seg.expectedLength})`
      )
    );

    const charsEl = createEl('span', 'align-chars');
    if (seg.actual) {
      charsEl.appendChild(document.createTextNode(seg.actual));
    }
    if (seg.missingCount > 0) {
      charsEl.appendChild(
        createEl('span', 'align-missing', '_'.repeat(seg.missingCount))
      );
    }
    segBox.appendChild(charsEl);
    strip.appendChild(segBox);
  }

  if (alignment.overflow) {
    const overBox = createEl('div', 'align-overflow');
    overBox.appendChild(
      createEl('span', 'slot-meta', `+${alignment.overflow.length} EXTRA`)
    );
    overBox.appendChild(createEl('span', 'align-chars', alignment.overflow));
    strip.appendChild(overBox);
  }

  card.appendChild(strip);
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
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-pressed', String(selectedPartKey === part.key));
    if (selectedPartKey === part.key) {
      card.classList.add('is-selected');
    }

    const toggleSelect = () => {
      selectedPartKey = selectedPartKey === part.key ? null : part.key;
      renderSingleResults(lastSingleResult);
    };
    card.addEventListener('click', toggleSelect);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleSelect();
      }
    });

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
  textWrap.appendChild(createEl('strong', '', 'Format check limit: '));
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

  const hashValue = isCin
    ? `#cin=${encodeURIComponent(result.cleaned)}`
    : `#cin=${encodeURIComponent(result.llpinFormatted)}`;
  top.appendChild(
    makeCopyControls({
      summaryText: formatPlainEnglishSummary(result),
      hashValue,
    })
  );
  verdict.appendChild(top);

  verdict.appendChild(createEl('p', 'verdict-story', result.summaryStory));
  resultsRegion.appendChild(verdict);

  if (isCin) {
    renderAnatomyStrip(result);
    renderPartsGrid(result);
  } else {
    renderLlpinAnatomy(result);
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
  titleWrap.appendChild(createEl('h2', 'verdict-heading', result.error.heading));
  badgeRow.appendChild(titleWrap);
  verdict.appendChild(badgeRow);

  verdict.appendChild(createEl('p', 'verdict-story', result.error.message));

  const actionBox = createEl('div', 'next-step-box');
  actionBox.appendChild(createEl('strong', '', 'What to check next: '));
  actionBox.appendChild(document.createTextNode(result.error.action));
  verdict.appendChild(actionBox);

  if (result.error.suggestionQuestion) {
    verdict.appendChild(
      createEl('div', 'suggestion-box', result.error.suggestionQuestion)
    );
  }

  if (result.secondaryIssues && result.secondaryIssues.length > 0) {
    const secBox = createEl('div', 'secondary-issues-box');
    secBox.appendChild(
      createEl('strong', '', 'Also noticed further along in this input:')
    );
    const ul = createEl('ul');
    for (const item of result.secondaryIssues) {
      ul.appendChild(createEl('li', '', item.message));
    }
    secBox.appendChild(ul);
    verdict.appendChild(secBox);
  }

  resultsRegion.appendChild(verdict);

  if (result.lengthAlignment) {
    renderLengthAlignment(result.lengthAlignment);
  }

  renderAnatomyStrip(result);
}

function renderSingleResults(result) {
  lastSingleResult = result;
  resultsRegion.replaceChildren();

  if (!result || (result.status === 'invalid' && result.error.code === 'empty_input')) {
    renderEmptyState(false);
    return;
  }

  renderInputEcho(result);

  if (result.status === 'invalid') {
    renderInvalid(result);
  } else {
    renderValidOrLlpin(result);
  }
}

function renderHighlightedCode(code, charDiffs, side) {
  const wrap = createEl('div', 'compare-code');
  if (!charDiffs || charDiffs.length === 0) {
    wrap.textContent = code;
    return wrap;
  }
  for (const cd of charDiffs) {
    const ch = side === 'left' ? cd.leftChar : cd.rightChar;
    const span = createEl('span', cd.same ? '' : 'diff-char', ch);
    wrap.appendChild(span);
  }
  return wrap;
}

function renderCompareResults(comparison) {
  resultsRegion.replaceChildren();

  const bothEmpty =
    comparison.left.cleaned.length === 0 && comparison.right.cleaned.length === 0;
  if (bothEmpty) {
    renderEmptyState(true);
    return;
  }

  if (comparison.left.changed || comparison.right.changed) {
    if (comparison.left.changed && comparison.left.cleaned) {
      renderInputEcho(comparison.left, 'Value A — ');
    }
    if (comparison.right.changed && comparison.right.cleaned) {
      renderInputEcho(comparison.right, 'Value B — ');
    }
  }

  const verdictClass =
    comparison.status === 'identical'
      ? 'verdict-valid'
      : comparison.status === 'partial_diff' ||
          comparison.status === 'different_types'
        ? 'verdict-diff'
        : 'verdict-error';
  const verdictIconChar =
    comparison.status === 'identical'
      ? '✓'
      : comparison.status === 'incomplete_or_invalid'
        ? '!'
        : '≠';

  const verdict = createEl('section', `verdict-card ${verdictClass}`);
  const top = createEl('div', 'verdict-top');
  const badgeRow = createEl('div', 'verdict-badge-row');
  const icon = createEl('span', 'verdict-icon', verdictIconChar);
  icon.setAttribute('aria-hidden', 'true');
  badgeRow.appendChild(icon);

  const titleWrap = createEl('div');
  titleWrap.appendChild(
    createEl('div', 'verdict-eyebrow', 'Side-by-side identifier comparison')
  );
  titleWrap.appendChild(
    createEl('h2', 'verdict-heading', comparison.summaryHeading)
  );
  badgeRow.appendChild(titleWrap);
  top.appendChild(badgeRow);

  const hasBothCodes =
    comparison.left.cleaned.length > 0 && comparison.right.cleaned.length > 0;
  if (hasBothCodes) {
    const hashValue = `#a=${encodeURIComponent(
      comparison.left.llpinFormatted || comparison.left.cleaned
    )}&b=${encodeURIComponent(
      comparison.right.llpinFormatted || comparison.right.cleaned
    )}`;
    top.appendChild(
      makeCopyControls({
        summaryText: formatComparisonSummary(comparison),
        hashValue,
      })
    );
  }

  verdict.appendChild(top);
  verdict.appendChild(createEl('p', 'verdict-story', comparison.summaryDetail));
  resultsRegion.appendChild(verdict);

  if (comparison.partDiffs.length > 0) {
    const list = createEl('div', 'compare-list');
    list.setAttribute('aria-label', 'Part-by-part comparison');

    for (const row of comparison.partDiffs) {
      const rowEl = createEl(
        'div',
        `compare-row ${row.matches ? '' : 'is-diff'}`
      );

      const meta = createEl('div');
      meta.appendChild(createEl('div', 'compare-part-label', row.label));
      meta.appendChild(createEl('div', 'compare-part-pos', `Pos ${row.positions}`));
      rowEl.appendChild(meta);

      const cellA = createEl('div', 'compare-cell');
      cellA.appendChild(createEl('span', 'compare-side-label', 'Value A'));
      cellA.appendChild(renderHighlightedCode(row.leftValue, row.charDiffs, 'left'));
      cellA.appendChild(createEl('div', 'compare-meaning', row.leftMeaning));
      rowEl.appendChild(cellA);

      const cellB = createEl('div', 'compare-cell');
      cellB.appendChild(createEl('span', 'compare-side-label', 'Value B'));
      cellB.appendChild(renderHighlightedCode(row.rightValue, row.charDiffs, 'right'));
      cellB.appendChild(createEl('div', 'compare-meaning', row.rightMeaning));
      rowEl.appendChild(cellB);

      const badge = createEl(
        'span',
        `compare-badge ${row.matches ? 'is-match' : 'is-diff'}`,
        row.matches ? '✓ Match' : '≠ Differs'
      );
      rowEl.appendChild(badge);

      list.appendChild(rowEl);
    }

    resultsRegion.appendChild(list);
  }

  renderFormatLimitCallout(comparison.formatLimitNote);
}

function evaluateAndRenderSingle() {
  const raw = inputEl.value;
  clearBtn.hidden = raw.length === 0;
  updateCharCounter();
  const result = validateAndDecode(raw);
  if (result.status === 'invalid' && result.error.partKey) {
    selectedPartKey = result.error.partKey;
  }
  renderSingleResults(result);
}

function evaluateAndRenderCompare() {
  clearCompareBtn.hidden =
    compareInputA.value.length === 0 && compareInputB.value.length === 0;
  updateCharCounter();
  const comparison = compareCins(compareInputA.value, compareInputB.value);
  renderCompareResults(comparison);
}

function renderCodeExplorer(query = '') {
  const q = query.trim().toLowerCase();
  codeExplorerResults.replaceChildren();

  const matches = [];
  for (const [code, info] of Object.entries(STATE_CODES)) {
    if (!q || code.toLowerCase().includes(q) || info.name.toLowerCase().includes(q)) {
      matches.push({ group: 'State/UT', code, name: info.name });
    }
  }
  for (const [code, info] of Object.entries(COMPANY_TYPES)) {
    if (!q || code.toLowerCase().includes(q) || info.name.toLowerCase().includes(q)) {
      matches.push({ group: 'Type', code, name: info.name });
    }
  }

  if (matches.length === 0) {
    codeExplorerResults.appendChild(
      createEl('span', 'echo-note', `No state or company type code matched "${query}".`)
    );
    return;
  }

  const limit = q ? 30 : 12;
  for (const item of matches.slice(0, limit)) {
    const tag = createEl('span', 'code-tag');
    tag.appendChild(createEl('code', '', item.code));
    tag.appendChild(document.createTextNode(`${item.name} (${item.group})`));
    codeExplorerResults.appendChild(tag);
  }

  if (matches.length > limit) {
    codeExplorerResults.appendChild(
      createEl(
        'span',
        'echo-note',
        `Showing ${limit} of ${matches.length} codes — type above to narrow.`
      )
    );
  }
}

function hydrateFromHash() {
  const hash = window.location.hash;
  if (!hash || hash.length <= 1) {
    return;
  }
  const params = new URLSearchParams(hash.slice(1));
  if (params.has('a') || params.has('b')) {
    compareInputA.value = params.get('a') ?? '';
    compareInputB.value = params.get('b') ?? '';
    setMode('compare');
    return;
  }
  if (params.has('cin')) {
    inputEl.value = params.get('cin') ?? '';
    setMode('single');
  }
}

tabSingle.addEventListener('click', () => setMode('single'));
tabCompare.addEventListener('click', () => setMode('compare'));

inputEl.addEventListener('input', () => {
  selectedPartKey = null;
  evaluateAndRenderSingle();
});

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  evaluateAndRenderSingle();
});

pasteBtn.addEventListener('click', async () => {
  try {
    if (!navigator.clipboard?.readText) {
      throw new Error('Clipboard read unavailable');
    }
    const text = await navigator.clipboard.readText();
    if (text) {
      inputEl.value = text;
      selectedPartKey = null;
      evaluateAndRenderSingle();
    }
    inputEl.focus();
  } catch {
    inputEl.focus();
    inputEl.placeholder = 'Press Ctrl+V / Cmd+V here to paste your CIN';
  }
});

clearBtn.addEventListener('click', () => {
  inputEl.value = '';
  selectedPartKey = null;
  evaluateAndRenderSingle();
  inputEl.focus();
});

compareInputA.addEventListener('input', evaluateAndRenderCompare);
compareInputB.addEventListener('input', evaluateAndRenderCompare);
compareForm.addEventListener('submit', (event) => {
  event.preventDefault();
  evaluateAndRenderCompare();
});

compareSampleDiffBtn.addEventListener('click', () => {
  compareInputA.value = 'L17110MH1973PLC019786';
  compareInputB.value = 'U17110MH1973PTC019786';
  evaluateAndRenderCompare();
});

compareSampleSameBtn.addEventListener('click', () => {
  compareInputA.value = '  l17110 mh 1973-plc 019786  ';
  compareInputB.value = 'L17110MH1973PLC019786';
  evaluateAndRenderCompare();
});

swapBtn.addEventListener('click', () => {
  const tmp = compareInputA.value;
  compareInputA.value = compareInputB.value;
  compareInputB.value = tmp;
  evaluateAndRenderCompare();
});

clearCompareBtn.addEventListener('click', () => {
  compareInputA.value = '';
  compareInputB.value = '';
  evaluateAndRenderCompare();
  compareInputA.focus();
});

codeSearchInput.addEventListener('input', () => {
  renderCodeExplorer(codeSearchInput.value);
});

document.addEventListener('keydown', (event) => {
  if (
    event.key === '/' &&
    document.activeElement?.tagName !== 'INPUT' &&
    document.activeElement?.tagName !== 'TEXTAREA'
  ) {
    event.preventDefault();
    if (activeMode === 'single') {
      inputEl.focus();
    } else {
      compareInputA.focus();
    }
  } else if (event.key === 'Escape') {
    if (activeMode === 'single' && inputEl.value) {
      clearBtn.click();
    }
  }
});

window.addEventListener('hashchange', hydrateFromHash);

renderExamples();
renderCodeExplorer();
hydrateFromHash();
if (activeMode === 'single' && !lastSingleResult) {
  evaluateAndRenderSingle();
}
