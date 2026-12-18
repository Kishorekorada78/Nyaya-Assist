import { useState, useRef, useEffect } from "react";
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
    [status, note] = useState(""),
    [listening, listen] = useState(false);
  const mic = useRef<any>(null);
  useEffect(
    () => () => {
      mic.current?.abort();
      mic.current = null;
    },
    [],
  );
  const f = flows[id];
  function voice() {
    if (listening) {
      mic.current?.stop();
      return;
    }
    const w = window as any,
      Speech = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Speech)
      return note("Voice unavailable. Try Chrome or type your answer.");
    const r = new Speech();
    mic.current = r;
    r.lang = "en-IN";
    r.onresult = (e: any) => {
      if (mic.current === r)
        update(
          [answers[step], e.results[0][0].transcript].filter(Boolean).join(" "),
        );
    };
    r.onerror = () =>
      note("Speech unavailable. Check microphone permissions or type instead.");
    r.onend = () => {
      if (mic.current === r) {
        listen(false);
        mic.current = null;
      }
    };
    try {
      note("");
      listen(true);
      r.start();
    } catch {
      listen(false);
      note("Could not start microphone. Type instead.");
    }
  }
  function update(value: string) {
    const a = [...answers];
    a[step] = value;
    set(a);
  }
  if (!f && !draft)
    return (
      <>
        <p>
          Choose a situation. Answer five questions, then edit and download your
          draft. Nothing is filed.
        </p>
        {flows.map((flow, i) => (
          <button
            key={flow.title}
            className="item flex justify-between items-center text-left"
            onClick={() => choose(i)}
          >
            {flow.title}
            <ArrowRight size={17} />
          </button>
        ))}
        <button className="chip" onClick={() => edit("To,\n\nSubject: ")}>
          Write from scratch
        </button>
      </>
    );
  const questions = [
    "District • Which district and state should receive this application?",
    ...(f?.ask || []),
    "Evidence • Which documents or witnesses can you safely identify? Say none if unavailable.",
    "Applicant • What name and safe contact should appear? Use placeholders if needed.",
  ];
  function next() {
    if (step === 4)
      edit(
        [
          "To: " + f.to + ", " + answers[0],
          "Date: " + new Date().toLocaleDateString("en-IN"),
          "Subject: " + f.title + " — request for assistance",
          f.request,
          ...answers
            .slice(1)
            .map((a, i) => questions[i + 1].split(" •")[0] + ": " + a),
          "Legal basis for review: " + f.law,
          "Signature: __________________",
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
          In immediate danger? Move to safety if possible and call 112. Use a
          private device.
        </strong>
      )}
      {draft ? (
        <>
          <p>
            {f?.next} Check facts, local rules and deadlines with legal aid
            before submission.
          </p>
          <textarea
            className="draft"
            aria-label="Edit application"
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
                      note("Download unavailable. Use Print."),
                    )
              }
            >
              <Download />
              {unicode ? "Print / Save as PDF" : "Download PDF"}
            </button>
            <button className="chip" onClick={() => window.print()}>
              Print
            </button>
            <button
              className="chip"
              onClick={() =>
                navigator.clipboard.writeText(draft).then(
                  () => note("Copied"),
                  () => note("Select and copy the draft manually."),
                )
              }
            >
              Copy
            </button>
          </div>
        </>
      ) : (
        <>
          <small>
            {f.title} · {step + 1} of 5
          </small>
          <progress
            className="w-full accent-emerald-700"
            value={step + 1}
            max={5}
          />
          <label htmlFor="guided">{questions[step]}</label>
          <textarea
            id="guided"
            className="border rounded-xl p-4"
            rows={4}
            value={answers[step] || ""}
            onChange={(e) => update(e.target.value)}
          />
          <small>
            Optional English dictation may send audio to your browser’s speech
            provider. Type for privacy. Review each answer before continuing.
          </small>
          <div className="flex gap-3 flex-wrap">
            {step > 0 && (
              <button
                className="chip"
                disabled={listening}
                onClick={() => go(step - 1)}
              >
                Back
              </button>
            )}
            <button className="btn outline" onClick={voice}>
              <Mic />
              {listening ? "Stop" : "Dictate"}
            </button>
            <button
              className="btn"
              disabled={listening || !answers[step]?.trim()}
              onClick={next}
            >
              {step === 4 ? "Review draft" : "Continue"}
            </button>
          </div>
        </>
      )}
      <small role="status">{status}</small>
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
        Clear and start over
      </button>
    </>
  );
}

export function Verified() {
  const [q, set] = useState(""),
    [reply, show] = useState(""),
    [busy, wait] = useState(false);
  return (
    <>
      <p>
        Ask for an English statutory rule. This search checks the wording
        against local PDF copies, not the outcome of a case.
      </p>
      <textarea
        aria-label="Legal question"
        placeholder="Can police refuse to give a free copy of the FIR?"
        className="p-4 border rounded-xl"
        rows={3}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <button
        className="btn"
        disabled={busy || !q.trim()}
        onClick={async () => {
          wait(true);
          show("");
          try {
            show(
              (
                await api<{ reply: string }>("chat", {
                  message: q,
                  language: "verified",
                  save: false,
                })
              ).reply,
            );
          } catch {
            show(
              "Verification unavailable. Contact your District Legal Services Authority for legal aid.",
            );
          } finally {
            wait(false);
          }
        }}
      >
        {busy ? "Checking PDF…" : "Check source"}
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
              Open official PDF
            </a>
          ) : (
            <span key={i}>{s + "\n"}</span>
          ),
        )}
      </article>
    </>
  );
}
