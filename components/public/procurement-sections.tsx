"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileCheck2,
  MailCheck,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const STEPS = [
  {
    id: 1,
    title: "Browse & Shortlist",
    sla: "Instant",
    icon: ClipboardList,
    summary:
      "Search across five certified product divisions, inspect specs, and add multiple SKUs to your Quote Shortlist drawer.",
    deliverables: [
      "SKU & ISO compliance verification",
      "Multi-item shortlist bundle",
      "Downloadable PDF spec catalogues",
    ],
  },
  {
    id: 2,
    title: "Submit Enquiry",
    sla: "2 mins",
    icon: MailCheck,
    summary:
      "Send your shortlisted products with estimated carton volumes directly to our institutional sales desk — no online checkout required.",
    deliverables: [
      "Instant reference ID tracking",
      "Assigned hospital account specialist",
      "Confidential tender handling",
    ],
  },
  {
    id: 3,
    title: "Docs & Quote Review",
    sla: "< 24 hours",
    icon: FileCheck2,
    summary:
      "Receive formal tiered volume pricing alongside batch-level Certificates of Analysis, EO sterilization reports, and CE declarations.",
    deliverables: [
      "Formal B2B quotation sheet",
      "ISO 13485 / EN compliance dossier",
      "Optional sample box dispatch",
    ],
  },
  {
    id: 4,
    title: "Scheduled Dispatch",
    sla: "3–14 days",
    icon: Truck,
    summary:
      "Approve your PO and lock in single-shot or split quarterly deliveries directly to your central sterile core or regional warehouse.",
    deliverables: [
      "Lot-tracked sterile packaging",
      "Multi-campus split shipping",
      "Dedicated replenishment alerts",
    ],
  },
];

const FAQS = [
  {
    q: "Do we need to pay online to request products?",
    a: "No. Equipora operates strictly on an institutional B2B quotation and purchase-order workflow. Simply shortlist products or submit an enquiry to receive formal pricing.",
  },
  {
    q: "How do hospitals get access to the full product catalogue?",
    a: "Register using your work email at /signup. Once an Equipora administrator verifies your hospital, pharmacy, or clinic account, full access to all SKUs and spec sheets unlocks automatically.",
  },
  {
    q: "Are sterilization and ISO compliance certificates included?",
    a: "Yes. Every sterile shipment includes lot-traceable Certificates of Analysis (CoA), EO sterilization summaries, and applicable ISO 13485, EN 455, or EN ISO 11607 documentation.",
  },
  {
    q: "Can you support annual rate contracts and split deliveries?",
    a: "Yes. We routinely structure quarterly and annual standing contracts with scheduled split dispatches across multi-campus hospital networks.",
  },
];

export function ProcurementWorkflow() {
  const [activeId, setActiveId] = useState(1);
  const current = STEPS.find((s) => s.id === activeId) ?? STEPS[0];
  const CurrentIcon = current.icon;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          How It Works
        </p>
        <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Simple four-step B2B procurement
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Click any step below to see deliverables and typical turnaround times.
        </p>
      </div>

      {/* Step selector rail */}
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step) => {
          const Icon = step.icon;
          const active = step.id === activeId;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveId(step.id)}
              className={`group flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-200 ${
                active
                  ? "border-primary/45 bg-secondary/75 shadow-sm"
                  : "border-border/80 bg-card hover:border-primary/30 hover:bg-muted/40"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={`flex size-8 items-center justify-center rounded-lg transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground group-hover:text-primary"
                  }`}
                >
                  <Icon className="size-4" />
                </span>
                <span className="font-mono text-[11px] font-medium text-muted-foreground">
                  0{step.id}
                </span>
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">
                {step.title}
              </p>
              <p className="mt-0.5 text-[11px] text-primary">{step.sla}</p>
            </button>
          );
        })}
      </div>

      {/* Active step detail panel */}
      <div
        key={current.id}
        className="animate-fade-up mt-4 flex flex-col justify-between gap-6 rounded-2xl border border-border/80 bg-card p-6 shadow-xs sm:flex-row sm:items-center sm:p-8"
      >
        <div className="max-w-xl">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-primary">
              <CurrentIcon className="size-3" />
              Step {current.id} of 4
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              Typical SLA: {current.sla}
            </span>
          </div>
          <h3 className="mt-3 text-xl font-semibold text-foreground">
            {current.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {current.summary}
          </p>
        </div>

        <ul className="space-y-2 sm:min-w-[260px]">
          {current.deliverables.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-3 py-2 text-xs font-medium text-foreground"
            >
              <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ProcurementFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Frequently Asked Questions
        </p>
        <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Answers for procurement teams
        </h2>
      </div>

      <div className="mt-8 space-y-2.5">
        {FAQS.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={faq.q}
              className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-2xs transition-colors hover:border-primary/30"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="text-sm font-semibold text-foreground">
                  {faq.q}
                </span>
                <ChevronDown
                  className={`size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-out ${
                    isOpen ? "rotate-180 text-primary" : ""
                  }`}
                />
              </button>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="border-t border-border/60 bg-background/50 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                    {faq.a}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
