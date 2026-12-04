import React, { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { C, MONO } from '../theme';
import { Btn, Card, Chip, Empty, Heading, Input, P, Tag } from '../ui';
import { useAsync } from '../hooks';
import { useNav } from '../nav';
import { E, TOOL_CATS } from '../entities';
import { Row, listRows } from '../db';

export function PricingScreen() {
  const { go } = useNav();
  const [rows] = useAsync(() => listRows(E.pricing), [], [] as Row[]);
  return (
    <View>
      <Heading eyebrow="$ cat pricing.txt" title="Simple, hacker-friendly pricing" sub="Start free. Upgrade when you outgrow it. Cancel any time." />
      {rows.length === 0 && <Empty text="No plans yet. Add them in Admin > Pricing plans." />}
      {rows.map((p) => (
        <Card key={p.id} style={p.highlight ? { borderColor: C.primary, borderWidth: 2 } : undefined}>
          {!!p.highlight && <View style={{ alignSelf: 'flex-start', marginBottom: 8 }}><Tag text="most popular" color={C.primary} /></View>}
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>{p.name}</Text>
          <P style={{ marginTop: 4 }}>{p.description}</P>
          <Text style={{ color: C.text, fontSize: 34, fontWeight: '800', fontFamily: MONO }}>{p.price} <Text style={{ fontSize: 13, color: C.muted }}>{p.cadence}</Text></Text>
          <View style={{ marginVertical: 14 }}>
            {String(p.features || '').split('\n').map((f) => f.trim()).filter(Boolean).map((f) => (
              <Text key={f} style={{ color: C.text, marginBottom: 6 }}><Text style={{ color: C.primary }}>✓ </Text>{f}</Text>
            ))}
          </View>
          <Btn variant={p.highlight ? 'primary' : 'ghost'} label={`Choose ${p.name}`} onPress={() => go('contact')} />
        </Card>
      ))}
    </View>
  );
}

export function ToolsScreen() {
  const [rows] = useAsync(() => listRows(E.tools), [], [] as Row[]);
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const list = rows.filter((t) => (cat === 'All' || t.category === cat) && (!q.trim() || (t.name + t.description).toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <View>
      <Heading eyebrow="$ which {tool}" title="Tools arsenal" sub="The right tool for every stage: recon, exploit, forensics, and defense." />
      <Input label="Search" placeholder="Search tools..." value={q} onChangeText={setQ} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{['All', ...TOOL_CATS].map((c) => <Chip key={c} label={c} active={c === cat} onPress={() => setCat(c)} />)}</View>
      {list.length === 0 && <Empty text="No tools match." />}
      {list.map((t) => (
        <Card key={t.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '700', fontFamily: MONO }}>{t.name}</Text>
            <Tag text={t.category} color={C.primary} />
          </View>
          <P style={{ marginTop: 8 }}>{t.description}</P>
          <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginBottom: 10 }}>{t.license} · {t.platform}</Text>
          {!!t.repo && <Btn variant="ghost" label="Open repository" onPress={() => Linking.openURL(t.repo).catch(() => {})} />}
        </Card>
      ))}
    </View>
  );
}

export function BlogScreen() {
  const [rows] = useAsync(() => listRows(E.blog_posts), [], [] as Row[]);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <View>
      <Heading eyebrow="$ tail -f /blog" title="Blog" sub="Research, writeups, and announcements from the team." />
      {rows.length === 0 && <Empty text="New posts coming soon." />}
      {[...rows].reverse().map((p) => (
        <Card key={p.id}>
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>{p.title}</Text>
          <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginVertical: 6 }}>{[p.author, p.published_at].filter(Boolean).join(' · ')}</Text>
          {open === p.id ? <P>{p.content}</P> : <P style={{ marginBottom: 10 }}>{String(p.content || '').slice(0, 140)}{String(p.content || '').length > 140 ? '...' : ''}</P>}
          <Btn variant="ghost" label={open === p.id ? 'Collapse' : 'Read more'} onPress={() => setOpen(open === p.id ? null : p.id)} />
        </Card>
      ))}
    </View>
  );
}
