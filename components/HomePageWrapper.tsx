/**
 * HOME PAGE WRAPPER - LANDING PAGE CONTAINER
 * 
 * PURPOSE: Wrapper component for landing page sections
 * 
 * SOURCES:
 * - Next.js Suspense: https://nextjs.org/docs/app/building-your-application/routing/loading-ui-and-streaming
 * - shadcn/ui: https://ui.shadcn.com/
 * 
 * PERSONAL IMPLEMENTATION:
 * - I created this wrapper to organize all landing page sections
 * - Handles URL parameter-based toast notifications
 * - Manages profile completion notifications
 * - Wraps search params in Suspense for Next.js compatibility
 * 
 * SECTIONS INCLUDED:
 * - Hero with search
 * - Features showcase
 * - Pricing information
 * - FAQ section
 * - Call to action
 * - About and comparison
 * 
 * ADAPTATION:
 * - Used Suspense boundary for useSearchParams (Next.js requirement)
 * - Integrated profile notification system
 */

"use client"

// ORGANISATIONAL: React and Next.js
import { useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"

// EXTERNAL: shadcn/ui
import { useToast } from "@/components/ui/use-toast"

// PERSONAL: My landing page sections
import { About } from '@/components/landing/About'
import { Changelog } from '@/components/landing/Changelog'
import { Comparison } from '@/components/landing/Comparison'
import { Cta } from '@/components/landing/Cta'
import { FAQ } from '@/components/landing/FAQ'
import { Features } from '@/components/landing/Features'
import { Hero } from '@/components/landing/Hero'
import { Pricing } from '@/components/landing/Pricing'
import ProfileNotification from '@/components/misc/ProfileNotification'

interface HomePageWrapperProps {
  user: any
}

// PERSONAL: Toast handler component
// ADAPTATION: Wrapped in Suspense for Next.js useSearchParams compatibility
function ToastHandler() {
  const { toast } = useToast()
  const searchParams = useSearchParams()

  useEffect(() => {
    // Handle toast messages from URL params
    const title = searchParams.get('toast_title')
    const description = searchParams.get('toast_description')
    const variant = searchParams.get('toast_variant') as 'default' | 'destructive' | undefined

    if (title || description) {
      setTimeout(() => {
        toast({
          title: title || undefined,
          description: description || undefined,
          variant,
        })
      }, 100)
    }
  }, [searchParams, toast])

  return null
}

export function HomePageWrapper({ user }: HomePageWrapperProps) {
  return (
    <>
      {/* Wrap useSearchParams usage in Suspense boundary */}
      <Suspense fallback={null}>
        <ToastHandler />
      </Suspense>
      <ProfileNotification />
      <Hero user={user} />
      <Features />
      <Pricing user={user} />
      <Comparison />
      {/* <Cta /> */}
      <About />
      <FAQ />
      <Changelog />
    </>
  )
} 