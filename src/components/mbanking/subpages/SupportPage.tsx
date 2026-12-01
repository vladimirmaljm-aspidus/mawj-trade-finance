"use client";

import type { ReactNode } from "react";
import {
  Phone,
  MessageSquare,
  Mail,
  MapPin,
  Flag,
  ChevronRight,
  Headphones,
  User,
} from "lucide-react";
import { SubPage } from "../SubPage";
import { HexagonIcon } from "../cbi";
import { BANK } from "@/lib/mbanking/store";
import { toast } from "@/lib/mbanking/toast";
import { useNav } from "../nav";

const ADVISOR = {
  name: "Layla Al-Mansouri",
  role: "Senior Relationship Manager",
  initials: "LA",
  phone: "+97147088888",
  email: "layla.almansouri@cbiuae.ae",
};

const CBI_PHONE = "+971600544440"; // CBI official 24/7 banking line
const CBI_EMAIL = "customercare@cbiuae.ae";

export function SupportPage() {
  const { openSubPage } = useNav();

  const callDirect = () => {
    window.location.href = `tel:${CBI_PHONE}`;
  };
  const callAdvisor = () => {
    window.location.href = `tel:${ADVISOR.phone}`;
    toast(`Calling ${ADVISOR.name}…`, "info");
  };
  const emailAdvisor = () => {
    const subject = encodeURIComponent("CBI Corporate Banking — Secure Enquiry");
    window.location.href = `mailto:${ADVISOR.email}?subject=${subject}`;
  };
  const findBranch = () => {
    openSubPage("branch-atm-internal");
  };
  const reportIssue = () => {
    openSubPage("support-ticket");
  };

  return (
    <SubPage title="Relationship Manager">
      <div className="cbi-cream min-h-full px-3 py-3">
        {/* Advisor card — flat hexagon, no circular avatar */}
        <div className="cbi-card px-3 py-3.5">
          <div className="flex items-center gap-3">
            <HexagonIcon width={64}>
              <User className="h-7 w-7" strokeWidth={1.6} />
            </HexagonIcon>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-[#222222]">{ADVISOR.name}</p>
              <p className="mt-0.5 text-[11px] text-[#7F7F7F]">{ADVISOR.role}</p>
              <p className="mt-0.5 font-mono text-[11px] text-[#7F7F7F]">{ADVISOR.phone}</p>
            </div>
            <button
              onClick={callAdvisor}
              className="cbi-btn-blue shrink-0 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.1em]"
            >
              Call
            </button>
          </div>
        </div>

        {/* Contact actions — flat white rows, hairline separators */}
        <div className="mt-3 cbi-card">
          <ActionRow
            icon={<Phone className="h-4 w-4" strokeWidth={1.8} />}
            label="Call CBI 24/7"
            sub="600 54 44 40"
            onClick={callDirect}
          />
          <ActionRow
            icon={<MessageSquare className="h-4 w-4" strokeWidth={1.8} />}
            label="Secure Message"
            sub="Open a support ticket"
            onClick={reportIssue}
          />
          <ActionRow
            icon={<Mail className="h-4 w-4" strokeWidth={1.8} />}
            label="Email Manager"
            sub={ADVISOR.email}
            onClick={emailAdvisor}
          />
          <ActionRow
            icon={<MapPin className="h-4 w-4" strokeWidth={1.8} />}
            label="Find Branch / ATM"
            sub="Locations & hours"
            onClick={findBranch}
          />
          <ActionRow
            icon={<Flag className="h-4 w-4" strokeWidth={1.8} />}
            label="Report an Issue"
            sub="Submit a formal report"
            onClick={reportIssue}
          />
        </div>

        {/* Priority support note */}
        <div className="mt-3 cbi-card flex items-center gap-2 px-3 py-2.5">
          <Headphones className="h-4 w-4 shrink-0 text-[#7A1F3D]" strokeWidth={1.8} />
          <p className="text-[11px] text-[#595959]">
            24/7 priority support · Avg response &lt; 2 min
          </p>
        </div>

        <p className="mt-3 text-center text-[10px] uppercase text-[#9E9E9E]">
          {BANK.legalName}
        </p>
      </div>
    </SubPage>
  );
}

function ActionRow({
  icon,
  label,
  sub,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  sub?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center justify-between border-b border-[#E5E5E5] px-3 py-3 text-left last:border-b-0 active:opacity-70"
    >
      <span className="flex items-center gap-2.5 text-[13px] font-bold text-[#333333]">
        <span className="text-[#7A1F3D]">{icon}</span>
        <span>
          {label}
          {sub && <span className="block text-[11px] font-normal text-[#7F7F7F]">{sub}</span>}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 text-[#8C8C8C]" />
    </button>
  );
}
