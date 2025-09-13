import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Text,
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
import { UserStorage } from '../utils/userStorage';
import DetailHeader from '../components/bottle/DetailHeader';
import LetterCard, { LetterItem } from '../components/bottle/LetterCard';
import ReplyComposer from '../components/bottle/ReplyComposer';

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
  // 답장 직후 재조회 시 NotFound 알림 억제용
  const suppressNotFoundAlertRef = useRef(false);

  const inputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView | null>(null);
  const markedLettersRef = useRef<Set<number>>(new Set());

  const [fontsLoaded] = useFonts({
    handleWriteFont: require('../../assets/fonts/나눔손글씨_강부장님체.ttf'),
  });
  // removed unused bottleImages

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
        // 답장 이후 목록에서 사라진 경우 팝업 없이 뒤로 이동
        if (!suppressNotFoundAlertRef.current) {
          Alert.alert('알림', '편지가 사라져 확인할 수 없습니다.');
        }
        suppressNotFoundAlertRef.current = false;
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

  // Mark unread letters as read when opening detail
  useEffect(() => {
    const markUnreadLetters = async () => {
      if (!bottle || !currentUserId) return;
      const letters = bottle.letters || [];
      const unreadFromOther = letters.filter((l: any) => {
        if (!l) return false;
        const fromUserId = l.authorUserId ?? l.senderId;
        return !l.isRead && fromUserId !== currentUserId;
      });

      for (const raw of unreadFromOther as any[]) {
        const letterId = raw.id ?? raw.letterId;
        if (!letterId) {
          if (__DEV__) console.warn('읽음 처리할 편지 ID 누락:', raw);
          continue;
        }
        if (markedLettersRef.current.has(letterId)) continue;
        try {
          markedLettersRef.current.add(letterId);
          await bottleApi.markLetterRead(bottle.id, letterId);
          // Optimistically update local state
          setBottle((prev) =>
            prev
              ? {
                  ...prev,
                  letters: prev.letters.map((l: any) =>
                    (l.id ?? l.letterId) === letterId ? { ...l, isRead: true } : l
                  ),
                }
              : prev
          );
        } catch (e) {
          if (__DEV__) {
            console.error('편지 읽음 처리 실패:', e);
          }
        }
      }
    };

    markUnreadLetters();
  }, [bottle, currentUserId]);

  // date utils moved to src/utils/dateFormat
  const sortedLetters = useMemo(() => {
    const letters = bottle?.letters ?? [];
    if (!Array.isArray(letters)) return [] as any[];
    const getTs = (l: any) => {
      const raw = l?.createdAt ?? l?.sentAt ?? l?.created_at ?? l?.timestamp;
      if (raw == null) return 0;
      const t = typeof raw === 'number' ? raw : new Date(raw).getTime();
      return isNaN(t) ? 0 : t;
    };
    return [...letters].sort((a, b) => getTs(a) - getTs(b)); // 오래된 → 최신
  }, [bottle?.letters]);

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

      // 답장 보내기 API 연동
      await bottleApi.sendReply(bottle.id, replyText.trim());

      // 임시로 성공 알림
      Alert.alert('성공', '답장이 전송되었습니다!', [
        {
          text: '확인',
          onPress: () => {
            setReplyText('');
            inputRef.current?.blur();
            // 답장 이후엔 홈으로 복귀 (목록에서 사라질 수 있어 재조회 대신 뒤로가기)
            suppressNotFoundAlertRef.current = true;
            navigation.goBack();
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

  if (!fontsLoaded) {
    return null;
  }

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
          <DetailHeader onBack={handleGoBack} />

          <ScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              ref={scrollRef}
              onContentSizeChange={() => {
                // 최신 데이터가 하단에 위치하므로 자동으로 맨 아래로 이동
                scrollRef.current?.scrollToEnd({ animated: false });
              }}
          >
          {/* Letters */}
          <View style={styles.lettersContainer}>
            {sortedLetters && Array.isArray(sortedLetters) && sortedLetters.length > 0 ? (
              sortedLetters.map((letter, index: number) => {
                if (!letter || typeof letter !== 'object') return null;
                const adapted: LetterItem = {
                  id: letter.id,
                  content: letter.content as any,
                  isRead: (letter as any).isRead,
                  createdAt: (letter as any).createdAt ?? (letter as any).sentAt,
                  authorUserId: (letter as any).authorUserId ?? (letter as any).senderId,
                  senderId: (letter as any).senderId,
                };
                const isMine = currentUserId != null && adapted.authorUserId === currentUserId;
                return (
                  <LetterCard
                    key={`letter-${index}-${adapted.id ?? `temp-${index}`}`}
                    letter={adapted}
                    isMine={!!isMine}
                  />
                );
              })
            ) : (
              <View style={styles.noLettersContainer}>
                <Text style={styles.noLettersText}>아직 편지가 없습니다.</Text>
              </View>
            )}
          </View>
          </ScrollView>

          {/* Reply - Letter Compose UI */}
          <View style={styles.replyContainer}>
            <ReplyComposer
              value={replyText}
              onChange={setReplyText}
              onSend={handleSendReply}
              sending={sending}
              inputRef={inputRef}
              maxLength={500}
            />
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
  // header moved to DetailHeader component
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  lettersContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  // letter card styles moved to LetterCard
  noLettersContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  noLettersText: {
    fontSize: 18,
    color: '#FFFFFF',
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
  // reply input moved to ReplyComposer
});

export default BottleDetailScreen;
