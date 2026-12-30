import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteStudent,
  fetchMe,
  fetchStats,
  fetchStudents,
  getStoredToken,
  logoutUser,
  setStoredToken,
} from './api.js';
import LandingPage from './components/LandingPage.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import StudentPortal from './components/StudentPortal.jsx';
import StudentForm from './components/StudentForm.jsx';
import StudentList from './components/StudentList.jsx';
import StudentDetailModal from './components/StudentDetailModal.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';
import { Icon } from './components/Icons.jsx';
import { getInitials } from './constants.js';

const DEFAULT_FILTERS = {
  search: '',
  course: '',
  semester: '',
  gender: '',
  sort: 'newest',
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [authUser, setAuthUser] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);

  // Unauthenticated view state: 'landing' -> 'auth'
  const [publicView, setPublicView] = useState('landing');
  const [authIntent, setAuthIntent] = useState({ role: 'student', mode: 'login' });

  // Teacher portal state
  const [teacherTab, setTeacherTab] = useState('directory'); // 'directory' | 'top' | 'analytics'
  const [students, setStudents] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalCourses: 0,
    averagePercentage: 0,
    courseBreakdown: [],
  });
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudentId, setViewingStudentId] = useState(null);
  const [deletingStudent, setDeletingStudent] = useState(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Restore session on reload if token exists
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBooting(false);
      return;
    }
    fetchMe()
      .then((res) => {
        setAuthUser(res.user);
        if (res.role === 'student') {
          setStudentProfile(res.student);
        }
      })
      .catch(() => {
        setStoredToken('');
        setAuthUser(null);
        setStudentProfile(null);
      })
      .finally(() => setBooting(false));
  }, []);

  const loadTeacherData = useCallback(
    async (activeFilters) => {
      if (authUser?.role !== 'teacher') return;
      setLoadingList(true);
      try {
        const [statsRes, listRes] = await Promise.all([
          fetchStats(),
          fetchStudents(activeFilters),
        ]);
        setStats({
          totalStudents: statsRes.totalStudents || 0,
          totalCourses: statsRes.totalCourses || 0,
          averagePercentage: statsRes.averagePercentage || 0,
          courseBreakdown: statsRes.courseBreakdown || [],
        });
        setStudents(listRes.students || []);
      } catch (err) {
        notify(err.message || 'Could not load students directory.', 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [authUser, notify]
  );

  useEffect(() => {
    if (authUser?.role !== 'teacher') return;
    const timer = setTimeout(() => {
      loadTeacherData(filters);
    }, filters.search ? 220 : 0);
    return () => clearTimeout(timer);
  }, [authUser, filters, loadTeacherData]);

  const topScore = useMemo(() => {
    const scores = students
      .map((s) => (s.percentage !== null && s.percentage !== undefined ? Number(s.percentage) : null))
      .filter((v) => v !== null && !Number.isNaN(v));
    return scores.length ? Math.max(...scores) : null;
  }, [students]);

  const maxCourseCount = useMemo(() => {
    const counts = (stats.courseBreakdown || []).map((c) => Number(c.count));
    return counts.length ? Math.max(...counts) : 1;
  }, [stats.courseBreakdown]);

  function handleNavigateAuth(intent) {
    setAuthIntent(intent);
    setPublicView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLoginSuccess(payload) {
    setStoredToken(payload.token);
    setAuthUser(payload.user);
    if (payload.user.role === 'student') {
      setStudentProfile(payload.student);
    } else {
      setStudentProfile(null);
      setEditingStudent(null);
      setTeacherTab('directory');
    }
  }

  async function handleLogout() {
    try {
      await logoutUser();
    } catch {
      // ignore logout network error
    }
    setStoredToken('');
    setAuthUser(null);
    setStudentProfile(null);
    setEditingStudent(null);
    setViewingStudentId(null);
    setStudents([]);
    setPublicView('landing');
    notify('Logged out securely.', 'success');
  }

  async function handleConfirmDelete() {
    if (!deletingStudent) return;
    setDeletingLoading(true);
    try {
      const res = await deleteStudent(deletingStudent.id);
      notify(res.message, 'success');
      if (viewingStudentId === deletingStudent.id) setViewingStudentId(null);
      setDeletingStudent(null);
      loadTeacherData(filters);
    } catch (err) {
      notify(err.message || 'Failed to delete student record.', 'error');
    } finally {
      setDeletingLoading(false);
    }
  }

  function switchTeacherTab(nextTab) {
    setEditingStudent(null);
    setTeacherTab(nextTab);
    if (nextTab === 'top') {
      setFilters((prev) => ({ ...prev, sort: 'percentage_desc' }));
    } else if (nextTab === 'directory' && filters.sort === 'percentage_desc') {
      setFilters((prev) => ({ ...prev, sort: 'newest' }));
    }
  }

  if (booting) {
    return (
      <div className="boot-screen">
        <div className="boot-card">
          <span className="spinner spinner-lg" />
          <p>Verifying session...</p>
        </div>
      </div>
    );
  }

  const toastEl = toast ? (
    <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">
      <Icon name={toast.type === 'error' ? 'alert' : 'check'} size={16} />
      <span>{toast.message}</span>
      <button
        type="button"
        className="toast-close"
        onClick={() => setToast(null)}
        aria-label="Dismiss notification"
      >
        <Icon name="x" size={14} />
      </button>
    </div>
  ) : null;

  // NOT LOGGED IN -> Landing Page first, then Login / Sign Up
  if (!authUser) {
    if (publicView === 'landing') {
      return (
        <>
          <LandingPage onNavigateAuth={handleNavigateAuth} />
          {toastEl}
        </>
      );
    }
    return (
      <>
        <AuthScreen
          key={`${authIntent.role}-${authIntent.mode}`}
          initialRole={authIntent.role}
          initialMode={authIntent.mode}
          onBackToHome={() => setPublicView('landing')}
          onLoginSuccess={handleLoginSuccess}
          onNotify={notify}
        />
        {toastEl}
      </>
    );
  }

  // LOGGED IN AS STUDENT -> Full-width monochrome Student Space
  if (authUser.role === 'student' && studentProfile) {
    return (
      <>
        <StudentPortal
          student={studentProfile}
          onLogout={handleLogout}
          onNotify={notify}
        />
        {toastEl}
      </>
    );
  }

  // LOGGED IN AS TEACHER -> Matching Full-Width Monochrome Dashboard
  const teacherPageMeta = editingStudent
    ? {
        title: `Edit: ${editingStudent.first_name} ${editingStudent.last_name}`,
        sub: `Modifying student record #${editingStudent.id} via PUT /api/students/${editingStudent.id}`,
      }
    : teacherTab === 'analytics'
    ? {
        title: 'Course Analytics',
        sub: 'Live breakdown of student enrollment across all registered programs',
      }
    : teacherTab === 'top'
    ? {
        title: 'Top Performers',
        sub: 'Students ranked from highest to lowest academic score',
      }
    : {
        title: 'Student Directory',
        sub: 'Search, filter, inspect, edit, and export all saved student records',
      };

  const teacherInitials = getInitials(
    (authUser.name || 'Teacher').split(' ').slice(-2, -1)[0] || 'T',
    (authUser.name || 'Portal').split(' ').slice(-1)[0] || 'P'
  );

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
            <span>Teacher Portal</span>
          </div>
        </div>

        <div className="sb-user-card">
          <span className="sb-avatar">{teacherInitials}</span>
          <div className="sb-user-info">
            <strong>{authUser.name}</strong>
            <span>{authUser.department || 'Faculty Admin'}</span>
          </div>
        </div>

        <nav className="sb-nav" aria-label="Teacher navigation">
          <span className="sb-section-label">Management</span>
          <button
            type="button"
            className={`sb-nav-btn ${!editingStudent && teacherTab === 'directory' ? 'active' : ''}`}
            onClick={() => switchTeacherTab('directory')}
          >
            <Icon name="users" size={17} />
            <span>Student Directory</span>
            <span className="sb-count">{stats.totalStudents}</span>
          </button>
          <button
            type="button"
            className={`sb-nav-btn ${!editingStudent && teacherTab === 'top' ? 'active' : ''}`}
            onClick={() => switchTeacherTab('top')}
          >
            <Icon name="award" size={17} />
            <span>Top Performers</span>
          </button>
          <button
            type="button"
            className={`sb-nav-btn ${!editingStudent && teacherTab === 'analytics' ? 'active' : ''}`}
            onClick={() => switchTeacherTab('analytics')}
          >
            <Icon name="grid" size={17} />
            <span>Course Analytics</span>
          </button>

          <span className="sb-section-label">Actions</span>
          <button
            type="button"
            className="sb-nav-btn subtle"
            onClick={() => loadTeacherData(filters)}
          >
            <Icon name="refresh" size={16} />
            <span>Sync Database</span>
          </button>
          <button
            type="button"
            className="sb-nav-btn subtle"
            onClick={() =>
              notify(
                'Students register their own accounts from the Student Sign Up screen.',
                'success'
              )
            }
          >
            <Icon name="user-plus" size={16} />
            <span>Registration Info</span>
          </button>
        </nav>

        <div className="sb-footer">
          <div className="sb-status-chip">
            <span className="sb-live-dot" />
            <span>Faculty Admin Session</span>
          </div>
          <button type="button" className="sb-logout-btn" onClick={handleLogout}>
            <Icon name="log-out" size={16} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* RIGHT FULL-WIDTH MAIN WORKSPACE */}
      <div className="dash-main-wrap">
        <header className="dash-topbar no-print">
          <div className="topbar-left">
            <h1>{teacherPageMeta.title}</h1>
            <p>{teacherPageMeta.sub}</p>
          </div>
          <div className="topbar-right">
            <span className="topbar-verified">
              <Icon name="shield" size={14} />
              <span>Teacher Access</span>
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadTeacherData(filters)}
              disabled={loadingList}
            >
              <Icon name="refresh" size={14} />
              <span>{loadingList ? 'Loading...' : 'Refresh'}</span>
            </button>
          </div>
        </header>

        {/* Mobile Nav Switcher */}
        <div className="dash-mobile-tabs no-print">
          <button
            type="button"
            className={teacherTab === 'directory' ? 'active' : ''}
            onClick={() => switchTeacherTab('directory')}
          >
            Students
          </button>
          <button
            type="button"
            className={teacherTab === 'top' ? 'active' : ''}
            onClick={() => switchTeacherTab('top')}
          >
            Top
          </button>
          <button
            type="button"
            className={teacherTab === 'analytics' ? 'active' : ''}
            onClick={() => switchTeacherTab('analytics')}
          >
            Analytics
          </button>
          <button type="button" className="mobile-logout" onClick={handleLogout}>
            Log out
          </button>
        </div>

        <main className="dash-content">
          {/* Dark Editorial Faculty Banner */}
          {!editingStudent && (
            <section className="hero-banner-dark compact animate-rise">
              <div className="hero-banner-pattern" aria-hidden="true" />
              <div className="hero-banner-left">
                <div className="hero-monogram">{teacherInitials}</div>
                <div className="hero-banner-text">
                  <div className="hero-banner-badges">
                    <span className="banner-pill solid">
                      <Icon name="shield" size={12} /> Faculty Access
                    </span>
                    <span className="banner-pill outline">
                      {authUser.department || 'Computer Science'}
                    </span>
                  </div>
                  <h2>Welcome, {authUser.name}</h2>
                  <p>
                    Managing <strong>{stats.totalStudents}</strong> student record
                    {stats.totalStudents === 1 ? '' : 's'} across{' '}
                    <strong>{stats.totalCourses}</strong> active course
                    {stats.totalCourses === 1 ? '' : 's'}.
                  </p>
                </div>
              </div>
              <div className="hero-banner-actions">
                <button
                  type="button"
                  className="banner-btn ghost"
                  onClick={() => switchTeacherTab(teacherTab === 'analytics' ? 'directory' : 'analytics')}
                >
                  <Icon name={teacherTab === 'analytics' ? 'list' : 'grid'} size={15} />
                  <span>{teacherTab === 'analytics' ? 'View Directory' : 'Course Analytics'}</span>
                </button>
              </div>
            </section>
          )}

          {/* 4-COLUMN FULL-WIDTH KPI STRIP */}
          {!editingStudent && (
            <section className="kpi-grid-4">
              <div className="kpi-card">
                <div className="kpi-head">
                  <span>Total Students</span>
                  <Icon name="users" size={16} />
                </div>
                <strong className="kpi-value">{stats.totalStudents}</strong>
                <span className="kpi-sub">Registered in SQLite database</span>
              </div>

              <div className="kpi-card">
                <div className="kpi-head">
                  <span>Active Courses</span>
                  <Icon name="book" size={16} />
                </div>
                <strong className="kpi-value">{stats.totalCourses}</strong>
                <span className="kpi-sub">Unique academic programs</span>
              </div>

              <div className="kpi-card">
                <div className="kpi-head">
                  <span>Average Score</span>
                  <Icon name="award" size={16} />
                </div>
                <strong className="kpi-value">
                  {stats.averagePercentage ? `${stats.averagePercentage}%` : '—'}
                </strong>
                <div className="kpi-bar">
                  <span style={{ width: `${Math.min(100, stats.averagePercentage || 0)}%` }} />
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-head">
                  <span>Highest Score</span>
                  <Icon name="check" size={16} />
                </div>
                <strong className="kpi-value">
                  {topScore !== null ? `${topScore.toFixed(1)}%` : '—'}
                </strong>
                <div className="kpi-bar">
                  <span style={{ width: `${Math.min(100, topScore || 0)}%` }} />
                </div>
              </div>
            </section>
          )}

          {editingStudent ? (
            <StudentForm
              editingStudent={editingStudent}
              mode="teacher"
              onSaved={() => {
                setEditingStudent(null);
                loadTeacherData(filters);
              }}
              onCancelEdit={() => setEditingStudent(null)}
              onNotify={notify}
            />
          ) : teacherTab === 'analytics' ? (
            <section className="analytics-grid animate-rise">
              <article className="bento-card bento-span-2">
                <header className="bento-card-head">
                  <span className="bento-icon">
                    <Icon name="book" size={16} />
                  </span>
                  <div>
                    <h3>Enrollment by Course</h3>
                    <p>Live distribution from GET /api/stats</p>
                  </div>
                </header>
                {stats.courseBreakdown.length === 0 ? (
                  <p className="muted">No course data available yet.</p>
                ) : (
                  <div className="course-bars">
                    {stats.courseBreakdown.map((item) => {
                      const pct = Math.round((Number(item.count) / maxCourseCount) * 100);
                      return (
                        <div key={item.course} className="course-bar-row">
                          <div className="course-bar-label">
                            <strong>{item.course}</strong>
                            <span>
                              {item.count} student{item.count === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="course-bar-track">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>

              <article className="bento-card">
                <header className="bento-card-head">
                  <span className="bento-icon">
                    <Icon name="database" size={16} />
                  </span>
                  <div>
                    <h3>API &amp; Security Overview</h3>
                    <p>Protected faculty endpoints</p>
                  </div>
                </header>
                <div className="api-summary-list">
                  <div>
                    <code>GET /api/students</code>
                    <span>Teacher only</span>
                  </div>
                  <div>
                    <code>GET /api/stats</code>
                    <span>Teacher only</span>
                  </div>
                  <div>
                    <code>PUT /api/students/:id</code>
                    <span>Teacher / Owner</span>
                  </div>
                  <div>
                    <code>DELETE /api/students/:id</code>
                    <span>Teacher only</span>
                  </div>
                </div>
              </article>
            </section>
          ) : (
            <StudentList
              students={students}
              loading={loadingList}
              filters={filters}
              onFilterChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
              onRefresh={() => loadTeacherData(filters)}
              onView={(id) => setViewingStudentId(id)}
              onEdit={(student) => {
                setViewingStudentId(null);
                setEditingStudent(student);
              }}
              onDelete={(student) => setDeletingStudent(student)}
              onGoToAdd={() =>
                notify(
                  'Students register their own accounts from the Student Sign Up screen.',
                  'success'
                )
              }
            />
          )}
        </main>
      </div>

      {viewingStudentId !== null && (
        <StudentDetailModal
          studentId={viewingStudentId}
          onClose={() => setViewingStudentId(null)}
          onEdit={(student) => {
            setViewingStudentId(null);
            setEditingStudent(student);
          }}
          onNotify={notify}
        />
      )}

      <ConfirmModal
        student={deletingStudent}
        loading={deletingLoading}
        onCancel={() => setDeletingStudent(null)}
        onConfirm={handleConfirmDelete}
      />

      {toastEl}
    </div>
  );
}
