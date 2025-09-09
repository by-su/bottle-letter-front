import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { AppleLoginButton } from '../components/AppleLoginButton';
import { Platform } from 'react-native';

const { width, height } = Dimensions.get('window');

const LoginScreen: React.FC = () => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const handleGoogleLogin = () => {
    console.log('구글 로그인 시작');
    // TODO: 구글 로그인 구현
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