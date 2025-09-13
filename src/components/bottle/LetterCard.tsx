import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatDateHeader, formatTime } from '../../utils/dateFormat';

export type LetterItem = {
  id?: number | string;
  content?: string;
  isRead?: boolean;
  createdAt?: any; // keep flexible to match server shape
  sentAt?: any; // alternate field name
  authorUserId?: number;
  senderId?: number;
};

type Props = {
  letter: LetterItem;
  isMine: boolean;
};

const LetterCard: React.FC<Props> = ({ letter, isMine }) => {
  const timeSource = letter.createdAt ?? letter.sentAt;

  return (
    <View style={styles.letterCard}>
      <View style={styles.letterHeader}>
        <Text style={styles.letterAuthor}>{isMine ? '나' : '익명의 편지'}</Text>
        <Text style={styles.letterDate}>{formatDateHeader(timeSource)}</Text>
      </View>

      <View style={styles.letterContent}>
        <Text style={styles.letterText}>{letter.content}</Text>
      </View>

      <View style={styles.letterFooter}>
        <Text style={styles.letterTime}>{formatTime(timeSource)}</Text>
        {!isMine && !letter.isRead && (
          <View style={styles.newLetterBadge}>
            <Text style={styles.newLetterText}>새 편지</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  letterCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    marginBottom: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  letterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  letterAuthor: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C4A3B',
    fontFamily: 'handleWriteFont',
  },
  letterDate: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  letterContent: { marginBottom: 16 },
  letterText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#1F2937',
    fontFamily: 'handleWriteFont',
    textAlign: 'left',
  },
  letterFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  letterTime: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '400',
  },
  newLetterBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  newLetterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
});

export default LetterCard;

