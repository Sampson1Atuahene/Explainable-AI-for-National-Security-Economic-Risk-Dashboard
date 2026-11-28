import React from 'react';
import { AlertTriangle, ArrowRight, Calculator, Clock3 } from 'lucide-react';
import { FigureExplanation } from './FigureExplanation';
import { predictScreening } from '../utils/prediction';

function getTone(score) {
  if (score >= 7) return 'high';
  if (score >= 4) return 'medium';
  return 'low';
}

function formatProjection(projection) {
  if (!Number.isFinite(projection.projectedValue)) return 'No data';
  if (projection.unit === '%') return `${projection.projectedValue.toFixed(projection.decimals)}%`;
  return `${projection.projectedValue.toFixed(projection.decimals)} ${projection.unit}`;
}

function Predictions({ indicatorData, geographyName }) {
  const [horizon, setHorizon] = React.useState(1);
  const forecast = React.useMemo(
    () => predictScreening(indicatorData, horizon),
    [indicatorData, horizon],
  );
  const tone = forecast.score === null ? '' : getTone(forecast.score);

  return (
    <section className="predictions-page" aria-label="Predictive screening">
      <section className="panel forecast-controls">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">PREDICTIVE SCREENING</p>
            <h2>Project the current macro-financial trend</h2>
          </div>
          <div className="forecast-horizon" role="group" aria-label="Prediction horizon">
            {[1, 3, 5].map((years) => (
              <button
                aria-pressed={horizon === years}
                className={horizon === years ? 'selected' : ''}
                key={years}
                onClick={() => setHorizon(years)}
                type="button"
              >
                {years}Y
              </button>
            ))}
          </div>
        </div>
        <p className="horizon-explanation">
          These projections support Dr. Atuahene’s proposed economic-risk research by extrapolating up to ten annual public observations.
          They are not a trained, calibrated or back-tested crisis model and do not replace institution-specific analysis.
        </p>
      </section>

      <div className="forecast-summary-grid">
        <article className={`signal-card forecast-card ${tone}`}>
          <div className="card-topline"><span>PROJECTED SCREENING SIGNAL</span><FigureExplanation title="Projected screening signal" label="Explain projected screening signal">A heuristic score from 0 to 10 calculated by applying the existing indicator risk rules to linear-trend projections. It is experimental trend extrapolation—not a validated crisis probability, bank-specific prediction, or calibrated forecast.</FigureExplanation></div>
          <div className="signal-number">
            {forecast.score === null ? 'N/A' : forecast.score.toFixed(1)}<small>{forecast.score === null ? '' : '/ 10'}</small>
          </div>
          <div className="signal-foot">
            {forecast.score === null
              ? 'Insufficient trend data'
              : `${tone.toUpperCase()} · projected ${forecast.projections[0]?.targetYear || horizon}`}
          </div>
          <div className="signal-progress"><span style={{ width: `${forecast.score === null ? 0 : forecast.score * 10}%` }} /></div>
        </article>
        <article className="summary-card forecast-method-card">
          <div className="card-topline"><span>LOCATION</span><Clock3 size={16} /></div>
          <div className="forecast-location">{geographyName}</div>
          <div className="summary-foot">Trend extrapolation horizon: {horizon} year{horizon === 1 ? '' : 's'}.</div>
        </article>
        <article className="summary-card forecast-method-card">
          <div className="card-topline"><span>TREND COVERAGE</span><Calculator size={16} /></div>
          <div className="summary-value">{forecast.coverage}<small> / 7</small></div>
          <div className="summary-foot">Scored series with sufficient annual history.</div>
        </article>
      </div>

      <section className="panel forecast-table-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">INDICATOR PROJECTIONS</p>
            <h2>Projected values</h2>
          </div>
        </div>
        {forecast.projections.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>INDICATOR</th><th>LATEST</th><th></th><th>PROJECTED</th><th>TARGET</th><th>TREND</th><th>FIT R²</th></tr>
              </thead>
              <tbody>
                {forecast.projections.map((projection) => (
                  <tr key={projection.key}>
                    <td><strong>{projection.name}</strong></td>
                    <td>{projection.latestValue === null ? 'No data' : `${projection.latestValue.toFixed(projection.decimals)}${projection.unit === '%' ? '%' : ` ${projection.unit}`}`}<small className="forecast-period">{projection.latestYear}</small></td>
                    <td><ArrowRight size={14} /></td>
                    <td className="value-cell"><FigureExplanation title={`${projection.name} projection`} label={`Explain ${projection.name} projection`}>The displayed estimate extrapolates the latest up to ten annual observations with a least-squares line. The annual trend is {projection.trend.toFixed(projection.decimals)} {projection.unit} per year (R² {projection.rSquared.toFixed(2)}); this fit statistic is not a forecast confidence interval. Missing data are not imputed.</FigureExplanation> {formatProjection(projection)}</td>
                    <td>{projection.targetYear}</td>
                    <td>{projection.trend >= 0 ? '+' : ''}{projection.trend.toFixed(projection.decimals)} / yr</td>
                    <td>{projection.rSquared.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">No scored indicator history is available for projection.</div>
        )}
      </section>

      <section className="forecast-warning">
        <AlertTriangle size={17} />
        <div>
          <strong>Forecast use warning</strong>
          <p>Long-range extrapolation may be highly unreliable, especially for short or volatile series. Missing observations are not imputed and source revisions can change results. Do not use this view for solvency, credit or investment decisions.</p>
        </div>
      </section>
    </section>
  );
}

export default Predictions;
