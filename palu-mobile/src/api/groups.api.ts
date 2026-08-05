import type {
  CreateGroupPayload,
  GroupDetailResponse,
  GroupListItem,
  GroupMemberPublic,
} from '../types/group';

import { apiClient } from './client';

export async function fetchMyGroups(): Promise<GroupListItem[]> {
  const { data } = await apiClient.get<{ groups: GroupListItem[] }>('/api/v1/groups');
  return data.groups;
}

export async function createGroup(payload: CreateGroupPayload): Promise<GroupDetailResponse> {
  const { data } = await apiClient.post<GroupDetailResponse>('/api/v1/groups', payload);
  return data;
}

export async function fetchGroupDetail(groupId: string): Promise<GroupDetailResponse> {
  const { data } = await apiClient.get<GroupDetailResponse>(`/api/v1/groups/${groupId}`);
  return data;
}

export async function fetchGroupMembers(groupId: string): Promise<GroupMemberPublic[]> {
  const { data } = await apiClient.get<{ members: GroupMemberPublic[] }>(
    `/api/v1/groups/${groupId}/members`,
  );
  return data.members;
}

export async function joinGroupByCode(inviteCode: string): Promise<GroupDetailResponse> {
  const { data } = await apiClient.post<GroupDetailResponse>('/api/v1/groups/join', {
    inviteCode: inviteCode.trim().toUpperCase(),
  });
  return data;
}

export async function rotateInviteCode(
  groupId: string,
): Promise<{ invite: { code: string; join_url: string | null } }> {
  const { data } = await apiClient.post<{ invite: { code: string; join_url: string | null } }>(
    `/api/v1/groups/${groupId}/invite/rotate`,
  );
  return data;
}
