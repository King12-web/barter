import Avatar from "./Avatar.jsx";
import ActionButton from "../ActionButton.jsx";
import { StarIcon, CampusIcon, ArrowIcon } from "./Icons.jsx";
import { overlap } from "../../lib/matcher.js";
import { ratingText } from "../../lib/board.js";
import { topBadge } from "../../lib/badges.js";

/* A student you can swap with, showing exactly what each side gives. */
function MatchCard({ me, person, showCampus, saved, onSave, onPropose }) {
  const give = overlap(me.offers, person.needs)[0];
  const get = overlap(person.offers, me.needs)[0];

  return (
    <article className="bd-card is-match">
      <div className="bd-who">
        <Avatar person={person} />
        <div>
          <h3>{person.name}</h3>
          <p className="bd-meta"><StarIcon filled />{ratingText(person)}{topBadge(person) && <span className="bd-trust">{topBadge(person).label}</span>}</p>
          {showCampus && person.institution && <p className="bd-campus"><CampusIcon />{person.institution}</p>}
        </div>
        <button type="button" className="bd-star" aria-label={(saved ? "Remove " : "Save ") + person.name} aria-pressed={saved} onClick={onSave}>
          <StarIcon filled={saved} />
        </button>
      </div>

      <div className="bd-deal">
        <div className="give"><small>YOU GIVE</small><b>{give}</b></div>
        <div className="get"><small>YOU GET</small><b>{get}</b></div>
      </div>

      <ActionButton className="bd-primary" onClick={onPropose}>Propose trade <ArrowIcon /></ActionButton>
    </article>
  );
}

export default MatchCard;
