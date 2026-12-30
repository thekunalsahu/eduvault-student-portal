import { useEffect, useState } from 'react';
import { fetchStudentById } from '../api.js';
import { formatDate, getInitials } from '../constants.js';
import { Icon } from './Icons.jsx';

function DetailItem({ label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value || '—'}</span>
    </div>
  );
}

export default function StudentDetailModal({ studentId, onClose, onEdit, onNotify }) {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetchStudentById(studentId)
      .then((res) => {
        if (active) setStudent(res.student);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to fetch student details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [studentId]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function handleCopySummary() {
    if (!student) return;
    const summary = [
      `Name: ${student.first_name} ${student.last_name}`,
      `Roll No: ${student.roll_number || student.id}`,
      `Email: ${student.email}`,
      `Phone: ${student.phone}`,
      `DOB: ${student.dob}`,
      `Gender: ${student.gender}`,
      `Address: ${student.address}, ${student.city}, ${student.state} - ${student.pincode}, ${student.country}`,
      `Guardian: ${student.father_name}${student.guardian_phone ? ` (${student.guardian_phone})` : ''}`,
      `Course: ${student.course}${student.branch ? ` (${student.branch})` : ''} - ${student.semester}`,
      `Score: ${student.percentage !== null ? `${student.percentage}%` : 'N/A'}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      onNotify('Student summary copied to clipboard.', 'success');
    } catch {
      onNotify('Unable to copy to clipboard.', 'error');
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header no-print">
          <div className="modal-api-tag">
            <span className="endpoint-badge">GET</span>
            <code>/api/students/{studentId}</code>
          </div>
          <div className="modal-header-actions">
            {student && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCopySummary}
                >
                  <Icon name="copy" size={14} /> Copy
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => window.print()}
                >
                  <Icon name="printer" size={14} /> Print
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onEdit(student)}
                >
                  <Icon name="edit" size={14} /> Edit
                </button>
              </>
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
              <Icon name="x" size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body printable-area">
          {loading ? (
            <div className="state-card compact">
              <span className="spinner spinner-lg" />
              <p>Fetching latest record from API...</p>
            </div>
          ) : error ? (
            <div className="state-card compact">
              <Icon name="alert" size={28} />
              <p>{error}</p>
            </div>
          ) : student ? (
            <>
              <div className="profile-hero">
                <span className="avatar avatar-xl">
                  {getInitials(student.first_name, student.last_name)}
                </span>
                <div className="profile-hero-info">
                  <h2>
                    {student.first_name} {student.last_name}
                  </h2>
                  <p>
                    {student.course}
                    {student.branch ? ` — ${student.branch}` : ''} &bull; {student.semester}
                  </p>
                  <div className="profile-badges">
                    <span className="roll-pill">{student.roll_number || `#${student.id}`}</span>
                    <span className="mini-chip">{student.gender}</span>
                    {student.blood_group && (
                      <span className="mini-chip blood">{student.blood_group}</span>
                    )}
                    {student.percentage !== null && student.percentage !== undefined && (
                      <span className="score-badge">{Number(student.percentage).toFixed(1)}%</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h4>
                  <Icon name="user" size={15} /> Personal Information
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

              <div className="detail-section">
                <h4>
                  <Icon name="phone" size={15} /> Contact Details
                </h4>
                <div className="detail-grid">
                  <DetailItem label="Email Address" value={student.email} />
                  <DetailItem label="Phone Number" value={student.phone} />
                  <DetailItem label="Alternate Phone" value={student.alternate_phone} />
                </div>
              </div>

              <div className="detail-section">
                <h4>
                  <Icon name="map-pin" size={15} /> Address Details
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

              <div className="detail-section">
                <h4>
                  <Icon name="home" size={15} /> Parent / Guardian Details
                </h4>
                <div className="detail-grid">
                  <DetailItem label="Father / Guardian" value={student.father_name} />
                  <DetailItem label="Mother's Name" value={student.mother_name} />
                  <DetailItem label="Guardian Phone" value={student.guardian_phone} />
                  <DetailItem label="Occupation" value={student.guardian_occupation} />
                </div>
              </div>

              <div className="detail-section">
                <h4>
                  <Icon name="book" size={15} /> Academic &amp; Additional Details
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
                  <DetailItem label="Record Created" value={student.created_at} />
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
                          <span key={sk} className="skill-chip readonly">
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
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
