import { AuthResponse, User } from '../types';
import { apiRequest } from './client';

export function loginRequest(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function registerRequest(
  fullName: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, password }),
  });
}

export function fetchCurrentUser(): Promise<User> {
  return apiRequest<User>('/auth/me');
}

export function fetchHealthCheck(): Promise<{ status: string; database: string }> {
  return apiRequest<{ status: string; database: string }>('/health');
}
