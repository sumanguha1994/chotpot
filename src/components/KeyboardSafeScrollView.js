import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput
} from 'react-native';

const OPEN_PADDING_MIN = 140;
const CLOSED_PADDING = 32;

const KeyboardSafeScrollView = forwardRef(function KeyboardSafeScrollView(
  {
    children,
    contentContainerStyle,
    style,
    inModal = false,
    keyboardShouldPersistTaps = 'handled',
    automaticallyAdjustKeyboardInsets = true,
    ...rest
  },
  forwardedRef
) {
  const scrollRef = useRef(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const assignRef = useCallback(node => {
    scrollRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }, [forwardedRef]);

  const scrollFocusedInputIntoView = useCallback(() => {
    setTimeout(() => {
      const focused = TextInput.State?.currentlyFocusedInput?.();
      const scroll = scrollRef.current;
      if (!focused || !scroll || typeof focused.measureLayout !== 'function') return;
      try {
        focused.measureLayout(
          scroll,
          (x, y, width, height) => {
            const viewportHeight = scroll.layoutMeasurement?.height || 0;
            const targetY = Math.max(0, y - viewportHeight * 0.35 - height / 2);
            if (typeof scroll.scrollTo === 'function') {
              scroll.scrollTo({ y: targetY, animated: true });
            }
          },
          () => {}
        );
      } catch (_) {}
    }, 90);
  }, []);

  useImperativeHandle(forwardedRef, () => ({ onInputFocus: scrollFocusedInputIntoView }), [scrollFocusedInputIntoView]);

  useEffect(() => {
    const onShow = event => {
      setKeyboardHeight(event?.endCoordinates?.height || 250);
      scrollFocusedInputIntoView();
    };
    const onHide = () => setKeyboardHeight(0);
    const showSub = Keyboard.addListener('keyboardDidShow', onShow);
    const hideSub = Keyboard.addListener('keyboardDidHide', onHide);
    return () => {
      if (showSub?.remove) showSub.remove();
      if (hideSub?.remove) hideSub.remove();
    };
  }, [scrollFocusedInputIntoView]);

  const bottomPadding = keyboardHeight > 0
    ? Math.max(OPEN_PADDING_MIN, keyboardHeight + 48)
    : CLOSED_PADDING;

  const scrollView = (
    <ScrollView
      ref={assignRef}
      style={style}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      automaticallyAdjustKeyboardInsets={automaticallyAdjustKeyboardInsets}
      contentContainerStyle={[contentContainerStyle, { paddingBottom: bottomPadding }]}
      {...rest}
    >
      {children}
    </ScrollView>
  );

  if (inModal) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        {scrollView}
      </KeyboardAvoidingView>
    );
  }

  return scrollView;
});

const styles = StyleSheet.create({ flex: { flex: 1 } });

export default KeyboardSafeScrollView;
