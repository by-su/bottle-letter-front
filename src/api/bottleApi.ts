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

export interface LetterDetailResponse {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  sentAt: string;
  createdAt: string;
  updatedAt: string;
  isRead: boolean;
}

export interface BottleDetailResponse {
  id: number;
  senderId: number;
  receiverId: number;
  canReplyUserId: number;
  bottleImageNum: number;
  deleted: boolean;
  letters: LetterDetailResponse[];
}

export const bottleApi = {
  sendFirstBottle: async (content: string): Promise<SendFirstBottleResponse> => {
    const response = await apiClient.post<SendFirstBottleResponse>(
      '/bottles',
      { content },
      true
    );
    return response.data;
  },

  getMyBottles: async (): Promise<BottleDetailResponse[]> => {
    const response = await apiClient.get<BottleDetailResponse[]>(
      '/bottles',
      true
    );
    return response.data;
  },

  // 편지 읽음 처리
  markLetterRead: async (bottleId: number, letterId: number): Promise<void> => {
    await apiClient.patch(`/bottles/${bottleId}/letters/${letterId}`, {}, true);
  },

  // 답장 보내기
  sendReply: async (bottleId: number, content: string): Promise<void> => {
    await apiClient.post(`/bottles/${bottleId}/letters`, { content }, true);
  },
};
