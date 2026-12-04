import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { C, MONO } from '../theme';
import { Btn, Card, Heading, Input, P, Tag } from '../ui';
import { useAuth } from '../auth';
import { useAsync } from '../hooks';
import { useNav } from '../nav';
import { Row, changePassword, myCourses, userStats } from '../db';

export default function AccountScreen() {
  const { user, login, register, signOut } = useAuth();
  const { go } = useNav();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [stats] = useAsync(() => (user ? userStats(user.id) : Promise.resolve(null)), [user?.id], null as Awaited<ReturnType<typeof userStats>> | null);
  const [courses] = useAsync(() => (user ? myCourses(user.id) : Promise.resolve([])), [user?.id], [] as Row[]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); } catch (e) { Alert.alert('Something went wrong', (e as Error).message); }
    setBusy(false);
  };

  if (user) {
    return (
      <View>
        <Heading eyebrow="$ whoami" title={user.name} sub={user.email} />
        <View style={{ flexDirection: 'row', marginBottom: 12 }}><Tag text={user.role} color={user.role === 'admin' ? C.warn : C.primary} /></View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[['Points', stats?.points ?? 0], ['Flags', stats?.solves ?? 0], ['Submissions', stats?.recent.length ?? 0]].map(([l, v]) => (
            <Card key={String(l)} style={{ flex: 1, alignItems: 'center', padding: 12 }}>
              <Text style={{ color: C.primary, fontSize: 24, fontWeight: '800', fontFamily: MONO }}>{v}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{l}</Text>
            </Card>
          ))}
        </View>
        {user.role === 'admin' && <View style={{ marginBottom: 12 }}><Btn label="Open admin panel" onPress={() => go('admin')} /></View>}

        <Text style={{ color: C.text, fontSize: 19, fontWeight: '800', marginVertical: 10 }}>My courses</Text>
        {courses.length === 0 ? <Card><P style={{ marginBottom: 0 }}>You are not enrolled in any course yet. Open Courses to enroll, all are free.</P></Card> :
          courses.map((c) => (
            <Card key={c.id}>
              <Text style={{ color: C.text, fontWeight: '700' }}>{c.title}</Text>
              <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginTop: 4 }}>{c.lessons} lessons, {c.hours}h, {c.level}</Text>
            </Card>
          ))}

        <Text style={{ color: C.text, fontSize: 19, fontWeight: '800', marginVertical: 10 }}>Recent submissions</Text>
        {!stats || stats.recent.length === 0 ? <Card><P style={{ marginBottom: 0 }}>No submissions yet. Head to CTF labs.</P></Card> :
          stats.recent.map((s) => (
            <Card key={s.id} style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontWeight: '600' }}>{s.title ?? s.slug}</Text>
                <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 11 }}>{new Date(s.created_at).toLocaleString()}</Text>
              </View>
              <Text style={{ color: s.is_correct ? C.primary : C.danger, fontFamily: MONO }}>{s.is_correct ? `+${s.points} pts` : 'incorrect'}</Text>
            </Card>
          ))}

        <Card style={{ marginTop: 12 }}>
          <Text style={{ color: C.text, fontWeight: '700', marginBottom: 12 }}>Change password</Text>
          <Input label="Current password" secureTextEntry value={oldPw} onChangeText={setOldPw} />
          <Input label="New password (8+ characters)" secureTextEntry value={newPw} onChangeText={setNewPw} />
          <Btn label="Save password" disabled={busy} onPress={() => run(async () => { await changePassword(user, oldPw, newPw); setOldPw(''); setNewPw(''); Alert.alert('Password saved'); })} />
        </Card>
        <Btn variant="ghost" label="Sign out" onPress={signOut} />
      </View>
    );
  }

  return (
    <View>
      <Heading title={mode === 'login' ? 'Operator login' : 'New operator'} sub="Accounts are stored only on this device." />
      {mode === 'register' && <Input label="Full name / handle" autoCapitalize="words" value={name} onChangeText={setName} />}
      <Input label="Email" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Input label="Password" secureTextEntry value={pw} onChangeText={setPw} />
      <Btn label={mode === 'login' ? 'Sign in' : 'Create account'} disabled={busy} onPress={() => run(() => (mode === 'login' ? login(email, pw) : register(name, email, pw)))} />
      <View style={{ height: 12 }} />
      <Btn variant="ghost" label={mode === 'login' ? 'Need an account? Register' : 'Have an account? Sign in'} onPress={() => setMode(mode === 'login' ? 'register' : 'login')} />
    </View>
  );
}
