import React, { useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { C, MONO } from '../theme';
import { Btn, Card, Empty, Heading, Img, Input, P, SectionTitle, Tag } from '../ui';
import { useAsync } from '../hooks';
import { useNav } from '../nav';
import { E, defaultSettings } from '../entities';
import { Row, getSettings, listRows, submitConsultation } from '../db';

const useSettings = () => useAsync(getSettings, [], defaultSettings())[0];
const useRows = (key: string) => useAsync(() => listRows(E[key]), [], [] as Row[])[0];

export function HomeScreen() {
  const { go } = useNav();
  const s = useSettings();
  const services = useRows('services');
  const steps = useRows('steps');
  const industries = useRows('industries');
  return (
    <View>
      <View style={{ alignItems: 'center', paddingVertical: 24 }}>
        <Tag text={`● ${s.home_badge}`} color={C.primary} />
        <Text style={{ color: C.text, fontSize: 38, fontWeight: '800', textAlign: 'center', marginTop: 20 }}>{s.hero_line1}</Text>
        <Text style={{ color: C.primary, fontSize: 38, fontWeight: '800', textAlign: 'center' }}>{s.hero_line2}</Text>
        <Text style={{ color: C.muted, textAlign: 'center', lineHeight: 22, marginTop: 14 }}>{s.hero_sub}</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
          <Btn label="Book a consultation" onPress={() => go('contact')} />
          <Btn variant="ghost" label="Explore services" onPress={() => go('services')} />
        </View>
        <View style={{ marginTop: 22, alignItems: 'center', gap: 4 }}>
          {[1, 2, 3].map((n) => (
            <Text key={n} style={{ color: C.muted, fontFamily: MONO, fontSize: 12 }}>
              $ <Text style={{ color: C.primary }}>{s[`stat${n}_value`]}</Text> {s[`stat${n}_label`]}
            </Text>
          ))}
        </View>
      </View>

      <SectionTitle title="Security services" sub="End-to-end offensive and defensive offerings tailored to your risk profile." />
      {services.slice(0, 6).map((x) => (
        <Card key={x.id}>
          <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>{x.title}</Text>
          <P style={{ marginTop: 6, marginBottom: 0 }}>{x.description}</P>
        </Card>
      ))}
      <Btn variant="ghost" label="View all services" onPress={() => go('services')} />

      <SectionTitle title="How we work" sub="A battle-tested process refined across hundreds of client engagements." />
      {steps.map((x, i) => (
        <Card key={x.id}>
          <Text style={{ color: C.primary, fontFamily: MONO, fontSize: 12 }}>{String(i + 1).padStart(2, '0')}</Text>
          <Text style={{ color: C.text, fontWeight: '700', marginTop: 4 }}>{x.title}</Text>
          <P style={{ marginTop: 4, marginBottom: 0 }}>{x.description}</P>
        </Card>
      ))}

      {!!s.quote_text && (
        <Card>
          <Text style={{ color: C.muted, fontStyle: 'italic', lineHeight: 22 }}>"{s.quote_text}"</Text>
          <Text style={{ color: C.primary, fontFamily: MONO, fontSize: 12, marginTop: 10 }}>{s.quote_author}</Text>
        </Card>
      )}

      <SectionTitle title="Industries we protect" />
      {industries.map((x) => (
        <Card key={x.id}>
          <Text style={{ color: C.text, fontWeight: '700' }}>{x.title}</Text>
          <P style={{ marginTop: 4, marginBottom: 0 }}>{x.description}</P>
        </Card>
      ))}

      <Card style={{ borderColor: C.primary, alignItems: 'center', marginTop: 16 }}>
        <Text style={{ color: C.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>{s.cta_title}</Text>
        <P style={{ textAlign: 'center', marginTop: 8 }}>{s.cta_text}</P>
        <Btn label="Book consultation" onPress={() => go('contact')} />
      </Card>
    </View>
  );
}

export function AboutScreen() {
  const s = useSettings();
  const values = [
    ['Practitioner-first', 'Curriculum and tooling built by people who actually break things for a living.'],
    ['Open by default', 'Transparent reputation, transparent payouts, transparent triage timelines.'],
    ['Build to ship', 'We optimize for the path from your first lesson to your first bounty.'],
  ];
  return (
    <View>
      <Heading eyebrow="$ whoami" title={s.about_title} />
      <P style={{ fontSize: 16 }}>{s.about_intro}</P>
      <P>{s.about_body}</P>
      <View style={{ marginTop: 12 }}>
        {values.map(([t, d]) => (
          <Card key={t}><Text style={{ color: C.text, fontWeight: '700' }}>{t}</Text><P style={{ marginTop: 6, marginBottom: 0 }}>{d}</P></Card>
        ))}
      </View>
    </View>
  );
}

export function ServicesScreen() {
  const { go } = useNav();
  const rows = useRows('services');
  return (
    <View>
      <Heading eyebrow="$ ./services --list" title="Security services" sub="Every engagement led by a top-ranked practitioner from our researcher network." />
      {rows.length === 0 && <Empty text="No services yet. Add them in Admin > Services." />}
      {rows.map((x) => (
        <Card key={x.id}>
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>{x.title}</Text>
          <P style={{ marginTop: 6 }}>{x.description}</P>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12 }}>from <Text style={{ color: C.primary }}>{x.price_from}</Text></Text>
            <Btn variant="ghost" label="Request quote" onPress={() => go('contact')} />
          </View>
        </Card>
      ))}
    </View>
  );
}

export function ClientsScreen() {
  const rows = useRows('clients');
  return (
    <View>
      <Heading eyebrow="$ ls /clients" title="Our clients" sub="Organizations that trust us to secure their stack." />
      {rows.length === 0 && <Empty text="Client logos and case studies are coming soon." />}
      {rows.map((x) => (
        <Card key={x.id}>
          <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{x.name}</Text>
          {!!x.industry && <View style={{ marginVertical: 6, flexDirection: 'row' }}><Tag text={x.industry} /></View>}
          {!!x.description && <P style={{ marginBottom: 0 }}>{x.description}</P>}
          {!!x.website && <View style={{ marginTop: 10 }}><Btn variant="ghost" label="Visit website" onPress={() => Linking.openURL(x.website).catch(() => {})} /></View>}
        </Card>
      ))}
    </View>
  );
}

export function PartnersScreen() {
  const rows = useRows('partners');
  return (
    <View>
      <Heading eyebrow="$ cat /partners.md" title="Our partners" sub="Technology and channel partners who help us deliver world-class security services." />
      {rows.length === 0 && <Empty text="Partner announcements are coming soon." />}
      {rows.map((x) => (
        <Card key={x.id}>
          <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{x.name}</Text>
          {!!x.category && <View style={{ marginVertical: 6, flexDirection: 'row' }}><Tag text={x.category} /></View>}
          {!!x.description && <P style={{ marginBottom: 0 }}>{x.description}</P>}
          {!!x.website && <View style={{ marginTop: 10 }}><Btn variant="ghost" label="Visit website" onPress={() => Linking.openURL(x.website).catch(() => {})} /></View>}
        </Card>
      ))}
    </View>
  );
}

export function GalleryScreen() {
  const rows = useRows('gallery');
  return (
    <View>
      <Heading eyebrow="$ open /gallery" title="Gallery" sub="Moments from our events, trainings, and team." />
      {rows.length === 0 && <Empty text="Photos are coming soon. Admins can add them from Admin > Gallery." />}
      {rows.map((x) => (
        <Card key={x.id}>
          <Img uri={x.image_url} height={200} />
          <Text style={{ color: C.text, fontWeight: '700', marginTop: 10 }}>{x.title}</Text>
          {!!x.caption && <P style={{ marginTop: 4, marginBottom: 0 }}>{x.caption}</P>}
        </Card>
      ))}
    </View>
  );
}

export function ContactScreen() {
  const s = useSettings();
  const [f, setF] = useState({ name: '', email: '', phone: '', message: '' });
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const send = async () => {
    setBusy(true);
    try { await submitConsultation(f); setDone(true); } catch (e) { Alert.alert('Check the form', (e as Error).message); }
    setBusy(false);
  };
  if (done) {
    return (
      <Card style={{ borderColor: C.primary, alignItems: 'center' }}>
        <Text style={{ color: C.text, fontSize: 20, fontWeight: '800' }}>Request received</Text>
        <P style={{ textAlign: 'center', marginTop: 8 }}>Thanks, {f.name.split(' ')[0]}! We'll reach out at {f.email} to confirm your consultation slot.</P>
        <Btn variant="ghost" label="Send another request" onPress={() => { setDone(false); setF({ name: '', email: '', phone: '', message: '' }); }} />
      </Card>
    );
  }
  return (
    <View>
      <Heading eyebrow="$ mail -s 'hello' team@" title="Book a consultation" sub={s.contact_intro} />
      {(!!s.contact_email || !!s.contact_phone) && (
        <Card>
          {!!s.contact_email && <Text style={{ color: C.text }}>Email: <Text style={{ color: C.primary }}>{s.contact_email}</Text></Text>}
          {!!s.contact_phone && <Text style={{ color: C.text, marginTop: 4 }}>Phone: <Text style={{ color: C.primary }}>{s.contact_phone}</Text></Text>}
        </Card>
      )}
      <Card>
        <Input label="Full name" autoCapitalize="words" value={f.name} onChangeText={set('name')} placeholder="Your name" />
        <Input label="Email address" keyboardType="email-address" value={f.email} onChangeText={set('email')} placeholder="you@company.com" />
        <Input label="Mobile number" keyboardType="phone-pad" value={f.phone} onChangeText={set('phone')} placeholder="+880 1XXX-XXXXXX" />
        <Input label="What do you need help with? (optional)" multiline value={f.message} onChangeText={set('message')} placeholder="e.g. Web app pentest for our fintech platform" />
        <Btn label="Request consultation" disabled={busy} onPress={send} />
      </Card>
    </View>
  );
}
