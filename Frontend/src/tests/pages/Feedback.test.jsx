import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Feedback from '../../pages/Feedback.jsx';
import { submitFeedback } from '../../services/feedbackApi.js';

vi.mock('../../component/layout/AppShell.jsx', () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock('../../component/layout/PageHeader.jsx', () => ({ default: ({ title }) => <header><h1>{title}</h1></header> }));
vi.mock('../../services/feedbackApi.js', () => ({ submitFeedback: vi.fn() }));

describe('Feedback', () => {
  it('adds quick tags and recommendation signals to the message', async () => {
    render(<Feedback />);

    await userEvent.click(screen.getByRole('button', { name: 'Too expensive' }));
    await userEvent.click(screen.getByRole('button', { name: 'The price filter felt wrong' }));

    expect(screen.getByRole('textbox').value).toContain('Too expensive');
    expect(screen.getByRole('textbox').value).toContain('The price filter felt wrong');
  });

  it('updates rating and feedback type', async () => {
    render(<Feedback />);

    await userEvent.click(screen.getByRole('button', { name: '2 star rating' }));
    await userEvent.click(screen.getByRole('button', { name: 'Preferences' }));

    expect(screen.getByText('Current focus: Preferences')).toBeInTheDocument();
  });

  it('blocks empty feedback submission', async () => {
    render(<Feedback />);

    await userEvent.click(screen.getByRole('button', { name: /Send Feedback/i }));

    expect(screen.getByText('Please write a short feedback message.')).toBeInTheDocument();
  });

  it('submits feedback and clears the message', async () => {
    submitFeedback.mockResolvedValueOnce({});
    render(<Feedback />);

    await userEvent.type(screen.getByRole('textbox'), 'The ramen recommendation was useful.');
    await userEvent.click(screen.getByRole('button', { name: '5 star rating' }));
    await userEvent.click(screen.getByRole('button', { name: /Send Feedback/i }));

    await waitFor(() => expect(submitFeedback).toHaveBeenCalledWith({
      type: 'recommendation',
      rating: 5,
      message: 'The ramen recommendation was useful.',
      page: 'feedback',
    }));
    expect(screen.getByText('Feedback submitted.')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('shows submit errors', async () => {
    submitFeedback.mockRejectedValueOnce(new Error('Submit failed'));
    render(<Feedback />);

    await userEvent.type(screen.getByRole('textbox'), 'Bad match');
    await userEvent.click(screen.getByRole('button', { name: /Send Feedback/i }));

    expect(await screen.findByText('Submit failed')).toBeInTheDocument();
  });
});
