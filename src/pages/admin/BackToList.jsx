/* Phones show either a list or the selected item; this goes back.
   Hidden on wide screens, where both are visible. */
function BackToList({ label, onClick }) {
  return (
    <button type="button" className="admin-back-list" onClick={onClick}>
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
      {label}
    </button>
  );
}

export default BackToList;
