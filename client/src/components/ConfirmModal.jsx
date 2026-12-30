import { Icon } from './Icons.jsx';

export default function ConfirmModal({ student, loading, onCancel, onConfirm }) {
  if (!student) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel} role="dialog" aria-modal="true">
      <div className="modal-panel confirm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-icon">
          <Icon name="trash" size={24} />
        </div>
        <h3>Delete Student Record?</h3>
        <p>
          Are you sure you want to permanently remove{' '}
          <strong>
            {student.first_name} {student.last_name}
          </strong>{' '}
          ({student.roll_number || `#${student.id}`}) from the database? This action cannot be
          undone.
        </p>
        <div className="confirm-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" /> Deleting...
              </>
            ) : (
              'Delete Permanently'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
