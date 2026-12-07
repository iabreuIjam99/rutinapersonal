import { describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { BigButton } from './BigButton'

describe('BigButton', () => {
  test('renderiza primary/xl por defecto con bg-ember-500 y min-h-[88px]', () => {
    render(<BigButton>Serie completada</BigButton>)
    const button = screen.getByRole('button')
    expect(button).toHaveClass('bg-ember-500')
    expect(button).toHaveClass('min-h-[88px]')
  })

  test('dispara onClick al hacer clic', () => {
    const onClick = vi.fn()
    render(<BigButton onClick={onClick}>Serie completada</BigButton>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  test('disabled bloquea el clic', () => {
    const onClick = vi.fn()
    render(<BigButton disabled onClick={onClick}>Serie completada</BigButton>)
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})
