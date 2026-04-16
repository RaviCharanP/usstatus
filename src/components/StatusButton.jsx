function StatusButton({ label, onClick }) {
  return (
    <button type="button" className="status-button" onClick={() => onClick(label)}>
      {label}
    </button>
  );
}

export default StatusButton;
