import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import QuickDecisionBar from '../../component/QuickDecisionBar.jsx';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

const renderBar = (overrides = {}) => {
  const props = {
    budget: 20,
    setBudget: vi.fn(),
    minBudget: 6,
    setMinBudget: vi.fn(),
    maxBudget: 20,
    setMaxBudget: vi.fn(),
    category: 'noodles',
    setCategory: vi.fn(),
    categoryOptions: [
      { id: 'noodles', label: 'Noodles', icon: '🍜' },
      { id: 'burger', label: 'Burger', icon: '🍔' },
    ],
    distance: '10',
    setDistance: vi.fn(),
    distanceOptions: [
      { value: '10', label: 'Within 10 min' },
      { value: '20', label: 'Within 20 min' },
    ],
    ...overrides,
  };

  render(<MemoryRouter><QuickDecisionBar {...props} /></MemoryRouter>);
  return props;
};

describe('QuickDecisionBar', () => {
  it('renders category, distance, budget and pick controls', () => {
    renderBar();

    expect(screen.getByText('Noodles')).toBeInTheDocument();
    expect(screen.getByLabelText(/Minimum budget/i)).toHaveValue(6);
    expect(screen.getByLabelText(/Maximum budget/i)).toHaveValue(20);
    expect(screen.getByText('Within 10 min')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pick for me/i })).toBeInTheDocument();
  });

  it('updates selected category and budget range', async () => {
    const props = renderBar();

    await userEvent.click(screen.getByText('Burger'));
    expect(props.setCategory).toHaveBeenCalledWith('burger');

    fireEvent.change(screen.getByLabelText(/Maximum budget/i), { target: { value: '30' } });
    expect(props.setMaxBudget).toHaveBeenCalledWith(30);
  });

  it('opens distance menu and selects a distance', async () => {
    const props = renderBar();

    await userEvent.click(screen.getByText('Within 10 min'));
    const list = screen.getByRole('list');
    await userEvent.click(within(list).getByText('Within 20 min'));

    expect(props.setDistance).toHaveBeenCalledWith('20');
  });

  it('navigates to chat with a stable decision prompt', async () => {
    renderBar();

    await userEvent.click(screen.getByRole('button', { name: /Pick for me/i }));

    expect(navigate).toHaveBeenCalledWith('/chat', {
      state: expect.objectContaining({
        budget: 20,
        minBudget: 6,
        maxBudget: 20,
        category: 'noodles',
        cuisineLabel: 'Noodles',
        distance: '10',
        prompt: expect.stringContaining('$6 to $20'),
      }),
    });
  });
});
