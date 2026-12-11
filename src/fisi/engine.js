// FISI: answers questions from the data ATLAS publishes (public/data/*.json).
// Every answer is computed from those files in the browser, so it can be traced
// to a source and date. Nothing is sent to an external service.
import { fmt } from '../utils/useAtlasData';

const SITE_DATA = 'https://sampson1atuahene.github.io/Explainable-AI-for-National-Security-Economic-Risk-Dashboard/data/';
const FRED = 'https://fred.stlouisfed.org/series/';
const BANKFIND = 'https://banks.data.fdic.gov/bankfind-suite/bankfind/details/';

export const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

export const SUGGESTIONS = [
  'What is the U.S. financial stress level?',
  'How was the bank model validated?',
  'Show the highest-risk banks in Texas',
  'Tell me about Georgia',
  'Which banks failed in 2023?',
  'What does TreeSHAP mean?',
];

const GLOSSARY = [
  [['treeshap', 'shap'], 'TreeSHAP', 'A method that splits a tree model\'s prediction into exact contributions from each input. In ATLAS, a positive value means a ratio raised the bank\'s failure score and a negative value means it lowered it. Values are in log-odds.'],
  [['z score', 'z-score', 'zscore', 'standard deviation'], 'Z-score', 'How far a value is from its long-run average, measured in standard deviations. A stress z-score of +1 means one standard deviation more stress than the 1990–present average.'],
  [['percentile'], 'Percentile', 'A bank\'s rank among all scored banks in the same quarter. The 95th percentile means the model scored it higher than 95% of banks.'],
  [['roc auc', 'auc'], 'ROC AUC', 'The probability that the model ranks a bank that later failed above one that did not. 0.5 is random and 1.0 is perfect.'],
  [['average precision'], 'Average precision', 'How well the highest-ranked banks are concentrated among the ones that actually failed. Because failures are rare, it is low in absolute terms and is best compared with the baseline.'],
  [['noncurrent'], 'Noncurrent loans', 'Loans 90 or more days past due or no longer accruing interest, as a share of total loans.'],
  [['uninsured'], 'Uninsured deposits', 'The estimated share of deposits above the FDIC insurance limit. These depositors are more likely to withdraw quickly under stress, as in March 2023.'],
  [['unrealized'], 'Unrealized securities gain/loss', 'The difference between the market value and the cost of a bank\'s securities, relative to its equity. Large unrealized losses weakened Silicon Valley Bank in 2023.'],
  [['leverage ratio', 'tier 1'], 'Tier 1 leverage ratio', 'Core (tier 1) capital as a share of average total assets: a basic measure of how much loss a bank can absorb.'],
  [['risk-based capital', 'risk based capital', 'capital ratio'], 'Total risk-based capital ratio', 'Total regulatory capital relative to risk-weighted assets.'],
  [['camels'], 'CAMELS', 'The confidential supervisory rating that bank regulators assign (Capital, Asset quality, Management, Earnings, Liquidity, Sensitivity to market risk). ATLAS does not use or estimate it.'],
  [['call report'], 'Call Report', 'The quarterly financial report every FDIC-insured bank files with regulators. ATLAS reads it through the FDIC BankFind Suite.'],
  [['brokered'], 'Brokered deposits', 'Deposits placed with a bank through third-party brokers. Heavy reliance can signal funding risk.'],
  [['fhlb', 'home loan bank'], 'FHLB advances', 'Loans to banks from the Federal Home Loan Banks, a common source of wholesale funding.'],
  [['commercial real estate', ' cre '], 'Commercial real-estate concentration', 'Nonfarm nonresidential, multifamily and construction loans relative to the bank\'s equity.'],
  [['yield curve', 'yield spread', 'treasury spread'], 'Yield curve (10-year minus 3-month)', 'The gap between long- and short-term Treasury yields. A low or negative spread has often preceded recessions, so ATLAS treats a lower value as more stress.'],
  [['xgboost', 'gradient boost', 'gradient-boost'], 'XGBoost', 'A gradient-boosted decision-tree algorithm. ATLAS uses it for the bank early-warning model.'],
  [['back-test', 'backtest', 'out-of-time', 'out of time'], 'Out-of-time test', 'Testing a model only on a later period it never saw during training, the way it would be used in practice.'],
];

const STRESS_TOPICS = [
  [['st. louis', 'stlfsi', 'st louis'], 'STLFSI4'],
  [['chicago', 'nfci', 'financial conditions'], 'NFCI'],
  [['yield', 'treasury', 'spread', 't10y3m'], 'T10Y3M'],
  [['lending standard', 'loan officer', 'credit supply', 'tighten'], 'DRTSCILM'],
  [['commercial real estate delinquen', 'cre delinquen'], 'DRCRELEXFACBS'],
  [['delinquen'], 'DRALACBS'],
  [['unemploy', 'jobless', 'labor'], 'UNRATE'],
  [['inflation', 'cpi', 'prices'], 'CPIAUCSL'],
];

const STOP = new Set(['bank', 'banks', 'banking', 'the', 'of', 'and', 'na', 'n', 'a', 'national', 'association', 'company', 'co', 'trust',
  'savings', 'fsb', 'ssb', 'usa', 'inc', 'corp', 'corporation', 'state', 'federal', 's', 'la', 'fs', 'sb', 'b', 't', 'is', 'how', 'what',
  'risky', 'risk', 'score', 'about', 'tell', 'me', 'for', 'in', 'at', 'show', 'safe', 'percentile', 'my', 'does', 'this', 'that']);

const lower = (s) => (s || '').toLowerCase();
const words = (s) => lower(s).replace(/&/g, ' and ').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const has = (q, terms) => terms.some((t) => q.includes(t));
const plural = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
const ordinal = (v) => {
  const n = Math.round(v);
  const s = (n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  return `${n}${s}`;
};
const pctile = (v) => (v >= 99 && v < 100 ? `${v.toFixed(1)}th` : ordinal(v));
const stateName = (s) => STATE_NAMES[s.code] || s.name;
const place = (cs) => (cs || '').replace(/, ([A-Za-z]{2})$/, (m, st) => `, ${st.toUpperCase()}`);
const money = (bn) => (bn >= 1000 ? `$${(bn / 1000).toFixed(2)}T` : fmt.bn(bn));
const signed = (v, d = 2) => `${v > 0 ? '+' : ''}${Number(v).toFixed(d)}`;

function answer(blocks, sources = [], followUps = []) {
  return { blocks, sources, followUps };
}

function featureValue(feature, value) {
  if (value === null || value === undefined) return 'not reported';
  return `${Number(value).toFixed(1)}${feature.unit.startsWith('%') ? '%' : ` ${feature.unit}`}`;
}

// ------------------------------------------------------------------ topics --
function help() {
  return answer([
    { type: 'p', text: 'I am **FISI**, the ATLAS assistant. I answer questions from the public data ATLAS publishes, and I show the source and date of every answer. You can ask me about:' },
    { type: 'list', items: [
      '**U.S. financial stress**: the current reading and what is driving it',
      '**A bank**: its model score and the ratios behind it (type its name or FDIC certificate number)',
      '**A state**: banks, unemployment and failure history',
      '**Bank failures**: by year, the largest, or the most recent',
      '**The model**: how it works and how it was validated',
      '**Terms** such as TreeSHAP, z-score, ROC AUC or uninsured deposits',
      '**Anything else**: a short Wikipedia summary, clearly marked as outside the ATLAS data',
    ] },
  ], [], SUGGESTIONS.slice(0, 4));
}

function stressOverview(d) {
  const s = d.stress;
  const c = s.composite;
  const ranked = s.components.filter((x) => x.contribution !== null);
  const up = ranked.filter((x) => x.contribution > 0).slice(0, 3);
  const down = ranked.filter((x) => x.contribution < 0).sort((a, b) => a.contribution - b.contribution).slice(0, 3);
  const blocks = [
    { type: 'p', text: `The U.S. financial stress composite for **${fmt.date(s.latest_month)}** is **${signed(c.latest)} standard deviations**: **${c.band}** stress, higher than ${c.percentile.toFixed(0)}% of months since 1990 (0 is the long-run average).` },
  ];
  if (up.length) blocks.push({ type: 'list', title: 'Adding to stress', items: up.map((x) => `${x.title}: ${signed(x.contribution)}`) });
  if (down.length) blocks.push({ type: 'list', title: 'Easing stress', items: down.map((x) => `${x.title}: ${signed(x.contribution)}`) });
  blocks.push({ type: 'note', text: `Based on ${c.components_used} indicators with data for that month. The contributions add up to the composite.` });
  return answer(blocks, [
    { label: 'Stress monitor', href: '#stress' },
    { label: 'stress.json', href: `${SITE_DATA}stress.json` },
  ], ['What is driving the yield curve signal?', 'How is the stress composite calculated?']);
}

function stressComponent(d, id) {
  const comp = d.stress.components.find((x) => x.id === id);
  if (!comp) return null;
  const direction = comp.higher_means_more_stress ? 'Higher values mean more stress.' : 'Lower values mean more stress.';
  const blocks = [
    { type: 'p', text: `**${comp.title}** (${comp.source}): latest value **${fmt.num(comp.latest_value, 2)} ${comp.unit}** as of ${fmt.date(comp.latest_observation_date)}. ${direction}` },
  ];
  if (comp.z !== null) {
    blocks.push({ type: 'p', text: `Standardized against its history since 1990, that is **${signed(comp.z)}** standard deviations, which ${comp.contribution >= 0 ? 'adds' : 'subtracts'} **${Math.abs(comp.contribution).toFixed(2)}** ${comp.contribution >= 0 ? 'to' : 'from'} the stress composite.` });
  } else {
    blocks.push({ type: 'note', text: 'It has no observation for the latest month, so it is not part of the current composite.' });
  }
  return answer(blocks, [{ label: `FRED: ${comp.id}`, href: `${FRED}${comp.id}` }, { label: 'Stress monitor', href: '#stress' }],
    ['What is the U.S. financial stress level?']);
}

function stressMethod(d) {
  return answer([
    { type: 'p', text: `The composite combines ${d.stress.components.length} public indicators from the Federal Reserve System and the Bureau of Labor Statistics. Each is turned into a monthly series where higher means more stress, standardized against its own history since 1990, and the composite is the simple average of the standardized values.` },
    { type: 'p', text: 'Because it is a simple average, each indicator\'s contribution is exactly its standardized value divided by the number of indicators, so the contributions add up to the headline number.' },
  ], [{ label: 'Methodology', href: '#methodology' }, { label: 'stress.json', href: `${SITE_DATA}stress.json` }],
  ['What is the U.S. financial stress level?', 'What does z-score mean?']);
}

function modelAnswer(d, q) {
  const m = d.model;
  const v = m.validation;
  if (has(q, ['accura', 'validat', 'auc', 'precision', 'perform', 'back', 'test', 'good is', 'reliab', 'well does'])) {
    return answer([
      { type: 'p', text: `The bank model was trained on reports from **${v.train_period}** and tested only on later reports (**${v.test_period}**) that it never saw. That test period includes ${plural(v.test_failed_banks, 'bank', 'banks')} that later failed, including the 2023 regional bank failures.` },
      { type: 'list', items: [
        `ROC AUC **${fmt.num(v.roc_auc, 3)}** (a simple two-ratio baseline: ${fmt.num(v.baseline_roc_auc, 3)})`,
        `Average precision **${fmt.num(v.average_precision, 3)}** (baseline ${fmt.num(v.baseline_average_precision, 3)}; failures are ${fmt.pct(v.base_rate * 100, 2)} of reports)`,
        `**${fmt.pct(v.share_flagged_top_5pct * 100, 0)}** of reports filed within a year before a failure ranked in the top 5% of their quarter`,
      ] },
      { type: 'note', text: 'Silicon Valley Bank and First Republic ranked only moderately high: sudden deposit runs between quarterly reports are not visible in Call Report data.' },
    ], [{ label: 'Bank early warning', href: '#banks' }, { label: 'bank_model.json', href: `${SITE_DATA}bank_model.json` }],
    ['How did Silicon Valley Bank score?', 'What does ROC AUC mean?']);
  }
  const top = m.global_importance.slice(0, 5).map((g) => m.features.find((f) => f.key === g.feature)?.label || g.feature);
  return answer([
    { type: 'p', text: `The bank early-warning model is a gradient-boosted tree model (XGBoost). It estimates each FDIC-insured bank's chance of failing within 12 months from **${m.features.length} public Call Report ratios**, for banks with less than ${fmt.bn(m.scope.max_assets_bn)} in assets.` },
    { type: 'p', text: 'Every score is split into exact per-ratio contributions with TreeSHAP, so you can see which ratios raised or lowered it.' },
    { type: 'list', title: 'Most influential ratios overall', items: top },
    { type: 'note', text: `Scores use report date ${fmt.date(m.as_of_report_date)}. The model is a research screening tool, not a supervisory rating.` },
  ], [{ label: 'Bank early warning', href: '#banks' }, { label: 'Methodology', href: '#methodology' }],
  ['How was the bank model validated?', 'What does TreeSHAP mean?']);
}

function bankAnswer(d, row) {
  const m = d.model;
  const [cert, name, state, assets, score, pct, drivers, failedOn] = row;
  const blocks = [
    { type: 'p', text: `**${name}** (${state}, ${fmt.bn(assets)} in assets, FDIC certificate ${cert}) is at the **${pctile(pct)} percentile** of model scores for the ${fmt.date(m.as_of_report_date)} report: an estimated ${fmt.prob(score)} chance of failing within 12 months, from public ratios alone.` },
  ];
  if (failedOn) blocks.push({ type: 'p', text: `**This bank failed on ${fmt.date(failedOn)}**, after the report scored here.` });
  blocks.push({ type: 'list', title: 'Main factors (TreeSHAP)', items: drivers.map(([i, effect, value]) => {
    const f = m.features[i];
    return `${f.label}: ${featureValue(f, value)} (median bank ${featureValue(f, f.median_latest)}), **${effect >= 0 ? 'raises' : 'lowers'}** the score (${signed(effect)})`;
  }) });
  blocks.push({ type: 'note', text: 'A research screening score from public data. It is not a supervisory rating or a statement about the bank\'s safety, and deposits are FDIC-insured up to the legal limit.' });
  return answer(blocks, [{ label: 'FDIC BankFind record', href: `${BANKFIND}${cert}` }, { label: 'Bank early warning', href: '#banks' }],
    [`Tell me about ${state}`, 'What does TreeSHAP mean?']);
}

function failedBankAnswer(d, f) {
  const cs = d.model.case_studies.find((c) => c.cert === f.cert);
  const blocks = [
    { type: 'p', text: `**${f.name}** (${place(f.city_state)}) failed on **${fmt.date(f.fail_date)}** with ${f.assets_m === null ? 'unreported' : fmt.bn(f.assets_m / 1000)} in assets${f.estimated_cost_m ? ` and an estimated cost to the Deposit Insurance Fund of ${fmt.bn(f.estimated_cost_m / 1000)}` : ''}.` },
  ];
  if (cs) {
    blocks.push({ type: 'p', text: `In the out-of-time test, its last report before failure (${fmt.date(cs.report_date)}) ranked at the **${pctile(cs.percentile)} percentile** of that quarter.` });
    blocks.push({ type: 'list', title: 'Main factors (TreeSHAP)', items: cs.drivers.map(([i, effect, value]) => {
      const feat = d.model.features[i];
      return `${feat.label}: ${featureValue(feat, value)}, **${effect >= 0 ? 'raised' : 'lowered'}** the score (${signed(effect)})`;
    }) });
  }
  return answer(blocks, [{ label: 'FDIC BankFind record', href: `${BANKFIND}${f.cert}` }, { label: 'failures.json', href: `${SITE_DATA}failures.json` }],
    ['How was the bank model validated?', `Which banks failed in ${f.fail_date.slice(0, 4)}?`]);
}

function stateAnswer(d, code) {
  const s = d.states.states.find((x) => x.code === code);
  if (!s) return null;
  const items = [
    `**${s.banks}** FDIC-insured banks headquartered there, with ${fmt.bn(s.assets_bn)} in assets`,
    `**${s.high_risk_banks}** of them (${fmt.pct(s.high_risk_share, 0)}) ${s.high_risk_banks === 1 ? 'is' : 'are'} in the national top 10% of model scores`,
    `Unemployment rate **${fmt.pct(s.unemployment, 1)}** (${s.unemployment_month || 'latest'}), ${s.unemployment_change_12m === null || s.unemployment_change_12m === undefined ? 'change not available' : `${signed(s.unemployment_change_12m, 1)} percentage points over 12 months`}`,
    `**${s.failures_since_2008}** bank failures since 2008 (${fmt.bn(s.failed_assets_since_2008_bn)} in assets)`,
  ];
  return answer([{ type: 'p', text: `**${stateName(s)}**, bank data as of ${fmt.date(d.states.as_of_report_date)}:` }, { type: 'list', items }],
    [{ label: 'State view', href: '#states' }, { label: 'states.json', href: `${SITE_DATA}states.json` }],
    [`Show the highest-risk banks in ${stateName(s)}`, 'Which state has the most bank failures since 2008?']);
}

function stateRanking(d, q) {
  const rows = d.states.states;
  let key; let label; let format; let filter = () => true;
  if (has(q, ['unemploy', 'jobless'])) {
    key = 'unemployment'; label = 'highest unemployment rate'; format = (s) => fmt.pct(s.unemployment, 1);
  } else if (has(q, ['fail'])) {
    key = 'failures_since_2008'; label = 'most bank failures since 2008'; format = (s) => `${s.failures_since_2008} failures`;
  } else if (has(q, ['asset', 'largest', 'biggest', 'most bank'])) {
    key = 'assets_bn'; label = 'most bank assets'; format = (s) => fmt.bn(s.assets_bn);
  } else {
    key = 'high_risk_share'; label = 'highest share of banks in the national top 10% of model scores (states with at least 10 banks)';
    format = (s) => `${fmt.pct(s.high_risk_share, 0)} of ${s.banks} banks`; filter = (s) => s.banks >= 10;
  }
  const top = rows.filter((s) => s[key] !== null && s[key] !== undefined && filter(s)).sort((a, b) => b[key] - a[key]).slice(0, 5);
  return answer([{ type: 'p', text: `States with the ${label}:` }, { type: 'list', ordered: true, items: top.map((s) => `${stateName(s)}: **${format(s)}**`) }],
    [{ label: 'State view', href: '#states' }], [`Tell me about ${stateName(top[0])}`]);
}

function topBanks(d, code) {
  let rows = d.banks.rows.filter((r) => !r[7]);
  if (code) rows = rows.filter((r) => lower(r[2]) === lower(STATE_NAMES[code]));
  const top = rows.slice().sort((a, b) => b[4] - a[4]).slice(0, 8);
  if (!top.length) return answer([{ type: 'p', text: `No scored banks found${code ? ` in ${STATE_NAMES[code]}` : ''}.` }]);
  return answer([
    { type: 'p', text: `Highest model percentiles${code ? ` in **${STATE_NAMES[code]}**` : ' nationally'} for the ${fmt.date(d.model.as_of_report_date)} report:` },
    { type: 'list', ordered: true, items: top.map((r) => `${r[1]} (${code ? fmt.bn(r[3]) : `${r[2]}, ${fmt.bn(r[3])}`}): **${pctile(r[5])}** percentile`) },
    { type: 'note', text: 'A high score is a statistical flag for further questions, not evidence of distress. Ask about any bank by name to see why it scored as it did.' },
  ], [{ label: 'Bank early warning', href: '#banks' }], [`Tell me about ${top[0][1]}`]);
}

function failuresAnswer(d, q) {
  const f = d.failures;
  const year = (q.match(/\b(20[0-2]\d)\b/) || [])[1];
  if (year) {
    const list = f.failures.filter((x) => x.fail_date.startsWith(year));
    const y = f.by_year.find((b) => String(b.year) === year);
    if (!list.length) return answer([{ type: 'p', text: `No FDIC-insured bank failures are recorded for ${year}.` }], [{ label: 'failures.json', href: `${SITE_DATA}failures.json` }]);
    const shown = list.slice().sort((a, b) => (b.assets_m || 0) - (a.assets_m || 0)).slice(0, 8);
    return answer([
      { type: 'p', text: `**${plural(list.length, 'bank', 'banks')}** failed in ${year}, with ${fmt.bn(y ? y.assets_bn : 0)} in total assets.${list.length > shown.length ? ' The largest:' : ''}` },
      { type: 'list', items: shown.map((x) => `${x.name} (${place(x.city_state)}), ${fmt.date(x.fail_date)}: ${x.assets_m === null ? 'assets not reported' : fmt.bn(x.assets_m / 1000)}`) },
    ], [{ label: 'Open data', href: '#data' }, { label: 'failures.json', href: `${SITE_DATA}failures.json` }],
    shown[0] ? [`How did ${shown[0].name} score?`] : []);
  }
  if (has(q, ['largest', 'biggest'])) {
    const top = f.failures.slice().sort((a, b) => (b.assets_m || 0) - (a.assets_m || 0)).slice(0, 8);
    return answer([{ type: 'p', text: 'Largest FDIC-insured bank failures since 2000, by assets:' },
      { type: 'list', ordered: true, items: top.map((x) => `${x.name}, ${fmt.date(x.fail_date)}: ${fmt.bn(x.assets_m / 1000)}`) }],
    [{ label: 'failures.json', href: `${SITE_DATA}failures.json` }], [`How did ${top[1]?.name || top[0].name} score?`]);
  }
  const recent = f.failures.slice(0, 6);
  const recentYears = f.by_year.slice(-5);
  return answer([
    { type: 'p', text: 'Most recent FDIC-insured bank failures:' },
    { type: 'list', items: recent.map((x) => `${x.name} (${place(x.city_state)}), ${fmt.date(x.fail_date)}`) },
    { type: 'p', text: `Failures per year: ${recentYears.map((b) => `${b.year}: ${b.failures}`).join(' · ')}.` },
  ], [{ label: 'Open data', href: '#data' }, { label: 'failures.json', href: `${SITE_DATA}failures.json` }],
  ['Which banks failed in 2023?', 'What are the largest bank failures?']);
}

function glossaryAnswer(entry) {
  const [, term, text] = entry;
  return answer([{ type: 'p', text: `**${term}**: ${text}` }], [{ label: 'Methodology', href: '#methodology' }], ['How does the bank model work?']);
}

function dataAnswer() {
  return answer([
    { type: 'p', text: 'Every number in ATLAS can be downloaded as JSON or CSV from the Open data & citation page. The files are rebuilt every Monday from the FDIC and Federal Reserve, and each release on GitHub keeps a frozen copy.' },
  ], [{ label: 'Open data & citation', href: '#data' }, { label: 'manifest.json', href: `${SITE_DATA}manifest.json` }], ['How do I cite ATLAS?']);
}

function aboutAnswer() {
  return answer([
    { type: 'p', text: 'ATLAS is an open, explainable early-warning application for U.S. financial stability developed by **Dr. Sampson Agyapong Atuahene**. It combines public data from the FDIC, the Federal Reserve System, the Bureau of Labor Statistics and the World Bank with models whose every output can be traced to its inputs.' },
  ], [{ label: 'About', href: '#about' }], ['What can you do?']);
}

// ------------------------------------------------------------------ lookup --
function findState(question) {
  const q = ` ${lower(question).replace(/[^a-z\s.]/g, ' ')} `;
  const names = Object.entries(STATE_NAMES).sort((a, b) => b[1].length - a[1].length);
  for (const [code, name] of names) {
    if (q.includes(` ${name.toLowerCase()} `) || q.includes(` ${name.toLowerCase()}?`)) {
      if (code === 'WA' && q.includes('washington d')) return 'DC';
      if (code === 'VA' && q.includes('west virginia')) continue;
      return code;
    }
  }
  if (q.includes(' d.c') || q.includes(' dc ')) return 'DC';
  const tokens = question.trim().split(/\s+/);
  if (tokens.length <= 3) {
    const ambiguous = new Set(['OK', 'IN', 'OR', 'ME', 'HI', 'US']);
    const code = tokens.map((t) => t.replace(/[^A-Za-z]/g, '')).find((t) => t.length === 2 && t === t.toUpperCase() && STATE_NAMES[t] && !ambiguous.has(t));
    if (code) return code.toUpperCase();
  }
  return null;
}

function significant(name) {
  return words(name).filter((w) => !STOP.has(w) && w.length > 1);
}

/** Banks (scored, failed, or out of scope) whose distinctive name words all appear in the question. */
export function findBanks(d, question, allowPartial = true) {
  const qWords = new Set(words(question));
  const qText = ` ${words(question).join(' ')} `;
  const certMatch = question.match(/\b(?:cert(?:ificate)?\s*#?\s*)?(\d{3,6})\b/i);
  const hits = [];
  const consider = (kind, item, name, assets) => {
    const sig = significant(name);
    if (!sig.length) return;
    if (sig.every((w) => qWords.has(w))) {
      const phrase = ` ${sig.join(' ')} `;
      hits.push({ kind, item, name, assets, strength: sig.length + (qText.includes(phrase) ? 0.5 : 0) });
    }
  };
  if (certMatch && !/\b20[0-2]\d\b/.test(certMatch[1])) {
    const cert = Number(certMatch[1]);
    const row = d.banks.rows.find((r) => r[0] === cert);
    if (row) return [{ kind: 'bank', item: row, name: row[1], strength: 99 }];
  }
  const candidates = [
    ...d.banks.rows.map((r) => ['bank', r, r[1], r[3]]),
    ...d.model.scope.excluded_latest.map((b) => ['excluded', b, b.name, b.assets_bn]),
    ...d.failures.failures.map((f) => ['failed', f, f.name, (f.assets_m || 0) / 1000]),
  ];
  candidates.forEach(([kind, item, name, assets]) => consider(kind, item, name, assets));
  if (!hits.length && allowPartial) {
    // Partial match on a distinctive first word, e.g. "JPMorgan" or "Goldman".
    const firstCount = {};
    candidates.forEach(([, , name]) => { const f = significant(name)[0]; if (f) firstCount[f] = (firstCount[f] || 0) + 1; });
    candidates.forEach(([kind, item, name, assets]) => {
      const f = significant(name)[0];
      if (f && f.length >= 5 && firstCount[f] <= 3 && qWords.has(f)) hits.push({ kind, item, name, assets, strength: 1.5 });
    });
  }
  hits.sort((a, b) => b.strength - a.strength || (b.assets || 0) - (a.assets || 0));
  if (!hits.length) return [];
  const best = hits[0].strength;
  return hits.filter((h) => h.strength === best);
}

const asksBank = (q) => has(q, [' bank', 'cert', 'trust', 'savings', 'fsb', 'ssb', 'n.a', 'risky', ' safe', 'score of', 'how did', 'percentile of']);
const wantsCurrentValue = (q) => has(q, ['current', 'latest', ' now', 'today', 'level', 'driving', 'value', 'reading', 'how high', 'how low']);

// ------------------------------------------------------------------- entry --
/**
 * Answer one question. `d` holds the loaded files:
 * { stress, model, banks, states, failures } (any may be missing if not loaded).
 */
export function respond(d, rawQuestion) {
  const question = (rawQuestion || '').trim().slice(0, 300);
  const q = ` ${lower(question)} `;
  if (!question || /^\s*(hi|hello|hey|help|start|menu|what can you do|who are you)[\s?!.]*$/i.test(question) || has(q, ['what can you', 'what do you do', 'how do i use', 'who are you'])) return help();
  if (has(q, ['thank'])) return answer([{ type: 'p', text: 'You\'re welcome. Ask me anything else about the ATLAS data.' }], [], SUGGESTIONS.slice(0, 3));
  if (has(q, ['who made', 'who built', 'who developed', 'author', 'about atlas', 'what is atlas', 'atuahene'])) return aboutAnswer();
  if (has(q, ['download', 'csv', 'json', 'api', 'dataset', 'open data', 'cite', 'citation', 'reference'])) return dataAnswer();

  const missing = (what) => answer([{ type: 'p', text: `The ${what} data could not be loaded right now, so I can't answer that. Please try again in a moment.` }]);

  // Definitions first: "what is / what does ... mean / define".
  if (has(q, ['what is', 'what are', 'what does', 'mean', 'define', 'definition', 'explain'])) {
    const g = GLOSSARY.find(([terms]) => has(q, terms));
    if (g && !wantsCurrentValue(q)) return glossaryAnswer(g);
  }

  // Stress.
  if (has(q, ['how is the stress', 'stress composite calculated', 'stress calculated', 'stress index work', 'composite work', 'composite calculated'])) {
    return d.stress ? stressMethod(d) : missing('stress');
  }
  if (has(q, ['stress', 'financial conditions', 'systemic', 'economy', 'economic conditions', 'recession', 'how risky is the', 'overall risk'])) {
    if (!d.stress) return missing('stress');
    const topic = STRESS_TOPICS.find(([terms]) => has(q, terms));
    if (topic && !has(q, ['stress level', 'overall', 'composite'])) return stressComponent(d, topic[1]) || stressOverview(d);
    return stressOverview(d);
  }

  // Model.
  if (has(q, ['model', 'accura', 'validat', 'auc', 'backtest', 'back-test', 'how does atlas', 'how do you score', 'methodology', 'features', 'inputs'])) {
    return d.model ? modelAnswer(d, q) : missing('bank model');
  }

  // Failures.
  if (has(q, ['fail', 'collapse', 'closed'])) {
    if (!d.failures || !d.model || !d.banks) return missing('failure');
    const stateCode = findState(question);
    if (has(q, ['which state', 'what state', 'states with', 'states have'])) return d.states ? stateRanking(d, q) : missing('state');
    const hits = findBanks(d, question).filter((h) => h.kind === 'failed');
    if (hits.length && !/\b20[0-2]\d\b/.test(question)) return failedBankAnswer(d, hits[0].item);
    if (stateCode && !/\b20[0-2]\d\b/.test(question) && d.states) return stateAnswer(d, stateCode);
    return failuresAnswer(d, q);
  }

  // Stress components named without the word "stress".
  const topic = STRESS_TOPICS.find(([terms]) => has(q, terms));

  // State rankings and highest-risk lists.
  if (has(q, ['which state', 'what state', 'states with', 'states have', 'rank states', 'top states'])) return d.states ? stateRanking(d, q) : missing('state');
  if (has(q, ['highest risk', 'highest-risk', 'riskiest', 'most risky', 'top risk', 'highest score', 'highest percentile', 'flagged'])) {
    return d.banks && d.model ? topBanks(d, findState(question)) : missing('bank');
  }

  if (topic && d.stress && !asksBank(q)) return stressComponent(d, topic[1]);
  const namedState = findState(question);
  if (namedState && d.states && !asksBank(q)) return stateAnswer(d, namedState);

  // A specific bank.
  if (d.banks && d.model && d.failures) {
    const shortQuery = words(question).length <= 3;
    const hits = findBanks(d, question, asksBank(q) || shortQuery);
    const strongEnough = hits.length && (asksBank(q) || hits[0].strength >= 2 || (shortQuery && hits[0].strength >= 1.5));
    if (strongEnough) {
      const scored = hits.filter((h) => h.kind === 'bank');
      if (hits[0].kind === 'excluded') {
        const b = hits[0].item;
        return answer([
          { type: 'p', text: `**${b.name}** (${money(b.assets_bn)} in assets) is not scored. The model covers banks with less than ${fmt.bn(d.model.scope.max_assets_bn)} in assets: the data hold almost no failures of banks this large, and they are assessed in the Federal Reserve's supervisory stress tests.` },
        ], [{ label: 'Bank early warning', href: '#banks' }], ['How does the bank model work?']);
      }
      if (scored.length === 1) return bankAnswer(d, scored[0].item);
      if (!scored.length && hits[0].kind === 'failed') return failedBankAnswer(d, hits[0].item);
      if (scored.length > 1) {
        return answer([
          { type: 'p', text: `I found ${plural(scored.length, 'bank', 'banks')} with that name. Which one do you mean?` },
          { type: 'list', items: scored.slice(0, 8).map((h) => `${h.item[1]}, ${h.item[2]} (FDIC certificate ${h.item[0]})`) },
        ], [], scored.slice(0, 3).map((h) => `Bank cert ${h.item[0]}`));
      }
    }
  }

  // A state.
  const stateCode = findState(question);
  if (stateCode) return d.states ? stateAnswer(d, stateCode) : missing('state');
  if (topic && d.stress) return stressComponent(d, topic[1]);

  // A definition asked without "what is".
  const g = GLOSSARY.find(([terms]) => has(q, terms));
  if (g) return glossaryAnswer(g);

  if (asksBank(q)) {
    return answer([{ type: 'p', text: 'I couldn\'t find that bank among FDIC-insured banks. Try its full legal name as it appears on FDIC BankFind, or its FDIC certificate number.' }],
      [{ label: 'Bank early warning', href: '#banks' }], ['Show the highest-risk banks in Texas']);
  }
  // Not in the ATLAS data: the chat panel adds a labelled Wikipedia summary.
  return {
    ...answer([
      { type: 'p', text: 'That isn\'t covered by the ATLAS data, so here is a short summary from Wikipedia instead.' },
    ], [], SUGGESTIONS.slice(0, 2)),
    web: question,
  };
}

export const FISI_FILES = { stress: 'stress.json', model: 'bank_model.json', banks: 'banks_latest.json', states: 'states.json', failures: 'failures.json' };
