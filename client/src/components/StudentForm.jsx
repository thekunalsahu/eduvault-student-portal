import { useEffect, useState } from 'react';
import {
  BLOOD_GROUPS,
  CATEGORIES,
  COURSES,
  EMPTY_STUDENT,
  GENDERS,
  INDIAN_STATES,
  SEMESTERS,
} from '../constants.js';
import { updateMyDetails, updateStudent } from '../api.js';
import { Icon } from './Icons.jsx';

function Field({ label, name, required = false, error, hint, children, span = 1 }) {
  return (
    <div className={`form-field ${span === 2 ? 'span-2' : ''} ${span === 3 ? 'span-3' : ''}`}>
      <label htmlFor={name}>
        {label}
        {required && <span className="required-mark">*</span>}
      </label>
      {children}
      {error ? (
        <span className="field-error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="field-hint">{hint}</span>
      ) : null}
    </div>
  );
}

export default function StudentForm({
  editingStudent,
  mode = 'teacher', // 'self' (PUT /api/me) | 'teacher' (PUT /api/students/:id)
  onSaved,
  onCancelEdit,
  onNotify,
}) {
  const [form, setForm] = useState(EMPTY_STUDENT);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    if (editingStudent) {
      setForm({
        ...EMPTY_STUDENT,
        ...editingStudent,
        percentage:
          editingStudent.percentage === null || editingStudent.percentage === undefined
            ? ''
            : String(editingStudent.percentage),
      });
    } else {
      setForm(EMPTY_STUDENT);
    }
    setErrors({});
    setSkillInput('');
  }, [editingStudent]);

  const skillList = form.skills
    ? form.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function addSkill(raw) {
    const cleaned = raw.trim().replace(/,$/, '');
    if (!cleaned) return;
    if (!skillList.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setForm((prev) => ({ ...prev, skills: [...skillList, cleaned].join(', ') }));
    }
    setSkillInput('');
  }

  function handleSkillKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(skillInput);
    }
  }

  function removeSkill(target) {
    setForm((prev) => ({
      ...prev,
      skills: skillList.filter((s) => s !== target).join(', '),
    }));
  }

  function validateClient() {
    const nextErrors = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRe = /^\d{10}$/;
    const pinRe = /^\d{6}$/;

    if (!form.first_name.trim()) nextErrors.first_name = 'First name is required.';
    if (!form.last_name.trim()) nextErrors.last_name = 'Last name is required.';

    if (!form.email.trim()) nextErrors.email = 'Email address is required.';
    else if (!emailRe.test(form.email.trim())) nextErrors.email = 'Enter a valid email address.';

    const phoneDigits = String(form.phone || '').replace(/\D/g, '');
    if (!phoneDigits) nextErrors.phone = 'Phone number is required.';
    else if (!phoneRe.test(phoneDigits)) nextErrors.phone = 'Phone number must be 10 digits.';

    const altDigits = String(form.alternate_phone || '').replace(/\D/g, '');
    if (altDigits && !phoneRe.test(altDigits)) {
      nextErrors.alternate_phone = 'Alternate phone must be 10 digits.';
    }

    if (!form.dob) nextErrors.dob = 'Date of birth is required.';
    if (!form.gender) nextErrors.gender = 'Please select a gender.';
    if (!form.address.trim()) nextErrors.address = 'Street address is required.';
    if (!form.city.trim()) nextErrors.city = 'City is required.';
    if (!form.state.trim()) nextErrors.state = 'State is required.';

    const pinDigits = String(form.pincode || '').replace(/\D/g, '');
    if (!pinDigits) nextErrors.pincode = 'PIN code is required.';
    else if (!pinRe.test(pinDigits)) nextErrors.pincode = 'PIN code must be 6 digits.';

    if (!form.father_name.trim()) nextErrors.father_name = "Father's / Guardian's name is required.";

    const gPhoneDigits = String(form.guardian_phone || '').replace(/\D/g, '');
    if (gPhoneDigits && !phoneRe.test(gPhoneDigits)) {
      nextErrors.guardian_phone = 'Guardian phone must be 10 digits.';
    }

    if (!form.course) nextErrors.course = 'Please select a course.';
    if (!form.semester) nextErrors.semester = 'Please select a semester/year.';

    if (form.percentage !== '') {
      const num = Number(form.percentage);
      if (Number.isNaN(num) || num < 0 || num > 100) {
        nextErrors.percentage = 'Percentage must be between 0 and 100.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    let payload = { ...form };
    if (skillInput.trim()) {
      const merged = [...skillList];
      if (!merged.some((s) => s.toLowerCase() === skillInput.trim().toLowerCase())) {
        merged.push(skillInput.trim());
      }
      payload.skills = merged.join(', ');
    }

    if (!validateClient()) {
      onNotify('Please fix the highlighted errors before saving.', 'error');
      const firstError = document.querySelector('.field-error');
      if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSubmitting(true);
    try {
      const response =
        mode === 'self'
          ? await updateMyDetails(payload)
          : await updateStudent(editingStudent.id, payload);

      onNotify(response.message, 'success');
      onSaved(response.student);
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length > 0) {
        setErrors(err.errors);
      }
      onNotify(err.message || 'Could not update student details.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    if (editingStudent) {
      setForm({
        ...EMPTY_STUDENT,
        ...editingStudent,
        percentage:
          editingStudent.percentage === null || editingStudent.percentage === undefined
            ? ''
            : String(editingStudent.percentage),
      });
    }
    setErrors({});
    setSkillInput('');
  }

  return (
    <form className="student-form animate-rise" onSubmit={handleSubmit} noValidate>
      <div className="form-banner">
        <div>
          <h2>
            {mode === 'self'
              ? 'Edit My Student Details'
              : `Edit Student: ${editingStudent?.first_name} ${editingStudent?.last_name}`}
          </h2>
          <p>
            {mode === 'self'
              ? 'Changes are saved only to your verified account via PUT /api/me.'
              : `Updating student #${editingStudent?.id} via PUT /api/students/${editingStudent?.id}`}
          </p>
        </div>
        {onCancelEdit && (
          <button type="button" className="btn btn-ghost" onClick={onCancelEdit}>
            <Icon name="x" size={16} /> Cancel
          </button>
        )}
      </div>

      {/* Section 1: Personal */}
      <section className="form-section">
        <div className="section-header">
          <span className="section-icon">
            <Icon name="user" size={18} />
          </span>
          <div>
            <h3>Personal Information</h3>
            <p>Identity and personal profile details</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="First Name" name="first_name" required error={errors.first_name}>
            <input
              id="first_name"
              name="first_name"
              type="text"
              value={form.first_name}
              onChange={handleChange}
              className={errors.first_name ? 'input-error' : ''}
            />
          </Field>

          <Field label="Last Name" name="last_name" required error={errors.last_name}>
            <input
              id="last_name"
              name="last_name"
              type="text"
              value={form.last_name}
              onChange={handleChange}
              className={errors.last_name ? 'input-error' : ''}
            />
          </Field>

          <Field label="Roll Number" name="roll_number" error={errors.roll_number}>
            <input
              id="roll_number"
              name="roll_number"
              type="text"
              value={form.roll_number}
              onChange={handleChange}
              className={errors.roll_number ? 'input-error' : ''}
            />
          </Field>

          <Field label="Date of Birth" name="dob" required error={errors.dob}>
            <input
              id="dob"
              name="dob"
              type="date"
              value={form.dob}
              onChange={handleChange}
              className={errors.dob ? 'input-error' : ''}
            />
          </Field>

          <Field label="Gender" name="gender" required error={errors.gender}>
            <select
              id="gender"
              name="gender"
              value={form.gender}
              onChange={handleChange}
              className={errors.gender ? 'input-error' : ''}
            >
              <option value="">Select gender</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Blood Group" name="blood_group">
            <select id="blood_group" name="blood_group" value={form.blood_group} onChange={handleChange}>
              <option value="">Select blood group</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Category" name="category">
            <select id="category" name="category" value={form.category} onChange={handleChange}>
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Nationality" name="nationality">
            <input
              id="nationality"
              name="nationality"
              type="text"
              value={form.nationality}
              onChange={handleChange}
            />
          </Field>

          <Field label="Aadhar / Govt ID Number" name="id_number">
            <input
              id="id_number"
              name="id_number"
              type="text"
              value={form.id_number}
              onChange={handleChange}
            />
          </Field>
        </div>
      </section>

      {/* Section 2: Contact */}
      <section className="form-section">
        <div className="section-header">
          <span className="section-icon">
            <Icon name="phone" size={18} />
          </span>
          <div>
            <h3>Contact Details</h3>
            <p>Email address and phone numbers</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Email Address" name="email" required error={errors.email}>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              className={errors.email ? 'input-error' : ''}
            />
          </Field>

          <Field label="Phone Number" name="phone" required error={errors.phone}>
            <input
              id="phone"
              name="phone"
              type="tel"
              maxLength={12}
              value={form.phone}
              onChange={handleChange}
              className={errors.phone ? 'input-error' : ''}
            />
          </Field>

          <Field label="Alternate Phone Number" name="alternate_phone" error={errors.alternate_phone}>
            <input
              id="alternate_phone"
              name="alternate_phone"
              type="tel"
              maxLength={12}
              value={form.alternate_phone}
              onChange={handleChange}
              className={errors.alternate_phone ? 'input-error' : ''}
            />
          </Field>
        </div>
      </section>

      {/* Section 3: Address */}
      <section className="form-section">
        <div className="section-header">
          <span className="section-icon">
            <Icon name="map-pin" size={18} />
          </span>
          <div>
            <h3>Address Details</h3>
            <p>Current residential address</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Street / House Address" name="address" required error={errors.address} span={3}>
            <input
              id="address"
              name="address"
              type="text"
              value={form.address}
              onChange={handleChange}
              className={errors.address ? 'input-error' : ''}
            />
          </Field>

          <Field label="City" name="city" required error={errors.city}>
            <input
              id="city"
              name="city"
              type="text"
              value={form.city}
              onChange={handleChange}
              className={errors.city ? 'input-error' : ''}
            />
          </Field>

          <Field label="State" name="state" required error={errors.state}>
            <select
              id="state"
              name="state"
              value={form.state}
              onChange={handleChange}
              className={errors.state ? 'input-error' : ''}
            >
              <option value="">Select state</option>
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </Field>

          <Field label="PIN Code" name="pincode" required error={errors.pincode}>
            <input
              id="pincode"
              name="pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={form.pincode}
              onChange={handleChange}
              className={errors.pincode ? 'input-error' : ''}
            />
          </Field>

          <Field label="Country" name="country">
            <input
              id="country"
              name="country"
              type="text"
              value={form.country}
              onChange={handleChange}
            />
          </Field>
        </div>
      </section>

      {/* Section 4: Family */}
      <section className="form-section">
        <div className="section-header">
          <span className="section-icon">
            <Icon name="home" size={18} />
          </span>
          <div>
            <h3>Parent / Guardian Details</h3>
            <p>Emergency contact and family information</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Father's / Guardian's Name" name="father_name" required error={errors.father_name}>
            <input
              id="father_name"
              name="father_name"
              type="text"
              value={form.father_name}
              onChange={handleChange}
              className={errors.father_name ? 'input-error' : ''}
            />
          </Field>

          <Field label="Mother's Name" name="mother_name">
            <input
              id="mother_name"
              name="mother_name"
              type="text"
              value={form.mother_name}
              onChange={handleChange}
            />
          </Field>

          <Field label="Guardian Phone" name="guardian_phone" error={errors.guardian_phone}>
            <input
              id="guardian_phone"
              name="guardian_phone"
              type="tel"
              maxLength={12}
              value={form.guardian_phone}
              onChange={handleChange}
              className={errors.guardian_phone ? 'input-error' : ''}
            />
          </Field>

          <Field label="Guardian Occupation" name="guardian_occupation">
            <input
              id="guardian_occupation"
              name="guardian_occupation"
              type="text"
              value={form.guardian_occupation}
              onChange={handleChange}
            />
          </Field>
        </div>
      </section>

      {/* Section 5: Academic */}
      <section className="form-section">
        <div className="section-header">
          <span className="section-icon">
            <Icon name="book" size={18} />
          </span>
          <div>
            <h3>Academic &amp; Additional Details</h3>
            <p>Program enrollment, performance, and skills</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Course / Program" name="course" required error={errors.course}>
            <select
              id="course"
              name="course"
              value={form.course}
              onChange={handleChange}
              className={errors.course ? 'input-error' : ''}
            >
              <option value="">Select course</option>
              {COURSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Branch / Specialization" name="branch">
            <input id="branch" name="branch" type="text" value={form.branch} onChange={handleChange} />
          </Field>

          <Field label="Semester / Year" name="semester" required error={errors.semester}>
            <select
              id="semester"
              name="semester"
              value={form.semester}
              onChange={handleChange}
              className={errors.semester ? 'input-error' : ''}
            >
              <option value="">Select semester/year</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Admission Date" name="admission_date">
            <input
              id="admission_date"
              name="admission_date"
              type="date"
              value={form.admission_date}
              onChange={handleChange}
            />
          </Field>

          <Field label="Previous Score (%)" name="percentage" error={errors.percentage}>
            <input
              id="percentage"
              name="percentage"
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={form.percentage}
              onChange={handleChange}
              className={errors.percentage ? 'input-error' : ''}
            />
          </Field>

          <Field label="Skills / Interests" name="skills_input" span={3}>
            <div className="skills-box">
              {skillList.map((skill) => (
                <span key={skill} className="skill-chip">
                  {skill}
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() => removeSkill(skill)}
                  >
                    <Icon name="x" size={12} />
                  </button>
                </span>
              ))}
              <input
                id="skills_input"
                type="text"
                placeholder="Type skill and press Enter..."
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleSkillKeyDown}
                onBlur={() => addSkill(skillInput)}
              />
            </div>
          </Field>

          <Field label="About / Notes" name="bio" span={3}>
            <textarea id="bio" name="bio" rows={3} value={form.bio} onChange={handleChange} />
          </Field>
        </div>
      </section>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={handleReset} disabled={submitting}>
          Revert Changes
        </button>
        <div className="form-actions-right">
          {onCancelEdit && (
            <button type="button" className="btn btn-ghost" onClick={onCancelEdit} disabled={submitting}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-purple" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner" /> Saving...
              </>
            ) : (
              <>
                <Icon name="check" size={17} /> Save Updated Details
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
