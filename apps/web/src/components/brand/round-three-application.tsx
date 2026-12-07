import Image from "next/image";
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import {
  RoundThreeLockup,
  RoundThreeMark,
  type RoundThreeId,
} from "./round-three-marks";

export function RoundThreeApplication({
  id,
  dark,
}: {
  id: RoundThreeId;
  dark: boolean;
}) {
  return (
    <div className="r3-applications" data-tone={dark ? "dark" : "light"}>
      <div
        className="r3-desktop-preview"
        aria-label="Desktop reader identity preview"
      >
        <div className="r3-preview-toolbar">
          <RoundThreeLockup id={id} />
          <div className="r3-preview-passage">
            <ChevronLeft size={16} />
            <span>John 3</span>
            <ChevronDown size={12} />
            <span>BSB</span>
            <ChevronDown size={12} />
            <ChevronRight size={16} />
          </div>
          <div className="r3-preview-actions">
            <BookOpen size={18} />
            <span>Aa</span>
            <Search size={18} />
          </div>
        </div>
        <div className="r3-preview-reading">
          <h3>John 3</h3>
          <p>
            <sup>16</sup> For God so loved the world that He gave His one and
            only Son, that everyone who believes in Him shall not perish but
            have eternal life.
          </p>
          <p>
            <sup>17</sup> For God did not send His Son into the world to condemn
            the world, but to save the world through Him.
          </p>
          <small>Berean Standard Bible · Public domain</small>
        </div>
      </div>
      <div className="r3-secondary-previews">
        <div
          className="r3-phone-preview"
          aria-label="Phone reader identity preview"
        >
          <div className="r3-phone-toolbar">
            <RoundThreeMark id={id} size={24} />
            <span>
              John 3 <ChevronDown size={11} />
            </span>
            <span>
              BSB <ChevronDown size={11} />
            </span>
            <span>•••</span>
          </div>
          <article>
            <h3>John 3</h3>
            <p>
              <sup>16</sup> For God so loved the world that He gave His one and
              only Son, that everyone who believes in Him shall not perish but
              have eternal life.
            </p>
          </article>
        </div>
        <div
          className="r3-icon-preview"
          aria-label="App icon and browser tab identity previews"
        >
          <div className="r3-app-icon">
            {id === "colophon" ? (
              <Image
                src="/brand/app-icon-512.png?v=colophon-1"
                alt="Scholion Bible colophon app icon"
                width={140}
                height={140}
                unoptimized
              />
            ) : (
              <RoundThreeMark id={id} size={84} />
            )}
          </div>
          <p>Scholion Bible</p>
          <small>Future Mac & iOS app icon</small>
          <div className="r3-browser-tab">
            <RoundThreeMark id={id} size={16} />
            <span>John 3 · Scholion Bible</span>
            <span>×</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const references = [
  {
    name: "Simply My Bible",
    src: "simply-my-bible.png",
    href: "https://simplymybible.com/",
    note: "Illustrated open book",
  },
  {
    name: "YouVersion",
    src: "youversion.png",
    href: "https://www.youversion.com/bible-app",
    note: "Named Bible cover",
  },
  {
    name: "Blue Letter Bible",
    src: "blue-letter-bible.png",
    href: "https://www.blueletterbible.org/",
    note: "Blue book emblem",
  },
] as const;

export function RoundThreeComparison({ id }: { id: RoundThreeId }) {
  return (
    <div className="r3-competition-grid">
      {references.slice(0, 1).map((item) => (
        <Reference key={item.name} item={item} />
      ))}
      <div className="r3-competition-scholion">
        <RoundThreeMark id={id} size={62} />
        <span>Scholion Bible</span>
        <small>Current preview</small>
      </div>
      {references.slice(1).map((item) => (
        <Reference key={item.name} item={item} />
      ))}
    </div>
  );
}

function Reference({ item }: { item: (typeof references)[number] }) {
  return (
    <a
      className="r3-competition-reference"
      href={item.href}
      target="_blank"
      rel="noreferrer"
    >
      <Image
        src={`/brand-concepts/round-three/references/${item.src}`}
        alt={`${item.name} app icon`}
        width={62}
        height={62}
      />
      <span>{item.name}</span>
      <small>{item.note}</small>
    </a>
  );
}
