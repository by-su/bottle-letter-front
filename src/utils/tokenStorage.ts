import AsyncStorage from "@react-native-async-storage/async-storage";
const TOKEN_KEY: StorageKey = '@auth_tokens';

export class TokenStorage {
    /**
     * 토큰 저장
     */
    static async setTokens(tokens: { accessToken: string; refreshToken: string; expiresAtMs?: number; expiresInSec?: number }): Promise<void> {
        try {
            // 1) 우선순위: 직접 전달된 만료 시각(ms)
            let expiresAt = tokens.expiresAtMs ?? 0;

            // 2) expiresIn(초) 가 있으면 현재 시간 기준으로 계산
            if (!expiresAt && typeof tokens.expiresInSec === 'number') {
                expiresAt = Date.now() + tokens.expiresInSec * 1000;
            }

            // 3) accessToken이 JWT라면 exp(초)를 파싱하여 사용
            if (!expiresAt) {
                const jwtExpSec = this.extractJwtExp(tokens.accessToken);
                if (jwtExpSec) {
                    expiresAt = jwtExpSec * 1000;
                }
            }

            // 4) 어떤 정보도 없으면 기본 1시간으로 설정
            if (!expiresAt) {
                expiresAt = Date.now() + 60 * 60 * 1000;
            }

            const tokenData: AuthTokens = {
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
                expiresAt,
            };
            await AsyncStorage.setItem(TOKEN_KEY, JSON.stringify(tokenData));
        } catch (error) {
            throw error;
        }
    }

    /**
     * JWT의 payload에서 exp(Unix time, seconds)를 추출 (검증 없이 디코드 전용)
     * React Native 환경에서 atob가 없을 수 있어 보호적으로 처리
     */
    private static extractJwtExp(token: string): number | null {
        try {
            const parts = token.split('.');
            if (parts.length < 2) return null;
            const payloadPart = parts[1];

            // base64url -> base64 변환 및 패딩 보정
            let base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
            const pad = base64.length % 4;
            if (pad) base64 += '='.repeat(4 - pad);

            // 가능한 디코딩 방식 시도
            let jsonStr = '';
            if (typeof globalThis.atob === 'function') {
                jsonStr = decodeURIComponent(
                    // @ts-ignore - atob 존재 시 사용
                    escape(globalThis.atob(base64))
                );
            } else if (typeof Buffer !== 'undefined') {
                // 일부 RN/Expo 환경에서 Buffer가 존재할 수 있음
                // @ts-ignore
                jsonStr = Buffer.from(base64, 'base64').toString('utf-8');
            } else {
                // 디코더가 없으면 포기
                return null;
            }

            const payload = JSON.parse(jsonStr);
            if (payload && typeof payload.exp === 'number') {
                return payload.exp;
            }
            return null;
        } catch {
            return null;
        }
    }

    /**
     * 토큰 가져오기
     */
    static async getTokens(): Promise<AuthTokens | null> {
        try {
            const tokenString = await AsyncStorage.getItem(TOKEN_KEY);
            if (!tokenString) {
                return null;
            }
            return JSON.parse(tokenString) as AuthTokens;
        } catch (error) {
            if (__DEV__) {
                console.error('토큰 조회 실패:', error);
            }
            return null;
        }
    }

    /**
     * 액세스 토큰만 가져오기
     */
    static async getAccessToken(): Promise<string | null> {
        try {
            const tokens = await this.getTokens();
            if (!tokens) {
                return null;
            }

            // 토큰이 만료되었는지 확인
            if (this.isTokenExpired(tokens.expiresAt)) {
                if (__DEV__) {
                    console.warn('액세스 토큰이 만료되었습니다. 토큰을 갱신해주세요.');
                }
            }

            return tokens.accessToken;
        } catch (error) {
            if (__DEV__) {
                console.error('액세스 토큰 조회 실패:', error);
            }
            return null;
        }
    }

    /**
     * 토큰 삭제
     */
    static async clearTokens(): Promise<void> {
        try {
            await AsyncStorage.removeItem(TOKEN_KEY);
        } catch (error) {
            if (__DEV__) {
                console.error('토큰 삭제 실패:', error);
            }
        }
    }

    /**
     * 토큰 만료 확인
     */
    static isTokenExpired(expiresAt: number): boolean {
        return Date.now() >= expiresAt;
    }

    /**
     * 토큰 존재 여부 확인
     */
    static async hasTokens(): Promise<boolean> {
        try {
            const tokens = await this.getTokens();
            return tokens !== null;
        } catch (error) {
            if (__DEV__) {
                console.error('토큰 존재 확인 실패:', error);
            }
            return false;
        }
    }

    /**
     * 토큰 유효성 확인
     */
    static async isTokenValid(): Promise<boolean> {
        try {
            const tokens = await this.getTokens();
            if (!tokens) {
                return false;
            }
            return !this.isTokenExpired(tokens.expiresAt);
        } catch (error) {
            if (__DEV__) {
                console.error('토큰 유효성 확인 실패:', error);
            }
            return false;
        }
    }

    /**
     * 토큰 만료까지 남은 시간 (밀리초)
     */
    static async getTokenExpirationTime(): Promise<number> {
        try {
            const tokens = await this.getTokens();
            if (!tokens) {
                return 0;
            }
            const remaining = tokens.expiresAt - Date.now();
            return Math.max(0, remaining);
        } catch (error) {
            if (__DEV__) {
                console.error('토큰 만료 시간 확인 실패:', error);
            }
            return 0;
        }
    }

    /**
     * 토큰 상태 디버깅 (개발 환경에서만)
     */
    static async debugTokenStatus(): Promise<void> {
        if (__DEV__) {
            try {
                console.group('🔐 토큰 상태 디버깅');

                const tokens = await this.getTokens();
                const hasTokens = await this.hasTokens();
                const isValid = await this.isTokenValid();
                const remainingTime = await this.getTokenExpirationTime();

                console.log('토큰 존재:', hasTokens ? '✅' : '❌');
                console.log('토큰 유효:', isValid ? '✅' : '❌');
                console.log('남은 시간:', `${Math.floor(remainingTime / (60 * 1000))}분`);


                console.groupEnd();
            } catch (error) {
                console.error('토큰 디버깅 실패:', error);
            }
        }
    }

}

interface AuthTokens {
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
}

export type StorageKey =
    | '@auth_tokens'
    | '@user_info'
    | '@user_preferences'
    | '@app_settings'
    | '@onboarding_completed';
