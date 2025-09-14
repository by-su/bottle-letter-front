
import axios from 'axios';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

export interface GoogleUserInfo {
  socialId: string;
}

export interface AppleUserInfo {
  socialId: string;
}

export interface SocialIdentityResponse {
  socialId: string;
  authProvider: string;
}

export interface TokenResponse {
    accessToken: string;
    refreshToken: string;
}

export interface MemberDetailResponse {
  id: number;
  socialIdentityResponse: SocialIdentityResponse;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
  token: TokenResponse;
}

export const memberApi = {
  googleLogin: async (googleUserInfo: GoogleUserInfo): Promise<MemberDetailResponse> => {
    try {
      const backendResponse = await axios.post(`${API_BASE_URL}/members/login/google`, {
        socialId: googleUserInfo.socialId
      });

      return backendResponse.data;
    } catch (error) {
      console.error('백엔드 서버 오류:', error);
      throw error;
    }
  },

  appleLogin: async (appleUserInfo: AppleUserInfo): Promise<MemberDetailResponse> => {
    try {
      const backendResponse = await axios.post(`${API_BASE_URL}/members/login/apple`, {
        socialId: appleUserInfo.socialId,
      });

      return backendResponse.data;
    } catch (error) {
      console.error('백엔드 서버 오류:', error);
      throw error;
    }
  },

  deleteMember: async (accessToken: string): Promise<void> => {
    try {
      await axios.delete(`${API_BASE_URL}/members`, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });
    } catch (error) {
      console.error('회원 삭제 오류:', error);
      throw error;
    }
  }
}