import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import {
  isValidImageUrl,
  pickImageFromGallery,
  takePhotoWithCamera,
} from '@/utils/imageHelper';

interface ImageInputProps {
  value?: string;
  onChange: (uri?: string) => void;
  label?: string;
  shape?: 'rounded' | 'circle';
  height?: number;
  allowUrl?: boolean;
}

export function ImageInput({
  value,
  onChange,
  label,
  shape = 'rounded',
  height = 160,
  allowUrl = true,
}: ImageInputProps) {
  const { colors, fonts, radii } = useTheme();
  const { t } = useI18n();
  const [showUrl, setShowUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState(value && value.startsWith('http') ? value : '');
  const [notice, setNotice] = useState('');

  const handleCamera = async () => {
    setNotice('');
    const res = await takePhotoWithCamera();
    if (res.ok) {
      onChange(res.uri);
      setShowUrl(false);
    } else if (res.reason === 'permission') {
      setNotice(t.imageInput.permissionDenied);
    }
  };

  const handleGallery = async () => {
    setNotice('');
    const res = await pickImageFromGallery();
    if (res.ok) {
      onChange(res.uri);
      setShowUrl(false);
    } else if (res.reason === 'permission') {
      setNotice(t.imageInput.permissionDenied);
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      onChange(undefined);
      setShowUrl(false);
      return;
    }
    if (isValidImageUrl(trimmed)) {
      setNotice('');
      onChange(trimmed);
      setShowUrl(false);
    } else {
      setNotice('URL phải bắt đầu bằng https:// hoặc http://');
    }
  };

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
          {label}
        </Text>
      ) : null}

      {value ? (
        <View style={[styles.previewWrap, shape === 'circle' && styles.circleWrap]}>
          <Image
            source={{ uri: value }}
            style={[
              shape === 'circle'
                ? styles.circlePreview
                : [styles.rectPreview, { height, borderRadius: radii.md }],
              { borderColor: colors.border },
            ]}
            resizeMode="cover"
          />
          <Pressable
            onPress={() => {
              onChange(undefined);
              setUrlDraft('');
            }}
            style={[styles.removeBadge, { backgroundColor: colors.danger }]}
          >
            <Ionicons name="close" size={14} color={colors.white} />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.buttonsRow}>
        <Pressable
          onPress={handleCamera}
          style={({ pressed }) => [
            styles.actionBtn,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.border,
              borderRadius: radii.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Ionicons name="camera-outline" size={16} color={colors.primaryDark} />
          <Text
            style={[styles.actionText, { color: colors.primaryDark, fontFamily: fonts.semibold }]}
          >
            {t.imageInput.camera}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleGallery}
          style={({ pressed }) => [
            styles.actionBtn,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.border,
              borderRadius: radii.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Ionicons name="images-outline" size={16} color={colors.primaryDark} />
          <Text
            style={[styles.actionText, { color: colors.primaryDark, fontFamily: fonts.semibold }]}
          >
            {t.imageInput.gallery}
          </Text>
        </Pressable>

        {allowUrl ? (
          <Pressable
            onPress={() => setShowUrl((v) => !v)}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: showUrl ? colors.primary : colors.primarySoft,
                borderColor: showUrl ? colors.primary : colors.border,
                borderRadius: radii.md,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name="link-outline"
              size={16}
              color={showUrl ? colors.white : colors.primaryDark}
            />
            <Text
              style={[
                styles.actionText,
                {
                  color: showUrl ? colors.white : colors.primaryDark,
                  fontFamily: fonts.semibold,
                },
              ]}
            >
              {t.imageInput.url}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {allowUrl && showUrl ? (
        <View style={styles.urlRow}>
          <TextInput
            value={urlDraft}
            onChangeText={setUrlDraft}
            placeholder={t.imageInput.urlPlaceholder}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.urlInput,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.border,
                borderRadius: radii.md,
                color: colors.text,
                fontFamily: fonts.medium,
              },
            ]}
          />
          <Pressable
            onPress={handleApplyUrl}
            style={[
              styles.applyBtn,
              { backgroundColor: colors.primary, borderRadius: radii.md },
            ]}
          >
            <Ionicons name="checkmark" size={18} color={colors.white} />
          </Pressable>
        </View>
      ) : null}

      {notice ? (
        <Text style={[styles.notice, { color: colors.danger, fontFamily: fonts.medium }]}>
          {notice}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    fontSize: 13,
    marginBottom: 6,
  },
  previewWrap: {
    position: 'relative',
    marginBottom: 10,
  },
  circleWrap: {
    alignSelf: 'center',
  },
  rectPreview: {
    width: '100%',
    borderWidth: 1,
  },
  circlePreview: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
  },
  removeBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionBtn: {
    flex: 1,
    minWidth: 90,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderWidth: 1,
  },
  actionText: {
    fontSize: 12,
  },
  urlRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  urlInput: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  applyBtn: {
    width: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    fontSize: 12,
    marginTop: 6,
  },
});
