import { afterEach, describe, expect, it, vi } from 'vitest';
import { Auth } from './auth';

describe('Auth.logout', () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('removes only app-owned local-storage keys', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 200 })),
    );
    const appKeys = [
      'blind-hidden-plies',
      'woodpecker.boardTheme',
      'woodpecker.pieceSet',
      'woodpecker.soundEnabled',
      'woodpecker.boardSize',
    ];
    for (const key of appKeys) localStorage.setItem(key, 'x');
    localStorage.setItem('other-app.setting', 'keep');

    const auth = new Auth();
    auth.me = { id: '1', username: 'u' };
    await auth.logout();

    for (const key of appKeys) expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem('other-app.setting')).toBe('keep');
    expect(auth.me).toBeUndefined();
  });
});
