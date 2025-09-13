import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import { AuthUtils } from '../utils/authUtils';
import { memberApi } from '../api/memberApi';
import { TokenStorage } from '../utils/tokenStorage';

type SettingScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Setting'>;

const SettingScreen = () => {
  const navigation = useNavigation<SettingScreenNavigationProp>();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const handleCustomerSupport = () => {
    Alert.alert('고객센터', '고객센터로 연결됩니다.', [
      { text: '취소', style: 'cancel' },
      { text: '연결하기', onPress: () => console.log('고객센터 연결') },
    ]);
  };

  const handleLogout = () => {
    Alert.alert(
      '로그아웃',
      '정말 로그아웃하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '로그아웃',
          style: 'destructive',
          onPress: async () => {
            try {
              await AuthUtils.logout();
              navigation.navigate('Login');
            } catch (error) {
              Alert.alert('오류', '로그아웃 중 문제가 발생했습니다.');
              if (__DEV__) {
                console.error('로그아웃 오류:', error);
              }
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      '계정 삭제',
      '계정을 삭제하면 모든 데이터가 영구적으로 삭제됩니다.\n정말 계정을 삭제하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              '최종 확인',
              '이 작업은 되돌릴 수 없습니다.',
              [
                { text: '취소', style: 'cancel' },
                {
                  text: '계정 삭제',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      // 백엔드에서 계정 삭제
                      const accessToken = await TokenStorage.getAccessToken();
                        if (accessToken) {
                            await memberApi.deleteMember(accessToken);
                        }

                        await AuthUtils.deleteAccount();
                      Alert.alert(
                        '계정 삭제 완료',
                        '계정이 성공적으로 삭제되었습니다.',
                        [
                          {
                            text: '확인',
                            onPress: () => navigation.navigate('Login'),
                          },
                        ]
                      );
                    } catch (error) {
                      Alert.alert('오류', '계정 삭제 중 문제가 발생했습니다.');
                      if (__DEV__) {
                        console.error('계정 삭제 오류:', error);
                      }
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const styles = getStyles(isDark);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>설정</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={handleCustomerSupport}
          activeOpacity={0.7}
        >
          <Text style={styles.menuItemText}>고객센터 / 문의하기</Text>
          <Text style={styles.menuItemArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <Text style={styles.menuItemText}>로그아웃</Text>
          <Text style={styles.menuItemArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, styles.dangerMenuItem]}
          onPress={handleDeleteAccount}
          activeOpacity={0.7}
        >
          <Text style={[styles.menuItemText, styles.dangerMenuItemText]}>계정 삭제</Text>
          <Text style={[styles.menuItemArrow, styles.dangerMenuItemText]}>›</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#e0e0e0',
    },
    backButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backButtonText: {
      fontSize: 24,
      color: isDark ? '#ffffff' : '#000000',
      fontWeight: '300',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: isDark ? '#ffffff' : '#000000',
    },
    placeholder: {
      width: 40,
    },
    content: {
      flex: 1,
      paddingTop: 20,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 18,
      backgroundColor: isDark ? '#2a2a2a' : '#ffffff',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#f0f0f0',
    },
    menuItemText: {
      fontSize: 16,
      color: isDark ? '#ffffff' : '#333333',
      fontWeight: '500',
    },
    menuItemArrow: {
      fontSize: 20,
      color: isDark ? '#999' : '#cccccc',
      fontWeight: '300',
    },
    dangerMenuItem: {
      marginTop: 20,
    },
    dangerMenuItemText: {
      color: '#ff4444',
    },
  });

export default SettingScreen;