"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { contactLinks, moments, profile, resumePath, type Media } from "@/components/data";
import { useAvailableImages } from "@/lib/useAvailableMedia";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import { GateHeader } from "./GateHeader";
import { PlaneIcon } from "./CheckIn";
import { Carousel, CAROUSEL_H } from "./Carousel";

// Leather luggage: cognac, oxblood, olive, tan, charcoal-brown, mustard (tokens in globals.css).
const BAG_COLOURS = [1, 2, 3, 4, 5, 6].map((n) => `rgb(var(--bag-${n}))`);

const PHOTO_SRCS = moments.map((m) => m.src);

/** A suitcase on the belt with a photo on its tag; opens the photo larger. Missing photos show as a
 *  labelled placeholder in development and are left off the belt in production. */
const PhotoBag = ({ photo, i, copy, missing, onOpen }: { photo: Media; i: number; copy: boolean; missing: boolean; onOpen: (m: Media) => void }) => (
  <button
    type="button"
    onClick={() => !missing && onOpen(photo)}
    aria-hidden={copy || undefined}
    tabIndex={copy ? -1 : 0}
    aria-label={missing ? undefined : `Open photo: ${photo.alt}`}
    className="group relative flex w-44 shrink-0 cursor-pointer flex-col items-center pt-4 focus-visible:outline-none"
  >
    {/* Handle. */}
    <span className="absolute top-0 h-5 w-14 rounded-t-lg border-[5px] border-b-0 border-[#a7adb6] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]" />
    <span
      className="relative flex h-28 w-full rounded-xl p-2 transition-transform duration-300 group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5"
      style={{ background: `linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 22%, transparent 45%, rgba(0,0,0,0.3) 100%), ${BAG_COLOURS[i % BAG_COLOURS.length]}`, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25), inset 0 -3px 0 rgba(0,0,0,0.3), 0 14px 22px -10px rgba(0,0,0,0.9)" }}
    >
      {/* Luggage tag holding the photo, with its eyelet. */}
      <span className="relative block h-full w-full overflow-hidden rounded-[3px] pass-stock p-1 ring-2 ring-transparent transition group-hover:ring-sign group-focus-visible:ring-sign">
        <span className="relative block h-full w-full overflow-hidden rounded-[2px] bg-black/10">
          {missing ? (
            <span className="flex h-full flex-col items-center justify-center gap-0.5 border border-dashed border-black/40 px-1 text-center">
              <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[#b8322a]">Photo placeholder</span>
              <span className="break-all font-mono text-[7.5px] leading-tight text-black/70">public{photo.src}</span>
            </span>
          ) : (
            <Image src={photo.src} alt="" fill sizes="176px" className="object-cover" />
          )}
        </span>
        <span aria-hidden="true" className="absolute left-1.5 top-1.5 h-2 w-2 rounded-full border border-black/30 bg-[#f3ead8]" />
      </span>
    </span>
  </button>
);

/** The photo, larger, over the page. Escape, the close button or a click outside closes it. */
const PhotoViewer = ({ photo, onClose }: { photo: Media; onClose: () => void }) => {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      back?.focus();
    };
  }, [onClose]);
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={photo.alt}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[7000] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <figure onClick={(e) => e.stopPropagation()} className="relative flex max-h-full max-w-5xl flex-col items-center">
        <Image src={photo.src} alt={photo.alt} width={1600} height={1067} sizes="(max-width: 1024px) 100vw, 1024px" className="h-auto max-h-[80vh] w-auto max-w-full rounded-md object-contain shadow-2xl" />
        <figcaption className="mt-3 text-center font-sign text-sm text-white/85">{photo.alt}</figcaption>
        <button
          ref={close}
          type="button"
          onClick={onClose}
          aria-label="Close photo"
          className="absolute -top-3 right-0 flex h-9 w-9 -translate-y-full items-center justify-center rounded-full border border-white/30 bg-black/60 text-lg text-white transition hover:border-sign hover:text-sign md:-right-3 md:translate-x-full md:translate-y-0"
        >
          ✕
        </button>
      </figure>
    </motion.div>
  );
};

export const Arrivals = () => {
  const [torn, setTorn] = useState(false);
  const [open, setOpen] = useState<Media | null>(null);
  const email = contactLinks.find((l) => l.platform === "email")!;
  // Photos for the belt: the ones that exist; in development, missing ones too, as placeholders.
  const { checked, available } = useAvailableImages(PHOTO_SRCS);
  const photos = checked ? moments.filter((m) => process.env.NODE_ENV !== "production" || available.includes(m.src)) : [];
  const openPhoto = useCallback((m: Media) => setOpen(m), []);
  const closePhoto = useCallback(() => setOpen(null), []);
  return (
    <section id="contact" className="scroll-mt-14 amb-arrivals border-t border-black pb-20 pt-10 md:pt-12">
      <div className="mx-auto max-w-[75rem] px-4 md:px-6">
        <GateHeader letter="F" en="Baggage claim" label="Contact & résumé" />

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center">
          {/* Resume as a boarding pass with a tear-off stub. */}
          <div className="flex overflow-visible">
            <a href="#resume" className="group flex min-w-0 flex-1 flex-col rounded-l-lg pass-stock text-[#1a1a1a] elev-3">
              <div className="flex items-center justify-between rounded-tl-lg lightbox px-4 py-2 font-sign text-[11px] font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <PlaneIcon className="h-3.5 w-3.5 rotate-45" /> Résumé · Boarding pass
                </span>
                <span className="font-semibold opacity-60">PDF</span>
              </div>
              <div className="flex-1 p-5">
                <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-black/60">Passenger</div>
                <div className="font-sign text-2xl font-extrabold uppercase">{profile.name}</div>
                {/* Route, like the project passes: FROM/TO eyebrows, the code, a caption. */}
                <div className="mt-4 flex items-start gap-3">
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-black/55">From</div>
                    <div className="font-sign text-3xl font-extrabold leading-none md:text-[32px]">YKF</div>
                    <div className="mt-1 text-[11.5px] text-black/60">Waterloo</div>
                  </div>
                  <span className="mt-[24px] flex min-w-[2rem] flex-1 items-center">
                    <span className="h-px flex-1 border-t border-dashed border-black/30" />
                    <PlaneIcon className="mx-1 h-4 w-4 rotate-90 text-black/60 transition-transform duration-500 group-hover:translate-x-2" />
                    <span className="h-px flex-1 border-t border-dashed border-black/30" />
                  </span>
                  <div className="max-w-[48%] text-right">
                    <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-black/55">To</div>
                    <div className="font-sign text-3xl font-extrabold leading-none md:text-[32px]">ANY</div>
                    <div className="mt-1 text-[11.5px] leading-tight text-black/60">open to relocation · Summer 2027</div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 border-t border-dashed border-black/15 pt-3 font-sign text-[13px] font-bold uppercase">
                  <div>
                    <div className="font-mono text-[9px] font-normal tracking-[0.18em] text-black/60">Class</div>Backend &amp; Infra
                  </div>
                  <div>
                    <div className="font-mono text-[9px] font-normal tracking-[0.18em] text-black/60">Boards</div>Summer 2027
                  </div>
                  <div>
                    <div className="font-mono text-[9px] font-normal tracking-[0.18em] text-black/60">Seat</div>Open
                  </div>
                </div>
                <div className="mt-4 font-mono text-xs font-medium text-black/85 group-hover:text-black">View resume →</div>
              </div>
            </a>
            <div className="relative w-3 shrink-0 pass-stock">
              <span className="pass-perf absolute inset-y-2 left-1/2 w-[3px] -translate-x-1/2" />
            </div>
            <motion.a
              href={resumePath}
              download="Vivek-Jude-Manoj-Resume.pdf"
              onClick={() => setTorn(true)}
              animate={torn ? { rotate: 14, x: 18, y: 28, opacity: 0.4 } : { rotate: 0, x: 0, y: 0, opacity: 1 }}
              whileHover={torn ? undefined : { rotate: 4, x: 6 }}
              transition={{ type: "spring", stiffness: 200, damping: 14 }}
              onAnimationComplete={() => torn && window.setTimeout(() => setTorn(false), 1600)}
              style={{ transformOrigin: "top left" }}
              className="flex w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-r-lg bg-pass-shade p-3 text-center text-[#1a1a1a] elev-3"
            >
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-black/60">Stub</span>
              <span className="text-2xl" aria-hidden="true">
                ↓
              </span>
              <span className="font-sign text-xs font-bold uppercase leading-tight">Tap to download</span>
            </motion.a>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-flap/70">Meeting point</p>
            <a href={email.href} className="mt-3 block break-all font-sign text-2xl font-bold text-flap transition hover:text-sign md:text-3xl">
              {email.label}
            </a>
            <p className="mt-3 text-base text-flap/70">Email is the best way to reach me. I&apos;m also on:</p>
            {/* Every link, once, in plain view. */}
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {contactLinks
                .filter((l) => l.platform !== "email")
                .map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="contact-link flex items-center gap-2 rounded-[3px] border border-white/10 bg-panel px-3 py-2.5 font-sign text-sm font-semibold text-flap transition hover:border-sign/60 hover:text-sign"
                    >
                      <PlatformIcon platform={l.platform} className="h-4 w-4 shrink-0" />
                      <span className="truncate">{l.label}</span>
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Baggage carousel, as a photo gallery: each bag's tag holds a photo that opens larger. */}
      <div className="relative mt-16" role="group" aria-label="Photos">
        <div className="mx-auto mb-3 flex max-w-[75rem] items-center gap-2 px-4 font-mono text-[10px] uppercase tracking-[0.25em] text-flap/70 md:px-6">
          <span className="sign-letter h-5 w-5 rounded-[2px] text-[11px]">⧉</span> Photos · Baggage claim
        </div>
        {photos.length ? (
          <Carousel
            count={photos.length}
            renderBag={(i, copy) => <PhotoBag photo={photos[i]} i={i} copy={copy} missing={!available.includes(photos[i].src)} onOpen={openPhoto} />}
          />
        ) : (
          <div style={{ height: CAROUSEL_H }} />
        )}
      </div>
      <AnimatePresence>{open && <PhotoViewer key={open.src} photo={open} onClose={closePhoto} />}</AnimatePresence>

      <footer className="mx-auto mt-12 max-w-[75rem] px-4 text-center md:px-6">
        <p className="font-sign text-xl font-bold text-flap md:text-2xl">Thank you for flying with Vivek.</p>
      </footer>
    </section>
  );
};
