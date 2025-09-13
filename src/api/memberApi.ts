
import axios from 'axios';

export interface GoogleUserInfo {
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
      const backendResponse = await axios.post('http://192.168.0.13:8080/members/login/google', {
        socialId: googleUserInfo.socialId
      });
      
      return backendResponse.data;
    } catch (error) {
      console.error('백엔드 서버 오류:', error);
      throw error;
    }
  },

  deleteMember: async (accessToken: string): Promise<void> => {
    try {
      await axios.delete('http://192.168.0.13:8080/members', {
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