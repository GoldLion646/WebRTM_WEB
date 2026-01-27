"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LogIn } from "lucide-react"

interface AuthScreenProps {
  onLogin: (email: string, password: string, role: "operator" | "manager") => Promise<void>
  onShowSignUp: (role: "operator" | "manager") => void
}

export default function AuthScreen({ onLogin, onShowSignUp }: AuthScreenProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<"operator" | "manager">("operator")
  const [emailError, setEmailError] = useState("")
  const [passwordError, setPasswordError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Validate email format
  const validateEmail = (value: string): boolean => {
    if (!value.trim()) return false
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(value.trim())
  }

  // Validate password
  const validatePassword = (value: string): boolean => {
    return value.length >= 6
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

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setPassword(value)
    
    // Validate password
    if (value && !validatePassword(value)) {
      setPasswordError("Password must be at least 6 characters long")
    } else {
      setPasswordError("")
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    
    // Clear previous errors
    setEmailError("")
    setPasswordError("")
    
    let isValid = true
    
    // Validate email is provided and format
    if (!email.trim()) {
      setEmailError("Email is required")
      isValid = false
    } else if (!validateEmail(email)) {
      setEmailError("Please enter a valid email address")
      isValid = false
    }
    
    // Validate password is provided and format
    if (!password.trim()) {
      setPasswordError("Password is required")
      isValid = false
    } else if (!validatePassword(password)) {
      setPasswordError("Password must be at least 6 characters long")
      isValid = false
    }
    
    if (!isValid) {
      return false
    }
    
    // Set loading state and login
    setIsLoading(true)
    try {
      await onLogin(email.trim(), password, role)
    } catch (error) {
      console.error("Login error:", error)
    } finally {
      setIsLoading(false)
    }
    return false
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

      <div className="relative z-10 w-full max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Left side - Illustration and branding */}
          <div className="hidden lg:flex flex-col items-center justify-center">
            <div className="relative">
              {/* Decorative circles */}
              <div className="absolute -top-8 -left-8 w-24 h-24 rounded-full bg-gradient-to-br from-amber-200 to-orange-200 opacity-30 blur-xl"></div>
              <div className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full bg-gradient-to-tl from-yellow-200 to-amber-200 opacity-30 blur-xl"></div>
              
              {/* Wood illustration */}
              <svg 
                viewBox="0 0 200 200" 
                className="w-64 h-64 relative z-10 drop-shadow-lg"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Wooden logs/timber */}
                <g>
                  {/* Log circles */}
                  <circle cx="50" cy="50" r="35" fill="#8B6F47" stroke="#6B5436" strokeWidth="2"/>
                  <circle cx="140" cy="60" r="35" fill="#A0826D" stroke="#6B5436" strokeWidth="2"/>
                  <circle cx="100" cy="140" r="35" fill="#9B7E5D" stroke="#6B5436" strokeWidth="2"/>
                  
                  {/* Wood grain details */}
                  <ellipse cx="50" cy="50" rx="30" ry="30" fill="none" stroke="#D4AF82" strokeWidth="1" opacity="0.5"/>
                  <ellipse cx="140" cy="60" rx="30" ry="30" fill="none" stroke="#D4AF82" strokeWidth="1" opacity="0.5"/>
                  <ellipse cx="100" cy="140" rx="30" ry="30" fill="none" stroke="#D4AF82" strokeWidth="1" opacity="0.5"/>
                  
                  {/* Growth rings */}
                  <circle cx="50" cy="50" r="25" fill="none" stroke="#C19A6B" strokeWidth="0.5" opacity="0.6"/>
                  <circle cx="50" cy="50" r="20" fill="none" stroke="#C19A6B" strokeWidth="0.5" opacity="0.6"/>
                  <circle cx="50" cy="50" r="15" fill="none" stroke="#C19A6B" strokeWidth="0.5" opacity="0.6"/>
                </g>
              </svg>
            </div>
            
            <div className="mt-12 text-center">
              <h2 className="text-2xl font-bold text-amber-900 mb-2">Premium Wood Management</h2>
              <p className="text-amber-700 text-sm">Professional production tracking system</p>
            </div>
          </div>

          {/* Right side - Login form */}
          <div className="w-full">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-amber-100">
              {/* Header with gradient */}
              <div className="bg-gradient-to-r from-amber-700 to-orange-600 p-8 text-white">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="2"/>
                      <path d="M3 9h18M9 3v18"/>
                    </svg>
                  </div>
                  <h1 className="text-3xl font-bold">Web RTMS</h1>
                </div>
                <p className="text-amber-50 text-sm">Production Metrics System</p>
              </div>

              {/* Form content */}
              <form onSubmit={handleSubmit} className="p-8 space-y-6" noValidate>
                <div>
                  <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-xs text-amber-700">✉</span>
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john.doe@example.com"
                    value={email}
                    onChange={handleEmailChange}
                    required
                    className={`rounded-lg border-2 transition-all focus:ring-2 focus:ring-amber-400 ${
                      emailError 
                        ? "border-red-300 bg-red-50" 
                        : "border-amber-200 hover:border-amber-300"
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
                    Password <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={handlePasswordChange}
                    required
                    className={`rounded-lg border-2 transition-all focus:ring-2 focus:ring-amber-400 ${
                      passwordError 
                        ? "border-red-300 bg-red-50" 
                        : "border-amber-200 hover:border-amber-300"
                    }`}
                  />
                  {passwordError && (
                    <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                      <span>⚠</span> {passwordError}
                    </p>
                  )}
                  {password && !passwordError && validatePassword(password) && (
                    <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                      <span>✓</span> Password is valid
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-xs text-amber-700">👤</span>
                    Select Your Role
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole("operator")}
                      className={`py-3 px-4 rounded-lg font-semibold transition-all duration-300 border-2 ${
                        role === "operator"
                          ? "bg-gradient-to-r from-amber-600 to-orange-600 text-white border-amber-700 shadow-lg"
                          : "bg-gray-50 border-gray-200 text-gray-700 hover:border-amber-300 hover:bg-amber-50"
                      }`}
                    >
                      👨‍🔧 Operator
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole("manager")}
                      className={`py-3 px-4 rounded-lg font-semibold transition-all duration-300 border-2 ${
                        role === "manager"
                          ? "bg-gradient-to-r from-amber-600 to-orange-600 text-white border-amber-700 shadow-lg"
                          : "bg-gray-50 border-gray-200 text-gray-700 hover:border-amber-300 hover:bg-amber-50"
                      }`}
                    >
                      📊 Manager
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <Button 
                    type="submit" 
                    className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2"
                    disabled={isLoading}
                  >
                    <LogIn className="w-5 h-5" />
                    {isLoading ? "Signing in..." : "Sign In"}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => onShowSignUp(role)}
                    className="w-full bg-white border-2 border-amber-300 text-amber-700 font-semibold py-3 rounded-lg hover:bg-amber-50 transition-all duration-300"
                    disabled={isLoading}
                  >
                    Create New Account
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
    </div>
  )
}
