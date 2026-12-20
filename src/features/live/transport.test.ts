import { describe, expect, it, jest } from '@jest/globals';

import { ConfigError } from '../../services/http';
import { getSocketUrl } from './transport';

const mockConstants: { expoConfig: { hostUri?: string } } = { expoConfig: { hostUri: '192.168.1.20:8081' } };

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockConstants.expoConfig;
    },
  },
}));

describe('getSocketUrl', () => {
  it('uses the host of the dev server, the server port and the /ws path', () => {
    mockConstants.expoConfig = { hostUri: '192.168.1.20:8081' };
    expect(getSocketUrl()).toBe('ws://192.168.1.20:3000/ws');
  });

  it('throws ConfigError when the host is unknown (no fallback address)', () => {
    mockConstants.expoConfig = {};
    expect(() => getSocketUrl()).toThrow(ConfigError);
  });
});
