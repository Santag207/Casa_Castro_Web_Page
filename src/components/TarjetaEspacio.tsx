import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Amenidad } from "../data/site";
import { AmenityIcon } from "./AmenityIcon";
import { FotoEspacio } from "./FotoEspacio";

/** Una amenidad, habitación o baño: lleva a su página con todo lo que incluye. */
export function TarjetaEspacio({ a }: { a: Amenidad }) {
  return (
    <li className="card card--link">
      <Link to={`/amenidades/${a.id}`} className="card__link" aria-label={`Ver todo sobre ${a.title}`}>
        {a.image && <FotoEspacio src={a.image} alt="" icon={a.icon} className="card__img" />}
        <div className="card__body">
          <span className="card__icon"><AmenityIcon name={a.icon} /></span>
          <h3>{a.title}</h3>
          <p>{a.desc}</p>
          <span className="mas">
            Ver todo <ArrowRight size={15} aria-hidden />
          </span>
        </div>
      </Link>
    </li>
  );
}
