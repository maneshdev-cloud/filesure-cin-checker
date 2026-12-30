import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanInput,
  compareCins,
  formatComparisonSummary,
  formatPlainEnglishSummary,
  getLengthAlignment,
  validateAndDecode,
} from '../src/cin.js';
import {
  FORMAT_LIMIT_NOTE,
  GUIDED_EXAMPLES,
  MIN_INCORPORATION_YEAR,
} from '../src/codes.js';

const CURRENT_YEAR = 2026;

test('validates listed public company CIN cleanly without modification', () => {
  const result = validateAndDecode('L17110MH1973PLC019786', CURRENT_YEAR);

  assert.equal(result.status, 'valid_cin');
  assert.equal(result.raw, 'L17110MH1973PLC019786');
  assert.equal(result.cleaned, 'L17110MH1973PLC019786');
  assert.equal(result.changed, false);
  assert.equal(result.formatLimitNote, FORMAT_LIMIT_NOTE);
  assert.equal(result.parts.length, 6);

  const byKey = Object.fromEntries(result.parts.map((part) => [part.key, part]));
  assert.equal(byKey.listing.value, 'L');
  assert.match(byKey.listing.meaning, /Listed/i);
  assert.equal(byKey.industry.value, '17110');
  assert.equal(byKey.state.value, 'MH');
  assert.match(byKey.state.meaning, /Maharashtra/i);
  assert.equal(byKey.year.value, '1973');
  assert.equal(byKey.companyType.value, 'PLC');
  assert.match(byKey.companyType.meaning, /Public Limited/i);
  assert.equal(byKey.regNo.value, '019786');

  assert.equal(
    result.summaryStory,
    'This is a listed public limited company incorporated in Maharashtra in 1973. Its industry code is 17110 and its registration number is 019786.'
  );
});

test('validates unlisted private company CIN', () => {
  const result = validateAndDecode('U72900KA2015PTC082345', CURRENT_YEAR);
  assert.equal(result.status, 'valid_cin');
  const byKey = Object.fromEntries(result.parts.map((p) => [p.key, p]));
  assert.equal(byKey.listing.value, 'U');
  assert.match(byKey.listing.meaning, /Unlisted/i);
  assert.equal(byKey.state.meaning, 'Karnataka');
  assert.equal(byKey.year.value, '2015');
  assert.match(byKey.companyType.meaning, /Private Limited/i);
  assert.match(
    result.summaryStory,
    /unlisted private limited company incorporated in Karnataka in 2015/i
  );
});

test('decodes OPC and Section 8 NPL company types accurately', () => {
  const opc = validateAndDecode('U74999DL2020OPC360123', CURRENT_YEAR);
  assert.equal(opc.status, 'valid_cin');
  assert.match(opc.parts[4].meaning, /One Person Company/i);

  const npl = validateAndDecode('U85300TN2018NPL123456', CURRENT_YEAR);
  assert.equal(npl.status, 'valid_cin');
  assert.match(npl.parts[4].meaning, /Section 8|Not-for-Profit/i);
});

test('cleans lowercase, inner spaces, hyphens, tabs, and line breaks while tracking changed flag', () => {
  const raw = '  l17110 mh 1973-plc\t019786\n  ';
  const cleaned = cleanInput(raw);
  assert.equal(cleaned.cleaned, 'L17110MH1973PLC019786');
  assert.equal(cleaned.changed, true);

  const result = validateAndDecode(raw, CURRENT_YEAR);
  assert.equal(result.status, 'valid_cin');
  assert.equal(result.raw, raw);
  assert.equal(result.cleaned, 'L17110MH1973PLC019786');
  assert.equal(result.changed, true);
});

test('preserves leading zeros in 6-digit registration number', () => {
  const result = validateAndDecode('U72900KA2015PTC000123', CURRENT_YEAR);
  assert.equal(result.status, 'valid_cin');
  assert.equal(result.parts[5].value, '000123');
  assert.match(result.summaryStory, /000123/);
});

test('accepts historical 1863 listed company CIN and exact 1850/currentYear boundaries', () => {
  assert.equal(MIN_INCORPORATION_YEAR, 1850);

  const bombayBurmah = validateAndDecode('L99999MH1863PLC000002', CURRENT_YEAR);
  assert.equal(bombayBurmah.status, 'valid_cin');
  assert.equal(bombayBurmah.parts[3].value, '1863');
  assert.equal(bombayBurmah.parts[5].value, '000002');

  const y1850 = validateAndDecode('U99999MH1850PLC000001', CURRENT_YEAR);
  assert.equal(y1850.status, 'valid_cin');

  const yCurrent = validateAndDecode(
    `U72900KA${CURRENT_YEAR}PTC000001`,
    CURRENT_YEAR
  );
  assert.equal(yCurrent.status, 'valid_cin');

  const y1849 = validateAndDecode('U99999MH1849PLC000001', CURRENT_YEAR);
  assert.equal(y1849.status, 'invalid');
  assert.equal(y1849.error.code, 'implausible_year');
  assert.equal(y1849.error.partKey, 'year');

  const yFuture = validateAndDecode(
    `U72900KA${CURRENT_YEAR + 1}PTC000001`,
    CURRENT_YEAR
  );
  assert.equal(yFuture.status, 'invalid');
  assert.equal(yFuture.error.code, 'implausible_year');
  assert.equal(yFuture.error.partKey, 'year');
  assert.match(yFuture.error.message, /future/i);
});

test('recognizes standard, transitional, and legacy state codes transparently', () => {
  for (const code of ['TG', 'TS', 'LA', 'OD', 'OR', 'DD', 'DN', 'UR', 'UA', 'BH', 'ME', 'MI']) {
    const res = validateAndDecode(`U72900${code}2020PTC000001`, CURRENT_YEAR);
    assert.equal(res.status, 'valid_cin', `Expected state ${code} to be valid`);
    assert.equal(res.parts[2].value, code);
    assert.ok(res.parts[2].note, `Expected transparent note for transitional/legacy code ${code}`);
  }
});

test('recognizes specialist company types including GOI, SGC, FTC, GAP, GAT, ULL, ULT, FLC, GOC', () => {
  for (const typeCode of ['GOI', 'SGC', 'FTC', 'GAP', 'GAT', 'ULL', 'ULT', 'FLC', 'GOC']) {
    const res = validateAndDecode(`U72900DL2020${typeCode}000001`, CURRENT_YEAR);
    assert.equal(res.status, 'valid_cin', `Expected type ${typeCode} to be valid`);
    assert.equal(res.parts[4].value, typeCode);
  }
});

test('recognizes LLPIN both with and without hyphens, spaces, and lowercase', () => {
  for (const input of ['AAA-1234', 'AAA1234', '  aab 0042 ']) {
    const res = validateAndDecode(input, CURRENT_YEAR);
    assert.equal(res.status, 'llpin_recognized');
    assert.match(res.llpinFormatted, /^[A-Z]{3}-\d{4}$/);
    assert.equal(res.formatLimitNote, FORMAT_LIMIT_NOTE);
    assert.equal(res.parts.length, 0);
  }
  const exact = validateAndDecode('aaa1234', CURRENT_YEAR);
  assert.equal(exact.llpinFormatted, 'AAA-1234');
  assert.equal(exact.changed, true);
});

test('handles empty or whitespace-only input first with CIN and LLPIN guidance', () => {
  for (const empty of ['', '   ', '\t\n']) {
    const res = validateAndDecode(empty, CURRENT_YEAR);
    assert.equal(res.status, 'invalid');
    assert.equal(res.error.code, 'empty_input');
    assert.match(res.error.heading, /CIN/);
    assert.match(res.error.heading, /LLPIN/);
    assert.match(res.error.message, /Spaces, hyphens, and lowercase letters/i);
  }
});

test('rejects extra words or disallowed punctuation instead of miscounting characters', () => {
  const proseInputs = [
    'CIN: L17110MH1973PLC019786',
    'CIN L17110MH1973PLC019786',
    'Company AAA-1234',
    'L17110MH1973PLC019786 (Reliance)',
    'L17110MH1973PLC019786.',
    'L17110MH1973PLC019786?',
  ];

  for (const input of proseInputs) {
    const res = validateAndDecode(input, CURRENT_YEAR);
    assert.equal(res.status, 'invalid', `Expected ${input} to be rejected`);
    assert.equal(res.error.code, 'extra_words', `Expected extra_words for ${input}, got ${res.error.code}`);
  }
});

test('reports exact wrong-length errors cleanly for 20, 22, and 6 characters', () => {
  const short20 = validateAndDecode('L17110MH1973PLC01978', CURRENT_YEAR);
  assert.equal(short20.status, 'invalid');
  assert.equal(short20.error.code, 'wrong_length');
  assert.match(short20.error.message, /20/);

  const long22 = validateAndDecode('L17110MH1973PLC0197861', CURRENT_YEAR);
  assert.equal(long22.status, 'invalid');
  assert.equal(long22.error.code, 'wrong_length');
  assert.match(long22.error.message, /22/);

  const short6 = validateAndDecode('AAA123', CURRENT_YEAR);
  assert.equal(short6.status, 'invalid');
  assert.equal(short6.error.code, 'wrong_length');
  assert.match(short6.error.message, /6/);
});

test('follows fixed validation order: character type before listing/state/year/type code rules', () => {
  // Position 1 digit instead of letter -> bad_character (not bad_listing_status)
  const digitFirst = validateAndDecode('117110MH1973PLC019786', CURRENT_YEAR);
  assert.equal(digitFirst.status, 'invalid');
  assert.equal(digitFirst.error.code, 'bad_character');
  assert.equal(digitFirst.error.partKey, 'listing');
  assert.deepEqual(digitFirst.error.highlightPositions, [0]);

  // Position 1 unsupported letter -> bad_listing_status
  const badListing = validateAndDecode('X17110MH1973PLC019786', CURRENT_YEAR);
  assert.equal(badListing.status, 'invalid');
  assert.equal(badListing.error.code, 'bad_listing_status');
  assert.equal(badListing.error.partKey, 'listing');

  // Position 4 letter in industry code
  const badIndustry = validateAndDecode('L17A10MH1973PLC019786', CURRENT_YEAR);
  assert.equal(badIndustry.status, 'invalid');
  assert.equal(badIndustry.error.code, 'bad_character');
  assert.equal(badIndustry.error.partKey, 'industry');
  assert.deepEqual(badIndustry.error.highlightPositions, [3]);

  // Position 8 digit in state code
  const badStateChar = validateAndDecode('L17110M01973PLC019786', CURRENT_YEAR);
  assert.equal(badStateChar.status, 'invalid');
  assert.equal(badStateChar.error.code, 'bad_character');
  assert.equal(badStateChar.error.partKey, 'state');

  // Position 12 letter O instead of zero in year
  const letterOYear = validateAndDecode('L17110MH197OPLC019786', CURRENT_YEAR);
  assert.equal(letterOYear.status, 'invalid');
  assert.equal(letterOYear.error.code, 'bad_character');
  assert.equal(letterOYear.error.partKey, 'year');
  assert.match(letterOYear.error.message, /Character 12/);
  assert.match(letterOYear.error.message, /O and zero/i);

  // Position 14 digit in company type
  const badTypeChar = validateAndDecode('L17110MH1973P1C019786', CURRENT_YEAR);
  assert.equal(badTypeChar.status, 'invalid');
  assert.equal(badTypeChar.error.code, 'bad_character');
  assert.equal(badTypeChar.error.partKey, 'companyType');

  // Position 21 letter O in registration number
  const badRegChar = validateAndDecode('L17110MH1973PLC01978O', CURRENT_YEAR);
  assert.equal(badRegChar.status, 'invalid');
  assert.equal(badRegChar.error.code, 'bad_character');
  assert.equal(badRegChar.error.partKey, 'regNo');
  assert.match(badRegChar.error.message, /O and zero/i);

  // Unknown state code
  const unknownState = validateAndDecode('L17110ZZ1973PLC019786', CURRENT_YEAR);
  assert.equal(unknownState.status, 'invalid');
  assert.equal(unknownState.error.code, 'unknown_state');
  assert.equal(unknownState.error.partKey, 'state');
  assert.deepEqual(unknownState.error.highlightPositions, [6, 7]);

  // Unknown company type
  const unknownType = validateAndDecode('L17110MH1973XYZ019786', CURRENT_YEAR);
  assert.equal(unknownType.status, 'invalid');
  assert.equal(unknownType.error.code, 'unknown_company_type');
  assert.equal(unknownType.error.partKey, 'companyType');
  assert.deepEqual(unknownType.error.highlightPositions, [12, 13, 14]);
});

test('formats copy-ready plain-English summary including mandatory format limit note', () => {
  const valid = validateAndDecode('L17110MH1973PLC019786', CURRENT_YEAR);
  const summary = formatPlainEnglishSummary(valid);
  assert.match(summary, /L17110MH1973PLC019786/);
  assert.match(summary, /Maharashtra/);
  assert.match(summary, /019786/);
  assert.match(summary, /Format checking cannot prove/);

  const llpin = validateAndDecode('AAA1234', CURRENT_YEAR);
  const llpinSummary = formatPlainEnglishSummary(llpin);
  assert.match(llpinSummary, /AAA-1234/);
  assert.match(llpinSummary, /LLPIN/);
  assert.match(llpinSummary, /Format checking cannot prove/);
});

test('guided examples cover valid CIN, LLPIN, and broken CIN cleanly', () => {
  assert.equal(GUIDED_EXAMPLES.length, 3);
  assert.equal(
    validateAndDecode(GUIDED_EXAMPLES[0].value, CURRENT_YEAR).status,
    'valid_cin'
  );
  assert.equal(
    validateAndDecode(GUIDED_EXAMPLES[1].value, CURRENT_YEAR).status,
    'llpin_recognized'
  );
  assert.equal(
    validateAndDecode(GUIDED_EXAMPLES[2].value, CURRENT_YEAR).status,
    'invalid'
  );
});

test('catches extra non-label words around LLPINs and multi-word company prose', () => {
  for (const input of [
    'Firm AAA-1234',
    'Partner AAA 1234',
    'Tata Consultancy Services',
    'Infosys India',
  ]) {
    const res = validateAndDecode(input, CURRENT_YEAR);
    assert.equal(res.status, 'invalid', `Expected ${input} to be rejected`);
    assert.equal(
      res.error.code,
      'extra_words',
      `Expected extra_words for "${input}", got "${res.error.code}"`
    );
  }
});

test('normalizes typographic Unicode dashes pasted from PDFs or documents', () => {
  const llpin = validateAndDecode('AAA\u20131234', CURRENT_YEAR);
  assert.equal(llpin.status, 'llpin_recognized');
  assert.equal(llpin.llpinFormatted, 'AAA-1234');
  assert.equal(llpin.changed, true);

  const cin = validateAndDecode('L17110\u2013MH\u20131973\u2013PLC\u2013019786', CURRENT_YEAR);
  assert.equal(cin.status, 'valid_cin');
  assert.equal(cin.cleaned, 'L17110MH1973PLC019786');
});

test('keeps spaced broken CINs on length and character diagnostics rather than flagging extra words', () => {
  const spacedShort = validateAndDecode('L17110 MH 1973 PLC 01978', CURRENT_YEAR);
  assert.equal(spacedShort.status, 'invalid');
  assert.equal(spacedShort.error.code, 'wrong_length');
  assert.match(spacedShort.error.message, /20/);

  const spacedBadChar = validateAndDecode('L17110 MH 197O PLC 019786', CURRENT_YEAR);
  assert.equal(spacedBadChar.status, 'invalid');
  assert.equal(spacedBadChar.error.code, 'bad_character');
  assert.equal(spacedBadChar.error.partKey, 'year');
  assert.match(spacedBadChar.error.message, /O and zero/i);
});

test('enforces left-to-right segment precedence and surfaces secondary defects', () => {
  // Position 1 has wrong listing letter 'X' AND position 4 has letter 'A' in industry code:
  // primary failure MUST stop left-to-right at listing status, while secondaryIssues lists pos 4.
  const multi1 = validateAndDecode('X17A10MH1973PLC019786', CURRENT_YEAR);
  assert.equal(multi1.status, 'invalid');
  assert.equal(multi1.error.code, 'bad_listing_status');
  assert.equal(multi1.error.partKey, 'listing');
  assert.equal(multi1.secondaryIssues.length, 1);
  assert.equal(multi1.secondaryIssues[0].partKey, 'industry');

  // Unknown state 'ZZ' AND letter 'O' in incorporation year
  const multi2 = validateAndDecode('L17110ZZ197OPLC019786', CURRENT_YEAR);
  assert.equal(multi2.status, 'invalid');
  assert.equal(multi2.error.code, 'unknown_state');
  assert.equal(multi2.secondaryIssues.length, 1);
  assert.equal(multi2.secondaryIssues[0].partKey, 'year');
});

test('offers unconfirmed question-only spelling hints for unambiguous 1-letter typos without guessing', () => {
  const tmState = validateAndDecode('L17110TM1973PLC019786', CURRENT_YEAR);
  assert.equal(tmState.status, 'invalid');
  assert.equal(tmState.error.code, 'unknown_state');
  assert.match(tmState.error.suggestionQuestion, /TN/);
  assert.match(tmState.error.suggestionQuestion, /Tamil Nadu/);
  assert.match(tmState.error.suggestionQuestion, /\?/);

  const zzState = validateAndDecode('L17110ZZ1973PLC019786', CURRENT_YEAR);
  assert.equal(zzState.error.suggestionQuestion, '');

  const plgType = validateAndDecode('L17110MH1973PLG019786', CURRENT_YEAR);
  assert.equal(plgType.status, 'invalid');
  assert.equal(plgType.error.code, 'unknown_company_type');
  assert.match(plgType.error.suggestionQuestion, /PLC/);
  assert.match(plgType.error.suggestionQuestion, /\?/);
});

test('includes 2-part LLPIN visual slots when an LLPIN is recognized', () => {
  const llpin = validateAndDecode('AAA-1234', CURRENT_YEAR);
  assert.equal(llpin.status, 'llpin_recognized');
  assert.equal(llpin.llpinSlots.length, 2);
  assert.equal(llpin.llpinSlots[0].value, 'AAA');
  assert.equal(llpin.llpinSlots[1].value, '1234');
});

test('builds 21-character alignment guide for near-length CIN typos (20 and 22 chars)', () => {
  const align20 = getLengthAlignment('L17110MH1973PLC01978');
  assert.equal(align20.cleanedLength, 20);
  assert.equal(align20.delta, -1);
  assert.equal(align20.segments.length, 6);
  assert.equal(align20.segments[5].actual, '01978');
  assert.equal(align20.segments[5].missingCount, 1);
  assert.equal(align20.overflow, '');

  const align22 = getLengthAlignment('L17110MH1973PLC0197861');
  assert.equal(align22.cleanedLength, 22);
  assert.equal(align22.delta, 1);
  assert.equal(align22.overflow, '1');
});

test('compares two CINs cleanly across all 6 parts and formats copy-ready diff summary', () => {
  const identical = compareCins(
    '  l17110 mh 1973-plc 019786  ',
    'L17110MH1973PLC019786',
    CURRENT_YEAR
  );
  assert.equal(identical.status, 'identical');
  assert.equal(identical.partDiffs.length, 6);
  assert.ok(identical.partDiffs.every((row) => row.matches));

  const diff = compareCins(
    'L17110MH1973PLC019786',
    'U17110MH1973PTC019786',
    CURRENT_YEAR
  );
  assert.equal(diff.status, 'partial_diff');
  const diffKeys = diff.partDiffs.filter((r) => !r.matches).map((r) => r.key);
  assert.deepEqual(diffKeys, ['listing', 'companyType']);
  const typeDiff = diff.partDiffs.find((r) => r.key === 'companyType');
  assert.equal(typeDiff.charDiffs[1].same, false);

  const summary = formatComparisonSummary(diff);
  assert.match(summary, /L17110MH1973PLC019786/);
  assert.match(summary, /U17110MH1973PTC019786/);
  assert.match(summary, /Differs/);
  assert.match(summary, /Format checking cannot prove/);

  const mixedTypes = compareCins('L17110MH1973PLC019786', 'AAA-1234', CURRENT_YEAR);
  assert.equal(mixedTypes.status, 'different_types');
});
