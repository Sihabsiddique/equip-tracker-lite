import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';

const invitationSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address'),
  role: z.enum(['admin', 'verifier', 'operator'], { errorMap: () => ({ message: 'Please select a role' }) }),
});

interface InvitationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvitationSent: () => void;
}

export default function InvitationModal({ open, onOpenChange, onInvitationSent }: InvitationModalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'verifier' | 'operator' | ''>('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Validate form data
      const validatedData = invitationSchema.parse({ email, role });
      
      setLoading(true);

      // Generate a unique token
      const token = crypto.randomUUID();
      
      // Set expiration to 7 days from now
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();

      // Create invitation
      const { error } = await supabase
        .from('invitations')
        .insert({
          email: validatedData.email,
          role: validatedData.role,
          token,
          expires_at: expiresAt.toISOString(),
          invited_by: user?.id,
        });

      if (error) throw error;

      toast.success('Invitation created successfully', {
        description: `Invitation link: ${window.location.origin}/auth?token=${token}`,
        duration: 10000,
      });

      // Reset form
      setEmail('');
      setRole('');
      onInvitationSent();
      onOpenChange(false);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        console.error('Error creating invitation:', error);
        toast.error('Failed to create invitation');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite New User</DialogTitle>
          <DialogDescription>
            Create an invitation link for a new user with a preset role.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Select value={role} onValueChange={(value) => setRole(value as typeof role)}>
                <SelectTrigger id="role">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="verifier">Verifier</SelectItem>
                  <SelectItem value="operator">Operator</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Invitation'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
