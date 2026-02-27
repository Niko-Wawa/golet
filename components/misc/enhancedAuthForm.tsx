/**
 * ENHANCED AUTHENTICATION FORM COMPONENT
 * 
 * PERSONAL: I developed this comprehensive authentication component for my GoLet rental platform
 * PURPOSE: Multi-state authentication form handling signup, signin, password reset, and email verification
 * 
 * SOURCES:
 * - Supabase Auth docs: https://supabase.com/docs/guides/auth
 * - shadcn/ui components: https://ui.shadcn.com/
 * - Next.js App Router: https://nextjs.org/docs/app
 * 
 * PERSONAL ADAPTATIONS:
 * - I integrated OTP verification flow for secure email confirmation
 * - I added custom error handling and user feedback messages
 * - I implemented state machine pattern for smooth auth flow transitions
 * - I customized the UI to match my GoLet branding and design system
 * 
 * 
 * PERSONAL IMPLEMENTATION:
 * - I designed this as a single component that handles multiple auth states
 * - Created a state machine pattern to switch between signin/signup/reset/verify
 * - Integrated with my custom Supabase API wrapper
 * - Added comprehensive error handling and user feedback
 * - Implemented OAuth (Google) alongside email/password auth
 * 
 * AI ASSISTANCE:
 * - ChatGPT helped me understand the state machine pattern for auth flows
 * - Got guidance on TypeScript typing for the stateInfo configuration object
 * - Learned about handling unconfirmed email errors from Supabase
 * 
 * ADAPTATIONS:
 * - Modified from typical separate signin/signup pages to single component
 * - Added email verification step before profile creation
 * - Integrated password visibility toggle
 * - Added real-time form validation with error messages
 * 
 * FLOW:
 * 1. User enters email/password
 * 2. On signup -> Email verification (OTP)
 * 3. After verification -> Profile creation form
 * 4. On signin -> Check email verified, then redirect to dashboard
 */

"use client"

// ORGANISATIONAL: Next.js and React imports
import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"

// EXTERNAL: shadcn/ui component library - https://ui.shadcn.com/
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"

// PERSONAL: My Supabase API client wrapper
import { createApiClient } from "@/utils/supabase/api"
import { createClient } from "@/utils/supabase/client"

// PERSONAL: My custom types for authentication states
import { AuthState, type StateInfo } from "@/utils/types"

// EXTERNAL: Icon libraries
import SiGoogle from "@icons-pack/react-simple-icons/icons/SiGoogle"
import { Eye, EyeOff, Mail, Lock, User, Github } from "lucide-react"

// PERSONAL: My other authentication components
import { AccountCreationForm } from "./accountCreationForm"
import { OtpVerification } from "./OtpVerification"

export function EnhancedAuthForm({ state }: { state: AuthState }) {
  // EXTERNAL: shadcn/ui toast for notifications
  const { toast } = useToast()
  
  // PERSONAL: Initialize my Supabase API client
  const api = createApiClient(createClient())
  
  // ORGANISATIONAL: Next.js hooks
  const searchParams = useSearchParams()
  const router = useRouter()

  // PERSONAL: State management for the authentication form
  // I use a state machine pattern to handle different auth flows
  const [authState, setAuthState] = useState<AuthState>(state)
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showAccountCreation, setShowAccountCreation] = useState(false)
  const [userPassword, setUserPassword] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  // PERSONAL: Form validation function
  // AI SOURCE: ChatGPT helped with the email regex pattern
  // PURPOSE: Validate form inputs before submission to provide immediate feedback
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    // Only validate email if the current state has an email field
    if (authState === AuthState.Signin || authState === AuthState.Signup || authState === AuthState.ForgotPassword) {
      if (!email) {
        newErrors.email = "Email is required"
      } else if (!/\S+@\S+\.\S+/.test(email)) {
        // EXTERNAL: Standard email regex pattern
        newErrors.email = "Please enter a valid email address"
      }
    }

    // PERSONAL: Password validation (minimum 6 characters per Supabase requirement)
    if (!password) {
      newErrors.password = "Password is required"
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters"
    }

    // PERSONAL: Confirm password matching for signup and password update
    if ((authState === AuthState.Signup || authState === AuthState.UpdatePassword) && password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // PERSONAL: State machine configuration object
  // AI SOURCE: ChatGPT helped me design this pattern for managing multiple auth states
  // PURPOSE: Define UI and behavior for each authentication state (signup, signin, reset, etc.)
  // ADAPTATION: I created this pattern to avoid having separate components for each auth type
  const stateInfo: Record<AuthState, StateInfo> = {
    signup: {
      title: "Create Account",
      submitText: "Create Account",
      hasEmailField: true,
      hasPasswordField: true,
      hasOAuth: true,
      // PERSONAL: Signup handler with email verification flow
      // SOURCE: Supabase Auth signup - https://supabase.com/docs/guides/auth/auth-email
      onSubmit: async () => {
        if (!validateForm()) return

        setLoading(true)
        try {
          console.log('Starting signup process for email:', email)

          // EXTERNAL: Call my Supabase API wrapper for signup
          const result = await api.passwordSignup({ email, password })

          console.log('Signup result:', result) // PERSONAL: Debug logging
          console.log('Signup result.user:', result?.user)
          console.log('Signup result.session:', result?.session)

          // PERSONAL: Handle different signup result scenarios
          // AI SOURCE: ChatGPT helped me understand Supabase error codes
          if (result && result.error) {
            // Handle API-level errors (like user already exists)
            console.log('Signup error from API:', JSON.stringify(result.error))
            
            if (result.error.code === 'user_already_exists') {
              // PERSONAL: If user exists, redirect to email verification
              // This handles the case where user started signup but didn't verify
              toast({
                title: 'Account Already Exists',
                description: 'This email is already registered. Redirecting to email verification...',
              })
              setAuthState(AuthState.EmailVerification)
            } else {
              toast({
                title: 'Signup Error',
                description: result.error.message,
                variant: 'destructive',
              })
            }
          } else if (result && result.user) {
            // PERSONAL: Successful signup flow
            // Next step: Email verification before profile creation
            console.log('Signup successful, proceeding to email verification')

            toast({
              title: 'Account Created Successfully! 🎉',
              description: 'Please check your email and enter the verification code to complete your registration.',
            })

            // PERSONAL: Switch to email verification state
            // This will render the OtpVerification component
            setAuthState(AuthState.EmailVerification)
            console.log('Auth state changed to EmailVerification')
          } else {
            // PERSONAL: Handle unexpected results
            console.error('Unexpected signup result:', result)
            toast({
              title: 'Signup Error',
              description: 'An unexpected error occurred during signup. Please try again.',
              variant: 'destructive',
            })
          }
        } catch (error) {
          console.error('Signup error:', error)

          toast({
            title: 'Signup Error',
            description: error instanceof Error ? error.message : 'An error occurred during signup',
            variant: 'destructive',
          })
        } finally {
          setLoading(false)
        }
      },
    },
    signin: {
      title: "Welcome Back",
      submitText: "Sign In",
      hasEmailField: true,
      hasPasswordField: true,
      hasOAuth: true,
      // PERSONAL: Signin handler with email verification check
      // SOURCE: Supabase Auth signin - https://supabase.com/docs/guides/auth
      onSubmit: async () => {
        if (!validateForm()) return

        setLoading(true)
        try {
          // EXTERNAL: Call my Supabase API wrapper for signin
          await api.passwordSignin({ email, password })
          
          // ORGANISATIONAL: Refresh the page to update auth state
          router.refresh()
        } catch (e) {
          if (e instanceof Error) {
            // PERSONAL: Check if the error is about unconfirmed email
            // AI SOURCE: ChatGPT helped me understand Supabase error codes
            // ADAPTATION: I redirect unverified users to email verification instead of showing error
            if ((e as any).code === 'email_not_confirmed' || 
                e.message.includes('Email not confirmed') || 
                e.message.includes('verify your email')) {
              toast({
                title: "Email Not Verified",
                description: "Please check your email and complete verification to sign in.",
              })
              // Switch to email verification state
              setAuthState(AuthState.EmailVerification)
            } else {
              toast({
                title: "Sign In Error",
                description: e.message,
                variant: "destructive",
              })
            }
          }
        }
        setLoading(false)
      },
    },
    forgot_password: {
      title: "Reset Password",
      submitText: "Send Reset Email",
      hasEmailField: true,
      hasPasswordField: false,
      hasOAuth: false,
      // PERSONAL: Password reset handler
      // SOURCE: Supabase password reset - https://supabase.com/docs/guides/auth/auth-password-reset
      onSubmit: async () => {
        if (!email) {
          setErrors({ email: "Email is required" })
          return
        }

        setLoading(true)
        try {
          // EXTERNAL: Call my Supabase API wrapper for password reset
          await api.passwordReset(email)
          
          toast({
            title: "Reset Email Sent! 📧",
            description: "We've sent you an email with a link to reset your password. Please check your inbox (and spam folder).",
          })
          
          // PERSONAL: Clear the email field after successful send
          setEmail("")
          
          // PERSONAL: Show additional guidance after a delay
          setTimeout(() => {
            toast({
              title: "Next Steps",
              description: "Click the link in your email to continue. The link will expire in 1 hour.",
            })
          }, 2000)
        } catch (e) {
          if (e instanceof Error) {
            toast({
              title: "Reset Error",
              description: e.message,
              variant: "destructive",
            })
          }
        }
        setLoading(false)
      },
    },
    update_password: {
      title: "Update Password",
      submitText: "Update Password",
      hasEmailField: false,
      hasPasswordField: true,
      hasOAuth: false,
      // PERSONAL: Password update handler (after clicking reset link)
      // SOURCE: Supabase password update - https://supabase.com/docs/guides/auth
      onSubmit: async () => {
        if (!validateForm()) return

        setLoading(true)
        try {
          // EXTERNAL: Call my Supabase API wrapper to update password
          await api.passwordUpdate(password)
          
          toast({
            title: "Password Updated",
            description: "Your password has been updated successfully.",
          })
          
          // PERSONAL: Redirect to dashboard after successful update
          setTimeout(() => {
            router.push('/dashboard')
          }, 1500)
        } catch (e) {
          if (e instanceof Error) {
            toast({
              title: "Update Error",
              description: e.message,
              variant: "destructive",
            })
          }
        }
        setLoading(false)
      },
    },
    profile_setup: {
      title: "Profile Setup",
      submitText: "Complete Profile",
      hasEmailField: false,
      hasPasswordField: false,
      hasOAuth: false,
      // ORGANISATIONAL: Placeholder state - handled by AccountCreationForm component
      onSubmit: async () => {
        // This will be handled by the AccountCreationForm
      },
    },
    [AuthState.EmailVerification]: {
      title: "Email Verification",
      submitText: "Verify Email",
      hasEmailField: false,
      hasPasswordField: false,
      hasOAuth: false,
      // ORGANISATIONAL: Placeholder state - handled by OtpVerification component
      onSubmit: async () => {
        // This will be handled by the EmailConfirmation component
      },
    },
  }

  // PERSONAL: Handle toast messages from URL query parameters
  // PURPOSE: Show notifications after redirects (e.g., from OAuth callbacks)
  // AI SOURCE: ChatGPT helped with TypeScript typing for toast variants
  useEffect(() => {
    type ToastVariant = "destructive" | "default" | undefined | null
    const title = searchParams.get("toast_title") || undefined
    const description = searchParams.get("toast_description") || undefined
    const variant = searchParams.get("toast_variant") as ToastVariant

    if (title || description) {
      // PERSONAL: Small delay to ensure component is mounted before showing toast
      setTimeout(
        () =>
          toast({
            title,
            description,
            variant,
          }),
        100,
      )
    }
  }, [searchParams, toast])

  const currState = stateInfo[authState]

  // PERSONAL: Conditional rendering based on authentication flow state
  // This implements a multi-step authentication process:
  // 1. Signup/Signin form (this component)
  // 2. Email verification (OtpVerification component)
  // 3. Profile creation (AccountCreationForm component)
  
  // Show account creation form after successful email verification
  if (showAccountCreation) {
    return (
      <AccountCreationForm
        userEmail={email}
        userPassword={userPassword}
        onComplete={() => {
          setShowAccountCreation(false)
          // PERSONAL: Redirect to home after successful profile creation
          router.push('/')
        }}
      />
    )
  }

  // Show email verification component after signup
  if (authState === AuthState.EmailVerification) {
    return (
      <OtpVerification
        email={email}
        onComplete={() => {
          // PERSONAL: After email verification, show profile setup
          setShowAccountCreation(true)
        }}
        onBack={() => {
          // PERSONAL: Allow user to go back to signup form
          setAuthState(AuthState.Signup)
        }}
      />
    )
  }

  /**
   * UI SECTION - AUTHENTICATION FORM
   * 
   * EXTERNAL: Using shadcn/ui components - https://ui.shadcn.com/
   * - Card, CardHeader, CardContent, CardFooter for layout
   * - Button, Input, Label for form elements
   * 
   * PERSONAL DESIGN CHOICES:
   * - Single card layout that adapts based on auth state
   * - Icon-based visual feedback (Mail, Lock, User icons)
   * - Password visibility toggle
   * - Real-time error display under each field
   * - OAuth button for Google signin
   * - State switching links at bottom (signin <-> signup)
   * 
   * EXTERNAL: Tailwind CSS for styling - https://tailwindcss.com/
   * EXTERNAL: Lucide icons - https://lucide.dev/
   * 
   * ADAPTATION: I designed this to be a single form that changes based on state
   * instead of having separate signin/signup pages
   */
  return (
    <Card className="w-full max-w-md mx-auto">
      <form onSubmit={(e) => {
        e.preventDefault();
        currState.onSubmit();
      }}>
          <CardHeader className="text-center">
            <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto mb-4">
              <User className="h-8 w-8 text-primary" />
            </div>
            {/* PERSONAL: Dynamic title based on current auth state */}
            <CardTitle className="text-2xl">{currState.title}</CardTitle>
            <CardDescription>
              {authState === AuthState.Signin && "Sign in to your account to continue"}
              {authState === AuthState.Signup && "Create your account to get started"}
              {authState === AuthState.ForgotPassword && "Enter your email to reset your password"}
              {authState === AuthState.UpdatePassword && "Enter your new password"}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              {/* PERSONAL: Conditionally render email field based on auth state */}
              {currState.hasEmailField && (
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (errors.email) setErrors((prev) => ({ ...prev, email: "" }))
                      }}
                      disabled={loading}
                      className={`pl-10 ${errors.email ? "border-red-500" : ""}`}
                      required
                    />
                  </div>
                  {errors.email && <p className="text-sm text-red-500">{errors.email}</p>}
                </div>
              )}

              {currState.hasPasswordField && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      {authState === AuthState.Signin && (
                        <Link
                          href="#"
                          onClick={() => setAuthState(AuthState.ForgotPassword)}
                          className="text-sm text-primary hover:underline"
                        >
                          Forgot password?
                        </Link>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          if (errors.password) setErrors((prev) => ({ ...prev, password: "" }))
                        }}
                        disabled={loading}
                        className={`pl-10 pr-10 ${errors.password ? "border-red-500" : ""}`}
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    {errors.password && <p className="text-sm text-red-500">{errors.password}</p>}
                  </div>

                  {(authState === AuthState.Signup || authState === AuthState.UpdatePassword) && (
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="confirmPassword"
                          type={showPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value)
                            if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: "" }))
                          }}
                          disabled={loading}
                          className={`pl-10 ${errors.confirmPassword ? "border-red-500" : ""}`}
                          required
                        />
                      </div>
                      {errors.confirmPassword && <p className="text-sm text-red-500">{errors.confirmPassword}</p>}
                    </div>
                  )}
                </>
              )}

              {/* PERSONAL: OAuth buttons section */}
              {/* SOURCE: Supabase OAuth - https://supabase.com/docs/guides/auth/social-login */}
              {/* ADAPTATION: I added Google OAuth as an alternative to email/password */}
              {currState.hasOAuth && (
                <div className="space-y-3">
                  {/* EXTERNAL: Divider pattern from shadcn/ui examples */}
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {/* PERSONAL: Google OAuth button */}
                    {/* EXTERNAL: Google icon from @icons-pack/react-simple-icons */}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => api.oauthSignin("google")}
                      disabled={loading}
                      className="w-full"
                    >
                      <SiGoogle className="mr-2 h-4 w-4" />
                      Continue with Google
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>

          <CardFooter>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Please wait..." : currState.submitText}
            </Button>
          </CardFooter>

          {/* PERSONAL: State switching links */}
          {/* PURPOSE: Allow users to switch between signin/signup/reset without page reload */}
          <div className="px-6 pb-6 text-center space-y-2">

            {authState === AuthState.Signin && (
              <p className="text-sm text-muted-foreground">
                Don't have an account?{" "}
                <Link
                  href="#"
                  onClick={() => setAuthState(AuthState.Signup)}
                  className="text-primary hover:underline"
                >
                  Sign up
                </Link>
              </p>
            )}

            {authState === AuthState.Signup && (
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  href="#"
                  onClick={() => setAuthState(AuthState.Signin)}
                  className="text-primary hover:underline"
                >
                  Sign in
                </Link>
              </p>
            )}

            {authState === AuthState.ForgotPassword && (
              <p className="text-sm text-muted-foreground">
                Remember your password?{" "}
                <Link
                  href="#"
                  onClick={() => setAuthState(AuthState.Signin)}
                  className="text-primary hover:underline"
                >
                  Sign in
                </Link>
              </p>
            )}
          </div>
        </form>
      </Card>
  )
}

/**
 * REFERENCES FOR THIS FILE:
 * 
 * Documentation:
 * - Supabase Auth: https://supabase.com/docs/guides/auth
 * - Supabase Email OTP: https://supabase.com/docs/guides/auth/auth-email
 * - Supabase OAuth: https://supabase.com/docs/guides/auth/social-login/auth-google
 * - shadcn/ui: https://ui.shadcn.com/
 * - Next.js App Router: https://nextjs.org/docs/app
 * - Lucide Icons: https://lucide.dev/
 * 
 * AI Assistance:
 * - ChatGPT: State machine pattern for auth flows
 * - ChatGPT: TypeScript typing for configuration objects
 * - ChatGPT: Error handling patterns for Supabase auth
 * - ChatGPT: Email regex validation pattern
 * 
 * REFERENCES:
 * - Supabase JavaScript Client: https://supabase.com/docs/reference/javascript
 * - React Hook Form: https://react-hook-form.com/
 * - Zod Validation: https://zod.dev/
 * - Lucide React Icons: https://lucide.dev/
 * - shadcn/ui Documentation: https://ui.shadcn.com/docs
 */
