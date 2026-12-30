import { useState } from 'react';
import { loginUser, registerStudentAccount } from '../api.js';
import {
  BLOOD_GROUPS,
  CATEGORIES,
  COURSES,
  EMPTY_STUDENT,
  GENDERS,
  INDIAN_STATES,
  SEMESTERS,
} from '../constants.js';
import ForgotPasswordModal from './ForgotPasswordModal.jsx';
import { Icon } from './Icons.jsx';

const REGISTER_STEPS = [
  { id: 1, label: 'Account & Personal' },
  { id: 2, label: 'Contact & Address' },
  { id: 3, label: 'Guardian & Academic' },
];

const INITIAL_REGISTER_FORM = {
  ...EMPTY_STUDENT,
  password: '',
  confirm_password: '',
};

export default function AuthScreen({
  initialRole = 'student',
  initialMode = 'login',
  onBackToHome,
  onLoginSuccess,
  onNotify,
}) {
  const [role, setRole] = useState(initialRole); // 'student' | 'teacher'
  const [studentMode, setStudentMode] = useState(initialMode); // 'login' | 'register' | 'success'

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Forgot password modal
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Registration multi-step wizard state
  const [step, setStep] = useState(1);
  const [regForm, setRegForm] = useState(INITIAL_REGISTER_FORM);
  const [regErrors, setRegErrors] = useState({});
  const [regLoading, setRegLoading] = useState(false);
  const [showRegPw, setShowRegPw] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [createdAccount, setCreatedAccount] = useState(null);

  const skillList = regForm.skills
    ? regForm.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  function switchRole(nextRole) {
    setRole(nextRole);
    setLoginError('');
    if (nextRole === 'student' && studentMode === 'success') {
      setStudentMode('login');
    }
  }

  function switchStudentMode(nextMode) {
    setStudentMode(nextMode);
    setLoginError('');
    setRegErrors({});
    if (nextMode === 'register') {
      setStep(1);
    }
  }

  function handleRegChange(e) {
    const { name, value } = e.target;
    setRegForm((prev) => ({ ...prev, [name]: value }));
    if (regErrors[name]) {
      setRegErrors((prev) => {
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
      setRegForm((prev) => ({ ...prev, skills: [...skillList, cleaned].join(', ') }));
    }
    setSkillInput('');
  }

  function removeSkill(target) {
    setRegForm((prev) => ({
      ...prev,
      skills: skillList.filter((s) => s !== target).join(', '),
    }));
  }

  function validateStep(stepNumber) {
    const errs = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRe = /^\d{10}$/;
    const pinRe = /^\d{6}$/;

    if (stepNumber === 1) {
      if (!regForm.first_name.trim()) errs.first_name = 'First name is required.';
      if (!regForm.last_name.trim()) errs.last_name = 'Last name is required.';
      if (!regForm.email.trim()) errs.email = 'Email address is required.';
      else if (!emailRe.test(regForm.email.trim())) errs.email = 'Enter a valid email address.';

      if (!regForm.password) errs.password = 'Password is required.';
      else if (regForm.password.length < 6) errs.password = 'Minimum 6 characters required.';

      if (!regForm.confirm_password) errs.confirm_password = 'Please confirm your password.';
      else if (regForm.password !== regForm.confirm_password) {
        errs.confirm_password = 'Passwords do not match.';
      }

      if (!regForm.dob) errs.dob = 'Date of birth is required.';
      if (!regForm.gender) errs.gender = 'Please select gender.';
    }

    if (stepNumber === 2) {
      const phoneDigits = regForm.phone.replace(/\D/g, '');
      if (!phoneDigits) errs.phone = 'Phone number is required.';
      else if (!phoneRe.test(phoneDigits)) errs.phone = 'Enter a 10-digit phone number.';

      const altDigits = regForm.alternate_phone.replace(/\D/g, '');
      if (altDigits && !phoneRe.test(altDigits)) {
        errs.alternate_phone = 'Alternate phone must be 10 digits.';
      }

      if (!regForm.address.trim()) errs.address = 'Street address is required.';
      if (!regForm.city.trim()) errs.city = 'City is required.';
      if (!regForm.state.trim()) errs.state = 'State is required.';

      const pinDigits = regForm.pincode.replace(/\D/g, '');
      if (!pinDigits) errs.pincode = 'PIN code is required.';
      else if (!pinRe.test(pinDigits)) errs.pincode = 'PIN code must be 6 digits.';
    }

    if (stepNumber === 3) {
      if (!regForm.father_name.trim()) errs.father_name = "Father's / Guardian's name is required.";
      const gPhone = regForm.guardian_phone.replace(/\D/g, '');
      if (gPhone && !phoneRe.test(gPhone)) errs.guardian_phone = 'Guardian phone must be 10 digits.';
      if (!regForm.course) errs.course = 'Select your course.';
      if (!regForm.semester) errs.semester = 'Select semester/year.';
      if (regForm.percentage !== '') {
        const num = Number(regForm.percentage);
        if (Number.isNaN(num) || num < 0 || num > 100) {
          errs.percentage = 'Score must be between 0 and 100.';
        }
      }
    }

    setRegErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleNextStep() {
    if (validateStep(step)) {
      setStep((s) => Math.min(3, s + 1));
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Please enter both your email address and password.');
      return;
    }

    setLoginLoading(true);
    try {
      const res = await loginUser({
        email: loginEmail.trim(),
        password: loginPassword,
        role,
      });
      onNotify(res.message, 'success');
      onLoginSuccess(res);
    } catch (err) {
      setLoginError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    if (!validateStep(3)) return;

    let payload = { ...regForm };
    if (skillInput.trim()) {
      const merged = [...skillList];
      if (!merged.some((s) => s.toLowerCase() === skillInput.trim().toLowerCase())) {
        merged.push(skillInput.trim());
      }
      payload.skills = merged.join(', ');
    }

    setRegLoading(true);
    try {
      const res = await registerStudentAccount(payload);
      setCreatedAccount(res.account);
      setLoginEmail(res.account.email);
      setLoginPassword('');
      setRegForm(INITIAL_REGISTER_FORM);
      setSkillInput('');
      setStep(1);
      setStudentMode('success');
      onNotify('Account created & student details saved!', 'success');
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length > 0) {
        setRegErrors(err.errors);
        if (err.errors.email || err.errors.password || err.errors.first_name || err.errors.roll_number) {
          setStep(1);
        } else if (err.errors.phone || err.errors.address || err.errors.pincode) {
          setStep(2);
        }
      }
      onNotify(err.message || 'Could not create student account.', 'error');
    } finally {
      setRegLoading(false);
    }
  }

  const isExpandedRegister = role === 'student' && studentMode === 'register';
  const cardTitle =
    role === 'teacher'
      ? 'TEACHER LOG IN'
      : studentMode === 'register'
      ? 'CREATE ACCOUNT'
      : studentMode === 'success'
      ? 'SAVED SUCCESSFULLY'
      : 'LOG IN';

  return (
    <div className="auth-page">
      {/* Decorative soft twinkling stars */}
      <div className="auth-stars" aria-hidden="true">
        <span className="star s1" />
        <span className="star s2" />
        <span className="star s3" />
        <span className="star s4" />
        <span className="star s5" />
        <span className="star s6" />
      </div>

      <div className={`auth-layout ${isExpandedRegister ? 'register-expanded' : ''}`}>
        {/* LEFT ILLUSTRATION PANEL */}
        <div className="auth-visual-panel">
          <div className="auth-top-bar">
            {onBackToHome && (
              <button type="button" className="auth-back-btn" onClick={onBackToHome}>
                <Icon name="arrow-left" size={15} />
                <span>Home</span>
              </button>
            )}
            <div className="auth-brand-float">
              <span className="auth-brand-badge">
                <Icon name="cap" size={18} />
              </span>
              <span className="auth-brand-name">EduVault</span>
            </div>
          </div>

          <div className="school-art-wrap">
            <img
              src="/school-illustration.jpg"
              alt="3D school illustration with books, computer, backpack, alarm clock, and magnifying glass"
              className="school-art-img"
            />
          </div>

          <div className="auth-visual-caption">
            <h2>Smart Student Details Portal</h2>
            <p>
              Save your complete student profile securely, verify with your login, and view or edit
              your own details anytime.
            </p>
          </div>
        </div>

        {/* RIGHT AUTH CARD PANEL */}
        <div className="auth-card-panel">
          {/* Student / Teacher Animated Pill Toggle */}
          <div className="role-toggle" role="tablist" aria-label="Select portal role">
            <span
              className={`role-toggle-slider ${role === 'teacher' ? 'right' : 'left'}`}
              aria-hidden="true"
            />
            <button
              type="button"
              role="tab"
              aria-selected={role === 'student'}
              className={role === 'student' ? 'active' : ''}
              onClick={() => switchRole('student')}
            >
              Student
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'teacher'}
              className={role === 'teacher' ? 'active' : ''}
              onClick={() => switchRole('teacher')}
            >
              Teacher
            </button>
          </div>

          {/* Card + Peeking 3D Character */}
          <div className={`auth-card-stage ${isExpandedRegister ? 'wide' : ''}`}>
            {!isExpandedRegister && (
              <img
                src="/student-peek.jpg"
                alt="Smiling student peeking next to login card"
                className="student-peek-img"
              />
            )}

            <div className="auth-card" key={`${role}-${studentMode}`}>
              <div className="auth-card-header">
                <h2>{cardTitle}</h2>
              </div>

              <div className="auth-card-body">
                {/* Sub-switch inside Student mode */}
                {role === 'student' && studentMode !== 'success' && (
                  <div className="submode-tabs" role="tablist" aria-label="Student auth mode">
                    <button
                      type="button"
                      className={studentMode === 'login' ? 'active' : ''}
                      onClick={() => switchStudentMode('login')}
                    >
                      Log In
                    </button>
                    <button
                      type="button"
                      className={studentMode === 'register' ? 'active' : ''}
                      onClick={() => switchStudentMode('register')}
                    >
                      Create Account
                    </button>
                  </div>
                )}

                {/* LOGIN VIEW (Student or Teacher) */}
                {(role === 'teacher' || studentMode === 'login') && (
                  <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
                    {loginError && (
                      <div className="inline-alert error" role="alert">
                        <Icon name="alert" size={15} />
                        <span>{loginError}</span>
                      </div>
                    )}

                    <div className="auth-field">
                      <label htmlFor="login-email">Email Address</label>
                      <input
                        id="login-email"
                        type="email"
                        placeholder={
                          role === 'teacher' ? 'teacher@eduvault.edu' : 'jondoe32@gmail.com'
                        }
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          setLoginError('');
                        }}
                        autoComplete="email"
                      />
                    </div>

                    <div className="auth-field">
                      <label htmlFor="login-password">Password</label>
                      <div className="password-wrap">
                        <input
                          id="login-password"
                          type={showLoginPw ? 'text' : 'password'}
                          placeholder="••••••••••••"
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            setLoginError('');
                          }}
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          className="pw-eye-btn"
                          onClick={() => setShowLoginPw((v) => !v)}
                          aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                        >
                          <Icon name={showLoginPw ? 'eye-off' : 'eye'} size={17} />
                        </button>
                      </div>
                    </div>

                    {role === 'student' && (
                      <div className="forgot-row">
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setShowForgotModal(true)}
                        >
                          Forgot Password?
                        </button>
                      </div>
                    )}

                    <button type="submit" className="btn-auth-submit" disabled={loginLoading}>
                      {loginLoading ? (
                        <>
                          <span className="spinner" /> Verifying...
                        </>
                      ) : (
                        'Log in'
                      )}
                    </button>

                    {role === 'student' ? (
                      <>
                        <p className="auth-switch-prompt">
                          New student?{' '}
                          <button
                            type="button"
                            className="link-btn strong"
                            onClick={() => switchStudentMode('register')}
                          >
                            Create an account &amp; save details
                          </button>
                        </p>
                        <div className="demo-chip">
                          <span>Demo Student:</span>{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setLoginEmail('aarav.sharma@example.com');
                              setLoginPassword('Student@123');
                              setLoginError('');
                            }}
                          >
                            aarav.sharma@example.com / Student@123
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="demo-chip">
                        <span>Demo Teacher:</span>{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setLoginEmail('teacher@eduvault.edu');
                            setLoginPassword('Teacher@123');
                            setLoginError('');
                          }}
                        >
                          teacher@eduvault.edu / Teacher@123
                        </button>
                      </div>
                    )}
                  </form>
                )}

                {/* STUDENT REGISTRATION MULTI-STEP WIZARD */}
                {role === 'student' && studentMode === 'register' && (
                  <form className="reg-wizard" onSubmit={handleRegisterSubmit} noValidate>
                    {/* Step indicator */}
                    <div className="wizard-steps">
                      {REGISTER_STEPS.map((st, idx) => (
                        <div
                          key={st.id}
                          className={`wizard-step ${step === st.id ? 'active' : ''} ${
                            step > st.id ? 'done' : ''
                          }`}
                        >
                          <button
                            type="button"
                            className="step-dot"
                            onClick={() => {
                              if (st.id < step) setStep(st.id);
                            }}
                            aria-label={`Step ${st.id}: ${st.label}`}
                          >
                            {step > st.id ? <Icon name="check" size={14} /> : st.id}
                          </button>
                          <span className="step-label">{st.label}</span>
                          {idx < REGISTER_STEPS.length - 1 && (
                            <span className={`step-line ${step > st.id ? 'filled' : ''}`} />
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Step Content */}
                    <div className="wizard-panel" key={step}>
                      {step === 1 && (
                        <div className="reg-grid">
                          <div className="auth-field">
                            <label>
                              First Name <span className="req">*</span>
                            </label>
                            <input
                              name="first_name"
                              type="text"
                              placeholder="e.g. Riya"
                              value={regForm.first_name}
                              onChange={handleRegChange}
                              className={regErrors.first_name ? 'input-error' : ''}
                            />
                            {regErrors.first_name && (
                              <span className="field-error">{regErrors.first_name}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>
                              Last Name <span className="req">*</span>
                            </label>
                            <input
                              name="last_name"
                              type="text"
                              placeholder="e.g. Verma"
                              value={regForm.last_name}
                              onChange={handleRegChange}
                              className={regErrors.last_name ? 'input-error' : ''}
                            />
                            {regErrors.last_name && (
                              <span className="field-error">{regErrors.last_name}</span>
                            )}
                          </div>

                          <div className="auth-field span-2">
                            <label>
                              Email Address (Login ID) <span className="req">*</span>
                            </label>
                            <input
                              name="email"
                              type="email"
                              placeholder="student@gmail.com"
                              value={regForm.email}
                              onChange={handleRegChange}
                              className={regErrors.email ? 'input-error' : ''}
                            />
                            {regErrors.email && (
                              <span className="field-error">{regErrors.email}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>
                              Create Password <span className="req">*</span>
                            </label>
                            <div className="password-wrap">
                              <input
                                name="password"
                                type={showRegPw ? 'text' : 'password'}
                                placeholder="Min 6 characters"
                                value={regForm.password}
                                onChange={handleRegChange}
                                className={regErrors.password ? 'input-error' : ''}
                              />
                              <button
                                type="button"
                                className="pw-eye-btn"
                                onClick={() => setShowRegPw((v) => !v)}
                                aria-label="Toggle password"
                              >
                                <Icon name={showRegPw ? 'eye-off' : 'eye'} size={15} />
                              </button>
                            </div>
                            {regErrors.password && (
                              <span className="field-error">{regErrors.password}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>
                              Confirm Password <span className="req">*</span>
                            </label>
                            <input
                              name="confirm_password"
                              type={showRegPw ? 'text' : 'password'}
                              placeholder="Re-enter password"
                              value={regForm.confirm_password}
                              onChange={handleRegChange}
                              className={regErrors.confirm_password ? 'input-error' : ''}
                            />
                            {regErrors.confirm_password && (
                              <span className="field-error">{regErrors.confirm_password}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>
                              Date of Birth <span className="req">*</span>
                            </label>
                            <input
                              name="dob"
                              type="date"
                              value={regForm.dob}
                              onChange={handleRegChange}
                              className={regErrors.dob ? 'input-error' : ''}
                            />
                            {regErrors.dob && <span className="field-error">{regErrors.dob}</span>}
                          </div>

                          <div className="auth-field">
                            <label>
                              Gender <span className="req">*</span>
                            </label>
                            <select
                              name="gender"
                              value={regForm.gender}
                              onChange={handleRegChange}
                              className={regErrors.gender ? 'input-error' : ''}
                            >
                              <option value="">Select</option>
                              {GENDERS.map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                            {regErrors.gender && (
                              <span className="field-error">{regErrors.gender}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>Blood Group</label>
                            <select
                              name="blood_group"
                              value={regForm.blood_group}
                              onChange={handleRegChange}
                            >
                              <option value="">Select</option>
                              {BLOOD_GROUPS.map((bg) => (
                                <option key={bg} value={bg}>
                                  {bg}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="auth-field">
                            <label>Category</label>
                            <select
                              name="category"
                              value={regForm.category}
                              onChange={handleRegChange}
                            >
                              <option value="">Select</option>
                              {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="auth-field">
                            <label>Roll No. (Optional)</label>
                            <input
                              name="roll_number"
                              type="text"
                              placeholder="Auto-generated"
                              value={regForm.roll_number}
                              onChange={handleRegChange}
                              className={regErrors.roll_number ? 'input-error' : ''}
                            />
                            {regErrors.roll_number && (
                              <span className="field-error">{regErrors.roll_number}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>Aadhar / ID No.</label>
                            <input
                              name="id_number"
                              type="text"
                              placeholder="Optional"
                              value={regForm.id_number}
                              onChange={handleRegChange}
                            />
                          </div>
                        </div>
                      )}

                      {step === 2 && (
                        <div className="reg-grid">
                          <div className="auth-field">
                            <label>
                              Phone Number <span className="req">*</span>
                            </label>
                            <input
                              name="phone"
                              type="tel"
                              maxLength={12}
                              placeholder="10-digit mobile"
                              value={regForm.phone}
                              onChange={handleRegChange}
                              className={regErrors.phone ? 'input-error' : ''}
                            />
                            {regErrors.phone && (
                              <span className="field-error">{regErrors.phone}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>Alternate Phone</label>
                            <input
                              name="alternate_phone"
                              type="tel"
                              maxLength={12}
                              placeholder="Optional"
                              value={regForm.alternate_phone}
                              onChange={handleRegChange}
                              className={regErrors.alternate_phone ? 'input-error' : ''}
                            />
                            {regErrors.alternate_phone && (
                              <span className="field-error">{regErrors.alternate_phone}</span>
                            )}
                          </div>

                          <div className="auth-field span-2">
                            <label>
                              Full Street Address <span className="req">*</span>
                            </label>
                            <input
                              name="address"
                              type="text"
                              placeholder="House no., street, landmark, locality"
                              value={regForm.address}
                              onChange={handleRegChange}
                              className={regErrors.address ? 'input-error' : ''}
                            />
                            {regErrors.address && (
                              <span className="field-error">{regErrors.address}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>
                              City <span className="req">*</span>
                            </label>
                            <input
                              name="city"
                              type="text"
                              placeholder="e.g. Jaipur"
                              value={regForm.city}
                              onChange={handleRegChange}
                              className={regErrors.city ? 'input-error' : ''}
                            />
                            {regErrors.city && <span className="field-error">{regErrors.city}</span>}
                          </div>

                          <div className="auth-field">
                            <label>
                              State <span className="req">*</span>
                            </label>
                            <select
                              name="state"
                              value={regForm.state}
                              onChange={handleRegChange}
                              className={regErrors.state ? 'input-error' : ''}
                            >
                              <option value="">Select state</option>
                              {INDIAN_STATES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            {regErrors.state && (
                              <span className="field-error">{regErrors.state}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>
                              PIN Code <span className="req">*</span>
                            </label>
                            <input
                              name="pincode"
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              placeholder="6-digit PIN"
                              value={regForm.pincode}
                              onChange={handleRegChange}
                              className={regErrors.pincode ? 'input-error' : ''}
                            />
                            {regErrors.pincode && (
                              <span className="field-error">{regErrors.pincode}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>Country</label>
                            <input
                              name="country"
                              type="text"
                              value={regForm.country}
                              onChange={handleRegChange}
                            />
                          </div>
                        </div>
                      )}

                      {step === 3 && (
                        <div className="reg-grid">
                          <div className="auth-field">
                            <label>
                              Father&apos;s / Guardian&apos;s Name <span className="req">*</span>
                            </label>
                            <input
                              name="father_name"
                              type="text"
                              placeholder="Full name"
                              value={regForm.father_name}
                              onChange={handleRegChange}
                              className={regErrors.father_name ? 'input-error' : ''}
                            />
                            {regErrors.father_name && (
                              <span className="field-error">{regErrors.father_name}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>Mother&apos;s Name</label>
                            <input
                              name="mother_name"
                              type="text"
                              placeholder="Optional"
                              value={regForm.mother_name}
                              onChange={handleRegChange}
                            />
                          </div>

                          <div className="auth-field">
                            <label>Guardian Phone</label>
                            <input
                              name="guardian_phone"
                              type="tel"
                              maxLength={12}
                              placeholder="10-digit emergency no."
                              value={regForm.guardian_phone}
                              onChange={handleRegChange}
                              className={regErrors.guardian_phone ? 'input-error' : ''}
                            />
                            {regErrors.guardian_phone && (
                              <span className="field-error">{regErrors.guardian_phone}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>Guardian Occupation</label>
                            <input
                              name="guardian_occupation"
                              type="text"
                              placeholder="Optional"
                              value={regForm.guardian_occupation}
                              onChange={handleRegChange}
                            />
                          </div>

                          <div className="auth-field">
                            <label>
                              Course / Stream <span className="req">*</span>
                            </label>
                            <select
                              name="course"
                              value={regForm.course}
                              onChange={handleRegChange}
                              className={regErrors.course ? 'input-error' : ''}
                            >
                              <option value="">Select course</option>
                              {COURSES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                            {regErrors.course && (
                              <span className="field-error">{regErrors.course}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>
                              Semester / Year <span className="req">*</span>
                            </label>
                            <select
                              name="semester"
                              value={regForm.semester}
                              onChange={handleRegChange}
                              className={regErrors.semester ? 'input-error' : ''}
                            >
                              <option value="">Select</option>
                              {SEMESTERS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                            {regErrors.semester && (
                              <span className="field-error">{regErrors.semester}</span>
                            )}
                          </div>

                          <div className="auth-field">
                            <label>Branch / Specialization</label>
                            <input
                              name="branch"
                              type="text"
                              placeholder="e.g. Computer Science"
                              value={regForm.branch}
                              onChange={handleRegChange}
                            />
                          </div>

                          <div className="auth-field">
                            <label>Previous Score (%)</label>
                            <input
                              name="percentage"
                              type="number"
                              step="0.1"
                              min="0"
                              max="100"
                              placeholder="e.g. 88.5"
                              value={regForm.percentage}
                              onChange={handleRegChange}
                              className={regErrors.percentage ? 'input-error' : ''}
                            />
                            {regErrors.percentage && (
                              <span className="field-error">{regErrors.percentage}</span>
                            )}
                          </div>

                          <div className="auth-field span-2">
                            <label>Skills &amp; Interests (Press Enter to add)</label>
                            <div className="skills-box compact">
                              {skillList.map((sk) => (
                                <span key={sk} className="skill-chip">
                                  {sk}
                                  <button type="button" onClick={() => removeSkill(sk)}>
                                    <Icon name="x" size={11} />
                                  </button>
                                </span>
                              ))}
                              <input
                                type="text"
                                placeholder="React, Python, Music..."
                                value={skillInput}
                                onChange={(e) => setSkillInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ',') {
                                    e.preventDefault();
                                    addSkill(skillInput);
                                  }
                                }}
                                onBlur={() => addSkill(skillInput)}
                              />
                            </div>
                          </div>

                          <div className="auth-field span-2">
                            <label>About / Notes</label>
                            <textarea
                              name="bio"
                              rows={2}
                              placeholder="Hobbies, goals, or short intro..."
                              value={regForm.bio}
                              onChange={handleRegChange}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="wizard-actions">
                      {step > 1 ? (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setStep((s) => s - 1)}
                        >
                          <Icon name="arrow-left" size={16} /> Back
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => switchStudentMode('login')}
                        >
                          Already have an account?
                        </button>
                      )}

                      {step < 3 ? (
                        <button type="button" className="btn btn-purple" onClick={handleNextStep}>
                          Next Step <Icon name="arrow-right" size={16} />
                        </button>
                      ) : (
                        <button type="submit" className="btn btn-purple" disabled={regLoading}>
                          {regLoading ? (
                            <>
                              <span className="spinner" /> Saving...
                            </>
                          ) : (
                            <>
                              <Icon name="check" size={16} /> Save &amp; Create Account
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </form>
                )}

                {/* POST-SUBMIT SUCCESS STATE */}
                {role === 'student' && studentMode === 'success' && createdAccount && (
                  <div className="success-celebration">
                    <div className="success-circle">
                      <svg viewBox="0 0 52 52" className="success-svg">
                        <circle cx="26" cy="26" r="24" fill="none" className="check-ring" />
                        <path d="M14 27l8 8 16-16" fill="none" className="check-mark" />
                      </svg>
                    </div>
                    <h3>Account Created &amp; Details Saved!</h3>
                    <p>
                      Welcome, <strong>{createdAccount.first_name}</strong>! Your details have been
                      stored safely in the database. Log in to verify yourself and view or edit your
                      profile.
                    </p>

                    <div className="saved-receipt">
                      <div>
                        <span>Roll Number</span>
                        <strong>{createdAccount.roll_number}</strong>
                      </div>
                      <div>
                        <span>Login Email</span>
                        <strong>{createdAccount.email}</strong>
                      </div>
                      <div>
                        <span>Course</span>
                        <strong>
                          {createdAccount.course} • {createdAccount.semester}
                        </strong>
                      </div>
                    </div>

                    <div className="success-actions">
                      <button
                        type="button"
                        className="btn-auth-submit"
                        onClick={() => switchStudentMode('login')}
                      >
                        <Icon name="lock" size={16} /> Log In to View My Details
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary full-width"
                        onClick={() => switchStudentMode('register')}
                      >
                        <Icon name="user-plus" size={16} /> Add Another New User
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showForgotModal && (
        <ForgotPasswordModal
          initialEmail={loginEmail}
          onClose={() => setShowForgotModal(false)}
          onSuccess={(message, email) => {
            setShowForgotModal(false);
            setLoginEmail(email);
            setLoginPassword('');
            onNotify(message, 'success');
          }}
        />
      )}
    </div>
  );
}
