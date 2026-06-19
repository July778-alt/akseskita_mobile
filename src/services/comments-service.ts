import api from './api';
import { Comment } from '../types';

export const CommentsService = {
  async getComments(reportId: string): Promise<Comment[]> {
    const response = await api.get<{ data: Comment[] }>(`/reports/${reportId}/comments`);
    return response.data.data;
  },

  async addComment(reportId: string, content: string): Promise<Comment> {
    const response = await api.post<{ data: Comment }>(`/reports/${reportId}/comments`, { message: content });
    return response.data.data;
  },

  async deleteComment(commentId: string): Promise<void> {
    await api.delete(`/comments/${commentId}`);
  },
};
