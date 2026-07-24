function EmployeeModal({ isOpen, title, onConfirm, onCancel })
{
    if (!isOpen) return null;

    return (
        <div className="sev-modal-backdrop">
            <div className="sev-modal-card">
                <h3 className="sev-modal-card__title">{title}</h3>
                <div className="sev-form-actions">
                    <button className="sev-btn sev-btn--submit" onClick={onConfirm}>
                        Да
                    </button>
                    <button className="sev-btn sev-btn--cancel" onClick={onCancel}>
                        Нет
                    </button>
                </div>
            </div>
        </div>
    );
}

export default EmployeeModal;