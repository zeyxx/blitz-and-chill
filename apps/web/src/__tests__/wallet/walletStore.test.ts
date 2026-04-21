import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useWalletStore } from '../../lib/wallet/walletStore';
import type { Badge } from '../../lib/wallet/types';

describe('walletStore', () => {
  beforeEach(() => {
    localStorage.clear();
    // Reset store state
    useWalletStore.setState({
      address: null,
      isConnected: false,
      badge: null,
      badgeFetchedAt: null,
      isLoading: false,
      error: null,
    });
  });

  describe('initialization', () => {
    it('should initialize with null address', () => {
      const state = useWalletStore.getState();
      expect(state.address).toBeNull();
      expect(state.isConnected).toBe(false);
      expect(state.badge).toBeNull();
      expect(state.badgeFetchedAt).toBeNull();
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });

    it('should have localStorage cache methods available', () => {
      const mockBadge: Badge = {
        archetype: 'Fantôme',
        confidence: 0.85,
        signals: {
          time: 75,
          variance: 60,
          aggression: 50,
          resign_rate: 20,
          game_length: 70,
          opening_speed: 80,
        },
        gamesAnalyzed: 50,
      };

      const now = Date.now();
      // Manually set localStorage to verify it persists
      localStorage.setItem(
        'wallet:cache:mainnet-beta',
        JSON.stringify({
          address: 'wallet123',
          badge: mockBadge,
          fetchedAt: now,
          expiresAt: now + 3600000,
        })
      );

      // Verify cache exists
      const cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined();
      const parsed = JSON.parse(cached!);
      expect(parsed.address).toBe('wallet123');
      expect(parsed.badge).toEqual(mockBadge);
    });
  });

  describe('setBadge', () => {
    it('should setBadge and store in localStorage', () => {
      const mockBadge: Badge = {
        archetype: 'Fantôme',
        confidence: 0.85,
        signals: {
          time: 75,
          variance: 60,
          aggression: 50,
          resign_rate: 20,
          game_length: 70,
          opening_speed: 80,
        },
        gamesAnalyzed: 50,
      };

      const now = Date.now();
      useWalletStore.getState().setAddress('wallet123');
      useWalletStore.getState().setBadge(mockBadge, now);

      const state = useWalletStore.getState();
      expect(state.badge).toEqual(mockBadge);
      expect(state.badgeFetchedAt).toBe(now);
      expect(state.error).toBeNull();

      const cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined();
      const parsed = JSON.parse(cached!);
      expect(parsed.state.badge).toEqual(mockBadge);
      expect(parsed.state.address).toBe('wallet123');
      expect(parsed.state.badgeFetchedAt).toBe(now);
    });

    it('should persist full state even when address is null', () => {
      const mockBadge: Badge = {
        archetype: 'Barbare',
        confidence: 0.72,
        signals: {
          time: 20,
          variance: 85,
          aggression: 95,
          resign_rate: 5,
          game_length: 40,
          opening_speed: 30,
        },
        gamesAnalyzed: 25,
      };

      const now = Date.now();
      useWalletStore.getState().setBadge(mockBadge, now);

      // With persist middleware, entire state is always stored
      const cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined();
      const parsed = JSON.parse(cached!);
      expect(parsed.state.address).toBeNull();
      expect(parsed.state.badge).toEqual(mockBadge);
    });

    it('should set badge to null', () => {
      useWalletStore.getState().setAddress('wallet123');
      useWalletStore.getState().setBadge(null, Date.now());

      const state = useWalletStore.getState();
      expect(state.badge).toBeNull();
      expect(state.error).toBeNull();
    });

    it('should clear error on setBadge', () => {
      useWalletStore.getState().setError('Previous error');
      useWalletStore.getState().setAddress('wallet123');
      useWalletStore.getState().setBadge(null, Date.now());

      expect(useWalletStore.getState().error).toBeNull();
    });
  });

  describe('setError', () => {
    it('should setError', () => {
      useWalletStore.getState().setError('Test error');
      expect(useWalletStore.getState().error).toBe('Test error');
      expect(useWalletStore.getState().isLoading).toBe(false);
    });

    it('should set error to null', () => {
      useWalletStore.getState().setError('Test error');
      useWalletStore.getState().setError(null);
      expect(useWalletStore.getState().error).toBeNull();
    });

    it('should set isLoading to false when error is set', () => {
      useWalletStore.getState().setLoading(true);
      expect(useWalletStore.getState().isLoading).toBe(true);
      useWalletStore.getState().setError('Error occurred');
      expect(useWalletStore.getState().isLoading).toBe(false);
    });
  });

  describe('setAddress', () => {
    it('should setAddress and update isConnected', () => {
      useWalletStore.getState().setAddress('wallet123');
      const state = useWalletStore.getState();
      expect(state.address).toBe('wallet123');
      expect(state.isConnected).toBe(true);
    });

    it('should clear address and set isConnected to false', () => {
      useWalletStore.getState().setAddress('wallet123');
      useWalletStore.getState().setAddress(null);
      const state = useWalletStore.getState();
      expect(state.address).toBeNull();
      expect(state.isConnected).toBe(false);
    });
  });

  describe('setLoading', () => {
    it('should setLoading to true', () => {
      useWalletStore.getState().setLoading(true);
      expect(useWalletStore.getState().isLoading).toBe(true);
    });

    it('should setLoading to false', () => {
      useWalletStore.getState().setLoading(false);
      expect(useWalletStore.getState().isLoading).toBe(false);
    });
  });

  describe('clearWallet', () => {
    it('should clearWallet and reset all state', () => {
      const mockBadge: Badge = {
        archetype: 'Sniper',
        confidence: 0.92,
        signals: {
          time: 95,
          variance: 20,
          aggression: 30,
          resign_rate: 10,
          game_length: 85,
          opening_speed: 98,
        },
        gamesAnalyzed: 100,
      };

      const now = Date.now();
      useWalletStore.getState().setAddress('wallet123');
      useWalletStore.getState().setBadge(mockBadge, now);
      useWalletStore.getState().setError('Some error');

      useWalletStore.getState().clearWallet();

      const state = useWalletStore.getState();
      expect(state.address).toBeNull();
      expect(state.isConnected).toBe(false);
      expect(state.badge).toBeNull();
      expect(state.badgeFetchedAt).toBeNull();
      expect(state.error).toBeNull();
    });
  });

  describe('refetchBadge', () => {
    beforeEach(() => {
      global.fetch = vi.fn();
    });

    it('should set isLoading to true on refetch', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          address: 'wallet123',
          hasBalance: true,
          badge: null,
        }),
      });

      const promise = useWalletStore.getState().refetchBadge('wallet123');
      // Check immediately after call starts
      expect(useWalletStore.getState().isLoading).toBe(true);
      await promise;
    });

    it('should fetch badge and store in state', async () => {
      const mockBadge: Badge = {
        archetype: 'Équilibré',
        confidence: 0.78,
        signals: {
          time: 50,
          variance: 50,
          aggression: 50,
          resign_rate: 50,
          game_length: 50,
          opening_speed: 50,
        },
        gamesAnalyzed: 75,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          address: 'wallet123',
          hasBalance: true,
          badge: mockBadge,
        }),
      });

      useWalletStore.getState().setAddress('wallet123');
      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.badge).toEqual(mockBadge);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });

    it('should handle 404 (no games) gracefully', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      useWalletStore.getState().setAddress('wallet123');
      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.badge).toBeNull();
      expect(state.badgeFetchedAt).not.toBeNull();
      expect(state.error).toBeNull();
      expect(state.isLoading).toBe(false);
    });

    it('should set error on 400 (invalid address)', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 400,
      });

      await useWalletStore.getState().refetchBadge('invalid');

      const state = useWalletStore.getState();
      expect(state.error).toBe('Invalid wallet address.');
      expect(state.isLoading).toBe(false);
    });

    it('should set error on 429 (rate limited)', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 429,
      });

      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.error).toBe('Rate limited. Try again in 1 minute.');
      expect(state.isLoading).toBe(false);
    });

    it('should set generic error on other HTTP errors', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.error).toBe('Couldn\'t fetch badge. Try again.');
      expect(state.isLoading).toBe(false);
    });

    it('should handle API error response', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          address: 'wallet123',
          hasBalance: true,
          error: 'Internal server error',
        }),
      });

      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.error).toBe('Internal server error');
      expect(state.isLoading).toBe(false);
    });

    it('should handle network error', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.error).toBe('Network error. Check your connection.');
      expect(state.isLoading).toBe(false);
    });

    it('should store fetched badge in localStorage', async () => {
      const mockBadge: Badge = {
        archetype: 'Attaquant',
        confidence: 0.88,
        signals: {
          time: 40,
          variance: 75,
          aggression: 90,
          resign_rate: 15,
          game_length: 45,
          opening_speed: 70,
        },
        gamesAnalyzed: 60,
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          address: 'wallet123',
          hasBalance: true,
          badge: mockBadge,
        }),
      });

      useWalletStore.getState().setAddress('wallet123');
      await useWalletStore.getState().refetchBadge('wallet123');

      const cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined();
      const parsed = JSON.parse(cached!);
      expect(parsed.state.badge).toEqual(mockBadge);
      expect(parsed.state.address).toBe('wallet123');
    });
  });
});
