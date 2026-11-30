/**
 * Định dạng ngày giờ chuẩn Việt Nam (dd/MM/yyyy HH:mm).
 */
export const formatDateTime = (dateValue) => {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

/**
 * Chuyển đổi đối tượng Date sang chuỗi gán cho thẻ <input type="datetime-local" />.
 */
export const toDateTimeLocalValue = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';

  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

/**
 * Định dạng số giây đếm ngược sang chuỗi HH:MM:SS hoặc MM:SS.
 */
export const formatCountdown = (totalSeconds = 0) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  const pad = (num) => String(num).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
};

/**
 * Định dạng thời gian làm bài dễ đọc (VD: "10 phút 15 giây").
 */
export const formatDurationText = (totalSeconds = 0) => {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} giây`;
  if (secs === 0) return `${mins} phút`;
  return `${mins}p ${secs}s`;
};

export const DIFFICULTY_META = {
  easy: { label: 'Dễ', variant: 'emerald' },
  medium: { label: 'Trung bình', variant: 'amber' },
  hard: { label: 'Khó', variant: 'rose' },
};

export const ROLE_META = {
  student: { label: 'Thí sinh', variant: 'indigo' },
  instructor: { label: 'Giảng viên', variant: 'violet' },
  admin: { label: 'Quản trị viên', variant: 'rose' },
};

export const WINDOW_STATUS_META = {
  open: { label: 'Đang mở thi', variant: 'emerald' },
  upcoming: { label: 'Sắp mở', variant: 'amber' },
  closed: { label: 'Đã đóng', variant: 'slate' },
};
