/**
 * Resident profile service.
 *
 * Both endpoints return the same public user shape used by the auth context:
 *   PATCH /auth/me            -> { user }
 *   PATCH /auth/me/community  -> { user }
 *
 * The resident token stays valid after a community change because the JWT is
 * keyed to the user id, not the community.
 */

import { apiRequest } from '@/lib/api';
import type { ApiUser } from '@/lib/auth';

export type ProfileUpdateInput = {
  name?: string;
  phone?: string | null;
  address?: string | null;
};

type UserResponse = { user: ApiUser };

export async function updateProfile(
  token: string,
  input: ProfileUpdateInput
): Promise<ApiUser> {
  const data = await apiRequest<UserResponse>('/auth/me', {
    method: 'PATCH',
    token,
    body: input,
  });
  return data.user;
}

export async function changeCommunity(token: string, pinCode: string): Promise<ApiUser> {
  const data = await apiRequest<UserResponse>('/auth/me/community', {
    method: 'PATCH',
    token,
    body: { pinCode },
  });
  return data.user;
}
