import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/ui';
import { fonts, usePalette } from '@/theme';

const tabs: Array<[name: string, title: string, icon: IconName]> = [
  ['index', 'Trang chủ', 'home'], ['explore', 'Khám phá', 'compass'], ['library', 'Tủ sách', 'book'], ['community', 'Diễn đàn', 'forum'], ['profile', 'Cá nhân', 'user'],
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const bottom = Math.max(insets.bottom, 8);
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarHideOnKeyboard: true,
    tabBarActiveTintColor: palette.accent,
    tabBarInactiveTintColor: palette.muted,
    tabBarStyle: { height: 60 + bottom, paddingBottom: bottom, paddingTop: 6, backgroundColor: palette.background, borderTopColor: palette.border },
    tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 11, lineHeight: 16 },
  }}>
    {tabs.map(([name, title, icon]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, focused }) => <Icon name={icon} size={21} color={color} filled={focused && icon !== 'compass'} /> }} />)}
  </Tabs>;
}
