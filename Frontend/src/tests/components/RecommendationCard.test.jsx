import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import RecommendationCard from '../../component/RecommendationCard.jsx';
import { submitFeedback } from '../../services/feedbackApi.js';

const { showToast } = vi.hoisted(() => ({ showToast: vi.fn() }));

vi.mock('../../hooks/useToast.js', () => ({
  useToast: () => ({ showToast }),
}));

vi.mock('../../services/feedbackApi.js', () => ({
  submitFeedback: vi.fn(),
}));

const baseCard = {
  id: 'menu-1',
  dish: 'Spicy Ramen',
  reasonTags: ['Noodles', '$18.50'],
  fullReason: 'Warm and filling.',
  priceInfo: { isCombo: false, totalPrice: 18.5, displayText: '$18.50' },
  body: 'Good for a fast lunch.',
  restaurants: [{ name: 'Ramen Do', mapUrl: 'https://maps.example/ramen', distanceLabel: '8 min walk' }],
};

describe('RecommendationCard', () => {
  it('renders dish, price, tags, body and map links', () => {
    render(<RecommendationCard {...baseCard} />);

    expect(screen.getByText('Spicy Ramen')).toBeInTheDocument();
    expect(screen.getAllByText('$18.50').length).toBeGreaterThan(0);
    expect(screen.getByText('Noodles')).toBeInTheDocument();
    expect(screen.getByText('Good match for ramen near UOA')).toBeInTheDocument();
    expect(screen.getByText('8 min walk · $18.50')).toBeInTheDocument();
    expect(screen.getByText('Ramen Do')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View map/i })).toHaveAttribute('target', '_blank');
  });

  it('calls favorite and delete actions', async () => {
    const onFavoriteToggle = vi.fn();
    const onDelete = vi.fn();
    render(
      <RecommendationCard
        {...baseCard}
        onFavoriteToggle={onFavoriteToggle}
        showDeleteButton
        onDelete={onDelete}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    await userEvent.click(screen.getByRole('button', { name: /Remove Spicy Ramen/i }));

    expect(onFavoriteToggle).toHaveBeenCalled();
    expect(onDelete).toHaveBeenCalled();
  });

  it('disables the favorite button while saving', () => {
    render(<RecommendationCard {...baseCard} isSavingFavorite onFavoriteToggle={vi.fn()} />);

    expect(screen.getByRole('button', { name: /Save Spicy Ramen/i })).toBeDisabled();
  });

  it('submits good and bad recommendation feedback', async () => {
    submitFeedback.mockResolvedValue({});
    render(<RecommendationCard {...baseCard} showFeedbackButtons />);

    await userEvent.click(screen.getByRole('button', { name: /Good match/i }));
    await userEvent.click(screen.getByRole('button', { name: /Not for me/i }));

    expect(submitFeedback).toHaveBeenCalledWith(expect.objectContaining({ type: 'recommendation', rating: 5, relatedMenuId: 'menu-1' }));
    expect(submitFeedback).toHaveBeenCalledWith(expect.objectContaining({ type: 'recommendation', rating: 2, relatedMenuId: 'menu-1' }));
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/learn|tune/i), expect.any(String));
  });

  it('shows a toast if feedback submission fails', async () => {
    submitFeedback.mockRejectedValueOnce(new Error('feedback failed'));
    render(<RecommendationCard {...baseCard} showFeedbackButtons />);

    await userEvent.click(screen.getByRole('button', { name: /Good match/i }));

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('feedback failed', 'error'));
  });
});
