"use client";
import { useState } from "react";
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
  onMessage,
}: {
  collection: CollectionRecord;
  archived: boolean;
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
    <article className="library-item collection-card">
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
  className = "icon-button",
  onDone,
}: {
  item: NewCollectionItem;
  label?: string;
  className?: string;
  onDone?: () => void;
}) {
  const { id, trigger, content, position } = usePopover("center");
  const { records, error } = useRecords<CollectionRecord>("collection"),
    [name, setName] = useState(""),
    [message, setMessage] = useState("");
  const collections = [...records].sort((a, b) =>
    b.modifiedAt.localeCompare(a.modifiedAt),
  );
  const saved = collections.filter((collection) => hasItem(collection, item));
  const what = itemLabel(item);
  async function toggle(collection: CollectionRecord) {
    try {
      const present = hasItem(collection, item);
      await updateCollection(collection.id, (current) => {
        const existing = current.items.find(
          (entry) => itemKey(entry) === itemKey(item),
        );
        return existing
          ? removeItem(current, existing.id)
          : addItem(current, item);
      });
      setMessage(
        present
          ? `Removed from ${collection.name}.`
          : `Added to ${collection.name}.`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The collection couldn’t be updated.",
      );
    }
  }
  async function create() {
    try {
      const created = await createCollection(name);
      await updateCollection(created.id, (current) => addItem(current, item));
      setName("");
      setMessage(`Added to ${created.name}.`);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The collection couldn’t be created.",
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
        aria-label={`Add ${what} to a collection`}
        title={
          saved.length
            ? `In ${saved.length} collection${saved.length === 1 ? "" : "s"}`
            : "Add to a collection"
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
        aria-label="Add to a collection"
        className="reader-popover collect-popover"
        onToggle={(event) => {
          position();
          if (event.newState === "closed") {
            setMessage("");
            onDone?.();
          }
        }}
      >
        <p className="eyebrow">Collect</p>
        <p className="collect-subject">{what}</p>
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
                    if (name.trim()) create();
                  }
                }}
              />
              <button
                type="button"
                className="icon-button"
                aria-label="Create collection and add"
                title="Create and add"
                disabled={!name.trim()}
                onClick={create}
              >
                <Plus size={17} />
              </button>
            </div>
          </>
        )}
        <p className="form-message" role="status">
          {message}
        </p>
      </div>
    </>
  );
}
