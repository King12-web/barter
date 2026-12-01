import { initials, toneFor, personId } from "../../lib/board.js";

/* Profile photo if there is one, otherwise coloured initials. */
function Avatar({ person, className = "" }) {
  const tone = toneFor(personId(person) || person.name);
  return (
    <div className={"bd-av " + className} style={{ background: tone.bg, color: tone.fg }}>
      {person.photoURL
        ? <img src={person.photoURL} alt="" />
        : initials(person.name)}
    </div>
  );
}

export default Avatar;
