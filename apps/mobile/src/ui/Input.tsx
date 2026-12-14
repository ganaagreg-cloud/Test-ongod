import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import {
  layout,
  motion,
  nativeTextStyle,
  radius,
  spacing,
  withAlpha,
  type ThemeColors,
} from '@ongod/tokens';
import { mn } from '../i18n/mn';
import { Icon } from './Icon';
import { useSurface, useThemedStyles } from './surface';
import { PressableScale } from './usePressScale';

export interface InputProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  label: string;
  /** Shown below the field in the danger color; also marks the field invalid. */
  error?: string | undefined;
  hint?: string | undefined;
}

/**
 * Labelled text field. A password field (`secureTextEntry`) gets an eye button on the right that
 * shows or hides what was typed; it always starts hidden (ADR-0111).
 */
export function Input({
  label,
  error,
  hint,
  editable = true,
  secureTextEntry,
  onFocus,
  onBlur,
  ...rest
}: InputProps) {
  const { colors } = useSurface();
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const message = error ?? hint;
  const isPassword = secureTextEntry === true;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={message}
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.focusRing}
          editable={editable}
          secureTextEntry={isPassword && !revealed}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            isPassword && styles.withToggle,
            focused && styles.focused,
            focused && { boxShadow: `0px 0px 0px 4px ${withAlpha(colors.focusRing, 0.14)}` },
            error ? styles.invalid : null,
            !editable && styles.disabled,
          ]}
          {...rest}
        />
        {isPassword ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={revealed ? mn.common.hidePassword : mn.common.showPassword}
            disabled={!editable}
            onPress={() => setRevealed((value) => !value)}
            scale={motion.pressScaleRound}
            style={styles.toggle}
          >
            <Icon name={revealed ? 'eyeOff' : 'eye'} size="small" color={colors.textSecondary} />
          </PressableScale>
        ) : null}
      </View>
      {message ? (
        <Text
          style={[styles.message, error ? styles.error : null]}
          accessibilityLiveRegion="polite"
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    field: { gap: spacing.xs },
    label: { color: c.textSecondary, ...nativeTextStyle('small') },
    input: {
      minHeight: layout.inputHeight,
      paddingHorizontal: spacing.md,
      borderRadius: radius.cardLarge,
      borderWidth: layout.borderWidth,
      borderColor: c.hairlineStrong,
      backgroundColor: c.surface,
      color: c.textPrimary,
      ...nativeTextStyle('body'),
    },
    /** Room on the right so typed text never runs under the eye button. */
    withToggle: { paddingRight: layout.touchTarget },
    toggle: {
      position: 'absolute',
      right: 0,
      top: 0,
      bottom: 0,
      width: layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    focused: { borderColor: c.focusRing },
    invalid: { borderColor: c.danger },
    disabled: { opacity: 0.5 },
    message: { color: c.textSecondary, ...nativeTextStyle('caption') },
    error: { color: c.danger },
  });
