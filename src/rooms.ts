import { Room } from './types';

// Senarai bilik khas sekolah. Ubah mengikut sekolah anda.
// - id: mesti sama dengan lajur "id" dalam jadual rooms (lihat db/schema.sql)
// - icon: nama ikon daripada IconMap dalam src/App.tsx
// Fail ini juga digunakan oleh API (netlify/functions/api.ts), jadi jangan guna import.meta.env di sini.
export const ROOMS: Room[] = [
  { id: 'bilik-rbt', name: 'Bilik RBT', icon: 'Hammer', color: 'bg-orange-100 text-orange-600' },
  { id: 'bilik-sac', name: 'Bilik SAC', icon: 'Languages', color: 'bg-pink-100 text-pink-600' },
  { id: 'pusat-sumber', name: 'Pusat Sumber Sekolah', icon: 'Library', color: 'bg-emerald-100 text-emerald-600' },
  { id: 'bilik-komputer', name: 'Bilik Komputer', icon: 'Monitor', color: 'bg-purple-100 text-purple-600' },
  { id: 'bilik-bbm', name: 'Bilik BBM', icon: 'School', color: 'bg-blue-100 text-blue-600' },
  { id: 'surau', name: 'Surau', icon: 'Moon', color: 'bg-indigo-100 text-indigo-600' },
  { id: 'bilik-jqaf', name: 'Bilik J-QAF', icon: 'BookOpen', color: 'bg-teal-100 text-teal-600' },
  { id: 'makmal-sains', name: 'Makmal Sains', icon: 'Beaker', color: 'bg-cyan-100 text-cyan-600' },
  { id: 'bilik-mesyuarat', name: 'Bilik Mesyuarat (Aula Perdana)', icon: 'Users', color: 'bg-slate-100 text-slate-600' },
];
