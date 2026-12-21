"use client";
import { useState, type ReactNode } from "react";
import "./collections.css";
import { AppLink } from "./app-link";
import {
  Archive,
  Check,
  FolderPlus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { usePopover } from "./use-popover";
import { useRecords } from "@/lib/use-records";
import {
  archiveRecord,
  createCollection,
  deleteRecord,
  updateCollection,
  type CollectionRecord,
} from "@/lib/storage";
import {
  addItem,
  hasItem,
  itemHref,
  itemKey,
  itemLabel,
  removeItem,
  type NewCollectionItem,
} from "@/lib/collections";

/** One collection in the library: rename, open or remove items, archive. */
export function CollectionCard({
  collection,
  archived,
  selected,
  onMessage,
}: {
  collection: CollectionRecord;
  archived: boolean;
  selected: boolean;
  onMessage: (message: string) => void;
}) {
  const [renaming, setRenaming] = useState(false),
    [name, setName] = useState(collection.name);
  async function run(action: () => Promise<void>, done: string) {
    try {
      await action();
      onMessage(done);
    } catch (error) {
      onMessage(
        error instanceof Error
          ? error.message
          : "The collection couldn’t be updated.",
      );
    }
  }
  return (
    <article
      className="library-item collection-card"
      aria-current={selected || undefined}
    >
      <div>
        <p className="eyebrow">
          Collection · {collection.items.length}{" "}
          {collection.items.length === 1 ? "item" : "items"}
        </p>
        {renaming ? (
          <form
            className="collection-rename"
            onSubmit={(event) => {
              event.preventDefault();
              const next = name.trim();
              if (!next) return;
              setRenaming(false);
              run(
                () =>
                  updateCollection(collection.id, (current) => ({
                    ...current,
                    name: next.slice(0, 80),
                  })),
                "Collection renamed.",
              );
            }}
          >
            <label className="sr-only" htmlFor={`rename-${collection.id}`}>
              Collection name
            </label>
            <input
              id={`rename-${collection.id}`}
              value={name}
              maxLength={80}
              autoFocus
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setName(collection.name);
                  setRenaming(false);
                }
              }}
            />
            <button className="button" disabled={!name.trim()}>
              Save
            </button>
          </form>
        ) : (
          <h3>{collection.name}</h3>
        )}
        {collection.items.length ? (
          <ul className="collection-items">
            {collection.items.map((item) => (
              <li key={item.id}>
                <span className="collection-kind">{item.kind}</span>
                <a href={itemHref(item)}>{itemLabel(item)}</a>
                {!archived && (
                  <button
                    className="text-link"
                    aria-label={`Remove ${itemLabel(item)} from ${collection.name}`}
                    onClick={() =>
                      run(
                        () =>
                          updateCollection(collection.id, (current) =>
                            removeItem(current, item.id),
                          ),
                        "Item removed from the collection.",
                      )
                    }
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            Empty. Add verses, words, notes or a reference trail from the
            reader.
          </p>
        )}
      </div>
      <div className="collection-actions">
        {archived ? (
          <>
            <button
              className="icon-button"
              aria-label={`Restore ${collection.name}`}
              title="Restore"
              onClick={() =>
                run(
                  () => archiveRecord(collection.id, false),
                  "Collection restored.",
                )
              }
            >
              <RotateCcw size={18} />
            </button>
            <button
              className="icon-button"
              aria-label={`Delete ${collection.name} permanently`}
              title="Delete permanently"
              onClick={() => {
                if (
                  window.confirm(
                    `Delete “${collection.name}” permanently? Its verses, words and notes stay in your library.`,
                  )
                )
                  run(() => deleteRecord(collection.id), "Collection deleted.");
              }}
            >
              <Trash2 size={18} />
            </button>
          </>
        ) : (
          <>
            <button
              className="icon-button"
              aria-label={`Rename ${collection.name}`}
              title="Rename"
              onClick={() => {
                setName(collection.name);
                setRenaming(!renaming);
              }}
            >
              <Pencil size={18} />
            </button>
            <button
              className="icon-button"
              aria-label={`Archive ${collection.name}`}
              title="Archive"
              onClick={() =>
                run(
                  () => archiveRecord(collection.id, true),
                  "Collection moved to the archive.",
                )
              }
            >
              <Archive size={18} />
            </button>
          </>
        )}
      </div>
    </article>
  );
}

/** Creates an empty collection from the library. */
export function NewCollection({
  onMessage,
}: {
  onMessage: (message: string) => void;
}) {
  const [name, setName] = useState("");
  return (
    <form
      className="collect-new library-new-collection"
      onSubmit={async (event) => {
        event.preventDefault();
        try {
          const created = await createCollection(name);
          setName("");
          onMessage(`Created ${created.name}.`);
        } catch (error) {
          onMessage(
            error instanceof Error
              ? error.message
              : "The collection couldn’t be created.",
          );
        }
      }}
    >
      <label className="sr-only" htmlFor="library-new-collection">
        New collection name
      </label>
      <input
        id="library-new-collection"
        value={name}
        maxLength={80}
        placeholder="New collection, e.g. Sermon on prayer"
        onChange={(event) => setName(event.target.value)}
      />
      <button className="button" disabled={!name.trim()}>
        <Plus size={17} />
        Create
      </button>
    </form>
  );
}

/** Adds one verse, word, note or trail to a named collection. */
export function CollectButton({
  item,
  label,
  bookmark,
  className = "icon-button",
  onDone,
}: {
  item: NewCollectionItem;
  label?: string;
  bookmark?: ReactNode;
  className?: string;
  onDone?: () => void;
}) {
  const { id, trigger, content, position } = usePopover("center");
  const { records, error } = useRecords<CollectionRecord>("collection"),
    [name, setName] = useState(""),
    [message, setMessage] = useState<ReactNode>(null);
  const collections = [...records].sort((a, b) =>
    b.modifiedAt.localeCompare(a.modifiedAt),
  );
  const saved = collections.filter((collection) => hasItem(collection, item));
  const what = itemLabel(item);
  const action = bookmark ? "Save" : "Add to collection";
  async function toggle(collection?: CollectionRecord) {
    try {
      const target = collection ?? (await createCollection(name));
      const existing = target.items.find(
        (entry) => itemKey(entry) === itemKey(item),
      );
      await updateCollection(target.id, (current) => {
        return existing
          ? removeItem(current, existing.id)
          : addItem(current, item);
      });
      if (!collection) setName("");
      setMessage(
        existing ? (
          `Removed from ${target.name}.`
        ) : (
          <>
            Saved to {target.name} ·{" "}
            <AppLink
              className="text-link"
              href={`/library?collection=${encodeURIComponent(target.id)}`}
            >
              View
            </AppLink>
          </>
        ),
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The collection couldn’t be updated.",
      );
    }
  }
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={className}
        popoverTarget={id}
        aria-label={`${action}: ${what}`}
        title={
          saved.length
            ? `In ${saved.length} collection${saved.length === 1 ? "" : "s"}`
            : action
        }
        data-saved={saved.length > 0 || undefined}
      >
        <FolderPlus size={17} aria-hidden="true" />
        {label && <span>{label}</span>}
      </button>
      <div
        id={id}
        ref={content}
        popover="auto"
        role="dialog"
        aria-label={action}
        className="reader-popover collect-popover"
        onToggle={(event) => {
          position();
          if (event.newState === "closed") {
            setMessage("");
            onDone?.();
          }
        }}
      >
        <p className="collect-subject">{what}</p>
        {bookmark && (
          <div className="collect-bookmark">
            {bookmark}
            <p className="collect-hint">
              Find this verse under Bookmarks in your library.
            </p>
          </div>
        )}
        <p className="eyebrow">Add to collection</p>
        <p className="collect-hint">
          Group verses, words, notes and trails by topic.
        </p>
        {error ? (
          <p className="form-message" role="status">
            {error}
          </p>
        ) : (
          <>
            {collections.length > 0 && (
              <ul className="collect-list">
                {collections.map((collection) => {
                  const present = hasItem(collection, item);
                  return (
                    <li key={collection.id}>
                      <button
                        type="button"
                        className="collect-choice"
                        aria-pressed={present}
                        onClick={() => toggle(collection)}
                      >
                        <span className="collect-check" aria-hidden="true">
                          {present && <Check size={14} />}
                        </span>
                        <span>{collection.name}</span>
                        <small>{collection.items.length}</small>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {/* Not a <form>: this popover can open inside the note form. */}
            <div
              className="collect-new"
              role="group"
              aria-label="New collection"
            >
              <label className="sr-only" htmlFor={`${id}-name`}>
                New collection name
              </label>
              <input
                id={`${id}-name`}
                value={name}
                maxLength={80}
                placeholder={
                  collections.length
                    ? "New collection…"
                    : "Name a collection, e.g. Romans study"
                }
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (name.trim()) toggle();
                  }
                }}
              />
              <button
                type="button"
                className="icon-button"
                aria-label="Create collection and add"
                title="Create and add"
                disabled={!name.trim()}
                onClick={() => toggle()}
              >
                <Plus size={17} />
              </button>
            </div>
          </>
        )}
        <p className="form-message collect-status" role="status">
          {message}
        </p>
      </div>
    </>
  );
}
