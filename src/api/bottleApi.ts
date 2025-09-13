import { apiClient } from './apiClient';

export interface SendFirstBottleRequest {
  content: string;
}

export interface SendFirstBottleResponse {
  bottleId: number;
  senderId: number;
  receiverId: number;
  content: string;
  sentAt: string;
}

export const bottleApi = {
  sendFirstBottle: async (content: string): Promise<SendFirstBottleResponse> => {
    const response = await apiClient.post<SendFirstBottleResponse>(
      '/bottles',
      { content },
      true
    );
    return response.data;
  }
};