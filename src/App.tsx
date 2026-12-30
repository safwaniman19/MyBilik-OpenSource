/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutGrid, 
  ClipboardList, 
  BarChart3, 
  Plus, 
  Calendar, 
  Clock, 
  User, 
  FileText, 
  Share2, 
  Download, 
  ChevronRight, 
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Beaker,
  Hammer,
  Monitor,
  BookOpen,
  Palette,
  Music,
  Trash2,
  Users,
  Moon,
  Library,
  School,
  Languages,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { cn } from './lib/utils';
import { ROOMS, TEACHERS, PLACEHOLDER_BOOKINGS, CLASSES, SUBJECTS, SCHOOL_NAME } from './constants';
import { apiFetch, getAccessCode, setAccessCode } from './lib/api';
import { Booking, NavItem, Room } from './types';

// Icon mapping for dynamic rendering
const IconMap: Record<string, any> = {
  Beaker,
  Hammer,
  Monitor,
  BookOpen,
  Palette,
  Music,
  Users,
  Moon,
  Library,
  School,
  Languages,
  LayoutGrid,
  Camera
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavItem>('home');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [teachers, setTeachers] = useState<string[]>([]);
  const [roomStatuses, setRoomStatuses] = useState<Record<string, boolean>>({});
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [lastBooking, setLastBooking] = useState<Booking | null>(null);
  const [showSlip, setShowSlip] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bookingToDelete, setBookingToDelete] = useState<string | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [hasAccess, setHasAccess] = useState<boolean>(() => !!getAccessCode());

  // Muat data selepas kod akses sekolah dimasukkan
  useEffect(() => {
    if (!hasAccess) return;
    const initData = async () => {
      setLoading(true);
      await Promise.all([
        fetchTeachers(),
        fetchBookings(),
        fetchRoomStatuses()
      ]);
      setLoading(false);
    };
    initData();
  }, [hasAccess]);

  const fetchRoomStatuses = async () => {
    try {
      const response = await apiFetch('/api/rooms-status');
      if (!response.ok) throw new Error('Failed to fetch rooms status');
      const data = await response.json() as any[];
      
      const statusMap = data.reduce((acc, curr) => {
        // Handle potential typo variations like is_maintenance or is_maintainence
        acc[curr.id] = curr.is_maintenance === true || curr.is_maintenance === 'true' || 
                       curr.is_maintainence === true || curr.is_maintainence === 'true' || false;
        return acc;
      }, {} as Record<string, boolean>);
      
      setRoomStatuses(statusMap);
    } catch (e) {
      console.error('Error fetching rooms status:', e);
    }
  };

  const fetchTeachers = async () => {
    try {
      const response = await apiFetch('/api/teachers');
      if (!response.ok) throw new Error('Failed to fetch teachers');
      const data = await response.json();
      
      if (data && data.length > 0) {
        setTeachers(data);
      } else {
        setTeachers(TEACHERS); // Fallback to constants
      }
    } catch (e) {
      console.error('Error fetching teachers:', e);
      setTeachers(TEACHERS);
    }
  };

  const fetchBookings = async () => {
    try {
      const response = await apiFetch('/api/bookings');
      if (!response.ok) throw new Error('Failed to fetch bookings');
      const data = await response.json();

      if (data && data.length > 0) {
        setBookings(data);
      } else {
        setBookings(PLACEHOLDER_BOOKINGS);
      }
    } catch (e) {
      console.error('Error fetching bookings:', e);
      setBookings(PLACEHOLDER_BOOKINGS);
    }
  };

  const handleAddBooking = async (newBooking: Booking) => {
    try {
      const response = await apiFetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBooking)
      });

      if (response.status === 409) {
        setAlertMessage('Bilik sudah ditempah pada masa tersebut. Sila pilih masa lain.');
        fetchBookings();
        return;
      }
      if (!response.ok) throw new Error('Failed to add booking');

      setBookings([newBooking, ...bookings]);
      setLastBooking(newBooking);
      setIsBookingModalOpen(false);
      setShowSlip(true);
    } catch (e) {
      console.error('Error adding booking:', e);
      setAlertMessage('Gagal menyimpan tempahan ke pangkalan data.');
    }
  };

  const handleDeleteBooking = async (id: string) => {
    try {
      const adminCode = window.prompt('Masukkan Kod Admin untuk memadam tempahan ini:');
      if (!adminCode) {
        setBookingToDelete(null);
        return;
      }
      const response = await apiFetch(`/api/bookings/${id}`, {
        method: 'DELETE',
        headers: { 'x-kod-admin': adminCode }
      });

      if (response.status === 403) {
        setBookingToDelete(null);
        setAlertMessage('Kod Admin tidak sah. Hanya pentadbir boleh memadam tempahan.');
        return;
      }
      if (!response.ok) throw new Error('Failed to delete booking');
      
      setBookings(bookings.filter(b => b.id !== id));
      setBookingToDelete(null);
    } catch (e) {
      console.error('Error deleting booking:', e);
      setAlertMessage('Gagal memadam tempahan.');
    }
  };

  const processedRooms: Room[] = ROOMS.map(room => ({
    ...room,
    isMaintenance: roomStatuses[room.id] || false
  }));

  if (!hasAccess) {
    return <AccessGate onSuccess={() => setHasAccess(true)} />;
  }

  return (
    <div className="min-h-screen pb-24 max-w-md mx-auto relative">
      {/* Header */}
      <header className="p-6 pt-8 text-center">
        <div className="flex flex-col items-center justify-center">
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">MyBilik</h1>
          <p className="text-slate-500 text-sm">Tempahan Bilik Khas {SCHOOL_NAME}</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-6">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              style={{ willChange: 'transform, opacity' }}
            >
              <section className="mb-8">
                <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-xl shadow-indigo-100 relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-lg font-semibold mb-1">Selamat Datang, Cikgu!</h2>
                    <p className="text-indigo-100 text-sm mb-4">Mula tempah bilik khas anda hari ini dengan mudah.</p>
                    <button 
                      onClick={() => setIsBookingModalOpen(true)}
                      className="bg-white text-indigo-600 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm active:scale-95 transition-transform"
                    >
                      <Plus size={18} />
                      Tempah Sekarang
                    </button>
                  </div>
                  <div className="absolute -right-4 -bottom-4 opacity-10">
                    <LayoutGrid size={120} />
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-800">Senarai Bilik</h3>
                  <span className="text-xs text-slate-400 font-medium">{ROOMS.length} Bilik Tersedia</span>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {processedRooms.map((room) => {
                    const Icon = IconMap[room.icon] || LayoutGrid;
                    return (
                      <button
                        key={room.id}
                        onClick={() => {
                          if (room.isMaintenance) {
                            setAlertMessage('Bilik sedang diselenggara, rujuk guru penyelaras bilik ini.');
                          } else {
                            setSelectedRoom(room);
                            setIsBookingModalOpen(true);
                          }
                        }}
                        className={cn(
                          "glass p-3 rounded-2xl flex items-center gap-4 transition-all text-left active:scale-[0.98]",
                          room.isMaintenance ? "opacity-50 grayscale cursor-not-allowed" : "hover:bg-white"
                        )}
                      >
                        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm", room.color)}>
                          <Icon size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-800 text-sm truncate">{room.name}</p>
                          <p className="text-[10px] text-slate-400 font-medium">
                            {room.isMaintenance ? 'Bilik sedang diselenggara' : 'Klik untuk tempah'}
                          </p>
                        </div>
                        <ChevronRight size={16} className="text-slate-300 mr-1" />
                      </button>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          )}

          {activeTab === 'log' && (
            <motion.div
              key="log"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              style={{ willChange: 'transform, opacity' }}
            >
              <LogView 
                bookings={bookings} 
                onDelete={(id) => setBookingToDelete(id)} 
              />
            </motion.div>
          )}

          {activeTab === 'report' && (
            <motion.div
              key="report"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              style={{ willChange: 'transform, opacity' }}
            >
              <ReportView bookings={bookings} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-6 left-6 right-6 max-w-md mx-auto">
        <div className="glass-dark rounded-[32px] p-2 flex items-center justify-between shadow-2xl">
          <NavButton 
            active={activeTab === 'home'} 
            onClick={() => setActiveTab('home')} 
            icon={<LayoutGrid size={20} />} 
            label="Utama" 
          />
          <NavButton 
            active={activeTab === 'log'} 
            onClick={() => setActiveTab('log')} 
            icon={<ClipboardList size={20} />} 
            label="Log" 
          />
          <NavButton 
            active={activeTab === 'report'} 
            onClick={() => setActiveTab('report')} 
            icon={<BarChart3 size={20} />} 
            label="Laporan" 
          />
        </div>
      </nav>

      {/* Modals */}
      <AnimatePresence>
        {isBookingModalOpen && (
          <BookingModal 
            room={selectedRoom} 
            bookings={bookings}
            teachers={teachers}
            rooms={processedRooms}
            onClose={() => {
              setIsBookingModalOpen(false);
              setSelectedRoom(null);
            }}
            onConfirm={handleAddBooking}
          />
        )}

        {showSlip && lastBooking && (
          <SlipModal 
            booking={lastBooking} 
            onClose={() => setShowSlip(false)} 
          />
        )}
        {bookingToDelete && (
          <ConfirmModal 
            title="Padam Tempahan"
            message="Adakah anda pasti ingin memadam tempahan ini?"
            onConfirm={() => handleDeleteBooking(bookingToDelete)}
            onCancel={() => setBookingToDelete(null)}
          />
        )}
        {alertMessage && (
          <AlertModal 
            message={alertMessage}
            onClose={() => setAlertMessage(null)}
          />
        )}
      </AnimatePresence>

      <footer className="text-center py-8 pb-32">
        <p className="text-[10px] font-bold text-slate-300 uppercase tracking-[0.2em]">
          MSI Digital Lab 2026
        </p>
      </footer>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-4 py-3 rounded-3xl transition-all duration-300",
        active ? "bg-white text-slate-900 shadow-lg" : "text-slate-400 hover:text-white"
      )}
    >
      {icon}
      {active && <span className="text-xs font-bold">{label}</span>}
    </button>
  );
}

function BookingModal({ room, bookings, teachers, rooms, onClose, onConfirm }: { 
  room: Room | null, 
  bookings: Booking[],
  teachers: string[],
  rooms: Room[],
  onClose: () => void, 
  onConfirm: (b: Booking) => void 
}) {
  const [formData, setFormData] = useState({
    teacherName: '',
    roomId: room?.id || '',
    date: new Date().toISOString().split('T')[0],
    startTime: '08:00',
    endTime: '09:00',
    className: '',
    subject: '',
    otherPurpose: ''
  });
  const [teacherSearch, setTeacherSearch] = useState('');
  const [showTeacherDropdown, setShowTeacherDropdown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const availableTeachers = teachers.length > 0 ? teachers : TEACHERS;

  const filteredTeachers = availableTeachers.filter(t => 
    t.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  const selectedRoomData = rooms.find(r => r.id === formData.roomId);

  const checkConflict = () => {
    return bookings.find(b => 
      b.roomId === formData.roomId && 
      b.date === formData.date && 
      (
        (formData.startTime >= b.startTime && formData.startTime < b.endTime) ||
        (formData.endTime > b.startTime && formData.endTime <= b.endTime) ||
        (formData.startTime <= b.startTime && formData.endTime >= b.endTime)
      )
    );
  };

  const handleValidation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.teacherName) {
      setError('Sila pilih nama guru.');
      return;
    }
    if (formData.startTime >= formData.endTime) {
      setError('Masa tamat mestilah selepas masa mula.');
      return;
    }
    
    const conflict = checkConflict();
    if (conflict) {
      setError(`Maaf, bilik ini telah ditempah oleh ${conflict.teacherName} pada jam ${conflict.startTime} - ${conflict.endTime}.`);
      return;
    }
    
    setShowConfirm(true);
  };

  const handleFinalConfirm = () => {
    const newBooking: Booking = {
      id: Math.random().toString(36).substr(2, 9),
      ...formData,
      createdAt: Date.now()
    };
    onConfirm(newBooking);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ willChange: 'opacity' }}
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
    >
      <motion.div 
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        style={{ willChange: 'transform, opacity' }}
        className="bg-white w-full max-w-md rounded-t-[40px] sm:rounded-[40px] p-8 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        {!showConfirm ? (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-800">Tempahan Baru</h2>
              <button onClick={onClose} className="p-2 bg-slate-100 rounded-full text-slate-500">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleValidation} className="space-y-5">
              <div className="relative">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Pilih Nama Guru</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Cari nama guru..."
                    className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-4 text-sm focus:ring-2 focus:ring-indigo-500 transition-all"
                    value={formData.teacherName || teacherSearch}
                    onChange={e => {
                      setTeacherSearch(e.target.value);
                      setFormData({...formData, teacherName: ''});
                      setShowTeacherDropdown(true);
                    }}
                    onFocus={() => setShowTeacherDropdown(true)}
                  />
                </div>
                
                <AnimatePresence>
                  {showTeacherDropdown && filteredTeachers.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-20 left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 max-h-48 overflow-y-auto p-2"
                    >
                      {filteredTeachers.map(teacher => (
                        <button
                          key={teacher}
                          type="button"
                          className="w-full text-left px-4 py-3 text-sm hover:bg-indigo-50 rounded-xl transition-colors font-medium text-slate-700"
                          onClick={() => {
                            setFormData({...formData, teacherName: teacher});
                            setTeacherSearch(teacher);
                            setShowTeacherDropdown(false);
                            setError(null);
                          }}
                        >
                          {teacher}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Bilik</label>
                  <select 
                    required
                    className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm focus:ring-2 focus:ring-indigo-500 appearance-none"
                    value={formData.roomId}
                    onChange={e => setFormData({...formData, roomId: e.target.value})}
                  >
                    <option value="">Pilih Bilik</option>
                    {rooms.filter(r => !r.isMaintenance).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Tarikh</label>
                  <input 
                    required
                    type="date" 
                    className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm focus:ring-2 focus:ring-indigo-500"
                    value={formData.date}
                    onChange={e => setFormData({...formData, date: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Masa Mula</label>
                  <input 
                    required
                    type="time" 
                    className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm focus:ring-2 focus:ring-indigo-500"
                    value={formData.startTime}
                    onChange={e => setFormData({...formData, startTime: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Masa Tamat</label>
                  <input 
                    required
                    type="time" 
                    className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm focus:ring-2 focus:ring-indigo-500"
                    value={formData.endTime}
                    onChange={e => setFormData({...formData, endTime: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Kelas (JIKA ADA)</label>
                  <select 
                    className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm focus:ring-2 focus:ring-indigo-500 appearance-none"
                    value={formData.className}
                    onChange={e => setFormData({...formData, className: e.target.value})}
                  >
                    <option value="">Pilih Kelas</option>
                    {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Mata Pelajaran (JIKA ADA)</label>
                  <select 
                    className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm focus:ring-2 focus:ring-indigo-500 appearance-none"
                    value={formData.subject}
                    onChange={e => setFormData({...formData, subject: e.target.value})}
                  >
                    <option value="">Pilih Subjek</option>
                    {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Lain-lain Tujuan (JIKA ADA)</label>
                <textarea 
                  placeholder="Sila nyatakan jika ada tujuan lain..."
                  className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm focus:ring-2 focus:ring-indigo-500 min-h-[100px] resize-none"
                  value={formData.otherPurpose}
                  onChange={e => setFormData({...formData, otherPurpose: e.target.value})}
                />
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-red-50 text-red-600 rounded-2xl flex items-start gap-3 text-xs font-medium"
                >
                  <AlertCircle size={16} className="shrink-0" />
                  {error}
                </motion.div>
              )}

              <button 
                type="submit"
                className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-sm shadow-xl shadow-indigo-100 active:scale-95 transition-transform mt-2"
              >
                Sahkan Tempahan
              </button>
            </form>
          </>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-4"
          >
            <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <ClipboardList size={32} />
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">Pengesahan Maklumat</h2>
            <p className="text-slate-500 text-sm mb-8">Adakah semua maklumat tempahan ini betul?</p>
            
            <div className="bg-slate-50 rounded-3xl p-6 text-left space-y-4 mb-8">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Guru</p>
                <p className="text-sm font-bold text-slate-700">{formData.teacherName}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Bilik</p>
                  <p className="text-sm font-bold text-slate-700">{selectedRoomData?.name}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Tarikh</p>
                  <p className="text-sm font-bold text-slate-700">{formData.date}</p>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Masa</p>
                <p className="text-sm font-bold text-slate-700">{formData.startTime} - {formData.endTime}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={handleFinalConfirm}
                className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-sm shadow-xl shadow-indigo-100 active:scale-95 transition-transform"
              >
                Betul
              </button>
              <button 
                onClick={() => setShowConfirm(false)}
                className="w-full bg-white text-slate-500 py-4 rounded-2xl font-bold text-sm border border-slate-100 active:scale-95 transition-transform"
              >
                Tidak
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}


function SlipModal({ booking, onClose }: { booking: Booking, onClose: () => void }) {
  const slipRef = useRef<HTMLDivElement>(null);
  const room = ROOMS.find(r => r.id === booking.roomId);

  const handleDownload = async () => {
    if (slipRef.current) {
      try {
        const dataUrl = await toPng(slipRef.current, { 
          pixelRatio: 4,
          cacheBust: true,
          style: {
            transform: 'scale(1)',
            transformOrigin: 'top left'
          }
        });
        const link = document.createElement('a');
        link.download = `tempahan-${booking.id}.png`;
        link.href = dataUrl;
        link.click();
      } catch (err) {
        console.error('Error downloading image:', err);
      }
    }
  };

  const handleShareImage = async () => {
    if (slipRef.current) {
      try {
        const dataUrl = await toPng(slipRef.current, { 
          pixelRatio: 4,
          cacheBust: true,
          style: {
            transform: 'scale(1)',
            transformOrigin: 'top left'
          }
        });
        const response = await fetch(dataUrl);
        const blob = await response.blob();
        const file = new File([blob], `tempahan-${booking.id}.png`, { type: 'image/png' });

        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'Slip Tempahan MyBilik',
            text: `Tempahan bilik ${room?.name} oleh ${booking.teacherName}`
          });
        } else {
          // Fallback if sharing is not supported
          handleDownload();
          alert('Imej telah dimuat turun. Sila kongsi secara manual.');
        }
      } catch (error) {
        console.error('Error sharing image:', error);
        handleDownload();
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6"
    >
      <div className="w-full max-w-sm">
        <div ref={slipRef} className="bg-white rounded-[40px] p-8 shadow-2xl relative overflow-hidden mb-6">
          <div className="absolute top-0 left-0 right-0 h-2 bg-indigo-600"></div>
          
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h2 className="text-xl font-bold text-slate-800">Tempahan Berjaya!</h2>
            <p className="text-slate-400 text-xs mt-1">ID: #{booking.id.toUpperCase()}</p>
          </div>

          <div className="space-y-6">
            <SlipItem label="NAMA GURU" value={booking.teacherName} icon={<User size={14} />} />
            <SlipItem label="BILIK" value={room?.name || ''} icon={<LayoutGrid size={14} />} />
            <div className="grid grid-cols-2 gap-4">
              <SlipItem label="TARIKH" value={booking.date} icon={<Calendar size={14} />} />
              <SlipItem label="MASA" value={`${booking.startTime} - ${booking.endTime}`} icon={<Clock size={14} />} />
            </div>
            {(booking.className || booking.subject) && (
              <div className="grid grid-cols-2 gap-4">
                {booking.className && <SlipItem label="KELAS" value={booking.className} icon={<Users size={14} />} />}
                {booking.subject && <SlipItem label="SUBJEK" value={booking.subject} icon={<BookOpen size={14} />} />}
              </div>
            )}
            {booking.otherPurpose && <SlipItem label="LAIN-LAIN" value={booking.otherPurpose} icon={<Plus size={14} />} />}
          </div>

          <div className="mt-8 pt-6 border-t border-dashed border-slate-100 flex flex-col items-center">
            <p className="text-[10px] text-slate-300 font-medium tracking-widest uppercase">MyBilik</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={handleShareImage}
            className="bg-indigo-600 text-white py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 active:scale-95 transition-transform"
          >
            <Share2 size={18} />
            Kongsi Imej
          </button>
          <button 
            onClick={handleDownload}
            className="bg-slate-800 text-white py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-slate-200 active:scale-95 transition-transform"
          >
            <Download size={18} />
            Simpan
          </button>
        </div>
        
        <button 
          onClick={onClose}
          className="w-full mt-4 text-white/60 text-sm font-medium py-2 hover:text-white transition-colors"
        >
          Tutup
        </button>
      </div>
    </motion.div>
  );
}

function SlipItem({ label, value, icon }: { label: string, value: string, icon: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 tracking-widest mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <span className="text-slate-400">{icon}</span>
        <p className="text-sm font-semibold text-slate-700">{value}</p>
      </div>
    </div>
  );
}

function LogView({ bookings, onDelete }: { bookings: Booking[], onDelete: (id: string) => void }) {
  const [filter, setFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'teacher' | 'room'>('date');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const formatDate = (dateStr: string) => {
    try {
      const [year, month, day] = dateStr.split('-');
      return `${day}/${month}/${year.substring(2)}`;
    } catch (e) {
      return dateStr;
    }
  };

  const filteredBookings = bookings.filter(b => {
    const room = ROOMS.find(r => r.id === b.roomId);
    const matchesSearch = b.teacherName.toLowerCase().includes(filter.toLowerCase()) || 
                         room?.name.toLowerCase().includes(filter.toLowerCase());
    const matchesDate = dateFilter ? b.date === dateFilter : true;
    return matchesSearch && matchesDate;
  }).sort((a, b) => {
    if (sortBy === 'date') {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return b.startTime.localeCompare(a.startTime);
    }
    if (sortBy === 'teacher') {
      return a.teacherName.localeCompare(b.teacherName);
    }
    if (sortBy === 'room') {
      const roomA = ROOMS.find(r => r.id === a.roomId)?.name || '';
      const roomB = ROOMS.find(r => r.id === b.roomId)?.name || '';
      return roomA.localeCompare(roomB);
    }
    return 0;
  });

  return (
    <div>
      <h2 className="text-xl font-bold text-slate-800 mb-6">Log Tempahan</h2>
      
      <div className="space-y-4 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Cari guru atau bilik..."
            className="w-full bg-white rounded-2xl py-4 pl-12 pr-4 text-sm shadow-sm border-none focus:ring-2 focus:ring-indigo-500"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="date" 
              className="w-full bg-white rounded-2xl py-4 pl-12 pr-4 text-sm shadow-sm border-none focus:ring-2 focus:ring-indigo-500"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
            />
          </div>
          {dateFilter && (
            <button 
              onClick={() => setDateFilter('')}
              className="bg-slate-100 text-slate-500 px-4 rounded-2xl text-xs font-bold active:scale-95 transition-transform"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mb-6">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Susun Mengikut</p>
        <div className="flex gap-2">
          <SortButton active={sortBy === 'date'} onClick={() => setSortBy('date')} label="Tarikh" />
          <SortButton active={sortBy === 'teacher'} onClick={() => setSortBy('teacher')} label="Guru" />
          <SortButton active={sortBy === 'room'} onClick={() => setSortBy('room')} label="Bilik" />
        </div>
      </div>

      <div className="space-y-4">
        {filteredBookings.length > 0 ? (
          filteredBookings.map(booking => {
            const room = ROOMS.find(r => r.id === booking.roomId);
            const Icon = room ? IconMap[room.icon] : ClipboardList;

            return (
              <div 
                key={booking.id} 
                onClick={() => setSelectedBooking(booking)}
                className="glass p-4 rounded-3xl flex items-center gap-4 relative group cursor-pointer active:scale-[0.99] transition-transform"
              >
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0", room?.color)}>
                  <Icon size={22} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-800 text-sm truncate">{booking.teacherName}</p>
                  </div>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {room?.name} • {booking.startTime} - {booking.endTime}
                    {booking.className && ` • ${booking.className}`}
                    {booking.subject && ` • ${booking.subject}`}
                  </p>
                  <div className="flex items-center gap-1 mt-2">
                    <Calendar size={10} className="text-slate-400" />
                    <p className="text-[10px] text-slate-400 font-bold">{formatDate(booking.date)}</p>
                  </div>
                </div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(booking.id);
                  }}
                  className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search size={32} />
            </div>
            <p className="text-slate-400 text-sm font-medium">Tiada rekod dijumpai</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedBooking && (
          <BookingDetailModal 
            booking={selectedBooking} 
            onClose={() => setSelectedBooking(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function BookingDetailModal({ booking, onClose }: { booking: Booking, onClose: () => void }) {
  const room = ROOMS.find(r => r.id === booking.roomId);
  
  const formatDate = (dateStr: string) => {
    try {
      const [year, month, day] = dateStr.split('-');
      return `${day}/${month}/${year.substring(2)}`;
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6"
    >
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-[40px] p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-2 bg-indigo-600"></div>
          
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-4">
              <ClipboardList size={32} />
            </div>
            <h2 className="text-xl font-bold text-slate-800">Maklumat Tempahan</h2>
          </div>

          <div className="space-y-6">
            <SlipItem label="NAMA GURU" value={booking.teacherName} icon={<User size={14} />} />
            <SlipItem label="BILIK" value={room?.name || ''} icon={<LayoutGrid size={14} />} />
            <div className="grid grid-cols-2 gap-4">
              <SlipItem label="TARIKH" value={formatDate(booking.date)} icon={<Calendar size={14} />} />
              <SlipItem label="MASA" value={`${booking.startTime} - ${booking.endTime}`} icon={<Clock size={14} />} />
            </div>
            {(booking.className || booking.subject) && (
              <div className="grid grid-cols-2 gap-4">
                {booking.className && <SlipItem label="KELAS" value={booking.className} icon={<Users size={14} />} />}
                {booking.subject && <SlipItem label="SUBJEK" value={booking.subject} icon={<BookOpen size={14} />} />}
              </div>
            )}
            {booking.otherPurpose && <SlipItem label="LAIN-LAIN" value={booking.otherPurpose} icon={<Plus size={14} />} />}
          </div>

          <button 
            onClick={onClose}
            className="w-full mt-10 bg-slate-800 text-white py-4 rounded-2xl font-bold text-sm active:scale-95 transition-transform"
          >
            Tutup
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function SortButton({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "px-4 py-2 rounded-xl text-[10px] font-bold transition-all active:scale-95",
        active ? "bg-indigo-600 text-white shadow-md shadow-indigo-100" : "bg-white text-slate-400 hover:text-slate-600"
      )}
    >
      {label}
    </button>
  );
}

function ReportView({ bookings }: { bookings: Booking[] }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const months = [
    'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
    'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'
  ];

  const years = [2024, 2025, 2026];

  const generateReport = (room: Room) => {
    const monthStr = selectedMonth.toString().padStart(2, '0');
    const roomBookings = bookings.filter(b => {
      const bDate = new Date(b.date);
      return b.roomId === room.id && 
             (bDate.getMonth() + 1) === selectedMonth && 
             bDate.getFullYear() === selectedYear;
    }).sort((a, b) => a.date.localeCompare(b.date));

    const doc = new jsPDF('p', 'mm', 'a4');
    
    // Header
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59); // slate-800
    doc.text('LAPORAN PENGGUNAAN BILIK KHAS', 105, 20, { align: 'center' });
    
    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229); // indigo-600
    doc.text(room.name.toUpperCase(), 105, 30, { align: 'center' });
    
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.line(20, 35, 190, 35);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`Bulan: ${months[selectedMonth - 1]} ${selectedYear}`, 20, 45);
    doc.text(`Tarikh Laporan: ${new Date().toLocaleDateString('ms-MY')}`, 190, 45, { align: 'right' });

    // Table
    const tableData = roomBookings.map((b, index) => [
      index + 1,
      b.date,
      `${b.startTime} - ${b.endTime}`,
      b.teacherName,
      b.className || '-',
      b.subject || '-',
      b.otherPurpose || '-'
    ]);

    autoTable(doc, {
      startY: 55,
      head: [['No', 'Tarikh', 'Masa', 'Nama Guru', 'Kelas', 'Subjek', 'Tujuan']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 3, font: 'helvetica' },
      columnStyles: {
        0: { cellWidth: 10 },
        1: { cellWidth: 22 },
        2: { cellWidth: 28 },
        3: { cellWidth: 35 },
        4: { cellWidth: 20 },
        5: { cellWidth: 25 },
        6: { cellWidth: 'auto' }
      },
      didDrawPage: (data) => {
        // Footer on each page
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184); // slate-400
        doc.text(`Halaman ${data.pageNumber}`, 105, 285, { align: 'center' });
      }
    });

    const finalY = (doc as any).lastAutoTable.finalY || 55;
    
    if (roomBookings.length === 0) {
      doc.setFontSize(12);
      doc.setTextColor(148, 163, 184);
      doc.text('Tiada rekod tempahan untuk bulan ini.', 105, 70, { align: 'center' });
    } else {
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text(`Jumlah Penggunaan: ${roomBookings.length} kali`, 20, finalY + 15);
    }
    
    doc.save(`Laporan_${room.name.replace(/\s+/g, '_')}_${months[selectedMonth - 1]}_${selectedYear}.pdf`);
  };

  // Calculate room popularity
  const roomCounts = bookings.reduce((acc, b) => {
    acc[b.roomId] = (acc[b.roomId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalBookings = bookings.length || 1;

  // Get top 5 rooms
  const topRooms = ROOMS.map(room => ({
    ...room,
    count: roomCounts[room.id] || 0,
    percentage: Math.round(((roomCounts[room.id] || 0) / totalBookings) * 100)
  })).sort((a, b) => b.count - a.count).slice(0, 5);

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold text-slate-800">Halaman Laporan</h2>

      <section>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Muat Turun Laporan Bulanan (PDF)</h3>
        <div className="glass p-6 rounded-3xl space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Bulan</label>
              <select 
                className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-xs focus:ring-2 focus:ring-indigo-500 appearance-none"
                value={selectedMonth}
                onChange={e => setSelectedMonth(parseInt(e.target.value))}
              >
                {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Tahun</label>
              <select 
                className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-xs focus:ring-2 focus:ring-indigo-500 appearance-none"
                value={selectedYear}
                onChange={e => setSelectedYear(parseInt(e.target.value))}
              >
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pilih Bilik Untuk Laporan</p>
            <div className="grid grid-cols-1 gap-2">
              {ROOMS.map(room => (
                <button
                  key={room.id}
                  onClick={() => generateReport(room)}
                  className="flex items-center justify-between p-3 bg-white rounded-2xl hover:bg-indigo-50 transition-colors group border border-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", room.color)}>
                      {React.createElement(IconMap[room.icon] || LayoutGrid, { size: 16 })}
                    </div>
                    <span className="text-xs font-bold text-slate-700">{room.name}</span>
                  </div>
                  <Download size={16} className="text-slate-300 group-hover:text-indigo-600 transition-colors" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Populariti Bilik (Top 5)</h3>
        <div className="space-y-5">
          {topRooms.map(room => {
            const Icon = IconMap[room.icon] || LayoutGrid;

            return (
              <div key={room.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={cn("p-1.5 rounded-lg", room.color)}>
                      <Icon size={14} />
                    </div>
                    <span className="text-xs font-bold text-slate-700">{room.name}</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{room.count} Kali ({room.percentage}%)</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${room.percentage}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={cn("h-full rounded-full", room.color.split(' ')[0].replace('bg-', 'bg-').replace('-100', '-500'))}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-slate-900 rounded-3xl p-6 text-white pb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400">
            <BarChart3 size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Penggunaan</p>
            <p className="text-2xl font-bold">{bookings.length}</p>
          </div>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Data ini menunjukkan keberkesanan penggunaan fasiliti sekolah sepanjang tempoh aplikasi ini digunakan.
        </p>
      </section>
    </div>
  );
}

function ConfirmModal({ title, message, onConfirm, onCancel }: { 
  title: string, 
  message: string, 
  onConfirm: () => void, 
  onCancel: () => void 
}) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ willChange: 'opacity' }}
      className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        style={{ willChange: 'transform, opacity' }}
        className="bg-white w-full max-w-xs rounded-[32px] p-6 shadow-2xl text-center"
      >
        <div className="w-12 h-12 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Trash2 size={24} />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
        <p className="text-sm text-slate-500 mb-6">{message}</p>
        <div className="flex gap-3">
          <button 
            onClick={onCancel}
            className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs active:scale-95 transition-transform"
          >
            Batal
          </button>
          <button 
            onClick={onConfirm}
            className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold text-xs shadow-lg shadow-red-100 active:scale-95 transition-transform"
          >
            Padam
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function AlertModal({ message, onClose }: { message: string, onClose: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ willChange: 'opacity' }}
      className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        style={{ willChange: 'transform, opacity' }}
        className="bg-white w-full max-w-xs rounded-[32px] p-6 shadow-2xl text-center"
      >
        <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={24} />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-2">Makluman</h3>
        <p className="text-sm text-slate-500 mb-6">{message}</p>
        <button 
          onClick={onClose}
          className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-indigo-100 active:scale-95 transition-transform"
        >
          Tutup
        </button>
      </motion.div>
    </motion.div>
  );
}


// Skrin kod akses sekolah. Kod ditetapkan oleh pentadbir di Netlify (ACCESS_CODE)
// dan dikongsi dengan guru sahaja.
function AccessGate({ onSuccess }: { onSuccess: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setChecking(true);
    setError(null);
    setAccessCode(code.trim());
    try {
      const res = await apiFetch('/api/semak');
      if (res.ok) {
        onSuccess();
      } else {
        setAccessCode(null);
        setError(res.status === 401 ? 'Kod akses tidak sah.' : 'Pelayan tidak dapat dihubungi.');
      }
    } catch {
      setAccessCode(null);
      setError('Pelayan tidak dapat dihubungi.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto flex flex-col items-center justify-center p-6">
      <h1 className="text-2xl font-bold text-slate-800 tracking-tight">MyBilik</h1>
      <p className="text-slate-500 text-sm mb-8 text-center">Tempahan Bilik Khas {SCHOOL_NAME}</p>
      <form onSubmit={handleSubmit} className="w-full bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">Kod Akses Sekolah</label>
        <input
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:border-slate-400"
          placeholder="Dapatkan kod daripada pentadbir"
          autoFocus
        />
        {error && <p className="text-xs font-bold text-red-500">{error}</p>}
        <button
          type="submit"
          disabled={checking || !code.trim()}
          className="w-full py-3 bg-slate-800 text-white rounded-xl font-bold text-sm disabled:opacity-50"
        >
          {checking ? 'Menyemak...' : 'Masuk'}
        </button>
      </form>
      <a href="/privasi.html" className="mt-6 text-xs font-bold text-slate-400 hover:text-slate-600">Notis Privasi</a>
    </div>
  );
}
