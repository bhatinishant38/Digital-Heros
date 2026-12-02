
"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Check, Clock3, Trophy } from "lucide-react";
import Link from "next/link";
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
  not_submitted: "bg-gray-100 text-gray-600",
  waiting_result: "bg-amber-50 text-amber-700",
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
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
            Object.fromEntries(
              data.entries.map((entry) => [entry.id, entry.code])
            )
          );
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load your entries."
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

      toast[data.claimStatus === "pending" ? "success" : "info"](
        data.message
      );

      setEntries((currentEntries) =>
        currentEntries.map((current) =>
          current.id === entry.id
            ? {
                ...current,
                claimStatus: data.claimStatus,
                claimSubmittedAt: new Date(),
              }
            : current
        )
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to submit your code."
      );
    } finally {
      setSubmittingId("");
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-3 py-4 sm:px-5 sm:py-6">

      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
          Winner Requests
        </h1>
        <p className="text-xs text-gray-500 sm:text-sm">
          Submit your entry code and track your request status.
        </p>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-emerald-700" />
          <p className="mt-3 text-sm text-gray-500">
            Loading your entries...
          </p>
        </div>

      ) : loadError ? (

        /* Error */
        <div
          className="rounded-xl border border-red-100 bg-red-50/50 p-5 text-sm text-red-600"
          role="alert"
        >
          {loadError}
        </div>

      ) : entries.length === 0 ? (

        /* Empty State */
        <div className="rounded-xl border border-gray-200 bg-white px-5 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
            <Trophy size={23} className="text-gray-400" />
          </div>

          <h2 className="mt-4 text-base font-semibold text-gray-900">
            You haven't joined a draw yet.
          </h2>

          <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
            Join an open monthly draw to receive your entry code.
          </p>

          <Link
            href="/dashboard/DrawsRewards"
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#0B5D3B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#094d31]"
          >
            View draws
          </Link>
        </div>

      ) : (

        /* Entries */
        <div className="space-y-3 sm:space-y-4">
          {entries.map((entry) => {
            const awaitingSubmission =
              entry.claimStatus === "not_submitted";

            return (
              <article
                key={entry.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm sm:p-5"
              >

                {/* Card Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-gray-900 sm:text-base">
                      {entry.draw
                        ? `${formatMonth(entry.draw.month)} Charity Draw`
                        : "Monthly Charity Draw"}
                    </h2>

                    {entry.draw?.drawDate && (
                      <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                        Draw date: {formatDate(entry.draw.drawDate)}
                      </p>
                    )}
                  </div>

                  <span
                    className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium ${
                      claimStyles[entry.claimStatus] ||
                      claimStyles.not_submitted
                    }`}
                  >
                    {claimLabels[entry.claimStatus] || "Unknown status"}
                  </span>
                </div>

                {/* Entry Details */}
                <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 sm:p-4">

                  <div className="min-w-0">
                    <p className="text-[11px] text-gray-500 sm:text-xs">
                      Your entry code
                    </p>

                    <p className="mt-1 font-mono text-xl font-bold tracking-[0.25em] text-[#0B5D3B] sm:text-2xl">
                      {entry.code}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-[11px] text-gray-500 sm:text-xs">
                      Prize pool
                    </p>

                    <p className="mt-2 text-sm font-semibold text-gray-900 sm:text-base">
                      ₹{Number(entry.draw?.prizePool || 0).toLocaleString("en-IN")}
                    </p>
                  </div>

                </div>

                {/* Verification Form */}
                {awaitingSubmission ? (

                  <div className="mt-5 border-t border-gray-100 pt-4">

                    <label className="block text-xs font-medium text-gray-700 sm:text-sm">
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
                            [entry.id]: event.target.value
                              .replace(/\D/g, "")
                              .slice(0, 4),
                          }))
                        }
                        placeholder="0000"
                        className="mt-2 block w-full rounded-lg border border-gray-200 bg-white px-3 py-3 font-mono text-base tracking-[0.3em] text-gray-900 outline-none transition placeholder:text-gray-300 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10 sm:max-w-xs"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => submitCode(entry)}
                      disabled={submittingId === entry.id}
                      className="mt-3 w-full rounded-lg bg-[#0B5D3B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#094d31] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {submittingId === entry.id
                        ? "Submitting..."
                        : "Request verification"}
                    </button>

                    <p className="mt-3 text-xs leading-relaxed text-gray-500">
                      {entry.draw?.status === "closed"
                        ? "Matching codes are sent to the admin for review."
                        : "Submit now; your code will be checked when the draw result is set."}
                    </p>

                  </div>

                ) : entry.claimStatus === "waiting_result" ||
                  entry.claimStatus === "pending" ? (

                  <div className="mt-4 flex items-start gap-2 border-t border-gray-100 pt-4 text-sm text-amber-700">
                    <Clock3 size={17} className="mt-0.5 shrink-0" />
                    <p>Your request is with the admin for review.</p>
                  </div>

                ) : entry.claimStatus === "approved" ? (

                  <div className="mt-4 flex items-start gap-2 border-t border-gray-100 pt-4 text-sm text-emerald-700">
                    <Check size={17} className="mt-0.5 shrink-0" />
                    <p>
                      Your request was accepted. You are the winner for this draw!
                    </p>
                  </div>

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
