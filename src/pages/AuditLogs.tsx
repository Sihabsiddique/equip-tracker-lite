import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Shield, Search, Filter } from 'lucide-react';

interface AuditLog {
  id: string;
  user_id: string | null;
  action_type: string;
  table_name: string;
  record_id: string | null;
  old_values: any;
  new_values: any;
  metadata: any;
  created_at: string;
  profiles?: {
    full_name: string | null;
  };
}

export default function AuditLogs() {
  const { isAdmin } = useUserRole();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [filterTable, setFilterTable] = useState('all');

  useEffect(() => {
    if (isAdmin) {
      fetchLogs();
    }
  }, [isAdmin]);

  const fetchLogs = async () => {
    try {
      // First get the logs
      const { data: logsData, error: logsError } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);

      if (logsError) throw logsError;

      // Then get user profiles separately
      if (logsData && logsData.length > 0) {
        const userIds = [...new Set(logsData.map(log => log.user_id).filter(Boolean))];
        
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);

        // Merge the data
        const logsWithProfiles = logsData.map(log => ({
          ...log,
          profiles: profilesData?.find(p => p.id === log.user_id) || null
        }));

        setLogs(logsWithProfiles as AuditLog[]);
      } else {
        setLogs([]);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error fetching audit logs:', error);
      }
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Shield className="h-16 w-16 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground">You don't have permission to access audit logs.</p>
          <p className="text-sm text-muted-foreground">Only administrators can view audit logs.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading audit logs...</p>
      </div>
    );
  }

  const getActionBadgeVariant = (action: string) => {
    if (action.includes('delete') || action.includes('removed')) return 'destructive';
    if (action.includes('insert') || action.includes('assigned') || action.includes('import')) return 'default';
    if (action.includes('update')) return 'secondary';
    return 'outline';
  };

  const formatActionType = (action: string) => {
    return action
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.action_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.table_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.profiles as any)?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesAction = filterAction === 'all' || log.action_type === filterAction;
    const matchesTable = filterTable === 'all' || log.table_name === filterTable;
    
    return matchesSearch && matchesAction && matchesTable;
  });

  const uniqueActions = Array.from(new Set(logs.map(log => log.action_type)));
  const uniqueTables = Array.from(new Set(logs.map(log => log.table_name)));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Audit Logs</h2>
        <p className="text-muted-foreground">Track all sensitive operations and changes</p>
      </div>

      <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by action, table, or user..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filterAction} onValueChange={setFilterAction}>
            <SelectTrigger className="w-full md:w-[200px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter by action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              {uniqueActions.map(action => (
                <SelectItem key={action} value={action}>
                  {formatActionType(action)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterTable} onValueChange={setFilterTable}>
            <SelectTrigger className="w-full md:w-[200px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter by table" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tables</SelectItem>
              {uniqueTables.map(table => (
                <SelectItem key={table} value={table}>
                  {table}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Table</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-mono text-sm">
                  {new Date(log.created_at).toLocaleString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                  })}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-xs font-medium text-primary">
                        {((log.profiles as any)?.full_name || 'System').charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-sm">
                      {(log.profiles as any)?.full_name || 'System'}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={getActionBadgeVariant(log.action_type)}>
                    {formatActionType(log.action_type)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <code className="text-xs bg-muted px-2 py-1 rounded">
                    {log.table_name}
                  </code>
                </TableCell>
                <TableCell className="max-w-md">
                  <div className="space-y-1">
                    {log.metadata?.record_count && (
                      <div className="text-sm text-muted-foreground">
                        Count: {log.metadata.record_count}
                      </div>
                    )}
                    {log.new_values && (
                      <div className="text-sm">
                        {log.new_values.role && (
                          <span>Role: <Badge variant="outline" className="ml-1">{log.new_values.role}</Badge></span>
                        )}
                        {log.new_values.target_user_id && (
                          <span className="text-xs text-muted-foreground ml-2">
                            Target: {log.new_values.target_user_id.slice(0, 8)}...
                          </span>
                        )}
                      </div>
                    )}
                    {log.old_values && (
                      <div className="text-sm text-muted-foreground">
                        {log.old_values.name && <span>Asset: {log.old_values.name}</span>}
                        {log.old_values.role && (
                          <span>Removed role: <Badge variant="outline" className="ml-1">{log.old_values.role}</Badge></span>
                        )}
                      </div>
                    )}
                    {log.metadata?.mode && (
                      <div className="text-xs text-muted-foreground">
                        Mode: {log.metadata.mode}
                      </div>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filteredLogs.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  No audit logs found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p>Showing {filteredLogs.length} of {logs.length} logs</p>
        <p>Last 500 logs displayed</p>
      </div>
    </div>
  );
}
