import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RainTideCard } from './RainTideCard';

afterEach(cleanup);

const base = { rain: [], tide: [], rainNow: null, tideNow: null, from: 0, to: 1, now: 0, isError: false };

describe('RainTideCard', () => {
  it('ao vivo: "Chuva e maré hoje"', () => {
    render(<MemoryRouter><RainTideCard overview={{ ...base, simulated: false }} /></MemoryRouter>);
    expect(screen.getByText('Chuva e maré hoje')).toBeInTheDocument();
  });
  it('na reprodução: diz que é a reprodução e não "hoje"', () => {
    render(<MemoryRouter><RainTideCard overview={{ ...base, simulated: true, now: Date.parse('2023-02-06T09:20:00Z') }} /></MemoryRouter>);
    expect(screen.getByText(/Chuva e maré na reprodução/)).toBeInTheDocument();
    expect(screen.queryByText('Chuva e maré hoje')).toBeNull();
  });
});
