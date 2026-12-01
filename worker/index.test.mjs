import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('./index.js', import.meta.url), 'utf8');
const { default: worker } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
);

const portfolio = [
  {
    id: 'DEMO-001',
    sector: 'Commercial real estate',
    geography: 'United States',
    currency: 'USD',
    exposureUsd: 420_000_000,
    riskScore: 78,
  },
  {
    id: 'DEMO-002',
    sector: 'Business lending',
    geography: 'United States',
    currency: 'USD',
    exposureUsd: 310_000_000,
    riskScore: 64,
  },
];

function createDb() {
  const audit = [];
  return {
    audit,
    prepare(query) {
      return {
        bind(...values) {
          return { query, values };
        },
        async all() {
          if (query.includes('demo_exposures')) return { results: portfolio };
          if (query.includes('demo_audit')) return { results: audit };
          throw new Error('Unexpected query');
        },
      };
    },
    async batch(statements) {
      const [insert] = statements;
      audit.push({
        id: insert.values[0],
        createdAt: insert.values[1],
        rules: insert.values[2],
        alertCount: insert.values[3],
      });
    },
  };
}

function createEnv() {
  return {
    ATLAS_DB: createDb(),
    RATE_LIMITER: { async limit() { return { success: true }; } },
    ALLOWED_ORIGINS: 'https://example.test',
  };
}

test('portfolio endpoint returns synthetic demo data and default thresholds', async () => {
  const response = await worker.fetch(
    new Request('https://api.example.test/api/demo/portfolio', {
      headers: { Origin: 'https://example.test' },
    }),
    createEnv(),
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.synthetic, true);
  assert.equal(body.portfolio.length, 2);
  assert.equal(body.thresholds[0].minimum, 70);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://example.test');
});

test('analysis applies validated thresholds and records bounded audit metadata', async () => {
  const env = createEnv();
  const response = await worker.fetch(
    new Request('https://api.example.test/api/demo/analyze', {
      method: 'POST',
      headers: {
        Origin: 'https://example.test',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ thresholds: [{ metric: 'riskScore', minimum: 70 }] }),
    }),
    env,
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.synthetic, true);
  assert.equal(body.alerts.length, 1);
  assert.equal(body.alerts[0].exposureId, 'DEMO-001');
  assert.equal(env.ATLAS_DB.audit.length, 1);
  assert.equal(env.ATLAS_DB.audit[0].alertCount, 1);
});

test('analysis rejects unsupported or out-of-range thresholds', async () => {
  const response = await worker.fetch(
    new Request('https://api.example.test/api/demo/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ thresholds: [{ metric: 'accountNumber', minimum: 1 }] }),
    }),
    createEnv(),
  );

  assert.equal(response.status, 400);
});

test('audit endpoint returns the recent shared demo analyses', async () => {
  const env = createEnv();
  env.ATLAS_DB.audit.push({
    id: 'analysis-1',
    createdAt: '2026-12-01T00:00:00.000Z',
    rules: '[{"metric":"riskScore","minimum":70}]',
    alertCount: 1,
  });
  const response = await worker.fetch(
    new Request('https://api.example.test/api/demo/audit', {
      headers: { Origin: 'https://example.test' },
    }),
    env,
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.synthetic, true);
  assert.equal(body.entries[0].id, 'analysis-1');
  assert.equal(body.entries[0].alertCount, 1);
  assert.deepEqual(body.entries[0].rules, [{ metric: 'riskScore', minimum: 70 }]);
});

test('unknown demo routes return 404', async () => {
  const response = await worker.fetch(
    new Request('https://api.example.test/api/demo/private'),
    createEnv(),
  );
  assert.equal(response.status, 404);
});
