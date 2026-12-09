import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ProfilePage } from './ProfilePage'
import { USER_PROFILE_STORAGE_KEY, loadUserProfile } from '../data/userProfile'
import { REST_PREFERENCE_STORAGE_KEY, loadRestSeconds } from '../services/restPreferences'

function renderPage(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/profile', state }]}>
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/" element={<div data-testid="home-probe">HOME</div>} />
        <Route path="/progress" element={<div data-testid="progress-probe">PROGRESO</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProfilePage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renderiza el formulario y valida antes de guardar', async () => {
    renderPage()

    expect(screen.getByRole('heading', { name: 'Tu perfil' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar perfil' }))

    expect(screen.getByText('Escribe tu nombre.')).toBeInTheDocument()
    expect(screen.getByText('Escribe tu apellido.')).toBeInTheDocument()
    expect(localStorage.getItem(USER_PROFILE_STORAGE_KEY)).toBeNull()
  })

  it('muestra el selector de idioma junto al formulario', () => {
    renderPage()

    const group = screen.getByRole('group', { name: 'Idioma' })
    expect(group).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Español' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'English' }),
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('guarda la preferencia de descanso entre series', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: '45 s' }))
    expect(loadRestSeconds()).toBe(45)
    expect(localStorage.getItem(REST_PREFERENCE_STORAGE_KEY)).toBe(
      JSON.stringify({ seconds: 45 }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Automático' }))
    expect(loadRestSeconds()).toBeNull()
  })

  it('guarda el perfil en localStorage y navega al origen', async () => {
    renderPage({ from: '/progress' })

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Lopez' } })
    fireEvent.change(screen.getByLabelText('Edad'), { target: { value: '32' } })
    fireEvent.click(screen.getByRole('button', { name: 'lb' }))
    fireEvent.change(screen.getByLabelText('Peso'), { target: { value: '150' } })
    fireEvent.click(screen.getByRole('button', { name: 'pies+pulgadas' }))
    fireEvent.change(screen.getByLabelText('Pies'), { target: { value: '5' } })
    fireEvent.change(screen.getByLabelText('Pulgadas'), { target: { value: '4' } })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar perfil' }))

    await waitFor(() => expect(screen.getByTestId('progress-probe')).toBeInTheDocument())
    expect(loadUserProfile()).toMatchObject({
      firstName: 'Ana',
      lastName: 'Lopez',
      age: 32,
      weight: { value: 150, unit: 'lb' },
      height: { unit: 'ft', feet: 5, inches: 4 },
    })
  })
})
