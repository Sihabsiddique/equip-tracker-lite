import { useEffect, useState } from 'react';
import { Shield, ShieldCheck, User, Trash2, UserPlus, Mail, Copy, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useUserRole } from '@/hooks/useUserRole';
import { deleteInvitation, deleteUserRecord, listInvitations, listUsers, updateUser } from '@/lib/inventoryApi';
import type { InvitationRecord, UserRecord } from '@/types/appData';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import InvitationModal from '@/components/users/InvitationModal';

export default function Users() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [invitations, setInvitations] = useState<InvitationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserRecord | null>(null);
  const [invitationModalOpen, setInvitationModalOpen] = useState(false);
  const [deleteInvitationDialogOpen, setDeleteInvitationDialogOpen] = useState(false);
  const [invitationToDelete, setInvitationToDelete] = useState<InvitationRecord | null>(null);
  const { isAdmin, role: currentUserRole } = useUserRole();

  const fetchData = async () => {
    try {
      const [userRecords, invitationRecords] = await Promise.all([listUsers(), listInvitations()]);
      setUsers(userRecords);
      setInvitations(invitationRecords);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [isAdmin]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await updateUser(userId, { role: newRole as UserRecord['role'] });
      toast.success('User role updated successfully');
      fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update user role');
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      await deleteUserRecord(userToDelete.id);
      toast.success('User deleted successfully');
      fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete user');
    } finally {
      setDeleteDialogOpen(false);
      setUserToDelete(null);
    }
  };

  const handleDeleteInvitation = async () => {
    if (!invitationToDelete) return;
    try {
      await deleteInvitation(invitationToDelete.id);
      toast.success('Invitation deleted successfully');
      fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete invitation');
    } finally {
      setDeleteInvitationDialogOpen(false);
      setInvitationToDelete(null);
    }
  };

  const getRoleIcon = (role: string | null) => {
    switch (role) {
      case 'admin': return <Shield className="h-4 w-4" />;
      case 'verifier': return <ShieldCheck className="h-4 w-4" />;
      case 'operator': return <User className="h-4 w-4" />;
      default: return null;
    }
  };

  const getRoleBadgeVariant = (role: string | null) => {
    switch (role) {
      case 'admin': return 'destructive';
      case 'verifier': return 'default';
      case 'operator': return 'secondary';
      default: return 'outline';
    }
  };

  if (!isAdmin) {
    return <div className="flex items-center justify-center h-full"><Card className="w-full max-w-md"><CardContent className="pt-6"><p className="text-center text-muted-foreground">You don't have permission to access this page.</p></CardContent></Card></div>;
  }

  if (loading) {
    return <div className="flex items-center justify-center h-full"><p className="text-muted-foreground">Loading users...</p></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div><h2 className="text-3xl font-bold text-foreground">User Management</h2><p className="text-muted-foreground">Manage user roles and permissions</p></div>
        <Button onClick={() => setInvitationModalOpen(true)}><UserPlus className="h-4 w-4 mr-2" />Invite User</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>All Users ({users.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Division</TableHead><TableHead>Role</TableHead><TableHead>Joined</TableHead><TableHead>Change Role</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.full_name || 'N/A'}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.division || 'N/A'}</TableCell>
                    <TableCell><div className="flex items-center gap-2">{getRoleIcon(user.role)}<Badge variant={getRoleBadgeVariant(user.role)}>{user.role}</Badge></div></TableCell>
                    <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Select value={user.role} onValueChange={(value) => handleRoleChange(user.id, value)} disabled={user.role === 'admin' && currentUserRole === 'admin' && users.filter((entry) => entry.role === 'admin').length === 1}>
                        <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="admin">Admin</SelectItem><SelectItem value="verifier">Verifier</SelectItem><SelectItem value="operator">Operator</SelectItem></SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right"><Button variant="ghost" size="icon" onClick={() => { setUserToDelete(user); setDeleteDialogOpen(true); }} disabled={user.role === 'admin' && users.filter((entry) => entry.role === 'admin').length === 1} className="hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {invitations.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Pending Invitations ({invitations.length})</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Expires</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {invitations.map((invitation) => (
                    <TableRow key={invitation.id}>
                      <TableCell className="font-medium"><div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{invitation.email}</div></TableCell>
                      <TableCell><Badge variant={getRoleBadgeVariant(invitation.role)}>{invitation.role}</Badge></TableCell>
                      <TableCell><div className="flex items-center gap-2 text-muted-foreground"><Clock className="h-4 w-4" />{new Date(invitation.expires_at).toLocaleDateString()}</div></TableCell>
                      <TableCell className="text-right"><div className="flex justify-end gap-2"><Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/auth?token=${invitation.token}`); toast.success('Invitation link copied to clipboard'); }}><Copy className="h-4 w-4" /></Button><Button variant="ghost" size="icon" onClick={() => { setInvitationToDelete(invitation); setDeleteInvitationDialogOpen(true); }} className="hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button></div></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      <InvitationModal open={invitationModalOpen} onOpenChange={setInvitationModalOpen} onInvitationSent={fetchData} />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete User</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete <span className="font-semibold">{userToDelete?.full_name || 'this user'}</span>? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDeleteUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete User</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      <AlertDialog open={deleteInvitationDialogOpen} onOpenChange={setDeleteInvitationDialogOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete Invitation</AlertDialogTitle><AlertDialogDescription>Are you sure you want to delete the invitation for <span className="font-semibold">{invitationToDelete?.email}</span>? This action cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDeleteInvitation} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete Invitation</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );
}
