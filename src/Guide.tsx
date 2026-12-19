import {regional} from "./regionalFlows";
﻿import { useState } from "react";
import { useLang } from "./main";
import { useVoice } from "./useVoice";
import { teluguFlows } from "./teluguFlows";
import { Mic, Download, ArrowRight } from "lucide-react";
import { api } from "./api";

const flows = [
  {
    title: "Police refusing an FIR",
    to: "Superintendent of Police",
    law: "Bharatiya Nagarik Suraksha Sanhita, 2023, section 173(4)",
    ask: [
      "Incident • What happened, where and when?",
      "Refusal • Which police station did you approach, when and how did they respond?",
    ],
    request:
      "Please examine the information below and, if it discloses a cognizable offence, investigate or direct an investigation.",
    next: "Send the signed account by post to the Superintendent of Police concerned. Keep a copy and postal receipt.",
  },
  {
    title: "Wage theft",
    to: "Authority appointed under the Code on Wages",
    law: "Code on Wages, 2019, sections 17 and 45",
    ask: [
      "Employment • Who employed you, where and for what period?",
      "Unpaid wages • What was agreed, when was payment due and how much remains unpaid?",
    ],
    request:
      "Please determine the amount due and direct payment of any wages owed.",
    next: "Ask the local labour office to confirm coverage, the appointed claims authority and the prescribed form.",
  },
  {
    title: "Consumer fraud",
    to: "District Consumer Disputes Redressal Commission",
    law: "Consumer Protection Act, 2019, sections 35(1)(a) and 39(1)",
    ask: [
      "Transaction • Who sold what to you, when, for how much and under which order number?",
      "Complaint • What went wrong, how did the seller respond and what remedy do you seek?",
    ],
    request:
      "Please consider my consumer complaint and grant appropriate relief as requested below.",
    next: "Confirm the competent commission, filing fee and required annexures before filing. Keep copies of the invoice and correspondence.",
  },
  {
    title: "Domestic violence",
    to: "Jurisdictional Magistrate",
    law: "Protection of Women from Domestic Violence Act, 2005, sections 12(1) and 18",
    ask: [
      "Relationship • What is the domestic relationship and shared living arrangement? Use initials if safer.",
      "Protection • What happened, when and what protection is needed? Omit unsafe details.",
    ],
    request:
      "I request consideration of a protection order for the aggrieved woman and a safe way to communicate.",
    next: "If safe, ask a Protection Officer or legal aid lawyer to review eligibility and the application form. Use a safe device and avoid shared downloads.",
  },
  {
    title: "Tenant eviction",
    to: "District Legal Services Authority",
    law: "Transfer of Property Act, 1882, section 106 (notice where applicable) and Specific Relief Act, 1963, section 6 (actual dispossession only)",
    ask: [
      "Tenancy • Where is the property, who is the landlord and what are the lease terms?",
      "Eviction • Is this a threat, a notice or actual removal? Give dates and details of any court order.",
    ],
    request:
      "Please assess my eligibility for legal aid and urgently review applicable state rent law, notice requirements and possible remedies.",
    next: "Take your lease and notices to local legal aid promptly. Section 6 concerns dispossession without consent outside due process, excludes suits against government and has a six-month limit.",
  },
];
async function pdf(text: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  let y = 0;
  function page() {
    doc.setFontSize(10).setTextColor("#226651");
    doc.text("NYAYA ASSIST     /     DRAFT FOR REVIEW", 48, 44);
    doc.text(String(doc.getNumberOfPages()), 540, 44);
    doc.setDrawColor("#aacac0").line(48, 58, 547, 58);
    doc.setTextColor("#192e33").setFontSize(12);
    y = 90;
  }
  page();
  for (const para of text.split("\n")) {
    for (const line of doc.splitTextToSize(para || " ", 490)) {
      if (y > 790) {
        doc.addPage();
        page();
      }
      doc.text(line, 48, y);
      y += 18;
    }
  }
  doc.save("application-draft.pdf");
}

export function Guide({
  draft,
  edit,
}: {
  draft: string;
  edit: (value: string) => void;
}) {
  const [id, choose] = useState(-1),
    [step, go] = useState(0),
    [answers, set] = useState<string[]>([]),
    [status, note] = useState("");
  const { te, t, locale } = useLang();
  const choices = te
    ? flows.map((flow, i) => ({ ...flow, ...teluguFlows[i] }))
    : locale==="en"?flows:flows.map((flow,i)=>({...flow,...regional(locale,i)}));
  const f = choices[id];
  const { voice, listening, processing, voiceLabel, voiceStatus, upload } =
    useVoice(
      locale+"-IN",
      (phrase) => update([answers[step], phrase].filter(Boolean).join(" ")),
      note,
      id + "-" + step,
    );
  function update(value: string) {
    const a = [...answers];
    a[step] = value;
    set(a);
  }
  if (!f && !draft)
    return (
      <>
        <p>
          {t(
            "Choose a situation. Answer five questions, then edit and download your draft. Nothing is filed.",
            "పరిస్థితి ఎంచుకుని ఐదు ప్రశ్నలకు జవాబివ్వండి. ముసాయిదాను సవరించి డౌన్‌లోడ్ చేసుకోండి. ఇది స్వయంగా దాఖలు కాదు.",
          )}
        </p>
        {choices.map((flow, i) => (
          <button
            key={flow.title}
            className="item flex justify-between items-center text-left"
            onClick={() => choose(i)}
          >
            {flow.title}
            <ArrowRight size={17} />
          </button>
        ))}
        <button
          className="chip"
          onClick={() => edit(t("To,\n\nSubject: ", "కు,\n\nవిషయం: "))}
        >
          {t("Write from scratch", "సొంతంగా రాయండి")}
        </button>
      </>
    );
  const questions = [
    t(
      "District • Which district and state should receive this application?",
      "జిల్లా • దరఖాస్తు ఏ జిల్లా, రాష్ట్రానికి పంపాలి?",
    ),
    ...(f?.ask || []),
    t(
      "Evidence • Which documents or witnesses can you safely identify? Say none if unavailable.",
      "ఆధారాలు • సురక్షితంగా చెప్పగల పత్రాలు లేదా సాక్షుల వివరాలు ఏమిటి? లేకుంటే లేవని రాయండి.",
    ),
    t(
      "Applicant • What name and safe contact should appear? Use placeholders if needed.",
      "దరఖాస్తుదారు • పేరు, సురక్షితంగా సంప్రదించే వివరాలు ఏమిటి? అవసరమైతే తరువాత పూరించండి.",
    ),
  ];
  function next() {
    if (step === 4)
      edit(
        [
          t("To: ", "కు: ") + f.to + ", " + answers[0],
          t("Date: ", "తేదీ: ") + new Date().toLocaleDateString("en-IN"),
          t("Subject: ", "విషయం: ") +
            f.title +
            t(" — request for assistance", " — సహాయం కోసం అభ్యర్థన"),
          f.request,
          ...answers
            .slice(1)
            .map((a, i) => questions[i + 1].split(" •")[0] + ": " + a),
          t("Legal basis for review: ", "పరిశీలించాల్సిన చట్టం: ") + f.law,
          t("Signature: __________________", "సంతకం: __________________"),
        ].join("\n\n"),
      );
    else go(step + 1);
    note("");
  }
  const unicode = /[^\x09\x0a\x0d\x20-\x7e\u2013\u2014\u2018-\u201d]/.test(
    draft,
  );
  return (
    <>
      {id === 3 && (
        <strong>
          {t(
            "In immediate danger? Move to safety if possible and call 112. Use a private device.",
            "వెంటనే ప్రమాదం ఉంటే సాధ్యమైతే సురక్షిత ప్రదేశానికి వెళ్లి 112కు కాల్ చేయండి. వ్యక్తిగత పరికరం వాడండి.",
          )}
        </strong>
      )}
      {draft ? (
        <>
          <p>
            {f?.next}{" "}
            {t(
              "Check facts, local rules and deadlines with legal aid before submission.",
              "సమర్పించే ముందు వివరాలు, స్థానిక నియమాలు, గడువు న్యాయ సహాయంతో తనిఖీ చేయండి.",
            )}
          </p>
          <textarea
            className="draft"
            aria-label={t("Edit application","దరఖాస్తు సవరించు")}
            value={draft}
            onChange={(e) => edit(e.target.value || " ")}
          />
          <div className="printText">{draft}</div>
          <div className="flex gap-3 flex-wrap">
            <button
              className="btn"
              disabled={!draft.trim()}
              onClick={() =>
                unicode
                  ? window.print()
                  : pdf(draft).catch(() =>
                      note(t("Download unavailable. Use Print.","ప్రింట్ ఎంపిక వాడండి.")),
                    )
              }
            >
              <Download />
              {unicode
                ? t("Print / Save as PDF", "ముద్రించండి / PDFగా సేవ్ చేయండి")
                : t("Download PDF", "PDF డౌన్‌లోడ్")}
            </button>
            <button className="chip" onClick={() => window.print()}>
              {t("Print", "ముద్రించండి")}{" "}
            </button>
            <button
              className="chip"
              onClick={() =>
                navigator.clipboard.writeText(draft).then(
                  () => note(t("Copied", "కాపీ అయింది")),
                  () => note(t("Select and copy the draft manually.","ముసాయిదా ఎంచుకొని కాపీ చేయండి.")),
                )
              }
            >
              {t("Copy", "కాపీ")}{" "}
            </button>
          </div>
        </>
      ) : (
        <>
          <small>
            {f.title} · {step + 1} / 5
          </small>
          <progress
            aria-label={f.title} className="w-full accent-emerald-700"
            value={step + 1}
            max={5}
          />
          <label htmlFor="guided">{questions[step]}</label>
          <textarea
            id="guided" maxLength={3000}
            className="border rounded-xl p-4"
            rows={4}
            value={answers[step] || ""}
            disabled={listening}
            onChange={(e) => update(e.target.value)}
          />
          <small>
            {t(
              "Tap Dictate, speak, then tap Stop. Audio is transcribed locally. Review the text before continuing.",
              "మాట్లాడండి నొక్కి మాట్లాడిన తర్వాత ఆపండి నొక్కండి. ఆడియో ఈ పరికరంలోనే వచనంగా మారుతుంది.",
            )}
          </small>
          <div className="flex gap-3 flex-wrap">
            {step > 0 && (
              <button
                className="chip"
                disabled={listening}
                onClick={() => go(step - 1)}
              >
                {t("Back", "వెనుకకు")}{" "}
              </button>
            )}
            <button
              className="btn outline"
              disabled={processing}
              onClick={voice}
            >
              <Mic />
              {voiceLabel}
            </button>
            <button
              className="btn"
              disabled={listening || !answers[step]?.trim()}
              onClick={next}
            >
              {step === 4
                ? t("Review draft", "ముసాయిదా పరిశీలించండి")
                : t("Continue", "కొనసాగించండి")}
            </button>
          </div>
        </>
      )}
      {!draft && !listening && (
        <label className="cursor-pointer underline justify-self-start">
          {t("Use audio file instead", "ఆడియో ఫైల్ ఎంచుకోండి")}
          <input
            className="sr-only"
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) upload(file);
            }}
          />
        </label>
      )}
      <small role="status">{voiceStatus || status}</small>
      <button
        className="justify-self-start underline"
        disabled={listening}
        onClick={() => {
          choose(-1);
          set([]);
          go(0);
          edit("");
          note("");
        }}
      >
        {t("Clear and start over", "చెరిపి మళ్లీ ప్రారంభించండి")}
      </button>
    </>
  );
}

export function Verified({speak}:{speak:(text:string)=>void}) {
  const { t,locale } = useLang();
  const [q, set] = useState(""),
    [reply, show] = useState(""),
    [busy, wait] = useState(false);
  return (
    <>
      <p>
        {t(
          "Ask for an English statutory rule. This search checks the wording against local PDF copies, not the outcome of a case.",
          "చట్టం గురించి ఆంగ్లంలో అడగండి. స్థానిక PDFతో పాఠం తనిఖీ చేస్తాం. కేసు ఫలితాన్ని అంచనా వేయలేం.",
        )}
      </p>
      <textarea
        aria-label={t("Legal question","చట్టపరమైన ప్రశ్న")}
        placeholder={t("Legal question","చట్టపరమైన ప్రశ్న")}
        className="p-4 border rounded-xl"
        rows={3}
        maxLength={3000} value={q}
        onChange={(e) => set(e.target.value)}
      />
      <button
        className="btn"
        disabled={busy || !q.trim()}
        onClick={async () => {
          wait(true);
          show("");
          try {
            const result=await api<{reply:string;route:string}>("chat",{message:q,language:"verified",save:false});
            const text=result.reply;
            const intro=t("Check this original text with legal aid. It does not predict a result.","మూల పాఠాన్ని న్యాయ సహాయంతో తనిఖీ చేయండి. ఫలితాన్ని అంచనా వేయలేం.");
            const fallback=t("I could not verify this. Please contact district legal aid.","ధృవీకరించలేకపోయాను. జిల్లా న్యాయ సేవా సంస్థను సంప్రదించండి.");
            const sections=text.split("\n\n");
            const localized=result.route==="verified" ?
              [intro,sections[0].split("\n").slice(1).join("\n"),sections.at(-1)?.split("\n").slice(1).join("\n")].join("\n\n")
              : result.route==="safety"?text:fallback;
            show(locale==="en"?text:localized);
            if(localStorage.getItem("nyaya.read")==="1") speak(result.route==="verified"?intro:localized);
          } catch {
            show(
              t("Verification unavailable. Contact district legal aid.","ధృవీకరణ అందుబాటులో లేదు. జిల్లా న్యాయ సహాయం పొందండి."),
            );
          } finally {
            wait(false);
          }
        }}
      >
        {busy
          ? t("Checking PDF…", "PDF తనిఖీ చేస్తున్నాం…")
          : t("Check source", "మూలం చూడండి")}
      </button>
      <article aria-live="polite" className="whitespace-pre-wrap leading-7">
        {reply.split("\n").map((s, i) =>
          s.startsWith("https://") ? (
            <a
              className="underline"
              key={i}
              href={s}
              target="_blank"
              rel="noreferrer"
            >
              {t("Open official PDF", "అధికారిక PDF తెరవండి")}
            </a>
          ) : (
            <span key={i}>{s + "\n"}</span>
          ),
        )}
      </article>
    </>
  );
}
