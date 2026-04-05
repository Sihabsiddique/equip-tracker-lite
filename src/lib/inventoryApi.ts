import { apiRequest } from '@/lib/apiClient';
import type { Asset } from '@/types/asset';
import type { AuditLogRecord, InvitationRecord, ReplacementRecord, UserRecord } from '@/types/appData';

export interface ItemsResponse {
  items: Asset[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function listItems(params: Record<string, string | number | boolean | undefined> = {}) {
  const response = await apiRequest<ItemsResponse>('/api/items', { params: { limit: 1000, ...params } });
  return response.items;
}

export async function createItem(item: Partial<Asset>) {
  return apiRequest<{ item: Asset }>('/api/items', {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export async function updateItem(id: string, item: Partial<Asset>) {
  return apiRequest<{ item: Asset }>(`/api/items/${id}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  });
}

export async function deleteItem(id: string) {
  return apiRequest<{ success: true }>(`/api/items/${id}`, {
    method: 'DELETE',
  });
}

export async function deleteItems(ids: string[]) {
  await Promise.all(ids.map((id) => deleteItem(id)));
}

export async function listReplacements() {
  const response = await apiRequest<{ replacements: ReplacementRecord[] }>('/api/replacements');
  return response.replacements;
}

export async function recordReplacement(payload: Record<string, unknown>) {
  return apiRequest<{ replacement: ReplacementRecord; item: Asset }>('/api/replacements', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listUsers() {
  const response = await apiRequest<{ users: UserRecord[] }>('/api/users');
  return response.users;
}

export async function updateUser(userId: string, payload: Partial<UserRecord>) {
  return apiRequest<{ user: UserRecord }>(`/api/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteUserRecord(userId: string) {
  return apiRequest<{ success: true }>(`/api/users/${userId}`, {
    method: 'DELETE',
  });
}

export async function listInvitations() {
  const response = await apiRequest<{ invitations: InvitationRecord[] }>('/api/invitations');
  return response.invitations;
}

export async function createInvitation(payload: Pick<InvitationRecord, 'email' | 'role'>) {
  return apiRequest<{ invitation: InvitationRecord }>('/api/invitations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteInvitation(id: string) {
  return apiRequest<{ success: true }>(`/api/invitations/${id}`, {
    method: 'DELETE',
  });
}

export async function listAuditLogs(params: Record<string, string | number | boolean | undefined> = {}) {
  const response = await apiRequest<{ logs: AuditLogRecord[] }>('/api/audit-logs', { params });
  return response.logs;
}

export async function getReportSummary() {
  return apiRequest<{
    totals: {
      totalAssets: number;
      activeAssets: number;
      replacedAssets: number;
      totalQuantity: number;
      averageAge: number;
      uniqueLocations: number;
      equipmentTypes: number;
    };
    distributionByDivision: Record<string, number>;
    statusOverview: Record<string, number>;
    upcomingEol: Asset[];
  }>('/api/reports');
}
