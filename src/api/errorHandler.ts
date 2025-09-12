import { Alert } from 'react-native';
import { TokenStorage } from '../utils/tokenStorage';

// 네비게이션 참조를 위한 인터페이스
interface NavigationRef {
    navigate: (name: string, params?: any) => void;
    reset: (state: any) => void;
}

export class ErrorHandler {
    private static navigationRef: NavigationRef | null = null;

    /**
     * 네비게이션 참조 설정
     */
    static setNavigationRef(ref: NavigationRef) {
        this.navigationRef = ref;
    }

    // HTTP 상태 코드별 사용자 친화적 메시지
    private static userFriendlyMessages: Record<number, string> = {
        400: '입력하신 정보를 다시 확인해 주세요 😊',
        401: '로그인이 필요해요. 다시 로그인해 주시겠어요?',
        403: '이 기능을 사용할 수 없어요. 권한을 확인해 주세요.',
        404: '요청하신 정보를 찾을 수 없어요 🔍',
        408: '요청 시간이 초과되었습니다.',
        409: '데이터 충돌이 발생했습니다.',
        422: '입력 데이터가 올바르지 않습니다.',
        429: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
        500: '일시적인 문제가 발생했어요. 잠시 후 다시 시도해 주세요 🔧',
        502: '서버가 일시적으로 사용할 수 없습니다.',
        503: '서비스가 일시적으로 중단되었습니다.',
    };

    /**
     * 메인 에러 처리 함수
     * @param error - API 에러 객체
     * @param showAlert - Alert를 보여줄지 여부 (기본값: true)
     */
    static handleError(error: ApiError, showAlert: boolean = true): void {
        // 1. 사용자 친화적 메시지 생성
        const userMessage = this.getUserFriendlyMessage(error);

        // 2. 필요하면 Alert 표시
        if (showAlert) {
            Alert.alert('알림', userMessage, [{ text: '확인' }]);
        }

        // 3. 개발 환경에서만 상세 로그 출력
        if (__DEV__) {
            console.error('API 오류 상세 정보:', {
                statusCode: error.statusCode,
                statusName: error.statusName,
                path: error.path,
                message: error.message,
                timestamp: error.timestamp,
            });
        }

        // 4. 특정 에러 유형별 추가 처리
        this.handleSpecificError(error);
    }

    /**
     * 사용자 친화적 메시지 생성
     * @param error - API 에러 객체
     * @returns 사용자에게 보여줄 메시지
     */
    private static getUserFriendlyMessage(error: ApiError): string {
        // 1. 미리 정의된 메시지가 있으면 사용
        const predefinedMessage = this.userFriendlyMessages[error.statusCode];
        if (predefinedMessage) {
            return predefinedMessage;
        }

        // 2. 서버에서 온 메시지가 사용자 친화적이면 그대로 사용
        if (error.message && this.isUserFriendlyMessage(error.message)) {
            return error.message;
        }

        // 3. 기본 메시지 반환
        return '예기치 않은 오류가 발생했습니다.';
    }

    /**
     * 서버 메시지가 사용자에게 보여줘도 되는지 판단
     * @param message - 서버에서 온 메시지
     * @returns true면 사용자 친화적, false면 기술적 메시지
     */
    private static isUserFriendlyMessage(message: string): boolean {
        // 기술적인 키워드가 포함되어 있으면 사용자 친화적이지 않음
        const technicalKeywords = [
            'null', 'undefined', 'exception', 'error', 'stack',
            'constraint', 'violation', 'sql', 'database', 'connection'
        ];

        const lowerMessage = message.toLowerCase();
        return !technicalKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * 특정 에러 유형별 추가 처리
     * @param error - API 에러 객체
     */
    private static handleSpecificError(error: ApiError): void {
        switch (error.statusCode) {
            case 401:
                // 401 에러 시 토큰 삭제만 수행
                this.handleAuthenticationError(error);
                break;

            case 403:
                // 권한 부족 - 추가 정보 표시
                this.handleAuthorizationError(error);
                break;

            case 409:
                // 데이터 충돌 - 추가 정보 표시
                this.handleConflictError(error);
                break;

            case 429:
                // 요청 제한 - 재시도 로직
                this.handleRateLimitError(error);
                break;

            case 500:
            case 502:
            case 503:
                // 서버 오류 - 재시도 안내
                this.handleServerError(error);
                break;

            default:
                // 기타 에러 - 일반 처리
                break;
        }
    }

    /**
     * 인증 오류 처리 (401)
     */
    private static async handleAuthenticationError(error: ApiError): Promise<void> {
        try {
            console.log('인증 오류 발생, 토큰 삭제 및 로그인 화면으로 이동');

            // 1. 토큰 삭제
            await TokenStorage.clearTokens();

            // 2. 로그인 화면으로 이동
            if (this.navigationRef) {
                // 네비게이션 스택을 초기화하고 Auth 화면으로 이동
                this.navigationRef.reset({
                    index: 0,
                    routes: [
                        { name: 'Main' },
                    ],
                });
            }

        } catch (clearError) {
            console.error('토큰 삭제 중 오류:', clearError);

            // 토큰 삭제 실패해도 로그인 화면으로 이동
            if (this.navigationRef) {
                this.navigationRef.navigate('Auth');
            }
        }
    }

    /**
     * 권한 오류 처리 (403)
     */
    private static handleAuthorizationError(error: ApiError): void {
        console.log('권한 부족, 메인 화면으로 이동');
        // TODO: 메인 화면으로 이동
        // NavigationService.navigate('Main');
    }

    /**
     * 데이터 충돌 오류 처리 (409)
     */
    private static handleConflictError(error: ApiError): void {
        console.log('데이터 충돌 발생:', error.message);
        // 추가적인 정보나 해결 방법을 제시할 수 있음
    }

    /**
     * 요청 제한 오류 처리 (429)
     */
    private static handleRateLimitError(error: ApiError): void {
        console.log('요청 제한 도달, 잠시 후 재시도 권장');
        // 자동 재시도나 대기 시간 안내
    }

    /**
     * 서버 오류 처리 (5xx)
     */
    private static handleServerError(error: ApiError): void {
        console.log('서버 오류 발생:', error.statusCode);
        // 서버 상태 모니터링이나 재시도 로직
    }

    /**
     * 네트워크 오류 처리
     * @param showAlert - Alert를 보여줄지 여부
     */
    static handleNetworkError(showAlert: boolean = true): void {
        const message = '네트워크 연결을 확인해주세요.';

        if (showAlert) {
            Alert.alert('연결 오류', message, [{ text: '확인' }]);
        }

        if (__DEV__) {
            console.error('네트워크 오류 발생');
        }
    }

    /**
     * 타임아웃 오류 처리
     * @param showAlert - Alert를 보여줄지 여부
     */
    static handleTimeoutError(showAlert: boolean = true): void {
        const message = '요청 시간이 초과되었습니다. 다시 시도해주세요.';

        if (showAlert) {
            Alert.alert('시간 초과', message, [{ text: '확인' }]);
        }

        if (__DEV__) {
            console.error('타임아웃 오류 발생');
        }
    }

    /**
     * 커스텀 메시지로 에러 처리
     * @param title - Alert 제목
     * @param message - Alert 메시지
     * @param onPress - 확인 버튼 콜백
     */
    static showCustomError(
        title: string,
        message: string,
        onPress?: () => void
    ): void {
        Alert.alert(title, message, [
            {
                text: '확인',
                onPress: onPress
            }
        ]);
    }
}

interface ApiError {
    statusCode: number;
    statusName?: string;
    path?: string;
    message?: string;
    timestamp?: string;
}