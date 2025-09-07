# HomeScreen 구현 내용

## 개요
물병 편지 앱의 메인 화면으로, 해변 배경에 받은 메시지 수만큼 물병을 표시하고 새 물병을 보낼 수 있는 화면입니다.

## 주요 구현 사항

### 1. 배경 이미지
- **파일**: `assets/images/beach.jpg`
- **스타일**: 전체 화면 크기, 80% 투명도
- **모드**: cover (화면에 맞춰 크기 조정)

### 2. 동적 물병 표시
- **물병 이미지**: `assets/images/bottles/bottle1.png` ~ `bottle8.png` (총 8개)
- **표시 개수**: `messageCount` 변수로 제어
- **크기**: 통일된 크기 (60x80)
- **위치**: 8개의 사전 정의된 랜덤 위치에 배치
- **순환**: 메시지가 8개 초과 시 bottle1부터 다시 사용

### 3. 물병 보내기 버튼
- **위치**: 화면 하단 중앙
- **스타일**: 
  - 반투명 흰색 배경 (90% 투명도)
  - 둥근 모서리 (25px)
  - 그림자 효과
  - 바다색 텍스트 (#2E7D8A)
- **기능**: 클릭 시 콘솔 로그 출력 (추후 실제 기능 연결 예정)

## 파일 구조
```
src/screens/HomeScreen.tsx
├── 배경 이미지 (beach.jpg)
├── 동적 물병 렌더링
│   ├── bottleImages 배열 (8개 물병 이미지)
│   ├── getRandomPosition 함수 (위치 생성)
│   └── messageCount 기반 렌더링
└── 물병 보내기 버튼
    ├── TouchableOpacity
    ├── handleSendBottle 핸들러
    └── 스타일링
```

## 주요 함수

### `getRandomPosition(index: number)`
- 인덱스에 따라 미리 정의된 위치 반환
- 8개의 고정 위치를 순환 사용
- 화면 크기 기준 상대적 위치 (width, height 비율)

### `handleSendBottle()`
- 물병 보내기 버튼 클릭 핸들러
- 현재는 콘솔 로그만 출력
- 추후 네비게이션이나 모달 연결 예정

## TODO
- [ ] API 연동 시 `messageCount`를 실제 데이터로 변경
- [ ] `getRandomPosition` 함수를 실제 랜덤 위치 생성으로 변경
- [ ] `handleSendBottle` 함수에 실제 기능 연결
- [ ] 물병 클릭 시 메시지 보기 기능 추가

## 스타일 구성
- **container**: flex: 1 전체 화면
- **beachImage**: 전체 화면 크기, 80% 투명도
- **bottle**: 절대 위치, 60x80 크기
- **sendButton**: 하단 중앙 절대 위치, 둥근 버튼 스타일
- **sendButtonText**: 18px, 굵은 글씨, 바다색

## 사용된 React Native 컴포넌트
- View: 컨테이너
- Image: 배경 및 물병 이미지
- TouchableOpacity: 버튼
- Text: 버튼 텍스트
- StyleSheet: 스타일 정의
- Dimensions: 화면 크기 가져오기