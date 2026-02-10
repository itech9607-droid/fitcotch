import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Dumbbell, Loader2 } from "lucide-react";

export default function RegisterPage() {
  const [form, setForm] = useState({ email: "", password: "", fullName: "", userType: "client" as "client" | "trainer", gdprConsent: false });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password || !form.fullName) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }
    if (form.password.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    if (!form.gdprConsent) {
      toast({ title: "You must accept the privacy policy", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      await register(form);
      setLocation("/dashboard");
    } catch (err: any) {
      const msg = err.message?.includes("409") ? "Email already registered" : "Registration failed";
      toast({ title: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-background">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-6">
          <Dumbbell className="h-7 w-7 text-primary" />
          <span className="font-bold text-xl">FitCoach</span>
        </div>
        <Card>
          <CardHeader className="pb-4">
            <CardTitle data-testid="text-register-title">Create Account</CardTitle>
            <CardDescription>Start your fitness journey today</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" placeholder="John Doe" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} data-testid="input-fullname" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@example.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} data-testid="input-email" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" placeholder="Min 8 characters" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} data-testid="input-password" />
              </div>
              <div className="space-y-2">
                <Label>I am a</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(["client", "trainer"] as const).map(type => (
                    <Button
                      key={type}
                      type="button"
                      variant={form.userType === type ? "default" : "outline"}
                      className="w-full"
                      onClick={() => setForm(f => ({ ...f, userType: type }))}
                      data-testid={`button-type-${type}`}
                    >
                      {type === "client" ? "Client" : "Trainer"}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Checkbox
                  id="gdpr"
                  checked={form.gdprConsent}
                  onCheckedChange={(checked) => setForm(f => ({ ...f, gdprConsent: checked === true }))}
                  data-testid="checkbox-gdpr"
                />
                <Label htmlFor="gdpr" className="text-sm leading-tight cursor-pointer">
                  I agree to the{" "}
                  <Link href="/privacy" className="text-primary hover:underline" data-testid="link-privacy-register">Privacy Policy</Link>
                  {" "}and consent to data processing
                </Label>
              </div>
              <Button type="submit" className="w-full" disabled={loading} data-testid="button-register">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Account"}
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground mt-4">
              Already have an account?{" "}
              <Link href="/login" className="text-primary font-medium hover:underline" data-testid="link-to-login">Sign in</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
