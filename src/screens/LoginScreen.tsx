import React, {useEffect} from 'react';
import {Alert, Dimensions, Image, Platform, StyleSheet, Text, View,} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GoogleLoginButton} from '../components/GoogleLoginButton';
import {AppleLoginButton} from '../components/AppleLoginButton';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';

const { width, height } = Dimensions.get('window');

WebBrowser.maybeCompleteAuthSession();

const LoginScreen: React.FC = () => {
  // WebBrowser 완료 처리
  React.useEffect(() => {
    WebBrowser.maybeCompleteAuthSession();
  }, []);

  const getGoogleClientId = () => {
    if (Platform.OS === 'ios') {
      return '763292377437-jdgmtbjad47lem45h5plogv4t17g5ccg.apps.googleusercontent.com'; // iOS 클라이언트 ID
    } else if (Platform.OS === 'android') {
      return '763292377437-pcrp7aotmcf4roe6eg1v5kd7kh7hhafp.apps.googleusercontent.com'; // Android 클라이언트 ID (Google Cloud Console에서 생성 필요)
    } else {
      // 웹용 (개발/테스트용)
      return '763292377437-pv80bdnec9gbqphr863dp5c61gdls937.apps.googleusercontent.com'; // 웹 클라이언트 ID
    }
  };

  // 리다이렉트 URI 생성
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'com.rootbly.bottleletter', // app.json의 scheme과 일치해야 함
    path: undefined, // 빈 경로
  });

  // AuthRequest 설정
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
      {
        clientId: getGoogleClientId(), // 플랫폼별 클라이언트 ID 사용
        scopes: ['openid', 'profile', 'email'],
        responseType: AuthSession.ResponseType.Code,
        redirectUri: redirectUri,
        usePKCE: true, // PKCE 활성화
      },
      {
        authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenEndpoint: 'https://oauth2.googleapis.com/token',
      }
  );

  useEffect(() => {
    if (response?.type === 'success') {
      const { code } = response.params;

      exchangeCodeForToken(code);
    } else if (response?.type === 'error') {
      console.error('인증 오류:', response.error);
      Alert.alert('로그인 오류', response.error?.description || '로그인에 실패했습니다.');
    }
  }, [response]);

  const exchangeCodeForToken = async (code: string) => {
    try {

      // AuthSession.exchangeCodeAsync 사용 (PKCE 자동 처리)
      const tokenResponse = await AuthSession.exchangeCodeAsync(
          {
            clientId: getGoogleClientId(), // 동일한 플랫폼별 클라이언트 ID 사용
            code: code,
            redirectUri: redirectUri,
            extraParams: {
              code_verifier: request?.codeVerifier || '', // PKCE verifier
            },
          },
          {
            tokenEndpoint: 'https://oauth2.googleapis.com/token',
          }
      );

      // 사용자 정보 가져오기
      await getUserInfo(tokenResponse.accessToken);

    } catch (error: any) {
      console.error('토큰 교환 오류 상세:', error);

      // 사용자 친화적인 오류 메시지
      let errorMessage = '로그인 처리 중 오류가 발생했습니다.';

      if (error?.message?.includes('invalid_client')) {
        errorMessage = `${Platform.OS === 'android' ? 'Android' : 'iOS'} 클라이언트 설정에 문제가 있습니다.`;
      } else if (error?.message?.includes('code_verifier')) {
        errorMessage = '보안 검증 오류입니다. 다시 시도해주세요.';
      } else if (error?.message?.includes('invalid_grant')) {
        errorMessage = '인증 코드가 만료되었습니다. 다시 로그인해주세요.';
      }

      Alert.alert('토큰 교환 오류', errorMessage);
    }
  };


  // 사용자 정보 가져오기
  const getUserInfo = async (accessToken: string) => {
    try {
      console.log('사용자 정보 요청 중...');

      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const userInfo = await response.json();
      console.log('사용자 정보:', userInfo);

    } catch (error: any) {
      console.error('사용자 정보 오류:', error);
      Alert.alert('사용자 정보 오류', error?.message || '사용자 정보를 가져올 수 없습니다.');
    }
  };

  const handleGoogleLogin = async () => {

    try {
      await promptAsync();
    } catch (error) {
      console.error('promptAsync 에러:', error);
    }
  };

  const handleAppleLogin = () => {
    console.log('애플 로그인 시작');
    // TODO: 애플 로그인 구현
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