import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Logo } from '@/components/brand';
import { Text } from '@/components/text';
import { Card, Input } from '@/components/ui';
import { useTheme } from '@/theme/theme-provider';

// Centered card used by the Sign In / Create Account screens.
export function AuthCard({
  title,
  description,
  header,
  children,
}: {
  title: string;
  description: ReactNode;
  header?: ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <View style={styles.header}>
            {header ?? <Logo />}
            <Text style={styles.title}>{title}</Text>
            <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: 'center' }}>{description}</Text>
          </View>
          {children}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function ErrorBox({ children, testID }: { children: ReactNode; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.errorBox} testID={testID} accessibilityRole="alert">
      {typeof children === 'string' ? (
        <Text style={{ color: colors.destructive, fontSize: 14 }}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );
}

export function PasswordInput({
  value,
  onChangeText,
  placeholder,
  newPassword,
  onSubmitEditing,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  newPassword?: boolean;
  onSubmitEditing?: () => void;
}) {
  const { colors } = useTheme();
  const [show, setShow] = useState(false);
  return (
    <View>
      <Input
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={newPassword ? 'new-password' : 'current-password'}
        textContentType={newPassword ? 'newPassword' : 'password'}
        onSubmitEditing={onSubmitEditing}
        style={{ paddingRight: 56 }}
        testID="input-password"
      />
      <Pressable
        onPress={() => setShow((v) => !v)}
        style={styles.toggle}
        hitSlop={8}
        accessibilityRole="button"
        testID="button-toggle-password">
        <Text style={{ fontSize: 12, color: colors.mutedForeground }}>{show ? 'Hide' : 'Show'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 16, paddingVertical: 32 },
  card: {
    padding: 24,
    gap: 16,
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  header: { alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: '600', marginTop: 4 },
  errorBox: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  toggle: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' },
});
