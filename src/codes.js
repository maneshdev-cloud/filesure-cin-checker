/**
 * Supported MCA CIN / LLPIN reference tables and UI metadata.
 * See RESEARCH_NOTES.md for authoritative sources and verification notes.
 */

export const MIN_INCORPORATION_YEAR = 1850;

export const FORMAT_LIMIT_NOTE =
  'Format checking cannot prove that a company exists or that the CIN belongs to a named company. Always match the CIN with the source document.';

export const LISTING_STATUS = {
  L: {
    name: 'Listed',
    description:
      'Shares of the company are listed on a recognized Indian stock exchange.',
  },
  U: {
    name: 'Unlisted',
    description:
      'Shares of the company are not listed on a recognized Indian stock exchange.',
  },
};

export const STATE_CODES = {
  AN: { name: 'Andaman and Nicobar Islands' },
  AP: { name: 'Andhra Pradesh' },
  AR: { name: 'Arunachal Pradesh' },
  AS: { name: 'Assam' },
  BH: {
    name: 'Bihar (legacy prefix)',
    note: 'Legacy RoC Bihar prefix used on older registrations alongside BR.',
  },
  BR: { name: 'Bihar' },
  CH: { name: 'Chandigarh' },
  CT: { name: 'Chhattisgarh' },
  DD: {
    name: 'Daman and Diu',
    note: 'Merged in 2020 into Dadra and Nagar Haveli and Daman and Diu; MCA retains legacy DD CIN prefixes.',
  },
  DL: { name: 'Delhi' },
  DN: {
    name: 'Dadra and Nagar Haveli',
    note: 'Merged in 2020 into Dadra and Nagar Haveli and Daman and Diu; MCA retains legacy DN CIN prefixes.',
  },
  GA: { name: 'Goa' },
  GJ: { name: 'Gujarat' },
  HP: { name: 'Himachal Pradesh' },
  HR: { name: 'Haryana' },
  JH: { name: 'Jharkhand' },
  JK: { name: 'Jammu and Kashmir' },
  KA: { name: 'Karnataka' },
  KL: { name: 'Kerala' },
  LA: {
    name: 'Ladakh',
    note: 'Transitional/reorganization UT prefix post-2019; double-check against current MCA master data.',
  },
  LD: { name: 'Lakshadweep' },
  ME: {
    name: 'Meghalaya (legacy prefix)',
    note: 'Legacy RoC prefix occasionally seen on older registrations alongside ML.',
  },
  MH: { name: 'Maharashtra' },
  MI: {
    name: 'Mizoram (legacy prefix)',
    note: 'Legacy RoC prefix occasionally seen on older registrations alongside MZ.',
  },
  ML: { name: 'Meghalaya' },
  MN: { name: 'Manipur' },
  MP: { name: 'Madhya Pradesh' },
  MZ: { name: 'Mizoram' },
  NL: { name: 'Nagaland' },
  OD: {
    name: 'Odisha (transitional prefix)',
    note: 'Alternate/transitional code for Odisha used alongside OR.',
  },
  OR: { name: 'Odisha' },
  PB: { name: 'Punjab' },
  PY: { name: 'Puducherry' },
  RJ: { name: 'Rajasthan' },
  SK: { name: 'Sikkim' },
  TG: {
    name: 'Telangana (transitional prefix)',
    note: 'Alternate/transitional code for Telangana used alongside TS.',
  },
  TN: { name: 'Tamil Nadu' },
  TR: { name: 'Tripura' },
  TS: { name: 'Telangana' },
  UA: {
    name: 'Uttarakhand / Uttaranchal (historical prefix)',
    note: 'Pre-2007 state prefix retained in legacy CINs alongside UT.',
  },
  UP: { name: 'Uttar Pradesh' },
  UR: {
    name: 'Uttarakhand (transitional prefix)',
    note: 'Transitional code occasionally seen alongside UT.',
  },
  UT: { name: 'Uttarakhand' },
  WB: { name: 'West Bengal' },
};

export const COMPANY_TYPES = {
  PLC: {
    name: 'Public Limited Company',
    note: 'Public company structure; may be listed (L) or unlisted (U).',
  },
  PTC: {
    name: 'Private Limited Company',
    note: 'Privately held company with share transfer restrictions.',
  },
  OPC: {
    name: 'One Person Company',
    note: 'Single-member company recognized under the Companies Act, 2013.',
  },
  NPL: {
    name: 'Section 8 / Not-for-Profit Company',
    note: 'Non-profit entity incorporated under Section 8 (formerly Section 25).',
  },
  GOI: {
    name: 'Central Government Company',
    note: 'Company owned or controlled by the Central Government of India.',
  },
  SGC: {
    name: 'State Government Company',
    note: 'Company owned or controlled by a State Government.',
  },
  FTC: {
    name: 'Subsidiary of a Foreign Company (Private)',
    note: 'Indian private subsidiary of a company incorporated outside India.',
  },
  GAP: {
    name: 'Company Limited by Guarantee and Association (Public)',
    note: 'Public company limited by guarantee or formed as an association.',
  },
  GAT: {
    name: 'Company Limited by Guarantee and Association (Private)',
    note: 'Private company limited by guarantee or formed as an association.',
  },
  ULL: {
    name: 'Unlimited Liability Company (Public)',
    note: 'Public company whose members have no statutory limit on liability.',
  },
  ULT: {
    name: 'Unlimited Liability Company (Private)',
    note: 'Private company whose members have no statutory limit on liability.',
  },
  FLC: {
    name: 'Financial Lease / Foreign Public Company (Verify on MCA)',
    note: 'Specialist/legacy MCA code used for financial lease or certain foreign-linked public entities; verify exact sub-category on MCA V3.',
  },
  GOC: {
    name: 'Government Company (General Category — Verify on MCA)',
    note: 'General MCA government-linked classification; verify exact ownership on MCA V3.',
  },
};

export const PART_DEFINITIONS = [
  {
    key: 'listing',
    label: 'Listing status',
    positions: '1',
    slice: [0, 1],
    role: 'Single letter (L or U)',
  },
  {
    key: 'industry',
    label: 'Industry code',
    positions: '2–6',
    slice: [1, 6],
    role: '5-digit NIC sector code',
  },
  {
    key: 'state',
    label: 'State',
    positions: '7–8',
    slice: [6, 8],
    role: '2-letter State / UT RoC prefix',
  },
  {
    key: 'year',
    label: 'Incorporation year',
    positions: '9–12',
    slice: [8, 12],
    role: '4-digit registration year',
  },
  {
    key: 'companyType',
    label: 'Company type',
    positions: '13–15',
    slice: [12, 15],
    role: '3-letter ownership / legal form',
  },
  {
    key: 'regNo',
    label: 'Registration number',
    positions: '16–21',
    slice: [15, 21],
    role: '6-digit RoC serial (keep leading zeros)',
  },
];

export const GUIDED_EXAMPLES = [
  {
    id: 'valid-cin',
    label: 'Try a valid CIN',
    value: 'L17110MH1973PLC019786',
    hint: '21-character listed public company in Maharashtra',
  },
  {
    id: 'llpin',
    label: 'Try an LLPIN',
    value: 'AAA-1234',
    hint: '7-character Limited Liability Partnership ID',
  },
  {
    id: 'broken-cin',
    label: 'Try a broken CIN',
    value: 'L17110MH197OPLC019786',
    hint: 'Letter O instead of zero in incorporation year',
  },
];
