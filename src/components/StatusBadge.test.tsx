import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { lightColors } from '../theme';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('shows Syncing with the neutral colors', async () => {
    await render(<StatusBadge status="syncing" />);
    expect(screen.getByText('Syncing')).toHaveStyle({ color: lightColors.onSurfaceVariant });
  });

  it('shows Live with the gain colors', async () => {
    await render(<StatusBadge status="live" />);
    expect(screen.getByText('Live')).toHaveStyle({ color: lightColors.onGainContainer });
  });

  it('shows Offline with the error colors and says the feed is disconnected', async () => {
    await render(<StatusBadge status="offline" />);
    expect(screen.getByText('Offline')).toHaveStyle({ color: lightColors.onErrorContainer });
    expect(screen.getByLabelText('Market feed disconnected')).toBeOnTheScreen();
  });
});
