import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/components/theme-provider";
import AppLayout from "@/components/app-layout";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/landing";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import DashboardPage from "@/pages/dashboard";
import WorkoutsPage from "@/pages/workouts";
import WorkoutCreatePage from "@/pages/workout-create";
import WorkoutLogPage from "@/pages/workout-log";
import WorkoutHistoryPage from "@/pages/workout-history";
import WorkoutPlanDetailPage from "@/pages/workout-plan-detail";
import ExerciseLibraryPage from "@/pages/exercise-library";
import NutritionPage from "@/pages/nutrition";
import NutritionLogPage from "@/pages/nutrition-log";
import NutritionPlanCreatePage from "@/pages/nutrition-plan-create";
import NutritionPlanDetailPage from "@/pages/nutrition-plan-detail";
import TrackingPage from "@/pages/tracking";
import ReportsPage from "@/pages/reports";
import ProfilePage from "@/pages/profile";
import GoalsPage from "@/pages/goals";
import SettingsPage from "@/pages/settings";
import PrivacyPage from "@/pages/privacy";
import TrainerClientsPage from "@/pages/trainer-clients";
import TrainerClientOverviewPage from "@/pages/trainer-client-overview";
import TrainerExercisesPage from "@/pages/trainer-exercises";
import OnboardingWizard from "@/components/onboarding-wizard";
import FloatingActionButton from "@/components/floating-action-button";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import AppErrorBoundary from "@/components/app-error-boundary";

function AuthenticatedRoutes() {
  const { user } = useAuth();
  const [location] = useLocation();
  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (!user) return false;
    return !localStorage.getItem(`fitcoach_onboarded_${user.id}`);
  });

  if (user?.userType !== "trainer" && location.startsWith("/trainer")) {
    return <Redirect to="/dashboard" />;
  }

  return (
    <>
      {showOnboarding && (
        <OnboardingWizard onComplete={() => setShowOnboarding(false)} />
      )}
      <AppLayout>
        <Switch>
        <Route path="/dashboard" component={DashboardPage} />
        <Route path="/workouts" component={WorkoutsPage} />
        <Route path="/workouts/create" component={WorkoutCreatePage} />
        <Route path="/workouts/plan/:id/edit" component={WorkoutCreatePage} />
        <Route path="/workouts/log" component={WorkoutLogPage} />
        <Route path="/workouts/history" component={WorkoutHistoryPage} />
        <Route path="/workouts/plan/:id" component={WorkoutPlanDetailPage} />
        <Route path="/workouts/exercises" component={ExerciseLibraryPage} />
        <Route path="/nutrition" component={NutritionPage} />
        <Route path="/nutrition/log" component={NutritionLogPage} />
        <Route path="/nutrition/plan/create" component={NutritionPlanCreatePage} />
        <Route path="/nutrition/plan/:id/edit" component={NutritionPlanCreatePage} />
        <Route path="/nutrition/plan/:id" component={NutritionPlanDetailPage} />
        <Route path="/tracking" component={TrackingPage} />
        <Route path="/reports" component={ReportsPage} />
        <Route path="/profile" component={ProfilePage} />
        <Route path="/profile/goals" component={GoalsPage} />
        <Route path="/settings" component={SettingsPage} />
        <Route path="/trainer/clients" component={TrainerClientsPage} />
        <Route path="/trainer/clients/:id/overview" component={TrainerClientOverviewPage} />
        <Route path="/trainer/exercises" component={TrainerExercisesPage} />
        <Route component={NotFound} />
      </Switch>
      <FloatingActionButton />
    </AppLayout>
    </>
  );
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) {
    return (
      <Switch>
        <Route path="/privacy" component={PrivacyPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/register" component={RegisterPage} />
        <Route path="/">
          <Redirect to="/dashboard" />
        </Route>
        <Route>
          <AuthenticatedRoutes />
        </Route>
      </Switch>
    );
  }

  return (
    <Switch>
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route component={LandingPage} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AuthProvider>
            <AppErrorBoundary>
              <Toaster />
              <Router />
            </AppErrorBoundary>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
