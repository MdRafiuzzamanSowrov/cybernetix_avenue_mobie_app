export type FieldType = 'text' | 'multiline' | 'number' | 'select' | 'bool' | 'url' | 'date' | 'secret';
export type Field = { key: string; label: string; type?: FieldType; options?: string[]; required?: boolean; unique?: boolean; def?: string | number | boolean; help?: string; placeholder?: string };
export type Entity = {
  key: string; title: string; singular: string;
  group: 'Service site' | 'Academy' | 'Platform' | 'Operations';
  fields: Field[]; titleKey: string; subKey?: string; noAdd?: boolean;
};

const t = (key: string, label: string, o: Partial<Field> = {}): Field => ({ key, label, type: 'text', ...o });
const ml = (key: string, label: string, o: Partial<Field> = {}) => t(key, label, { type: 'multiline', ...o });
const num = (key: string, label: string, o: Partial<Field> = {}) => t(key, label, { type: 'number', ...o });
const url = (key: string, label: string, o: Partial<Field> = {}) => t(key, label, { type: 'url', placeholder: 'https://', ...o });
const sel = (key: string, label: string, options: string[], o: Partial<Field> = {}) => t(key, label, { type: 'select', options, ...o });
const bool = (key: string, label: string, o: Partial<Field> = {}) => t(key, label, { type: 'bool', ...o });

export const TRACKS = ['Web', 'Network', 'Crypto', 'Forensics', 'Red Team', 'Blue Team', 'Bug Bounty'];
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const CHALLENGE_CATS = ['web', 'crypto', 'pwn', 'reverse', 'forensics', 'osint', 'stego', 'misc'];
export const DIFFICULTIES = ['easy', 'medium', 'hard', 'insane'];
export const TOOL_CATS = ['Recon', 'Exploitation', 'Web', 'Network', 'Wireless', 'Forensics', 'Cracking', 'Defensive', 'CTF'];

const personFields = (): Field[] => [
  t('handle', 'Handle *', { required: true, unique: true }), t('name', 'Full name *', { required: true }),
  t('role', 'Role'), t('focus', 'Focus areas'), ml('bio', 'Bio'),
  num('courses_count', 'Courses'), num('labs_count', 'Labs'), url('avatar_url', 'Photo URL'),
  url('github', 'GitHub'), url('linkedin', 'LinkedIn'), url('website', 'Website'), url('bugcrowd', 'Bugcrowd'), url('hackerone', 'HackerOne'),
];

export const ENTITIES: Entity[] = [
  { key: 'services', title: 'Services', singular: 'service', group: 'Service site', titleKey: 'title', subKey: 'price_from',
    fields: [t('title', 'Title *', { required: true }), ml('description', 'Description'), t('price_from', 'Starting price', { placeholder: '$4,500' })] },
  { key: 'steps', title: 'Process steps (How we work)', singular: 'step', group: 'Service site', titleKey: 'title',
    fields: [t('title', 'Title *', { required: true }), ml('description', 'Description')] },
  { key: 'industries', title: 'Industries', singular: 'industry', group: 'Service site', titleKey: 'title',
    fields: [t('title', 'Title *', { required: true }), ml('description', 'Description')] },
  { key: 'clients', title: 'Clients', singular: 'client', group: 'Service site', titleKey: 'name', subKey: 'industry',
    fields: [t('name', 'Client name *', { required: true }), t('industry', 'Industry'), ml('description', 'Case study / description'), url('website', 'Website')] },
  { key: 'partners', title: 'Partners', singular: 'partner', group: 'Service site', titleKey: 'name', subKey: 'category',
    fields: [t('name', 'Partner name *', { required: true }), t('category', 'Type'), ml('description', 'Description'), url('website', 'Website')] },
  { key: 'gallery', title: 'Gallery', singular: 'photo', group: 'Service site', titleKey: 'title', subKey: 'caption',
    fields: [t('title', 'Title *', { required: true }), t('caption', 'Caption'), url('image_url', 'Image URL *', { required: true })] },
  { key: 'pricing', title: 'Pricing plans', singular: 'plan', group: 'Platform', titleKey: 'name', subKey: 'price',
    fields: [t('name', 'Plan name *', { required: true }), t('price', 'Price', { placeholder: '$19' }), t('cadence', 'Cadence', { placeholder: '/ month' }), t('description', 'Short description'),
      ml('features', 'Features', { help: 'One feature per line' }), bool('highlight', 'Highlight as most popular')] },
  { key: 'tools', title: 'Tools arsenal', singular: 'tool', group: 'Platform', titleKey: 'name', subKey: 'category',
    fields: [t('name', 'Tool name *', { required: true }), sel('category', 'Category', TOOL_CATS), ml('description', 'Description'), t('license', 'License'), t('platform', 'Platform'), url('repo', 'Repository URL')] },
  { key: 'team', title: 'Team members', singular: 'team member', group: 'Platform', titleKey: 'name', subKey: 'role', fields: personFields() },
  { key: 'blog_posts', title: 'Blog posts', singular: 'post', group: 'Platform', titleKey: 'title', subKey: 'author',
    fields: [t('title', 'Title *', { required: true }), t('author', 'Author'), t('published_at', 'Published (YYYY-MM-DD)', { type: 'date' }), ml('content', 'Content')] },
  { key: 'courses', title: 'Courses', singular: 'course', group: 'Academy', titleKey: 'title', subKey: 'track',
    fields: [t('title', 'Title *', { required: true }), sel('track', 'Track', TRACKS), sel('level', 'Level', LEVELS), num('lessons', 'Lessons'), num('hours', 'Hours'),
      ml('description', 'Description'), ml('modules', 'Modules', { help: 'One module per line' })] },
  { key: 'instructors', title: 'Instructors', singular: 'instructor', group: 'Academy', titleKey: 'name', subKey: 'role', fields: personFields() },
  { key: 'challenges', title: 'CTF challenges', singular: 'challenge', group: 'Academy', titleKey: 'title', subKey: 'category',
    fields: [t('slug', 'Slug *', { required: true, unique: true, placeholder: 'sql-injection-101' }), t('title', 'Title *', { required: true }),
      sel('category', 'Category', CHALLENGE_CATS, { def: 'web' }), sel('difficulty', 'Difficulty', DIFFICULTIES, { def: 'easy' }), num('points', 'Points', { def: 100 }),
      ml('description', 'Description *', { required: true }), t('hint', 'Hint'), url('file_url', 'File URL'),
      t('flag', 'Flag *', { type: 'secret', required: true, placeholder: 'flag{...}', help: 'Stored as a hash. Leave blank when editing to keep the current flag.' }),
      bool('is_active', 'Visible to learners', { def: true })] },
  { key: 'achievements', title: 'Achievements', singular: 'achievement', group: 'Academy', titleKey: 'title', subKey: 'points_required',
    fields: [t('title', 'Title *', { required: true }), t('badge', 'Badge (emoji)', { placeholder: '🏆' }), ml('description', 'Description'), num('points_required', 'Points required')] },
  { key: 'consultations', title: 'Consultation requests', singular: 'request', group: 'Operations', titleKey: 'name', subKey: 'status', noAdd: true,
    fields: [t('name', 'Name *', { required: true }), t('email', 'Email'), t('phone', 'Phone'), ml('message', 'Message'), sel('status', 'Status', ['new', 'contacted', 'closed'], { def: 'new' })] },
];

export const getEntity = (key: string) => ENTITIES.find((e) => e.key === key)!;
export const E: Record<string, Entity> = Object.fromEntries(ENTITIES.map((e) => [e.key, e]));

export type SettingDef = { key: string; label: string; def: string; multiline?: boolean };
export const SETTINGS: SettingDef[] = [
  { key: 'site_tagline', label: 'Footer tagline', def: 'Learn offense. Practice defense. Earn from real-world impact.' },
  { key: 'home_badge', label: 'Home: badge text', def: 'Available for new engagements' },
  { key: 'hero_line1', label: 'Home: headline line 1', def: 'Offensive security.' },
  { key: 'hero_line2', label: 'Home: headline line 2 (highlighted)', def: 'Defensive outcomes.' },
  { key: 'hero_sub', label: 'Home: sub headline', def: 'Enterprise-grade penetration testing, cloud audits, and security consulting led by vetted offensive-security practitioners.', multiline: true },
  { key: 'stat1_value', label: 'Home: stat 1 value', def: '500+' }, { key: 'stat1_label', label: 'Home: stat 1 label', def: 'engagements delivered' },
  { key: 'stat2_value', label: 'Home: stat 2 value', def: '12,000+' }, { key: 'stat2_label', label: 'Home: stat 2 label', def: 'vulnerabilities reported' },
  { key: 'stat3_value', label: 'Home: stat 3 value', def: '98%' }, { key: 'stat3_label', label: 'Home: stat 3 label', def: 'client retention' },
  { key: 'quote_text', label: 'Home: testimonial', def: 'Cybernetix_Avenue found a critical authentication bypass we had missed through two previous audits. Their report was precise and actionable.', multiline: true },
  { key: 'quote_author', label: 'Home: testimonial author', def: 'CISO, Fortune 500 fintech' },
  { key: 'cta_title', label: 'Home: call-to-action title', def: 'Ready to harden your perimeter?' },
  { key: 'cta_text', label: 'Home: call-to-action text', def: "Book a free 30-minute scoping call. We'll map your attack surface and propose a tailored engagement plan.", multiline: true },
  { key: 'about_title', label: 'About: title', def: 'About Cybernetix_Avenue' },
  { key: 'about_intro', label: 'About: intro', def: "Security has always been fragmented. You learn on one platform, practice on another, hunt bugs on a third, and look for paid work everywhere. We're collapsing the stack.", multiline: true },
  { key: 'about_body', label: 'About: body', def: 'Cybernetix_Avenue unifies four worlds: structured learning, hands-on labs, bug bounty, and paid security services, so a learner can become a hunter, and a hunter can become a hired practitioner, all without leaving the platform.', multiline: true },
  { key: 'academy_title', label: 'Academy: headline', def: 'Master cybersecurity, hands-on.' },
  { key: 'academy_sub', label: 'Academy: sub headline', def: 'Structured courses, live CTF challenges, a global leaderboard and verifiable certifications, all in one academy.', multiline: true },
  { key: 'contact_intro', label: 'Contact: intro', def: "Tell us about your project and we'll schedule a free 30-minute scoping call.", multiline: true },
  { key: 'contact_email', label: 'Contact: email', def: '' },
  { key: 'contact_phone', label: 'Contact: phone', def: '' },
];
export const defaultSettings = () => Object.fromEntries(SETTINGS.map((s) => [s.key, s.def])) as Record<string, string>;
