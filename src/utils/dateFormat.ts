export const formatTime = (dateInput: any) => {
  try {
    if (dateInput === null || dateInput === undefined || dateInput === '') return '방금';

    let date: Date;
    if (typeof dateInput === 'string') {
      date = new Date(dateInput);
    } else if (typeof dateInput === 'number') {
      date = dateInput > 1000000000000 ? new Date(dateInput) : new Date(dateInput * 1000);
    } else if (dateInput instanceof Date) {
      date = dateInput;
    } else {
      date = new Date(String(dateInput));
    }

    if (isNaN(date.getTime())) return '방금';

    return date.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '방금';
  }
};

export const formatDateHeader = (dateInput: any) => {
  try {
    if (dateInput === null || dateInput === undefined || dateInput === '') return '오늘';

    let date: Date;
    if (typeof dateInput === 'string') {
      date = new Date(dateInput);
    } else if (typeof dateInput === 'number') {
      date = dateInput > 1000000000000 ? new Date(dateInput) : new Date(dateInput * 1000);
    } else if (dateInput instanceof Date) {
      date = dateInput;
    } else {
      date = new Date(String(dateInput));
    }

    if (isNaN(date.getTime())) return '오늘';

    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffInDays === 0) return '오늘';
    if (diffInDays === 1) return '어제';

    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return '오늘';
  }
};

export const shouldShowDateHeader = (
  currentDate: string | number | Date,
  previousDate?: string | number | Date
) => {
  if (!previousDate) return true;
  if (!currentDate) return false;

  try {
    const current = new Date(currentDate);
    const previous = new Date(previousDate);
    if (isNaN(current.getTime()) || isNaN(previous.getTime())) return false;
    return current.toDateString() !== previous.toDateString();
  } catch {
    return false;
  }
};

