// Explainability helpers for the weighted screening index.
//
// The screening index is a weighted average of 0–10 input scores, with weights
// renormalized over the inputs that have data. For each input this module
// reports three transparent quantities:
//   - contribution: points the input adds to the index (score × normalized weight)
//   - share: that contribution as a percentage of the whole index
//   - leave-one-out change: how much the index would move if the input were
//     removed and the remaining weights renormalized
// It also writes a plain-language note for each input and a one-paragraph
// summary. These describe the arithmetic of the index only; they are not
// causal estimates.

export function getBand(score) {
  if (score >= 7) return 'high';
  if (score >= 4) return 'moderate';
  return 'low';
}

function weightedScore(inputs) {
  const totalWeight = inputs.reduce((sum, input) => sum + input.weight, 0);
  if (!totalWeight) return null;
  return inputs.reduce((sum, input) => sum + input.score * input.weight, 0) / totalWeight;
}

/**
 * @param {Array<{name: string, score: number, weight: number, year?: number|string, valueLabel?: string}>} inputs
 */
export function explainIndex(inputs) {
  const usable = (inputs || []).filter(
    (input) => Number.isFinite(input.score) && Number.isFinite(input.weight) && input.weight > 0,
  );
  const score = weightedScore(usable);
  if (score === null) return { score: null, band: null, drivers: [], summary: '' };

  const totalWeight = usable.reduce((sum, input) => sum + input.weight, 0);
  const drivers = usable
    .map((input) => {
      const contribution = (input.score * input.weight) / totalWeight;
      const others = usable.filter((other) => other !== input);
      const withoutScore = others.length ? weightedScore(others) : null;
      const leaveOneOutChange = withoutScore === null ? null : withoutScore - score;
      return {
        ...input,
        contribution,
        share: score > 0 ? (contribution / score) * 100 : 0,
        withoutScore,
        leaveOneOutChange,
        band: getBand(input.score),
      };
    })
    .sort((left, right) => right.contribution - left.contribution)
    .map((driver) => ({ ...driver, note: describeDriver(driver, score) }));

  return { score, band: getBand(score), drivers, summary: summarize(score, drivers) };
}

function describeDriver(driver, score) {
  const reading = driver.valueLabel
    ? `${driver.name} at ${driver.valueLabel}${driver.year ? ` (${driver.year})` : ''}`
    : driver.name;
  const parts = [`${reading} scores ${driver.score.toFixed(1)}/10, ${driver.band} pressure.`];
  if (driver.leaveOneOutChange !== null) {
    const change = driver.leaveOneOutChange;
    if (driver.withoutScore.toFixed(1) === score.toFixed(1)) {
      parts.push(`Leaving it out would barely move the index (it stays at ${score.toFixed(1)}).`);
    } else {
      parts.push(
        `Leaving it out would ${change < 0 ? 'lower' : 'raise'} the index from ${score.toFixed(1)} to ${driver.withoutScore.toFixed(1)}.`,
      );
    }
  }
  return parts.join(' ');
}

function summarize(score, drivers) {
  if (!drivers.length) return '';
  const [top, second] = drivers;
  const lead = `The screening index is ${score.toFixed(1)}/10, ${getBand(score)} pressure, based on ${drivers.length} input${drivers.length > 1 ? 's' : ''}.`;
  const main = `${top.name} is the largest driver, accounting for ${top.share.toFixed(0)}% of the index`;
  const next = second ? `, followed by ${second.name} (${second.share.toFixed(0)}%).` : '.';
  const easing = drivers
    .filter((driver) => driver.leaveOneOutChange !== null && driver.withoutScore.toFixed(1) !== score.toFixed(1) && driver.leaveOneOutChange > 0)
    .sort((left, right) => right.leaveOneOutChange - left.leaveOneOutChange)[0];
  const relief = easing
    ? ` ${easing.name} is currently holding the index down: without it the index would be ${easing.withoutScore.toFixed(1)}.`
    : '';
  return `${lead} ${main}${next}${relief}`;
}
