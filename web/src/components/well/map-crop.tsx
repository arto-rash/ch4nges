"use client";

/* eslint-disable @next/next/no-img-element */
import { ImageOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";

/** The original scan around a detected symbol, cut by the detector service, with the detection ring drawn on top. */
export function MapCrop({ code, year, className }: { code: string; year: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <figure className={cn("relative overflow-hidden rounded-lg border border-line bg-[#f3eee2]", className)}>
      {!failed ? (
        <>
          <img
            src={`/api/wells/${code}/crop`}
            alt={t("well.mapCropAlt", { year })}
            className={cn("aspect-square w-full object-cover transition-opacity duration-300 [image-rendering:auto]", loaded ? "opacity-100" : "opacity-0")}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
          />
          {!loaded && <div className="skeleton absolute inset-0 rounded-none" />}
          {loaded && (
            <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
              <circle cx="50" cy="50" r="9" fill="none" stroke="#e8a23a" strokeWidth="0.6" />
              <path d="M50 33v8M50 59v8M33 50h8M59 50h8" stroke="#e8a23a" strokeWidth="0.6" />
            </svg>
          )}
        </>
      ) : (
        <div className="grid aspect-square w-full place-items-center text-[12px] text-[#6b6358]">
          <span className="flex flex-col items-center gap-2">
            <ImageOff className="size-5" aria-hidden />
            {t("detector.scanUnavailable")}
          </span>
        </div>
      )}
      <figcaption className="absolute bottom-0 left-0 m-2 rounded bg-black/55 px-1.5 py-0.5 text-[10.5px] font-medium text-white">USGS {year}</figcaption>
    </figure>
  );
}
