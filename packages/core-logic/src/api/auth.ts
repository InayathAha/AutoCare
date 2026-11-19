import { request, setCsrfToken } from './client';
import type {
  IAuthUser,
  IChangePasswordRequest,
  IEmployee,
  IFirstAdminRequest,
  IRegisterAdminRequest,
  ISetupStatus,
} from '../types';

export const authApi = {
  csrf: async (): Promise<void> => {
    const response = await request<{ token: string }>('/auth/csrf');
    setCsrfToken(response.token);
  },

  current: (): Promise<IAuthUser> => request<IAuthUser>('/auth/me'),

  login: (email: string, password: string): Promise<IAuthUser> =>
    request<IAuthUser>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  registerAdmin: (data: IRegisterAdminRequest): Promise<IEmployee> =>
    request<IEmployee>('/auth/register-admin', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  setupStatus: (): Promise<ISetupStatus> => request<ISetupStatus>('/auth/setup-status'),

  setupFirstAdmin: (data: IFirstAdminRequest): Promise<IEmployee> =>
    request<IEmployee>('/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  changePassword: (data: IChangePasswordRequest): Promise<void> =>
    request<void>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  logout: (): Promise<void> =>
    request<void>('/auth/logout', { method: 'POST' }),
};
