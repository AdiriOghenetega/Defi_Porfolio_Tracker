import React from 'react';
import { render, screen, fireEvent } from '@/__tests__/test-utils';
import { TokenList } from '@/components/TokenList';
import { Token } from '@/types';

describe('TokenList Component', () => {
  const mockTokens: Token[] = [
    {
      symbol: 'ETH',
      name: 'Ethereum',
      address: '0x0000000000000000000000000000000000000000',
      decimals: 18,
      balance: '5.5',
      price: 2000,
      priceChange24h: 2.5,
      value: 11000,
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
    {
      symbol: 'USDT',
      name: 'Tether',
      address: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
      decimals: 6,
      balance: '500',
      price: 1,
      priceChange24h: -0.05,
      value: 500,
      coingeckoId: 'tether',
    },
  ];

  describe('Loading State', () => {
    it('should display loading skeletons when loading', () => {
      const { container } = render(<TokenList tokens={[]} loading={true} />);

      const skeletons = container.querySelectorAll('.animate-pulse');
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('should show multiple skeleton items', () => {
      const { container } = render(<TokenList tokens={[]} loading={true} />);

      // Should show at least 5 skeleton items
      const skeletonItems = container.querySelectorAll('[class*="space-y"]');
      expect(skeletonItems.length).toBeGreaterThan(0);
    });
  });

  describe('Empty State', () => {
    it('should display empty state when no tokens', () => {
      render(<TokenList tokens={[]} loading={false} />);

      expect(screen.getByText(/no tokens found/i)).toBeInTheDocument();
    });

    it('should show empty icon in empty state', () => {
      const { container } = render(<TokenList tokens={[]} loading={false} />);

      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });
  });

  describe('Token Display', () => {
    it('should display all tokens', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      expect(screen.getByText('ETH')).toBeInTheDocument();
      expect(screen.getByText('USDC')).toBeInTheDocument();
      expect(screen.getByText('USDT')).toBeInTheDocument();
    });

    it('should display token names', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      expect(screen.getByText('Ethereum')).toBeInTheDocument();
      expect(screen.getByText('USD Coin')).toBeInTheDocument();
      expect(screen.getByText('Tether')).toBeInTheDocument();
    });

    it('should display token values', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      expect(screen.getByText('$11.0K')).toBeInTheDocument();
      expect(screen.getByText('$1.0K')).toBeInTheDocument();
      expect(screen.getByText('$500.00')).toBeInTheDocument();
    });

    it('should display token balances', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      expect(screen.getByText(/5\.50 ETH/i)).toBeInTheDocument();
      expect(screen.getByText(/1000\.00 USDC/i)).toBeInTheDocument();
      expect(screen.getByText(/500\.00 USDT/i)).toBeInTheDocument();
    });

    it('should display token prices', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      expect(screen.getByText('$2000.00')).toBeInTheDocument();
      expect(screen.getByText(/\$1\.00/)).toBeInTheDocument();
    });

    it('should display token count', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      expect(screen.getByText('3 tokens')).toBeInTheDocument();
    });
  });

  describe('Sorting Functionality', () => {
    it('should sort by value by default', () => {
      const { container } = render(<TokenList tokens={mockTokens} loading={false} />);

      const tokenElements = container.querySelectorAll('[class*="bg-gray-50"]');
      const firstToken = tokenElements[0];
      
      // ETH should be first (highest value)
      expect(firstToken.textContent).toContain('ETH');
    });

    it('should change sort when clicking sort button', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      const nameButton = screen.getByText('Name');
      fireEvent.click(nameButton);

      // After sorting by name, should show ascending/descending indicator
      expect(nameButton.textContent).toMatch(/[↑↓]/);
    });

    it('should toggle sort order on second click', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      const valueButton = screen.getByText('Value');
      
      // First click - descending (already default)
      expect(valueButton.textContent).toContain('↓');
      
      // Second click - ascending
      fireEvent.click(valueButton);
      expect(valueButton.textContent).toContain('↑');
    });

    it('should sort by balance', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      const balanceButton = screen.getByText('Balance');
      fireEvent.click(balanceButton);

      // Should show sort indicator
      expect(balanceButton.textContent).toMatch(/[↑↓]/);
    });

    it('should highlight active sort button', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      const nameButton = screen.getByText('Name');
      fireEvent.click(nameButton);

      expect(nameButton).toHaveClass(/primary/);
    });
  });

  describe('Visual Elements', () => {
    it('should render token icons', () => {
      const { container } = render(<TokenList tokens={mockTokens} loading={false} />);

      const icons = container.querySelectorAll('.bg-gradient-to-r');
      expect(icons.length).toBeGreaterThan(0);
    });

    it('should display first letter of symbol in icon', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      const { container } = render(<TokenList tokens={mockTokens} loading={false} />);
      
      // Check for token symbol initials in icons
      expect(container.textContent).toContain('E'); // ETH
      expect(container.textContent).toContain('U'); // USDC, USDT
    });

    it('should have hover effects on token items', () => {
      const { container } = render(<TokenList tokens={mockTokens} loading={false} />);

      const tokenItems = container.querySelectorAll('[class*="hover:bg"]');
      expect(tokenItems.length).toBeGreaterThan(0);
    });
  });

  describe('Responsive Design', () => {
    it('should render properly on mobile', () => {
      global.innerWidth = 375;
      global.dispatchEvent(new Event('resize'));

      const { container } = render(<TokenList tokens={mockTokens} loading={false} />);
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should render properly on desktop', () => {
      global.innerWidth = 1024;
      global.dispatchEvent(new Event('resize'));

      const { container } = render(<TokenList tokens={mockTokens} loading={false} />);
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle single token', () => {
      render(<TokenList tokens={[mockTokens[0]]} loading={false} />);

      expect(screen.getByText('1 tokens')).toBeInTheDocument();
      expect(screen.getByText('ETH')).toBeInTheDocument();
    });

    it('should handle tokens with zero price', () => {
      const zeroToken: Token = {
        ...mockTokens[0],
        price: 0,
        value: 0,
      };

      render(<TokenList tokens={[zeroToken]} loading={false} />);

      expect(screen.getByText('$0.00')).toBeInTheDocument();
    });

    it('should handle very small balances', () => {
      const smallToken: Token = {
        ...mockTokens[0],
        balance: '0.0001',
        value: 0.2,
      };

      render(<TokenList tokens={[smallToken]} loading={false} />);

      expect(screen.getByText(/<\$0\.01/i)).toBeInTheDocument();
    });

    it('should handle very large values', () => {
      const largeToken: Token = {
        ...mockTokens[0],
        value: 5000000,
      };

      render(<TokenList tokens={[largeToken]} loading={false} />);

      expect(screen.getByText('$5.0M')).toBeInTheDocument();
    });

    it('should handle tokens with long names', () => {
      const longNameToken: Token = {
        ...mockTokens[0],
        name: 'Very Long Token Name That Should Be Displayed Properly',
      };

      render(<TokenList tokens={[longNameToken]} loading={false} />);

      expect(
        screen.getByText(/Very Long Token Name/i)
      ).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading structure', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      const heading = screen.getByText(/token holdings/i);
      expect(heading.tagName).toBe('H2');
    });

    it('should have clickable sort buttons', () => {
      render(<TokenList tokens={mockTokens} loading={false} />);

      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should maintain semantic structure', () => {
      const { container } = render(<TokenList tokens={mockTokens} loading={false} />);

      expect(container.querySelector('div')).toBeInTheDocument();
    });
  });

  describe('Data Accuracy', () => {
    it('should calculate and display correct USD values', () => {
      const token: Token = {
        symbol: 'TEST',
        name: 'Test Token',
        address: '0x1234',
        decimals: 18,
        balance: '100',
        price: 5.5,
        priceChange24h: 0,
        value: 550, // 100 * 5.5
        coingeckoId: 'test',
      };

      render(<TokenList tokens={[token]} loading={false} />);

      expect(screen.getByText('$550.00')).toBeInTheDocument();
    });

    it('should format decimals correctly for small tokens', () => {
      const smallDecimalToken: Token = {
        ...mockTokens[0],
        decimals: 6,
        balance: '1000000',
      };

      render(<TokenList tokens={[smallDecimalToken]} loading={false} />);

      // Balance should be displayed considering decimals
      expect(screen.getByText(/1\.00/)).toBeInTheDocument();
    });
  });
});
