import { ArrowUpRight } from "lucide-react";
import {
  roundThreeConcepts,
  RoundThreeLockup,
  RoundThreeMark,
  type RoundThreeId,
} from "./round-three-marks";

export function RoundThreeCards({
  active,
  onPreview,
}: {
  active: RoundThreeId;
  onPreview: (id: RoundThreeId) => void;
}) {
  return (
    <section
      id="r3-concepts"
      className="r3-concepts"
      aria-label="Four logo directions"
    >
      {roundThreeConcepts.map((concept) => (
        <article
          className="r3-card"
          key={concept.id}
          data-active={active === concept.id}
          data-selected={concept.id === "colophon"}
        >
          <div className="r3-card-label">
            <span>
              <b>{concept.letter}</b>
              {concept.id === "colophon"
                ? "Selected direction"
                : concept.category}
            </span>
            <button
              onClick={() => onPreview(concept.id)}
              aria-label={`Preview ${concept.letter}: ${concept.title}`}
            >
              Preview <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="r3-logo-plate">
            <RoundThreeLockup id={concept.id} />
          </div>
          <div className="r3-card-description">
            <h2>{concept.title}</h2>
            <p className="r3-idea">{concept.idea}</p>
            <p>{concept.description}</p>
          </div>
          <div
            className="r3-scale-row"
            aria-label="Small-size and reversed samples"
          >
            {[16, 24, 32].map((size) => (
              <span key={size}>
                <RoundThreeMark id={concept.id} size={size} />
                <small>{size}px</small>
              </span>
            ))}
            <span className="r3-reverse">
              <RoundThreeMark id={concept.id} size={32} />
            </span>
            <a
              href={`/brand-concepts/round-three/${concept.id}.svg`}
              download
              aria-label={`Download ${concept.letter} SVG`}
            >
              SVG
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </div>
          <details className="r3-rationale">
            <summary>Simple. Appropriate. Distinct.</summary>
            <dl>
              <dt>Simple</dt>
              <dd>{concept.simple}</dd>
              <dt>Appropriate</dt>
              <dd>{concept.appropriate}</dd>
              <dt>Distinct</dt>
              <dd>{concept.distinct}</dd>
            </dl>
          </details>
        </article>
      ))}
    </section>
  );
}
