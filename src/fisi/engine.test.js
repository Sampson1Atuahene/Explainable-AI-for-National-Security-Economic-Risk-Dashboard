import { respond, findBanks } from './engine';
import sample from './__fixtures__/atlas_sample.json';

const text = (a) => a.blocks.map((b) => [b.title, b.text, ...(b.items || [])].filter(Boolean).join(' ')).join(' ').replace(/\*\*/g, '');
const ask = (q, d = sample) => text(respond(d, q));

describe('FISI answer engine', () => {
  test('introduces itself', () => {
    expect(ask('hi')).toMatch(/I am FISI/);
    expect(ask('')).toMatch(/I am FISI/);
  });

  test('reports the stress composite with its month and band', () => {
    const a = ask('WHAT IS THE STRESS LEVEL');
    expect(a).toMatch(/standard deviations/);
    expect(a).toMatch(new RegExp(sample.stress.composite.band));
    expect(respond(sample, 'stress level').sources.some((s) => s.href.endsWith('stress.json'))).toBe(true);
  });

  test('explains a single stress indicator', () => {
    expect(ask('What is driving the yield curve signal?')).toMatch(/Treasury/);
    expect(ask('what is the inflation reading')).toMatch(/Inflation/);
  });

  test('describes model validation from the published numbers', () => {
    const a = ask('How was the bank model validated?');
    expect(a).toContain(sample.model.validation.roc_auc.toFixed(3));
    expect(a).toContain(sample.model.validation.test_period);
  });

  test('looks up a bank by name and by certificate number', () => {
    expect(ask('United Fidelity Bank')).toMatch(/FDIC certificate 29566/);
    expect(ask('Bank cert 29566')).toMatch(/failed on/);
    expect(ask('How risky is Ally Bank?')).toMatch(/percentile/);
  });

  test('asks which bank when a name is shared', () => {
    expect(ask('citizens bank')).toMatch(/Which one do you mean/);
  });

  test('explains that the largest banks are out of scope', () => {
    expect(ask('Is JPMorgan safe?')).toMatch(/not scored/);
  });

  test('answers about failed banks with the case study', () => {
    const a = ask('How did Silicon Valley Bank score?');
    expect(a).toMatch(/failed on Mar 10, 2023/);
    expect(a).toMatch(/percentile of that quarter/);
  });

  test('lists failures for a year', () => {
    expect(ask('Which banks failed in 2023?')).toMatch(/5 banks failed in 2023/);
  });

  test('profiles states by name and two-letter code, without confusing banks', () => {
    expect(ask('Tell me about Georgia')).toMatch(/^Georgia, bank data/);
    expect(ask('TX')).toMatch(/^Texas/);
    expect(ask('West Virginia')).toMatch(/^West Virginia/);
    expect(ask('tell me about virginia')).toMatch(/^Virginia/);
    expect(ask('District of Columbia')).toMatch(/^District of Columbia/);
  });

  test('ranks states and lists high-risk banks', () => {
    expect(ask('Which state has the most bank failures since 2008?')).toMatch(/States with the most bank failures/);
    expect(ask('Show the highest-risk banks in Texas')).toMatch(/Highest model percentiles in Texas/);
  });

  test('defines terms', () => {
    expect(ask('What does TreeSHAP mean?')).toMatch(/^TreeSHAP:/);
    expect(ask('what is a z-score')).toMatch(/^Z-score:/);
  });

  test('hands questions outside its data to Wikipedia', () => {
    const a = respond(sample, 'What is the FDIC?');
    expect(a.web).toBe('What is the FDIC?');
    expect(text(a)).toMatch(/isn't covered by the ATLAS data/);
    expect(respond(sample, 'Tell me about Georgia').web).toBeUndefined();
  });

  test('says so when a data file is missing instead of guessing', () => {
    expect(ask('stress level', { ...sample, stress: null })).toMatch(/could not be loaded/);
  });

  test('bank matching requires every distinctive word of the name', () => {
    expect(findBanks(sample, 'what is the inflation reading', false)).toHaveLength(0);
  });
});
