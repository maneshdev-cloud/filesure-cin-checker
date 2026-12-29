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

const POSITION_SPEC = Array.from({ length: 21 }, (_, index) => {
  if (index === 0) {
    return { expected: 'letter', partKey: 'listing', segmentName: 'listing status' };
  }
  if (index >= 1 && index <= 5) {
    return { expected: 'digit', partKey: 'industry', segmentName: 'industry code' };
  }
  if (index >= 6 && index <= 7) {
    return { expected: 'letter', partKey: 'state', segmentName: 'state code' };
  }
  if (index >= 8 && index <= 11) {
    return { expected: 'digit', partKey: 'year', segmentName: 'incorporation year' };
  }
  if (index >= 12 && index <= 14) {
    return { expected: 'letter', partKey: 'companyType', segmentName: 'company type' };
  }
  return { expected: 'digit', partKey: 'regNo', segmentName: 'registration number' };
});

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

function detectExtraWords(normalizedUpper, cleaned) {
  if (/[^A-Z0-9\s-]/.test(normalizedUpper)) {
    return true;
  }

  const tokens = normalizedUpper.split(/\s+/).filter(Boolean);
  if (tokens.length <= 1) {
    return false;
  }

  // Reject inputs that mix prose label words (e.g., "CIN", "Company") with a code.
  if (tokens.some((token) => LABEL_WORDS.has(token))) {
    return true;
  }

  // Reject multi-token inputs where one token (ignoring hyphens) already looks like
  // a full CIN (>21 total chars) or LLPIN (>7 total chars) surrounded by extra words.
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

  // Detect two adjacent tokens forming an LLPIN accompanied by extra words (e.g. "Partner AAA 1234").
  const adjacentLlpin = tokens.some((token, idx) => {
    if (idx === tokens.length - 1) return false;
    const pair = (token + tokens[idx + 1]).replace(/-/g, '');
    return /^[A-Z]{3}\d{4}$/.test(pair) && cleaned.length > 7;
  });
  if (adjacentLlpin) {
    return true;
  }

  // Multi-word prose phrases without any digits (such as company names pasted by mistake)
  // are rejected as extra words rather than confusing length counts.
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

function buildVisualSlots(cleaned, error = null) {
  if (cleaned.length !== 21) {
    return [];
  }
  const errorIndices = new Set(error?.highlightPositions ?? []);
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
      isError: error?.partKey === def.key,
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

function makeInvalid(cleanState, error) {
  return {
    status: 'invalid',
    raw: cleanState.raw,
    cleaned: cleanState.cleaned,
    changed: cleanState.changed,
    formatLimitNote: FORMAT_LIMIT_NOTE,
    parts: [],
    slots: buildVisualSlots(cleanState.cleaned, error),
    error,
  };
}

/**
 * Validates and decodes an Indian Corporate Identity Number (CIN) or LLPIN
 * in strict fixed validation order.
 */
export function validateAndDecode(raw, currentYear = new Date().getFullYear()) {
  const cleanState = cleanInput(raw);
  const { cleaned } = cleanState;

  // 1. Empty input check
  if (cleaned.length === 0) {
    return makeInvalid(cleanState, {
      code: 'empty_input',
      heading: 'Enter a 21-character CIN to check',
      message: 'Nothing was entered yet.',
      action:
        'Paste a 21-character CIN from a certificate of incorporation, invoice, or MCA filing, or try one of the sample buttons.',
      partKey: null,
      highlightPositions: [],
    });
  }

  // 2. Extra words or disallowed punctuation around the code
  if (cleanState.hasExtraWords) {
    return makeInvalid(cleanState, {
      code: 'extra_words',
      heading: 'Extra words or punctuation found',
      message:
        'The pasted text includes labels, notes, or punctuation around the code rather than the identifier by itself.',
      action:
        'Paste only the 21-character CIN (or 7-character LLPIN), without labels like "CIN:", brackets, or trailing punctuation.',
      partKey: null,
      highlightPositions: [],
    });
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
      summaryStory: `${llpinFormatted} is a 7-character LLPIN (Limited Liability Partnership Identification Number), not a 21-character company CIN. Limited Liability Partnerships are registered under the LLP Act, so the 6-part company CIN decode rules do not apply.`,
    };
  }

  // 4. Length check (strictly 21 characters for a CIN)
  if (cleaned.length !== 21) {
    const delta =
      cleaned.length < 21
        ? `${21 - cleaned.length} character${21 - cleaned.length === 1 ? '' : 's'} short`
        : `${cleaned.length - 21} extra character${cleaned.length - 21 === 1 ? '' : 's'}`;
    return makeInvalid(cleanState, {
      code: 'wrong_length',
      heading: `Expected 21 characters, found ${cleaned.length}`,
      message: `After removing spaces and hyphens, "${cleaned}" has ${cleaned.length} characters (${delta}). A valid company CIN always has 21 characters.`,
      action:
        'Check the start and end of the code on the source document for a missed or extra character.',
      partKey: null,
      highlightPositions: [],
    });
  }

  // 5. Character-type checks across all 21 positions
  for (let idx = 0; idx < 21; idx += 1) {
    const ch = cleaned[idx];
    const spec = POSITION_SPEC[idx];
    const ok = spec.expected === 'letter' ? isLetter(ch) : isDigit(ch);
    if (!ok) {
      const pos1 = idx + 1;
      const article = spec.expected === 'letter' ? 'a letter' : 'a digit';
      const foundKind = isLetter(ch) ? `the letter ${ch}` : `the digit ${ch}`;
      const hint = lookalikeHint(spec.expected, ch);
      const actionBase = hint
        ? `Compare character ${pos1} (${spec.segmentName}) against the original incorporation certificate or PDF and fix the lookalike character.`
        : `Check character ${pos1} in the ${spec.segmentName} on the source document and replace ${foundKind} with ${article}.`;
      return makeInvalid(cleanState, {
        code: 'bad_character',
        heading: `Wrong character type at position ${pos1}`,
        message: `Character ${pos1} should be ${article} in the ${spec.segmentName}, but the page found ${foundKind}.${hint ? ` ${hint}` : ''}`,
        action: actionBase,
        partKey: spec.partKey,
        highlightPositions: [idx],
      });
    }
  }

  // 6. Listing status (position 1)
  const listingCode = cleaned[0];
  const listingInfo = LISTING_STATUS[listingCode];
  if (!listingInfo) {
    return makeInvalid(cleanState, {
      code: 'bad_listing_status',
      heading: `Listing status "${listingCode}" is not recognized`,
      message: `Character 1 is "${listingCode}", but a CIN starts with "L" (Listed) or "U" (Unlisted).`,
      action:
        'Check character 1 on the source document to confirm whether it reads "L" or "U".',
      partKey: 'listing',
      highlightPositions: [0],
    });
  }

  // 7. State / UT RoC code (positions 7-8)
  const stateCode = cleaned.slice(6, 8);
  const stateInfo = STATE_CODES[stateCode];
  if (!stateInfo) {
    return makeInvalid(cleanState, {
      code: 'unknown_state',
      heading: `State code "${stateCode}" is not in the MCA state list`,
      message: `Characters 7 and 8 are "${stateCode}", which does not match any verified Indian state or union territory RoC code.`,
      action:
        'Check characters 7 and 8 on the source document. Verify each letter carefully (for example, G vs 6 or C vs O) without guessing.',
      partKey: 'state',
      highlightPositions: [6, 7],
    });
  }

  // 8. Incorporation year (positions 9-12)
  const yearStr = cleaned.slice(8, 12);
  const yearNum = Number.parseInt(yearStr, 10);
  if (yearNum < MIN_INCORPORATION_YEAR || yearNum > currentYear) {
    const isFuture = yearNum > currentYear;
    return makeInvalid(cleanState, {
      code: 'implausible_year',
      heading: `Incorporation year ${yearStr} is outside plausible bounds`,
      message: isFuture
        ? `Characters 9 to 12 read ${yearStr}, which is in the future relative to ${currentYear}.`
        : `Characters 9 to 12 read ${yearStr}, which is earlier than ${MIN_INCORPORATION_YEAR} (earliest modern Indian Joint Stock Companies Act era supported here).`,
      action:
        'Check characters 9 to 12 against the company incorporation date on the source document.',
      partKey: 'year',
      highlightPositions: [8, 9, 10, 11],
    });
  }

  // 9. Company type code (positions 13-15)
  const typeCode = cleaned.slice(12, 15);
  const typeInfo = COMPANY_TYPES[typeCode];
  if (!typeInfo) {
    return makeInvalid(cleanState, {
      code: 'unknown_company_type',
      heading: `Company type code "${typeCode}" is not recognized`,
      message: `Characters 13 to 15 are "${typeCode}", which does not match the verified MCA company type codes supported by this tool.`,
      action:
        'Check characters 13 to 15 (such as PLC, PTC, OPC, or NPL) on the source document or double-check the MCA portal.',
      partKey: 'companyType',
      highlightPositions: [12, 13, 14],
    });
  }

  // 10. All checks pass — extract and decode all 6 parts
  const industryCode = cleaned.slice(1, 6);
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
      note: 'Kept as the exact 5-digit code (not guessed as a sector label because MCA assigns NIC-2004/2008 activity codes).',
    },
    {
      index: 3,
      key: 'state',
      label: PART_DEFINITIONS[2].label,
      positions: PART_DEFINITIONS[2].positions,
      value: stateCode,
      meaning: stateInfo.name,
      note: stateInfo.note ?? 'Registrar of Companies (RoC) registration state / union territory.',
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
    summaryStory,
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
