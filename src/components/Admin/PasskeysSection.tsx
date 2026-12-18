import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  TPasskey,
  deviceLabel,
  passkeyErrorMessage,
  passkeyService,
} from "../../services/passkey.service";
import { TCollection } from "./useCollection";
import { ConfirmDelete, LoadNotice, PlusIcon, SectionHead, itemsOf, useNotify } from "./ui";

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : "never";

export const PasskeysSection = ({ passkeys }: { passkeys: TCollection<TPasskey> }) => {
  const notify = useNotify();
  const { registerPasskey } = useAuth();
  const items = itemsOf(passkeys.load);
  const [adding, setAdding] = useState(false);

  const add = async () => {
    setAdding(true);
    try {
      await registerPasskey({ name: deviceLabel() });
      notify("Passkey added. You're signed in with it now.");
      await passkeys.reload();
    } catch (error) {
      notify(passkeyErrorMessage(error), "error");
    } finally {
      setAdding(false);
    }
  };

  const remove = async (passkey: TPasskey) => {
    try {
      await passkeyService.remove(passkey.id);
      notify(`“${passkey.name}” removed. It can't sign in any more.`);
      await passkeys.reload();
    } catch (error) {
      notify(passkeyErrorMessage(error), "error");
    }
  };

  return (
    <section className="admin-section" aria-labelledby="admin-section-title">
      <SectionHead
        index="06 — Passkeys"
        title="Passkeys"
        lede="The keys that open this room. Keep at least two, on different devices, so losing one doesn't lock you out."
        action={
          <button type="button" className="admin-btn is-primary" onClick={() => void add()} disabled={adding}>
            <PlusIcon /> {adding ? "Waiting for your device…" : "Add a passkey"}
          </button>
        }
      />

      <LoadNotice load={passkeys.load} onRetry={() => void passkeys.reload()} empty={null} />

      {items.length > 0 && (
        <ol className="admin-list">
          {items.map((passkey, index) => (
            <li key={passkey.id} className="admin-row">
              <span className="admin-row-index mono" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="admin-row-main is-static">
                <span className="admin-row-title">
                  {passkey.name}
                  {passkey.current && <span className="admin-live">This session</span>}
                </span>
                <span className="admin-row-sub">
                  <span className="admin-tag">{passkey.synced ? "Synced" : "This device only"}</span>
                  Added {when(passkey.createdAt)} · last used {when(passkey.lastUsedAt)}
                </span>
              </span>
              <span className="admin-row-actions">
                {items.length > 1 ? (
                  <ConfirmDelete label={passkey.name} onConfirm={() => remove(passkey)} />
                ) : (
                  <span className="admin-hint">Your only key</span>
                )}
              </span>
            </li>
          ))}
        </ol>
      )}

      {items.length === 1 && (
        <p className="admin-notice">
          Only one passkey. Add another on your phone or a second computer, so a lost or wiped
          device doesn't lock you out.
        </p>
      )}
    </section>
  );
};
