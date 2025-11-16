import { renderHook, act, waitFor } from '@testing-library/react';
import { useWallet } from '@/hooks/useWallet';
import { createMockEthereumProvider } from '@/__tests__/test-utils';

// Mock ethers
jest.mock('ethers', () => ({
  ethers: {
    BrowserProvider: jest.fn().mockImplementation(() => ({
      getBalance: jest.fn().mockResolvedValue(BigInt('1000000000000000000')),
      getNetwork: jest.fn().mockResolvedValue({ chainId: BigInt(1) }),
    })),
    formatEther: jest.fn((value) => '1.0'),
  },
}));

describe('useWallet Hook', () => {
  let mockEthereum: ReturnType<typeof createMockEthereumProvider>;

  beforeEach(() => {
    mockEthereum = createMockEthereumProvider();
    (window as any).ethereum = mockEthereum;
    
    // Reset localStorage
    localStorage.clear();
    jest.clearAllMocks();
  });

  afterEach(() => {
    delete (window as any).ethereum;
  });

  describe('Initial State', () => {
    it('should initialize with disconnected state', () => {
      const { result } = renderHook(() => useWallet());

      expect(result.current.wallet.address).toBeNull();
      expect(result.current.wallet.balance).toBeNull();
      expect(result.current.wallet.chainId).toBeNull();
      expect(result.current.wallet.isConnecting).toBe(false);
      expect(result.current.wallet.error).toBeNull();
      expect(result.current.isConnected).toBe(false);
    });

    it('should detect MetaMask installation', () => {
      const { result } = renderHook(() => useWallet());
      expect(result.current.isMetaMaskInstalled()).toBe(true);
    });

    it('should detect when MetaMask is not installed', () => {
      delete (window as any).ethereum;
      const { result } = renderHook(() => useWallet());
      expect(result.current.isMetaMaskInstalled()).toBe(false);
    });
  });

  describe('Wallet Connection', () => {
    it('should connect wallet successfully', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      await waitFor(() => {
        expect(result.current.wallet.address).toBe(
          '0x742d35Cc6634C0532925a3b844Bc454e4438f44e'
        );
        expect(result.current.wallet.chainId).toBe(1);
        expect(result.current.isConnected).toBe(true);
        expect(result.current.wallet.error).toBeNull();
      });
    });

    it('should handle user rejection', async () => {
      mockEthereum.request.mockRejectedValueOnce({
        code: 4001,
        message: 'User rejected the request',
      });

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      await waitFor(() => {
        expect(result.current.wallet.error).toBe(
          'Connection request was rejected. Please try again.'
        );
        expect(result.current.isConnected).toBe(false);
      });
    });

    it('should handle pending request error', async () => {
      mockEthereum.request.mockRejectedValueOnce({
        code: -32002,
        message: 'Already processing',
      });

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      await waitFor(() => {
        expect(result.current.wallet.error).toContain('already pending');
        expect(result.current.isConnected).toBe(false);
      });
    });

    it('should handle no accounts found', async () => {
      mockEthereum.request.mockResolvedValueOnce([]);

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      await waitFor(() => {
        expect(result.current.wallet.error).toContain('No accounts found');
      });
    });

    it('should set connecting state during connection', async () => {
      let resolveConnection: (value: any) => void;
      const connectionPromise = new Promise((resolve) => {
        resolveConnection = resolve;
      });

      mockEthereum.request.mockReturnValue(connectionPromise);

      const { result } = renderHook(() => useWallet());

      act(() => {
        result.current.connectWallet();
      });

      // Should be in connecting state
      expect(result.current.wallet.isConnecting).toBe(true);

      await act(async () => {
        resolveConnection!(['0x742d35Cc6634C0532925a3b844Bc454e4438f44e']);
        await connectionPromise;
      });

      await waitFor(() => {
        expect(result.current.wallet.isConnecting).toBe(false);
      });
    });

    it('should persist connection preference in localStorage', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      await waitFor(() => {
        expect(localStorage.setItem).toHaveBeenCalledWith(
          'defi-wallet-connected',
          'true'
        );
      });
    });
  });

  describe('Wallet Disconnection', () => {
    it('should disconnect wallet and clear state', async () => {
      // First connect
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      // Then disconnect
      act(() => {
        result.current.disconnectWallet();
      });

      expect(result.current.wallet.address).toBeNull();
      expect(result.current.wallet.balance).toBeNull();
      expect(result.current.wallet.chainId).toBeNull();
      expect(result.current.isConnected).toBe(false);
      expect(localStorage.removeItem).toHaveBeenCalledWith(
        'defi-wallet-connected'
      );
    });
  });

  describe('Network Switching', () => {
    beforeEach(async () => {
      // Connect wallet first
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);
    });

    it('should switch network successfully', async () => {
      mockEthereum.request
        .mockResolvedValueOnce(['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'])
        .mockResolvedValueOnce(null); // wallet_switchEthereumChain

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      await act(async () => {
        await result.current.switchNetwork(137);
      });

      await waitFor(() => {
        expect(mockEthereum.request).toHaveBeenCalledWith({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x89' }],
        });
        expect(result.current.wallet.chainId).toBe(137);
      });
    });

    it('should add network if not exists (error 4902)', async () => {
      mockEthereum.request
        .mockResolvedValueOnce(['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'])
        .mockRejectedValueOnce({ code: 4902 }) // Network doesn't exist
        .mockResolvedValueOnce(null); // wallet_addEthereumChain

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      await act(async () => {
        await result.current.switchNetwork(137);
      });

      await waitFor(() => {
        expect(mockEthereum.request).toHaveBeenCalledWith(
          expect.objectContaining({
            method: 'wallet_addEthereumChain',
          })
        );
      });
    });

    it('should handle user rejection of network switch', async () => {
      mockEthereum.request
        .mockResolvedValueOnce(['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'])
        .mockRejectedValueOnce({ code: 4001 });

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      await expect(
        act(async () => {
          await result.current.switchNetwork(137);
        })
      ).rejects.toThrow('User rejected network switch request');
    });

    it('should reject unsupported network', async () => {
      const { result } = renderHook(() => useWallet());

      await expect(
        act(async () => {
          await result.current.switchNetwork(99999);
        })
      ).rejects.toThrow('Unsupported network');
    });
  });

  describe('Network Information', () => {
    it('should get network info for supported chains', () => {
      const { result } = renderHook(() => useWallet());

      const ethInfo = result.current.getNetworkInfo(1);
      expect(ethInfo).toHaveProperty('name', 'Ethereum Mainnet');
      expect(ethInfo).toHaveProperty('symbol', 'ETH');

      const polyInfo = result.current.getNetworkInfo(137);
      expect(polyInfo).toHaveProperty('name', 'Polygon Mainnet');
    });

    it('should return null for unsupported chains', () => {
      const { result } = renderHook(() => useWallet());
      expect(result.current.getNetworkInfo(99999)).toBeNull();
    });

    it('should check if network is supported', () => {
      const { result } = renderHook(() => useWallet());

      expect(result.current.isNetworkSupported(1)).toBe(true);
      expect(result.current.isNetworkSupported(137)).toBe(true);
      expect(result.current.isNetworkSupported(99999)).toBe(false);
      expect(result.current.isNetworkSupported(null)).toBe(false);
    });
  });

  describe('Event Listeners', () => {
    it('should handle account change', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      const newAddress = '0x1234567890123456789012345678901234567890';

      act(() => {
        mockEthereum.emit('accountsChanged', [newAddress]);
      });

      await waitFor(() => {
        expect(result.current.wallet.address).toBe(newAddress);
      });
    });

    it('should handle disconnection via accountsChanged event', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      act(() => {
        mockEthereum.emit('accountsChanged', []);
      });

      await waitFor(() => {
        expect(result.current.wallet.address).toBeNull();
        expect(result.current.isConnected).toBe(false);
      });
    });

    it('should handle chain change', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      act(() => {
        mockEthereum.emit('chainChanged', '0x89'); // Polygon
      });

      await waitFor(() => {
        expect(result.current.wallet.chainId).toBe(137);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle connection attempt without MetaMask', async () => {
      delete (window as any).ethereum;
      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      expect(result.current.wallet.error).toContain('MetaMask is not installed');
    });

    it('should handle errors during balance fetch', async () => {
      const { ethers } = require('ethers');
      ethers.BrowserProvider.mockImplementationOnce(() => ({
        getBalance: jest.fn().mockRejectedValue(new Error('Network error')),
        getNetwork: jest.fn().mockResolvedValue({ chainId: BigInt(1) }),
      }));

      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      const { result } = renderHook(() => useWallet());

      await act(async () => {
        await result.current.connectWallet();
      });

      // Should still connect even if balance fetch fails
      await waitFor(() => {
        expect(result.current.isConnected).toBe(true);
      });
    });
  });
});
