import {
  buildWidgetSummary,
  formatWidgetSummaryLine,
  truncateWidgetTitle,
} from '../src/utils/widgetSummary';

const TODAY = '2026-12-18';

describe('widget summary', () => {
  test('builds today/habit/daily counts and leaves room for +N more', () => {
    const summary = buildWidgetSummary({
      today: TODAY,
      maxItems: 3,
      habits: [
        { id: 'h1', title: 'Walk', active: true, createdAt: '2026-01-01T00:00:00.000Z' },
        { id: 'h2', title: 'Read', active: true, createdAt: '2026-01-02T00:00:00.000Z' },
        { id: 'h3', title: 'Old habit', active: false, createdAt: '2026-01-03T00:00:00.000Z' },
      ],
      habitLogs: [{ habitId: 'h1', date: TODAY }],
      tasks: [
        {
          id: 'd1',
          title: 'Pay bill',
          type: 'daily',
          startDate: TODAY,
          endDate: TODAY,
          doneAt: null,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'd2',
          title: 'Done daily',
          type: 'daily',
          startDate: TODAY,
          endDate: TODAY,
          doneAt: '2026-12-18T10:00:00.000Z',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'w1',
          title: 'Weekly',
          type: 'weekly',
          startDate: '2026-12-14',
          endDate: '2026-12-20',
          doneAt: '2026-12-15T10:00:00.000Z',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'm1',
          title: 'Monthly',
          type: 'monthly',
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          doneAt: null,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'old',
          title: 'Yesterday',
          type: 'daily',
          startDate: '2026-12-17',
          endDate: '2026-12-17',
          doneAt: null,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    expect(summary.todayDone).toBe(2);
    expect(summary.todayTotal).toBe(4);
    expect(summary.weekDone).toBe(1);
    expect(summary.weekTotal).toBe(1);
    expect(summary.monthDone).toBe(0);
    expect(summary.monthTotal).toBe(1);
    expect(summary.items.map(item => item.key)).toEqual([
      'habit:h1',
      'habit:h2',
      'task:d1',
      'task:d2',
    ]);
    expect(summary.hiddenCount).toBe(1);
    expect(summary.empty).toBe(false);
  });

  test('reports empty state and formats the summary line', () => {
    const summary = buildWidgetSummary({
      today: TODAY,
      maxItems: 4,
      habits: [],
      habitLogs: [],
      tasks: [],
    });

    expect(summary.empty).toBe(true);
    expect(summary.hiddenCount).toBe(0);
    expect(formatWidgetSummaryLine(summary)).toBe(
      'Today 0/0  ·  Week 0/0  ·  Month 0/0',
    );
  });

  test('truncates long titles for RemoteViews rows', () => {
    expect(truncateWidgetTitle('Short', 10)).toBe('Short');
    expect(truncateWidgetTitle('A very long title for a widget row', 16)).toBe(
      'A very long tit…',
    );
  });
});
