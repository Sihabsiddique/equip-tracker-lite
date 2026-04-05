import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getDemoRole, getDemoUser } from '@/lib/mockAuth';
import { Link } from 'react-router-dom';

export default function Auth() {
  const user = getDemoUser();
  const role = getDemoRole();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Authentication Disabled</CardTitle>
          <CardDescription>
            This Vercel + MongoDB deployment runs without Supabase Auth. The UI uses a demo session until auth migration is implemented.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md bg-muted p-4 text-sm text-muted-foreground">
            <p><strong>User:</strong> {user.user_metadata.full_name}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Role:</strong> {role}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Configure `VITE_APP_ROLE`, `VITE_DEMO_USER_NAME`, and `VITE_DEMO_USER_EMAIL` for local or deployed demo access.
          </p>
          <Button asChild className="w-full">
            <Link to="/">Go to Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
