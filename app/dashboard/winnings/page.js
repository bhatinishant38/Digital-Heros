"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Check, Clock3, Trophy } from "lucide-react";
import { toast } from "react-toastify";

const formatMonth = (month) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const claimLabels = {
  not_submitted: "Not submitted",
  waiting_result: "Pending admin review",
  pending: "Awaiting admin review",
  approved: "Winner",
  rejected: "Rejected - try next month",
  not_selected: "Not a winning code",
};

const claimStyles = {
  not_submitted: "bg-gray-100 text-gray-700",
  waiting_result: "bg-amber-50 text-amber-700",
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-100 text-[#0B5D3B]",
  rejected: "bg-red-50 text-red-700",
  not_selected: "bg-gray-100 text-gray-600",
};

export default function WinningsPage() {
  const [entries, setEntries] = useState([]);
  const [codes, setCodes] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submittingId, setSubmittingId] = useState("");

  useEffect(() => {
    let active = true;

    axios
      .get("/api/draws/my-entries")
      .then(({ data }) => {
        if (!data.success || !Array.isArray(data.entries)) {
          throw new Error(data.message || "Unable to load your entries.");
        }
        if (active) {
          setEntries(data.entries);
          setCodes(
            Object.fromEntries(data.entries.map((entry) => [entry.id, entry.code])),
          );
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load your entries.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const submitCode = async (entry) => {
    const code = codes[entry.id] ?? "";
    if (!/^\d{4}$/.test(code)) {
      toast.error("Enter your 4-digit entry code to continue.");
      return;
    }

    setSubmittingId(entry.id);
    try {
      const { data } = await axios.post("/api/draws/claims", {
        drawId: entry.drawId,
        code,
      });
      if (!data.success) {
        throw new Error(data.message || "Unable to submit your code.");
      }

      toast[data.claimStatus === "pending" ? "success" : "info"](data.message);
      setEntries((currentEntries) =>
        currentEntries.map((current) =>
          current.id === entry.id
            ? { ...current, claimStatus: data.claimStatus, claimSubmittedAt: new Date() }
            : current,
        ),
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to submit your code.",
      );
    } finally {
      setSubmittingId("");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Winner Requests</h1>
        <p className="mt-1 text-sm text-gray-500">
          Submit your entry code to request verification and track its status.
        </p>
      </div>

      {loading ? (
        <p className="rounded-xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-500">
          Loading your entries...
        </p>
      ) : loadError ? (
        <p className="rounded-xl border border-red-100 bg-white p-6 text-sm text-red-600" role="alert">
          {loadError}
        </p>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-gray-100 bg-white p-8 text-center shadow-sm">
          <Trophy className="mx-auto text-gray-300" size={32} />
          <p className="mt-3 font-medium text-gray-800">You haven&apos;t joined a draw yet.</p>
          <p className="mt-1 text-sm text-gray-500">
            Join an open monthly draw to receive your entry code.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => {
            const awaitingSubmission = entry.claimStatus === "not_submitted";

            return (
              <article
                key={entry.id}
                className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-gray-900">
                      {entry.draw
                        ? `${formatMonth(entry.draw.month)} Charity Draw`
                        : "Monthly Charity Draw"}
                    </h2>
                    {entry.draw?.drawDate && (
                      <p className="mt-1 text-sm text-gray-500">
                        Draw date: {formatDate(entry.draw.drawDate)}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      claimStyles[entry.claimStatus] || claimStyles.not_submitted
                    }`}
                  >
                    {claimLabels[entry.claimStatus] || "Unknown status"}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Your 4-digit entry code</p>
                    <p className="font-mono text-2xl font-bold tracking-[0.3em] text-[#0B5D3B]">
                      {entry.code}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-gray-800">
                    Prize pool: ₹
                    {Number(entry.draw?.prizePool || 0).toLocaleString("en-IN")}
                  </p>
                </div>

                {awaitingSubmission ? (
                  <div className="mt-5 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-end">
                    <label className="flex-1 text-sm font-medium text-gray-700">
                      Enter your 4-digit code to request verification
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={4}
                        pattern="[0-9]{4}"
                        value={codes[entry.id] || ""}
                        onChange={(event) =>
                          setCodes((current) => ({
                            ...current,
                            [entry.id]: event.target.value.replace(/\D/g, "").slice(0, 4),
                          }))
                        }
                        placeholder="0000"
                        className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 font-mono tracking-widest outline-none focus:border-emerald-700 sm:max-w-xs"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => submitCode(entry)}
                      disabled={submittingId === entry.id}
                      className="rounded-lg bg-[#0B5D3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#094d31] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submittingId === entry.id
                        ? "Submitting..."
                        : "Request verification"}
                    </button>
                    <p className="text-xs text-gray-500 sm:basis-full">
                      {entry.draw?.status === "closed"
                        ? "Matching codes are sent to the admin for review."
                        : "Submit now; your code will be checked when the draw result is set."}
                    </p>
                  </div>
                ) : entry.claimStatus === "waiting_result" ? (
                  <p className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4 text-sm text-amber-700">
                    <Clock3 size={16} /> Your request is with the admin for review.
                  </p>
                ) : entry.claimStatus === "pending" ? (
                  <p className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4 text-sm text-amber-700">
                    <Clock3 size={16} /> Your request is with the admin for review.
                  </p>
                ) : entry.claimStatus === "approved" ? (
                  <p className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4 text-sm text-emerald-800">
                    <Check size={16} /> Your request was accepted. You are the winner for this draw!
                  </p>
                ) : entry.claimStatus === "not_submitted" ? (
                  <p className="mt-4 border-t border-gray-100 pt-4 text-sm text-gray-500">
                    The draw is still open. You can check your code after results are announced.
                  </p>
                ) : entry.claimStatus === "not_selected" ? (
                  <p className="mt-4 border-t border-gray-100 pt-4 text-sm text-gray-500">
                    This entry did not match the winning code.
                  </p>
                ) : (
                  <p className="mt-4 border-t border-gray-100 pt-4 text-sm text-red-700">
                    Your request was rejected. You can try again next month.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
