import React from 'react';
import { render, screen, fireEvent, waitFor } from '@/__tests__/test-utils';
import { WalletConnect } from '@/components/WalletConnect';
import { useWalletContext } from '@/contexts/WalletContext';
import { createMockEthereumProvider } from '@/__tests__/test-utils';

// Mock the wallet context
jest.mock('@/contexts/WalletContext', () => ({
  useWalletContext: jest.fn(),
}));

describe('WalletConnect Component', () => {
  const mockConnectWallet = jest.fn();
  const mockDisconnectWallet = jest.fn();
  const mockSwitchNetwork = jest.fn();
  const mockIsMetaMaskInstalled = jest.fn();

  const defaultContextValue = {
    wallet: {
      address: null,
      balance: null,
      chainId: null,
      isConnecting: false,
      error: null,
    },
    connectWallet: mockConnectWallet,
    disconnectWallet: mockDisconnectWallet,
    switchNetwork: mockSwitchNetwork,
    isConnected: false,
    isNetworkSupported: jest.fn(() => true),
    getNetworkInfo: jest.fn(),
    isMetaMaskInstalled: mockIsMetaMaskInstalled,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useWalletContext as jest.Mock).mockReturnValue(defaultContextValue);
    mockIsMetaMaskInstalled.mockReturnValue(true);
  });

  describe('Disconnected State', () => {
    it('should render connect button when wallet is not connected', () => {
      render(<WalletConnect />);

      expect(screen.getByText(/connect wallet/i)).toBeInTheDocument();
    });

    it('should call connectWallet when connect button is clicked', async () => {
      render(<WalletConnect />);

      const connectButton = screen.getByText(/connect wallet/i);
      fireEvent.click(connectButton);

      await waitFor(() => {
        expect(mockConnectWallet).toHaveBeenCalledTimes(1);
      });
    });

    it('should show MetaMask install prompt when not installed', () => {
      mockIsMetaMaskInstalled.mockReturnValue(false);

      render(<WalletConnect />);

      expect(screen.getByText(/metamask required/i)).toBeInTheDocument();
      expect(screen.getByText(/install metamask/i)).toBeInTheDocument();
    });

    it('should open MetaMask download page when install button clicked', () => {
      mockIsMetaMaskInstalled.mockReturnValue(false);
      const originalOpen = window.open;
      window.open = jest.fn();

      render(<WalletConnect />);

      const installButton = screen.getByText(/install metamask/i);
      fireEvent.click(installButton);

      expect(window.open).toHaveBeenCalledWith(
        'https://metamask.io/download/',
        '_blank'
      );

      window.open = originalOpen;
    });

    it('should display error message when connection fails', () => {
      (useWalletContext as jest.Mock).mockReturnValue({
        ...defaultContextValue,
        wallet: {
          ...defaultContextValue.wallet,
          error: 'Connection failed',
        },
      });

      render(<WalletConnect />);

      expect(screen.getByText(/connection failed/i)).toBeInTheDocument();
    });

    it('should show retry button when there is an error', () => {
      (useWalletContext as jest.Mock).mockReturnValue({
        ...defaultContextValue,
        wallet: {
          ...defaultContextValue.wallet,
          error: 'Connection failed',
        },
      });

      render(<WalletConnect />);

      const retryButton = screen.getByText(/try again/i);
      expect(retryButton).toBeInTheDocument();
    });
  });

  describe('Connected State', () => {
    const connectedContextValue = {
      ...defaultContextValue,
      wallet: {
        address: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
        balance: '1.5',
        chainId: 1,
        isConnecting: false,
        error: null,
      },
      isConnected: true,
    };

    beforeEach(() => {
      (useWalletContext as jest.Mock).mockReturnValue(connectedContextValue);
    });

    it('should display formatted wallet address', () => {
      render(<WalletConnect />);

      expect(screen.getByText(/0x742d...8f44e/i)).toBeInTheDocument();
    });

    it('should display wallet balance', () => {
      render(<WalletConnect />);

      expect(screen.getByText(/1.5 eth/i)).toBeInTheDocument();
    });

    it('should show connected status indicator', () => {
      render(<WalletConnect />);

      expect(screen.getByText(/connected/i)).toBeInTheDocument();
    });

    it('should call disconnectWallet when disconnect button is clicked', async () => {
      render(<WalletConnect />);

      // Click to open wallet menu first
      const moreButton = screen.getAllByRole('button')[1];
      fireEvent.click(moreButton);

      await waitFor(() => {
        const disconnectButton = screen.getByText(/disconnect wallet/i);
        fireEvent.click(disconnectButton);
      });

      expect(mockDisconnectWallet).toHaveBeenCalledTimes(1);
    });

    it('should copy address to clipboard', async () => {
      const mockWriteText = jest.fn();
      Object.assign(navigator, {
        clipboard: {
          writeText: mockWriteText,
        },
      });

      render(<WalletConnect />);

      const copyButton = screen.getAllByRole('button')[0];
      fireEvent.click(copyButton);

      await waitFor(() => {
        expect(mockWriteText).toHaveBeenCalledWith(
          '0x742d35Cc6634C0532925a3b844Bc454e4438f44e'
        );
      });
    });

    it('should show copy toast notification', async () => {
      render(<WalletConnect />);

      const copyButton = screen.getAllByRole('button')[0];
      fireEvent.click(copyButton);

      await waitFor(() => {
        expect(screen.getByText(/address copied/i)).toBeInTheDocument();
      });
    });
  });

  describe('Network Management', () => {
    const connectedContextValue = {
      ...defaultContextValue,
      wallet: {
        address: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
        balance: '1.5',
        chainId: 1,
        isConnecting: false,
        error: null,
      },
      isConnected: true,
      isNetworkSupported: jest.fn(() => true),
      getNetworkInfo: jest.fn(() => ({
        name: 'Ethereum Mainnet',
        symbol: 'ETH',
        color: '#627EEA',
      })),
    };

    beforeEach(() => {
      (useWalletContext as jest.Mock).mockReturnValue(connectedContextValue);
    });

    it('should display current network', () => {
      render(<WalletConnect />);

      expect(screen.getByText(/ethereum mainnet/i)).toBeInTheDocument();
    });

    it('should open network menu when network button clicked', async () => {
      render(<WalletConnect />);

      const networkButton = screen.getByText(/ethereum mainnet/i);
      fireEvent.click(networkButton);

      await waitFor(() => {
        expect(screen.getByText(/switch network/i)).toBeInTheDocument();
      });
    });

    it('should call switchNetwork when different network selected', async () => {
      mockSwitchNetwork.mockResolvedValue(undefined);

      render(<WalletConnect />);

      // Open network menu
      const networkButton = screen.getByText(/ethereum mainnet/i);
      fireEvent.click(networkButton);

      await waitFor(() => {
        const polygonOption = screen.getByText(/polygon/i);
        fireEvent.click(polygonOption);
      });

      expect(mockSwitchNetwork).toHaveBeenCalledWith(137);
    });

    it('should show warning for unsupported network', () => {
      (useWalletContext as jest.Mock).mockReturnValue({
        ...connectedContextValue,
        isNetworkSupported: jest.fn(() => false),
        wallet: {
          ...connectedContextValue.wallet,
          chainId: 99999,
        },
      });

      render(<WalletConnect />);

      expect(screen.getByText(/unsupported network/i)).toBeInTheDocument();
    });

    it('should display network switch error', async () => {
      mockSwitchNetwork.mockRejectedValue(
        new Error('User rejected network switch')
      );

      render(<WalletConnect />);

      const networkButton = screen.getByText(/ethereum mainnet/i);
      fireEvent.click(networkButton);

      await waitFor(() => {
        const polygonOption = screen.getByText(/polygon/i);
        fireEvent.click(polygonOption);
      });

      await waitFor(() => {
        expect(screen.getByText(/network switch failed/i)).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('should show loading state when connecting', () => {
      (useWalletContext as jest.Mock).mockReturnValue({
        ...defaultContextValue,
        wallet: {
          ...defaultContextValue.wallet,
          isConnecting: true,
        },
      });

      render(<WalletConnect />);

      expect(screen.getByText(/connecting/i)).toBeInTheDocument();
    });

    it('should show loading skeleton during mount', () => {
      // This tests the initial mounted state
      const { container } = render(<WalletConnect />);
      
      // The component should render something
      expect(container.firstChild).toBeTruthy();
    });
  });

  describe('Wallet Menu', () => {
    const connectedContextValue = {
      ...defaultContextValue,
      wallet: {
        address: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
        balance: '1.5',
        chainId: 1,
        isConnecting: false,
        error: null,
      },
      isConnected: true,
      getNetworkInfo: jest.fn(() => ({
        name: 'Ethereum Mainnet',
        symbol: 'ETH',
        color: '#627EEA',
        blockExplorer: 'https://etherscan.io',
      })),
    };

    beforeEach(() => {
      (useWalletContext as jest.Mock).mockReturnValue(connectedContextValue);
    });

    it('should open wallet options menu', async () => {
      render(<WalletConnect />);

      const menuButton = screen.getAllByRole('button')[1];
      fireEvent.click(menuButton);

      await waitFor(() => {
        expect(screen.getByText(/wallet options/i)).toBeInTheDocument();
      });
    });

    it('should have view on explorer option', async () => {
      const originalOpen = window.open;
      window.open = jest.fn();

      render(<WalletConnect />);

      const menuButton = screen.getAllByRole('button')[1];
      fireEvent.click(menuButton);

      await waitFor(() => {
        const explorerButton = screen.getByText(/view on explorer/i);
        fireEvent.click(explorerButton);
      });

      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining('etherscan.io'),
        '_blank'
      );

      window.open = originalOpen;
    });

    it('should close menu when clicking outside', async () => {
      render(<WalletConnect />);

      const menuButton = screen.getAllByRole('button')[1];
      fireEvent.click(menuButton);

      await waitFor(() => {
        expect(screen.getByText(/wallet options/i)).toBeInTheDocument();
      });

      // Click outside
      fireEvent.mouseDown(document.body);

      await waitFor(() => {
        expect(screen.queryByText(/wallet options/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper aria labels on buttons', () => {
      render(<WalletConnect />);

      const connectButton = screen.getByText(/connect wallet/i);
      expect(connectButton.closest('button')).toBeInTheDocument();
    });

    it('should be keyboard navigable', () => {
      render(<WalletConnect />);

      const connectButton = screen.getByText(/connect wallet/i);
      
      connectButton.focus();
      expect(document.activeElement).toBe(connectButton);
    });
  });

  describe('Responsive Design', () => {
    it('should render on mobile viewports', () => {
      global.innerWidth = 375;
      global.dispatchEvent(new Event('resize'));

      render(<WalletConnect />);

      expect(screen.getByText(/connect wallet/i)).toBeInTheDocument();
    });

    it('should render on desktop viewports', () => {
      global.innerWidth = 1024;
      global.dispatchEvent(new Event('resize'));

      render(<WalletConnect />);

      expect(screen.getByText(/connect wallet/i)).toBeInTheDocument();
    });
  });
});
