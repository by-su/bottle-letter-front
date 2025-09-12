import { TokenStorage } from './tokenStorage';
import { UserStorage } from './userStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';

export class AuthUtils {
  /**
   * 로그아웃 처리 - 토큰과 사용자 정보 삭제
   */
  static async logout(): Promise<void> {
    try {
      await Promise.all([
        TokenStorage.clearTokens(),
        UserStorage.clearUserInfo(),
      ]);
      
      if (__DEV__) {
        console.log('✅ 로그아웃 완료: 토큰과 사용자 정보가 삭제되었습니다.');
      }
    } catch (error) {
      if (__DEV__) {
        console.error('❌ 로그아웃 처리 중 오류:', error);
      }
      throw error;
    }
  }

  /**
   * 계정 삭제 처리 - 모든 앱 데이터 삭제
   */
  static async deleteAccount(): Promise<void> {
    try {
      // 1. 토큰과 사용자 정보 삭제
      await Promise.all([
        TokenStorage.clearTokens(),
        UserStorage.clearUserInfo(),
      ]);

      // 2. 기타 앱 설정 데이터 삭제 (필요한 경우)
      await Promise.all([
        AsyncStorage.removeItem('@user_preferences'),
        AsyncStorage.removeItem('@app_settings'),
        AsyncStorage.removeItem('@onboarding_completed'),
        // 추후 추가될 수 있는 다른 저장된 데이터들도 여기에 추가
      ]);

      if (__DEV__) {
        console.log('✅ 계정 삭제 완료: 모든 앱 데이터가 삭제되었습니다.');
      }
    } catch (error) {
      if (__DEV__) {
        console.error('❌ 계정 삭제 처리 중 오류:', error);
      }
      throw error;
    }
  }

  /**
   * 사용자 인증 상태 확인
   */
  static async isAuthenticated(): Promise<boolean> {
    try {
      const hasTokens = await TokenStorage.hasTokens();
      const hasUserInfo = await UserStorage.hasUserInfo();
      const isTokenValid = await TokenStorage.isTokenValid();
      
      return hasTokens && hasUserInfo && isTokenValid;
    } catch (error) {
      if (__DEV__) {
        console.error('인증 상태 확인 중 오류:', error);
      }
      return false;
    }
  }

  /**
   * 인증 상태 디버깅 (개발 환경에서만)
   */
  static async debugAuthStatus(): Promise<void> {
    if (__DEV__) {
      try {
        console.group('🔍 인증 상태 디버깅');
        
        const hasTokens = await TokenStorage.hasTokens();
        const hasUserInfo = await UserStorage.hasUserInfo();
        const isTokenValid = await TokenStorage.isTokenValid();
        const isAuthenticated = await this.isAuthenticated();
        
        console.log('토큰 존재:', hasTokens ? '✅' : '❌');
        console.log('사용자 정보 존재:', hasUserInfo ? '✅' : '❌');
        console.log('토큰 유효:', isTokenValid ? '✅' : '❌');
        console.log('인증 상태:', isAuthenticated ? '✅' : '❌');
        
        console.groupEnd();
        
        // 세부 정보도 출력
        await TokenStorage.debugTokenStatus();
        await UserStorage.debugUserInfo();
      } catch (error) {
        console.error('인증 상태 디버깅 실패:', error);
      }
    }
  }

  /**
   * 앱 데이터 완전 초기화 (디버깅/개발용)
   */
  static async clearAllAppData(): Promise<void> {
    if (__DEV__) {
      try {
        console.warn('⚠️ 모든 앱 데이터를 삭제합니다...');
        
        // AsyncStorage의 모든 키를 가져와서 삭제
        const allKeys = await AsyncStorage.getAllKeys();
        await AsyncStorage.multiRemove(allKeys);
        
        console.log('✅ 모든 앱 데이터가 삭제되었습니다.');
      } catch (error) {
        console.error('❌ 앱 데이터 삭제 중 오류:', error);
        throw error;
      }
    }
  }
}