"use client";

import dynamic from "next/dynamic";

export const LazyPharmaciesMap = dynamic(() => import("./pharmacies-map"), {
  ssr: false,
  loading: () => <div className="h-80 animate-pulse rounded-2xl bg-sunken md:h-[28rem]" />,
});
