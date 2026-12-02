"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { CalendarDays, Ticket } from "lucide-react";
import { toast } from "react-toastify";

const currentMonth = () => new Date().toISOString().slice(0, 7);

const monthEnd = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
};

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

const fetchDraws = async () => {
  const { data } = await axios.get("/api/adminApi/draws");
  if (!data.success || !Array.isArray(data.draws)) {
    throw new Error(data.message || "Unable to fetch draws.");
  }
  return data.draws;
};

export default function DrawsPage() {
  const [draws, setDraws] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [creating, setCreating] = useState(false);
  const [closingDrawId, setClosingDrawId] = useState("");
  const [month, setMonth] = useState(currentMonth);
  const [drawDate, setDrawDate] = useState(() => monthEnd(currentMonth()));
  const [prizePool, setPrizePool] = useState("");
  const [codeDrafts, setCodeDrafts] = useState({});

  useEffect(() => {
    let active = true;

    fetchDraws()
      .then((data) => {
        if (active) setDraws(data);
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error.response?.data?.message || error.message || "Unable to fetch draws.",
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

  const createDraw = async (event) => {
    event.preventDefault();
    setCreating(true);
    try {
      await axios.post("/api/adminApi/draws", { month, drawDate, prizePool });
      setDraws(await fetchDraws());
      setPrizePool("");
      toast.success(`${formatMonth(month)} draw created.`);
    } catch (error) {
      toast.error(
        error.response?.data?.message || error.message || "Unable to create draw.",
      );
    } finally {
      setCreating(false);
    }
  };

  const closeDraw = async (draw) => {
    const winningCode = codeDrafts[draw.id] || "";
    if (!/^\d{4}$/.test(winningCode)) {
      toast.error("Enter a 4-digit winning code.");
      return;
    }

    setClosingDrawId(draw.id);
    try {
      await axios.patch(`/api/adminApi/draws/${draw.id}`, { winningCode });
      setDraws(await fetchDraws());
      setCodeDrafts((current) => ({ ...current, [draw.id]: "" }));
      toast.success("Winning code saved. Review matching requests on the Winners page.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to set the winning code.",
      );
    } finally {
      setClosingDrawId("");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Draws</h1>
        <p className="mt-1 text-sm text-gray-500">
          Set each winning code, then accept a matching request from the Winners page to select the winner and close the draw.
        </p>
      </div>

      <form
        onSubmit={createDraw}
        className="grid gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className="text-sm font-medium text-gray-700">
          Draw month
          <input
            type="month"
            required
            value={month}
            onChange={(event) => {
              const nextMonth = event.target.value;
              setMonth(nextMonth);
              if (nextMonth) setDrawDate(monthEnd(nextMonth));
            }}
            className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Draw date
          <input
            type="date"
            required
            value={drawDate}
            onChange={(event) => setDrawDate(event.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Prize pool (₹)
          <input
            type="number"
            min="0"
            step="1"
            required
            value={prizePool}
            onChange={(event) => setPrizePool(event.target.value)}
            placeholder="125000"
            className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2"
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-lg bg-[#0B5D3B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#094d31] disabled:opacity-60"
          >
            {creating ? "Creating..." : "Create monthly draw"}
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-100 p-5">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-emerald-50 text-[#0B5D3B]">
            <Ticket size={19} />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Monthly draw schedule</h2>
            <p className="text-xs text-gray-500">Participants need an active subscription.</p>
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-center text-sm text-gray-500">Loading draws...</p>
        ) : loadError ? (
          <p className="p-6 text-sm text-red-600" role="alert">{loadError}</p>
        ) : draws.length === 0 ? (
          <p className="p-6 text-center text-sm text-gray-500">No draws have been created.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Draw</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Prize pool</th>
                  <th className="px-5 py-3 font-medium">Entries</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Winning code</th>
                </tr>
              </thead>
              <tbody>
                {draws.map((draw) => (
                  <tr key={draw.id} className="border-t border-gray-100">
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {formatMonth(draw.month)}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={15} /> {formatDate(draw.drawDate)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      ₹{Number(draw.prizePool).toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-gray-600">{draw.entries}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        draw.status === "open"
                          ? "bg-emerald-50 text-[#0B5D3B]"
                          : draw.status === "review"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-gray-100 text-gray-600"
                      }`}>
                        {draw.status === "open"
                          ? "Open"
                          : draw.status === "review"
                            ? "Reviewing"
                            : "Winner selected"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {draw.status === "open" ? (
                        <div className="flex items-center gap-2 text-gray-800">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            aria-label={`Winning code for ${formatMonth(draw.month)}`}
                            value={codeDrafts[draw.id] || ""}
                            onChange={(event) =>
                              setCodeDrafts((current) => ({
                                ...current,
                                [draw.id]: event.target.value.replace(/\D/g, "").slice(0, 4),
                              }))
                            }
                            placeholder="0000"
                            className="w-20 rounded-lg border border-gray-200 px-2 py-1.5 font-mono tracking-widest"
                          />
                          <button
                            type="button"
                            onClick={() => closeDraw(draw)}
                            disabled={closingDrawId === draw.id}
                            className="whitespace-nowrap rounded-lg bg-[#0B5D3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#094d31] disabled:opacity-60"
                          >
                            {closingDrawId === draw.id ? "Saving..." : "Set winning code"}
                          </button>
                        </div>
                      ) : (
                        <span className="font-mono font-semibold tracking-widest text-gray-700">
                          {draw.winningCode}
                        </span>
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
