import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';

// Questions asked in the page, in its own style, instead of the browser's prompt() and confirm() boxes (which carry
// the site's address as their title, look like a warning, and differ on every browser). One question at a time:
// askText resolves to the words typed (or null for Cancel), askConfirm to true or false. <AskHost /> shows them.

interface Request {
  kind: 'text' | 'confirm';
  message: string;
  value: string;
  ok: string;
  danger: boolean;
  placeholder?: string;
  /** Which question this is, so a repeated one starts afresh. */
  seq: number;
  resolve: (answer: string | null) => void;
}

let current: Request | null = null;
const queue: Request[] = [];
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

let seq = 0;

function ask(r: Omit<Request, 'resolve' | 'seq'>): Promise<string | null> {
  return new Promise((resolve) => {
    queue.push({ ...r, seq: ++seq, resolve });
    if (!current) next();
  });
}

function next() {
  current = queue.shift() ?? null;
  changed();
}

function answer(value: string | null) {
  const r = current;
  next();
  r?.resolve(value);
}

/** Asks for a few words (a name, a title). Resolves to what was typed, or null when cancelled. */
export function askText(message: string, value = '', options: { ok?: string; placeholder?: string } = {}): Promise<string | null> {
  return ask({ kind: 'text', message, value, ok: options.ok ?? 'OK', danger: false, placeholder: options.placeholder });
}

/** Asks yes or no. `ok` names the action ("Delete"); `danger` colours it as one that removes something. */
export async function askConfirm(message: string, options: { ok?: string; danger?: boolean } = {}): Promise<boolean> {
  return (await ask({ kind: 'confirm', message, value: '', ok: options.ok ?? 'OK', danger: !!options.danger })) !== null;
}

/** Shows the question being asked, if any. Mounted once, near the root. */
export function AskHost() {
  const r = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
  return r ? <AskDialog key={r.seq} request={r} /> : null;
}

function AskDialog({ request }: { request: Request }) {
  const [value, setValue] = useState(request.value);
  const field = useRef<HTMLInputElement>(null);
  const okButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    // Back to where the writer was once it closes.
    const before = document.activeElement as HTMLElement | null;
    if (request.kind === 'text') {
      field.current?.focus();
      field.current?.select();
    } else okButton.current?.focus();
    return () => before?.focus?.();
  }, [request]);
  const cancel = () => answer(null);
  const empty = request.kind === 'text' && !value.trim();
  return (
    <div className="sheet-backdrop ask-backdrop" onClick={cancel}>
      <form
        className="sheet card ask-dialog"
        role={request.kind === 'confirm' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={`${id}-q`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            cancel();
          }
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!empty) answer(request.kind === 'text' ? value : '');
        }}
      >
        <label className="ask-question" id={`${id}-q`} htmlFor={request.kind === 'text' ? `${id}-a` : undefined}>
          {request.message}
        </label>
        {request.kind === 'text' && (
          <input ref={field} id={`${id}-a`} className="input ask-input" value={value} placeholder={request.placeholder} onChange={(e) => setValue(e.target.value)} autoComplete="off" />
        )}
        <div className="row ask-actions">
          <button type="button" className="btn small ghost" onClick={cancel}>
            Cancel
          </button>
          <button ref={okButton} type="submit" className={`btn small ${request.danger ? 'danger' : 'primary'}`} disabled={empty}>
            {request.ok}
          </button>
        </div>
      </form>
    </div>
  );
}
