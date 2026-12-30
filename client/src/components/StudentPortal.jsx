import { useMemo, useState } from 'react';
import { changeMyPassword, fetchMe } from '../api.js';
import { formatDate, getInitials } from '../constants.js';
import StudentForm from './StudentForm.jsx';
import { Icon } from './Icons.jsx';

function InfoTile({ label, value, span = 1, mono = false, noWrap = false }) {
  return (
    <div className={`info-tile ${span === 2 ? 'tile-span-2' : ''} ${span === 3 ? 'tile-span-3' : ''}`}>
      <span className="info-tile-label">{label}</span>
      <span className={`info-tile-value ${mono ? 'is-mono' : ''} ${noWrap ? 'is-nowrap' : ''}`}>
        {value || '—'}
      </span>
    </div>
  );
}

const PROFILE_FIELDS = [
  'first_name', 'last_name', 'roll_number', 'email', 'phone', 'alternate_phone',
  'dob', 'gender', 'blood_group', 'category', 'nationality', 'id_number',
  'address', 'city', 'state', 'pincode', 'country',
  'father_name', 'mother_name', 'guardian_phone', 'guardian_occupation',
  'course', 'branch', 'semester', 'admission_date', 'percentage', 'skills', 'bio',
];

export default function StudentPortal({ student: initialStudent, onLogout, onNotify }) {
  const [student, setStudent] = useState(initialStudent);
  const [tab, setTab] = useState('profile'); // 'profile' | 'edit' | 'security'
  const [refreshing, setRefreshing] = useState(false);

  // Change password state
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const completion = useMemo(() => {
    const filled = PROFILE_FIELDS.filter((key) => {
      const val = student?.[key];
      return val !== null && val !== undefined && String(val).trim() !== '';
    }).length;
    return Math.round((filled / PROFILE_FIELDS.length) * 100);
  }, [student]);

  const skillList = useMemo(() => {
    if (!student?.skills) return [];
    return student.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [student]);

  const scoreValue =
    student?.percentage !== null && student?.percentage !== undefined
      ? Number(student.percentage)
      : null;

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
      `Score: ${scoreValue !== null ? `${scoreValue.toFixed(1)}%` : 'N/A'}`,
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

  const pageMeta = {
    profile: { title: 'My Saved Details', sub: 'Private verified view — fetched live from GET /api/me' },
    edit: { title: 'Edit My Profile', sub: 'Update only your own saved student record via PUT /api/me' },
    security: { title: 'Account Security', sub: 'Manage your password and active session protection' },
  }[tab];

  return (
    <div className="dash-shell">
      {/* LEFT OBSIDIAN SIDEBAR */}
      <aside className="dash-sidebar no-print">
        <div className="sb-brand">
          <div className="sb-brand-mark">
            <Icon name="cap" size={20} />
          </div>
          <div>
            <strong>EduVault</strong>
            <span>Student Space</span>
          </div>
        </div>

        <div className="sb-user-card">
          <span className="sb-avatar">{getInitials(student.first_name, student.last_name)}</span>
          <div className="sb-user-info">
            <strong>
              {student.first_name} {student.last_name}
            </strong>
            <span>{student.roll_number}</span>
          </div>
        </div>

        <nav className="sb-nav" aria-label="Student navigation">
          <span className="sb-section-label">Workspace</span>
          <button
            type="button"
            className={`sb-nav-btn ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <Icon name="user" size={17} />
            <span>My Saved Details</span>
          </button>
          <button
            type="button"
            className={`sb-nav-btn ${tab === 'edit' ? 'active' : ''}`}
            onClick={() => setTab('edit')}
          >
            <Icon name="edit" size={17} />
            <span>Edit My Details</span>
          </button>
          <button
            type="button"
            className={`sb-nav-btn ${tab === 'security' ? 'active' : ''}`}
            onClick={() => setTab('security')}
          >
            <Icon name="lock" size={17} />
            <span>Security</span>
          </button>

          <span className="sb-section-label">Quick Actions</span>
          <button type="button" className="sb-nav-btn subtle" onClick={handleCopySummary}>
            <Icon name="copy" size={16} />
            <span>Copy Summary</span>
          </button>
          <button type="button" className="sb-nav-btn subtle" onClick={handleDownloadJson}>
            <Icon name="download" size={16} />
            <span>Export JSON</span>
          </button>
          <button type="button" className="sb-nav-btn subtle" onClick={() => window.print()}>
            <Icon name="printer" size={16} />
            <span>Print Profile</span>
          </button>
        </nav>

        <div className="sb-footer">
          <div className="sb-status-chip">
            <span className="sb-live-dot" />
            <span>Private Owner Session</span>
          </div>
          <button type="button" className="sb-logout-btn" onClick={onLogout}>
            <Icon name="log-out" size={16} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* RIGHT FULL-WIDTH MAIN WORKSPACE */}
      <div className="dash-main-wrap">
        <header className="dash-topbar no-print">
          <div className="topbar-left">
            <h1>{pageMeta.title}</h1>
            <p>{pageMeta.sub}</p>
          </div>
          <div className="topbar-right">
            <span className="topbar-verified">
              <Icon name="shield" size={14} />
              <span>{student.roll_number}</span>
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={refreshMyDetails}
              disabled={refreshing}
            >
              <Icon name="refresh" size={14} />
              <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
            {tab !== 'edit' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setTab('edit')}
              >
                <Icon name="edit" size={14} />
                <span>Edit Details</span>
              </button>
            )}
          </div>
        </header>

        {/* Mobile Nav Switcher */}
        <div className="dash-mobile-tabs no-print">
          <button
            type="button"
            className={tab === 'profile' ? 'active' : ''}
            onClick={() => setTab('profile')}
          >
            Details
          </button>
          <button
            type="button"
            className={tab === 'edit' ? 'active' : ''}
            onClick={() => setTab('edit')}
          >
            Edit
          </button>
          <button
            type="button"
            className={tab === 'security' ? 'active' : ''}
            onClick={() => setTab('security')}
          >
            Security
          </button>
          <button type="button" className="mobile-logout" onClick={onLogout}>
            Log out
          </button>
        </div>

        <main className="dash-content">
          {tab === 'profile' && (
            <div className="bento-stack printable-area animate-rise">
              <div className="print-only-header">
                <h2>
                  {student.first_name} {student.last_name} ({student.roll_number})
                </h2>
                <p>
                  {student.course}
                  {student.branch ? ` - ${student.branch}` : ''} • {student.semester}
                </p>
              </div>

              {/* DARK EDITORIAL HERO BANNER */}
              <section className="hero-banner-dark no-print">
                <div className="hero-banner-pattern" aria-hidden="true" />
                <div className="hero-banner-left">
                  <div className="hero-monogram">
                    {getInitials(student.first_name, student.last_name)}
                  </div>
                  <div className="hero-banner-text">
                    <div className="hero-banner-badges">
                      <span className="banner-pill solid">
                        <Icon name="check" size={12} /> Verified Student
                      </span>
                      <span className="banner-pill outline">{student.roll_number}</span>
                    </div>
                    <h2>
                      {student.first_name} {student.last_name}
                    </h2>
                    <p>
                      {student.course}
                      {student.branch ? ` — ${student.branch}` : ''} &bull; {student.semester} &bull;{' '}
                      {student.city}, {student.state}
                    </p>
                  </div>
                </div>

                <div className="hero-banner-actions">
                  <button type="button" className="banner-btn ghost" onClick={handleCopySummary}>
                    <Icon name="copy" size={15} /> Copy
                  </button>
                  <button type="button" className="banner-btn ghost" onClick={handleDownloadJson}>
                    <Icon name="download" size={15} /> Export JSON
                  </button>
                  <button
                    type="button"
                    className="banner-btn ghost"
                    onClick={() => window.print()}
                  >
                    <Icon name="printer" size={15} /> Print
                  </button>
                </div>
              </section>

              {/* 4-COLUMN FULL-WIDTH KPI STRIP */}
              <section className="kpi-grid-4 no-print">
                <div className="kpi-card">
                  <div className="kpi-head">
                    <span>Academic Score</span>
                    <Icon name="award" size={16} />
                  </div>
                  <strong className="kpi-value">
                    {scoreValue !== null ? `${scoreValue.toFixed(1)}%` : '—'}
                  </strong>
                  <div className="kpi-bar">
                    <span style={{ width: `${Math.min(100, Math.max(0, scoreValue || 0))}%` }} />
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-head">
                    <span>Profile Completion</span>
                    <Icon name="check" size={16} />
                  </div>
                  <strong className="kpi-value">{completion}%</strong>
                  <div className="kpi-bar">
                    <span style={{ width: `${completion}%` }} />
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-head">
                    <span>Enrolled Program</span>
                    <Icon name="book" size={16} />
                  </div>
                  <strong className="kpi-value kpi-sm">{student.course}</strong>
                  <span className="kpi-sub">
                    {student.semester}
                    {student.branch ? ` • ${student.branch}` : ''}
                  </span>
                </div>

                <div className="kpi-card">
                  <div className="kpi-head">
                    <span>Record Updated</span>
                    <Icon name="shield" size={16} />
                  </div>
                  <strong className="kpi-value kpi-sm">{formatDate(student.updated_at)}</strong>
                  <span className="kpi-sub">Owner-only protected record</span>
                </div>
              </section>

              {/* FULL-WIDTH BENTO DETAILS GRID */}
              <section className="bento-details-grid">
                <article className="bento-card">
                  <header className="bento-card-head">
                    <span className="bento-icon">
                      <Icon name="user" size={16} />
                    </span>
                    <div>
                      <h3>Personal Information</h3>
                      <p>Identity &amp; demographic profile</p>
                    </div>
                  </header>
                  <div className="tile-grid cols-2">
                    <InfoTile
                      label="Full Name"
                      value={`${student.first_name} ${student.last_name}`}
                    />
                    <InfoTile label="Roll Number" value={student.roll_number} mono />
                    <InfoTile label="Date of Birth" value={formatDate(student.dob)} />
                    <InfoTile label="Gender" value={student.gender} />
                    <InfoTile label="Blood Group" value={student.blood_group} />
                    <InfoTile label="Category" value={student.category} />
                    <InfoTile label="Nationality" value={student.nationality} />
                    <InfoTile label="Aadhar / ID No." value={student.id_number} mono />
                  </div>
                </article>

                <article className="bento-card">
                  <header className="bento-card-head">
                    <span className="bento-icon">
                      <Icon name="phone" size={16} />
                    </span>
                    <div>
                      <h3>Contact Details</h3>
                      <p>Primary login email &amp; mobile numbers</p>
                    </div>
                  </header>
                  <div className="tile-grid cols-2">
                    <InfoTile label="Email Address" value={student.email} span={2} noWrap />
                    <InfoTile label="Primary Phone" value={student.phone} mono />
                    <InfoTile label="Alternate Phone" value={student.alternate_phone} mono />
                    <InfoTile label="Emergency Guardian Phone" value={student.guardian_phone} mono span={2} />
                  </div>
                </article>

                <article className="bento-card">
                  <header className="bento-card-head">
                    <span className="bento-icon">
                      <Icon name="home" size={16} />
                    </span>
                    <div>
                      <h3>Parent / Guardian Details</h3>
                      <p>Family &amp; emergency contact info</p>
                    </div>
                  </header>
                  <div className="tile-grid cols-2">
                    <InfoTile label="Father / Guardian" value={student.father_name} />
                    <InfoTile label="Mother's Name" value={student.mother_name} />
                    <InfoTile label="Guardian Phone" value={student.guardian_phone} mono />
                    <InfoTile label="Occupation" value={student.guardian_occupation} />
                  </div>
                </article>

                <article className="bento-card bento-span-2">
                  <header className="bento-card-head">
                    <span className="bento-icon">
                      <Icon name="map-pin" size={16} />
                    </span>
                    <div>
                      <h3>Residential Address</h3>
                      <p>Verified home &amp; correspondence location</p>
                    </div>
                  </header>
                  <div className="tile-grid cols-4">
                    <InfoTile label="Street / House Address" value={student.address} span={2} />
                    <InfoTile label="City" value={student.city} />
                    <InfoTile label="State" value={student.state} />
                    <InfoTile label="PIN Code" value={student.pincode} mono />
                    <InfoTile label="Country" value={student.country} />
                  </div>
                </article>

                <article className="bento-card bento-span-all">
                  <header className="bento-card-head">
                    <span className="bento-icon">
                      <Icon name="book" size={16} />
                    </span>
                    <div>
                      <h3>Academic &amp; Additional Details</h3>
                      <p>Program enrollment, performance, skills &amp; bio</p>
                    </div>
                  </header>
                  <div className="tile-grid cols-4">
                    <InfoTile label="Course / Program" value={student.course} />
                    <InfoTile label="Branch / Specialization" value={student.branch} />
                    <InfoTile label="Semester / Year" value={student.semester} />
                    <InfoTile label="Admission Date" value={formatDate(student.admission_date)} />
                    <InfoTile
                      label="Previous Score"
                      value={scoreValue !== null ? `${scoreValue.toFixed(1)}%` : '—'}
                    />
                    <InfoTile label="Created On" value={student.created_at} mono />
                    <InfoTile label="Last Updated" value={student.updated_at} mono span={2} />
                  </div>

                  <div className="bento-extra-row">
                    <div className="extra-box">
                      <span className="info-tile-label">Skills &amp; Interests</span>
                      {skillList.length > 0 ? (
                        <div className="detail-skills">
                          {skillList.map((sk) => (
                            <span key={sk} className="skill-chip">
                              {sk}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="muted">No skills added yet.</span>
                      )}
                    </div>

                    <div className="extra-box">
                      <span className="info-tile-label">About / Personal Notes</span>
                      <p className="detail-bio-clean">
                        {student.bio || 'No bio or additional notes provided yet.'}
                      </p>
                    </div>
                  </div>
                </article>
              </section>

              {/* PROTECTED SESSION FOOTER STRIP */}
              <div className="privacy-banner no-print">
                <Icon name="shield" size={18} />
                <div>
                  <strong>Private &amp; Verified Session</strong>
                  <p>
                    Your record is served strictly via <code>GET /api/me</code> using your
                    authenticated session token. Other students cannot view or edit your data.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-purple btn-sm"
                  onClick={() => setTab('edit')}
                >
                  <Icon name="edit" size={14} /> Edit My Details
                </button>
              </div>
            </div>
          )}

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

          {tab === 'security' && (
            <div className="security-grid animate-rise">
              <div className="security-card full">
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
                      onChange={(e) =>
                        setPwForm((p) => ({ ...p, current_password: e.target.value }))
                      }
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

              <div className="security-status-card">
                <span className="banner-pill solid">
                  <Icon name="shield" size={12} /> Protected
                </span>
                <h3>How Your Account Is Secured</h3>
                <ul className="security-list">
                  <li>
                    <Icon name="check" size={15} />
                    <span>
                      Passwords hashed with salted <code>scrypt</code> — never stored in plain text.
                    </span>
                  </li>
                  <li>
                    <Icon name="check" size={15} />
                    <span>Bearer session token verified on every API call to your profile.</span>
                  </li>
                  <li>
                    <Icon name="check" size={15} />
                    <span>
                      Other students receive <code>403 Forbidden</code> if they attempt to read or
                      edit your ID.
                    </span>
                  </li>
                  <li>
                    <Icon name="check" size={15} />
                    <span>
                      Resetting your password automatically logs out all previous sessions.
                    </span>
                  </li>
                </ul>
                <div className="session-meta-box">
                  <span>Signed-in Email</span>
                  <strong>{student.email}</strong>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
