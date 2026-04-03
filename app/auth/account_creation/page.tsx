/**
 * ACCOUNT CREATION PAGE
 * 
 * PERSONAL: I developed this page to handle the multi-step account creation process for my GoLet platform
 * PURPOSE: Guide new users through profile completion after initial authentication
 * 
 * PERSONAL FEATURES I IMPLEMENTED:
 * - User authentication state checking and redirection
 * - Integration with my custom AccountCreationForm component
 * - Proper loading states and error handling
 * - Automatic redirection for users who already have complete profiles
 * 
 * REACT HOOK FIX:
 * - PERSONAL: I fixed a React Hook violation that was causing compilation failure
 * - ISSUE: useAuth() was called inside async function checkUser(), violating Rules of Hooks
 * - SOLUTION: Moved useAuth() to component top level and updated useEffect dependencies
 * - REFERENCE: React Rules of Hooks - https://reactjs.org/docs/hooks-rules.html
 * 
 * SOURCES:
 * - Next.js App Router: https://nextjs.org/docs/app
 * - Supabase Auth: https://supabase.com/docs/guides/auth
 */

"use client"

// ORGANISATIONAL: Standard React and Next.js imports
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

// PERSONAL: My custom utilities and components
import { createClient } from "@/utils/supabase/client"
import { useToast } from "@/components/ui/use-toast"
import { AccountCreationForm } from "@/components/misc/accountCreationForm"
import { useAuth } from "@/components/providers/AuthProvider"

export default function AccountCreationPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [userEmail, setUserEmail] = useState<string>("")
  const [loading, setLoading] = useState(true)
  
  // PERSONAL: Fixed hook violation - moved useAuth to component top level
  const { user } = useAuth()

  useEffect(() => {
    const checkUser = async () => {
      try {
        const supabase = createClient()
        
        if (!user) {
          toast({
            title: "Authentication Required",
            description: "Please sign in to continue.",
            variant: "destructive",
          })
          router.push('/auth/signin')
          return
        }

        // Check if user already has a complete profile
        try {
          const { data: userProfile } = await supabase
            .from('users')
            .select('first_name, last_name')
            .eq('id', user.id)
            .single()

          if (userProfile && userProfile.first_name) {
            // User already has a complete profile, redirect to home
            router.push('/')
            return
          }
        } catch (profileError) {
          console.error('Profile check error:', profileError)
          // If profile check fails, assume user needs to complete profile
          // Don't redirect, let them continue with account creation
        }

        setUserEmail(user.email || "")
        setLoading(false)
      } catch (error) {
        console.error('Error checking user:', error)
        toast({
          title: "Error",
          description: "Failed to load user data.",
          variant: "destructive",
        })
        router.push('/auth/signin')
      }
    }

    // PERSONAL: I added timeout to prevent infinite loading states
    const timeout = setTimeout(() => {
      setLoading(false)
      router.push('/auth/signin')
    }, 5000) // 5 second timeout

    checkUser()
    
    return () => clearTimeout(timeout)
  }, [router, toast, user]) // PERSONAL: Added user to dependencies after hook fix

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl mx-auto">
        <AccountCreationForm
          userEmail={userEmail}
          onComplete={() => {
            // PERSONAL: Profile creation completed, redirect to home
            router.push('/')
          }}
        />
      </div>
    </div>
  )
} 

/**
 * REFERENCES:
 * - React Rules of Hooks: https://reactjs.org/docs/hooks-rules.html
 * - Next.js App Router: https://nextjs.org/docs/app/building-your-application/routing
 * - Supabase JavaScript Client: https://supabase.com/docs/reference/javascript
 * - React useEffect Hook: https://reactjs.org/docs/hooks-effect.html
 */