import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Dimensions,
  Image,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import CustomButton from '../components/CustomButton';
import { bottleApi } from '../api/bottleApi';

const { width, height } = Dimensions.get('window');

type WriteLetterScreenNavigationProp = StackNavigationProp<RootStackParamList, 'WriteLetter'>;

const WriteLetterScreen = () => {
  const navigation = useNavigation<WriteLetterScreenNavigationProp>();
  const [letterContent, setLetterContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSendLetter = () => {
    if (letterContent.trim().length === 0) {
      Alert.alert('알림', '편지 내용을 입력해주세요.');
      return;
    }

    if (isLoading) {
      return;
    }

    Alert.alert(
      '편지 보내기',
      '편지를 바다에 띄우시겠습니까?',
      [
        {
          text: '취소',
          style: 'cancel',
        },
        {
          text: '보내기',
          onPress: async () => {
            try {
              setIsLoading(true);
              await bottleApi.sendFirstBottle(letterContent.trim());

              Alert.alert(
                '전송 완료',
                '편지가 바다에 떠났습니다. 누군가가 발견해주길 기다려보세요!',
                [
                  {
                    text: '확인',
                    onPress: () => navigation.goBack(),
                  },
                ]
              );
            } catch (error) {
              console.error('편지 전송 실패:', error);
              Alert.alert(
                '전송 실패',
                '편지 전송 중 오류가 발생했습니다. 다시 시도해주세요.'
              );
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/images/beach.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView contentContainerStyle={styles.scrollContainer}>
            {/* 헤더 */}
            <View style={styles.header}>
              <TouchableOpacity
                onPress={handleBack}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                activeOpacity={0.6}
                style={styles.backButton}
              >
                <Text style={styles.backIcon}>{'←'}</Text>
              </TouchableOpacity>

              <Text style={styles.headerTitle}>편지 쓰기</Text>

              <View style={styles.headerSpacer} />
            </View>

            {/* 편지 작성 영역 */}
            <View style={styles.letterContainer}>
              <View style={styles.letterPaper}>
                <Text style={styles.letterLabel}>누군가에게 보내고 싶은 이야기를 적어보세요</Text>

                <TextInput
                  style={styles.textInput}
                  multiline
                  placeholder="여기에 편지를 작성해주세요..."
                  placeholderTextColor="rgba(47, 125, 138, 0.5)"
                  value={letterContent}
                  onChangeText={setLetterContent}
                  textAlignVertical="top"
                  maxLength={500}
                />

                <Text style={styles.characterCount}>
                  {letterContent.length}/500
                </Text>
              </View>
            </View>

            {/* 전송 버튼 */}
            <View style={styles.buttonContainer}>
              <CustomButton
                title={isLoading ? "전송 중..." : "바다에 띄우기"}
                onPress={handleSendLetter}
                style={styles.sendButton}
                disabled={isLoading}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
    opacity: 0.8,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    marginTop: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: '#ffffff',
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerSpacer: {
    width: 44,
  },
  letterContainer: {
    flex: 1,
    marginTop: 20,
    marginBottom: 20,
  },
  letterPaper: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    minHeight: height * 0.5,
  },
  letterLabel: {
    fontSize: 16,
    color: '#2E7D8A',
    marginBottom: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#2E7D8A',
    lineHeight: 24,
    textAlignVertical: 'top',
  },
  characterCount: {
    fontSize: 12,
    color: 'rgba(47, 125, 138, 0.6)',
    textAlign: 'right',
    marginTop: 8,
  },
  buttonContainer: {
    paddingBottom: 20,
    alignItems: 'center',
  },
  sendButton: {
    paddingHorizontal: 40,
    paddingVertical: 16,
  },
});

export default WriteLetterScreen;