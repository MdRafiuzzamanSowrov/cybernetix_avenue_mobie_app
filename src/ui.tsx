import React, { useState } from 'react';
import { Image, Linking, Pressable, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { C, MONO } from './theme';

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[{ backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 12 }, style]}>{children}</View>
);

export const Btn = ({ label, onPress, variant = 'primary', disabled }: { label: string; onPress: () => void; variant?: 'primary' | 'ghost' | 'danger'; disabled?: boolean }) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [
      { borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' as const },
      variant === 'primary' && { backgroundColor: C.primary },
      variant === 'ghost' && { borderWidth: 1, borderColor: C.border },
      variant === 'danger' && { borderWidth: 1, borderColor: C.danger },
      (pressed || disabled) && { opacity: 0.6 },
    ]}
  >
    <Text style={{ fontFamily: MONO, fontWeight: '700', color: variant === 'primary' ? C.onPrimary : variant === 'danger' ? C.danger : C.text }}>{label}</Text>
  </Pressable>
);

export const Input = ({ label, style, ...p }: TextInputProps & { label: string }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={{ color: C.muted, fontSize: 12, marginBottom: 6, fontFamily: MONO }}>{label}</Text>
    <TextInput
      placeholderTextColor={C.muted}
      autoCapitalize="none"
      autoCorrect={false}
      {...p}
      style={[{ borderWidth: 1, borderColor: C.border, borderRadius: 8, color: C.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 }, p.multiline && { minHeight: 90, textAlignVertical: 'top' }, style]}
    />
  </View>
);

export const Chip = ({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={[{ borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, marginRight: 8, marginBottom: 8 }, active && { borderColor: C.primary, backgroundColor: C.primary + '22' }]}>
    <Text style={{ fontFamily: MONO, fontSize: 12, color: active ? C.primary : C.muted }}>{label}</Text>
  </Pressable>
);

export const Heading = ({ title, sub, eyebrow }: { title: string; sub?: string; eyebrow?: string }) => (
  <View style={{ marginBottom: 16 }}>
    {eyebrow ? <Text style={{ color: C.primary, fontFamily: MONO, fontSize: 12, marginBottom: 6 }}>{eyebrow}</Text> : null}
    <Text style={{ color: C.text, fontSize: 28, fontWeight: '800' }}>{title}</Text>
    {sub ? <Text style={{ color: C.muted, marginTop: 6, lineHeight: 21 }}>{sub}</Text> : null}
  </View>
);

export const SectionTitle = ({ title, sub }: { title: string; sub?: string }) => (
  <View style={{ marginTop: 24, marginBottom: 12 }}>
    <Text style={{ color: C.text, fontSize: 21, fontWeight: '800' }}>{title}</Text>
    {sub ? <Text style={{ color: C.muted, marginTop: 4 }}>{sub}</Text> : null}
  </View>
);

export const Tag = ({ text, color }: { text: string; color?: string }) => {
  const c = color ?? C.muted;
  return (
    <View style={{ borderWidth: 1, borderColor: c, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: c, fontFamily: MONO, fontSize: 11 }}>{text}</Text>
    </View>
  );
};

export const Empty = ({ text }: { text: string }) => (
  <Card><Text style={{ color: C.muted, lineHeight: 20 }}>{text}</Text></Card>
);

export const P = ({ children, style }: { children: React.ReactNode; style?: any }) => (
  <Text style={[{ color: C.muted, lineHeight: 22, marginBottom: 10 }, style]}>{children}</Text>
);

export function Img({ uri, height = 200 }: { uri?: string | null; height?: number }) {
  const [bad, setBad] = useState(false);
  if (!uri || bad) {
    return <View style={{ height, borderRadius: 8, backgroundColor: C.border, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.muted, fontFamily: MONO }}>no image</Text></View>;
  }
  return <Image source={{ uri }} onError={() => setBad(true)} style={{ height, borderRadius: 8, width: '100%', backgroundColor: C.border }} resizeMode="cover" />;
}

export const LinkChip = ({ label, url }: { label: string; url?: string | null }) =>
  url ? <Chip label={label} onPress={() => Linking.openURL(url).catch(() => {})} /> : null;
