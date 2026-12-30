export type Room = {
  id: string;
  name: string;
  icon: string;
  color: string;
  isMaintenance?: boolean;
};

export type TimeSlot = {
  id: string;
  label: string;
};

export type Booking = {
  id: string;
  teacherName: string;
  roomId: string;
  date: string;
  startTime: string;
  endTime: string;
  purpose?: string;
  className?: string;
  subject?: string;
  otherPurpose?: string;
  createdAt: number;
};

export type NavItem = 'home' | 'log' | 'report';
