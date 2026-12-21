"use client";
import { useState } from "react";
import {
  chapterHref,
  findBook,
  referenceTranslation,
  type Basemap,
  type Place,
  type Translation,
} from "@/lib/model";

/** The most detailed basemap that contains a place, if any. */
function containingMap(maps: Basemap[], place: Place | undefined) {
  if (!place || place.longitude === null || place.latitude === null)
    return undefined;
  return [...maps]
    .reverse()
    .find(
      (item) =>
        place.longitude! >= item.bounds.west &&
        place.longitude! <= item.bounds.east &&
        place.latitude! >= item.bounds.south &&
        place.latitude! <= item.bounds.north,
    );
}

function PlaceProfile({
  place,
  translation,
}: {
  place: Place;
  translation: Translation;
}) {
  const [all, setAll] = useState(false);
  const references = place.references,
    shown = all ? references : references.slice(0, 8);
  const approximate = place.confidence.label !== "high";
  return (
    <div className="map-place-card" aria-live="polite">
      <h3>{place.name.replace(/\s+\d+$/, "")}</h3>
      <dl className="place-facts">
        {place.modernName &&
          place.modernName !== place.name.replace(/\s+\d+$/, "") && (
            <div>
              <dt>Modern name</dt>
              <dd>{place.modernName}</dd>
            </div>
          )}
        {place.types?.length ? (
          <div>
            <dt>Type</dt>
            <dd>{place.types.join(", ")}</dd>
          </div>
        ) : null}
        <div>
          <dt>Identification</dt>
          <dd>
            {place.latitude === null
              ? "Location unresolved"
              : approximate
                ? `Approximate · ${place.confidence.label} confidence`
                : "High confidence"}
          </dd>
        </div>
      </dl>
      <p className="place-scripture">
        In Scripture: {references.length}{" "}
        {references.length === 1 ? "passage" : "passages"}
      </p>
      <div className="lexical-links">
        {shown.map((ref, i) => (
          <a
            className="text-link"
            key={i}
            href={chapterHref(
              ref.bookSlug,
              ref.chapter,
              referenceTranslation(translation, ref.bookSlug, ref.chapter),
              ref.verse,
            )}
          >
            {findBook(ref.bookSlug)?.name} {ref.chapter}:{ref.verse}
          </a>
        ))}
      </div>
      <p className="place-card-footer">
        {references.length > shown.length && (
          <button className="text-link" onClick={() => setAll(true)}>
            Show all {references.length}
          </button>
        )}
        <a className="source-credit" href={place.sourceUrl}>
          Source record ↗
        </a>
      </p>
    </div>
  );
}

export function MapView({
  maps,
  places,
  compact = false,
  focus,
  translation = "bsb",
}: {
  maps: Basemap[];
  places: Place[];
  compact?: boolean;
  focus?: string;
  translation?: Translation;
}) {
  const focused = places.find((place) => place.id === focus);
  const [region, setRegion] = useState(
      containingMap(maps, focused)?.id ?? maps[0].id,
    ),
    [selected, setSelected] = useState<string | null>(focused?.id ?? null),
    [query, setQuery] = useState("");
  const map = maps.find((item) => item.id === region)!,
    bounds = map.bounds;
  const matched = places.filter((place) =>
    place.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const visible = matched
    .filter(
      (place) =>
        place.longitude !== null &&
        place.latitude !== null &&
        place.longitude >= bounds.west &&
        place.longitude <= bounds.east &&
        place.latitude >= bounds.south &&
        place.latitude <= bounds.north,
    )
    .sort((a, b) => Number(b.id === selected) - Number(a.id === selected))
    .slice(0, compact ? 25 : 50);
  const active = places.find((place) => place.id === selected);
  return (
    <div className={`map-view ${compact ? "compact" : ""}`}>
      <div className="map-controls">
        <label>
          <span className="sr-only">Map region</span>
          <select
            aria-label="Map region"
            value={region}
            onChange={(event) => {
              setRegion(event.target.value);
              setSelected(null);
            }}
          >
            {maps.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        {!compact && (
          <label className="map-search">
            <span className="sr-only">Find a place</span>
            <input
              aria-label="Find a place"
              type="search"
              placeholder="Find a place…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        )}
      </div>
      {active && compact && (
        <PlaceProfile
          key={active.id}
          place={active}
          translation={translation}
        />
      )}
      <div
        className="geographic-map"
        style={{ aspectRatio: `${map.width}/${map.height}` }}
      >
        <img
          src={`/${map.file}`}
          alt={`${map.title}: geographic context map`}
          width={map.width}
          height={map.height}
        />
        {visible.map((place) => (
          <button
            className={`map-marker ${selected === place.id ? "selected" : ""}`}
            key={place.id}
            style={{
              left: `${((place.longitude! - bounds.west) / (bounds.east - bounds.west)) * 100}%`,
              top: `${((bounds.north - place.latitude!) / (bounds.north - bounds.south)) * 100}%`,
            }}
            aria-label={`${place.name}, approximate location (${place.confidence.label})`}
            aria-pressed={selected === place.id}
            onClick={() => setSelected(place.id)}
            title={place.name}
          >
            <span />
          </button>
        ))}
      </div>
      {active && !compact && (
        <PlaceProfile
          key={active.id}
          place={active}
          translation={translation}
        />
      )}
      <p className="source-credit">
        {visible.length} mapped {visible.length === 1 ? "place" : "places"}{" "}
        shown. Modern geographic context; ancient borders are not reconstructed.
        Positions are approximate. <a href={map.sourceUrl}>Natural Earth</a>{" "}
        basemap (public domain);{" "}
        <a href="https://www.openbible.info/geo/">OpenBible.info</a> places (CC
        BY). OSM-derived coordinates: © OpenStreetMap contributors, ODbL.
      </p>
      {!visible.length && (
        <p className="muted">
          No mapped places for this selection in this region. Try a wider
          region.
        </p>
      )}
      <ul className="place-list">
        {matched.slice(0, compact ? 12 : 50).map((place) => (
          <li key={place.id}>
            <button
              className="text-link"
              onClick={() => {
                setSelected(place.id);
                if (!visible.some((item) => item.id === place.id)) {
                  const containing = containingMap(maps, place);
                  if (containing) setRegion(containing.id);
                }
              }}
              aria-pressed={selected === place.id}
            >
              {place.name}
            </button>
            <small>
              {place.latitude === null
                ? "Location unresolved"
                : `${place.confidence.label} · approximate`}
            </small>
          </li>
        ))}
      </ul>
      {matched.length > (compact ? 12 : 50) && (
        <p className="source-credit">
          Showing the first {compact ? 12 : 50} of {matched.length} places.
          Narrow the search to find a name.
        </p>
      )}
    </div>
  );
}
