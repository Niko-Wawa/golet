'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

// Dynamically import MobileChatInterface with no SSR
const MobileChatInterface = dynamic(
  () => import('@/components/MobileChatInterface'),
  { ssr: false }
)

export default function MobileChatInterfaceWrapper() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  return <MobileChatInterface />
}
