import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Shield, Search, Filter } from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { listAuditLogs } from '@/lib/inventoryApi';
import type { AuditLogRecord } from '@/types/appData';

export default function AuditLogs() {
  const { isAdmin } = useUserRole();
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [filterTable, setFilterTable] = useState('all');

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    (async () => {
      try {
        setLogs(await listAuditLogs());
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load audit logs');
      } finally {
        setLoading(false);
      }
    })();
  }, [isAdmin]);

  if (!isAdmin) {
    return <div className="flex items-center justify-center h-full"><div className="text-center space-y-4"><Shield className="h-16 w-16 text-muted-foreground mx-auto" /><p className="text-muted-foreground">You don't have permission to access audit logs.</p><p className="text-sm text-muted-foreground">Only administrators can view audit logs.</p></div></div>;
  }

  if (loading) {
    return <div className="flex items-center justify-center h-full"><p className="text-muted-foreground">Loading audit logs...</p></div>;
  }

  const filteredLogs = logs.filter((log) => {
    const matchesSearch = log.action_type.toLowerCase().includes(searchQuery.toLowerCase()) || log.table_name.toLowerCase().includes(searchQuery.toLowerCase()) || (log.user_name || 'system').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesAction = filterAction === 'all' || log.action_type === filterAction;
    const matchesTable = filterTable === 'all' || log.table_name === filterTable;
    return matchesSearch && matchesAction && matchesTable;
  });

  const uniqueActions = Array.from(new Set(logs.map((log) => log.action_type)));
  const uniqueTables = Array.from(new Set(logs.map((log) => log.table_name)));

  return (
    <div className="space-y-6">
      <div><h2 className="text-3xl font-bold text-foreground">Audit Logs</h2><p className="text-muted-foreground">Track all sensitive operations and changes</p></div>
      <Card className="p-4"><div className="flex flex-col md:flex-row gap-4"><div className="flex-1 relative"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Search by action, table, or user..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" /></div><Select value={filterAction} onValueChange={setFilterAction}><SelectTrigger className="w-full md:w-[200px]"><Filter className="h-4 w-4 mr-2" /><SelectValue placeholder="Filter by action" /></SelectTrigger><SelectContent><SelectItem value="all">All Actions</SelectItem>{uniqueActions.map((action) => <SelectItem key={action} value={action}>{action}</SelectItem>)}</SelectContent></Select><Select value={filterTable} onValueChange={setFilterTable}><SelectTrigger className="w-full md:w-[200px]"><Filter className="h-4 w-4 mr-2" /><SelectValue placeholder="Filter by table" /></SelectTrigger><SelectContent><SelectItem value="all">All Tables</SelectItem>{uniqueTables.map((table) => <SelectItem key={table} value={table}>{table}</SelectItem>)}</SelectContent></Select></div></Card>
      <div className="rounded-lg border border-border bg-card overflow-hidden"><Table><TableHeader><TableRow><TableHead>Timestamp</TableHead><TableHead>User</TableHead><TableHead>Action</TableHead><TableHead>Table</TableHead><TableHead>Details</TableHead></TableRow></TableHeader><TableBody>{filteredLogs.map((log) => (<TableRow key={log.id}><TableCell className="font-mono text-sm">{new Date(log.created_at).toLocaleString()}</TableCell><TableCell>{log.user_name || 'System'}</TableCell><TableCell><Badge variant="outline">{log.action_type}</Badge></TableCell><TableCell><code className="text-xs bg-muted px-2 py-1 rounded">{log.table_name}</code></TableCell><TableCell className="max-w-md"><div className="space-y-1">{log.metadata?.record_count && <div className="text-sm text-muted-foreground">Count: {String(log.metadata.record_count)}</div>}{log.new_values && <div className="text-sm break-all">{JSON.stringify(log.new_values)}</div>}{log.old_values && <div className="text-sm text-muted-foreground break-all">{JSON.stringify(log.old_values)}</div>}</div></TableCell></TableRow>))}{filteredLogs.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No audit logs found</TableCell></TableRow>}</TableBody></Table></div>
      <div className="flex items-center justify-between text-sm text-muted-foreground"><p>Showing {filteredLogs.length} of {logs.length} logs</p><p>Last 500 logs displayed</p></div>
    </div>
  );
}
