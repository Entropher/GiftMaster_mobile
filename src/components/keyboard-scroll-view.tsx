import { useHeaderHeight } from 'expo-router/react-navigation';
import { KeyboardAvoidingView, Platform, ScrollView, type ScrollViewProps } from 'react-native';

// A ScrollView for forms that keeps the focused input visible above the keyboard.
// Android is edge-to-edge, so the window no longer shrinks for the keyboard: pad the view instead.
// On iOS the ScrollView makes room itself (automaticallyAdjustKeyboardInsets) and scrolls to the focused input.
export function KeyboardScrollView(props: ScrollViewProps) {
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'android' ? 'padding' : undefined}
      keyboardVerticalOffset={headerHeight}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets {...props} />
    </KeyboardAvoidingView>
  );
}
