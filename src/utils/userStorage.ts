import AsyncStorage from "@react-native-async-storage/async-storage";
import { StorageKey } from "./tokenStorage";

const USER_INFO_KEY: StorageKey = '@user_info';

export interface UserInfo {
  id: number;
  socialId: string;
  authProvider: string;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
}

export class UserStorage {
  /**
   * 사용자 정보 저장
   */
  static async setUserInfo(userInfo: UserInfo): Promise<void> {
    try {
      await AsyncStorage.setItem(USER_INFO_KEY, JSON.stringify(userInfo));
    } catch (error) {
      if (__DEV__) {
        console.error('사용자 정보 저장 실패:', error);
      }
      throw error;
    }
  }

  /**
   * 사용자 정보 가져오기
   */
  static async getUserInfo(): Promise<UserInfo | null> {
    try {
      const userInfoString = await AsyncStorage.getItem(USER_INFO_KEY);
      if (!userInfoString) {
        return null;
      }
      return JSON.parse(userInfoString) as UserInfo;
    } catch (error) {
      if (__DEV__) {
        console.error('사용자 정보 조회 실패:', error);
      }
      return null;
    }
  }

  /**
   * 사용자 정보 삭제
   */
  static async clearUserInfo(): Promise<void> {
    try {
      await AsyncStorage.removeItem(USER_INFO_KEY);
    } catch (error) {
      if (__DEV__) {
        console.error('사용자 정보 삭제 실패:', error);
      }
    }
  }

  /**
   * 사용자 정보 존재 여부 확인
   */
  static async hasUserInfo(): Promise<boolean> {
    try {
      const userInfo = await this.getUserInfo();
      return userInfo !== null;
    } catch (error) {
      if (__DEV__) {
        console.error('사용자 정보 존재 확인 실패:', error);
      }
      return false;
    }
  }

  /**
   * 사용자 정보 업데이트 (부분 업데이트)
   */
  static async updateUserInfo(updates: Partial<UserInfo>): Promise<void> {
    try {
      const currentUserInfo = await this.getUserInfo();
      if (!currentUserInfo) {
        throw new Error('업데이트할 사용자 정보가 없습니다.');
      }
      
      const updatedUserInfo = { ...currentUserInfo, ...updates };
      await this.setUserInfo(updatedUserInfo);
    } catch (error) {
      if (__DEV__) {
        console.error('사용자 정보 업데이트 실패:', error);
      }
      throw error;
    }
  }

  /**
   * 사용자 정보 디버깅 (개발 환경에서만)
   */
  static async debugUserInfo(): Promise<void> {
    if (__DEV__) {
      try {
        console.group('👤 사용자 정보 디버깅');
        
        const userInfo = await this.getUserInfo();
        const hasUserInfo = await this.hasUserInfo();
        
        console.log('사용자 정보 존재:', hasUserInfo ? '✅' : '❌');
        if (userInfo) {
          console.log('사용자 ID:', userInfo.id);
          console.log('소셜 ID:', userInfo.socialId);
          console.log('인증 제공자:', userInfo.authProvider);
          console.log('마지막 로그인:', userInfo.lastLoginAt);
        }
        
        console.groupEnd();
      } catch (error) {
        console.error('사용자 정보 디버깅 실패:', error);
      }
    }
  }
}