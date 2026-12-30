import express, { Router, Request, Response, NextFunction } from 'express';
import serverless from 'serverless-http';
import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'crypto';
import { ROOMS } from '../../src/rooms';

// =====================================================================
// API MyBilik (berjalan sebagai Netlify Function)
// Semua permintaan perlu Kod Akses sekolah (ACCESS_CODE).
// Padam tempahan perlu Kod Admin (ADMIN_CODE).
// =====================================================================

const app = express();
const router = Router();
const sql = neon(process.env.DATABASE_URL!);

app.use(express.json({ limit: '20kb' }));

const sameText = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

// Semak Kod Akses untuk setiap permintaan
const requireAccessCode = (req: Request, res: Response, next: NextFunction) => {
  const expected = process.env.ACCESS_CODE;
  if (!expected) return res.status(500).json({ error: 'ACCESS_CODE belum ditetapkan di Netlify.' });
  const given = String(req.header('x-kod-akses') || '');
  if (!sameText(given, expected)) return res.status(401).json({ error: 'Kod akses tidak sah.' });
  next();
};

router.use(requireAccessCode);

// Semak kod akses sahaja (digunakan oleh skrin log masuk)
router.get('/semak', (_req, res) => res.json({ ok: true }));

router.get('/teachers', async (_req, res) => {
  try {
    const result = await sql`SELECT name FROM teachers ORDER BY name ASC`;
    res.json(result.map(r => r.name));
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({ error: 'Failed to fetch teachers' });
  }
});

router.get('/rooms-status', async (_req, res) => {
  try {
    const result = await sql`SELECT id, is_maintenance FROM rooms`;
    res.json(result);
  } catch (error) {
    console.error('Error fetching rooms status:', error);
    res.status(500).json({ error: 'Failed to fetch rooms status' });
  }
});

router.get('/bookings', async (_req, res) => {
  try {
    const result = await sql`SELECT * FROM bookings ORDER BY created_at DESC`;
    const formatted = result.map(b => ({
      id: b.id,
      teacherName: b.teacher_name,
      roomId: b.room_id,
      date: b.date instanceof Date ? b.date.toISOString().split('T')[0] : String(b.date),
      startTime: String(b.start_time).substring(0, 5),
      endTime: String(b.end_time).substring(0, 5),
      className: b.class,
      subject: b.subject,
      otherPurpose: b.other_purpose,
      createdAt: new Date(b.created_at).getTime()
    }));
    res.json(formatted);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

function escapeHTML(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Notifikasi Telegram (pilihan). Dilangkau jika TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID tidak ditetapkan.
async function sendTelegramNotification(booking: any) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const messageThreadId = process.env.TELEGRAM_THREAD_ID ? parseInt(process.env.TELEGRAM_THREAD_ID) : undefined;
  if (!botToken || !chatId) return;

  const roomName = ROOMS.find(r => r.id === booking.roomId)?.name || booking.roomId || 'Bilik Khas';

  let bookingDate = booking.date;
  const [year, month, day] = String(booking.date).split('-');
  if (year && month && day) bookingDate = `${day}/${month}/${year.substring(2)}`;

  const purpose = [booking.className, booking.subject, booking.otherPurpose].filter(Boolean).join(' - ') || 'Tujuan tidak dinyatakan';

  const message = `<b>MyBilik | Tempahan Baharu</b>
- <b>Bilik:</b> ${escapeHTML(roomName)}
- <b>Tarikh:</b> ${escapeHTML(bookingDate)}
- <b>Masa:</b> ${escapeHTML(booking.startTime)} - ${escapeHTML(booking.endTime)}
- <b>Guru:</b> ${escapeHTML(booking.teacherName)}
- <b>Tujuan:</b> ${escapeHTML(purpose)}`;

  try {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        ...(messageThreadId ? { message_thread_id: messageThreadId } : {}),
        text: message,
        parse_mode: 'HTML',
      }),
    });
    if (!response.ok) console.error(`Telegram API error: ${response.status} - ${await response.text()}`);
  } catch (error) {
    console.error('Failed to send Telegram notification:', error);
  }
}

const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isTime = (v: unknown) => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v);
const short = (v: unknown, max = 100) => (v == null ? null : String(v).slice(0, max));

router.post('/bookings', async (req, res) => {
  const b = req.body || {};
  if (!b.id || !b.teacherName || !ROOMS.some(r => r.id === b.roomId) || !isDate(b.date) || !isTime(b.startTime) || !isTime(b.endTime)) {
    return res.status(400).json({ error: 'Maklumat tempahan tidak lengkap.' });
  }
  if (b.startTime >= b.endTime) return res.status(400).json({ error: 'Masa tamat mesti selepas masa mula.' });

  try {
    // Elak tempahan bertindih untuk bilik dan tarikh yang sama
    const clash = await sql`
      SELECT 1 FROM bookings
      WHERE room_id = ${b.roomId} AND date = ${b.date}
        AND start_time < ${b.endTime} AND end_time > ${b.startTime}
      LIMIT 1`;
    if (clash.length > 0) return res.status(409).json({ error: 'Bilik sudah ditempah pada masa tersebut.' });

    await sql`
      INSERT INTO bookings (id, teacher_name, room_id, date, start_time, end_time, class, subject, other_purpose)
      VALUES (${short(b.id, 64)}, ${short(b.teacherName)}, ${b.roomId}, ${b.date}, ${b.startTime}, ${b.endTime},
              ${short(b.className)}, ${short(b.subject)}, ${short(b.otherPurpose, 300)})
    `;
    await sendTelegramNotification(b);
    res.status(201).json({ success: true });
  } catch (error) {
    console.error('Error adding booking:', error);
    res.status(500).json({ error: 'Failed to add booking' });
  }
});

// Padam tempahan: hanya untuk pentadbir (Kod Admin)
router.delete('/bookings/:id', async (req, res) => {
  const expected = process.env.ADMIN_CODE;
  const given = String(req.header('x-kod-admin') || '');
  if (!expected || !sameText(given, expected)) return res.status(403).json({ error: 'Kod admin tidak sah.' });

  try {
    await sql`DELETE FROM bookings WHERE id = ${req.params.id}`;
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting booking:', error);
    res.status(500).json({ error: 'Failed to delete booking' });
  }
});

app.use('/api', router);
app.use('/.netlify/functions/api/api', router);

export const handler = serverless(app);
