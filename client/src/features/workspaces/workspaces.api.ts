import { api } from "@/lib/axios";
import type { Invitation, Member, Workspace } from "@/types/api";

export const listWorkspaces = () => api.get<Workspace[]>("/workspaces").then((r) => r.data);

export const createWorkspace = (input: { name: string; color?: string }) =>
  api.post<Workspace>("/workspaces", input).then((r) => r.data);

export const listMembers = (workspaceId: string) =>
  api.get<Member[]>(`/workspaces/${workspaceId}/members`).then((r) => r.data);

export const updateMemberRole = (workspaceId: string, userId: string, role: string) =>
  api.patch<Member>(`/workspaces/${workspaceId}/members/${userId}`, { role }).then((r) => r.data);

export const removeMember = (workspaceId: string, userId: string) => api.delete(`/workspaces/${workspaceId}/members/${userId}`);

export const listInvitations = (workspaceId: string) =>
  api.get<Invitation[]>(`/workspaces/${workspaceId}/invitations`).then((r) => r.data);

export const createInvitation = (workspaceId: string, input: { email: string; role: string }) =>
  api.post<{ invitation: Invitation; inviteUrl: string; emailSent: boolean }>(`/workspaces/${workspaceId}/invitations`, input).then((r) => r.data);

export const revokeInvitation = (workspaceId: string, inviteId: string) => api.delete(`/workspaces/${workspaceId}/invitations/${inviteId}`);

export interface InvitationPreview {
  workspaceName: string;
  workspaceColor: string;
  inviterName: string;
  role: string;
  invitedEmail: string;
  expiresAt: string;
}

export const previewInvitation = (token: string) => api.get<InvitationPreview>(`/invitations/${token}`).then((r) => r.data);

export const acceptInvitation = (token: string) =>
  api.post<{ workspace: { _id: string; name: string }; role: string; alreadyMember?: boolean }>(`/invitations/${token}/accept`).then((r) => r.data);
