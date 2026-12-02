import Avatar from "./Avatar.jsx";
import ActionButton from "../ActionButton.jsx";
import { StarIcon, CheckIcon, CampusIcon } from "./Icons.jsx";
import { ratingText } from "../../lib/board.js";
import { topBadge } from "../../lib/badges.js";

/* One student. Skills that match yours are solid with a tick. */
function PersonCard({ me, person, showCampus, shownOffers, isMatch, saved, onSave, onPropose }) {
  const mine = me ? { offers: me.offers, needs: me.needs } : { offers: [], needs: [] };

  return (
    <article className={"bd-card" + (isMatch ? " is-match" : "")}>
      <div className="bd-who">
        <Avatar person={person} />
        <div>
          <h3>{person.name}</h3>
          <p className="bd-meta">
            <StarIcon filled />{ratingText(person)}
            {isMatch && <span className="bd-badge">Match</span>}
            {topBadge(person) && <span className="bd-trust">{topBadge(person).label}</span>}
          </p>
          {showCampus && person.institution && <p className="bd-campus"><CampusIcon />{person.institution}</p>}
        </div>
        <button type="button" className="bd-star" aria-label={(saved ? "Remove " : "Save ") + person.name} aria-pressed={saved} onClick={onSave}>
          <StarIcon filled={saved} />
        </button>
      </div>

      <div className="bd-skills">
        <small>OFFERS</small>
        <div className="bd-pills">
          {shownOffers.map((skill) => {
            const hit = mine.needs.includes(skill);
            return <span key={skill} className={"bd-pill " + (hit ? "o2" : "o1")}>{hit && <CheckIcon />}{skill}</span>;
          })}
        </div>
        <small>NEEDS</small>
        <div className="bd-pills">
          {person.needs.length === 0 && <span className="bd-pill none">nothing listed</span>}
          {person.needs.map((skill) => {
            const hit = mine.offers.includes(skill);
            return <span key={skill} className={"bd-pill " + (hit ? "n2" : "n1")}>{hit && <CheckIcon />}{skill}</span>;
          })}
        </div>
      </div>

      <ActionButton className={isMatch ? "bd-primary" : "bd-outline"} onClick={onPropose}>Propose swap</ActionButton>
    </article>
  );
}

export default PersonCard;
