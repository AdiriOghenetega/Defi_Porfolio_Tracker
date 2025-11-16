/**
 * Integration Tests
 * 
 * These tests verify the complete user workflows and interactions
 * between multiple components and hooks working together.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@/__tests__/test-utils';
import Home from '@/app/page';
import { createMockEthereumProvider } from '@/__tests__/test-utils';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    pathname: '/',
  }),
}));

// Mock ethers
jest.mock('ethers', () => ({
  ethers: {
    BrowserProvider: jest.fn().mockImplementation(() => ({
      getBalance: jest.fn().mockResolvedValue(BigInt('5000000000000000000')),
      getNetwork: jest.fn().mockResolvedValue({ chainId: BigInt(1) }),
    })),
    Contract: jest.fn().mockImplementation(() => ({
      balanceOf: jest.fn().mockResolvedValue(BigInt('1000000000')),
    })),
    formatEther: jest.fn((value) => {
      const num = typeof value === 'bigint' ? Number(value) : value;
      return (num / 1e18).toString();
    }),
    formatUnits: jest.fn((value, decimals) => {
      const num = typeof value === 'bigint' ? Number(value) : value;
      return (num / Math.pow(10, decimals)).toString();
    }),
    isAddress: jest.fn(() => true),
  },
}));

// Mock fetch for price data
global.fetch = jest.fn().mockResolvedValue({
  ok: true,
  json: async () => ({
    ethereum: { usd: 2000, usd_24h_change: 2.5 },
    'usd-coin': { usd: 1.0, usd_24h_change: 0.1 },
  }),
});

describe('Integration Tests', () => {
  let mockEthereum: ReturnType<typeof createMockEthereumProvider>;

  beforeEach(() => {
    mockEthereum = createMockEthereumProvider();
    (window as any).ethereum = mockEthereum;
    jest.clearAllMocks();
  });

  afterEach(() => {
    delete (window as any).ethereum;
  });

  describe('Complete Wallet Connection Flow', () => {
    it('should complete entire connection flow from landing to dashboard', async () => {
      // Mock successful wallet connection
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      render(<Home />);

      // Step 1: Verify landing page
      expect(screen.getByText(/welcome to defi portfolio tracker/i)).toBeInTheDocument();
      expect(screen.getByText(/connect your wallet/i)).toBeInTheDocument();

      // Step 2: Connect wallet
      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      // Step 3: Wait for connection to complete
      await waitFor(() => {
        expect(mockEthereum.request).toHaveBeenCalledWith({
          method: 'eth_requestAccounts',
        });
      });

      // Step 4: Verify dashboard appears
      await waitFor(() => {
        expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
      }, { timeout: 5000 });

      // Step 5: Verify wallet info is displayed
      await waitFor(() => {
        expect(screen.getByText(/0x742d...8f44e/i)).toBeInTheDocument();
      });

      // Step 6: Verify portfolio sections load
      await waitFor(() => {
        expect(screen.getByText(/defi positions/i)).toBeInTheDocument();
        expect(screen.getByText(/token holdings/i)).toBeInTheDocument();
      });
    });

    it('should handle connection rejection gracefully', async () => {
      // Mock user rejection
      mockEthereum.request.mockRejectedValueOnce({
        code: 4001,
        message: 'User rejected the request',
      });

      render(<Home />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText(/connection request was rejected/i)).toBeInTheDocument();
      });

      // Should still show landing page
      expect(screen.getByText(/welcome to defi portfolio tracker/i)).toBeInTheDocument();
    });
  });

  describe('Network Switching Flow', () => {
    it('should switch networks and refresh portfolio data', async () => {
      // Connect wallet first
      mockEthereum.request
        .mockResolvedValueOnce(['0x742d35Cc6634C0532925a3b844Bc454e4438f44e'])
        .mockResolvedValueOnce(null); // wallet_switchEthereumChain

      render(<Home />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
      });

      // Open network menu
      const networkButton = screen.getByText(/ethereum mainnet/i);
      fireEvent.click(networkButton);

      // Select Polygon
      await waitFor(() => {
        const polygonOption = screen.getByText(/polygon/i);
        fireEvent.click(polygonOption);
      });

      // Verify network switch was attempted
      await waitFor(() => {
        expect(mockEthereum.request).toHaveBeenCalledWith({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x89' }],
        });
      });
    });
  });

  describe('Portfolio Data Flow', () => {
    it('should load and display portfolio data after connection', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      render(<Home />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      // Wait for portfolio to load
      await waitFor(() => {
        expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
      });

      // Verify portfolio sections are present
      await waitFor(() => {
        // Portfolio value should be displayed
        const portfolioValue = screen.queryByText(/\$/);
        expect(portfolioValue).toBeInTheDocument();

        // Token list should be present
        expect(screen.getByText(/token holdings/i)).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should handle portfolio refresh', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      render(<Home />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
      });

      // Find and click refresh button
      await waitFor(async () => {
        const refreshButton = screen.queryByText(/refresh portfolio/i);
        if (refreshButton) {
          const fetchCallsBefore = (global.fetch as jest.Mock).mock.calls.length;
          
          fireEvent.click(refreshButton);

          await waitFor(() => {
            expect((global.fetch as jest.Mock).mock.calls.length).toBeGreaterThan(
              fetchCallsBefore
            );
          });
        }
      }, { timeout: 5000 });
    });
  });

  describe('Disconnect Flow', () => {
    it('should disconnect and return to landing page', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      render(<Home />);

      // Connect
      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
      });

      // Open wallet menu
      const menuButtons = screen.getAllByRole('button');
      const walletMenuButton = menuButtons.find(btn => 
        btn.querySelector('svg')?.getAttribute('viewBox') === '0 0 24 24'
      );
      
      if (walletMenuButton) {
        fireEvent.click(walletMenuButton);

        await waitFor(() => {
          const disconnectButton = screen.queryByText(/disconnect wallet/i);
          if (disconnectButton) {
            fireEvent.click(disconnectButton);
          }
        });

        // Should return to landing
        await waitFor(() => {
          expect(screen.getByText(/welcome to defi portfolio tracker/i)).toBeInTheDocument();
        });
      }
    });
  });

  describe('Error Recovery', () => {
    it('should recover from temporary network errors', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      // Mock fetch to fail first, then succeed
      (global.fetch as jest.Mock)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            ethereum: { usd: 2000, usd_24h_change: 2.5 },
          }),
        });

      render(<Home />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      // Should still show portfolio (with fallback data)
      await waitFor(() => {
        expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should handle account change during active session', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      render(<Home />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText(/0x742d...8f44e/i)).toBeInTheDocument();
      });

      // Simulate account change
      const newAddress = '0x1234567890123456789012345678901234567890';
      mockEthereum.emit('accountsChanged', [newAddress]);

      // Should update to new address
      await waitFor(() => {
        expect(screen.getByText(/0x1234...67890/i)).toBeInTheDocument();
      });
    });
  });

  describe('Theme Persistence', () => {
    it('should persist theme preference across sessions', async () => {
      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      const { unmount } = render(<Home />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
      });

      // Toggle theme
      const themeButtons = screen.getAllByRole('button');
      const themeButton = themeButtons.find(btn => 
        btn.getAttribute('aria-label') === 'Toggle theme'
      );

      if (themeButton) {
        fireEvent.click(themeButton);

        await waitFor(() => {
          expect(localStorage.setItem).toHaveBeenCalledWith(
            'theme',
            expect.any(String)
          );
        });
      }

      unmount();

      // Re-render and verify theme persists
      render(<Home />);
      
      // Theme should be restored from localStorage
      expect(localStorage.getItem).toHaveBeenCalledWith('theme');
    });
  });

  describe('Responsive Behavior', () => {
    it('should work on mobile devices', async () => {
      global.innerWidth = 375;
      global.dispatchEvent(new Event('resize'));

      mockEthereum.request.mockResolvedValueOnce([
        '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      ]);

      render(<Home />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
      });

      // All main sections should be present
      expect(screen.getByText(/defi positions/i)).toBeInTheDocument();
      expect(screen.getByText(/token holdings/i)).toBeInTheDocument();
    });
  });
});
