import { useState } from 'react';
import { COURSES, GENDERS, SEMESTERS, getInitials } from '../constants.js';
import { Icon } from './Icons.jsx';

function exportToCsv(students) {
  if (!students.length) return;
  const headers = [
    'ID',
    'Roll Number',
    'First Name',
    'Last Name',
    'Email',
    'Phone',
    'Alternate Phone',
    'DOB',
    'Gender',
    'Blood Group',
    'Category',
    'Nationality',
    'ID Number',
    'Address',
    'City',
    'State',
    'PIN Code',
    'Country',
    'Father Name',
    'Mother Name',
    'Guardian Phone',
    'Guardian Occupation',
    'Course',
    'Branch',
    'Semester',
    'Admission Date',
    'Percentage',
    'Skills',
    'Bio',
    'Created At',
  ];

  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = students.map((s) =>
    [
      s.id,
      s.roll_number,
      s.first_name,
      s.last_name,
      s.email,
      s.phone,
      s.alternate_phone,
      s.dob,
      s.gender,
      s.blood_group,
      s.category,
      s.nationality,
      s.id_number,
      s.address,
      s.city,
      s.state,
      s.pincode,
      s.country,
      s.father_name,
      s.mother_name,
      s.guardian_phone,
      s.guardian_occupation,
      s.course,
      s.branch,
      s.semester,
      s.admission_date,
      s.percentage,
      s.skills,
      s.bio,
      s.created_at,
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `students-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function StudentList({
  students,
  loading,
  filters,
  onFilterChange,
  onResetFilters,
  onRefresh,
  onView,
  onEdit,
  onDelete,
  onGoToAdd,
}) {
  const [viewMode, setViewMode] = useState('table');

  const hasActiveFilters =
    filters.search || filters.course || filters.semester || filters.gender || filters.sort !== 'newest';

  return (
    <div className="directory-wrap">
      <div className="toolbar-card">
        <div className="search-field">
          <Icon name="search" size={17} className="search-icon" />
          <input
            type="text"
            placeholder="Search by name, roll no., email, phone, city, course, or skills..."
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
            aria-label="Search students"
          />
          {filters.search && (
            <button
              type="button"
              className="clear-search"
              onClick={() => onFilterChange('search', '')}
              aria-label="Clear search"
            >
              <Icon name="x" size={14} />
            </button>
          )}
        </div>

        <div className="filter-row">
          <select
            value={filters.course}
            onChange={(e) => onFilterChange('course', e.target.value)}
            aria-label="Filter by course"
          >
            <option value="">All Courses</option>
            {COURSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filters.semester}
            onChange={(e) => onFilterChange('semester', e.target.value)}
            aria-label="Filter by semester"
          >
            <option value="">All Semesters</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filters.gender}
            onChange={(e) => onFilterChange('gender', e.target.value)}
            aria-label="Filter by gender"
          >
            <option value="">All Genders</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            value={filters.sort}
            onChange={(e) => onFilterChange('sort', e.target.value)}
            aria-label="Sort students"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name_asc">Name (A–Z)</option>
            <option value="name_desc">Name (Z–A)</option>
            <option value="percentage_desc">Highest Score</option>
          </select>

          <div className="toolbar-actions">
            {hasActiveFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onResetFilters}>
                Clear Filters
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRefresh}
              title="Reload from REST API"
            >
              <Icon name="refresh" size={14} /> Refresh
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => exportToCsv(students)}
              disabled={!students.length}
              title="Export visible records to CSV"
            >
              <Icon name="download" size={14} /> Export CSV
            </button>
            <div className="view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={viewMode === 'table' ? 'active' : ''}
                onClick={() => setViewMode('table')}
                title="Table view"
              >
                <Icon name="list" size={15} />
              </button>
              <button
                type="button"
                className={viewMode === 'cards' ? 'active' : ''}
                onClick={() => setViewMode('cards')}
                title="Card view"
              >
                <Icon name="grid" size={15} />
              </button>
            </div>
          </div>
        </div>

        <div className="api-hint-bar">
          <span className="endpoint-badge">GET</span>
          <code>/api/students</code>
          <span className="api-hint-count">
            Showing <strong>{students.length}</strong> record{students.length === 1 ? '' : 's'} fetched from database
          </span>
        </div>
      </div>

      {loading ? (
        <div className="state-card">
          <span className="spinner spinner-lg" />
          <p>Loading student records from REST API...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="state-card">
          <div className="empty-icon">
            <Icon name="users" size={32} />
          </div>
          <h3>No student records found</h3>
          <p>
            {hasActiveFilters
              ? 'Try clearing or changing your search and filter criteria.'
              : 'Get started by registering your first student using the form.'}
          </p>
          <div className="state-actions">
            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
                Clear Filters
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={onGoToAdd}>
              <Icon name="user-plus" size={16} /> Register Student
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <div className="table-card">
          <div className="table-scroll">
            <table className="student-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Contact</th>
                  <th>Course &amp; Sem</th>
                  <th>City / State</th>
                  <th>Score</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="student-cell">
                        <span className="avatar">{getInitials(s.first_name, s.last_name)}</span>
                        <div>
                          <button
                            type="button"
                            className="student-name-btn"
                            onClick={() => onView(s.id)}
                          >
                            {s.first_name} {s.last_name}
                          </button>
                          <div className="student-sub">
                            <span className="roll-pill">{s.roll_number || `#${s.id}`}</span>
                            <span>{s.gender}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="contact-cell">
                        <span>{s.email}</span>
                        <span className="muted">{s.phone}</span>
                      </div>
                    </td>
                    <td>
                      <div className="course-cell">
                        <span className="course-pill">{s.course}</span>
                        <span className="muted">
                          {s.semester}
                          {s.branch ? ` • ${s.branch}` : ''}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="location-cell">
                        <span>{s.city}</span>
                        <span className="muted">{s.state}</span>
                      </div>
                    </td>
                    <td>
                      {s.percentage !== null && s.percentage !== undefined ? (
                        <span className="score-badge">{Number(s.percentage).toFixed(1)}%</span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          title="View full details (GET /api/students/:id)"
                          onClick={() => onView(s.id)}
                        >
                          <Icon name="eye" size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit student"
                          onClick={() => onEdit(s)}
                        >
                          <Icon name="edit" size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Delete student"
                          onClick={() => onDelete(s)}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="cards-grid">
          {students.map((s) => (
            <article key={s.id} className="student-card">
              <div className="card-top">
                <span className="avatar avatar-lg">{getInitials(s.first_name, s.last_name)}</span>
                <div className="card-heading">
                  <h3>
                    {s.first_name} {s.last_name}
                  </h3>
                  <span className="roll-pill">{s.roll_number || `#${s.id}`}</span>
                </div>
                {s.percentage !== null && s.percentage !== undefined && (
                  <span className="score-badge">{Number(s.percentage).toFixed(1)}%</span>
                )}
              </div>

              <div className="card-meta">
                <div>
                  <Icon name="book" size={14} />
                  <span>
                    {s.course} • {s.semester}
                  </span>
                </div>
                <div>
                  <Icon name="mail" size={14} />
                  <span>{s.email}</span>
                </div>
                <div>
                  <Icon name="phone" size={14} />
                  <span>{s.phone}</span>
                </div>
                <div>
                  <Icon name="map-pin" size={14} />
                  <span>
                    {s.city}, {s.state} - {s.pincode}
                  </span>
                </div>
              </div>

              {s.skills && (
                <div className="card-skills">
                  {s.skills
                    .split(',')
                    .map((sk) => sk.trim())
                    .filter(Boolean)
                    .slice(0, 4)
                    .map((sk) => (
                      <span key={sk} className="mini-chip">
                        {sk}
                      </span>
                    ))}
                </div>
              )}

              <div className="card-footer">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onView(s.id)}>
                  <Icon name="eye" size={14} /> View Details
                </button>
                <div className="row-actions">
                  <button type="button" className="icon-btn" title="Edit" onClick={() => onEdit(s)}>
                    <Icon name="edit" size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Delete"
                    onClick={() => onDelete(s)}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
