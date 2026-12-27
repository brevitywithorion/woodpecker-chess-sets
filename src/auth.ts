import { BASE_PATH } from './util';
import { BLIND_HIDDEN_PLIES_KEY } from './puzzle/ui';
import { BOARD_SIZE_STORAGE_KEY } from './board/size';
import { SOUND_STORAGE_KEY } from './board/sounds';
import { BOARD_THEME_STORAGE_KEY, PIECE_SET_STORAGE_KEY } from './board/themes';

// Keys this app writes to localStorage. Logout removes only these, so data
// stored by other apps on the same origin is kept.
const APP_STORAGE_KEYS = [
  BLIND_HIDDEN_PLIES_KEY,
  BOARD_THEME_STORAGE_KEY,
  PIECE_SET_STORAGE_KEY,
  SOUND_STORAGE_KEY,
  BOARD_SIZE_STORAGE_KEY,
];

const clearAppStorage = (): void => {
  try {
    for (const key of APP_STORAGE_KEYS) localStorage.removeItem(key);
  } catch {
    // Storage may be unavailable (private mode); nothing to clear.
  }
};

export interface Me {
  id: string;
  username: string;
  puzzleRating?: number;
  localRating?: number;
}

export const apiUrl = (path: string) => `${BASE_PATH}${path}`;

export const apiFetch = (path: string, options: RequestInit = {}): Promise<Response> => {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'fetch');
  return fetch(apiUrl(path), { credentials: 'same-origin', ...options, headers });
};

export class Auth {
  me?: Me;

  async init() {
    try {
      const [meRes, ratingRes, localRatingRes] = await Promise.all([
        apiFetch('/api/auth/me'),
        apiFetch('/api/auth/puzzle-rating'),
        apiFetch('/api/rating/overview'),
      ]);
      if (!meRes.ok) return;
      const user = (await meRes.json()) as { id: string; username: string };
      this.me = { ...user };
      if (ratingRes.ok) {
        const { rating } = (await ratingRes.json()) as { rating?: number };
        if (typeof rating === 'number') this.me.puzzleRating = rating;
      }
      if (localRatingRes.ok) {
        const { rating } = (await localRatingRes.json()) as { rating?: number };
        if (typeof rating === 'number') this.me.localRating = rating;
      }
    } catch (err) {
      console.error(err);
    }
  }

  // Keeps profile ratings in sync after a puzzle result was recorded.
  async refreshPuzzleRating(): Promise<void> {
    if (this.me) {
      try {
        const res = await apiFetch('/api/auth/puzzle-rating');
        if (res.ok) {
          const { rating } = (await res.json()) as { rating?: number };
          if (typeof rating === 'number') this.me.puzzleRating = rating;
        }
      } catch (err) {
        console.error(err);
      }
    }
    await this.refreshLocalRating();
  }

  async refreshLocalRating(): Promise<void> {
    if (!this.me) return;
    try {
      const res = await apiFetch('/api/rating/overview');
      if (!res.ok) return;
      const { rating } = (await res.json()) as { rating?: number };
      if (typeof rating === 'number') this.me.localRating = rating;
    } catch (err) {
      console.error(err);
    }
  }

  async login() {
    location.href = apiUrl('/api/auth/login');
  }

  async logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    clearAppStorage();
    this.me = undefined;
  }
}
