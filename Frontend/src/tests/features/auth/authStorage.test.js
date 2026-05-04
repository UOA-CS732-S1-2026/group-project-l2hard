import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearStoredAuth, getStoredAuth, setStoredAuth } from '../../../features/auth/utils/authStorage.js';

describe('authStorage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(window, 'dispatchEvent').mockImplementation(() => true);
  });

  it('saves and reads auth data', () => {
    setStoredAuth({ token: 'token-1', user: { email: 'test@example.com' } }, { silent: true });

    expect(getStoredAuth()).toEqual({
      token: 'token-1',
      user: { email: 'test@example.com' },
    });
  });

  it('clears auth data', () => {
    setStoredAuth({ token: 'token-1', user: { email: 'test@example.com' } }, { silent: true });
    clearStoredAuth({ silent: true });

    expect(getStoredAuth()).toEqual({ token: '', user: null });
  });
});
