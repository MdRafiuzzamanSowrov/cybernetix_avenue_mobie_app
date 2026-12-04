import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/auth';
import { C, MONO, Mode, applyTheme } from './src/theme';
import { ACADEMY_NAV, MORE_NAV, NavCtx, Page, SERVICE_NAV, pageMode } from './src/nav';
import { AboutScreen, ClientsScreen, ContactScreen, GalleryScreen, HomeScreen, PartnersScreen, ServicesScreen } from './src/screens/ServiceScreens';
import { AchievementsScreen, AcademyHomeScreen, CoursesScreen, LabsScreen, LeaderboardScreen, PeopleScreen } from './src/screens/AcademyScreens';
import { BlogScreen, PricingScreen, ToolsScreen } from './src/screens/ExtraScreens';
import VerifyScreen from './src/screens/VerifyScreen';
import AccountScreen from './src/screens/AccountScreen';
import AdminScreen from './src/screens/AdminScreen';

function render(page: Page) {
  switch (page) {
    case 'home': return <HomeScreen />;
    case 'about': return <AboutScreen />;
    case 'services': return <ServicesScreen />;
    case 'clients': return <ClientsScreen />;
    case 'partners': return <PartnersScreen />;
    case 'gallery': return <GalleryScreen />;
    case 'contact': return <ContactScreen />;
    case 'academy': return <AcademyHomeScreen />;
    case 'courses': return <CoursesScreen />;
    case 'instructors': return <PeopleScreen entityKey="instructors" eyebrow="$ whoami --instructors" title="Instructors" sub="Working practitioners and researchers who author our courses, labs and CTF challenges." />;
    case 'labs': return <LabsScreen />;
    case 'leaderboard': return <LeaderboardScreen />;
    case 'achievements': return <AchievementsScreen />;
    case 'verify': return <VerifyScreen />;
    case 'pricing': return <PricingScreen />;
    case 'tools': return <ToolsScreen />;
    case 'team': return <PeopleScreen entityKey="team" eyebrow="$ cat /team/roster.json" title="Our team" sub="The people behind every course, lab, and tool on the platform." />;
    case 'blog': return <BlogScreen />;
    case 'account': return <AccountScreen />;
    case 'admin': return <AdminScreen />;
  }
}

function Shell() {
  const { user, ready, error } = useAuth();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState<Page>('home');
  const [mode, setMode] = useState<Mode>('service');
  const [menu, setMenu] = useState(false);
  applyTheme(mode);

  const go = (p: Page) => {
    const m = pageMode(p);
    if (m) setMode(m);
    setPage(p);
    setMenu(false);
  };

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}><Text style={{ color: C.primary, fontFamily: MONO }}>{error ? 'DB error: ' + error : '$ opening local database...'}</Text></View>;
  }

  const bottom: { key: Page; label: string }[] = mode === 'service'
    ? [{ key: 'home', label: 'Home' }, { key: 'services', label: 'Services' }, { key: 'contact', label: 'Contact' }]
    : [{ key: 'academy', label: 'Home' }, { key: 'courses', label: 'Courses' }, { key: 'labs', label: 'Labs' }];
  bottom.push({ key: 'account', label: user ? 'Me' : 'Sign in' });

  const modeBtn = (m: Mode, label: string, target: Page) => (
    <Pressable onPress={() => go(target)} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: mode === m ? C.primary + '33' : 'transparent' }}>
      <Text style={{ fontFamily: MONO, fontSize: 12, color: mode === m ? C.primary : C.muted, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );

  const MenuGroup = ({ title, items }: { title: string; items: { key: Page; label: string }[] }) => (
    <View style={{ marginBottom: 18 }}>
      <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginBottom: 8 }}>{title}</Text>
      {items.map((i) => (
        <Pressable key={i.key} onPress={() => go(i.key)} style={{ paddingVertical: 11 }}>
          <Text style={{ color: page === i.key ? C.primary : C.text, fontSize: 16, fontWeight: page === i.key ? '700' : '400' }}>{i.label}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <NavCtx.Provider value={{ page, go }}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
        <StatusBar style={mode === 'academy' ? 'dark' : 'light'} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border }}>
          <Text style={{ color: C.text, fontFamily: MONO, fontWeight: '700' }}>Cybernetix<Text style={{ color: C.primary }}>_{mode === 'academy' ? 'Academy' : 'Avenue'}</Text></Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 8, padding: 2 }}>
            {modeBtn('service', 'Service', 'home')}
            {modeBtn('academy', 'Academy', 'academy')}
          </View>
        </View>
        <ScrollView key={page} contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          {render(page)}
        </ScrollView>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.card, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 8) }}>
          {bottom.map((t) => (
            <Pressable key={t.key} onPress={() => go(t.key)} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
              <Text style={{ fontFamily: MONO, fontSize: 12, color: page === t.key ? C.primary : C.muted, fontWeight: page === t.key ? '700' : '400' }}>{t.label}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => setMenu(true)} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
            <Text style={{ fontFamily: MONO, fontSize: 12, color: C.muted }}>Menu</Text>
          </Pressable>
        </View>

        <Modal visible={menu} animationType="slide" onRequestClose={() => setMenu(false)}>
          <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 }}>
              <Text style={{ color: C.text, fontSize: 22, fontWeight: '800' }}>Menu</Text>
              <Pressable onPress={() => setMenu(false)}><Text style={{ color: C.primary, fontFamily: MONO, fontWeight: '700' }}>Close</Text></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
              {user?.role === 'admin' && <MenuGroup title="Admin" items={[{ key: 'admin', label: 'Admin panel' }]} />}
              <MenuGroup title="Service site" items={SERVICE_NAV} />
              <MenuGroup title="Academy" items={ACADEMY_NAV} />
              <MenuGroup title="More" items={[...MORE_NAV, { key: 'account', label: user ? 'My dashboard' : 'Sign in / Register' }]} />
            </ScrollView>
          </View>
        </Modal>
      </View>
    </NavCtx.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
