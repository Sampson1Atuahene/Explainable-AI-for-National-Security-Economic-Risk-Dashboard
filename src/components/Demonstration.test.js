import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Demonstration from './Demonstration';

global.IS_REACT_ACT_ENVIRONMENT = true;

describe('Demonstration guide', () => {
  let container;
  let root;
  let onNavigate;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    onNavigate = jest.fn();
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('shows current readiness and links the walkthrough to working views', async () => {
    await act(async () => {
      root.render(
        <Demonstration
          assistantConfigured={false}
          coverage={7}
          fxData={{ date: '2026-11-27' }}
          fxError=""
          fxLoading={false}
          indicatorCount={10}
          lastRefreshed={new Date('2026-11-27T14:00:00Z')}
          onNavigate={onNavigate}
        />,
      );
    });

    expect(container.textContent).toContain('7 / 10 available');
    expect(container.textContent).toContain('Available · 2026-11-27');
    expect(container.textContent).toContain('live web search is not yet configured');

    await act(async () => {
      [...container.querySelectorAll('button')]
        .find((button) => button.textContent.includes('Open risk projections'))
        .click();
    });
    expect(onNavigate).toHaveBeenCalledWith('predictions');
  });
});
