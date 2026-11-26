/**
 * Date formatting in Indian Standard Format (DD/MM/YYYY)
 */

export const formatIndianDate = (date) => {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

export const formatIndianDateTime = (date) => {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const formattedHours = String(hours).padStart(2, '0');

  return `${day}/${month}/${year}, ${formattedHours}:${minutes} ${ampm}`;
};

export const formatIndianTimeOnly = (date) => {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const formattedHours = String(hours).padStart(2, '0');
  return `${formattedHours}:${minutes} ${ampm}`;
};

export const getTodayInputFormat = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getOverdueDays = (deadline, status) => {
  if (!deadline || status === 'Completed') return 0;
  const deadlineDate = new Date(deadline);
  if (isNaN(deadlineDate.getTime())) return 0;

  const now = new Date();
  deadlineDate.setHours(23, 59, 59, 999);

  if (now > deadlineDate) {
    const diffTime = Math.abs(now - deadlineDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
};

/**
 * Auto-calculates remaining countdown time from deadline in exact format:
 * "3 days 14 hours and 28 min" or "Overdue: 2 days 5 hours and 10 min"
 */
export const formatRemainingTime = (deadlineDate, status, fallbackDate = null) => {
  if (status === 'Completed') {
    return {
      formatted: 'Completed',
      isOverdue: false,
      isCompleted: true,
    };
  }

  const target = deadlineDate || fallbackDate;
  if (!target) {
    return {
      formatted: 'No Deadline',
      isOverdue: false,
      isMissing: true,
    };
  }

  const deadline = new Date(target);
  if (isNaN(deadline.getTime())) {
    return {
      formatted: 'No Deadline',
      isOverdue: false,
      isMissing: true,
    };
  }

  // If time part is not explicitly set, default to end of day 23:59:59
  const hasSpecificTime = deadline.getHours() !== 0 || deadline.getMinutes() !== 0;
  if (!hasSpecificTime) {
    deadline.setHours(23, 59, 59, 999);
  }

  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();

  if (diffMs <= 0) {
    // Overdue / Time exceeded
    const overdueMs = Math.abs(diffMs);
    const totalMinutes = Math.floor(overdueMs / (1000 * 60));
    const days = Math.floor(totalMinutes / (24 * 60));
    const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
    const mins = totalMinutes % 60;

    let text = '';
    if (days > 0) {
      text = `Overdue: ${days} day${days > 1 ? 's' : ''} ${hours} hour${hours > 1 ? 's' : ''} and ${mins} min`;
    } else if (hours > 0) {
      text = `Overdue: ${hours} hour${hours > 1 ? 's' : ''} and ${mins} min`;
    } else {
      text = `Overdue: ${mins} min`;
    }

    return {
      formatted: text,
      isOverdue: true,
      days,
      hours,
      mins,
    };
  }

  // Future remaining countdown
  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;

  let text = '';
  if (days > 0) {
    text = `${days} day${days > 1 ? 's' : ''} ${hours} hour${hours > 1 ? 's' : ''} and ${mins} min`;
  } else if (hours > 0) {
    text = `${hours} hour${hours > 1 ? 's' : ''} and ${mins} min`;
  } else {
    text = `${mins} min`;
  }

  return {
    formatted: text,
    isOverdue: false,
    days,
    hours,
    mins,
  };
};

/**
 * Calculates duration a task has been sitting in its current status
 * (Pending / Work in Progress / New) without work or progress.
 * e.g. "4 days 20 hours and 25 min"
 */
export const formatTimeInStatus = (task) => {
  if (!task) return { formatted: '-', durationMs: 0, stageText: '-' };

  const now = new Date();
  let statusDate = null;
  let stageText = '';

  if (task.status === 'Pending') {
    statusDate = task.statusSince || task.plannedStartDate || task.createdAt;
    stageText = 'Lying in Pending (No Work)';
  } else if (task.status === 'Work in Progress') {
    statusDate = task.statusSince || task.actualStartDate || task.plannedStartDate || task.createdAt;
    stageText = 'In Process (Work Stalled)';
  } else if (task.status === 'Finish' || task.status === 'Finished') {
    statusDate = task.finishedAt || task.statusSince || task.actualStartDate || task.createdAt;
    stageText = 'In Finish (Awaiting Approval)';
  } else if (task.status === 'New') {
    statusDate = task.statusSince || task.createdAt;
    stageText = 'In New (Not Started)';
  } else if (task.status === 'Completed') {
    return { formatted: 'Completed', durationMs: 0, stageText: 'Completed' };
  } else {
    statusDate = task.statusSince || task.createdAt;
    stageText = `In ${task.status}`;
  }

  if (!statusDate) {
    return { formatted: 'Not Available', durationMs: 0, stageText: '' };
  }

  const d = new Date(statusDate);
  if (isNaN(d.getTime())) {
    return { formatted: 'Not Available', durationMs: 0, stageText: '' };
  }

  const diffMs = Math.max(0, now.getTime() - d.getTime());
  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;

  let formatted = '';
  if (days > 0) {
    formatted = `${days} day${days > 1 ? 's' : ''} ${hours} hour${hours > 1 ? 's' : ''} and ${mins} min`;
  } else if (hours > 0) {
    formatted = `${hours} hour${hours > 1 ? 's' : ''} and ${mins} min`;
  } else {
    formatted = `${mins} min`;
  }

  return {
    formatted,
    days,
    hours,
    mins,
    durationMs: diffMs,
    stageText,
    sinceDate: d,
  };
};
