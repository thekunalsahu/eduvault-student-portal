import { useCallback, useEffect, useState } from 'react';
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

  // Teacher directory state
  const [students, setStudents] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [stats, setStats] = useState({ totalStudents: 0, totalCourses: 0, averagePercentage: 0 });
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
        setStats(statsRes);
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

  // LOGGED IN AS STUDENT -> Private profile space (own details & edit only)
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

  // LOGGED IN AS TEACHER -> Full student directory
  return (
    <div className="app-shell">
      <header className="app-header purple-header">
        <div className="container header-inner">
          <div className="brand">
            <div className="brand-mark">
              <Icon name="cap" size={24} />
            </div>
            <div>
              <h1>EduVault Teacher Portal</h1>
              <p>Welcome, {authUser.name} &bull; {authUser.department || 'Faculty'}</p>
            </div>
          </div>

          <div className="header-right">
            <div className="verified-pill">
              <Icon name="shield" size={14} />
              <span>Teacher Access</span>
            </div>
            <button type="button" className="btn btn-header-logout" onClick={handleLogout}>
              <Icon name="log-out" size={15} /> Log out
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon indigo">
              <Icon name="users" size={20} />
            </div>
            <div>
              <span className="stat-label">Total Students</span>
              <strong className="stat-value">{stats.totalStudents}</strong>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon emerald">
              <Icon name="book" size={20} />
            </div>
            <div>
              <span className="stat-label">Active Courses</span>
              <strong className="stat-value">{stats.totalCourses}</strong>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber">
              <Icon name="award" size={20} />
            </div>
            <div>
              <span className="stat-label">Average Score</span>
              <strong className="stat-value">
                {stats.averagePercentage ? `${stats.averagePercentage}%` : '—'}
              </strong>
            </div>
          </div>
        </section>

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
              notify('Students register their own accounts from the Student Sign Up screen.', 'success')
            }
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="container footer-inner">
          <span>EduVault &bull; Role-Protected Student &amp; Teacher REST API</span>
          <code>SQLite + Scrypt Password Auth + Bearer Sessions</code>
        </div>
      </footer>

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
