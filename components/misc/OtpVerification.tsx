/**
 * OTP VERIFICATION COMPONENT
 * 
 * PURPOSE: Handle email verification using 8-digit OTP codes sent by Supabase
 * 
 * SOURCES:
 * - Supabase Email OTP docs: https://supabase.com/docs/guides/auth/auth-email
 * - shadcn/ui components: https://ui.shadcn.com/ (Card, Button, Input)
 * - Lucide icons: https://lucide.dev/
 * 
 * PERSONAL IMPLEMENTATION:
 * - I designed the 8-digit OTP input UI with auto-focus between fields
 * - Added paste functionality to handle codes copied from email
 * - Implemented 60-second cooldown timer for resend button
 * - Created dual verification method: OTP code OR email link
 * 
 * AI ASSISTANCE:
 * - ChatGPT helped me understand Supabase OTP verification flow
 * - Got guidance on React refs for managing multiple input fields
 * - Learned about handling paste events for OTP inputs
 * 
 * ADAPTATIONS:
 * - Changed from default 6-digit to 8-digit OTP (Supabase default)
 * - Added responsive design for mobile (smaller input boxes on mobile)
 * - Integrated with parent component's authentication flow
 */

"use client"

// ORGANISATIONAL: React hooks from official documentation
import { useState, useEffect, useRef } from "react"

// EXTERNAL: shadcn/ui component library - https://ui.shadcn.com/
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"

// ORGANISATIONAL: Next.js navigation
import { useRouter } from "next/navigation"

// PERSONAL: My Supabase API client wrapper
import { createApiClient } from "@/utils/supabase/api"
import { createClient } from "@/utils/supabase/client"

// EXTERNAL: Lucide icon library - https://lucide.dev/
import { Mail, ArrowLeft, CheckCircle } from "lucide-react"
import Link from "next/link"

// PERSONAL: Component props interface
interface OtpVerificationProps {
  email: string           // User's email address for verification
  onComplete: () => void  // Callback when verification succeeds
  onBack: () => void      // Callback to return to signup form
}

export function OtpVerification({ email, onComplete, onBack }: OtpVerificationProps) {
  // EXTERNAL: shadcn/ui toast hook for notifications
  const { toast } = useToast()
  
  // ORGANISATIONAL: Next.js router for navigation
  const router = useRouter()
  
  // PERSONAL: Initialize my Supabase API client
  const api = createApiClient(createClient())
  
  // PERSONAL: State management for 8-digit OTP input
  // I chose to use an array of 8 strings for individual digit management
  const [otp, setOtp] = useState(["", "", "", "", "", "", "", ""])
  
  // PERSONAL: Loading and error states
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [resendLoading, setResendLoading] = useState(false)
  const [countdown, setCountdown] = useState(0)
  
  // AI SOURCE: ChatGPT helped me understand using refs for multiple inputs
  // PURPOSE: Store references to all 8 input fields for auto-focus functionality
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // PERSONAL: Countdown timer effect for resend button cooldown
  // PURPOSE: Prevent spam by disabling resend for 60 seconds after each send
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  // PERSONAL: Handle individual digit input with auto-focus
  // AI SOURCE: ChatGPT helped with the auto-focus logic between inputs
  // PURPOSE: Improve UX by automatically moving to next field after entering a digit
  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return // Only allow single digit
    
    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)
    setError("")

    // Auto-focus next input when user enters a digit
    if (value && index < 7) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  // PERSONAL: Handle backspace navigation between inputs
  // PURPOSE: Allow users to easily correct mistakes by moving back with backspace
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      // Move to previous input on backspace if current is empty
      inputRefs.current[index - 1]?.focus()
    }
  }

  // PERSONAL: Handle paste functionality for OTP codes
  // AI SOURCE: ChatGPT suggested using clipboard API and regex for digit extraction
  // PURPOSE: Allow users to paste the full 8-digit code from their email
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData("text/plain").replace(/\D/g, "")
    if (pastedData.length === 8) {
      const newOtp = pastedData.split("")
      setOtp(newOtp)
      setError("")
    }
  }

  // PERSONAL: Verify the OTP code with Supabase
  // SOURCE: Supabase Email OTP docs - https://supabase.com/docs/guides/auth/auth-email
  // PURPOSE: Validate the 8-digit code and complete email verification
  const handleVerify = async () => {
    const otpString = otp.join("")
    if (otpString.length !== 8) {
      setError("Please enter the 8-digit verification code")
      return
    }

    setLoading(true)
    setError("")

    try {
      // EXTERNAL: Call my Supabase API wrapper to verify OTP
      await api.verifyOtp(email, otpString)
      
      // EXTERNAL: Show success toast notification
      toast({
        title: "Email Verified!",
        description: "Your email has been successfully verified.",
      })

      // PERSONAL: Call parent component's onComplete callback
      // This allows the parent (EnhancedAuthForm) to handle the next step
      // (usually showing the profile creation form)
      onComplete()
    } catch (error) {
      console.error('OTP verification error:', error)
      setError(error instanceof Error ? error.message : 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  // PERSONAL: Resend verification email with cooldown
  // SOURCE: Supabase Auth resend functionality
  // PURPOSE: Allow users to request a new code if they didn't receive the first one
  const handleResend = async () => {
    setResendLoading(true)
    try {
      // EXTERNAL: Call my Supabase API wrapper to resend verification email
      await api.resendEmailVerification(email)
      
      toast({
        title: "Verification Email Sent!",
        description: "A new verification code has been sent. Please check your inbox and spam folder.",
      })
      
      // PERSONAL: Start 60-second cooldown to prevent spam
      setCountdown(60)
    } catch (error) {
      console.error('Resend error:', error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send verification email. Please try again.",
        variant: "destructive",
      })
    } finally {
      setResendLoading(false)
    }
  }

  /**
   * UI SECTION
   * 
   * EXTERNAL: Using shadcn/ui components (Card, Button, Input, Label)
   * SOURCE: https://ui.shadcn.com/
   * 
   * PERSONAL DESIGN CHOICES:
   * - Gradient background for visual appeal
   * - Centered card layout for focus
   * - 8 individual input boxes for OTP digits
   * - Responsive sizing (smaller on mobile with sm: breakpoints)
   * - Dual verification method: code input OR email link
   * - Countdown timer on resend button to prevent spam
   * 
   * EXTERNAL: Tailwind CSS for styling - https://tailwindcss.com/
   * EXTERNAL: Lucide icons for visual elements - https://lucide.dev/
   */
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto mb-4">
            <Mail className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Verify Your Email</CardTitle>
          <CardDescription className="space-y-2">
            <p>We've sent a verification email to <strong>{email}</strong></p>
            <p className="text-sm text-muted-foreground">
              You can either click the link in the email or enter the 8-digit code below
            </p>
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="space-y-6">
            {/* PERSONAL: 8-digit OTP input grid with auto-focus and paste support */}
            <div className="space-y-4">
              <Label htmlFor="otp">Enter verification code</Label>
              <div className="flex gap-1 sm:gap-2 justify-center px-2 max-w-full overflow-hidden" onPaste={handlePaste}>
                {otp.map((digit, index) => (
                  <Input
                    key={index}
                    ref={(el) => {
                      inputRefs.current[index] = el
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="w-10 h-10 sm:w-12 sm:h-12 text-center text-base sm:text-lg font-semibold flex-shrink-0 min-w-0"
                    disabled={loading}
                    autoComplete="one-time-code"
                  />
                ))}
              </div>
              {error && <p className="text-sm text-red-500 text-center">{error}</p>}
            </div>

            {/* Verify Button */}
            <Button 
              onClick={handleVerify} 
              disabled={loading || otp.join("").length !== 8}
              className="w-full"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Verifying...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Verify Email
                </>
              )}
            </Button>

            {/* Alternative Options */}
            <div className="text-center space-y-3">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Check your email and click the verification link
                </p>
                <p className="text-xs text-muted-foreground">
                  Didn't receive the email?
                </p>
                <Button
                  variant="link"
                  onClick={handleResend}
                  disabled={resendLoading || countdown > 0}
                  className="text-sm"
                >
                  {resendLoading ? "Sending..." : 
                   countdown > 0 ? `Resend in ${countdown}s` : "Resend verification email"}
                </Button>
              </div>
            </div>

            {/* Back Button */}
            <div className="text-center">
              <Button
                variant="ghost"
                onClick={onBack}
                disabled={loading}
                className="text-sm"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to sign up
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
} 