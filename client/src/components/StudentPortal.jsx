import { useState } from 'react';
import { changeMyPassword, fetchMe } from '../api.js';
import { formatDate, getInitials } from '../constants.js';
import StudentForm from './StudentForm.jsx';
import { Icon } from './Icons.jsx';

function DetailItem({ label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value || '—'}</span>
    </div>
  );
}

export default function StudentPortal({ student: initialStudent, onLogout, onNotify }) {
  const [student, setStudent] = useState(initialStudent);
  const [tab, setTab] = useState('profile'); // 'profile' | 'edit' | 'security'
  const [refreshing, setRefreshing] = useState(false);

  // Change password state
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function refreshMyDetails() {
    setRefreshing(true);
    try {
      const res = await fetchMe();
      setStudent(res.student);
      onNotify('Details refreshed securely from GET /api/me.', 'success');
    } catch (err) {
      onNotify(err.message || 'Could not refresh details.', 'error');
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCopySummary() {
    const summary = [
      `Name: ${student.first_name} ${student.last_name}`,
      `Roll No: ${student.roll_number}`,
      `Email: ${student.email}`,
      `Phone: ${student.phone}`,
      `DOB: ${student.dob}`,
      `Address: ${student.address}, ${student.city}, ${student.state} - ${student.pincode}, ${student.country}`,
      `Guardian: ${student.father_name}${student.guardian_phone ? ` (${student.guardian_phone})` : ''}`,
      `Course: ${student.course}${student.branch ? ` (${student.branch})` : ''} - ${student.semester}`,
      `Score: ${student.percentage !== null ? `${student.percentage}%` : 'N/A'}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      onNotify('Your details were copied to clipboard.', 'success');
    } catch {
      onNotify('Could not copy summary.', 'error');
    }
  }

  function handleDownloadJson() {
    const blob = new Blob([JSON.stringify(student, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${student.roll_number || 'student'}-profile.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (!pwForm.current_password || !pwForm.new_password) {
      onNotify('Please enter both current and new password.', 'error');
      return;
    }
    if (pwForm.new_password.length < 6) {
      onNotify('New password must be at least 6 characters.', 'error');
      return;
    }
    if (pwForm.new_password !== pwForm.confirm) {
      onNotify('New passwords do not match.', 'error');
      return;
    }

    setPwLoading(true);
    try {
      const res = await changeMyPassword({
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      onNotify(res.message, 'success');
      setPwForm({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      onNotify(err.message || 'Could not update password.', 'error');
    } finally {
      setPwLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header purple-header no-print">
        <div className="container header-inner">
          <div className="brand">
            <div className="brand-mark">
              <Icon name="cap" size={24} />
            </div>
            <div>
              <h1>EduVault Student Space</h1>
              <p>Private account — you can only view &amp; edit your own details</p>
            </div>
          </div>

          <div className="header-right">
            <div className="verified-pill">
              <Icon name="shield" size={14} />
              <span>Verified: {student.roll_number}</span>
            </div>
            <button type="button" className="btn btn-header-logout" onClick={onLogout}>
              <Icon name="log-out" size={15} /> Log out
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        {/* Personalized Student Hero */}
        <section className="student-hero-card animate-rise no-print">
          <div className="hero-left">
            <span className="avatar avatar-xl purple-avatar">
              {getInitials(student.first_name, student.last_name)}
            </span>
            <div>
              <div className="hero-title-row">
                <h2>
                  {student.first_name} {student.last_name}
                </h2>
                <span className="verified-tag">
                  <Icon name="check" size={12} /> Verified Student
                </span>
              </div>
              <p>
                {student.course}
                {student.branch ? ` • ${student.branch}` : ''} &bull; {student.semester}
              </p>
              <div className="profile-badges">
                <span className="roll-pill">{student.roll_number}</span>
                <span className="mini-chip">{student.email}</span>
                {student.percentage !== null && student.percentage !== undefined && (
                  <span className="score-badge">{Number(student.percentage).toFixed(1)}%</span>
                )}
              </div>
            </div>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={refreshMyDetails}
              disabled={refreshing}
            >
              <Icon name="refresh" size={14} /> {refreshing ? 'Loading...' : 'Refresh'}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopySummary}>
              <Icon name="copy" size={14} /> Copy
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadJson}>
              <Icon name="download" size={14} /> Export JSON
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
              <Icon name="printer" size={14} /> Print
            </button>
          </div>
        </section>

        {/* Tabs */}
        <nav className="tabs-bar no-print" aria-label="Student profile sections">
          <button
            type="button"
            className={`tab-btn ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <Icon name="user" size={16} />
            <span>My Saved Details</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'edit' ? 'active' : ''}`}
            onClick={() => setTab('edit')}
          >
            <Icon name="edit" size={16} />
            <span>Edit My Details</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'security' ? 'active' : ''}`}
            onClick={() => setTab('security')}
          >
            <Icon name="lock" size={16} />
            <span>Security</span>
          </button>
        </nav>

        {/* MY SAVED DETAILS */}
        {tab === 'profile' && (
          <div className="profile-sections-grid printable-area animate-rise">
            <div className="print-only-header">
              <h2>
                {student.first_name} {student.last_name} ({student.roll_number})
              </h2>
              <p>
                {student.course} {student.branch ? `- ${student.branch}` : ''} • {student.semester}
              </p>
            </div>

            <div className="detail-card">
              <h4>
                <Icon name="user" size={16} /> Personal Information
              </h4>
              <div className="detail-grid">
                <DetailItem label="Full Name" value={`${student.first_name} ${student.last_name}`} />
                <DetailItem label="Roll Number" value={student.roll_number} />
                <DetailItem label="Date of Birth" value={formatDate(student.dob)} />
                <DetailItem label="Gender" value={student.gender} />
                <DetailItem label="Blood Group" value={student.blood_group} />
                <DetailItem label="Category" value={student.category} />
                <DetailItem label="Nationality" value={student.nationality} />
                <DetailItem label="Aadhar / ID No." value={student.id_number} />
              </div>
            </div>

            <div className="detail-card">
              <h4>
                <Icon name="phone" size={16} /> Contact Details
              </h4>
              <div className="detail-grid">
                <DetailItem label="Email Address" value={student.email} />
                <DetailItem label="Phone Number" value={student.phone} />
                <DetailItem label="Alternate Phone" value={student.alternate_phone} />
              </div>
            </div>

            <div className="detail-card">
              <h4>
                <Icon name="map-pin" size={16} /> Address Details
              </h4>
              <div className="detail-grid">
                <div className="detail-item span-full">
                  <span className="detail-label">Street Address</span>
                  <span className="detail-value">{student.address}</span>
                </div>
                <DetailItem label="City" value={student.city} />
                <DetailItem label="State" value={student.state} />
                <DetailItem label="PIN Code" value={student.pincode} />
                <DetailItem label="Country" value={student.country} />
              </div>
            </div>

            <div className="detail-card">
              <h4>
                <Icon name="home" size={16} /> Parent / Guardian Details
              </h4>
              <div className="detail-grid">
                <DetailItem label="Father / Guardian" value={student.father_name} />
                <DetailItem label="Mother's Name" value={student.mother_name} />
                <DetailItem label="Guardian Phone" value={student.guardian_phone} />
                <DetailItem label="Occupation" value={student.guardian_occupation} />
              </div>
            </div>

            <div className="detail-card span-full-card">
              <h4>
                <Icon name="book" size={16} /> Academic &amp; Additional Details
              </h4>
              <div className="detail-grid">
                <DetailItem label="Course" value={student.course} />
                <DetailItem label="Branch" value={student.branch} />
                <DetailItem label="Semester / Year" value={student.semester} />
                <DetailItem label="Admission Date" value={formatDate(student.admission_date)} />
                <DetailItem
                  label="Previous Score"
                  value={
                    student.percentage !== null && student.percentage !== undefined
                      ? `${Number(student.percentage).toFixed(1)}%`
                      : '—'
                  }
                />
                <DetailItem label="Last Updated" value={student.updated_at} />
              </div>

              {student.skills && (
                <div className="detail-block">
                  <span className="detail-label">Skills &amp; Interests</span>
                  <div className="detail-skills">
                    {student.skills
                      .split(',')
                      .map((sk) => sk.trim())
                      .filter(Boolean)
                      .map((sk) => (
                        <span key={sk} className="skill-chip">
                          {sk}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {student.bio && (
                <div className="detail-block">
                  <span className="detail-label">About / Notes</span>
                  <p className="detail-bio">{student.bio}</p>
                </div>
              )}
            </div>

            <div className="privacy-banner no-print">
              <Icon name="shield" size={18} />
              <div>
                <strong>Protected Personal View</strong>
                <p>
                  Fetched securely using <code>GET /api/me</code> with your verified session token.
                  Other students cannot view or edit your record.
                </p>
              </div>
              <button type="button" className="btn btn-purple btn-sm" onClick={() => setTab('edit')}>
                <Icon name="edit" size={14} /> Edit My Details
              </button>
            </div>
          </div>
        )}

        {/* EDIT MY DETAILS */}
        {tab === 'edit' && (
          <StudentForm
            editingStudent={student}
            mode="self"
            onSaved={(updated) => {
              setStudent(updated);
              setTab('profile');
            }}
            onCancelEdit={() => setTab('profile')}
            onNotify={onNotify}
          />
        )}

        {/* SECURITY / CHANGE PASSWORD */}
        {tab === 'security' && (
          <div className="security-card animate-rise">
            <div className="section-header">
              <span className="section-icon">
                <Icon name="lock" size={18} />
              </span>
              <div>
                <h3>Change Your Password</h3>
                <p>Update your login password via PUT /api/me/password</p>
              </div>
            </div>

            <form className="security-form" onSubmit={handleChangePassword} noValidate>
              <div className="auth-field">
                <label htmlFor="cur-pw">Current Password</label>
                <input
                  id="cur-pw"
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.current_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, current_password: e.target.value }))}
                  placeholder="Enter your current password"
                />
              </div>
              <div className="auth-field">
                <label htmlFor="new-pw">New Password</label>
                <input
                  id="new-pw"
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm((p) => ({ ...p, new_password: e.target.value }))}
                  placeholder="At least 6 characters"
                />
              </div>
              <div className="auth-field">
                <label htmlFor="conf-pw">Confirm New Password</label>
                <input
                  id="conf-pw"
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.confirm}
                  onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
                  placeholder="Re-enter new password"
                />
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={showPw}
                  onChange={(e) => setShowPw(e.target.checked)}
                />
                <span>Show passwords</span>
              </label>

              <button type="submit" className="btn btn-purple" disabled={pwLoading}>
                {pwLoading ? (
                  <>
                    <span className="spinner" /> Updating...
                  </>
                ) : (
                  <>
                    <Icon name="key" size={16} /> Update Password
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
