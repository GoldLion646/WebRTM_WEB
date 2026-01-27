"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signUp } from "@/lib/auth"
import { toast } from "sonner"
import { ArrowLeft } from "lucide-react"

interface SignUpPageProps {
  onSignUp: (data: { firstName: string; lastName: string; email: string; password: string }) => void
  onBackToLogin: () => void
  role?: "operator" | "manager"
}

export default function SignUpPage({ onSignUp, onBackToLogin, role = "operator" }: SignUpPageProps) {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [emailError, setEmailError] = useState("")
  const [passwordError, setPasswordError] = useState("")
  const [confirmPasswordError, setConfirmPasswordError] = useState("")

  // Validate email format
  const validateEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(value.trim())
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setEmail(value)
    
    // Validate email
    if (value && !validateEmail(value)) {
      setEmailError("Please enter a valid email address")
    } else {
      setEmailError("")
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    
    // Clear previous errors
    setPasswordError("")
    setConfirmPasswordError("")
    setEmailError("")

    // Validate all required fields
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      return false
    }

    // Validate email
    if (!validateEmail(email)) {
      setEmailError("Please enter a valid email address")
      return false
    }

    // Validate password length
    if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters long")
      return false
    }

    // Validate password match
    if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match")
      return false
    }

    setIsLoading(true)

    const result = await signUp({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      password: password,
      role: role,
    })

    setIsLoading(false)

    if (result.success && result.user) {
      toast.success("Your registration has been successful. Please wait for the administrator to approve.")
      // Navigate back to sign-in page after showing toast
      setTimeout(() => {
        // Call the callback for cleanup
        onSignUp({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password: password,
        })
        // Navigate back to auth screen
        onBackToLogin()
      }, 1500) // Wait 1.5 seconds to show the toast message
    } else {
      toast.error(result.error || "Failed to create account. Please try again.")
    }
    return false
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setPassword(value)
    setPasswordError("")
    
    // Clear confirm password error if passwords match
    if (value === confirmPassword) {
      setConfirmPasswordError("")
    }
  }

  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setConfirmPassword(value)
    
    // Validate match in real-time
    if (value && value !== password) {
      setConfirmPasswordError("Passwords do not match")
    } else {
      setConfirmPasswordError("")
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-orange-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative wood pattern background */}
      <div className="absolute inset-0 opacity-5 pointer-events-none">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <pattern id="woodPattern" patternUnits="userSpaceOnUse" width="20" height="20">
              <rect width="20" height="20" fill="#8B7355"/>
              <line x1="0" y1="0" x2="20" y2="0" stroke="#A0826D" strokeWidth="0.5"/>
              <line x1="0" y1="10" x2="20" y2="10" stroke="#704214" strokeWidth="0.3"/>
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#woodPattern)"/>
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-2xl">
        <div className="w-full">
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-amber-100">
            {/* Header with gradient */}
            <div className="bg-gradient-to-r from-amber-700 to-orange-600 p-8 text-white">
              <h1 className="text-3xl font-bold mb-1">Create Account</h1>
              <p className="text-amber-50 text-sm">Join the Web RTMS community</p>
            </div>

            {/* Form content */}
            <form onSubmit={handleSubmit} className="p-8 space-y-6" noValidate>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-xs text-amber-700">👤</span>
                    First Name
                  </label>
                  <Input
                    id="firstName"
                    type="text"
                    placeholder="John"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    className="rounded-lg border-2 border-amber-200 hover:border-amber-300 focus:ring-2 focus:ring-amber-400 transition-all"
                  />
                </div>
                <div>
                  <label htmlFor="lastName" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-xs text-amber-700">👤</span>
                    Last Name
                  </label>
                  <Input
                    id="lastName"
                    type="text"
                    placeholder="Doe"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                    className="rounded-lg border-2 border-amber-200 hover:border-amber-300 focus:ring-2 focus:ring-amber-400 transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-xs text-amber-700">✉</span>
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john.doe@example.com"
                  value={email}
                  onChange={handleEmailChange}
                  required
                  className={`rounded-lg border-2 transition-all ${
                    emailError 
                      ? "border-red-300 bg-red-50" 
                      : "border-amber-200 hover:border-amber-300 focus:ring-2 focus:ring-amber-400"
                  }`}
                />
                {emailError && (
                  <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                    <span>⚠</span> {emailError}
                  </p>
                )}
                {email && !emailError && validateEmail(email) && (
                  <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                    <span>✓</span> Valid email address
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-xs text-amber-700">🔒</span>
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={handlePasswordChange}
                  required
                  className={`rounded-lg border-2 transition-all ${
                    passwordError 
                      ? "border-red-300 bg-red-50" 
                      : "border-amber-200 hover:border-amber-300 focus:ring-2 focus:ring-amber-400"
                  }`}
                />
                {passwordError && (
                  <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                    <span>⚠</span> {passwordError}
                  </p>
                )}
                {password && !passwordError && password.length >= 6 && (
                  <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                    <span>✓</span> Password is valid
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-xs text-amber-700">🔒</span>
                  Confirm Password
                </label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={handleConfirmPasswordChange}
                  required
                  className={`rounded-lg border-2 transition-all ${
                    confirmPasswordError 
                      ? "border-red-300 bg-red-50" 
                      : "border-amber-200 hover:border-amber-300 focus:ring-2 focus:ring-amber-400"
                  }`}
                />
                {confirmPasswordError && (
                  <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                    <span>⚠</span> {confirmPasswordError}
                  </p>
                )}
                {confirmPassword && !confirmPasswordError && confirmPassword === password && (
                  <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                    <span>✓</span> Passwords match
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-2">
                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
                  disabled={isLoading}
                >
                  {isLoading ? "Creating Account..." : "Create Account"}
                </Button>
                <Button
                  type="button"
                  onClick={onBackToLogin}
                  className="w-full bg-white border-2 border-amber-300 text-amber-700 font-semibold py-3 rounded-lg hover:bg-amber-50 transition-all duration-300 flex items-center justify-center gap-2"
                  disabled={isLoading}
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Login
                </Button>
              </div>
            </form>

            {/* Footer */}
            <div className="bg-gradient-to-r from-gray-50 to-amber-50 border-t border-amber-100 px-8 py-4">
              <p className="text-xs text-gray-500 text-center">
                🔒 Your data is secure and encrypted
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
