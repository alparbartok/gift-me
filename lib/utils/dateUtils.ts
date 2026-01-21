/**
 * Calculate days until a date (typically a birthday)
 * Takes into account that birthdays repeat yearly
 */
export const daysUntilDate = (targetDate: Date): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Get the birthday this year
  const birthdayThisYear = new Date(
    today.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate()
  );
  birthdayThisYear.setHours(0, 0, 0, 0);

  // If the birthday has already passed this year, use next year's
  if (birthdayThisYear < today) {
    birthdayThisYear.setFullYear(birthdayThisYear.getFullYear() + 1);
  }

  const diffTime = birthdayThisYear.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays;
};

/**
 * Check if a birthday is coming up within X days
 */
export const isBirthdayComingUp = (
  birthday: Date,
  withinDays: number
): boolean => {
  const days = daysUntilDate(birthday);
  return days >= 0 && days <= withinDays;
};

/**
 * Format a date for display
 */
export const formatDate = (date: Date, includeYear = false): string => {
  const options: Intl.DateTimeFormatOptions = {
    month: "long",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
  };

  return date.toLocaleDateString("en-US", options);
};

/**
 * Format a birthday (no year shown for privacy)
 */
export const formatBirthday = (birthday: Date): string => {
  return formatDate(birthday, false);
};

/**
 * Get relative time string (e.g., "2 days from now", "yesterday")
 */
export const getRelativeTimeString = (date: Date): string => {
  const now = new Date();
  const diffTime = date.getTime() - now.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return "Today";
  } else if (diffDays === 1) {
    return "Tomorrow";
  } else if (diffDays === -1) {
    return "Yesterday";
  } else if (diffDays > 1 && diffDays <= 7) {
    return `In ${diffDays} days`;
  } else if (diffDays < -1 && diffDays >= -7) {
    return `${Math.abs(diffDays)} days ago`;
  } else {
    return formatDate(date, true);
  }
};

/**
 * Get age from birthday
 */
export const getAge = (birthday: Date): number => {
  const today = new Date();
  let age = today.getFullYear() - birthday.getFullYear();
  const monthDiff = today.getMonth() - birthday.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthday.getDate())
  ) {
    age--;
  }

  return age;
};
