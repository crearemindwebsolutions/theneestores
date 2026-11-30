import { useState, useEffect } from 'react'
import { cmsService } from './cmsService'

/**
 * Custom React hook that subscribes to store settings changes in real time.
 * Automatically updates whenever settings are saved in the Admin Portal.
 */
export function useStoreSettings() {
  const [settings, setSettings] = useState(() => cmsService.getStoreSettings())

  useEffect(() => {
    const handleUpdate = () => {
      setSettings(cmsService.getStoreSettings())
    }

    window.addEventListener('thenee_cms_updated', handleUpdate)
    window.addEventListener('storage', handleUpdate)

    return () => {
      window.removeEventListener('thenee_cms_updated', handleUpdate)
      window.removeEventListener('storage', handleUpdate)
    }
  }, [])

  return settings
}

export default useStoreSettings

