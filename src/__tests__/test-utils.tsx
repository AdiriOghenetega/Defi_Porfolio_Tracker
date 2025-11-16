import { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { WalletProvider } from '@/contexts/WalletContext';

/**
 * Custom render function that wraps components with necessary providers
 * This ensures all components have access to required context
 */
interface AllTheProvidersProps {
  children: React.ReactNode;
}

const AllTheProviders = ({ children }: AllTheProvidersProps) => {
  return <WalletProvider>{children}</WalletProvider>;
};

/**
 * Custom render method that includes all providers
 * Use this instead of RTL's render for components that need context
 */
const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options });

// Re-export everything from React Testing Library
export * from '@testing-library/react';

// Override render method
export { customRender as render };

/**
 * Mock Ethereum provider for testing wallet functionality
 */
export const createMockEthereumProvider = () => {
  const listeners: Record<string, Function[]> = {};

  return {
    isMetaMask: true,
    selectedAddress: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
    chainId: '0x1',
    request: jest.fn(),
    on: jest.fn((event: string, callback: Function) => {
      if (!listeners[event]) {
        listeners[event] = [];
      }
      listeners[event].push(callback);
    }),
    removeListener: jest.fn((event: string, callback: Function) => {
      if (listeners[event]) {
        listeners[event] = listeners[event].filter((cb) => cb !== callback);
      }
    }),
    emit: (event: string, ...args: any[]) => {
      if (listeners[event]) {
        listeners[event].forEach((callback) => callback(...args));
      }
    },
    _listeners: listeners,
  };
};

/**
 * Wait for async state updates
 */
export const waitForNextUpdate = () =>
  new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Mock token data for testing
 */
export const mockTokenData = {
  ethereum: {
    usd: 2000,
    usd_24h_change: 2.5,
  },
  'usd-coin': {
    usd: 1.0,
    usd_24h_change: 0.1,
  },
  tether: {
    usd: 1.0,
    usd_24h_change: 0.05,
  },
};

/**
 * Mock portfolio data for testing
 */
export const mockPortfolio = {
  totalValue: 10000,
  tokens: [
    {
      symbol: 'ETH',
      name: 'Ethereum',
      address: '0x0000000000000000000000000000000000000000',
      decimals: 18,
      balance: '5',
      price: 2000,
      priceChange24h: 2.5,
      value: 10000,
      coingeckoId: 'ethereum',
    },
  ],
  defiPositions: [],
  last24hChange: 2.5,
  last24hChangeValue: 243.9,
  analytics: {
    topPerformer: {
      symbol: 'ETH',
      name: 'Ethereum',
      address: '0x0000000000000000000000000000000000000000',
      decimals: 18,
      balance: '5',
      price: 2000,
      priceChange24h: 2.5,
      value: 10000,
      coingeckoId: 'ethereum',
    },
    totalYield: 0,
    riskScore: 30,
    diversification: 15,
  },
};

/**
 * Mock DeFi position data
 */
export const mockDeFiPosition = {
  id: 'test-position-1',
  protocol: 'Uniswap V3',
  type: 'liquidity' as const,
  tokens: [
    {
      symbol: 'ETH',
      name: 'Ethereum',
      address: '0x0000000000000000000000000000000000000000',
      decimals: 18,
      balance: '0.5',
      price: 2000,
      priceChange24h: 2.5,
      value: 1000,
      coingeckoId: 'ethereum',
    },
    {
      symbol: 'USDC',
      name: 'USD Coin',
      address: '0xA0b86a33E6441E4c2b64B83Cc6d326D0e9bCa32e',
      decimals: 6,
      balance: '1000',
      price: 1,
      priceChange24h: 0.1,
      value: 1000,
      coingeckoId: 'usd-coin',
    },
  ],
  totalValue: 2000,
  apy: 24.5,
  rewards: [
    {
      token: 'UNI',
      amount: '12.5',
      value: 81.25,
    },
  ],
};

/**
 * Create a mock fetch response
 */
export const mockFetchResponse = (data: any, ok = true) => {
  return Promise.resolve({
    ok,
    json: () => Promise.resolve(data),
    status: ok ? 200 : 400,
    statusText: ok ? 'OK' : 'Bad Request',
  } as Response);
};

/**
 * Mock WebSocket for price updates
 */
export class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState = MockWebSocket.CONNECTING;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;

  constructor(public url: string) {
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN;
      if (this.onopen) {
        this.onopen(new Event('open'));
      }
    }, 0);
  }

  send(data: string) {
    // Mock send
  }

  close(code?: number) {
    this.readyState = MockWebSocket.CLOSED;
    if (this.onclose) {
      this.onclose(new CloseEvent('close', { code: code || 1000 }));
    }
  }

  // Simulate receiving a message
  simulateMessage(data: any) {
    if (this.onmessage && this.readyState === MockWebSocket.OPEN) {
      this.onmessage(
        new MessageEvent('message', {
          data: JSON.stringify(data),
        })
      );
    }
  }
}
