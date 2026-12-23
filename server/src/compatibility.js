export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

// Red cell compatibility: recipient group -> donor groups that can give to it
const DONORS_FOR = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': BLOOD_GROUPS,
};

export const compatibleDonors = (group) => DONORS_FOR[group] ?? [];

// Minimum gap used by this app. Real eligibility is decided by the blood bank.
export const GAP_DAYS = 90;

export function isEligible(lastDonation, now = new Date()) {
  if (!lastDonation) return true;
  return now - new Date(lastDonation) >= GAP_DAYS * 24 * 60 * 60 * 1000;
}
