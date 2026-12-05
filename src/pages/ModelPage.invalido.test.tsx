import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderPage } from '@/test/render';

// Cartão que não bate com o contrato: a tela mostra EmptyState, nunca números inventados (como no rain_v1_card.json).
vi.mock('@/features/model/schemas/modeloCard.schema', () => ({ loadModeloCard: () => null }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { username: 'sintetico', role: 'USER' } }) }));
import { ModelPage } from './ModelPage';

describe('ModelPage com cartão inválido', () => {
  it('mostra o estado vazio em vez das abas do modelo', () => {
    renderPage(<ModelPage />);
    expect(screen.getByText('Cartão do modelo inválido.')).toBeInTheDocument();
    expect(screen.queryByTestId('aba-alerta')).toBeNull();
  });
});
