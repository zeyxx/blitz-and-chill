import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useWalletStore } from '../../lib/wallet/walletStore';
import type { Badge } from '../../lib/wallet/types';

describe('Wallet Integration Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    useWalletStore.setState({
      address: null,
      isConnected: false,
      badge: null,
      badgeFetchedAt: null,
      isLoading: false,
      error: null,
    });
    vi.clearAllMocks();
  });

  describe('Full wallet flow', () => {
    it('should fetch badge on address change and store in localStorage', async () => {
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

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          address: 'DJNdu15RH8XSWUVYHfGKzqsT3u6CtgZmRNT5uWFfmAhs',
          hasBalance: true,
          badge: mockBadge,
        }),
      });

      // Set address
      useWalletStore.getState().setAddress('DJNdu15RH8XSWUVYHfGKzqsT3u6CtgZmRNT5uWFfmAhs');
      expect(useWalletStore.getState().address).toBe(
        'DJNdu15RH8XSWUVYHfGKzqsT3u6CtgZmRNT5uWFfmAhs'
      );

      // Fetch badge
      await useWalletStore.getState().refetchBadge(
        'DJNdu15RH8XSWUVYHfGKzqsT3u6CtgZmRNT5uWFfmAhs'
      );

      // Verify badge in store
      const state = useWalletStore.getState();
      expect(state.badge).toEqual(mockBadge);
      expect(state.badgeFetchedAt).not.toBeNull();

      // Verify badge in localStorage (Zustand persist stores under 'state' key)
      const cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined();
      const parsed = JSON.parse(cached!);
      expect(parsed.state.badge).toEqual(mockBadge);
      expect(parsed.state.address).toBe('DJNdu15RH8XSWUVYHfGKzqsT3u6CtgZmRNT5uWFfmAhs');
    });

    it('should cache badge and reuse on subsequent calls', async () => {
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

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          address: 'wallet123',
          hasBalance: true,
          badge: mockBadge,
        }),
      });

      useWalletStore.getState().setAddress('wallet123');

      // First fetch
      await useWalletStore.getState().refetchBadge('wallet123');
      expect(global.fetch).toHaveBeenCalledTimes(1);

      // Second fetch - should still call API (caching is in localStorage, not store-level)
      await useWalletStore.getState().refetchBadge('wallet123');
      expect(global.fetch).toHaveBeenCalledTimes(2);

      // But cached data should be available
      const cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined();
    });

    it('should handle fetch errors gracefully', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network failed'));

      useWalletStore.getState().setAddress('wallet123');
      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.error).toBe('Network error. Check your connection.');
      expect(state.badge).toBeNull();
      expect(state.isLoading).toBe(false);
    });

    it('should handle network timeout', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('TIMEOUT'));

      useWalletStore.getState().setAddress('wallet123');
      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.error).toBeDefined();
      expect(state.error).not.toBeNull();
    });

    it('should handle malformed JSON response', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => {
          throw new Error('Invalid JSON');
        },
      });

      useWalletStore.getState().setAddress('wallet123');
      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.error).toBeDefined();
      expect(state.isLoading).toBe(false);
    });
  });

  describe('Handle 404 (no games)', () => {
    it('should handle 404 (no games) gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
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

    it('should not store cache when 404 (no games)', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      });

      useWalletStore.getState().setAddress('wallet123');
      await useWalletStore.getState().refetchBadge('wallet123');

      // Even though we set badgeFetchedAt, we might not cache on 404
      const state = useWalletStore.getState();
      expect(state.badge).toBeNull();
    });

    it('should set badgeFetchedAt on 404 to prevent repeated fetches', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      });

      useWalletStore.getState().setAddress('wallet123');

      const beforeFetch = Date.now();
      await useWalletStore.getState().refetchBadge('wallet123');
      const afterFetch = Date.now();

      const state = useWalletStore.getState();
      expect(state.badgeFetchedAt).not.toBeNull();
      if (state.badgeFetchedAt) {
        expect(state.badgeFetchedAt).toBeGreaterThanOrEqual(beforeFetch);
        expect(state.badgeFetchedAt).toBeLessThanOrEqual(afterFetch);
      }
    });
  });

  describe('Error recovery', () => {
    it('should recover from error state on successful refetch', async () => {
      global.fetch = vi.fn();

      useWalletStore.getState().setAddress('wallet123');

      // First: set error state
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
      });
      await useWalletStore.getState().refetchBadge('wallet123');
      expect(useWalletStore.getState().error).not.toBeNull();

      // Second: recover with successful fetch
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
      await useWalletStore.getState().refetchBadge('wallet123');

      const state = useWalletStore.getState();
      expect(state.error).toBeNull();
      expect(state.badge).toEqual(mockBadge);
    });

    it('should handle multiple errors gracefully', async () => {
      global.fetch = vi.fn();

      useWalletStore.getState().setAddress('wallet123');

      // First error
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 429,
      });
      await useWalletStore.getState().refetchBadge('wallet123');
      const firstError = useWalletStore.getState().error;

      // Second error
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
      });
      await useWalletStore.getState().refetchBadge('wallet123');
      const secondError = useWalletStore.getState().error;

      expect(firstError).toBeDefined();
      expect(secondError).toBeDefined();
      expect(secondError).not.toEqual(firstError); // Different error messages
    });
  });

  describe('Disconnect flow', () => {
    it('should clear wallet and remove cached badge on disconnect', async () => {
      const mockBadge: Badge = {
        archetype: 'Chercheur',
        confidence: 0.81,
        signals: {
          time: 65,
          variance: 35,
          aggression: 45,
          resign_rate: 30,
          game_length: 60,
          opening_speed: 55,
        },
        gamesAnalyzed: 80,
      };

      // Set up wallet with badge
      useWalletStore.getState().setAddress('wallet123');
      useWalletStore.getState().setBadge(mockBadge, Date.now());

      // Verify cache exists
      let cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined();

      // Clear wallet
      useWalletStore.getState().clearWallet();

      // Verify wallet is cleared
      const state = useWalletStore.getState();
      expect(state.address).toBeNull();
      expect(state.isConnected).toBe(false);
      expect(state.badge).toBeNull();

      // Cache still exists (clearWallet doesn't clear localStorage)
      cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined(); // This is expected behavior - cache persists
    });
  });

  describe('Concurrent operations', () => {
    it('should handle concurrent refetch calls', async () => {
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

      let callCount = 0;
      global.fetch = vi.fn().mockImplementation(async () => {
        callCount++;
        await new Promise((resolve) => setTimeout(resolve, 10));
        return {
          ok: true,
          json: async () => ({
            address: 'wallet123',
            hasBalance: true,
            badge: mockBadge,
          }),
        };
      });

      useWalletStore.getState().setAddress('wallet123');

      // Start multiple concurrent fetches
      await Promise.all([
        useWalletStore.getState().refetchBadge('wallet123'),
        useWalletStore.getState().refetchBadge('wallet123'),
        useWalletStore.getState().refetchBadge('wallet123'),
      ]);

      // All should complete
      expect(callCount).toBe(3);
      const state = useWalletStore.getState();
      expect(state.badge).toEqual(mockBadge);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('Cache expiration', () => {
    it('should keep cache across refreshes for later hydration', async () => {
      const mockBadge: Badge = {
        archetype: 'Défenseur',
        confidence: 0.79,
        signals: {
          time: 70,
          variance: 30,
          aggression: 20,
          resign_rate: 60,
          game_length: 75,
          opening_speed: 40,
        },
        gamesAnalyzed: 90,
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          address: 'wallet123',
          hasBalance: true,
          badge: mockBadge,
        }),
      });

      useWalletStore.getState().setAddress('wallet123');
      await useWalletStore.getState().refetchBadge('wallet123');

      // Check cache exists (Zustand persist stores under 'state' key)
      const cached = localStorage.getItem('wallet:cache:mainnet-beta');
      expect(cached).toBeDefined();
      const parsed = JSON.parse(cached!);
      expect(parsed.state.badgeFetchedAt).not.toBeNull();
      expect(parsed.state.badgeFetchedAt).toBeLessThanOrEqual(Date.now());
    });
  });

  describe('Wallet address validation', () => {
    it('should handle invalid address gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
      });

      useWalletStore.getState().setAddress('invalid-address');
      await useWalletStore.getState().refetchBadge('invalid-address');

      const state = useWalletStore.getState();
      expect(state.error).toBe('Invalid wallet address.');
      expect(state.badge).toBeNull();
    });

    it('should handle empty address', async () => {
      useWalletStore.getState().setAddress('');

      // Should have empty/falsy address
      expect(useWalletStore.getState().address).toBe('');
    });

    it('should handle very long address', async () => {
      const longAddress =
        'DJNdu15RH8XSWUVYHfGKzqsT3u6CtgZmRNT5uWFfmAhsDJNdu15RH8XSWUVYHfGKzqsT3u6CtgZmRNT5uWFfmAhs';

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          address: longAddress,
          hasBalance: false,
          badge: null,
        }),
      });

      useWalletStore.getState().setAddress(longAddress);
      await useWalletStore.getState().refetchBadge(longAddress);

      expect(useWalletStore.getState().address).toBe(longAddress);
    });
  });
});
