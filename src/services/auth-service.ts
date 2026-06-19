import api from './api';
import { AuthResponse, User } from '../types';

export const AuthService = {
  async login(data: any): Promise<AuthResponse> {
    const response = await api.post<{ data: AuthResponse }>('/auth/login', data);
    return response.data.data;
  },

  async register(data: any): Promise<AuthResponse> {
    const response = await api.post<{ data: AuthResponse }>('/auth/register', data);
    return response.data.data;
  },

  async getCurrentUser(): Promise<User> {
    const response = await api.get<{ data: User }>('/users/me');
    return response.data.data;
  },

  async updateProfile(fullName: string, avatarUri?: string): Promise<User> {
    if (!avatarUri) {
      const response = await api.put<{ data: User }>('/users/me', { full_name: fullName });
      return response.data.data;
    }

    const formData = new FormData();
    formData.append('full_name', fullName);

    const filename = avatarUri.split('/').pop() || 'avatar.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';
    
    formData.append('avatar', {
      uri: avatarUri,
      name: filename,
      type: type,
    } as any);

    const response = await api.put<{ data: User }>('/users/me', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },
};
