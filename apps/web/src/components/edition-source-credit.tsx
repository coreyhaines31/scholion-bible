"use client";
import { useState } from "react";
import { editions, type Translation } from "@/lib/model";
import { publisherNotice } from "@/lib/publisher-notice";

type Notice = {
  notice: string;
  attribution: string;
  sourceHome: string;
  licenseUrl: string;
};
export function EditionSourceCredit({
  translation,
}: {
  translation: Translation;
}) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [error, setError] = useState("");
  if (!editions[translation].sourceId.startsWith("english-"))
    return (
      <p className="source-credit">
        <a href="/credits">Edition & source details</a>.
      </p>
    );
  return (
    <details
      className="source-credit edition-inline-credit"
      onToggle={(event) => {
        if (event.newState !== "open" || notice) return;
        fetch(`/data/editions/${translation}.json`)
          .then(async (response) => {
            if (!response.ok)
              throw new Error(
                "Save this edition in Offline & settings to keep its publisher notice with you.",
              );
            return response.json() as Promise<Notice>;
          })
          .then((data) => {
            setNotice(data);
            setError("");
          })
          .catch((error) => setError(error.message));
      }}
    >
      <summary>Edition & source details</summary>
      {notice ? (
        <>
          <p>
            {notice.attribution} <a href={notice.sourceHome}>Source</a> ·{" "}
            <a href={notice.licenseUrl}>License</a>
          </p>
          <p className="edition-notice-text">
            {publisherNotice(notice.notice)}
          </p>
        </>
      ) : (
        <p role="status">{error || "Loading the publisher’s notice…"}</p>
      )}
      <a href={`/bible/${translation}#edition-notice`}>Full edition details</a>
    </details>
  );
}
