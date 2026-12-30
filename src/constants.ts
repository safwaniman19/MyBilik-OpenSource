
// =====================================================================
// TETAPAN SEKOLAH: ubah senarai di bawah mengikut sekolah anda.
// - Senarai bilik: lihat src/rooms.ts
// - CLASSES dan SUBJECTS: senarai kelas dan subjek untuk borang tempahan
// =====================================================================

export const SCHOOL_NAME: string = import.meta.env.VITE_SCHOOL_NAME || 'Sekolah Anda';

// Senarai bilik ada dalam src/rooms.ts (dikongsi dengan API).
export { ROOMS } from './rooms';

export const TEACHERS: string[] = [];

export const CLASSES: string[] = [
  '1 A', '1 B', '1 C',
  '2 A', '2 B', '2 C',
  '3 A', '3 B', '3 C',
  '4 A', '4 B', '4 C',
  '5 A', '5 B', '5 C',
  '6 A', '6 B', '6 C'
];

export const SUBJECTS: string[] = [
  'Bahasa Melayu',
  'Bahasa Inggeris',
  'Sains',
  'Matematik',
  'Sejarah',
  'Pendidikan Islam',
  'Pendidikan Moral',
  'RBT',
  'Seni Visual',
  'Muzik',
  'PJPK'
];

export const PLACEHOLDER_BOOKINGS: any[] = [];
