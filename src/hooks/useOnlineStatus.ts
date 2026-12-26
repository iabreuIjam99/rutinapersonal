import { useEffect, useState } from 'react'

function readOnline(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  return navigator.onLine
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState<boolean>(readOnline)

  useEffect(() => {
    const update = (): void => {
      setOnline(readOnline())
    }

    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    update()

    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  return online
}
