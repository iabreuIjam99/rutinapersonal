import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { WeightChart } from './WeightChart'
import type { WeightEntry } from '../../data/weightHistory'

const entries: WeightEntry[] = [
  { date: '2026-01-01', weightKg: 70, bmi: 22.5 },
  { date: '2026-01-10', weightKg: 68, bmi: 21.8 },
]

describe('WeightChart', () => {
  it('muestra mínimo, máximo, diferencia y gráfica accesible', () => {
    render(<WeightChart entries={entries} metric="weight" unit="kg" />)

    expect(screen.getByText(/Mín\. 68\.0 kg/)).toBeInTheDocument()
    expect(screen.getByText(/Máx\. 70\.0 kg/)).toBeInTheDocument()
    expect(
      screen.getByText('Desde el primer registro: −2.0 kg'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Gráfica de evolución de Peso' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Registros de peso' })).toBeInTheDocument()
  })

  it('convierte el peso a libras cuando el perfil usa lb', () => {
    render(<WeightChart entries={entries} metric="weight" unit="lb" />)

    expect(screen.getByText(/Mín\. 149\.9 lb/)).toBeInTheDocument()
    expect(screen.getByText(/Máx\. 154\.3 lb/)).toBeInTheDocument()
  })

  it('dibuja la métrica de IMC con los puntos disponibles', () => {
    render(<WeightChart entries={entries} metric="bmi" unit="kg" />)

    expect(
      screen.getByRole('img', { name: 'Gráfica de evolución de IMC' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Mín\. 21\.8/)).toBeInTheDocument()
    expect(screen.getByText('Desde el primer registro: −0.7')).toBeInTheDocument()
  })

  it('con un solo registro invita a registrar más días', () => {
    render(<WeightChart entries={[entries[0]!]} metric="weight" unit="kg" />)

    expect(
      screen.getByText('Registra al menos dos días para ver la evolución.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Primer registro: 70\.0 kg/)).toBeInTheDocument()
  })

  it('sin IMC explica que falta el perfil', () => {
    render(
      <WeightChart
        entries={[{ date: '2026-01-01', weightKg: 70, bmi: null }]}
        metric="bmi"
        unit="kg"
      />,
    )

    expect(
      screen.getByText('Completa tu perfil con estatura para ver el IMC.'),
    ).toBeInTheDocument()
  })
})
