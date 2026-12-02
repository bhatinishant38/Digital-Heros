import Link from "next/link";


const CharityBanner = ({ name, image }) => (
  <section className="flex flex-col gap-4 overflow-hidden rounded-xl border border-gray-100 bg-emerald-50/60 p-4 shadow-sm sm:flex-row sm:items-center sm:gap-5 sm:p-0">
    {image ? (
      <img src={image} alt={name} className="h-40 w-full shrink-0 rounded-lg object-cover sm:h-28 sm:w-40 sm:rounded-none" />
    ) : (
      <div className="h-32 w-full shrink-0 rounded-lg bg-emerald-100 sm:h-28 sm:w-40 sm:rounded-none" />
    )}

    <div className="min-w-0 flex-1 sm:py-4">
      <p className="text-sm text-gray-500">
        {name ? "You're supporting" : "Support a cause"}
      </p>
      <h3 className="break-words text-lg font-bold text-gray-900 sm:text-xl">
        {name || "No charity selected"}
      </h3>
      <p className="text-sm text-gray-500">
        {name
          ? "Thank you for supporting this cause."
          : "Choose a charity to make a difference."}
      </p>
    </div>

    <Link
      href="/dashboard/charity"
      className="w-full rounded-lg border border-[#0B5D3B] bg-white px-4 py-2 text-center text-sm font-semibold text-[#0B5D3B] transition-colors hover:bg-emerald-50 sm:mr-5 sm:w-auto"
    >
      Support more Causes
    </Link>
  </section>
);

export default CharityBanner;
