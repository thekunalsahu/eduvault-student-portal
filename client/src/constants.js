export const EMPTY_STUDENT = {
  roll_number: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  alternate_phone: '',
  dob: '',
  gender: '',
  blood_group: '',
  category: '',
  nationality: 'Indian',
  id_number: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
  father_name: '',
  mother_name: '',
  guardian_phone: '',
  guardian_occupation: '',
  course: '',
  branch: '',
  semester: '',
  admission_date: '',
  percentage: '',
  skills: '',
  bio: '',
};

export const COURSES = [
  'B.Tech',
  'BCA',
  'B.Sc',
  'B.Com',
  'BA',
  'BBA',
  'M.Tech',
  'MCA',
  'M.Sc',
  'MBA',
  'Diploma',
  'Other',
];

export const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
  'Year 1',
  'Year 2',
  'Year 3',
];

export const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Other'];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Other',
];

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(firstName = '', lastName = '') {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'ST';
}
