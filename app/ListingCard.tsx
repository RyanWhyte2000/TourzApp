import { Star } from "lucide-react";
import Link from "next/link";
import React from "react";
import FavoriteButton from "./FavoriteButton";
import { withListingMetaKeys } from "@/lib/listings/meta-keys";

export default function ListingCard({
  id,
  title,
  image,
  price,
  rating,
  subtitle = "Location details to be confirmed",
  meta,
  priceSuffix = "/night",
  totalPrice,
  providerName,
  providerLabel,
  category,
  href,
}: {
  id: string;
  title: string;
  image: string;
  price: string;
  rating: string;
  subtitle?: string;
  meta?: { icon: React.ReactNode; label: string }[];
  priceSuffix?: string;
  totalPrice?: string;
  providerName?: string;
  providerLabel?: string;
  category?: string;
  href: string;
}) {
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_10px_25px_rgba(15,23,42,0.05)]">
      <div className="relative aspect-[1.75/1] overflow-hidden">
        <Link
          href={href}
          aria-label={`View ${title}`}
          className="absolute inset-0 bg-cover bg-center transition duration-300 hover:scale-105"
          style={{ backgroundImage: `url(${image})` }}
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-sm font-semibold shadow-sm">
          {rating}
          <Star className="size-4 fill-amber-400 text-amber-400" />
        </span>
        <div className="absolute right-3 top-3">
          <FavoriteButton listingId={id} title={title} />
        </div>
      </div>
      <div className="p-4">
        <h2 className="font-semibold tracking-[-0.02em]">
          <Link href={href} className="hover:text-emerald-700">{title}</Link>
        </h2>
        <p className="mt-1 text-sm text-slate-500">{category === "transport" ? `${providerLabel ?? "Rental company"}: ${providerName ?? "Island Drive Jamaica"}` : subtitle}</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          {meta && meta.length > 0 && (
            <div className="flex items-center gap-4 text-sm text-slate-600">
              {withListingMetaKeys(meta).map(({ item, key }) => (
                <span key={key} className="inline-flex items-center gap-1">
                  {item.icon}
                  {item.label}
                </span>
              ))}
            </div>
          )}
          {category !== "food" && <div className="text-right">
            <span className="text-base font-bold">{price} <span className="text-xs font-medium text-slate-500">USD</span></span>
            <span className="text-sm font-medium">{category === "transport" ? "/day" : priceSuffix}</span>
            {totalPrice && <p className="text-xs font-medium text-slate-500 underline">{totalPrice}</p>}
          </div>}
        </div>
      </div>
    </article>
  );
}
