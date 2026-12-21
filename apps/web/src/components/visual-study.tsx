"use client";
import { useEffect, useState } from "react";
import { MapView } from "./map-view";
import { ArtGallery } from "./art-gallery";
import type { Art, Basemap, Place, Translation } from "@/lib/model";

export function VisualStudy({
  book,
  chapter,
  tab,
  focus,
  translation = "bsb",
  word,
}: {
  book: string;
  chapter: number;
  tab: "places" | "art";
  focus?: string;
  translation?: Translation;
  word?: { text: string; onStudy: () => void };
}) {
  const [data, setData] = useState<{
      art: Art[];
      maps: Basemap[];
      places: Place[];
      index: Record<string, string[]>;
    } | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(
      [
        "art.json",
        "maps.json",
        "places/places.json",
        "places/places-osm.json",
        "places/by-chapter.json",
      ].map((path) =>
        fetch(`/data/${path}`, { signal: controller.signal }).then(
          (response) => {
            if (!response.ok)
              throw new Error(
                "The visual sources couldn’t load. Save them for offline reading in Settings.",
              );
            return response.json();
          },
        ),
      ),
    ).then(
      ([art, maps, places, osm, index]) =>
        setData({ art, maps, places: [...places, ...osm], index }),
      (error) => {
        if (error.name !== "AbortError") setError(error.message);
      },
    );
    return () => controller.abort();
  }, []);
  if (error) return <p role="status">{error}</p>;
  if (!data)
    return (
      <p className="muted" role="status">
        Opening the visual sources…
      </p>
    );
  const ids = new Set(data.index[`${book}.${chapter}`] ?? []),
    places = data.places.filter((place) => ids.has(place.id));
  return tab === "art" ? (
    <>
      <p className="eyebrow">Art & the passage</p>
      <ArtGallery
        compact
        works={data.art.filter((work) =>
          work.passages.some(
            (passage) =>
              passage.bookSlug === book && passage.chapter === chapter,
          ),
        )}
      />
      <p className="source-credit">
        Historical artistic interpretations, with source and license details on
        each work.
      </p>
    </>
  ) : (
    <>
      <p className="eyebrow">Places & the passage</p>
      <h3>Find your bearings.</h3>
      {places.length ? (
        <>
          <MapView
            key={focus ?? "chapter"}
            compact
            maps={data.maps}
            places={places}
            focus={focus}
            translation={translation}
          />
          {focus && word && (
            <p className="source-credit">
              The word in the verse:{" "}
              <button className="text-link" onClick={word.onStudy}>
                study {word.text}
              </button>
            </p>
          )}
        </>
      ) : (
        <>
          <p className="muted">
            This source has no place associations for this chapter. The map
            below provides regional context.
          </p>
          <MapView compact maps={data.maps} places={[]} />
        </>
      )}
      <a className="text-link" href="/explore">
        Open maps & art
      </a>
    </>
  );
}
