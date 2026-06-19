import api from './api';
import { Report, Category } from '../types';

export interface CreateReportInput {
  title: string;
  description: string;
  category_id: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  imageUri?: string;
}

export const ReportsService = {
  async getReports(params?: any) {
    const response = await api.get<{ data: Report[]; meta?: any }>('/reports', { params });
    return response.data;
  },

  async getReportById(id: string) {
    const response = await api.get<{ data: Report }>(`/reports/${id}`);
    return response.data.data;
  },

  async getCategories() {
    const response = await api.get<{ data: Category[] }>('/categories');
    return response.data.data;
  },

  async createReport(input: CreateReportInput) {
    const formData = new FormData();
    formData.append('title', input.title);
    formData.append('description', input.description);
    formData.append('category_id', input.category_id);
    
    if (input.latitude) {
      formData.append('latitude', String(input.latitude));
    }
    if (input.longitude) {
      formData.append('longitude', String(input.longitude));
    }
    if (input.address) {
      formData.append('address', input.address);
    }

    if (input.imageUri) {
      const uriParts = input.imageUri.split('/');
      const filename = uriParts[uriParts.length - 1];
      const extParts = filename.split('.');
      const fileType = extParts[extParts.length - 1];

      formData.append('image', {
        uri: input.imageUri,
        name: filename || `photo.${fileType}`,
        type: `image/${fileType}`,
      } as any);
    }

    const response = await api.post<{ data: Report }>('/reports', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },
};
