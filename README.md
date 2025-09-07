# 물병 편지 (Bottle Letter) 📮

익명의 메시지를 주고받는 React Native 앱

## 주요 기능

- 익명 메시지 송신
- 받은 메시지 함
- 메시지 답장 기능
- 다크 모드 지원
- 다국어 지원 (한국어/영어)

## 기술 스택

- React Native (Expo SDK 53)
- TypeScript
- React Navigation
- i18n-js (국제화)
- AsyncStorage (로컬 저장소)

## 프로젝트 구조

```
src/
├── components/         # 재사용 가능한 컴포넌트
├── screens/           # 화면 컴포넌트
├── navigation/        # 네비게이션 구성
├── services/          # API 서비스 (현재는 Mock)
├── context/           # Context API (테마)
├── constants/         # 상수 (테마, 번역)
├── types/            # TypeScript 타입 정의
└── utils/            # 유틸리티 함수
```

## 실행 방법

```bash
# 의존성 설치
npm install

# 개발 서버 시작
npm start

# iOS 시뮬레이터에서 실행
npm run ios

# Android 에뮬레이터에서 실행
npm run android
```

## 개발 계획

### 완료된 기능
- ✅ 프로젝트 초기 설정
- ✅ 테마 시스템 (다크모드 지원)
- ✅ 다국어 지원 기본 구조
- ✅ 네비게이션 구조
- ✅ 메인 화면들
- ✅ Mock API 서비스

### 향후 개발 예정
- 🔄 백엔드 API 연동
- 🔄 사용자 인증
- 🔄 푸시 알림
- 🔄 메시지 암호화
- 🔄 사용자 설정 화면
- 🔄 애니메이션 효과

## Mock API 서비스

현재는 더미 데이터를 사용하는 Mock API가 구현되어 있습니다:

- `messageService.sendMessage()` - 메시지 송신
- `messageService.getReceivedMessages()` - 받은 메시지 조회
- `messageService.getMessageById()` - 특정 메시지 조회
- `messageService.sendReply()` - 답장 보내기
- `messageService.getUnreadCount()` - 읽지 않은 메시지 수

## 테마 시스템

앱은 라이트/다크 모드를 지원하며, 시스템 설정에 따라 자동으로 전환됩니다:

```typescript
import { useTheme } from '../context/ThemeContext';

const { theme, isDark, setThemeMode } = useTheme();
```

## 다국어 지원

i18n-js를 사용하여 한국어와 영어를 지원합니다:

```typescript
import { t } from '../utils/i18n';

// 사용 예시
<Text>{t('home.title')}</Text>
```