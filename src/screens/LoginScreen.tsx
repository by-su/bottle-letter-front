import React, {useEffect, useCallback, useRef} from 'react';
import {Alert, Dimensions, Image, Platform, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GoogleLoginButton} from '../components/GoogleLoginButton';
import {AppleLoginButton} from '../components/AppleLoginButton';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {memberApi, AppleUserInfo, MemberDetailResponse} from '../api/memberApi';
import * as AppleAuthentication from 'expo-apple-authentication';
import {TokenStorage} from "../utils/tokenStorage";
import {UserStorage} from "../utils/userStorage";
import {useNavigation} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';
import {RootStackParamList} from '../types';

const {width, height} = Dimensions.get('window');

WebBrowser.maybeCompleteAuthSession();

type LoginNavigationProp = StackNavigationProp<RootStackParamList, 'Login'>;

const LoginScreen: React.FC = () => {
  const navigation = useNavigation<LoginNavigationProp>();
  // 컴포넌트 마운트 상태 추적 (메모리 누수 방지)
  const isMountedRef = useRef(true);

  // 플랫폼별 Google OAuth 클라이언트 ID 반환
  const getGoogleClientId = () => {
    if (Platform.OS === 'ios') {
      return '763292377437-jdgmtbjad47lem45h5plogv4t17g5ccg.apps.googleusercontent.com';
    } else if (Platform.OS === 'android') {
      return '763292377437-pcrp7aotmcf4roe6eg1v5kd7kh7hhafp.apps.googleusercontent.com';
    } else {
      return '763292377437-pv80bdnec9gbqphr863dp5c61gdls937.apps.googleusercontent.com';
    }
  };

  // OAuth 리다이렉트 URI 생성
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'com.rootbly.bottleletter',
  });

  // Google OAuth 요청 설정
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: getGoogleClientId(),
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.Code,
      redirectUri: redirectUri,
      usePKCE: true,
    },
    {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
    }
  );

  // 공통 로그인 성공 처리 함수
  const handleLoginSuccess = useCallback(async (memberResponse: MemberDetailResponse) => {
    try {
      // 컴포넌트가 언마운트된 경우 처리 중단
      if (!isMountedRef.current) return;

      const token = memberResponse?.token;
      if (!token?.accessToken || !token?.refreshToken) {
        throw new Error('로그인 토큰을 받을 수 없습니다.');
      }

      // 토큰과 사용자 정보를 병렬로 저장
      await Promise.all([
        TokenStorage.setTokens({accessToken: token.accessToken, refreshToken: token.refreshToken}),
        UserStorage.setUserInfo({
          id: memberResponse.id,
          socialId: memberResponse.socialIdentityResponse.socialId,
          authProvider: memberResponse.socialIdentityResponse.authProvider,
          lastLoginAt: memberResponse.lastLoginAt,
          createdAt: memberResponse.createdAt,
          updatedAt: memberResponse.updatedAt,
        })
      ]);

      // 로그인 성공 후 홈으로 이동
      if (isMountedRef.current) {
        navigation.navigate('Home');
      }
    } catch (error) {
      throw error;
    }
  }, [navigation]);

  // 공통 로그인 에러 처리 함수
  const handleLoginError = useCallback((error: any) => {
    if (isMountedRef.current) {
      let errorMessage = '로그인에 실패했습니다. 다시 시도해주세요.';

      if (error?.response?.status === 401) {
        errorMessage = '인증에 실패했습니다.';
      } else if (error?.response?.status === 500) {
        errorMessage = '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
      } else if (error?.code === 'NETWORK_ERROR' || !navigator.onLine) {
        errorMessage = '네트워크 연결을 확인해주세요.';
      }

      Alert.alert('로그인 오류', errorMessage);
    }
  }, []);

  // Google에서 사용자 정보 가져오기 및 백엔드 로그인 처리
  const handleUserLogin = useCallback(async (accessToken: string) => {
    try {
      // Google API에서 사용자 정보 가져오기
      const googleResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {Authorization: `Bearer ${accessToken}`},
      });

      if (!googleResponse.ok) {
        throw new Error('Google 사용자 정보를 가져올 수 없습니다.');
      }

      const userInfo = await googleResponse.json();

      // 컴포넌트가 언마운트된 경우 처리 중단
      if (!isMountedRef.current) return;

      // 백엔드 서버에 로그인 요청
      const memberResponse = await memberApi.googleLogin({
        socialId: userInfo.id
      });

      await handleLoginSuccess(memberResponse);

    } catch (error: any) {
      handleLoginError(error);
    }
  }, [handleLoginSuccess, handleLoginError]);

  // OAuth 코드를 액세스 토큰으로 교환
  const exchangeCodeForToken = useCallback(async (code: string) => {
    try {
      const tokenResponse = await AuthSession.exchangeCodeAsync(
        {
          clientId: getGoogleClientId(),
          code: code,
          redirectUri: redirectUri,
          extraParams: {
            code_verifier: request?.codeVerifier || '',
          },
        },
        {
          tokenEndpoint: 'https://oauth2.googleapis.com/token',
        }
      );

      // 컴포넌트가 언마운트된 경우 처리 중단
      if (!isMountedRef.current) return;

      if (!tokenResponse?.accessToken) {
        throw new Error('Google 액세스 토큰을 받을 수 없습니다.');
      }

      await handleUserLogin(tokenResponse.accessToken);
      
    } catch (error: any) {
      if (__DEV__) {
        console.error('토큰 교환 오류:', error);
      }
      if (isMountedRef.current) {
        Alert.alert('인증 오류', 'Google 인증 처리 중 오류가 발생했습니다. 다시 시도해주세요.');
      }
    }
  }, [request, redirectUri, handleUserLogin]);

  // OAuth 응답 처리
  useEffect(() => {
    if (response?.type === 'success') {
      if (response.params?.code) {
        exchangeCodeForToken(response.params.code);
      } else {
        Alert.alert('로그인 오류', 'Google 인증 코드를 받을 수 없습니다.');
      }
    } else if (response?.type === 'error') {
      if (__DEV__) {
        console.error('인증 오류:', response.error);
      }
      let errorMessage = '로그인에 실패했습니다.';
      
      if (response.error?.toString().includes('access_denied')) {
        errorMessage = '로그인이 취소되었습니다.';
      } else if (response.error?.toString().includes('invalid_request')) {
        errorMessage = '잘못된 요청입니다. 다시 시도해주세요.';
      }
      
      Alert.alert('로그인 오류', errorMessage);
    }
  }, [response, exchangeCodeForToken]);

  // 앱 시작 시 토큰 확인 및 자동 로그인
  useEffect(() => {
    const checkExistingToken = async () => {
      try {
        // 개발 환경에서 토큰 상태 디버깅
        await TokenStorage.debugTokenStatus();
        
        const isValid = await TokenStorage.isTokenValid();
        if (isValid && isMountedRef.current) {
          navigation.navigate('Home');
        } else {
          // 만료된 토큰이 있다면 삭제
          const hasTokens = await TokenStorage.hasTokens();
          if (hasTokens && !isValid) {
            await TokenStorage.clearTokens();
          }
        }
      } catch (error) {
        if (__DEV__) {
          console.log('토큰 확인 중 오류:', error);
        }
      }
    };

    checkExistingToken();
  }, [navigation]);

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Google 로그인 시작
  const handleGoogleLogin = async () => {
    try {
      await promptAsync();
    } catch (error: any) {
      if (__DEV__) {
        console.error('Google 로그인 시작 오류:', error);
      }
      Alert.alert('로그인 오류', 'Google 로그인을 시작할 수 없습니다. 다시 시도해주세요.');
    }
  };

  // Apple 사용자 정보 처리 및 백엔드 로그인
  const handleAppleUserLogin = useCallback(async (credential: AppleAuthentication.AppleAuthenticationCredential) => {
    try {
      // 컴포넌트가 언마운트된 경우 처리 중단
      if (!isMountedRef.current) return;

      // Apple에서 제공받은 사용자 정보로 백엔드에 로그인 요청
      const appleUserInfo: AppleUserInfo = {
        socialId: credential.user
      };

      const memberResponse = await memberApi.appleLogin(appleUserInfo);
      await handleLoginSuccess(memberResponse);

    } catch (error: any) {
      handleLoginError(error);
    }
  }, [handleLoginSuccess, handleLoginError]);

  // Apple 로그인 시작
  const handleAppleLogin = async () => {
    try {
      // Apple Authentication이 사용 가능한지 확인
      const isAvailable = await AppleAuthentication.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Apple 로그인 오류', 'Apple 로그인이 지원되지 않는 기기입니다.');
        return;
      }

      // Apple 인증 요청
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      console.log("Credential: ", credential)

      // 인증 성공 시 사용자 정보 처리
      await handleAppleUserLogin(credential);

    } catch (error: any) {
      if (__DEV__) {
        console.error('Apple 로그인 오류:', error);
      }

      // 사용자가 취소한 경우는 에러 메시지를 표시하지 않음
      if (error.code === 'ERR_CANCELED' || error.code === 'ERR_REQUEST_CANCELED') {
        return;
      }

      if (isMountedRef.current) {
        let errorMessage = 'Apple 로그인에 실패했습니다. 다시 시도해주세요.';

        if (error.code === 'ERR_INVALID_RESPONSE') {
          errorMessage = 'Apple 로그인 응답이 유효하지 않습니다.';
        } else if (error.code === 'ERR_REQUEST_FAILED') {
          errorMessage = 'Apple 로그인 요청이 실패했습니다. 네트워크를 확인해주세요.';
        } else if (error.message?.includes('authorization attempt failed')) {
          errorMessage = 'Apple 로그인 인증에 실패했습니다. Apple ID 설정을 확인해주세요.';
        } else if (error.message?.includes('unknown reason')) {
          errorMessage = 'Apple 로그인에 문제가 발생했습니다. 기기의 Apple ID 로그인 상태를 확인해주세요.';
        }

        Alert.alert('Apple 로그인 오류', errorMessage);
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* 배경 이미지 */}
      <Image
        source={require('../../assets/images/beach.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      {/* 오버레이 */}
      <View style={styles.overlay} />

      <SafeAreaView style={styles.content} edges={['top', 'bottom']}>
        {/* 앱 로고/타이틀 영역 */}
        <View style={styles.logoSection}>
          <Text style={styles.appTitle}>Bottle Letter</Text>
          <Text style={styles.subtitle}>바다를 건너는 편지</Text>
        </View>

        {/* 로그인 버튼들 */}
        <View style={styles.loginSection}>
          <GoogleLoginButton onPress={handleGoogleLogin} />
          
          {/* 애플 로그인은 iOS에서만 표시 */}
          {Platform.OS === 'ios' && (
            <AppleLoginButton onPress={handleAppleLogin} />
          )}
        </View>

        {/* 하단 설명 텍스트 */}
        <View style={styles.footerSection}>
          <Text style={styles.footerText}>
            로그인하여 익명의 편지를 주고받아보세요
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    width,
    height,
    position: 'absolute',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  logoSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: height * 0.1,
  },
  appTitle: {
    fontSize: 48,
    fontFamily: 'handleWriteFont',
    color: '#ffffff',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    color: '#ffffff',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  loginSection: {
    flex: 0,
    gap: 16,
    paddingBottom: height * 0.1,
  },
  footerSection: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  footerText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});

export default LoginScreen;