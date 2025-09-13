import React, { useEffect, useRef } from 'react';
import {
  Dimensions,
  Image,
  StyleSheet,
  View,
  Animated,
  Text,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import CustomButton from '../components/CustomButton';
import {useFonts} from "expo-font";

const { width, height } = Dimensions.get('window');

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

const HomeScreen = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();

  const [fontsLoaded] = useFonts({
    handleWriteFont: require('../../assets/fonts/나눔손글씨_강부장님체.ttf'),
  });

  const messageCount = 3;

  const messageStatus = [
    { isRead: false },
    { isRead: true },
    { isRead: false },
  ];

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

  const getRandomPosition = () => {
    return {
      bottom: height * (0.22 + Math.random() * 0.58),
      left: width * (0.1 + Math.random() * 0.75),
    };
  };

  // 병 반짝임 애니메이션
  const sparkleAnimation = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const sparkle = () => {
      Animated.sequence([
        Animated.timing(sparkleAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(sparkleAnimation, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]).start(() => sparkle());
    };
    sparkle();
  }, []);

  const handleSendBottle = () => navigation.navigate('WriteLetter');
  const handleSettings = () => navigation.navigate('Setting');

  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return (
      <View style={styles.container}>
        <Image
            source={require('../../assets/images/beach.jpg')}
            style={styles.beachImage}
            resizeMode="cover"
        />

        {/* 상단 헤더: 중앙 워드마크 + 우측 아이콘 */}
        <SafeAreaView style={styles.headerWrap} edges={['top']}>
          <View style={styles.headerContainer}>
            {/* 중앙 워드마크 */}
            <View style={styles.headerCenter}>
              <Text style={styles.brand}>Bottle Letter</Text>
            </View>

            {/* 우측 설정 아이콘 */}
            <View style={styles.headerRight}>
              <TouchableOpacity
                  onPress={handleSettings}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.6}
                  accessibilityRole="button"
                  accessibilityLabel="설정"
                  style={styles.settingsButton}
              >
                <Text style={styles.settingsIcon}>{'⚙️'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>

        {/* 병들 */}
        {Array.from({ length: messageCount }).map((_, index) => {
          const isRead = messageStatus[index]?.isRead ?? false;
          const sparkleOpacity = sparkleAnimation.interpolate({
            inputRange: [0, 1],
            outputRange: [1.0, 1.0],
          });

          return (
              <View key={index} style={[styles.bottleContainer, getRandomPosition()]}>
                <Animated.Image
                    source={bottleImages[index % bottleImages.length]}
                    style={[
                      styles.bottle,
                      {
                        opacity: isRead ? 0.5 : sparkleOpacity,
                        transform: isRead
                            ? []
                            : [
                              {
                                scale: sparkleAnimation.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [1, 1.05],
                                }),
                              },
                            ],
                      },
                    ]}
                />
              </View>
          );
        })}

        {/* 하단 메인 CTA */}
        <CustomButton
            title="편지 보내기"
            onPress={handleSendBottle}
            style={{ position: 'absolute', bottom: 50, alignSelf: 'center' }}
        />
      </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  beachImage: { width, height, opacity: 0.86 },

  headerWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 10,
    marginTop: 6,
  },
  headerContainer: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    paddingRight: 8,
    justifyContent: 'center',
  },
  brand: {
    fontSize: 35,
    fontFamily: 'handleWriteFont',
    letterSpacing: 0.4,
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  bottleContainer: { position: 'absolute' },
  bottle: { width: 60, height: 80 },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(255, 255, 255, 0.6)',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 10,
  },
  settingsIcon: {
    fontSize: 20,
    textShadowColor: 'rgba(255, 255, 255, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});

export default HomeScreen;
