import Constants from 'expo-constants';
import {TokenStorage} from "../utils/tokenStorage";
import {ErrorHandler} from "./errorHandler";

export class ApiClient {
    private baseURL: string;
    private timeout: number;
    private enableLogging: boolean;

    // 토큰 갱신 관련 상태
    private isRefreshing: boolean = false;
    private refreshSubscribers: ((token: string) => void)[] = [];

    // 로그아웃 콜백 함수 - AuthContext에서 설정
    private static logoutCallback: (() => Promise<void>) | null = null;

    constructor(config: ApiClientConfig) {
        this.baseURL = config.baseURL;
        this.timeout = config.timeout || 10000;
        this.enableLogging = config.enableLogging || false;
    }

    /**
     * 로그아웃 콜백 설정 (AuthContext에서 호출)
     */
    static setLogoutCallback(callback: (() => Promise<void>) | null): void {
        ApiClient.logoutCallback = callback;
    }

    /**
     * 로그아웃 실행
     */
    private static async executeLogout(): Promise<void> {
        try {
            if (ApiClient.logoutCallback) {
                await ApiClient.logoutCallback();
            } else {
                // 콜백이 없으면 토큰만 삭제
                await TokenStorage.clearTokens();
                console.warn('로그아웃 콜백이 설정되지 않음. 토큰만 삭제합니다.');
            }
        } catch (error) {
            await TokenStorage.clearTokens();
        }
    }

    /**
     * 유효한 액세스 토큰을 가져오는 함수
     * 만료되었으면 자동으로 갱신
     */
    private async getValidToken(): Promise<string | null> {
        const tokens = await TokenStorage.getTokens();

        if (!tokens) {
            return null;
        }

        // 토큰이 아직 유효하면 그대로 반환
        if (!TokenStorage.isTokenExpired(tokens.expiresAt)) {
            return tokens.accessToken;
        }

        // 토큰이 만료되었으면 갱신 시도
        return this.refreshToken(tokens.refreshToken);
    }

    /**
     * 리프레시 토큰으로 새로운 액세스 토큰 발급
     */
    private async refreshToken(refreshToken: string): Promise<string | null> {
        // 이미 토큰 갱신 중이면 대기
        if (this.isRefreshing) {
            return new Promise((resolve) => {
                this.refreshSubscribers.push(resolve);
            });
        }

        this.isRefreshing = true;

        try {
            if (this.enableLogging) {
                console.log('토큰 갱신 시작');
            }

            // 리프레시 토큰으로 새 토큰 요청
            const response = await this.makeRequest('/auth/refresh', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ refreshToken }),
            });

            const { accessToken, refreshToken: newRefreshToken } = response.data;

            // 새 토큰들 저장 (1시간 유효)
            await TokenStorage.setTokens({
                accessToken,
                refreshToken: newRefreshToken,
            });

            // 대기 중인 요청들에 새 토큰 전달
            this.refreshSubscribers.forEach(callback => callback(accessToken));
            this.refreshSubscribers = [];

            if (this.enableLogging) {
                console.log('토큰 갱신 완료');
            }

            return accessToken;
        } catch (error: unknown) {
            // 토큰 갱신 실패 시 로그아웃 처리
            console.error('토큰 갱신 실패:', error);

            // 완전한 로그아웃 처리 (토큰 삭제 + 상태 초기화)
            await ApiClient.executeLogout();

            // 대기 중인 요청들에 실패 알림
            this.refreshSubscribers.forEach(callback => callback(''));
            this.refreshSubscribers = [];

            throw error;
        } finally {
            this.isRefreshing = false;
        }
    }

    /**
     * 실제 HTTP 요청을 수행하는 함수
     */
    private async makeRequest(
        endpoint: string,
        options: RequestInit
    ): Promise<ApiResponse> {
        const url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${endpoint}`;

        // 타임아웃 설정
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            if (this.enableLogging && __DEV__) {
                console.log(`API 요청:`, {
                    url: url.replace(/\/users\/\d+/, '/users/***'), // ID 마스킹
                    method: options.method || 'GET',
                });
            }

            const response = await fetch(url, {
                ...options,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            // 응답 처리
            if (!response.ok) {
                // 에러 응답인 경우
                let errorData: any;
                try {
                    errorData = await response.json();
                } catch {
                    errorData = {};
                }

                // 백엔드 ErrorResponse 형식인지 확인
                if (errorData.statusCode && errorData.statusName) {
                    // ErrorResponse 형식
                    throw {
                        statusCode: errorData.statusCode,
                        statusName: errorData.statusName,
                        path: errorData.path,
                        message: errorData.message,
                        timestamp: errorData.timestamp,
                    } as ApiError;
                } else {
                    // 일반 HTTP 에러
                    throw {
                        statusCode: response.status,
                        statusName: response.statusText,
                        path: endpoint,
                        message: errorData.message || response.statusText,
                        timestamp: new Date().toISOString(),
                    } as ApiError;
                }
            }

            // 성공 응답 처리
            let data;
            const contentLength = response.headers.get('content-length');
            const contentType = response.headers.get('content-type');

            // 빈 응답이거나 JSON이 아닌 경우 처리
            if (contentLength === '0' || !contentType?.includes('application/json')) {
                data = {}; // 빈 객체 또는 null
            } else {
                data = await response.json();
            }

            return {
                data,
                status: response.status,
                statusText: response.statusText,
            } as ApiResponse;

        } catch (error: unknown) {
            clearTimeout(timeoutId);

            // 타임아웃 에러
            if (error instanceof Error && error.name === 'AbortError') {
                ErrorHandler.handleTimeoutError(false);
                throw {
                    statusCode: 408,
                    statusName: 'Request Timeout',
                    path: endpoint,
                    message: '요청 시간이 초과되었습니다.',
                    timestamp: new Date().toISOString(),
                } as ApiError;
            }

            // ApiError 타입인지 확인
            const apiError = error as ApiError;

            // 네트워크 에러 (statusCode가 없는 경우)
            if (!apiError.statusCode) {
                ErrorHandler.handleNetworkError(false);
                throw {
                    statusCode: 0,
                    statusName: 'Network Error',
                    path: endpoint,
                    message: '네트워크 오류가 발생했습니다.',
                    timestamp: new Date().toISOString(),
                } as ApiError;
            }

            // 재시도 로직 제거 - 401은 상위에서 처리
            throw apiError;
        }
    }

    /**
     * 지연 함수
     */
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 메인 요청 함수 (외부에서 사용)
     */
    async request<T = any>(
        endpoint: string,
        options: RequestInit = {},
        requireAuth: boolean = true
    ): Promise<ApiResponse<T>> {
        try {
            // @ts-ignore
            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
                ...options.headers,
            };

            // 인증이 필요한 경우 토큰 추가
            if (requireAuth) {
                const token = await this.getValidToken();
                if (token) {
                    headers.Authorization = `Bearer ${token}`;
                }
            }

            const response = await this.makeRequest(endpoint, {
                ...options,
                headers,
            });

            return response;
        } catch (error) {
            const apiError = error as ApiError;

            // 401 오류이고 인증이 필요한 요청인 경우 토큰 갱신 후 재시도 (한 번만)
            if (apiError.statusCode === 401 && requireAuth) {
                try {
                    const tokens = await TokenStorage.getTokens();
                    if (tokens) {
                        const newToken = await this.refreshToken(tokens.refreshToken);
                        if (newToken) {
                            // 새 토큰으로 원래 요청 재시도 (한 번만)
                            // @ts-ignore
                            const headers: Record<string, string> = {
                                'Content-Type': 'application/json',
                                ...options.headers,
                                Authorization: `Bearer ${newToken}`,
                            };

                            return await this.makeRequest(endpoint, {
                                ...options,
                                headers,
                            });
                        }
                    }
                } catch (refreshError: unknown) {
                    // 토큰 갱신 실패 시 원래 에러로 처리
                    console.error('토큰 갱신 후 재시도 실패:', refreshError);
                }
            }

            // Show alert for all errors except 401 (handled by authentication flow)
            const showAlert = apiError.statusCode !== 401;
            ErrorHandler.handleError(apiError, showAlert);
            throw apiError;
        }
    }

    // 편의 메서드들

    async get<T = any>(endpoint: string, requireAuth: boolean = true): Promise<ApiResponse<T>> {
        return this.request<T>(endpoint, { method: 'GET' }, requireAuth);
    }

    async post<T = any>(
        endpoint: string,
        data: any,
        requireAuth: boolean = true
    ): Promise<ApiResponse<T>> {
        return this.request<T>(
            endpoint,
            {
                method: 'POST',
                body: JSON.stringify(data),
            },
            requireAuth
        );
    }

    async put<T = any>(
        endpoint: string,
        data: any,
        requireAuth: boolean = true
    ): Promise<ApiResponse<T>> {
        return this.request<T>(
            endpoint,
            {
                method: 'PUT',
                body: JSON.stringify(data),
            },
            requireAuth
        );
    }

    async delete<T = any>(endpoint: string, requireAuth: boolean = true): Promise<ApiResponse<T>> {
        return this.request<T>(endpoint, { method: 'DELETE' }, requireAuth);
    }

    async patch<T = any>(
        endpoint: string,
        data: any,
        requireAuth: boolean = true
    ): Promise<ApiResponse<T>> {
        return this.request<T>(
            endpoint,
            {
                method: 'PATCH',
                body: JSON.stringify(data),
            },
            requireAuth
        );
    }

}


const { apiBaseUrl } = Constants.expoConfig?.extra || {};
// API 클라이언트 싱글톤 인스턴스
export const apiClient = new ApiClient({
    baseURL: apiBaseUrl,
    timeout: 10000,
    enableLogging: __DEV__,
});

interface ApiError {
    statusCode: number;
    statusName?: string;
    path?: string;
    message?: string;
    timestamp?: string;
}

interface ApiClientConfig {
    baseURL: string;
    timeout?: number;
    retryAttempts?: number;
    retryDelay?: number;
    enableLogging?: boolean;
}

interface ApiResponse<T = any> {
    data: T;
    status: number;
    statusText: string;
}