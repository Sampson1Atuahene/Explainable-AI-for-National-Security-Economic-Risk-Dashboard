import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import ResearchAssistant from './ResearchAssistant';

global.IS_REACT_ACT_ENVIRONMENT = true;

describe('ResearchAssistant', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    delete global.fetch;
  });

  it('sends a question to the configured endpoint and displays cited sources', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        answer: 'Financial stress has increased [1].',
        sources: [{ title: 'Financial stability report', url: 'https://example.com/report' }],
      }),
    });

    await act(async () => root.render(<ResearchAssistant apiUrl="https://worker.example/api/ask" />));
    await act(async () => container.querySelector('.assistant-launcher').click());
    const textarea = container.querySelector('#assistant-question');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')
        .set.call(textarea, 'What are the latest financial stability risks?');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      container.querySelector('.assistant-form').dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(global.fetch).toHaveBeenCalledWith(
      'https://worker.example/api/ask',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('latest financial stability risks'),
      }),
    );
    expect(container.textContent).toContain('Financial stress has increased [1].');
    expect(container.querySelector('a[href="https://example.com/report"]')).not.toBeNull();
  });

  it('discloses missing service configuration and prevents submission', async () => {
    await act(async () => root.render(<ResearchAssistant apiUrl="" />));
    await act(async () => container.querySelector('.assistant-launcher').click());

    expect(container.textContent).toContain('configure the secure assistant Worker URL');
    expect(container.querySelector('.assistant-send').disabled).toBe(true);
    expect(global.fetch).toBeUndefined();
  });
});
