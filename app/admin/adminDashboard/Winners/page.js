"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Check, Trophy, X } from "lucide-react";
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
    month: "short",
    year: "numeric",
  });

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const fetchRequests = async (signal) => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const { data } = await axios.get("/api/adminApi/draws/entries", {
        signal,
      });
      if (!data.success || !Array.isArray(data.entries)) {
        throw new Error(data.message || "Unable to fetch draw requests.");
      }
      return data.entries;
    } catch (error) {
      const status = error.response?.status;
      const retryable =
        axios.isAxiosError(error) &&
        (!error.response ||
          status === 408 ||
          status === 429 ||
          status >= 500);

      if (!retryable || signal?.aborted || attempt >= 2) {
        throw error;
      }

      await wait(500 * (attempt + 1));
    }
  }
};

const isActionable = (claimStatus) =>
  claimStatus === "pending" || claimStatus === "waiting_result";

export default function WinnersPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reviewingId, setReviewingId] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetchRequests(controller.signal)
      .then((data) => {
        if (active) setRequests(data);
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error.response?.data?.message ||
              error.message ||
              "Unable to fetch draw requests.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadCount]);

  const reviewRequest = async (request, claimStatus) => {
    setReviewingId(request.id);
    try {
      await axios.patch(`/api/adminApi/draws/entries/${request.id}`, {
        claimStatus,
      });
      setRequests(
        claimStatus === "approved"
          ? await fetchRequests()
          : (current) =>
              current.map((item) =>
                item.id === request.id ? { ...item, claimStatus } : item,
              ),
      );
      toast.success(
        claimStatus === "approved"
          ? "Winner request approved."
          : "Winner request rejected.",
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to update this request.",
      );
    } finally {
      setReviewingId("");
    }
  };

  const markPrizePaid = async (request) => {
    const prize = Number(request.draw?.prizePool || 0);
    if (
      !window.confirm(
        `Confirm that ₹${prize.toLocaleString("en-IN")} was paid to ${request.user?.name || "this winner"}?`,
      )
    ) {
      return;
    }

    setReviewingId(request.id);
    try {
      const { data } = await axios.patch(
        `/api/adminApi/draws/entries/${request.id}/payout`,
      );
      setRequests((current) =>
        current.map((item) =>
          item.id === request.id
            ? {
                ...item,
                payoutStatus: "paid",
                paidAmount: data.paidAmount,
                paidAt: data.paidAt,
              }
            : item,
        ),
      );
      toast.success("Prize payout recorded.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to record the prize payout.",
      );
    } finally {
      setReviewingId("");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Winner Requests</h1>
        <p className="mt-1 text-sm text-gray-500">
          Review every submitted code. Accepting a matching request selects the winner and closes that draw.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-100 p-5">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-emerald-50 text-[#0B5D3B]">
            <Trophy size={19} />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Draw submissions</h2>
            <p className="text-xs text-gray-500">
              Set the winning code in Draws before accepting a request.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-center text-sm text-gray-500">Loading requests...</p>
        ) : loadError ? (
          <div className="p-6 text-center" role="alert">
            <p className="text-sm text-red-600">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setLoadError("");
                setReloadCount((count) => count + 1);
              }}
              className="mt-3 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Try again
            </button>
          </div>
        ) : requests.length === 0 ? (
          <p className="p-6 text-center text-sm text-gray-500">
            No winner requests have been submitted yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Participant</th>
                  <th className="px-5 py-3 font-medium">Draw</th>
                  <th className="px-5 py-3 font-medium">Entry code</th>
                  <th className="px-5 py-3 font-medium">Submitted</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Prize</th>
                  <th className="px-5 py-3 font-medium">Review</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} className="border-t border-gray-100">
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">
                        {request.user?.name || "User"}
                      </p>
                      <p className="text-xs text-gray-500">{request.user?.email}</p>
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {request.draw
                        ? `${formatMonth(request.draw.month)} Charity Draw`
                        : "Monthly Charity Draw"}
                      {request.draw?.prizePool != null && (
                        <p className="text-xs text-gray-500">
                          ₹{Number(request.draw.prizePool).toLocaleString("en-IN")}
                        </p>
                      )}
                      {request.draw?.winningCode && (
                        <p className="text-xs text-gray-500">
                          Winning code: <span className="font-mono">{request.draw.winningCode}</span>
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 font-mono font-semibold tracking-widest text-gray-800">
                      {request.code}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {request.claimSubmittedAt
                        ? formatDate(request.claimSubmittedAt)
                        : "—"}
                    </td>
                    <td className="px-5 py-4 font-medium text-gray-800">
                      ₹{Number(request.draw?.prizePool || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        isActionable(request.claimStatus)
                          ? "bg-amber-50 text-amber-700"
                          : request.claimStatus === "approved"
                            ? "bg-emerald-100 text-[#0B5D3B]"
                            : "bg-red-50 text-red-700"
                      }`}>
                        {request.claimStatus === "pending"
                          ? "Pending"
                          : request.claimStatus === "waiting_result"
                            ? "Pending"
                          : request.claimStatus === "approved"
                            ? "Accepted"
                            : "Rejected"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {isActionable(request.claimStatus) ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => reviewRequest(request, "approved")}
                            disabled={reviewingId === request.id}
                            aria-label={`Accept request from ${request.user?.name || "user"}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                          >
                            <Check size={14} /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewRequest(request, "rejected")}
                            disabled={reviewingId === request.id}
                            aria-label={`Reject request from ${request.user?.name || "user"}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                          >
                            <X size={14} /> Reject
                          </button>
                        </div>
                      ) : request.claimStatus === "approved" &&
                        request.payoutStatus !== "paid" ? (
                        <button
                          type="button"
                          onClick={() => markPrizePaid(request)}
                          disabled={reviewingId === request.id}
                          className="whitespace-nowrap rounded-lg bg-[#0B5D3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#094d31] disabled:opacity-60"
                        >
                          {reviewingId === request.id ? "Saving..." : "Mark paid"}
                        </button>
                      ) : request.payoutStatus === "paid" ? (
                        <span className="text-xs font-medium text-emerald-700">
                          Paid
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
