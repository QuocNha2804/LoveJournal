import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { DiaryNote } from '@/types/journal';
import { getTodayISO } from '@/utils/dateLove';
import { Button } from './ui/Button';
import { DateInput } from './ui/DateInput';
import { ImageInput } from './ui/ImageInput';

const MOODS = ['🥰', '😊', '💖', '🌸', '🍜', '☕', '🎉', '😢', '🌙', '✨'];

interface DiaryNoteModalProps {
  visible: boolean;
  editingNote?: DiaryNote | null;
  onClose: () => void;
}

export function DiaryNoteModal({ visible, editingNote, onClose }: DiaryNoteModalProps) {
  if (!visible) return null;
  return (
    <DiaryNoteModalInner
      key={editingNote ? editingNote.id : 'new'}
      editingNote={editingNote}
      onClose={onClose}
    />
  );
}

function DiaryNoteModalInner({
  editingNote,
  onClose,
}: {
  editingNote?: DiaryNote | null;
  onClose: () => void;
}) {
  const { addNote, updateNote } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { t } = useI18n();

  const [title, setTitle] = useState(editingNote?.title ?? '');
  const [content, setContent] = useState(editingNote?.content ?? '');
  const [date, setDate] = useState(editingNote?.date ?? getTodayISO());
  const [mood, setMood] = useState(editingNote?.mood || '🥰');
  const [image, setImage] = useState<string | undefined>(editingNote?.image);
  const [error, setError] = useState('');

  const handleSave = () => {
    if (!title.trim() && !content.trim()) {
      setError(t.timeline.validationNote);
      return;
    }
    const payload = {
      title: title.trim() || content.trim().slice(0, 40),
      content: content.trim(),
      date: date || getTodayISO(),
      mood,
      image,
    };
    if (editingNote) {
      updateNote(editingNote.id, payload);
    } else {
      addNote(payload);
    }
    onClose();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
      >
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.display }]}>
              {editingNote ? t.timeline.noteFormEdit : t.timeline.noteFormAdd}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close-circle" size={26} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <DateInput label={t.common.date} value={date} onChange={setDate} />

            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.timeline.noteMood}
              </Text>
              <View style={styles.moodRow}>
                {MOODS.map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setMood(m)}
                    style={[
                      styles.moodBtn,
                      {
                        backgroundColor: mood === m ? colors.primarySoft : colors.bgSecondary,
                        borderColor: mood === m ? colors.primary : colors.border,
                        borderRadius: radii.md,
                      },
                    ]}
                  >
                    <Text style={styles.moodEmoji}>{m}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.timeline.noteTitle}
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t.timeline.noteTitlePlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    borderRadius: radii.md,
                    color: colors.text,
                    fontFamily: fonts.medium,
                  },
                ]}
              />
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.timeline.noteContent}
              </Text>
              <TextInput
                value={content}
                onChangeText={setContent}
                placeholder={t.timeline.noteContentPlaceholder}
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    borderRadius: radii.md,
                    color: colors.text,
                    fontFamily: fonts.medium,
                  },
                ]}
              />
            </View>

            <ImageInput label={`${t.common.photo} (${t.common.optional})`} value={image} onChange={setImage} />

            {error ? (
              <Text style={[styles.error, { color: colors.danger, fontFamily: fonts.semibold }]}>
                {error}
              </Text>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Button title={t.common.cancel} variant="secondary" onPress={onClose} style={styles.btn} />
            <Button title={t.common.save} icon="heart" onPress={handleSave} style={styles.btn} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 28,
  },
  body: {
    padding: 20,
    gap: 14,
  },
  label: {
    fontSize: 13,
    marginBottom: 6,
  },
  moodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  moodBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  moodEmoji: {
    fontSize: 20,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    minHeight: 100,
  },
  error: {
    fontSize: 13,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
  },
  btn: {
    flex: 1,
  },
});
