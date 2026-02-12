import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Dumbbell,
  Utensils,
  TrendingUp,
  Users,
  Shield,
  Smartphone,
  Target,
  BarChart3,
  Heart,
  Zap,
  ChevronRight,
  Star,
  Activity,
  Clock,
  Award,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#0d1117]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 px-4 md:px-8 py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <Dumbbell className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-lg text-white" data-testid="text-app-name">FitCoach</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <a href="#features" className="text-sm text-gray-300 hover:text-white transition-colors" data-testid="link-nav-features">Features</a>
            <a href="#how-it-works" className="text-sm text-gray-300 hover:text-white transition-colors" data-testid="link-nav-how">How It Works</a>
            <a href="#stats" className="text-sm text-gray-300 hover:text-white transition-colors" data-testid="link-nav-stats">Results</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" className="text-gray-300" data-testid="link-login">Log In</Button>
            </Link>
            <Link href="/register">
              <Button data-testid="link-register">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative min-h-[90vh] flex items-center overflow-hidden" data-testid="section-hero">
        <div className="absolute inset-0">
          <img
            src="/images/hero-gym.jpg"
            alt="Fitness training"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d1117]/95 via-[#0d1117]/80 to-[#0d1117]/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1117] via-transparent to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 py-32 w-full">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-primary/20 border border-primary/30 rounded-full px-4 py-1.5 mb-6">
              <Zap className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium text-primary" data-testid="text-hero-badge">Transform Your Body, Transform Your Life</span>
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-white mb-6 leading-[1.1]" data-testid="text-hero-title">
              Your Personal
              <span className="text-primary block">Fitness Coach</span>
            </h1>
            <p className="text-gray-300 text-base sm:text-lg md:text-xl max-w-lg mb-8 leading-relaxed">
              Track workouts, manage nutrition, monitor your progress, and connect with professional trainers — all in one powerful platform.
            </p>
            <div className="flex flex-wrap items-center gap-3 mb-10">
              <Link href="/register">
                <Button size="lg" data-testid="button-hero-start">
                  Start Free Today
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/register">
                <Button size="lg" variant="outline" className="bg-white/5 backdrop-blur-sm border-white/20 text-white" data-testid="button-hero-trainer">
                  I'm a Trainer
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span>No credit card required</span>
              </div>
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-primary" />
                <span>Install as mobile app</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-primary" />
                <span>GDPR compliant</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="relative py-20 md:py-28 px-4 bg-[#0d1117]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-4">
              <Activity className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium text-primary">Powerful Features</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4" data-testid="text-features-title">
              Everything You Need to
              <span className="text-primary"> Reach Your Goals</span>
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Whether you're a trainer managing clients or an individual tracking your fitness journey, we have the tools you need.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Dumbbell, title: "Custom Workout Plans", desc: "Create and follow personalized workout routines with 50+ exercises from our built-in library", color: "bg-red-500/10 text-red-400 border-red-500/20" },
              { icon: Utensils, title: "Nutrition Tracking", desc: "Log meals, track macros (protein, carbs, fats), and hit your daily calorie targets with ease", color: "bg-green-500/10 text-green-400 border-green-500/20" },
              { icon: TrendingUp, title: "Progress Analytics", desc: "Beautiful charts showing your weight trends, body measurements, and workout performance over time", color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
              { icon: Users, title: "Coach Connection", desc: "Trainers can manage up to 10 clients with personalized plans, progress tracking, and direct oversight", color: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
              { icon: Target, title: "Smart Goal Setting", desc: "Set fitness goals and we'll calculate your TDEE and macro targets using the Mifflin-St Jeor equation", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
              { icon: BarChart3, title: "Weekly & Monthly Reports", desc: "Get detailed reports on your workout frequency, nutrition consistency, and body composition changes", color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" },
            ].map((feature) => (
              <div
                key={feature.title}
                className="group bg-white/[0.03] border border-white/[0.06] rounded-md p-6 hover-elevate transition-colors"
                data-testid={`card-feature-${feature.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <div className={`w-11 h-11 rounded-md flex items-center justify-center mb-4 border ${feature.color}`}>
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-white text-base mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative py-20 md:py-28 px-4 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/feature-workout.jpg"
            alt="Workout training"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#0d1117]/90" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-4">
                <Heart className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-medium text-primary">For Trainers & Clients</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                Built for <span className="text-primary">Real Results</span>
              </h2>
              <div className="space-y-5">
                {[
                  { icon: Dumbbell, title: "Workout Library", desc: "Access 50+ exercises organized by muscle group with detailed instructions" },
                  { icon: Utensils, title: "Macro Calculator", desc: "Automatic TDEE and macro calculations based on your goals and activity level" },
                  { icon: TrendingUp, title: "Body Measurements", desc: "Track weight, body fat, chest, waist, arms, and more — see trends over time" },
                  { icon: Clock, title: "Activity Logging", desc: "Track daily steps, water intake, sleep hours, and active minutes" },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                      <item.icon className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white text-sm mb-0.5">{item.title}</h3>
                      <p className="text-sm text-gray-400">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <img
                src="/images/feature-nutrition.jpg"
                alt="Nutrition tracking"
                className="rounded-md w-full h-48 object-cover border border-white/10"
              />
              <img
                src="/images/feature-trainer.jpg"
                alt="Personal training"
                className="rounded-md w-full h-48 object-cover border border-white/10 mt-8"
              />
              <img
                src="/images/feature-trainer.jpg"
                alt="Coach and client"
                className="rounded-md w-full h-48 object-cover border border-white/10"
              />
              <img
                src="/images/feature-workout.jpg"
                alt="Workout session"
                className="rounded-md w-full h-48 object-cover border border-white/10 mt-8"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 md:py-28 px-4 bg-[#0d1117]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-4">
              <Award className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-medium text-primary">Simple Process</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Get Started in <span className="text-primary">3 Easy Steps</span>
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              No complicated setup. Start tracking your fitness journey in under a minute.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { step: "01", title: "Create Account", desc: "Sign up free as a client or trainer. No credit card needed.", icon: Users },
              { step: "02", title: "Set Your Goals", desc: "Define your targets and we calculate your personalized macro plan.", icon: Target },
              { step: "03", title: "Track & Transform", desc: "Log workouts, meals, and measurements. Watch your progress charts grow.", icon: TrendingUp },
            ].map((item) => (
              <div key={item.step} className="relative bg-white/[0.03] border border-white/[0.06] rounded-md p-6 text-center">
                <div className="text-5xl font-bold text-primary/15 absolute top-4 right-5">{item.step}</div>
                <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold text-white text-base mb-2">{item.title}</h3>
                <p className="text-sm text-gray-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="stats" className="py-20 md:py-28 px-4 bg-[#0a0e14] border-y border-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Trusted by <span className="text-primary">Fitness Professionals</span>
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              Join a growing community of trainers and clients achieving real results.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { value: "50+", label: "Exercises in Library", icon: Dumbbell },
              { value: "24/7", label: "Access Anywhere", icon: Smartphone },
              { value: "100%", label: "Privacy Protected", icon: Shield },
              { value: "10", label: "Clients per Trainer", icon: Users },
            ].map((stat) => (
              <div key={stat.label} className="bg-white/[0.03] border border-white/[0.06] rounded-md p-6 text-center" data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, "-")}`}>
                <stat.icon className="h-6 w-6 text-primary mx-auto mb-3" />
                <div className="text-3xl md:text-4xl font-bold text-white mb-1">{stat.value}</div>
                <div className="text-sm text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 md:py-28 px-4 bg-[#0d1117]">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to <span className="text-primary">Transform</span> Your Fitness?
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto mb-8">
            Whether you're just starting out or a seasoned trainer managing clients, FitCoach has everything you need.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/register">
              <Button size="lg" data-testid="button-cta-start">
                Start Free Today
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="bg-white/5 border-white/20 text-white" data-testid="button-cta-login">
                Already have an account?
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 py-10 px-4 bg-[#0a0e14]">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-6 mb-8">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                <Dumbbell className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-lg text-white">FitCoach</span>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-sm text-gray-400">
              <a href="#features" className="transition-colors" data-testid="link-footer-features">Features</a>
              <a href="#how-it-works" className="transition-colors" data-testid="link-footer-how">How It Works</a>
              <Link href="/privacy" className="hover:text-white transition-colors" data-testid="link-privacy">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-white transition-colors" data-testid="link-terms">Terms</Link>
            </div>
          </div>
          <div className="border-t border-white/10 pt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-gray-500">
              &copy; {new Date().getFullYear()} FitCoach. All rights reserved.
            </p>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Shield className="h-3.5 w-3.5" />
              <span>GDPR Compliant</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
