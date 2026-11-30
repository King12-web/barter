import Spinner from "./Spinner.jsx";

/* A centred spinner with a short message, for a page or a list that
   is still being fetched. Inside buttons use ActionButton instead. */
function Loading({ label = "Loading..." }) {
  return (
    <div className="empty" role="status" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
      <Spinner size={30} color="var(--blue)" />
      <p>{label}</p>
    </div>
  );
}

export default Loading;
