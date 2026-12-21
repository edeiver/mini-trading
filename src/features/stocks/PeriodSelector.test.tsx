import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { PeriodSelector } from './PeriodSelector';

describe('PeriodSelector', () => {
  it('shows the four periods as tabs in a labelled group', async () => {
    await render(<PeriodSelector period="1D" onChange={jest.fn()} />);
    expect(screen.getByLabelText('Chart timeframe').props.accessibilityRole).toBe('tablist');
    expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual([
      '1D',
      '1W',
      '1M',
      '1Y',
    ]);
  });

  it('marks only the selected period as selected', async () => {
    await render(<PeriodSelector period="1M" onChange={jest.fn()} />);
    expect(screen.getByRole('tab', { name: '1M', selected: true })).toBeOnTheScreen();
    expect(screen.getAllByRole('tab', { selected: true })).toHaveLength(1);
  });

  it('tells the parent which period was pressed', async () => {
    const onChange = jest.fn();
    await render(<PeriodSelector period="1D" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('tab', { name: '1Y' }));
    expect(onChange).toHaveBeenCalledWith('1Y');
  });
});
