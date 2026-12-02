import { useState } from 'react';

const KEY = 'narrative-bridge.guide-dismissed';

function readDismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/** Plain-language first-run guide for writers. Dismissible; reopened from "How it works". */
/** The illustrated guide in the repository (docs/USER_GUIDE.md). */
export const USER_GUIDE_URL = 'https://github.com/FlamingAirplane/Script-to-Game-Converter/blob/main/docs/USER_GUIDE.md';

export function GettingStarted() {
  const [open, setOpen] = useState(() => !readDismissed());
  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* private window or storage blocked: the guide simply shows again next time */
    }
  };

  if (!open)
    return (
      <button className="link small guide-reopen" onClick={() => setOpen(true)}>
        How it works
      </button>
    );

  return (
    <section className="guide card" aria-label="Getting started">
      <div className="row">
        <h2>New here? Four steps.</h2>
        <span className="spacer" />
        <button className="btn tiny" onClick={close}>
          Got it
        </button>
      </div>
      <ol className="guide-steps">
        <li>
          <strong>Bring your script:</strong> drop in a screenplay or prose file (Final Draft, Word, PDF, Fountain, text), or paste it.
        </li>
        <li>
          <strong>Choose how it’s read:</strong> <em>As I wrote it</em> (the default) keeps your story exactly as it is, scene by scene; you add choices
          with short notes in the script, using the <em>Add to your script</em> buttons. <em>Suggest choices for me</em> also proposes choices, for your OK.
        </li>
        <li>
          <strong>Read and play it:</strong> check each scene in <em>Review</em>, and play it in <em>Playtest</em>. Anything that needs a look is listed under{' '}
          <em>Things to check</em> (top right): click a note to go there.
        </li>
        <li>
          <strong>Share it:</strong> on <em>Export</em>, download a web page anyone can play, or save the project for your game developer.
        </li>
      </ol>
      <p className="muted small">
        Your scripts stay on this computer: nothing is uploaded unless you choose to move a project through your own GitHub account. Work is remembered in this browser, but use <strong>Save project</strong> (top
        right) to keep a copy you can reopen anywhere.
      </p>
      <p className="small">
        <a href={USER_GUIDE_URL} target="_blank" rel="noopener noreferrer">
          Read the full user guide
        </a>{' '}
        for every screen, with pictures.
      </p>
    </section>
  );
}
