"use client"
import { useEffect } from "react"
import { useToast } from "@/hooks/use-toast"
import { departmentService } from "@/services/departmentService"
import { roleService } from "@/services/roleService"
import { userService } from "@/services/userService"
import type { Department } from "@/types/department"
import type { Role } from "@/types/role"
import type { User } from "@/types/user"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    // Simulate login
    await new Promise(resolve => setTimeout(resolve, 1000))
    // Default to DG role for demo
    router.push("/dashboard")
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Vibrant Solid Background with Welcome Text */}
      <div className="hidden lg:flex lg:w-1/2 bg-navy relative overflow-hidden items-center justify-center">
        {/* Subtle decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 -left-20 w-80 h-80 bg-gold/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-gold/5 rounded-full blur-3xl" />
        </div>
        
        {/* Main Content */}
        <div className="relative z-10 text-center px-16 max-w-xl">
          {/* Large Welcome Text */}
          <h1 className="text-5xl font-bold text-white mb-6 leading-tight">
            Bienvenue sur
            <br />
            <span className="text-gold">SMART PTBA</span>
          </h1>
          
          <p className="text-xl text-white/80 font-light mb-8">
            Plateforme de planification budgétaire gouvernementale
          </p>
          
          <div className="w-24 h-1 bg-gold mx-auto mb-8 rounded-full" />
          
          <p className="text-lg text-white/60 italic">
            &ldquo;Planifiez mieux. Exécutez juste.&rdquo;
          </p>
        </div>
      </div>

      {/* Right Side - White Background with Logo & Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          {/* SMART PTBA Logo - Centered */}
          <div className="flex flex-col items-center mb-12">
            <div className="w-16 h-16 bg-gold rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-gold/30">
              <svg viewBox="0 0 24 24" className="w-10 h-10 text-navy" fill="currentColor">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-navy tracking-tight">SMART PTBA</h2>
            <p className="text-muted-foreground text-sm mt-1">Connectez-vous à votre compte</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium text-navy">
                Adresse Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="nom@organisation.gov"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 bg-slate-50 border-border focus:border-gold focus:ring-gold/20 rounded-xl"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium text-navy">
                Mot de passe
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 bg-slate-50 border-border focus:border-gold focus:ring-gold/20 pr-12 rounded-xl"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-navy transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <button type="button" className="text-sm text-gold hover:text-gold/80 transition-colors font-medium">
                Mot de passe oublié ?
              </button>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 bg-navy hover:bg-navy/90 text-white font-semibold text-base transition-all duration-200 rounded-xl shadow-lg shadow-navy/20"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Connexion...
                </div>
              ) : (
                "Se connecter"
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-8">
            Besoin d&apos;aide ?{" "}
            <button className="text-gold hover:text-gold/80 transition-colors font-medium">
              Contacter le support
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
