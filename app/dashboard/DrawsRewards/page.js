"use client";

import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { CalendarDays, ChevronDown, Gift, Ticket, Trophy } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "react-toastify";
import { AppContext } from "@/context/AppContext";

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

export default function DrawsPage() {
  const { profileData } = useContext(AppContext);
  const [draws, setDraws] = useState([]);
  const [canParticipate, setCanParticipate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [joiningDrawId, setJoiningDrawId] = useState("");

  useEffect(() => {
    let active = true;

    axios
      .get("/api/draws")
      .then(({ data }) => {
        if (!data.success || !Array.isArray(data.draws)) {
          throw new Error(data.message || "Unable to load draws.");
        }
        if (active) {
          setDraws(data.draws);
          setCanParticipate(data.canParticipate === true);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error.response?.data?.message || error.message || "Unable to load draws.",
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

  const joinDraw = async (drawId) => {
    setJoiningDrawId(drawId);
    try {
      const { data } = await axios.post("/api/draws", { drawId });
      if (!data.success || !data.entryCode) {
        throw new Error(data.message || "Unable to join this draw.");
      }

      setDraws((currentDraws) =>
        currentDraws.map((draw) =>
          draw.id === drawId ? { ...draw, entryCode: data.entryCode } : draw,
        ),
      );
      toast.success(
        data.alreadyJoined
          ? `Your entry code is ${data.entryCode}.`
          : `You're entered! Your code is ${data.entryCode}.`,
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || error.message || "Unable to join this draw.",
      );
    } finally {
      setJoiningDrawId("");
    }
  };

  const userName = profileData?.username || "User";

  return (
    <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
      <div className="w-full space-y-8">
        <div className="flex items-center justify-between gap-4 text-sm text-gray-700">
          <div>
            <p className="text-sm font-medium text-emerald-700">Digital Heroes</p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
              Draws &amp; Rewards
            </h1>
          </div>
          <div className="flex items-center gap-2 max-[670px]:hidden">
            {profileData?.image ? (
              <Image
                src={profileData.image}
                alt={`${userName}'s profile`}
                width={28}
                height={28}
                unoptimized
                className="h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B5D3B] text-xs font-semibold text-white">
                {userName[0]?.toUpperCase() || "U"}
              </div>
            )}
            <span>{userName}</span>

          </div>
        </div>

        <section className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
              Monthly Draws
            </p>
            <p className="mt-1 text-sm text-gray-600">
              Join an open draw to receive your unique 4-digit entry code.
            </p>
          </div>

          {loading ? (
            <p className="rounded-xl bg-white p-6 text-center text-sm text-gray-500">
              Loading draws...
            </p>
          ) : loadError ? (
            <p className="rounded-xl bg-white p-6 text-center text-sm text-red-600" role="alert">
              {loadError}
            </p>
          ) : draws.length === 0 ? (
            <p className="rounded-xl bg-white p-6 text-center text-sm text-gray-500">
              There are no open draws right now. Please check back soon.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {draws.map((draw) => (
                <article
                  key={draw.id}
                  className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {formatMonth(draw.month)} Charity Draw
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                        <CalendarDays size={15} />
                        Draw date: {formatDate(draw.drawDate)}
                      </p>
                    </div>
                    <Gift className="shrink-0 text-[#0B5D3B]" size={22} />
                  </div>

                  <p className="mt-4 text-sm text-gray-500">Prize pool</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ₹{Number(draw.prizePool).toLocaleString("en-IN")}
                  </p>

                  {draw.entryCode ? (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 p-3">
                      <div>
                        <p className="text-xs font-medium text-emerald-800">
                          Your entry code
                        </p>
                        <p className="font-mono text-2xl font-bold tracking-[0.3em] text-[#0B5D3B]">
                          {draw.entryCode}
                        </p>
                      </div>
                      <Link
                        href="/dashboard/winnings"
                        className="text-sm font-semibold text-[#0B5D3B] hover:underline"
                      >
                        Check your code
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => joinDraw(draw.id)}
                      disabled={!canParticipate || joiningDrawId === draw.id}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0B5D3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#094d31] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Ticket size={16} />
                      {joiningDrawId === draw.id
                        ? "Joining..."
                        : canParticipate
                          ? "Participate"
                          : "Active subscription required"}
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
          {!loading && !loadError && draws.length > 0 && !canParticipate && (
            <p className="mt-4 text-sm text-gray-600">
              An active subscription is required to participate.{" "}
              <Link
                href="/dashboard/subscription"
                className="font-semibold text-[#0B5D3B] hover:underline"
              >
                View subscription plans
              </Link>
              .
            </p>
          )}
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Trophy className="text-[#0B5D3B]" size={22} />
            <div>
              <h2 className="font-semibold text-gray-900">Entered a draw?</h2>
              <p className="text-sm text-gray-500">
                Submit your entry code after results are announced.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/winnings"
            className="rounded-lg border border-[#0B5D3B] px-4 py-2 text-sm font-semibold text-[#0B5D3B] hover:bg-emerald-50"
          >
            Go to Winner Requests
          </Link>
        </section>
      </div>
    </main>
  );
}
