import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { C, MONO } from '../theme';
import { Btn, Card, Chip, Empty, Heading, Input, Tag } from '../ui';
import { E, Entity, SETTINGS } from '../entities';
import {
  CertStatus, Certificate, Role, Row, User, addCertificate, deleteCertificate, deleteRow, deleteUser, getSettings, importRows, insertRow,
  listCertificates, listRows, listSubmissions, listUsers, saveSettings, setCertificateStatus, setUserRole, updateRow,
} from '../db';
import { CertificateCard } from './VerifyScreen';

const err = (title: string, e: unknown) => Alert.alert(title, (e as Error).message);
const confirm = (title: string, msg: string, onYes: () => void) =>
  Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onYes }]);

/* ---------- generic entity manager (list / add / edit / delete / bulk import) ---------- */
export function EntityManager({ entity, actor }: { entity: Entity; actor: User }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [edit, setEdit] = useState<Row | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  const refresh = useCallback(async () => setRows(await listRows(entity)), [entity]);
  useEffect(() => { refresh(); }, [refresh]);

  if (edit) return <RowForm entity={entity} actor={actor} row={edit === 'new' ? null : edit} onDone={() => { setEdit(null); refresh(); }} />;
  if (importing) return <ImportForm entity={entity} actor={actor} onDone={() => { setImporting(false); refresh(); }} />;

  return (
    <View>
      <Heading title={entity.title} sub={`${rows.length} saved on this device.`} />
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        {!entity.noAdd && <View style={{ flex: 1 }}><Btn label={`Add ${entity.singular}`} onPress={() => setEdit('new')} /></View>}
        {!entity.noAdd && <View style={{ flex: 1 }}><Btn variant="ghost" label="Bulk import (JSON)" onPress={() => setImporting(true)} /></View>}
      </View>
      {rows.length === 0 && <Empty text={`No ${entity.title.toLowerCase()} yet.`} />}
      {rows.map((r) => (
        <Card key={r.id}>
          <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>{String(r[entity.titleKey] ?? '(untitled)')}</Text>
          {entity.subKey ? <Text style={{ color: C.muted, marginTop: 3 }}>{String(r[entity.subKey] ?? '')}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <View style={{ flex: 1 }}><Btn variant="ghost" label="Edit" onPress={() => setEdit(r)} /></View>
            <View style={{ flex: 1 }}><Btn variant="danger" label="Delete" onPress={() => confirm(`Delete ${entity.singular}?`, String(r[entity.titleKey] ?? ''), async () => { try { await deleteRow(actor, entity, r.id); refresh(); } catch (e) { err('Could not delete', e); } })} /></View>
          </View>
        </Card>
      ))}
    </View>
  );
}

function RowForm({ entity, actor, row, onDone }: { entity: Entity; actor: User; row: Row | null; onDone: () => void }) {
  const init = () => {
    const v: Record<string, any> = {};
    for (const f of entity.fields) {
      const cur = row ? row[f.key] : f.def;
      v[f.key] = f.type === 'bool' ? !!cur : f.type === 'secret' ? '' : cur == null ? '' : String(cur);
    }
    return v;
  };
  const [v, setV] = useState(init);
  const [busy, setBusy] = useState(false);
  const set = (k: string, val: any) => setV((p) => ({ ...p, [k]: val }));

  const save = async () => {
    setBusy(true);
    try {
      if (row) await updateRow(actor, entity, row.id, v); else await insertRow(actor, entity, v);
      onDone();
    } catch (e) { err('Could not save', e); }
    setBusy(false);
  };

  return (
    <View>
      <Heading title={row ? `Edit ${entity.singular}` : `Add ${entity.singular}`} />
      <Card>
        {entity.fields.map((f) => {
          const t = f.type ?? 'text';
          if (t === 'bool') {
            return (
              <View key={f.key} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <Text style={{ color: C.text, flex: 1 }}>{f.label}</Text>
                <Switch value={!!v[f.key]} onValueChange={(x) => set(f.key, x)} trackColor={{ true: C.primary, false: C.border }} />
              </View>
            );
          }
          if (t === 'select') {
            return (
              <View key={f.key} style={{ marginBottom: 12 }}>
                <Text style={{ color: C.muted, fontSize: 12, marginBottom: 6, fontFamily: MONO }}>{f.label}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {f.options!.map((o) => <Chip key={o} label={o} active={v[f.key] === o} onPress={() => set(f.key, o)} />)}
                </View>
              </View>
            );
          }
          const label = t === 'secret' && row ? `${f.label} (blank = keep current)` : f.label;
          return (
            <View key={f.key}>
              <Input label={label} value={v[f.key]} onChangeText={(x) => set(f.key, x)} placeholder={f.placeholder}
                multiline={t === 'multiline'} keyboardType={t === 'number' ? 'numeric' : t === 'url' ? 'url' : 'default'}
                autoCapitalize={t === 'text' || t === 'multiline' ? 'sentences' : 'none'} />
              {f.help ? <Text style={{ color: C.muted, fontSize: 12, marginTop: -8, marginBottom: 12 }}>{f.help}</Text> : null}
            </View>
          );
        })}
        <Btn label={row ? 'Save changes' : `Save ${entity.singular}`} disabled={busy} onPress={save} />
        <View style={{ height: 8 }} />
        <Btn variant="ghost" label="Cancel" onPress={onDone} />
      </Card>
    </View>
  );
}

function ImportForm({ entity, actor, onDone }: { entity: Entity; actor: User; onDone: () => void }) {
  const [text, setText] = useState('');
  const sample = JSON.stringify([Object.fromEntries(entity.fields.slice(0, 3).map((f) => [f.key, f.type === 'number' ? 0 : '...']))]);
  return (
    <View>
      <Heading title={`Import ${entity.title}`} sub="Paste a JSON array. Every item is validated; if one fails nothing is imported." />
      <Card>
        <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginBottom: 6 }}>Fields: {entity.fields.map((f) => f.key).join(', ')}</Text>
        <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginBottom: 12 }}>Example: {sample}</Text>
        <Input label="JSON" multiline value={text} onChangeText={setText} style={{ minHeight: 160, fontFamily: MONO }} />
        <Btn label="Import" onPress={async () => { try { const n = await importRows(actor, entity, text); Alert.alert('Imported', `${n} item(s) added.`); onDone(); } catch (e) { err('Import failed', e); } }} />
        <View style={{ height: 8 }} />
        <Btn variant="ghost" label="Cancel" onPress={onDone} />
      </Card>
    </View>
  );
}

/* ---------- site content (settings) ---------- */
export function SettingsManager({ actor }: { actor: User }) {
  const [v, setV] = useState<Record<string, string> | null>(null);
  useEffect(() => { getSettings().then(setV); }, []);
  if (!v) return null;
  return (
    <View>
      <Heading title="Site content" sub="Text shown on Home, About, Academy home, Contact and the footer." />
      <Card>
        {SETTINGS.map((s) => <Input key={s.key} label={s.label} multiline={s.multiline} autoCapitalize="sentences" value={v[s.key]} onChangeText={(x) => setV((p) => ({ ...p!, [s.key]: x }))} />)}
        <Btn label="Save site content" onPress={async () => { try { await saveSettings(actor, v); Alert.alert('Saved', 'Site content updated.'); } catch (e) { err('Could not save', e); } }} />
      </Card>
    </View>
  );
}

/* ---------- users ---------- */
export function UsersManager({ actor }: { actor: User }) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof listUsers>>>([]);
  const refresh = useCallback(async () => setRows(await listUsers(actor)), [actor]);
  useEffect(() => { refresh(); }, [refresh]);
  return (
    <View>
      <Heading title="Users" sub={`${rows.length} registered on this device.`} />
      {rows.map((u) => (
        <Card key={u.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>{u.name}</Text>
            <Tag text={u.role} color={u.role === 'admin' ? C.warn : C.primary} />
          </View>
          <Text style={{ color: C.muted, marginTop: 3 }}>{u.email}</Text>
          <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginTop: 4 }}>{u.points} pts, joined {u.created_at.slice(0, 10)}</Text>
          {u.id !== actor.id && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Btn variant="ghost" label={u.role === 'admin' ? 'Revoke admin' : 'Grant admin'} onPress={async () => {
                  try { await setUserRole(actor, u.id, (u.role === 'admin' ? 'learner' : 'admin') as Role); refresh(); } catch (e) { err('Could not change role', e); }
                }} />
              </View>
              <View style={{ flex: 1 }}>
                <Btn variant="danger" label="Delete" onPress={() => confirm('Delete user?', `${u.email} and their submissions will be removed.`, async () => { try { await deleteUser(actor, u.id); refresh(); } catch (e) { err('Could not delete', e); } })} />
              </View>
            </View>
          )}
        </Card>
      ))}
    </View>
  );
}

export function SubmissionsManager({ actor }: { actor: User }) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof listSubmissions>>>([]);
  useEffect(() => { listSubmissions(actor).then(setRows); }, [actor]);
  return (
    <View>
      <Heading title="Flag submissions" sub="Most recent 300." />
      {rows.length === 0 && <Empty text="No submissions yet." />}
      {rows.map((s) => (
        <Card key={s.id} style={{ padding: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontWeight: '600' }}>{s.name}</Text>
            <Text style={{ color: C.muted, fontSize: 12 }}>{s.title ?? s.slug}</Text>
            <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 11 }}>{new Date(s.created_at).toLocaleString()}</Text>
          </View>
          <Text style={{ color: s.is_correct ? C.primary : C.danger, fontFamily: MONO }}>{s.is_correct ? `+${s.points}` : 'wrong'}</Text>
        </Card>
      ))}
    </View>
  );
}

/* ---------- certificates ---------- */
const today = () => new Date().toISOString().slice(0, 10);
const blank = () => ({ id: '', holder: '', course: '', track: '', level: '', grade: '', issuedAt: today(), expiresAt: '', status: 'valid' as CertStatus });

export function CertificatesManager({ actor }: { actor: User }) {
  const [tab, setTab] = useState<'add' | 'list'>('add');
  const [f, setF] = useState(blank());
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [courses, setCourses] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof ReturnType<typeof blank>) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const refresh = useCallback(async () => setCerts(await listCertificates()), []);
  useEffect(() => { refresh(); listRows(E.courses).then(setCourses); }, [refresh]);

  const save = async () => {
    setBusy(true);
    try {
      const c = await addCertificate(actor, f);
      Alert.alert('Certificate saved', `${c.id} for ${c.holder} is now in the local database.`);
      setF(blank()); await refresh();
    } catch (e) { err('Could not save certificate', e); }
    setBusy(false);
  };

  return (
    <View>
      <Heading title="Certificates" sub="Entries here are what the Verify page checks." />
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        <Chip label="Add certificate" active={tab === 'add'} onPress={() => setTab('add')} />
        <Chip label={`All (${certs.length})`} active={tab === 'list'} onPress={() => { setTab('list'); refresh(); }} />
      </View>
      {tab === 'add' ? (
        <Card>
          <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginBottom: 8 }}>Pick a course to fill track and level</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
            {courses.map((c) => <Chip key={c.id} label={String(c.title).length > 22 ? String(c.title).slice(0, 22) + '...' : c.title} active={f.course === c.title} onPress={() => setF((p) => ({ ...p, course: c.title, track: c.track ?? '', level: c.level ?? '' }))} />)}
          </View>
          <Input label="Holder name *" autoCapitalize="words" value={f.holder} onChangeText={set('holder')} />
          <Input label="Course *" autoCapitalize="words" value={f.course} onChangeText={set('course')} />
          <Input label="Track" autoCapitalize="words" value={f.track} onChangeText={set('track')} />
          <Input label="Level" autoCapitalize="words" value={f.level} onChangeText={set('level')} />
          <Input label="Grade" autoCapitalize="characters" placeholder="A+" value={f.grade} onChangeText={set('grade')} />
          <Input label="Issued on (YYYY-MM-DD) *" value={f.issuedAt} onChangeText={set('issuedAt')} />
          <Input label="Expires on (optional)" placeholder="2029-04-02" value={f.expiresAt} onChangeText={set('expiresAt')} />
          <Input label="Certificate ID (blank = auto-generate)" autoCapitalize="characters" placeholder="CNX-2026-0001" value={f.id} onChangeText={set('id')} />
          <Text style={{ color: C.muted, fontFamily: MONO, fontSize: 12, marginBottom: 8 }}>Status</Text>
          <View style={{ flexDirection: 'row', marginBottom: 8 }}>
            {(['valid', 'expired', 'revoked'] as CertStatus[]).map((s) => <Chip key={s} label={s} active={f.status === s} onPress={() => setF((p) => ({ ...p, status: s }))} />)}
          </View>
          <Btn label="Save certificate" disabled={busy} onPress={save} />
        </Card>
      ) : (
        certs.map((c) => (
          <View key={c.id}>
            <CertificateCard c={c} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: -4, marginBottom: 16 }}>
              <View style={{ flex: 1 }}><Btn variant="ghost" label={c.status === 'revoked' ? 'Restore' : 'Revoke'} onPress={async () => { await setCertificateStatus(actor, c.id, c.status === 'revoked' ? 'valid' : 'revoked'); refresh(); }} /></View>
              <View style={{ flex: 1 }}><Btn variant="danger" label="Delete" onPress={() => confirm('Delete certificate?', `${c.id} (${c.holder})`, async () => { await deleteCertificate(actor, c.id); refresh(); })} /></View>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
