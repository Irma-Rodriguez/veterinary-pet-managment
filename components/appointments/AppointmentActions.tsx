"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

// Cancel and complete buttons. The server checks the rules again; these
// flags only decide which buttons to show.
export function AppointmentActions({
  appointmentId,
  canCancel,
  canComplete,
  petName,
}: {
  appointmentId: string;
  canCancel: boolean;
  canComplete: boolean;
  petName: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<"cancel" | "complete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [notes, setNotes] = useState("");

  async function send(body: Record<string, string>) {
    setPending(body.action as "cancel" | "complete");
    setError(null);
    try {
      const response = await fetch(`/api/appointments/${appointmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(
          result.fieldErrors?.vetNotes?.[0] ??
            result.message ??
            "Something went wrong.",
        );
        return;
      }
      setShowNotes(false);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setPending(null);
    }
  }

  function handleCancel() {
    if (window.confirm(`Cancel ${petName}'s appointment?`)) {
      send({ action: "cancel" });
    }
  }

  if (!canCancel && !canComplete) return null;

  return (
    <div className="w-full space-y-3">
      {showNotes && (
        <div className="space-y-1.5">
          <label
            htmlFor={`notes-${appointmentId}`}
            className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            Visit notes (optional)
          </label>
          <textarea
            id={`notes-${appointmentId}`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Diagnosis, treatment, next steps..."
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="text-sm font-medium text-rose-700 dark:text-rose-300"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {canComplete &&
          (showNotes ? (
            <>
              <Button
                type="button"
                pending={pending === "complete"}
                pendingText="Saving…"
                disabled={pending !== null}
                onClick={() =>
                  send({ action: "complete", vetNotes: notes.trim() })
                }
              >
                Save as completed
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending !== null}
                onClick={() => setShowNotes(false)}
              >
                Back
              </Button>
            </>
          ) : (
            <Button
              type="button"
              disabled={pending !== null}
              onClick={() => setShowNotes(true)}
            >
              Mark as completed
            </Button>
          ))}

        {canCancel && !showNotes && (
          <Button
            type="button"
            variant="secondary"
            pending={pending === "cancel"}
            pendingText="Canceling…"
            disabled={pending !== null}
            onClick={handleCancel}
          >
            Cancel appointment
          </Button>
        )}
      </div>
    </div>
  );
}
