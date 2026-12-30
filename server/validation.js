const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10}$/;
const PINCODE_REGEX = /^\d{6}$/;

export function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeDigits(value) {
  return cleanString(value).replace(/\D/g, '');
}

export function validateStudentPayload(body = {}, options = {}) {
  const { requirePassword = false } = options;
  const errors = {};

  const password = typeof body.password === 'string' ? body.password : '';
  const confirmPassword = typeof body.confirm_password === 'string' ? body.confirm_password : '';

  const data = {
    roll_number: cleanString(body.roll_number),
    first_name: cleanString(body.first_name),
    last_name: cleanString(body.last_name),
    email: cleanString(body.email).toLowerCase(),
    phone: normalizeDigits(body.phone),
    alternate_phone: normalizeDigits(body.alternate_phone),
    dob: cleanString(body.dob),
    gender: cleanString(body.gender),
    blood_group: cleanString(body.blood_group),
    category: cleanString(body.category),
    nationality: cleanString(body.nationality) || 'Indian',
    id_number: cleanString(body.id_number),
    address: cleanString(body.address),
    city: cleanString(body.city),
    state: cleanString(body.state),
    pincode: normalizeDigits(body.pincode),
    country: cleanString(body.country) || 'India',
    father_name: cleanString(body.father_name),
    mother_name: cleanString(body.mother_name),
    guardian_phone: normalizeDigits(body.guardian_phone),
    guardian_occupation: cleanString(body.guardian_occupation),
    course: cleanString(body.course),
    branch: cleanString(body.branch),
    semester: cleanString(body.semester),
    admission_date: cleanString(body.admission_date),
    percentage:
      body.percentage === '' || body.percentage === null || body.percentage === undefined
        ? null
        : Number(body.percentage),
    skills: Array.isArray(body.skills)
      ? body.skills.map((s) => cleanString(s)).filter(Boolean).join(', ')
      : cleanString(body.skills),
    bio: cleanString(body.bio),
  };

  if (!data.first_name) errors.first_name = 'First name is required.';
  if (!data.last_name) errors.last_name = 'Last name is required.';

  if (!data.email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(data.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (requirePassword) {
    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    if (password && body.confirm_password !== undefined && password !== confirmPassword) {
      errors.confirm_password = 'Passwords do not match.';
    }
  }

  if (!data.phone) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_REGEX.test(data.phone)) {
    errors.phone = 'Phone number must be 10 digits.';
  }

  if (data.alternate_phone && !PHONE_REGEX.test(data.alternate_phone)) {
    errors.alternate_phone = 'Alternate phone number must be 10 digits.';
  }

  if (!data.dob) {
    errors.dob = 'Date of birth is required.';
  } else {
    const dobDate = new Date(data.dob);
    if (Number.isNaN(dobDate.getTime()) || dobDate > new Date()) {
      errors.dob = 'Please enter a valid past date of birth.';
    }
  }

  if (!data.gender) errors.gender = 'Please select a gender.';
  if (!data.address) errors.address = 'Street address is required.';
  if (!data.city) errors.city = 'City is required.';
  if (!data.state) errors.state = 'State is required.';

  if (!data.pincode) {
    errors.pincode = 'PIN code is required.';
  } else if (!PINCODE_REGEX.test(data.pincode)) {
    errors.pincode = 'PIN code must be 6 digits.';
  }

  if (!data.father_name) errors.father_name = "Father's / Guardian's name is required.";

  if (data.guardian_phone && !PHONE_REGEX.test(data.guardian_phone)) {
    errors.guardian_phone = 'Guardian phone number must be 10 digits.';
  }

  if (!data.course) errors.course = 'Please select a course.';
  if (!data.semester) errors.semester = 'Please select a semester/year.';

  if (data.percentage !== null) {
    if (Number.isNaN(data.percentage) || data.percentage < 0 || data.percentage > 100) {
      errors.percentage = 'Percentage must be between 0 and 100.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data,
    password,
  };
}
