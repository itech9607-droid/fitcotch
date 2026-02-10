import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-1.5 mb-4" data-testid="button-back-home">
            <ArrowLeft className="h-4 w-4" />Back
          </Button>
        </Link>

        <h1 className="text-3xl font-bold mb-6" data-testid="text-privacy-title">Privacy Policy</h1>

        <div className="prose prose-sm dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="text-xl font-semibold">1. Data We Collect</h2>
            <p className="text-muted-foreground">We collect the following personal data to provide our fitness coaching services:</p>
            <ul className="list-disc pl-5 text-muted-foreground space-y-1">
              <li>Account information: email address, name, age, gender, height</li>
              <li>Fitness data: workout logs, exercise performance, body measurements</li>
              <li>Nutrition data: meal logs, calorie and macro tracking</li>
              <li>Activity data: steps, water intake, sleep hours</li>
              <li>Usage data: login times, feature usage for service improvement</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold">2. How We Use Your Data</h2>
            <p className="text-muted-foreground">Your data is used exclusively to:</p>
            <ul className="list-disc pl-5 text-muted-foreground space-y-1">
              <li>Provide personalized fitness tracking and coaching services</li>
              <li>Calculate nutritional targets and progress reports</li>
              <li>Enable trainer-client communication and plan sharing</li>
              <li>Send optional notifications and reminders</li>
              <li>Improve our service quality and features</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold">3. Data Storage & Security</h2>
            <p className="text-muted-foreground">
              Your passwords are hashed using bcrypt with a cost factor of 10. All data is stored in encrypted databases.
              We use JWT tokens for secure session management with 24-hour expiration.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold">4. Your Rights (GDPR)</h2>
            <p className="text-muted-foreground">Under GDPR, you have the right to:</p>
            <ul className="list-disc pl-5 text-muted-foreground space-y-1">
              <li><strong>Access:</strong> View all personal data we store about you</li>
              <li><strong>Export:</strong> Download all your data in JSON format at any time</li>
              <li><strong>Delete:</strong> Permanently delete your account and all associated data</li>
              <li><strong>Withdraw Consent:</strong> Revoke your consent at any time</li>
              <li><strong>Restrict Processing:</strong> Limit how we use your data</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold">5. Data Sharing</h2>
            <p className="text-muted-foreground">
              We do not sell your data to third parties. If you are connected with a trainer, they can view your workout plans,
              nutrition logs, measurements, and progress data to provide coaching services. You can disconnect from a trainer at any time.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold">6. Cookies & Local Storage</h2>
            <p className="text-muted-foreground">
              We use essential cookies for authentication (JWT session tokens) and local storage for theme preferences.
              No third-party tracking cookies are used.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold">7. Contact</h2>
            <p className="text-muted-foreground">
              For any privacy-related questions or to exercise your GDPR rights, please contact us through the app's settings page
              or email our data protection team.
            </p>
          </section>

          <p className="text-xs text-muted-foreground pt-4 border-t">Last updated: {new Date().toLocaleDateString()}</p>
        </div>
      </div>
    </div>
  );
}
