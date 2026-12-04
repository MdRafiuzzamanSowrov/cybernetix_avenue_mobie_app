import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, MONO } from '../theme';
import { Btn, Card, Heading } from '../ui';
import { useAuth } from '../auth';
import { ENTITIES } from '../entities';
import { adminStats } from '../db';
import { CertificatesManager, EntityManager, SettingsManager, SubmissionsManager, UsersManager } from './AdminManager';

type Section = { key: string; label: string; group: string };
const SECTIONS: Section[] = [
  { key: 'settings', label: 'Site content (Home, About, Contact text)', group: 'Service site' },
  ...ENTITIES.map((e) => ({ key: e.key, label: e.title, group: e.group })),
  { key: 'certificates', label: 'Certificates', group: 'Academy' },
  { key: 'users', label: 'Users & roles', group: 'Operations' },
  { key: 'submissions', label: 'Flag submissions', group: 'Operations' },
];
const GROUPS = ['Service site', 'Academy', 'Platform', 'Operations'];

export default function AdminScreen() {
  const { user } = useAuth();
  const [view, setView] = useState<string | null>(null);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof adminStats>> | null>(null);
  useEffect(() => { if (user?.role === 'admin' && !view) adminStats(user).then(setStats); }, [user, view]);

  if (!user || user.role !== 'admin') {
    return <Card><Text style={{ color: C.danger }}>Admin access required. Sign in with an admin account.</Text></Card>;
  }

  if (view) {
    const ent = ENTITIES.find((e) => e.key === view);
    return (
      <View>
        <View style={{ marginBottom: 12 }}><Btn variant="ghost" label="< Back to admin" onPress={() => setView(null)} /></View>
        {ent ? <EntityManager entity={ent} actor={user} />
          : view === 'settings' ? <SettingsManager actor={user} />
          : view === 'certificates' ? <CertificatesManager actor={user} />
          : view === 'users' ? <UsersManager actor={user} />
          : <SubmissionsManager actor={user} />}
      </View>
    );
  }

  const tiles: [string, number | undefined][] = [['Users', stats?.users], ['Courses', stats?.courses], ['Challenges', stats?.challenges], ['Certificates', stats?.certificates], ['Submissions', stats?.submissions], ['New requests', stats?.requests]];
  return (
    <View>
      <Heading eyebrow="$ sudo ./admin --console" title="Admin panel" sub="Add and edit the information shown in every section of the app." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
        {tiles.map(([l, n]) => (
          <Card key={l} style={{ width: '31%', padding: 10, alignItems: 'center', marginBottom: 0 }}>
            <Text style={{ color: C.primary, fontSize: 22, fontWeight: '800', fontFamily: MONO }}>{n ?? '-'}</Text>
            <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }}>{l}</Text>
          </Card>
        ))}
      </View>
      {GROUPS.map((g) => (
        <View key={g}>
          <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginTop: 18, marginBottom: 8 }}>{g}</Text>
          {SECTIONS.filter((s) => s.group === g).map((s) => (
            <Pressable key={s.key} onPress={() => setView(s.key)}>
              <Card style={{ padding: 14, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: C.text, fontWeight: '600', flex: 1 }}>{s.label}</Text>
                <Text style={{ color: C.primary, fontFamily: MONO }}>{'>'}</Text>
              </Card>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}
