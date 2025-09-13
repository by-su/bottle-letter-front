import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Text,
  TouchableOpacity,
  Image,
  Dimensions,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import { bottleApi, BottleDetailResponse } from '../api/bottleApi';
import { useTheme } from '../context/ThemeContext';
import { useFonts } from "expo-font";
import { UserStorage, UserInfo } from '../utils/userStorage';

const { width, height } = Dimensions.get('window');

type BottleDetailScreenRouteProp = RouteProp<RootStackParamList, 'BottleDetail'>;
type BottleDetailScreenNavigationProp = StackNavigationProp<RootStackParamList, 'BottleDetail'>;

const BottleDetailScreen = () => {
  const navigation = useNavigation<BottleDetailScreenNavigationProp>();
  const route = useRoute<BottleDetailScreenRouteProp>();
  const { bottleId } = route.params;
  const { theme } = useTheme();

  const [bottle, setBottle] = useState<BottleDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const inputRef = useRef<TextInput>(null);

  const [fontsLoaded] = useFonts({
    handleWriteFont: require('../../assets/fonts/나눔손글씨_강부장님체.ttf'),
  });

  const bottleImages = [
    require('../../assets/images/bottles/bottle1.png'),
    require('../../assets/images/bottles/bottle2.png'),
    require('../../assets/images/bottles/bottle3.png'),
    require('../../assets/images/bottles/bottle4.png'),
    require('../../assets/images/bottles/bottle5.png'),
    require('../../assets/images/bottles/bottle6.png'),
    require('../../assets/images/bottles/bottle7.png'),
    require('../../assets/images/bottles/bottle8.png'),
  ];

  useEffect(() => {
    initializeData();
  }, []);

  const initializeData = async () => {
    try {
      const userInfo = await UserStorage.getUserInfo();
      if (userInfo) {
        setCurrentUserId(userInfo.id);
      }
      await loadBottleDetail();
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
    }
  };

  const loadBottleDetail = async () => {
    try {
      setLoading(true);
      const bottles = await bottleApi.getMyBottles();

      if( __DEV__ ){

        console.log("조회된 편지: ", bottles);
      }
      const currentBottle = bottles.find(b => b.id === bottleId);

      if (currentBottle) {
        if( __DEV__ ){
          console.log("현재 편지 상세: ", currentBottle);
          console.log("편지 letters: ", currentBottle.letters);
          if (currentBottle.letters && currentBottle.letters.length > 0) {
            console.log("첫 번째 편지 샘플: ", currentBottle.letters[0]);
            console.log("createdAt 필드: ", currentBottle.letters[0].createdAt);
            console.log("createdAt 타입: ", typeof currentBottle.letters[0].createdAt);
          }
        }
        setBottle(currentBottle);
      } else {
        Alert.alert('오류', '편지를 찾을 수 없습니다.');
        navigation.goBack();
      }
    } catch (error) {
      console.error('편지 상세 조회 실패:', error);
      Alert.alert('오류', '편지를 불러올 수 없습니다.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateString: any) => {
    // 디버깅을 위한 로그
    if (__DEV__) {
      console.log('formatTime input:', dateString, 'type:', typeof dateString);
    }

    if (dateString === null || dateString === undefined || dateString === '') {
      return '방금';
    }

    try {
      let date: Date;

      // 다양한 형태의 날짜 데이터 처리
      if (typeof dateString === 'string') {
        // ISO 문자열이나 다른 문자열 형태
        date = new Date(dateString);
      } else if (typeof dateString === 'number') {
        // 타임스탬프 (밀리초 또는 초)
        date = dateString > 1000000000000 ? new Date(dateString) : new Date(dateString * 1000);
      } else if (dateString instanceof Date) {
        date = dateString;
      } else {
        // 기타 형태는 문자열로 변환해서 시도
        date = new Date(String(dateString));
      }

      if (isNaN(date.getTime())) {
        console.warn('Invalid date after parsing:', dateString);
        return '방금';
      }

      return date.toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch (error) {
      console.error('Error formatting time:', error, dateString);
      return '방금';
    }
  };

  const formatDateHeader = (dateString: any) => {
    if (__DEV__) {
      console.log('formatDateHeader input:', dateString, 'type:', typeof dateString);
    }

    if (dateString === null || dateString === undefined || dateString === '') {
      return '오늘';
    }

    try {
      let date: Date;

      // 다양한 형태의 날짜 데이터 처리
      if (typeof dateString === 'string') {
        date = new Date(dateString);
      } else if (typeof dateString === 'number') {
        date = dateString > 1000000000000 ? new Date(dateString) : new Date(dateString * 1000);
      } else if (dateString instanceof Date) {
        date = dateString;
      } else {
        date = new Date(String(dateString));
      }

      if (isNaN(date.getTime())) {
        console.warn('Invalid date for formatDateHeader:', dateString);
        return '오늘';
      }

      const now = new Date();
      const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

      if (diffInDays === 0) {
        return '오늘';
      } else if (diffInDays === 1) {
        return '어제';
      } else {
        return date.toLocaleDateString('ko-KR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      }
    } catch (error) {
      console.error('Error formatting date header:', error, dateString);
      return '오늘';
    }
  };

  const shouldShowDateHeader = (currentDate: string | number | Date, previousDate?: string | number | Date) => {
    if (!previousDate) return true;
    if (!currentDate) return false;

    try {
      const current = new Date(currentDate);
      const previous = new Date(previousDate);

      if (isNaN(current.getTime()) || isNaN(previous.getTime())) {
        return false;
      }

      return current.toDateString() !== previous.toDateString();
    } catch (error) {
      console.error('Error comparing dates:', error);
      return false;
    }
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) {
      Alert.alert('알림', '답장 내용을 입력해주세요.');
      return;
    }

    if (!bottle) {
      Alert.alert('오류', '편지 정보를 찾을 수 없습니다.');
      return;
    }

    try {
      setSending(true);

      // TODO: 답장 보내기 API 연동
      // await bottleApi.sendReply(bottle.id, replyText);

      // 임시로 성공 알림
      Alert.alert('성공', '답장이 전송되었습니다!', [
        {
          text: '확인',
          onPress: () => {
            setReplyText('');
            inputRef.current?.blur();
            // 새로운 메시지를 추가하거나 화면을 새로고침
            loadBottleDetail();
          }
        }
      ]);
    } catch (error) {
      console.error('답장 전송 실패:', error);
      Alert.alert('오류', '답장 전송에 실패했습니다.');
    } finally {
      setSending(false);
    }
  };

  if (loading || !bottle) {
    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: theme.colors.text }]}>
              편지를 불러오는 중...
            </Text>
          </View>
        </View>
    );
  }

  return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Image
            source={require('../../assets/images/beach.jpg')}
            style={styles.beachImage}
            resizeMode="cover"
        />

        <SafeAreaView style={styles.overlay}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
                onPress={handleGoBack}
                style={styles.backButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.backButtonText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>편지 대화</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
          >
          {/* Messages */}
          <View style={styles.messagesContainer}>
            {bottle.letters && Array.isArray(bottle.letters) && bottle.letters.length > 0 ? (
              bottle.letters.map((letter, index) => {
                // 안전 검사
                if (!letter || typeof letter !== 'object') {
                  console.warn('Invalid letter object at index:', index, letter);
                  return null;
                }

                const isMyMessage = currentUserId && letter.authorUserId === currentUserId;
                const previousLetter = index > 0 ? bottle.letters[index - 1] : undefined;
                const showDateHeader = letter.createdAt && shouldShowDateHeader(letter.createdAt, previousLetter?.createdAt);

                return (
                  <React.Fragment key={`letter-${index}-${letter.id || `temp-${index}`}`}>
                    {/* Date Header */}
                    {showDateHeader && (
                        <View style={styles.dateHeaderContainer}>
                          <View style={styles.dateHeaderBubble}>
                            <Text style={styles.dateHeaderText}>
                              {formatDateHeader(letter.createdAt)}
                            </Text>
                          </View>
                        </View>
                    )}

                    {/* Message Bubble */}
                    <View style={[styles.messageRow, isMyMessage ? styles.myMessageRow : styles.otherMessageRow]}>
                      {/* Message Bubble */}
                      <View
                          style={[
                            styles.messageBubble,
                            isMyMessage ? styles.myMessageBubble : styles.otherMessageBubble,
                          ]}
                      >
                        <Text style={[
                          styles.messageText,
                          { color: isMyMessage ? '#5D4E37' : '#2C4A3B' }
                        ]}>
                          {letter.content}
                        </Text>
                      </View>

                      {/* Message Time and Unread Count */}
                      <View style={[styles.messageInfoContainer, isMyMessage ? styles.myMessageInfoContainer : styles.otherMessageInfoContainer]}>
                        {/* Unread Count (only for my messages) */}
                        {isMyMessage && !letter.isRead && (
                            <Text style={styles.unreadCount}>99</Text>
                        )}

                        {/* Message Time */}
                        <Text style={styles.messageTime}>
                          {formatTime(letter.createdAt)}
                        </Text>
                      </View>
                    </View>
                  </React.Fragment>
                );
              })
            ) : (
              <View style={styles.noMessagesContainer}>
                <Text style={[styles.noMessagesText, { color: '#FFFFFF' }]}>
                  편지가 없습니다.
                </Text>
              </View>
            )}
          </View>
          </ScrollView>

          {/* Reply Input */}
          <View style={styles.replyContainer}>
            <View style={styles.replyInputContainer}>
              <TextInput
                ref={inputRef}
                style={styles.replyInput}
                value={replyText}
                onChangeText={setReplyText}
                placeholder="답장을 입력하세요..."
                placeholderTextColor="rgba(255, 255, 255, 0.6)"
                multiline
                maxLength={500}
                editable={!sending}
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  (!replyText.trim() || sending) && styles.sendButtonDisabled
                ]}
                onPress={handleSendReply}
                disabled={!replyText.trim() || sending}
              >
                <Text style={[
                  styles.sendButtonText,
                  (!replyText.trim() || sending) && styles.sendButtonTextDisabled
                ]}>
                  {sending ? '전송중...' : '전송'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  beachImage: {
    width,
    height,
    opacity: 0.7,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'handleWriteFont',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
  },
  backButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    fontFamily: 'handleWriteFont',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  messagesContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  dateHeaderContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  dateHeaderBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  dateHeaderText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '800',
    fontFamily: 'handleWriteFont',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  myMessageRow: {
    justifyContent: 'flex-end',
  },
  otherMessageRow: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    maxWidth: width * 0.65,
    minWidth: 60,
  },
  myMessageBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    marginRight: 8,
    borderBottomRightRadius: 6,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  otherMessageBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    marginLeft: 8,
    borderBottomLeftRadius: 6,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400',
    fontFamily: 'handleWriteFont',
    color: '#2C2C2E',
  },
  messageInfoContainer: {
    justifyContent: 'flex-end',
    alignItems: 'center',
    minHeight: 20,
  },
  myMessageInfoContainer: {
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  otherMessageInfoContainer: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  messageTime: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  unreadCount: {
    fontSize: 10,
    color: '#FFD700',
    fontWeight: '600',
    marginBottom: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  noMessagesContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  noMessagesText: {
    fontSize: 16,
    fontFamily: 'handleWriteFont',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  replyContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 24,
  },
  replyInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  replyInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'handleWriteFont',
    maxHeight: 100,
    minHeight: 40,
    textAlignVertical: 'top',
    paddingVertical: 8,
  },
  sendButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  sendButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'handleWriteFont',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sendButtonTextDisabled: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
});

export default BottleDetailScreen;