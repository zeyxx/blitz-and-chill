import { describe, it, expect, beforeEach } from 'vitest';
import { useWalletStore } from '../../lib/wallet/walletStore';

describe('walletStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useWalletStore.setState({
      address: null,
      isConnected: false,
      isLoading: false,
      error: null,
    });
  });

  it('initializes with null address and disconnected state', () => {
    const state = useWalletStore.getState();
    expect(state.address).toBeNull();
    expect(state.isConnected).toBe(false);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('setAddress sets address and isConnected', () => {
    useWalletStore.getState().setAddress('wallet123');
    const state = useWalletStore.getState();
    expect(state.address).toBe('wallet123');
    expect(state.isConnected).toBe(true);
  });

  it('setAddress(null) clears connection', () => {
    useWalletStore.getState().setAddress('wallet123');
    useWalletStore.getState().setAddress(null);
    const state = useWalletStore.getState();
    expect(state.address).toBeNull();
    expect(state.isConnected).toBe(false);
  });

  it('setError stores the error and clears isLoading', () => {
    useWalletStore.getState().setLoading(true);
    useWalletStore.getState().setError('boom');
    const state = useWalletStore.getState();
    expect(state.error).toBe('boom');
    expect(state.isLoading).toBe(false);
  });

  it('clearWallet resets address, connection and error', () => {
    useWalletStore.getState().setAddress('wallet123');
    useWalletStore.getState().setError('boom');
    useWalletStore.getState().clearWallet();
    const state = useWalletStore.getState();
    expect(state.address).toBeNull();
    expect(state.isConnected).toBe(false);
    expect(state.error).toBeNull();
  });

  it('persists state to localStorage under wallet:cache:mainnet-beta', () => {
    useWalletStore.getState().setAddress('wallet123');
    const cached = localStorage.getItem('wallet:cache:mainnet-beta');
    expect(cached).toBeTruthy();
    const parsed = JSON.parse(cached!);
    expect(parsed.state.address).toBe('wallet123');
    expect(parsed.state.isConnected).toBe(true);
  });
});
