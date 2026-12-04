import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { C, MONO } from '../theme';
import { Btn, Card, Chip, Empty, Heading, Img, Input, LinkChip, P, Tag } from '../ui';
import { useAsync } from '../hooks';
import { useAuth } from '../auth';
import { useNav } from '../nav';
import { E, TRACKS, defaultSettings } from '../entities';
import { Challenge, LeaderRow, Row, enroll, enrolledIds, getSettings, leaderboard, listChallenges, listRows, solvedSlugs, submitFlag, unenroll, userStats } from '../db';

export function AcademyHomeScreen() {
  const { go } = useNav();
  const s = useAsync(getSettings, [], defaultSettings())[0];
  const cards: [string, string, any][] = [
    ['Courses', 'From fundamentals to red & blue team specializations.', 'courses'],
    ['CTF Labs', 'Solve real-world challenges across web, crypto, forensics and more.', 'labs'],
    ['Leaderboard', 'Compete globally and climb the ranks.', 'leaderboard'],
    ['Instructors', 'Learn from working practitioners and researchers.', 'instructors'],
    ['Verify', 'Verify certificates and credentials issued by Cybernetix.', 'verify'],
    ['Achievements', 'Badges, milestones and CTF accolades.', 'achievements'],
  ];
  return (
    <View>
      <View style={{ alignItems: 'center', paddingVertical: 20 }}>
        <Tag text="Cybernetix_Academy" color={C.primary} />
        <Text style={{ color: C.text, fontSize: 34, fontWeight: '800', textAlign: 'center', marginTop: 18 }}>{s.academy_title}</Text>
        <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 22, marginTop: 12 }}>{s.academy_sub}</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <Btn label="Browse courses" onPress={() => go('courses')} />
          <Btn variant="ghost" label="Try a CTF" onPress={() => go('labs')} />
        </View>
      </View>
      {cards.map(([t, d, p]) => (
        <Pressable2 key={t} onPress={() => go(p)}>
          <Card><Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>{t}</Text><P style={{ marginTop: 4, marginBottom: 0 }}>{d}</P></Card>
        </Pressable2>
      ))}
    </View>
  );
}
const Pressable2 = ({ children, onPress }: { children: React.ReactNode; onPress: () => void }) => <Pressable onPress={onPress}>{children}</Pressable>;

export function CoursesScreen() {
  const { user } = useAuth();
  const { go } = useNav();
  const [track, setTrack] = useState('All');
  const [open, setOpen] = useState<string | null>(null);
  const [courses] = useAsync(() => listRows(E.courses), [], [] as Row[]);
  const [enrolled, reload] = useAsync(() => (user ? enrolledIds(user.id) : Promise.resolve(new Set<string>())), [user?.id], new Set<string>());
  const list = track === 'All' ? courses : courses.filter((c) => c.track === track);

  const toggle = async (c: Row) => {
    if (!user) return Alert.alert('Sign in first', 'Create an account to enroll.', [{ text: 'Go to account', onPress: () => go('account') }, { text: 'Cancel' }]);
    if (enrolled.has(c.id)) await unenroll(user.id, c.id);
    else { await enroll(user.id, c.id); Alert.alert('Enrolled', `You are enrolled in ${c.title}. Find it on your dashboard under Me.`); }
    reload();
  };
  return (
    <View>
      <Heading eyebrow="$ ls -la /courses" title="Courses" sub="Every course is 100% free. Enroll and start learning." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['All', ...TRACKS].map((t) => <Chip key={t} label={t} active={t === track} onPress={() => setTrack(t)} />)}
      </View>
      {list.length === 0 && <Empty text="No courses in this track yet." />}
      {list.map((c) => {
        const mods = String(c.modules || '').split('\n').map((m) => m.trim()).filter(Boolean);
        const isIn = enrolled.has(c.id);
        return (
          <Card key={c.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Tag text={c.track || 'Course'} /><Tag text="Free" color={C.primary} />
            </View>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{c.title}</Text>
            <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginTop: 6 }}>{c.lessons} lessons, {c.hours}h, {c.level}</Text>
            {!!c.description && <P style={{ marginTop: 8, marginBottom: 0 }}>{c.description}</P>}
            {mods.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Btn variant="ghost" label={open === c.id ? 'Hide modules' : `Show ${mods.length} modules`} onPress={() => setOpen(open === c.id ? null : c.id)} />
              </View>
            )}
            {open === c.id && mods.map((m, i) => (
              <Text key={m + i} style={{ color: C.muted, marginTop: 8, lineHeight: 19 }}><Text style={{ color: C.primary, fontFamily: MONO }}>{i + 1}. </Text>{m}</Text>
            ))}
            <View style={{ marginTop: 12 }}><Btn variant={isIn ? 'ghost' : 'primary'} label={isIn ? 'Enrolled (tap to leave)' : 'Enroll'} onPress={() => toggle(c)} /></View>
          </Card>
        );
      })}
    </View>
  );
}

export function PeopleScreen({ entityKey, title, sub, eyebrow }: { entityKey: 'instructors' | 'team'; title: string; sub: string; eyebrow: string }) {
  const [rows] = useAsync(() => listRows(E[entityKey]), [], [] as Row[]);
  return (
    <View>
      <Heading eyebrow={eyebrow} title={title} sub={sub} />
      {rows.length === 0 && <Empty text="Nobody here yet. Admins can add people from the Admin panel." />}
      {rows.map((p) => (
        <Card key={p.id}>
          <Img uri={p.avatar_url} height={240} />
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '800', marginTop: 12 }}>{p.name}</Text>
          {!!p.role && <Text style={{ color: C.primary, fontFamily: MONO, fontSize: 12, marginTop: 4 }}>{p.role}</Text>}
          {!!p.focus && <Text style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>{p.focus}</Text>}
          {!!p.bio && <P style={{ marginTop: 10 }}>{p.bio}</P>}
          <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginBottom: 10 }}>{p.courses_count} courses, {p.labs_count} labs</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <LinkChip label="GitHub" url={p.github} /><LinkChip label="LinkedIn" url={p.linkedin} /><LinkChip label="Website" url={p.website} />
            <LinkChip label="Bugcrowd" url={p.bugcrowd} /><LinkChip label="HackerOne" url={p.hackerone} />
          </View>
        </Card>
      ))}
    </View>
  );
}

export function LabsScreen() {
  const { user } = useAuth();
  const { go } = useNav();
  const [items] = useAsync(listChallenges, [], [] as Challenge[]);
  const [solved, reload] = useAsync(() => (user ? solvedSlugs(user.id) : Promise.resolve(new Set<string>())), [user?.id], new Set<string>());
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [flags, setFlags] = useState<Record<string, string>>({});
  const [hint, setHint] = useState<string | null>(null);
  const cats = useMemo(() => ['all', ...Array.from(new Set(items.map((i) => i.category))).sort()], [items]);
  const filtered = items.filter((i) => (cat === 'all' || i.category === cat) && (!q.trim() || (i.title + i.description + i.category).toLowerCase().includes(q.trim().toLowerCase())));

  const submit = async (c: Challenge) => {
    if (!user) return Alert.alert('Sign in first', 'Create an account to submit flags.', [{ text: 'Go to account', onPress: () => go('account') }, { text: 'Cancel' }]);
    const f = (flags[c.slug] ?? '').trim();
    if (!f) return Alert.alert('Enter a flag', 'Type the flag you found, for example flag{...}');
    const r = await submitFlag(user, c.slug, f);
    if (r.correct && !r.already) Alert.alert('Correct', `+${r.points} points`);
    else if (r.already) Alert.alert('Already solved', 'You have captured this flag before.');
    else Alert.alert('Incorrect flag', 'Keep trying.');
    setFlags((p) => ({ ...p, [c.slug]: '' }));
    reload();
  };
  const diff = (d: string) => (d === 'easy' ? C.primary : d === 'medium' ? C.warn : C.danger);
  return (
    <View>
      <Heading eyebrow="$ nmap -p- challenges" title="CTF Labs" sub={`${items.length} challenges. Solve, capture the flag, climb the leaderboard.`} />
      <Input label="Search" placeholder="Search challenges..." value={q} onChangeText={setQ} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{cats.map((c) => <Chip key={c} label={c} active={c === cat} onPress={() => setCat(c)} />)}</View>
      {filtered.length === 0 && <Empty text="No challenges match. Admins can add them from Admin > CTF challenges." />}
      {filtered.map((c) => {
        const done = solved.has(c.slug);
        return (
          <Card key={c.slug} style={done ? { borderColor: C.primary } : undefined}>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{c.title}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginVertical: 8 }}>
              <Tag text={c.category} /><Tag text={c.difficulty} color={diff(c.difficulty)} /><Tag text={`${c.points} pts`} color={C.primary} />
            </View>
            <P>{c.description}</P>
            {!!c.file_url && <View style={{ marginBottom: 10 }}><Btn variant="ghost" label="Download / view files" onPress={() => Linking.openURL(c.file_url).catch(() => {})} /></View>}
            {!!c.hint && (
              <View style={{ marginBottom: 10 }}>
                <Btn variant="ghost" label={hint === c.slug ? `Hint: ${c.hint}` : 'Show hint'} onPress={() => setHint(hint === c.slug ? null : c.slug)} />
              </View>
            )}
            <Input label={done ? 'Solved' : 'Flag'} placeholder="flag{...}" editable={!done} value={flags[c.slug] ?? ''} onChangeText={(t) => setFlags((p) => ({ ...p, [c.slug]: t }))} />
            <Btn label={done ? 'Solved' : 'Submit flag'} disabled={done} onPress={() => submit(c)} />
          </Card>
        );
      })}
    </View>
  );
}

export function LeaderboardScreen() {
  const [rows] = useAsync(leaderboard, [], null as LeaderRow[] | null);
  return (
    <View>
      <Heading eyebrow="$ cat /var/log/scores" title="Leaderboard" sub="Global ranking by captured flags. Solve more, climb higher." />
      {rows && rows.length === 0 && <Empty text="No flags captured yet. Open CTF labs and be the first." />}
      {rows?.map((r, i) => (
        <Card key={r.name + i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ color: i === 0 ? C.warn : C.muted, fontFamily: MONO, fontSize: 16, width: 34 }}>#{i + 1}</Text>
            <View><Text style={{ color: C.text, fontWeight: '700' }}>{r.name}</Text><Text style={{ color: C.muted, fontSize: 12 }}>{r.solves} solves</Text></View>
          </View>
          <Tag text={`${r.points} pts`} color={C.primary} />
        </Card>
      ))}
    </View>
  );
}

export function AchievementsScreen() {
  const { user } = useAuth();
  const [rows] = useAsync(() => listRows(E.achievements), [], [] as Row[]);
  const [stats] = useAsync(() => (user ? userStats(user.id) : Promise.resolve({ points: 0, solves: 0, recent: [] })), [user?.id], { points: 0, solves: 0, recent: [] as any[] });
  return (
    <View>
      <Heading eyebrow="$ cat /achievements" title="Achievements" sub={user ? `You have ${stats.points} points.` : 'Sign in to track the badges you earn.'} />
      {rows.length === 0 && <Empty text="Badges and milestones are coming soon." />}
      {rows.map((a) => {
        const earned = !!user && stats.points >= (a.points_required || 0);
        return (
          <Card key={a.id} style={earned ? { borderColor: C.primary } : { opacity: 0.75 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 30 }}>{a.badge || '🏅'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>{a.title}</Text>
                {!!a.description && <Text style={{ color: C.muted, marginTop: 2 }}>{a.description}</Text>}
                <Text style={{ color: earned ? C.primary : C.muted, fontFamily: MONO, fontSize: 12, marginTop: 4 }}>{earned ? 'Earned' : `${a.points_required} pts needed`}</Text>
              </View>
            </View>
          </Card>
        );
      })}
    </View>
  );
}
