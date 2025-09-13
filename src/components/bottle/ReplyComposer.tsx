import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

type Props = {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  sending?: boolean;
  inputRef?: React.Ref<TextInput>;
  maxLength?: number;
};

const ReplyComposer: React.FC<Props> = ({
  value,
  onChange,
  onSend,
  sending = false,
  inputRef,
  maxLength = 500,
}) => {
  return (
    <View style={styles.letterPaper}>
      <Text style={styles.letterComposeHeader}>To: 익명의 친구에게</Text>
      <TextInput
        ref={inputRef}
        style={styles.letterInput}
        value={value}
        onChangeText={onChange}
        placeholder="바다를 건너갈 편지를 적어보세요..."
        placeholderTextColor="#b7b0a6"
        multiline
        maxLength={maxLength}
        editable={!sending}
        textAlignVertical="top"
      />
      <View style={styles.letterFooterRow}>
        <Text style={styles.charCount}>{value.length}/{maxLength}</Text>
        <TouchableOpacity
          style={[styles.sealButton, (!value.trim() || sending) && styles.sealButtonDisabled]}
          onPress={onSend}
          disabled={!value.trim() || sending}
        >
          <Text style={styles.sealButtonText}>{sending ? '보내는 중' : '전송'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  letterPaper: {
    backgroundColor: '#FFFBF2',
    borderRadius: 16,
    padding: 16,
    paddingTop: 14,
    paddingBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  letterComposeHeader: {
    fontSize: 12,
    color: '#8A7F73',
    marginLeft: 2,
    marginBottom: 8,
    fontFamily: 'handleWriteFont',
  },
  letterInput: {
    minHeight: 120,
    maxHeight: 200,
    color: '#3B3B3B',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: 'handleWriteFont',
    paddingLeft: 2,
    paddingRight: 8,
    paddingTop: 2,
    paddingBottom: 2,
  },
  letterFooterRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  charCount: {
    fontSize: 12,
    color: '#9A948C',
  },
  sealButton: {
    backgroundColor: '#B91C1C',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.15)',
  },
  sealButtonDisabled: {
    backgroundColor: 'rgba(185, 28, 28, 0.4)',
    borderColor: 'rgba(0,0,0,0.08)',
  },
  sealButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
    fontFamily: 'handleWriteFont',
  },
});

export default ReplyComposer;
