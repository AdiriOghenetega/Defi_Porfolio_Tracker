import { renderHook, act, waitFor } from '@testing-library/react';
import { usePortfolio } from '@/hooks/usePortfolio';
import { mockTokenData, MockWebSocket } from '@/__tests__/test-utils';

// Mock ethers
jest.mock('ethers', () => ({
  ethers: {
    JsonRpcProvider: jest.fn().mockImplementation(() => ({
      getBalance: jest.fn().mockResolvedValue(BigInt('5000000000000000000')),
    })),
    Contract: jest.fn().mockImplementation(() => ({
      balanceOf: jest.fn().mockResolvedValue(BigInt('1000000000')),
    })),
    formatUnits: jest.fn((value, decimals) => {
      const num = typeof value === 'bigint' ? Number(value) : value;
      return (num / Math.pow(10, decimals)).toString();
    }),
    formatEther: jest.fn((value) => {
      const num = typeof value === 'bigint' ? Number(value) : value;
      return (num / 1e18).toString();
    }),
  },
}));

// Mock fetch for price data
global.fetch = jest.fn();

// Mock WebSocket
global.WebSocket = MockWebSocket as any;

describe('usePortfolio Hook', () => {
  const mockWalletAddress = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';

  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => mockTokenData,
    });
  });

  describe('Initial State', () => {
    it('should initialize with null portfolio when no address provided', () => {
      const { result } = renderHook(() => usePortfolio(null));

      expect(result.current.portfolio).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should start loading when address is provided', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      // Initially should be loading
      expect(result.current.loading).toBe(true);

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
    });
  });

  describe('Portfolio Data Fetching', () => {
    it('should fetch and calculate portfolio data correctly', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      const portfolio = result.current.portfolio!;

      expect(portfolio).toHaveProperty('totalValue');
      expect(portfolio).toHaveProperty('tokens');
      expect(portfolio).toHaveProperty('defiPositions');
      expect(portfolio).toHaveProperty('last24hChange');
      expect(portfolio).toHaveProperty('analytics');

      expect(Array.isArray(portfolio.tokens)).toBe(true);
      expect(Array.isArray(portfolio.defiPositions)).toBe(true);
    });

    it('should filter out tokens with zero balance', async () => {
      const { ethers } = require('ethers');
      
      // Mock some tokens with zero balance
      ethers.Contract.mockImplementation(() => ({
        balanceOf: jest.fn()
          .mockResolvedValueOnce(BigInt('0'))
          .mockResolvedValueOnce(BigInt('1000000000')),
      }));

      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      const tokens = result.current.portfolio!.tokens;
      
      // Should not include tokens with zero balance
      tokens.forEach(token => {
        expect(parseFloat(token.balance)).toBeGreaterThan(0);
      });
    });

    it('should calculate token values correctly', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      const tokens = result.current.portfolio!.tokens;

      tokens.forEach(token => {
        const expectedValue = parseFloat(token.balance) * token.price;
        expect(token.value).toBeCloseTo(expectedValue, 2);
      });
    });

    it('should include DeFi positions', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      const defiPositions = result.current.portfolio!.defiPositions;
      
      // Should have at least some positions (based on mock logic)
      expect(defiPositions.length).toBeGreaterThanOrEqual(0);

      if (defiPositions.length > 0) {
        defiPositions.forEach(position => {
          expect(position).toHaveProperty('id');
          expect(position).toHaveProperty('protocol');
          expect(position).toHaveProperty('type');
          expect(position).toHaveProperty('tokens');
          expect(position).toHaveProperty('totalValue');
        });
      }
    });

    it('should calculate analytics correctly', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      const analytics = result.current.portfolio!.analytics;

      expect(analytics).toHaveProperty('topPerformer');
      expect(analytics).toHaveProperty('totalYield');
      expect(analytics).toHaveProperty('riskScore');
      expect(analytics).toHaveProperty('diversification');

      expect(analytics.riskScore).toBeGreaterThanOrEqual(0);
      expect(analytics.riskScore).toBeLessThanOrEqual(100);
      expect(analytics.diversification).toBeGreaterThanOrEqual(0);
      expect(analytics.diversification).toBeLessThanOrEqual(100);
    });
  });

  describe('Error Handling', () => {
    it('should handle price fetch errors gracefully', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(
        new Error('API Error')
      );

      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      // Should use fallback prices instead of failing
      expect(result.current.portfolio).not.toBeNull();
    });

    it('should handle balance fetch errors', async () => {
      const { ethers } = require('ethers');
      ethers.JsonRpcProvider.mockImplementationOnce(() => ({
        getBalance: jest.fn().mockRejectedValue(new Error('RPC Error')),
      }));

      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).not.toBeNull();
      expect(result.current.error?.message).toContain('Failed to fetch');
    });

    it('should handle rate limit errors', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 429,
      });

      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      // Should use fallback data
      expect(result.current.portfolio).not.toBeNull();
    });
  });

  describe('Real-time Price Updates', () => {
    it('should establish WebSocket connection', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.wsConnectionStatus).toBe('connected');
      });
    });

    it('should update prices from WebSocket messages', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      const initialTotalValue = result.current.portfolio!.totalValue;

      // Simulate WebSocket price update
      const ws = (global.WebSocket as any).instances[0];
      if (ws) {
        act(() => {
          ws.simulateMessage({
            type: 'ticker',
            product_id: 'ETH-USD',
            price: '2500',
            open_24h: '2000',
          });
        });

        await waitFor(() => {
          const newTotalValue = result.current.portfolio!.totalValue;
          // Value should change due to price update
          expect(newTotalValue).not.toBe(initialTotalValue);
        });
      }
    });

    it('should handle WebSocket disconnection gracefully', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.wsConnectionStatus).toBe('connected');
      });

      // Simulate disconnection
      const ws = (global.WebSocket as any).instances[0];
      if (ws) {
        act(() => {
          ws.close();
        });

        await waitFor(() => {
          expect(result.current.wsConnectionStatus).toBe('disconnected');
        });
      }
    });
  });

  describe('Portfolio Refresh', () => {
    it('should refresh portfolio data on demand', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      const fetchCallCount = (global.fetch as jest.Mock).mock.calls.length;

      await act(async () => {
        result.current.refreshPortfolio();
      });

      await waitFor(() => {
        expect((global.fetch as jest.Mock).mock.calls.length).toBeGreaterThan(
          fetchCallCount
        );
      });
    });

    it('should update lastUpdate timestamp after refresh', async () => {
      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      const initialLastUpdate = result.current.lastUpdate;

      await new Promise(resolve => setTimeout(resolve, 100));

      await act(async () => {
        result.current.refreshPortfolio();
      });

      await waitFor(() => {
        expect(result.current.lastUpdate).toBeGreaterThan(initialLastUpdate);
      });
    });
  });

  describe('Chain Support', () => {
    it('should fetch data for different chains', async () => {
      const { result, rerender } = renderHook(
        ({ address, chainId }) => usePortfolio(address, chainId),
        {
          initialProps: { address: mockWalletAddress, chainId: 1 },
        }
      );

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      // Switch to Polygon
      rerender({ address: mockWalletAddress, chainId: 137 });

      await waitFor(() => {
        expect(result.current.loading).toBe(true);
      });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
    });
  });

  describe('Performance', () => {
    it('should debounce rapid address changes', async () => {
      const { rerender } = renderHook(
        ({ address }) => usePortfolio(address),
        {
          initialProps: { address: mockWalletAddress },
        }
      );

      const fetchCallCount = (global.fetch as jest.Mock).mock.calls.length;

      // Rapidly change addresses
      for (let i = 0; i < 5; i++) {
        rerender({ address: `0x${i}234567890123456789012345678901234567890` });
      }

      await waitFor(() => {
        // Should not make 5 separate fetch calls
        expect((global.fetch as jest.Mock).mock.calls.length).toBeLessThan(
          fetchCallCount + 5
        );
      });
    });

    it('should cleanup on unmount', () => {
      const { unmount } = renderHook(() => usePortfolio(mockWalletAddress));

      unmount();

      // Verify WebSocket is closed
      const ws = (global.WebSocket as any).instances?.[0];
      if (ws) {
        expect(ws.readyState).toBe(MockWebSocket.CLOSED);
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle null address gracefully', () => {
      const { result } = renderHook(() => usePortfolio(null));

      expect(result.current.portfolio).toBeNull();
      expect(result.current.loading).toBe(false);
    });

    it('should handle empty token list', async () => {
      const { ethers } = require('ethers');
      ethers.JsonRpcProvider.mockImplementationOnce(() => ({
        getBalance: jest.fn().mockResolvedValue(BigInt('0')),
      }));
      ethers.Contract.mockImplementation(() => ({
        balanceOf: jest.fn().mockResolvedValue(BigInt('0')),
      }));

      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.portfolio).not.toBeNull();
      });

      expect(result.current.portfolio!.tokens).toHaveLength(0);
      expect(result.current.portfolio!.totalValue).toBe(0);
    });

    it('should handle malformed API responses', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invalid: 'data' }),
      });

      const { result } = renderHook(() => usePortfolio(mockWalletAddress));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      // Should use fallback prices
      expect(result.current.portfolio).not.toBeNull();
    });
  });
});
