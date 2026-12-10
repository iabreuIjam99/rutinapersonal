import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { WeightHistorySection } from './WeightHistorySection'
import type { UserProfile } from '../../data/userProfile'

const profileKg: UserProfile = {
  firstName: 'Ana',
  lastName: 'Lopez',
  age: 30,
  weight: { value: 70, unit: 'kg' },
  height: { unit: 'cm', cm: 170 },
}

const profileLb: UserProfile = {
  ...profileKg,
  weight: { value: 154.3, unit: 'lb' },
}

describe('WeightHistorySection', () => {
  it('registra el peso en kg del perfil y calcula el IMC', () => {
    const onRecord = vi.fn()
    render(
      <WeightHistorySection entries={[]} profile={profileKg} onRecord={onRecord} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Registrar peso de hoy' }))
    fireEvent.change(screen.getByLabelText('Peso de hoy (kg)'), {
      target: { value: '80' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar peso' }))

    expect(onRecord).toHaveBeenCalledWith(80, 27.7)
    expect(screen.getByText('Peso registrado.')).toBeInTheDocument()
  })

  it('convierte libras a kg antes de guardar', () => {
    const onRecord = vi.fn()
    render(
      <WeightHistorySection entries={[]} profile={profileLb} onRecord={onRecord} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Registrar peso de hoy' }))
    fireEvent.change(screen.getByLabelText('Peso de hoy (lb)'), {
      target: { value: '165' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar peso' }))

    const [weightKg, bmi] = onRecord.mock.calls[0]!
    expect(weightKg).toBeCloseTo(74.84, 2)
    expect(bmi).toBeCloseTo(25.9, 1)
  })

  it('sin perfil registra en kg con IMC nulo', () => {
    const onRecord = vi.fn()
    render(
      <WeightHistorySection entries={[]} profile={null} onRecord={onRecord} />,
    )

    expect(
      screen.getByText(/Sin perfil se guarda en kg/),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Registrar peso de hoy' }))
    fireEvent.change(screen.getByLabelText('Peso de hoy (kg)'), {
      target: { value: '70' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar peso' }))

    expect(onRecord).toHaveBeenCalledWith(70, null)
  })

  it('rechaza un peso inválido', () => {
    const onRecord = vi.fn()
    render(
      <WeightHistorySection entries={[]} profile={profileKg} onRecord={onRecord} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Registrar peso de hoy' }))
    fireEvent.change(screen.getByLabelText('Peso de hoy (kg)'), {
      target: { value: '0' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar peso' }))

    expect(onRecord).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Introduce un peso válido.')
  })
})
