import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { getArt, getMaps, getPlaces } from "@/lib/data.server";
import { ArtGallery } from "@/components/art-gallery";
import { MapView } from "@/components/map-view";
export const generateMetadata = () => seoMetadata("/explore");
export default async function ExplorePage() {
  const [art, maps, allPlaces] = await Promise.all([
    getArt(),
    getMaps(),
    getPlaces(),
  ]);
  const places = allPlaces.map((place) => ({
    ...place,
    references: place.references.slice(0, 6),
  }));
  return (
    <main id="main-content" className="page-shell workspace-page">
      <PageSchema path="/explore" />
      <div className="page-top">
        <div>
          <p className="eyebrow">A wider view of the passage</p>
          <h1>Maps & art.</h1>
          <p className="muted">
            Places to find. Scenes to sit with. Another way into the text.
          </p>
        </div>
        <a className="text-link" href="#art">
          Explore the art ↓
        </a>
      </div>
      <section aria-labelledby="map-heading">
        <div className="section-head">
          <h2 id="map-heading">The world around the words.</h2>
          <span className="pill">{places.length.toLocaleString()} places</span>
        </div>
        <MapView maps={maps} places={places} />
      </section>
      <section className="explore-art" id="art">
        <div className="section-head">
          <div>
            <p className="eyebrow">From the art library</p>
            <h2>See the story.</h2>
          </div>
          <span className="pill">{art.length} works</span>
        </div>
        <p className="muted">
          Engravings and paintings linked to passages by scene or theme. These
          are artistic interpretations, each with a source and license.
        </p>
        <ArtGallery works={art} />
      </section>
      <section className="explore-study">
        <h2>A few places to begin.</h2>
        <div className="translation-links">
          <a className="button" href="/bible/bsb/genesis/1">
            The beginning · Genesis 1
          </a>
          <a className="button" href="/bible/bsb/psalms/23">
            The shepherd · Psalm 23
          </a>
          <a className="button" href="/bible/bsb/mark/4">
            The storm · Mark 4
          </a>
          <a className="button" href="/bible/bsb/john/6">
            The sea · John 6
          </a>
        </div>
      </section>
    </main>
  );
}
