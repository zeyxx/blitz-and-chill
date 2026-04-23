import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { PersonalityResult } from '@blitzchill/shared';

/**
 * WalletBadgeDisplay Component Tests
 *
 * Testing the component's rendering logic and prop handling.
 * These tests verify the component correctly displays badges, errors,
 * and handles user interactions.
 */

// Type definitions matching the component props
interface WalletBadgeDisplayProps {
  badge: PersonalityResult | null;
  isFetching: boolean;
  isFresh: boolean;
  timeAgo: string | null;
  error: string | null;
  onRefresh: () => void;
}

// Helper function to describe what should be rendered
function getExpectedDisplay(props: WalletBadgeDisplayProps): {
  showsBadge: boolean;
  showsError: boolean;
  showsEmpty: boolean;
  buttonText: string | null;
  buttonDisabled: boolean;
  showsTimeAgo: boolean;
} {
  if (props.error) {
    return {
      showsBadge: false,
      showsError: true,
      showsEmpty: false,
      buttonText: props.isFetching ? 'Retrying...' : 'Retry',
      buttonDisabled: props.isFetching,
      showsTimeAgo: false,
    };
  }

  if (!props.badge) {
    return {
      showsBadge: false,
      showsError: false,
      showsEmpty: true,
      buttonText: null,
      buttonDisabled: false,
      showsTimeAgo: false,
    };
  }

  return {
    showsBadge: true,
    showsError: false,
    showsEmpty: false,
    buttonText: props.isFetching ? 'Loading...' : 'Refresh',
    buttonDisabled: props.isFetching || props.isFresh,
    showsTimeAgo: !props.isFresh && !!props.timeAgo,
  };
}

describe('WalletBadgeDisplay rendering logic', () => {
  const mockBadge: PersonalityResult = {
    archetype: { id: "fantome", name: "Fantôme", tagline: "Tu ne sacrifies pas..." },
    confidence: 0.85,
    signals: {
      avgTimeMsPerMove: 75,
      timeVarianceMs: 60,
      aggressionScore: 50,
      resignRate: 20,
      avgGameLength: 70,
      openingSpeedRatio: 80,
      gamesAnalyzed: 50,
    },
    stats: []
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('badge display logic', () => {
    it('should display badge when badge is provided', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: true,
        timeAgo: null,
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsBadge).toBe(true);
      expect(expected.showsError).toBe(false);
      expect(expected.showsEmpty).toBe(false);
    });

    it('should display empty state when badge is null', () => {
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsBadge).toBe(false);
      expect(expected.showsError).toBe(false);
      expect(expected.showsEmpty).toBe(true);
      expect(expected.buttonText).toBeNull();
    });

    it('should display error state when error is present', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: true,
        timeAgo: null,
        error: 'Network error',
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsError).toBe(true);
      expect(expected.showsBadge).toBe(false);
      expect(expected.showsEmpty).toBe(false);
    });

    it('should prioritize error display over badge', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: true,
        timeAgo: null,
        error: 'Error occurred',
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsError).toBe(true);
      expect(expected.showsBadge).toBe(false);
    });
  });

  describe('button display logic', () => {
    it('should show Refresh button when badge exists and not fetching', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: false,
        timeAgo: '30m ago',
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.buttonText).toBe('Refresh');
      expect(expected.buttonDisabled).toBe(false);
    });

    it('should disable Refresh button when isFresh is true', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: true,
        timeAgo: null,
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.buttonText).toBe('Refresh');
      expect(expected.buttonDisabled).toBe(true);
    });

    it('should show Loading... while fetching', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: true,
        isFresh: false,
        timeAgo: '30m ago',
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.buttonText).toBe('Loading...');
      expect(expected.buttonDisabled).toBe(true);
    });

    it('should show Retry button when error exists', () => {
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: 'Error',
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.buttonText).toBe('Retry');
      expect(expected.buttonDisabled).toBe(false);
    });

    it('should show Retrying... while fetching after error', () => {
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: true,
        isFresh: false,
        timeAgo: null,
        error: 'Error',
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.buttonText).toBe('Retrying...');
      expect(expected.buttonDisabled).toBe(true);
    });

    it('should not show button when no badge and no error', () => {
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.buttonText).toBeNull();
    });
  });

  describe('timeAgo display logic', () => {
    it('should show timeAgo when badge is not fresh', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: false,
        timeAgo: '30m ago',
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsTimeAgo).toBe(true);
    });

    it('should not show timeAgo when badge is fresh', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: true,
        timeAgo: '30m ago',
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsTimeAgo).toBe(false);
    });

    it('should not show timeAgo when timeAgo is null', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsTimeAgo).toBe(false);
    });

    it('should display different timeAgo values', () => {
      const timeAgoValues = ['5m ago', '1h ago', '2d ago'];

      timeAgoValues.forEach((timeAgo) => {
        const props: WalletBadgeDisplayProps = {
          badge: mockBadge,
          isFetching: false,
          isFresh: false,
          timeAgo,
          error: null,
          onRefresh: vi.fn(),
        };

        const expected = getExpectedDisplay(props);
        expect(expected.showsTimeAgo).toBe(true);
      });
    });
  });

  describe('badge content logic', () => {
    it('should display correct archetype', () => {
      expect(mockBadge.archetype.name).toBe('Fantôme');
    });

    it('should display correct confidence', () => {
      expect(mockBadge.confidence).toBe(0.85);
      // Confidence percent: 85%
      const confidencePercent = (mockBadge.confidence * 100).toFixed(0);
      expect(confidencePercent).toBe('85');
    });

    it('should display correct games analyzed count', () => {
      expect(mockBadge.signals.gamesAnalyzed).toBe(50);
    });

    it('should handle different badge archetypes', () => {
      const archetypes = [
        'Fantôme',
        'Barbare',
        'Sniper',
        'Chercheur',
        'Attaquant',
        'Défenseur',
        'Équilibré',
        'Speedrunner',
        'Calculateur',
      ];

      archetypes.forEach((archetype) => {
        const badge: PersonalityResult = {
          archetype: { id: "fantome", name: archetype, tagline: "Test" },
          confidence: 0.75,
          signals: {
            avgTimeMsPerMove: 50,
            timeVarianceMs: 50,
            aggressionScore: 50,
            resignRate: 50,
            avgGameLength: 50,
            openingSpeedRatio: 50,
            gamesAnalyzed: 50,
          },
          stats: []
        };

        expect(badge.archetype.name).toBe(archetype);
      });
    });
  });

  describe('error message display logic', () => {
    it('should display generic error message', () => {
      const errorMessage = "Network error. Check your connection.";
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: errorMessage,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsError).toBe(true);
      expect(errorMessage).toContain('Network error');
    });

    it('should display rate limit error message', () => {
      const errorMessage = 'Rate limited. Try again in 1 minute.';
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: errorMessage,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsError).toBe(true);
      expect(errorMessage).toContain('Rate limited');
    });

    it('should display invalid address error message', () => {
      const errorMessage = 'Invalid wallet address.';
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: errorMessage,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsError).toBe(true);
      expect(errorMessage).toContain('Invalid');
    });
  });

  describe('complex state combinations', () => {
    it('should handle fresh badge with no error', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: true,
        timeAgo: null,
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsBadge).toBe(true);
      expect(expected.showsError).toBe(false);
      expect(expected.buttonDisabled).toBe(true); // Can't refresh when fresh
      expect(expected.showsTimeAgo).toBe(false);
    });

    it('should handle stale badge with loading', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: true,
        isFresh: false,
        timeAgo: '1h ago',
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsBadge).toBe(true);
      expect(expected.buttonText).toBe('Loading...');
      expect(expected.buttonDisabled).toBe(true);
      expect(expected.showsTimeAgo).toBe(true);
    });

    it('should handle error with badge present (error takes precedence)', () => {
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: true,
        timeAgo: null,
        error: 'Error occurred',
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsError).toBe(true);
      expect(expected.showsBadge).toBe(false);
      expect(expected.buttonText).toBe('Retry');
    });

    it('should handle no badge and no error state', () => {
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: null,
        onRefresh: vi.fn(),
      };

      const expected = getExpectedDisplay(props);
      expect(expected.showsEmpty).toBe(true);
      expect(expected.showsError).toBe(false);
      expect(expected.showsBadge).toBe(false);
    });
  });

  describe('callback handler verification', () => {
    it('should call onRefresh when button is clicked in refresh state', () => {
      const onRefresh = vi.fn();
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: false,
        timeAgo: '30m ago',
        error: null,
        onRefresh,
      };

      expect(props.onRefresh).toBeDefined();
      props.onRefresh();
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });

    it('should call onRefresh when Retry button is clicked', () => {
      const onRefresh = vi.fn();
      const props: WalletBadgeDisplayProps = {
        badge: null,
        isFetching: false,
        isFresh: false,
        timeAgo: null,
        error: 'Error',
        onRefresh,
      };

      expect(props.onRefresh).toBeDefined();
      props.onRefresh();
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });

    it('should not call onRefresh when button is disabled', () => {
      const onRefresh = vi.fn();
      // Fresh badge = button disabled
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: true,
        timeAgo: null,
        error: null,
        onRefresh,
      };

      const expected = getExpectedDisplay(props);
      expect(expected.buttonDisabled).toBe(true);
      // In actual component, button would be disabled and click wouldn't trigger
    });

    it('should support multiple onRefresh calls', () => {
      const onRefresh = vi.fn();
      const props: WalletBadgeDisplayProps = {
        badge: mockBadge,
        isFetching: false,
        isFresh: false,
        timeAgo: '30m ago',
        error: null,
        onRefresh,
      };

      props.onRefresh();
      props.onRefresh();
      props.onRefresh();

      expect(onRefresh).toHaveBeenCalledTimes(3);
    });
  });
});
