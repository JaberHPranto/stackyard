"use client";

import { type ChangeEvent, useRef, useState } from "react";
import { PixelButton } from "@/components/pixel-button";
import {
  type ProgressFile,
  readProgressFile,
  totalStars,
  writeProgressFile,
} from "./progress-file";
import { useAllProgress, useProgress } from "./store";

type Loaded =
  | { status: "nothing" }
  | { status: "problem"; text: string }
  | { status: "ready"; file: ProgressFile }
  | { status: "done" };

const starCount = (stars: number) =>
  `${stars} ${stars === 1 ? "star" : "stars"}`;

/** Saves progress to a file, or replaces it with the progress in one. */
export function BackupDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [loaded, setLoaded] = useState<Loaded>({ status: "nothing" });
  const stars = totalStars(useAllProgress());

  function open() {
    setLoaded({ status: "nothing" });
    dialog.current?.showModal();
  }

  function download() {
    const { name, text } = writeProgressFile(
      useProgress.getState(),
      new Date(),
    );
    const url = URL.createObjectURL(
      new Blob([text], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    // Some browsers read the file a moment after the click.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const chosen = input.files?.[0];
    if (!chosen) return;
    const result = readProgressFile(await chosen.text());
    // So that choosing the same file again still counts as a change.
    input.value = "";
    setLoaded(
      result.ok
        ? { status: "ready", file: result.file }
        : { status: "problem", text: result.problem },
    );
  }

  function replace({ units, lastUnit }: ProgressFile) {
    useProgress.getState().replaceAll({ units, lastUnit });
    setLoaded({ status: "done" });
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="flex min-h-11 items-center px-4 text-2xl text-muted outline-offset-0"
      >
        Backup
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="backup-title"
        className="pixel-frame m-auto w-[min(560px,calc(100vw-40px))] bg-panel p-6 font-sans text-[15px] text-chalk leading-6 [--frame:var(--color-line)] backdrop:bg-black/60"
      >
        <h2 id="backup-title" className="font-pixel text-4xl leading-9">
          Back up your progress
        </h2>
        <p className="mt-2 text-soft">
          Your stars, SQL and answers are only saved in this browser. Put them
          in a file to keep them safe, or to move to another computer.
        </p>
        <PixelButton onClick={download} className="mt-5 ml-1">
          Save to a file
        </PixelButton>

        <h3 className="mt-8 font-pixel text-[26px] leading-7">
          Load from a file
        </h3>
        <label className="mt-2 block text-soft">
          Choose a file you saved before. You can check it before anything
          changes.
          <input
            type="file"
            accept=".json,application/json"
            onChange={choose}
            className="mt-3 block w-full text-chalk file:mr-4 file:min-h-11 file:cursor-pointer file:border-0 file:bg-raised file:px-4 file:text-chalk"
          />
        </label>
        <div aria-live="polite" className="mt-4">
          {loaded.status === "problem" && (
            <p className="text-fail-text">{loaded.text}</p>
          )}
          {loaded.status === "ready" && (
            <>
              <p>
                This file has {starCount(totalStars(loaded.file.units))}, saved
                on{" "}
                {new Date(loaded.file.savedAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
                . This browser has {starCount(stars)}. Loading the file replaces
                everything here.
              </p>
              <PixelButton
                tone="pass"
                onClick={() => replace(loaded.file)}
                className="mt-4 ml-1"
              >
                Replace my progress
              </PixelButton>
            </>
          )}
          {loaded.status === "done" && (
            <p className="text-pass">
              Loaded. This browser now has {starCount(stars)}.
            </p>
          )}
        </div>
        <PixelButton
          tone="quiet"
          onClick={() => dialog.current?.close()}
          className="mt-6 ml-1"
        >
          Close
        </PixelButton>
      </dialog>
    </>
  );
}
