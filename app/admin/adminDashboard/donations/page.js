"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleDollarSign, Heart, Search, Users } from "lucide-react";
import { formatDate } from "@/lib/formatDate";

const DONATIONS_PER_PAGE = 10;

const inputClass =
  "rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#0B5D3B] focus:ring-2 focus:ring-emerald-100";

const formatMoney = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const getDonorName = (donation) =>
  donation.user?.username || donation.user?.name || "Unknown user";

const getDonationDate = (date) => {
  if (!date) return "-";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? "-" : formatDate(parsedDate);
};

const SummaryCard = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#0B5D3B]">
      <Icon size={20} />
    </div>
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  </div>
);

export default function Donations() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDonations() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/adminApi/donations", {
          signal: controller.signal,
        });
        const data = await response.json();

        if (!response.ok || !data.success || !Array.isArray(data.allDonations)) {
          throw new Error(data.message || "Unable to fetch donations.");
        }

        setDonations(data.allDonations);
      } catch (fetchError) {
        if (fetchError.name !== "AbortError") {
          console.error("Unable to load donations:", fetchError);
          setError(fetchError.message || "Unable to fetch donations.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDonations();
    return () => controller.abort();
  }, []);

  const totalRaised = useMemo(
    () => donations.reduce((total, donation) => total + Number(donation.amount || 0), 0),
    [donations],
  );
  const uniqueDonors = useMemo(
    () =>
      new Set(
        donations
          .map((donation) => donation.user?._id)
          .filter(Boolean),
      ).size,
    [donations],
  );

  const filteredDonations = donations.filter((donation) => {
    const query = search.trim().toLowerCase();
    return (
      !query ||
      getDonorName(donation).toLowerCase().includes(query) ||
      (donation.user?.email || "").toLowerCase().includes(query) ||
      (donation.charity?.name || "").toLowerCase().includes(query)
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDonations.length / DONATIONS_PER_PAGE),
  );
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * DONATIONS_PER_PAGE;
  const pageDonations = filteredDonations.slice(
    startIndex,
    startIndex + DONATIONS_PER_PAGE,
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Donations</h1>
        <p className="mt-1 text-sm text-gray-500">
          Donations made by users to charities through the platform.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={Heart}
          label="Total Donations"
          value={donations.length.toLocaleString("en-IN")}
        />
        <SummaryCard
          icon={CircleDollarSign}
          label="Total Raised"
          value={formatMoney(totalRaised)}
        />
        <SummaryCard
          icon={Users}
          label="Donors"
          value={uniqueDonors.toLocaleString("en-IN")}
        />
      </div>

      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search by user, email, or charity..."
          aria-label="Search donations"
          className={`${inputClass} w-full pl-9`}
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-emerald-50/60 text-gray-600">
              <tr>
                <th className="px-5 py-3 font-medium">Donor</th>
                <th className="px-5 py-3 font-medium">Charity</th>
                <th className="px-5 py-3 text-right font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-gray-400">
                    Loading donations...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-red-600"
                    role="alert"
                  >
                    {error}
                  </td>
                </tr>
              ) : pageDonations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-gray-400">
                    {search ? "No donations match your search." : "No donations yet."}
                  </td>
                </tr>
              ) : (
                pageDonations.map((donation) => {
                  const donorName = getDonorName(donation);
                  const initials = donorName.trim().charAt(0).toUpperCase() || "?";

                  return (
                    <tr key={donation._id} className="border-t border-gray-100">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {donation.user?.image ? (
                            <img
                              src={donation.user.image}
                              alt={`${donorName}'s profile`}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0B5D3B] text-sm font-semibold text-white"
                            >
                              {initials}
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-gray-900">{donorName}</p>
                            <p className="text-xs text-gray-500">
                              {donation.user?.email || "Email unavailable"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-gray-700">
                        {donation.charity?.name || "Charity unavailable"}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-[#0B5D3B]">
                        {formatMoney(donation.amount)}
                      </td>
                      <td className="px-5 py-3.5 text-gray-600">
                        {getDonationDate(donation.createdAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && !error && filteredDonations.length > 0 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm text-gray-500">
            <p>
              Showing {startIndex + 1} to{" "}
              {Math.min(startIndex + DONATIONS_PER_PAGE, filteredDonations.length)} of{" "}
              {filteredDonations.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
