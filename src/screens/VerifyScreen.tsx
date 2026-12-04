import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { C, MONO } from '../theme';
import { Btn, Card, Heading, Input, Tag } from '../ui';
import { Certificate, getCertificate } from '../db';

export const statusColor = (s: string) => (s === 'valid' ? C.primary : s === 'expired' ? C.warn : C.danger);

export function CertificateCard({ c }: { c: Certificate }) {
  return (
    <Card style={{ borderColor: statusColor(c.status) }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: C.text, fontFamily: MONO, fontWeight: '700' }}>{c.id}</Text>
        <Tag text={c.status} color={statusColor(c.status)} />
      </View>
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '700', marginTop: 10 }}>{c.holder}</Text>
      <Text style={{ color: C.muted, marginTop: 2 }}>{c.course}</Text>
      <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginTop: 10, lineHeight: 18 }}>
        {[c.track, c.level, c.grade && `Grade ${c.grade}`].filter(Boolean).join(', ')}
        {'\n'}Issued {c.issued_at}{c.expires_at ? `, expires ${c.expires_at}` : ''}
      </Text>
    </Card>
  );
}

export default function VerifyScreen() {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<{ cert: Certificate | null; query: string } | null>(null);
  const verify = async () => {
    if (!q.trim()) return;
    setRes({ cert: (await getCertificate(q)) ?? null, query: q.trim().toUpperCase() });
  };
  return (
    <View>
      <Heading title="Verify a certificate" sub="Enter a certificate ID to check the holder and status. Try CNX-2026-0042." />
      <Input label="Certificate ID" placeholder="CNX-2026-0001" value={q} onChangeText={setQ} autoCapitalize="characters" onSubmitEditing={verify} />
      <Btn label="Verify" onPress={verify} />
      <View style={{ marginTop: 16 }}>
        {res?.cert && (
          <>
            <Text style={{ color: statusColor(res.cert.status), fontWeight: '700', marginBottom: 8 }}>
              {res.cert.status === 'valid' ? 'Certificate verified' : 'Certificate is not valid'}
            </Text>
            <CertificateCard c={res.cert} />
          </>
        )}
        {res && !res.cert && (
          <Card style={{ borderColor: C.danger }}>
            <Text style={{ color: C.danger, fontWeight: '700' }}>No certificate found</Text>
            <Text style={{ color: C.muted, marginTop: 6 }}>Nothing matches {res.query}. Check the ID and try again.</Text>
          </Card>
        )}
      </View>
    </View>
  );
}
