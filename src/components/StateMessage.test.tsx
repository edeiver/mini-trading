import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { StateMessage } from './StateMessage';

const props = { title: 'Unable to load live prices', text: 'Check your connection.', icon: 'cloud-off' } as const;

describe('StateMessage', () => {
  it('shows the title and the text', async () => {
    await render(<StateMessage {...props} />);
    expect(screen.getByText('Unable to load live prices')).toBeOnTheScreen();
    expect(screen.getByText('Check your connection.')).toBeOnTheScreen();
  });

  it('shows Retry and calls onRetry once when it is passed', async () => {
    const onRetry = jest.fn();
    await render(<StateMessage {...props} onRetry={onRetry} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows no button without onRetry', async () => {
    await render(<StateMessage {...props} />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('announces politely when announce is set', async () => {
    await render(<StateMessage {...props} announce />);
    expect(screen.getByTestId('state-message')).toHaveProp('aria-live', 'polite');
  });

  it('does not announce by default', async () => {
    await render(<StateMessage {...props} />);
    expect(screen.getByTestId('state-message')).not.toHaveProp('aria-live', 'polite');
  });
});
