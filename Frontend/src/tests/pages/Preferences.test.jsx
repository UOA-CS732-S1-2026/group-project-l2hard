import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Preferences from '../../pages/Preferences.jsx';
import { getProfile, updateProfile } from '../../services/profileApi.js';

vi.mock('../../component/layout/AppShell.jsx', () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock('../../component/layout/PageHeader.jsx', () => ({ default: ({ title, action }) => <header><h1>{title}</h1>{action}</header> }));
vi.mock('../../services/profileApi.js', () => ({ getProfile: vi.fn(), updateProfile: vi.fn() }));

const renderPreferences = () => render(<Preferences />);

const mockProfile = {
  preferredCuisine: ['sushi'],
  favoriteFoodCategories: ['noodles'],
  defaultMinBudget: 8,
  defaultMaxBudget: 20,
  defaultBudget: 20,
  defaultDistance: 10,
  preferredModifiers: ['spicy', 'vegetarian'],
};

describe('Preferences', () => {
  it('loads user profile into the page', async () => {
    getProfile.mockResolvedValueOnce({ data: mockProfile });
    renderPreferences();

    expect(screen.getByText(/Loading your preferences/i)).toBeInTheDocument();
    expect(await screen.findByText(/Preferences loaded successfully/i)).toBeInTheDocument();
    expect(screen.getAllByText('Sushi')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Noodles')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Spicy')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Vegetarian')[0]).toBeInTheDocument();
    expect(screen.getAllByText('$8 - $20')[0]).toBeInTheDocument();
  });

  it('requires edit mode before changing food options', async () => {
    getProfile.mockResolvedValueOnce({ data: mockProfile });
    renderPreferences();
    await screen.findByText(/Preferences loaded successfully/i);

    await userEvent.click(screen.getByRole('button', { name: /Burger/i }));

    expect(screen.getByText(/Click "Edit Preferences" first/i)).toBeInTheDocument();
  });

  it('toggles edit mode and saves preferences', async () => {
    getProfile.mockResolvedValueOnce({ data: mockProfile });
    updateProfile.mockResolvedValueOnce({});
    renderPreferences();
    await screen.findByText(/Preferences loaded successfully/i);

    await userEvent.click(screen.getByRole('button', { name: /Edit Preferences/i }));
    expect(screen.getByText('Editing enabled')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Burger/i }));
    await userEvent.click(screen.getByRole('button', { name: /Sweet/i }));
    fireEvent.change(screen.getByLabelText(/Maximum/i), { target: { value: '35' } });
    fireEvent.change(screen.getAllByRole('spinbutton')[2], { target: { value: '15' } });
    await userEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));

    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({
      preferredCuisine: expect.arrayContaining(['burger']),
      preferredModifiers: expect.arrayContaining(['spicy', 'vegetarian', 'sweet']),
      defaultMinBudget: 8,
      defaultMaxBudget: 35,
      defaultBudget: 35,
      defaultDistance: 15,
    })));
    expect(await screen.findByText(/Preferences saved successfully/i)).toBeInTheDocument();
  });

  it('resets preferences to defaults', async () => {
    getProfile.mockResolvedValueOnce({ data: mockProfile });
    updateProfile.mockResolvedValueOnce({});
    renderPreferences();
    await screen.findByText(/Preferences loaded successfully/i);

    await userEvent.click(screen.getByRole('button', { name: /Reset to Default/i }));

    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({
      preferredCuisine: ['burger', 'noodles', 'drinks'],
      preferredModifiers: ['vegetarian'],
      defaultMinBudget: 6,
      defaultMaxBudget: 20,
      defaultBudget: 20,
      defaultDistance: 10,
    })));
    expect(screen.getByText(/Preferences reset to default/i)).toBeInTheDocument();
  });

  it('shows profile API errors', async () => {
    getProfile.mockRejectedValueOnce(new Error('Profile failed'));
    renderPreferences();

    expect(await screen.findByText('Profile failed')).toBeInTheDocument();
  });
});
