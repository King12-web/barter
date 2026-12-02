import Avatar from "./Avatar.jsx";
import ActionButton from "../ActionButton.jsx";
import { SwapIcon, StarIcon, CampusIcon, ArrowIcon, ChevronLeft, ChevronRight } from "./Icons.jsx";
import { overlap } from "../../lib/matcher.js";
import { ratingText, toneFor, initials } from "../../lib/board.js";
import { topBadge } from "../../lib/badges.js";

/* The best match, featured: you on one side, them on the other, and
   exactly what each of you would give. */
function Spotlight({ me, person, showCampus, saved, index, total, onSave, onPropose, onPrev, onNext }) {
  const give = overlap(me.offers, person.needs)[0];
  const get = overlap(person.offers, me.needs)[0];
  const myTone = toneFor(me.uid || me.name);

  return (
    <article className="bd-spot" aria-live="polite">
      <div className="bd-stage">
        <svg className="bd-curve" viewBox="0 0 300 220" aria-hidden="true">
          <path d="M5 140 Q75 30 150 85 T295 60" /><path d="M5 180 Q90 70 165 125 T295 105" />
        </svg>
        <div className="bd-stage-person">
          <div className="bd-av bd-av-xl" style={{ background: myTone.bg, color: myTone.fg }}>
            {me.photoURL ? <img src={me.photoURL} alt="" /> : initials(me.name)}
          </div>
          You
        </div>
        <div className="bd-link"><SwapIcon /></div>
        <div className="bd-stage-person">
          <Avatar person={person} className="bd-av-xl" />
          {person.name.split(" ")[0]}
        </div>
      </div>

      <div className="bd-spot-info">
        <div className="bd-spot-head">
          <div>
            <h3>{person.name}</h3>
            <p className="bd-meta"><StarIcon filled />{ratingText(person)}{topBadge(person) && <span className="bd-trust">{topBadge(person).label}</span>}</p>
            {showCampus && person.institution && <p className="bd-campus"><CampusIcon />{person.institution}</p>}
          </div>
          <button type="button" className="bd-star" aria-label={saved ? "Remove from saved" : "Save for later"} aria-pressed={saved} onClick={onSave}>
            <StarIcon filled={saved} />
          </button>
        </div>

        <div className="bd-deal">
          <div className="give"><small>YOU GIVE</small><b>{give}</b></div>
          <div className="get"><small>YOU GET</small><b>{get}</b></div>
        </div>

        <div className="bd-spot-foot">
          <ActionButton className="bd-primary" onClick={onPropose}>Propose trade <ArrowIcon /></ActionButton>
          {total > 1 && (
            <div className="bd-pager">
              <button type="button" aria-label="Previous match" onClick={onPrev}><ChevronLeft /></button>
              <span>{index + 1} of {total}</span>
              <button type="button" aria-label="Next match" onClick={onNext}><ChevronRight /></button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default Spotlight;
