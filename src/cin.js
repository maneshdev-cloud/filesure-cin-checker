import {
  COMPANY_TYPES,
  FORMAT_LIMIT_NOTE,
  LISTING_STATUS,
  MIN_INCORPORATION_YEAR,
  PART_DEFINITIONS,
  STATE_CODES,
} from './codes.js';

const LABEL_WORDS = new Set([
  'CIN',
  'LLPIN',
  'LLP',
  'COMPANY',
  'CORPORATE',
  'IDENTITY',
  'NUMBER',
  'NO',
  'ID',
  'CODE',
  'IS',
  'THE',
  'FOR',
  'OF',
  'REG',
  'REGISTRATION',
]);

function isLetter(ch) {
  return ch >= 'A' && ch <= 'Z';
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

function lookalikeHint(expected, foundChar) {
  if (expected === 'digit' && foundChar === 'O') {
    return 'Check the source document because O and zero can look similar.';
  }
  if (expected === 'digit' && (foundChar === 'I' || foundChar === 'L')) {
    return 'Check the source document because I, L, and 1 can look similar.';
  }
  if (expected === 'letter' && foundChar === '0') {
    return 'Check the source document because zero and the letter O can look similar.';
  }
  if (expected === 'letter' && foundChar === '1') {
    return 'Check the source document because 1 and the letter I or L can look similar.';
  }
  return '';
}

const CONFUSABLE_LETTERS = {
  B: ['P', 'R', 'D'],
  C: ['G', 'O'],
  D: ['O', 'B', 'P'],
  E: ['F'],
  F: ['E', 'P'],
  G: ['C', 'O', 'Q'],
  H: ['M', 'N'],
  I: ['L', 'J', 'T'],
  J: ['I', 'L'],
  K: ['X', 'R'],
  L: ['I', 'J'],
  M: ['N', 'H', 'W'],
  N: ['M', 'H'],
  O: ['C', 'D', 'G', 'Q'],
  P: ['B', 'R', 'F'],
  Q: ['O', 'G'],
  R: ['B', 'P', 'K'],
  S: ['Z'],
  U: ['V'],
  V: ['U', 'W', 'Y'],
  W: ['V', 'M'],
  Z: ['S'],
};

function singleCharDifferenceIndex(a, b) {
  if (a.length !== b.length) return -1;
  let diffIdx = -1;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) {
      if (diffIdx !== -1) return -1;
      diffIdx = i;
    }
  }
  return diffIdx;
}

/**
 * Returns unambiguous distance-1 suggestions formatted strictly as a verification question.
 * When >2 raw Hamming-1 candidates exist, narrows via OCR/visual letter confusables
 * rather than guessing blindly.
 */
function findCloseCodeMatches(code, table) {
  const hammingMatches = [];
  const confusableMatches = [];

  for (const [candidate, info] of Object.entries(table)) {
    const diffIdx = singleCharDifferenceIndex(code, candidate);
    if (diffIdx === -1) continue;
    const entry = { code: candidate, name: info.name };
    hammingMatches.push(entry);

    const expectedNeighbors = CONFUSABLE_LETTERS[code[diffIdx]] ?? [];
    if (expectedNeighbors.includes(candidate[diffIdx])) {
      confusableMatches.push(entry);
    }
  }

  if (confusableMatches.length >= 1 && confusableMatches.length <= 2) {
    return confusableMatches;
  }
  // On 2-letter state codes, avoid blind single-letter guesses like "ZZ" -> "MZ"
  // unless characters are visually confusable. On 3-letter type codes, a unique
  // distance-1 match (e.g. "PLG" -> "PLC", "PVC" -> "PTC") is specific enough to ask.
  if (code.length >= 3 && hammingMatches.length === 1) {
    return hammingMatches;
  }
  return [];
}

function formatSuggestionQuestion(badCode, matches) {
  if (!matches || matches.length === 0) {
    return '';
  }
  const formatted = matches.map((m) => `${m.code} (${m.name})`).join(' or ');
  return `Suggestion only (unconfirmed): could "${badCode}" be a mistyped ${formatted}? Verify against the source document — never auto-applied.`;
}

function detectExtraWords(normalizedUpper, cleaned) {
  if (/[^A-Z0-9\s-]/.test(normalizedUpper)) {
    return true;
  }

  const tokens = normalizedUpper.split(/\s+/).filter(Boolean);
  if (tokens.length <= 1) {
    return false;
  }

  if (tokens.some((token) => LABEL_WORDS.has(token))) {
    return true;
  }

  const hasFullStandaloneCin = tokens.some(
    (token) => token.replace(/-/g, '').length === 21
  );
  if (hasFullStandaloneCin && cleaned.length > 21) {
    return true;
  }

  const hasFullStandaloneLlpin = tokens.some((token) =>
    /^[A-Z]{3}\d{4}$/.test(token.replace(/-/g, ''))
  );
  if (hasFullStandaloneLlpin && cleaned.length > 7) {
    return true;
  }

  const adjacentLlpin = tokens.some((token, idx) => {
    if (idx === tokens.length - 1) return false;
    const pair = (token + tokens[idx + 1]).replace(/-/g, '');
    return /^[A-Z]{3}\d{4}$/.test(pair) && cleaned.length > 7;
  });
  if (adjacentLlpin) {
    return true;
  }

  if (!/\d/.test(cleaned) && tokens.some((token) => /^[A-Z]{4,}$/.test(token))) {
    return true;
  }

  return false;
}

/**
 * Normalizes user-pasted text for CIN/LLPIN validation without mutating internal meaning.
 */
export function cleanInput(raw) {
  const original = typeof raw === 'string' ? raw : '';
  const trimmed = original.trim();
  const normalizedUpper = trimmed
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .toUpperCase();
  const cleaned = normalizedUpper.replace(/[\s-]+/g, '');
  const hasDisallowedChars = /[^A-Z0-9\s-]/.test(normalizedUpper);
  const hasExtraWords = detectExtraWords(normalizedUpper, cleaned);
  const changed = cleaned !== original;

  return {
    raw: original,
    cleaned,
    changed,
    hasDisallowedChars,
    hasExtraWords,
  };
}

function makeBadCharError(idx, ch, expected, partKey, segmentName) {
  const pos1 = idx + 1;
  const article = expected === 'letter' ? 'a letter' : 'a digit';
  const foundKind = isLetter(ch) ? `the letter ${ch}` : `the digit ${ch}`;
  const hint = lookalikeHint(expected, ch);
  const actionBase = hint
    ? `Compare character ${pos1} (${segmentName}) against the original incorporation certificate or PDF and fix the lookalike character.`
    : `Check character ${pos1} in the ${segmentName} on the source document and replace ${foundKind} with ${article}.`;
  return {
    code: 'bad_character',
    heading: `Wrong character type at position ${pos1}`,
    message: `Character ${pos1} should be ${article} in the ${segmentName}, but the page found ${foundKind}.${hint ? ` ${hint}` : ''}`,
    action: actionBase,
    suggestionQuestion: '',
    partKey,
    highlightPositions: [idx],
  };
}

function findFirstBadChar(cleaned, start, end, expected) {
  for (let idx = start; idx < end; idx += 1) {
    const ch = cleaned[idx];
    const ok = expected === 'letter' ? isLetter(ch) : isDigit(ch);
    if (!ok) {
      return { idx, ch };
    }
  }
  return null;
}

/**
 * Validates all 6 segments strictly left-to-right per MCA CIN precedence,
 * returning every defect spotted so primary error stops cleanly while
 * secondary defects help the user fix multiple typos in one pass.
 */
function collectSegmentDefects(cleaned, currentYear) {
  const defects = [];

  // Segment 1: Listing status (Pos 1)
  if (!isLetter(cleaned[0])) {
    defects.push(makeBadCharError(0, cleaned[0], 'letter', 'listing', 'listing status'));
  } else if (!LISTING_STATUS[cleaned[0]]) {
    const listingCode = cleaned[0];
    defects.push({
      code: 'bad_listing_status',
      heading: `Listing status "${listingCode}" is not recognized`,
      message: `Character 1 is "${listingCode}", but a CIN starts with "L" (Listed) or "U" (Unlisted).`,
      action:
        'Check character 1 on the source document to confirm whether it reads "L" or "U".',
      suggestionQuestion: '',
      partKey: 'listing',
      highlightPositions: [0],
    });
  }

  // Segment 2: Industry code (Pos 2-6)
  const badIndustry = findFirstBadChar(cleaned, 1, 6, 'digit');
  if (badIndustry) {
    defects.push(
      makeBadCharError(badIndustry.idx, badIndustry.ch, 'digit', 'industry', 'industry code')
    );
  }

  // Segment 3: State / UT RoC code (Pos 7-8)
  const badStateChar = findFirstBadChar(cleaned, 6, 8, 'letter');
  if (badStateChar) {
    defects.push(
      makeBadCharError(badStateChar.idx, badStateChar.ch, 'letter', 'state', 'state code')
    );
  } else {
    const stateCode = cleaned.slice(6, 8);
    if (!STATE_CODES[stateCode]) {
      const suggestions = findCloseCodeMatches(stateCode, STATE_CODES);
      const suggestionQuestion = formatSuggestionQuestion(stateCode, suggestions);
      defects.push({
        code: 'unknown_state',
        heading: `State code "${stateCode}" is not in the MCA state list`,
        message: `Characters 7 and 8 are "${stateCode}", which does not match any verified Indian state or union territory RoC code.`,
        action:
          'Check characters 7 and 8 on the source document without guessing.',
        suggestionQuestion,
        suggestions,
        partKey: 'state',
        highlightPositions: [6, 7],
      });
    }
  }

  // Segment 4: Incorporation year (Pos 9-12)
  const badYearChar = findFirstBadChar(cleaned, 8, 12, 'digit');
  if (badYearChar) {
    defects.push(
      makeBadCharError(
        badYearChar.idx,
        badYearChar.ch,
        'digit',
        'year',
        'incorporation year'
      )
    );
  } else {
    const yearStr = cleaned.slice(8, 12);
    const yearNum = Number.parseInt(yearStr, 10);
    if (yearNum < MIN_INCORPORATION_YEAR || yearNum > currentYear) {
      const isFuture = yearNum > currentYear;
      defects.push({
        code: 'implausible_year',
        heading: `Incorporation year ${yearStr} is outside plausible bounds`,
        message: isFuture
          ? `Characters 9 to 12 read ${yearStr}, which is in the future relative to ${currentYear}.`
          : `Characters 9 to 12 read ${yearStr}, which is earlier than ${MIN_INCORPORATION_YEAR} (earliest modern Indian Joint Stock Companies Act era supported here).`,
        action:
          'Check characters 9 to 12 against the company incorporation date on the source document.',
        suggestionQuestion: '',
        partKey: 'year',
        highlightPositions: [8, 9, 10, 11],
      });
    }
  }

  // Segment 5: Company type code (Pos 13-15)
  const badTypeChar = findFirstBadChar(cleaned, 12, 15, 'letter');
  if (badTypeChar) {
    defects.push(
      makeBadCharError(badTypeChar.idx, badTypeChar.ch, 'letter', 'companyType', 'company type')
    );
  } else {
    const typeCode = cleaned.slice(12, 15);
    if (!COMPANY_TYPES[typeCode]) {
      const suggestions = findCloseCodeMatches(typeCode, COMPANY_TYPES);
      const suggestionQuestion = formatSuggestionQuestion(typeCode, suggestions);
      defects.push({
        code: 'unknown_company_type',
        heading: `Company type code "${typeCode}" is not recognized`,
        message: `Characters 13 to 15 are "${typeCode}", which does not match the verified MCA company type codes supported by this tool.`,
        action:
          'Check characters 13 to 15 (such as PLC, PTC, OPC, or NPL) on the source document or double-check the MCA portal.',
        suggestionQuestion,
        suggestions,
        partKey: 'companyType',
        highlightPositions: [12, 13, 14],
      });
    }
  }

  // Segment 6: RoC registration number (Pos 16-21)
  const badRegChar = findFirstBadChar(cleaned, 15, 21, 'digit');
  if (badRegChar) {
    defects.push(
      makeBadCharError(
        badRegChar.idx,
        badRegChar.ch,
        'digit',
        'regNo',
        'registration number'
      )
    );
  }

  return defects;
}

function buildVisualSlots(cleaned, defects = []) {
  if (cleaned.length !== 21) {
    return [];
  }
  const errorIndices = new Set();
  const errorPartKeys = new Set();
  for (const d of defects) {
    if (d?.partKey) errorPartKeys.add(d.partKey);
    for (const idx of d?.highlightPositions ?? []) {
      errorIndices.add(idx);
    }
  }

  return PART_DEFINITIONS.map((def) => {
    const [start, end] = def.slice;
    const value = cleaned.slice(start, end);
    const chars = value.split('').map((ch, offset) => {
      const globalIndex = start + offset;
      return {
        char: ch,
        index: globalIndex,
        position: globalIndex + 1,
        isErrorChar: errorIndices.has(globalIndex),
      };
    });
    return {
      key: def.key,
      label: def.label,
      positions: def.positions,
      role: def.role,
      value,
      isError: errorPartKeys.has(def.key),
      chars,
    };
  });
}

function formatCompanyTypePhrase(typeCode, entry) {
  const map = {
    PLC: 'public limited company',
    PTC: 'private limited company',
    OPC: 'one person company',
    NPL: 'Section 8 not-for-profit company',
    GOI: 'Central Government company',
    SGC: 'State Government company',
    FTC: 'private subsidiary of a foreign company',
    GAP: 'public guarantee/association company',
    GAT: 'private guarantee/association company',
    ULL: 'public unlimited liability company',
    ULT: 'private unlimited liability company',
    FLC: 'financial lease / foreign-linked public company',
    GOC: 'government-linked company',
  };
  return map[typeCode] ?? entry.name.toLowerCase();
}

function makeInvalid(cleanState, error, defects = [error], lengthAlignment = null) {
  return {
    status: 'invalid',
    raw: cleanState.raw,
    cleaned: cleanState.cleaned,
    changed: cleanState.changed,
    formatLimitNote: FORMAT_LIMIT_NOTE,
    parts: [],
    slots: buildVisualSlots(cleanState.cleaned, defects),
    secondaryIssues: defects.slice(1).map((d) => ({
      code: d.code,
      partKey: d.partKey,
      message: d.message,
      highlightPositions: d.highlightPositions,
    })),
    lengthAlignment,
    error,
  };
}

/**
 * Aligns a near-length candidate string against the 6 expected CIN segments
 * so users immediately spot where missing or extra characters occur.
 */
export function getLengthAlignment(cleaned) {
  const segments = PART_DEFINITIONS.map((def) => {
    const [start, end] = def.slice;
    const expectedLength = end - start;
    const actual =
      start < cleaned.length
        ? cleaned.slice(start, Math.min(end, cleaned.length))
        : '';
    return {
      key: def.key,
      label: def.label,
      positions: def.positions,
      expectedLength,
      actual,
      missingCount: Math.max(0, expectedLength - actual.length),
      role: def.role,
    };
  });

  return {
    cleanedLength: cleaned.length,
    expectedLength: 21,
    delta: cleaned.length - 21,
    segments,
    overflow: cleaned.length > 21 ? cleaned.slice(21) : '',
  };
}

/**
 * Validates and decodes an Indian Corporate Identity Number (CIN) or LLPIN
 * in strict left-to-right fixed validation order.
 */
export function validateAndDecode(raw, currentYear = new Date().getFullYear()) {
  const cleanState = cleanInput(raw);
  const { cleaned } = cleanState;

  // 1. Empty input check
  if (cleaned.length === 0) {
    return makeInvalid(
      cleanState,
      {
        code: 'empty_input',
        heading: 'Paste a CIN or LLPIN to begin',
        message: 'Spaces, hyphens, and lowercase letters are fine.',
        action:
          'Paste a 21-character CIN or 7-character LLPIN from a certificate of incorporation, invoice, or MCA filing, or try one of the example buttons.',
        suggestionQuestion: '',
        partKey: null,
        highlightPositions: [],
      },
      []
    );
  }

  // 2. Extra words or disallowed punctuation around the code
  if (cleanState.hasExtraWords) {
    return makeInvalid(
      cleanState,
      {
        code: 'extra_words',
        heading: 'Extra words or punctuation found',
        message:
          'The pasted text includes labels, notes, or punctuation around the code rather than the identifier by itself.',
        action:
          'Paste only the 21-character CIN (or 7-character LLPIN), without labels like "CIN:", brackets, or trailing punctuation.',
        suggestionQuestion: '',
        partKey: null,
        highlightPositions: [],
      },
      []
    );
  }

  // 3. LLPIN recognition (AAA-1234 / AAANNNN)
  if (/^[A-Z]{3}\d{4}$/.test(cleaned)) {
    const llpinFormatted = `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
    return {
      status: 'llpin_recognized',
      raw: cleanState.raw,
      cleaned,
      changed: cleanState.changed,
      llpinFormatted,
      formatLimitNote: FORMAT_LIMIT_NOTE,
      parts: [],
      slots: [],
      llpinSlots: [
        {
          key: 'llpinPrefix',
          label: 'Series prefix',
          positions: '1–3',
          value: cleaned.slice(0, 3),
          role: '3-letter MCA LLP series prefix',
        },
        {
          key: 'llpinSerial',
          label: 'Serial number',
          positions: '4–7',
          value: cleaned.slice(3, 7),
          role: '4-digit sequential LLP registration number',
        },
      ],
      secondaryIssues: [],
      summaryStory: `${llpinFormatted} is a 7-character LLPIN (Limited Liability Partnership Identification Number), not a 21-character company CIN. Limited Liability Partnerships are registered under the LLP Act, so the 6-part company CIN decode rules do not apply.`,
    };
  }

  // 4. Length check (strictly 21 characters for a CIN)
  if (cleaned.length !== 21) {
    const delta =
      cleaned.length < 21
        ? `${21 - cleaned.length} character${21 - cleaned.length === 1 ? '' : 's'} short`
        : `${cleaned.length - 21} extra character${cleaned.length - 21 === 1 ? '' : 's'}`;
    const alignment =
      cleaned.length >= 8 && cleaned.length <= 26
        ? getLengthAlignment(cleaned)
        : null;
    return makeInvalid(
      cleanState,
      {
        code: 'wrong_length',
        heading: `Expected 21 characters, found ${cleaned.length}`,
        message: `After removing spaces and hyphens, "${cleaned}" has ${cleaned.length} characters (${delta}). A valid company CIN always has 21 characters.`,
        action:
          'Check the alignment bar below and compare the start and end of the code against the source document.',
        suggestionQuestion: '',
        partKey: null,
        highlightPositions: [],
      },
      [],
      alignment
    );
  }

  // 5-11. Strict left-to-right segment validation
  const defects = collectSegmentDefects(cleaned, currentYear);
  if (defects.length > 0) {
    return makeInvalid(cleanState, defects[0], defects);
  }

  // 12. All checks pass — extract and decode all 6 parts
  const listingCode = cleaned[0];
  const listingInfo = LISTING_STATUS[listingCode];
  const industryCode = cleaned.slice(1, 6);
  const stateCode = cleaned.slice(6, 8);
  const stateInfo = STATE_CODES[stateCode];
  const yearStr = cleaned.slice(8, 12);
  const typeCode = cleaned.slice(12, 15);
  const typeInfo = COMPANY_TYPES[typeCode];
  const regNo = cleaned.slice(15, 21);

  const parts = [
    {
      index: 1,
      key: 'listing',
      label: PART_DEFINITIONS[0].label,
      positions: PART_DEFINITIONS[0].positions,
      value: listingCode,
      meaning: listingInfo.name,
      note: listingInfo.description,
    },
    {
      index: 2,
      key: 'industry',
      label: PART_DEFINITIONS[1].label,
      positions: PART_DEFINITIONS[1].positions,
      value: industryCode,
      meaning: `NIC industry classification code ${industryCode}`,
      note: 'Shown verbatim because NIC code meanings shifted across historical revisions (NIC-1987, 1998, 2004, and 2008). Guessing a sector label without revision metadata can misclassify older companies.',
    },
    {
      index: 3,
      key: 'state',
      label: PART_DEFINITIONS[2].label,
      positions: PART_DEFINITIONS[2].positions,
      value: stateCode,
      meaning: stateInfo.name,
      note:
        stateInfo.note ??
        'Registrar of Companies (RoC) registration state / union territory.',
    },
    {
      index: 4,
      key: 'year',
      label: PART_DEFINITIONS[3].label,
      positions: PART_DEFINITIONS[3].positions,
      value: yearStr,
      meaning: `Incorporated in ${yearStr}`,
      note: `Within verified range ${MIN_INCORPORATION_YEAR}–${currentYear}.`,
    },
    {
      index: 5,
      key: 'companyType',
      label: PART_DEFINITIONS[4].label,
      positions: PART_DEFINITIONS[4].positions,
      value: typeCode,
      meaning: typeInfo.name,
      note: typeInfo.note,
    },
    {
      index: 6,
      key: 'regNo',
      label: PART_DEFINITIONS[5].label,
      positions: PART_DEFINITIONS[5].positions,
      value: regNo,
      meaning: `RoC registration number ${regNo}`,
      note: 'Leading zeros are preserved verbatim as assigned by the Registrar of Companies.',
    },
  ];

  const article = listingCode === 'L' ? 'a listed' : 'an unlisted';
  const typePhrase = formatCompanyTypePhrase(typeCode, typeInfo);
  const summaryStory = `This is ${article} ${typePhrase} incorporated in ${stateInfo.name} in ${yearStr}. Its industry code is ${industryCode} and its registration number is ${regNo}.`;

  return {
    status: 'valid_cin',
    raw: cleanState.raw,
    cleaned,
    changed: cleanState.changed,
    formatLimitNote: FORMAT_LIMIT_NOTE,
    parts,
    slots: buildVisualSlots(cleaned),
    secondaryIssues: [],
    summaryStory,
  };
}

/**
 * Compares two CIN / LLPIN strings part-by-part to highlight exact document differences.
 */
export function compareCins(rawA, rawB, currentYear = new Date().getFullYear()) {
  const left = validateAndDecode(rawA, currentYear);
  const right = validateAndDecode(rawB, currentYear);

  if (left.status === 'valid_cin' && right.status === 'valid_cin') {
    const partDiffs = left.parts.map((leftPart, idx) => {
      const rightPart = right.parts[idx];
      const matches = leftPart.value === rightPart.value;
      const charDiffs = leftPart.value.split('').map((ch, i) => ({
        leftChar: ch,
        rightChar: rightPart.value[i],
        same: ch === rightPart.value[i],
      }));
      return {
        key: leftPart.key,
        label: leftPart.label,
        positions: leftPart.positions,
        leftValue: leftPart.value,
        rightValue: rightPart.value,
        leftMeaning: leftPart.meaning,
        rightMeaning: rightPart.meaning,
        matches,
        charDiffs,
      };
    });

    const differing = partDiffs.filter((d) => !d.matches);
    const status = differing.length === 0 ? 'identical' : 'partial_diff';
    const summaryHeading =
      differing.length === 0
        ? 'All 6 CIN parts match identically'
        : `${differing.length} of 6 CIN parts differ`;
    const summaryDetail =
      differing.length === 0
        ? `After cleaning formatting, both inputs resolve to ${left.cleaned}.`
        : `Differences appear in: ${differing
            .map((d) => `${d.label} (${d.leftValue} vs ${d.rightValue})`)
            .join(', ')}.`;

    return {
      status,
      left,
      right,
      summaryHeading,
      summaryDetail,
      partDiffs,
      formatLimitNote: FORMAT_LIMIT_NOTE,
    };
  }

  if (left.status === 'llpin_recognized' && right.status === 'llpin_recognized') {
    const partDiffs = left.llpinSlots.map((slotA, idx) => {
      const slotB = right.llpinSlots[idx];
      const matches = slotA.value === slotB.value;
      const charDiffs = slotA.value.split('').map((ch, i) => ({
        leftChar: ch,
        rightChar: slotB.value[i],
        same: ch === slotB.value[i],
      }));
      return {
        key: slotA.key,
        label: slotA.label,
        positions: slotA.positions,
        leftValue: slotA.value,
        rightValue: slotB.value,
        leftMeaning: slotA.role,
        rightMeaning: slotB.role,
        matches,
        charDiffs,
      };
    });
    const matches = left.llpinFormatted === right.llpinFormatted;
    return {
      status: matches ? 'identical' : 'partial_diff',
      left,
      right,
      summaryHeading: matches
        ? 'Both LLPINs match identically'
        : 'LLPIN values differ',
      summaryDetail: matches
        ? `Both inputs normalize to ${left.llpinFormatted}.`
        : `${left.llpinFormatted} vs ${right.llpinFormatted}.`,
      partDiffs,
      formatLimitNote: FORMAT_LIMIT_NOTE,
    };
  }

  if (
    (left.status === 'valid_cin' && right.status === 'llpin_recognized') ||
    (left.status === 'llpin_recognized' && right.status === 'valid_cin')
  ) {
    return {
      status: 'different_types',
      left,
      right,
      summaryHeading: 'Different entity identifier types (CIN vs LLPIN)',
      summaryDetail:
        'One value is a 21-character Company CIN and the other is a 7-character LLPIN, so part-by-part alignment does not apply.',
      partDiffs: [],
      formatLimitNote: FORMAT_LIMIT_NOTE,
    };
  }

  const failingSides = [
    left.status === 'invalid' ? `Value A (${left.error.heading})` : null,
    right.status === 'invalid' ? `Value B (${right.error.heading})` : null,
  ].filter(Boolean);

  return {
    status: 'incomplete_or_invalid',
    left,
    right,
    summaryHeading: 'Fix invalid or empty input before comparing parts',
    summaryDetail: failingSides.join(' · '),
    partDiffs: [],
    formatLimitNote: FORMAT_LIMIT_NOTE,
  };
}

/**
 * Produces a clipboard-friendly plain-English breakdown for reports and notes.
 */
export function formatPlainEnglishSummary(result) {
  if (!result) {
    return '';
  }

  if (result.status === 'valid_cin') {
    const lines = [
      `CIN Format Check: Valid 21-character CIN`,
      `Identifier: ${result.cleaned}`,
      ...(result.changed ? [`Original input pasted: ${result.raw}`] : []),
      '',
      `Plain-English story: ${result.summaryStory}`,
      '',
      '6-Part Breakdown:',
      ...result.parts.map(
        (part) =>
          `- ${part.label} (pos ${part.positions}): ${part.value} -> ${part.meaning}`
      ),
      '',
      `Important limit: ${result.formatLimitNote}`,
    ];
    return lines.join('\n');
  }

  if (result.status === 'llpin_recognized') {
    return [
      `Identifier Type: Valid 7-character LLPIN`,
      `Formatted LLPIN: ${result.llpinFormatted}`,
      ...(result.changed ? [`Original input pasted: ${result.raw}`] : []),
      '',
      result.summaryStory,
      '',
      `Important limit: ${result.formatLimitNote}`,
    ].join('\n');
  }

  return [
    `CIN Format Check: Invalid input`,
    `Input pasted: ${result.raw || '(empty)'}`,
    `Cleaned value: ${result.cleaned || '(empty)'}`,
    `Issue: ${result.error?.heading ?? 'Invalid format'}`,
    `Details: ${result.error?.message ?? ''}`,
    `Next step: ${result.error?.action ?? ''}`,
    '',
    `Important limit: ${result.formatLimitNote}`,
  ].join('\n');
}

/**
 * Formats a clipboard-ready plain-English diff between two compared CINs or LLPINs.
 */
export function formatComparisonSummary(comparison) {
  if (!comparison) {
    return '';
  }
  const lines = [
    `CIN Comparison: ${comparison.summaryHeading}`,
    `Value A: ${comparison.left.cleaned || '(empty)'}`,
    `Value B: ${comparison.right.cleaned || '(empty)'}`,
    `Summary: ${comparison.summaryDetail}`,
  ];

  if (comparison.partDiffs.length > 0) {
    lines.push('', 'Part-by-part breakdown:');
    for (const diff of comparison.partDiffs) {
      const marker = diff.matches ? 'Matches' : 'Differs';
      lines.push(
        `- ${diff.label} (pos ${diff.positions}): ${diff.leftValue} vs ${diff.rightValue} [${marker}]`
      );
    }
  }

  lines.push('', `Important limit: ${comparison.formatLimitNote}`);
  return lines.join('\n');
}
