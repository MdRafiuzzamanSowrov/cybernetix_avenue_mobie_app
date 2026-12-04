import { createContext, useContext } from 'react';

export type Page =
  | 'home' | 'about' | 'services' | 'clients' | 'partners' | 'gallery' | 'contact'
  | 'academy' | 'courses' | 'instructors' | 'labs' | 'leaderboard' | 'achievements' | 'verify'
  | 'pricing' | 'tools' | 'team' | 'blog' | 'account' | 'admin';

export const SERVICE_NAV: { key: Page; label: string }[] = [
  { key: 'home', label: 'Home' }, { key: 'about', label: 'About' }, { key: 'services', label: 'Services' },
  { key: 'clients', label: 'Clients' }, { key: 'partners', label: 'Partners' }, { key: 'gallery', label: 'Gallery' }, { key: 'contact', label: 'Contact' },
];
export const ACADEMY_NAV: { key: Page; label: string }[] = [
  { key: 'academy', label: 'Academy home' }, { key: 'courses', label: 'Courses' }, { key: 'instructors', label: 'Instructors' },
  { key: 'labs', label: 'CTF labs' }, { key: 'leaderboard', label: 'Leaderboard' }, { key: 'achievements', label: 'Achievements' }, { key: 'verify', label: 'Verify certificate' },
];
export const MORE_NAV: { key: Page; label: string }[] = [
  { key: 'pricing', label: 'Pricing' }, { key: 'tools', label: 'Tools arsenal' }, { key: 'team', label: 'Team' }, { key: 'blog', label: 'Blog' },
];
export const pageMode = (p: Page): 'service' | 'academy' | null =>
  SERVICE_NAV.some((x) => x.key === p) ? 'service' : ACADEMY_NAV.some((x) => x.key === p) ? 'academy' : null;

export const NavCtx = createContext<{ page: Page; go: (p: Page) => void }>({ page: 'home', go: () => {} });
export const useNav = () => useContext(NavCtx);
