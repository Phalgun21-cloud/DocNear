import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DoctorCard } from './DoctorCard';
import { StarInput, StatusBadge } from './ui';
import type { DirectoryDoctor } from '../types';

const doctor: DirectoryDoctor = {
  id: '11111111-1111-4111-8111-000000000001',
  full_name: 'Sarah Johnson',
  specialization_id: 'x',
  specialization: 'Cardiologist',
  qualification: 'MD',
  bio: null,
  experience_years: 15,
  consultation_fee: 150,
  is_available: true,
  address: '123 Medical Plaza',
  city: 'New York',
  latitude: 40.758,
  longitude: -73.9855,
  timezone: 'America/New_York',
  slot_duration_minutes: 30,
  avg_rating: 4.5,
  review_count: 2,
  created_at: '',
};

describe('DoctorCard', () => {
  it('renders doctor details and links to the profile', () => {
    render(
      <MemoryRouter>
        <DoctorCard doctor={doctor} distanceKm={2.34} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Dr. Sarah Johnson')).toBeInTheDocument();
    expect(screen.getByText('Cardiologist')).toBeInTheDocument();
    expect(screen.getByText('MD · 15 yrs experience')).toBeInTheDocument();
    expect(screen.getByText('2.3 km away')).toBeInTheDocument();
    expect(screen.getByText('$150')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', `/doctors/${doctor.id}`);
  });

  it('marks doctors who are away and new doctors without reviews', () => {
    render(
      <MemoryRouter>
        <DoctorCard doctor={{ ...doctor, is_available: false, review_count: 0 }} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Away')).toBeInTheDocument();
    expect(screen.getByText('New')).toBeInTheDocument();
  });
});

describe('ui', () => {
  it('StarInput reports the chosen rating', async () => {
    const onChange = vi.fn();
    render(<StarInput value={0} onChange={onChange} />);
    await userEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('StatusBadge capitalizes status', () => {
    render(<StatusBadge status="confirmed" />);
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });
});
