// Pembantu untuk memanggil API MyBilik dengan Kod Akses sekolah.
const STORAGE_KEY = 'mybilik-kod-akses';

export const getAccessCode = (): string | null => localStorage.getItem(STORAGE_KEY);

export const setAccessCode = (code: string | null) => {
  if (code) localStorage.setItem(STORAGE_KEY, code);
  else localStorage.removeItem(STORAGE_KEY);
};

export const apiFetch = async (url: string, init: RequestInit = {}): Promise<Response> => {
  const headers = new Headers(init.headers);
  const code = getAccessCode();
  if (code) headers.set('x-kod-akses', code);
  const res = await fetch(url, { ...init, headers });
  // Kod akses telah ditukar oleh pentadbir: minta guru masukkan kod baharu
  if (res.status === 401 && !url.endsWith('/semak')) {
    setAccessCode(null);
    window.location.reload();
  }
  return res;
};
