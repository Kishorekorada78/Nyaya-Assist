import { useState, useRef, useEffect } from "react";
import { useLang } from "./main";
import { PlaceSuggestions } from "./PlaceSuggestions";
import { useVoice } from "./useVoice";
import { teluguFlows } from "./teluguFlows";
import { Mic, Download, ArrowRight } from "lucide-react";
import { FilingSteps, type Filing } from "./FilingSteps";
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
      "Purchase • Give the seller, item, purchase date, amount paid and bill number if available.",
      "Complaint • Describe the defect and the seller’s response. Choose a remedy below.",
    ],
    request: "I request that the Commission consider my complaint.",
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
  filing,
  setFiling,
  initial = -1,
  draft,
  edit,
}: {
  filing: Filing | null;
  setFiling: (value: Filing | null) => void;
  initial?: number;
  draft: string;
  edit: (value: string) => void;
}) {
  const [id, choose] = useState(initial),
    [step, go] = useState(0),
    [answers, set] = useState<string[]>([]),
    [status, note] = useState("");
  const [remedy, selectRemedy] = useState(0),
    [busy, working] = useState(""),
    [proposal, suggest] = useState(""),
    [original, remember] = useState(""),
    [date, setDate] = useState(""),
    [target, setTarget] = useState<"en" | "te" | null>(null);
  const [structured, setStructured] = useState(false);
  const [purchase, details] = useState({
    seller: "",
    item: "",
    paid: "",
    when: "",
    defect: "",
    reply: "",
  });
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const { te, t } = useLang();
  const choices = te
    ? flows.map((flow, i) => ({ ...flow, ...teluguFlows[i] }))
    : flows;
  const f = choices[id];
  const {
    voice,
    listening,
    processing,
    voiceLabel,
    voiceStatus,
    upload,
    language,
    setSpokenLanguage,
    partial,
    level,
  } = useVoice(
    te ? "te-IN" : "en-IN",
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
  const teluguSpeech = language === "te";
  const questionText = (en: string, tel: string) => (teluguSpeech ? tel : en);
  const draftLanguage = target ?? (teluguSpeech || te ? "te" : "en");
  const confirmedTelugu =
    answers.slice(1, 4).length === 3 &&
    answers
      .slice(1, 4)
      .every(
        (value, i) =>
          /[ఀ-౿]/.test(value) ||
          (i === 2 && /^(none|nil|no|n\/a|levu)[.!]?$/i.test(value.trim())),
      );
  const loop = /([ఀ-౿]{1,12})\1{4,}/u.test(
    (answers[step] || "").replace(/\s/g, ""),
  );
  const questions = [
    questionText(
      "District • Which district and state should receive this application?",
      "జిల్లా • దరఖాస్తు ఏ జిల్లా, రాష్ట్రానికి పంపాలి?",
    ),
    ...((teluguSpeech ? teluguFlows[id] : flows[id])?.ask || []),
    questionText(
      "Evidence • Which documents or witnesses can you safely identify? Say none if unavailable.",
      "ఆధారాలు • సురక్షితంగా చెప్పగల పత్రాలు లేదా సాక్షుల వివరాలు ఏమిటి? లేకుంటే లేవని రాయండి.",
    ),
    questionText(
      "Applicant • What name and safe contact should appear? Use placeholders if needed.",
      "దరఖాస్తుదారు • పేరు, సురక్షితంగా సంప్రదించే వివరాలు ఏమిటి? అవసరమైతే తరువాత పూరించండి.",
    ),
  ];
  // Two unexplained numbers could be prices, quantities or identifiers.
  // Never let a model decide which one the customer paid.
  const purchaseNumbers =
    (answers[1] || "")
      .replace(/\b\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}\b/g, "")
      .replace(
        /(?:bill|order|invoice|receipt)\s*(?:no\.?|number|id)?\s*[#:]?\s*[\w-]+/gi,
        "",
      )
      .match(/[0-9౦-౯]+(?:[,.][0-9౦-౯]+)*/g) || [];
  const clarify = id === 2 && step === 1 && purchaseNumbers.length > 1;
  const remedies = [
    ["[Specify the remedy before filing]", "[కోరే పరిష్కారాన్ని నమోదు చేయండి]"],
    [
      "I request a refund of the amount paid.",
      "నేను చెల్లించిన మొత్తాన్ని తిరిగి ఇప్పించాలని కోరుతున్నాను.",
    ],
    [
      "I request a replacement free from defects.",
      "లోపాలు లేని వస్తువుతో మార్చి ఇవ్వాలని కోరుతున్నాను.",
    ],
    [
      "I request that the defect be repaired.",
      "వస్తువులోని లోపాన్ని సరిచేయించాలని కోరుతున్నాను.",
    ],
  ];
  const defects = [
    ["The item has holes.", "వస్తువులో రంధ్రాలు ఉన్నాయి."],
    ["The item is torn.", "వస్తువు చిరిగిపోయింది."],
    ["The item arrived damaged.", "వస్తువు దెబ్బతిన్న స్థితిలో అందింది."],
    ["The item does not work.", "వస్తువు పనిచేయడం లేదు."],
    [
      "I received a different item.",
      "నేను ఆర్డర్ చేసిన వస్తువుకు బదులు మరో వస్తువు అందింది.",
    ],
  ];
  const replies = [
    [
      "The seller declined responsibility after the sale.",
      "అమ్మకం తర్వాత తమకు బాధ్యత లేదని విక్రేత తెలిపారు.",
    ],
    ["The seller refused a refund.", "డబ్బు తిరిగి ఇవ్వడానికి విక్రేత నిరాకరించారు."],
    ["The seller has not responded.", "విక్రేత ఇంకా స్పందించలేదు."],
    ["I have not yet contacted the seller.", "నేను ఇంకా విక్రేతను సంప్రదించలేదు."],
    [
      "I have not included the seller’s response.",
      "విక్రేత స్పందన వివరాలను ఇక్కడ చేర్చలేదు.",
    ],
  ];
  const guidedPurchase = id === 2 && structured;
  const fieldsOnly = guidedPurchase && (step === 1 || step === 2);
  const ready =
    step === 1
      ? purchase.seller.trim() &&
        purchase.item.trim() &&
        purchase.when &&
        /^\d+(?:\.\d{1,2})?$/.test(purchase.paid) &&
        Number(purchase.paid) > 0
      : purchase.defect !== "" && purchase.reply !== "";
  function purchaseFacts(isTe: boolean) {
    const { seller, item, when, paid, defect, reply } = purchase;
    const day = when.split("-").reverse().join("/");
    const cloth = /^(cloth|fabric|వస్త్రం|బట్ట)$/i.test(item.trim());
    const product = cloth ? (isTe ? "వస్త్రం" : "cloth") : item;
    const index = isTe ? 1 : 0;
    const issue =
      cloth && defect === "0"
        ? isTe
          ? "నేను కొనుగోలు చేసిన వస్త్రంలో రంధ్రాలు ఉన్నాయి."
          : "I found holes in the cloth."
        : defects[Number(defect)][index];
    return [
      isTe
        ? day +
          "న నేను " +
          seller +
          " వద్ద " +
          paid +
          " రూపాయలు చెల్లించి " +
          product +
          " కొనుగోలు చేశాను."
        : "On " +
          day +
          ", I purchased " +
          product +
          " from " +
          seller +
          " for Rs. " +
          paid +
          ".",
      issue + " " + replies[Number(reply)][index],
      /^(none|no|nil|n\/a|levu|లేవు|లేదు)[.!]?$/i.test(answers[3]?.trim())
        ? isTe
          ? "ప్రస్తుతం నా వద్ద ఆధారాలు లేవు."
          : "I have no evidence available at present."
        : answers[3],
    ];
  }
  function compose(isTe: boolean, facts: string[], today: string) {
    const pick = (en: string, tel: string) => (isTe ? tel : en);
    const flow = isTe ? teluguFlows[id] : flows[id];
    const labels = flow.ask.map((q) => q.split(" •")[0]);
    const subject =
      id === 2
        ? pick("Consumer complaint about a purchase", "కొనుగోలుకు సంబంధించిన ఫిర్యాదు")
        : id === 0
          ? pick(
              "Request for action following refusal to register an FIR",
              "ఎఫ్‌ఐఆర్ నమోదు చేయకపోవడంపై చర్య కోరుతూ",
            )
          : flow.title;
    return [
      pick("To: ", "కు: ") + flow.to + ", " + answers[0],
      pick("Date: ", "తేదీ: ") + today,
      pick("Subject: ", "విషయం: ") + subject,
      pick("Applicant: ", "దరఖాస్తుదారు: ") + answers[4],
      "1. " + labels[0] + ": " + facts[0],
      "2. " + labels[1] + ": " + facts[1],
      pick("3. Evidence: ", "3. ఆధారాలు: ") + facts[2],
      pick("4. Relief requested: ", "4. కోరే పరిష్కారం: ") +
        (id === 2 ? remedies[remedy][isTe ? 1 : 0] : flow.request),
      pick("Legal basis for review: ", "పరిశీలించాల్సిన చట్టం: ") + flows[id].law,
      pick("Signature: __________________", "సంతకం: __________________"),
    ].join("\n\n");
  }
  function cancel() {
    pending.current?.abort();
    pending.current = null;
    working("");
    suggest("");
    note("");
  }
  async function refine(language: "en" | "te", today = date) {
    cancel();
    if (guidedPurchase) {
      suggest(
        compose(language === "te", purchaseFacts(language === "te"), today),
      );
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    working(language);
    try {
      const { facts } = await api<{ facts: string[] }>(
        "draft/refine",
        { language, facts: answers.slice(1, 4) },
        "POST",
        controller.signal,
      );
      if (!controller.signal.aborted)
        suggest(compose(language === "te", facts, today));
    } catch (error) {
      if (
        !controller.signal.aborted &&
        error instanceof Error &&
        error.message.includes("busy")
      ) {
        note(
          t(
            "The local model is busy. Try again shortly.",
            "స్థానిక AI ప్రస్తుతం వాడుకలో ఉంది. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",
          ),
        );
      } else if (!controller.signal.aborted)
        note(
          id !== 2
            ? t(
                "Your draft is unchanged. Retry with shorter sentences or edit manually.",
                "ముసాయిదా మారలేదు. చిన్న వాక్యాలతో ప్రయత్నించండి లేదా స్వయంగా సవరించండి.",
              )
            : t(
                "Your draft is unchanged. Retry with shorter sentences, edit manually or use simple fields for defective goods.",
                "ముసాయిదా మారలేదు. మొత్తాలు తనిఖీ చేసి చిన్న వాక్యాలతో మళ్లీ ప్రయత్నించండి లేదా స్వయంగా సవరించండి.",
              ),
        );
    } finally {
      if (!controller.signal.aborted) working("");
    }
  }
  function next() {
    note("");
    if (step !== 4) return go(step + 1);
    const today = new Date().toLocaleDateString("en-IN");
    setDate(today);
    const localTe = guidedPurchase
      ? draftLanguage === "te"
      : confirmedTelugu || (draftLanguage === "te" && teluguSpeech);
    const facts = guidedPurchase ? purchaseFacts(localTe) : answers.slice(1, 4);
    if (
      localTe &&
      /^(none|nil|no|n\/a|levu|లేదు|లేవు)[.!]?$/i.test(facts[2].trim())
    )
      facts[2] = "ప్రస్తుతం నా వద్ద ఆధారాలు లేవు.";
    const source = compose(localTe, facts, today);
    setFiling({ flow: id, district: answers[0] });
    remember(source);
    edit(source);
    if (!guidedPurchase && !(draftLanguage === "te" && confirmedTelugu))
      void refine(draftLanguage, today);
  }
  const narrative = answers.slice(1, 4).join(" ");
  const checkCategory =
    id === 0 &&
    original &&
    /shirt|cloth|seller|refund|defective|shopkeeper|చొక్కా|వస్త్రం|విక్రేత|బట్ట/i.test(
      narrative,
    ) &&
    !/police|station|\bfir\b|theft|stolen|పోలీస|స్టేషన్|దొంగతనం/i.test(narrative);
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
          {checkCategory && (
            <div className="category-check" role="alert">
              <strong>
                {t(
                  "Did the police refuse to register an FIR?",
                  "పోలీసులు ఎఫ్‌ఐఆర్ నమోదు చేయడానికి నిరాకరించారా?",
                )}
              </strong>
              <p>
                {t(
                  "You selected FIR refusal. If this is only about a faulty purchase, switch to a consumer complaint before downloading. Check the purchase details and seller’s response again.",
                  "మీరు ఎఫ్‌ఐఆర్ నిరాకరణను ఎంచుకున్నారు. ఇది కొనుగోలు సమస్య మాత్రమే అయితే డౌన్‌లోడ్ చేసే ముందు వినియోగదారుల ఫిర్యాదుకు మారి వివరాలు తనిఖీ చేయండి.",
                )}
              </p>
              <button
                className="chip"
                onClick={() => {
                  if (
                    draft !== original &&
                    !window.confirm(
                      t(
                        "Replace the edited draft and reuse your original answers?",
                        "మార్పులు తొలగించి అసలు జవాబులతో కొనసాగాలా?",
                      ),
                    )
                  )
                    return;
                  cancel();
                  choose(2);
                  go(1);
                  remember("");
                  edit("");
                  setFiling(null);
                }}
              >
                {t("Switch to consumer complaint", "వినియోగదారుల ఫిర్యాదుకు మారండి")}
              </button>
            </div>
          )}
          <p>
            {f?.next}{" "}
            {t(
              "Check facts, local rules and deadlines with legal aid before submission.",
              "సమర్పించే ముందు వివరాలు, స్థానిక నియమాలు, గడువు న్యాయ సహాయంతో తనిఖీ చేయండి.",
            )}
          </p>
          {original && f && (
            <>
              <div className="flex gap-2 flex-wrap">
                <button
                  className="chip"
                  disabled={!!busy}
                  onClick={() => refine("en")}
                >
                  {guidedPurchase
                    ? "English version"
                    : confirmedTelugu
                      ? "Translate to English"
                      : "Polish English"}
                </button>
                <button
                  className="chip"
                  disabled={!!busy}
                  onClick={() => refine("te")}
                >
                  {confirmedTelugu && !guidedPurchase
                    ? "Polish Telugu · తెలుగు సవరించండి"
                    : "Translate to Telugu · తెలుగులోకి మార్చండి"}
                </button>
                <button
                  className="chip"
                  onClick={() => {
                    if (
                      draft !== original &&
                      !window.confirm(
                        t(
                          "Return to the answers and discard changes to this draft?",
                          "ముసాయిదా మార్పులు తొలగించి జవాబులకు తిరిగి వెళ్లాలా?",
                        ),
                      )
                    )
                      return;
                    cancel();
                    go(1);
                    edit("");
                  }}
                >
                  {t("Correct answers", "జవాబులు సవరించండి")}
                </button>
              </div>
              {draft !== original && (
                <button
                  className="chip"
                  onClick={() => {
                    cancel();
                    suggest(original);
                  }}
                >
                  {t("Compare original draft", "అసలు ముసాయిదాతో పోల్చండి")}
                </button>
              )}
              {draft !== original && (
                <details>
                  <summary>
                    {t("View original answers", "అసలు జవాబులు చూడండి")}
                  </summary>
                  <p className="whitespace-pre-wrap">{original}</p>
                </details>
              )}
              {id === 2 && (
                <strong>
                  {t(
                    "Confirm the purchase date, actual price paid and remedy before signing. If two prices appear, explain each one.",
                    "సంతకం చేసే ముందు కొనుగోలు తేదీ, చెల్లించిన ధర, కోరే పరిష్కారం తనిఖీ చేయండి. రెండు ధరలు ఉంటే ఒక్కొక్కటి దేనికో వివరించండి.",
                  )}
                </strong>
              )}
              <small>
                {guidedPurchase
                  ? t(
                      "Both versions use your confirmed details. Names and free-text evidence stay as entered. Review before replacing your edits.",
                      "మీరు నిర్ధారించిన వివరాలతో రెండు భాషల్లో ముసాయిదా తయారవుతుంది. పేర్లు, ఆధారాలు మీరు రాసినట్లే ఉంటాయి.",
                    )
                  : t(
                      "Local AI uses your guided answers, not edits below. Compare names, dates, amounts and meaning before replacing your draft.",
                      "స్థానిక AI మీ జవాబులనే ఉపయోగిస్తుంది. కింద చేసిన మార్పులు తీసుకోదు. పేరు, తేదీ, మొత్తం, అర్థం సరిచూసిన తర్వాతే మార్చండి.",
                    )}
              </small>
              {busy && (
                <p role="status">
                  {busy === "te"
                    ? "తెలుగులో ముసాయిదా సిద్ధమవుతోంది…"
                    : "Preparing an English suggestion locally…"}{" "}
                  <button className="underline" onClick={cancel}>
                    {t("Cancel", "రద్దు")}
                  </button>
                </p>
              )}
              {!busy && status && <strong>{status}</strong>}
              {proposal && (
                <div className="flex gap-3 flex-wrap">
                  <button
                    className="btn"
                    onClick={() => {
                      edit(proposal);
                      cancel();
                    }}
                  >
                    {t("Use suggestion", "సూచించిన ముసాయిదాను వాడండి")}
                  </button>
                  <button className="chip" onClick={cancel}>
                    {t("Keep current draft", "ప్రస్తుత ముసాయిదానే ఉంచండి")}
                  </button>
                </div>
              )}
            </>
          )}
          <div className={proposal ? "grid md:grid-cols-2 gap-4" : ""}>
            {proposal && (
              <label>
                {t("Suggested draft for review", "పరిశీలించాల్సిన ముసాయిదా")}
                <textarea
                  className="draft"
                  value={proposal}
                  readOnly
                  aria-label="AI suggestion"
                />
              </label>
            )}
            <label>
              {t("Current draft for download", "డౌన్‌లోడ్ చేయబోయే ముసాయిదా")}
              <textarea
                className="draft"
                aria-label="Edit application"
                value={draft}
                onChange={(e) => edit(e.target.value || " ")}
              />
            </label>
          </div>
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
                  () => note("Select and copy the draft manually."),
                )
              }
            >
              {t("Copy", "కాపీ")}{" "}
            </button>
          </div>
          {filing && <FilingSteps key={filing.flow} {...filing} />}
        </>
      ) : (
        <>
          <small>
            {f.title} · {step + 1} / 5
          </small>
          <progress
            className="w-full accent-emerald-700"
            value={step + 1}
            max={5}
          />
          {step === 4 && (
            <label>
              {t("Draft language", "ముసాయిదా భాష")}
              <select
                className="border rounded-xl p-2 w-full"
                value={draftLanguage}
                onChange={(e) =>
                  setTarget(e.target.value === "te" ? "te" : "en")
                }
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
              </select>
            </label>
          )}
          {id === 2 && step === 2 && (
            <label>
              {t(
                "What do you want the seller to do?",
                "విక్రేత నుంచి ఏ పరిష్కారం కోరుతున్నారు?",
              )}
              <select
                className="border rounded-xl p-2 w-full"
                value={remedy}
                onChange={(e) => selectRemedy(Number(e.target.value))}
              >
                {[
                  t("Decide later / write my own", "తర్వాత నిర్ణయిస్తాను"),
                  t("Refund", "డబ్బు తిరిగి ఇవ్వాలి"),
                  t("Replacement", "వస్తువు మార్చాలి"),
                  t("Repair", "మరమ్మతు చేయాలి"),
                ].map((v, i) => (
                  <option key={i} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          )}
          {id === 2 && step === 1 && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={structured}
                disabled={listening}
                onChange={(e) => setStructured(e.target.checked)}
              />
              {t(
                "Use simple fields for defective goods (instant English and Telugu)",
                "లోపాలున్న వస్తువుల కోసం సులభమైన ఫారం (తెలుగు, ఇంగ్లీష్)",
              )}
            </label>
          )}
          {fieldsOnly ? (
            step === 1 ? (
              <>
                <p>
                  {t(
                    "Confirm each detail. These fields replace the purchase and complaint text.",
                    "వివరాలను నిర్ధారించండి. కొనుగోలు, ఫిర్యాదు వచనానికి బదులు ఈ వివరాలు వాడతాం.",
                  )}
                </p>
                {(["seller", "item", "when", "paid"] as const).map((key, i) => (
                  <label key={key}>
                    {
                      [
                        t("Seller or shop", "విక్రేత లేదా దుకాణం"),
                        t("Item", "వస్తువు"),
                        t("Purchase date", "కొనుగోలు తేదీ"),
                        t(
                          "Actual amount paid (INR)",
                          "నిజంగా చెల్లించిన మొత్తం (రూపాయల్లో)",
                        ),
                      ][i]
                    }
                    <input
                      className="border rounded-xl p-2 w-full"
                      type={key === "when" ? "date" : "text"}
                      inputMode={key === "paid" ? "decimal" : "text"}
                      value={purchase[key]}
                      onChange={(e) =>
                        details({ ...purchase, [key]: e.target.value })
                      }
                    />
                  </label>
                ))}
              </>
            ) : (
              <>
                {(["defect", "reply"] as const).map((key, i) => (
                  <label key={key}>
                    {i
                      ? t("Seller response", "విక్రేత స్పందన")
                      : t("Problem with the item", "వస్తువులో లోపం")}
                    <select
                      className="border rounded-xl p-2 w-full"
                      value={purchase[key]}
                      onChange={(e) =>
                        details({ ...purchase, [key]: e.target.value })
                      }
                    >
                      <option value="">
                        {t("Select only what happened", "జరిగిన విషయాన్ని ఎంచుకోండి")}
                      </option>
                      {(i ? replies : defects).map((v, n) => (
                        <option key={n} value={n}>
                          {v[te ? 1 : 0]}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                <small>
                  {t(
                    "If no option fits, go back and turn off simple fields to describe the problem yourself.",
                    "మీ సమస్య ఇక్కడ లేకపోతే వెనక్కి వెళ్లి సులభమైన ఫారం ఎంపికను తీసివేయండి.",
                  )}
                </small>
              </>
            )
          ) : (
            <>
              <label className="reply-language">
                <Mic size={16} />
                {t("Speak in", "మాట్లాడే భాష")}
                <select
                  aria-label="Microphone language"
                  value={language}
                  disabled={listening}
                  onChange={(e) => setSpokenLanguage(e.target.value)}
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                </select>
              </label>
              {listening && (
                <progress
                  className="w-full accent-emerald-700"
                  aria-label="Microphone level"
                  max={100}
                  value={level}
                />
              )}
              <label htmlFor="guided">{questions[step]}</label>
              <textarea
                id="guided"
                className="border rounded-xl p-4"
                rows={4}
                value={[answers[step], partial].filter(Boolean).join(" ")}
                disabled={listening}
                onChange={(e) => update(e.target.value)}
              />
              {!listening && (
                <PlaceSuggestions value={answers[step] || ""} change={update} />
              )}
              {loop && (
                <span role="alert">
                  మాటలు సరిగ్గా వినిపించలేదు. దయచేసి మళ్లీ చెప్పండి లేదా సవరించండి. Repeated
                  syllables detected. Clear or correct the answer before
                  continuing.
                </span>
              )}
              {!listening && answers[step] && (teluguSpeech || loop) && (
                <button
                  className="chip justify-self-start"
                  onClick={() => {
                    update("");
                    note("");
                  }}
                >
                  మళ్లీ చెప్పడానికి చెరపండి · Clear answer
                </button>
              )}
              {clarify && (
                <strong role="alert">
                  {t("I found several numbers", "ఒకటి కంటే ఎక్కువ సంఖ్యలు ఉన్నాయి")} (
                  {purchaseNumbers.join(", ")}).{" "}
                  {t(
                    "Which amount did you actually pay? Keep only that amount here. Move other figures with their meaning to the next answer. Use DD/MM/YYYY for the date.",
                    "మీరు నిజంగా ఎంత చెల్లించారు? ఆ మొత్తం మాత్రమే ఇక్కడ రాయండి. మిగతా సంఖ్యల వివరాలు తర్వాతి జవాబులో రాయండి. తేదీని DD/MM/YYYY రూపంలో ఇవ్వండి.",
                  )}
                </strong>
              )}
              <small>
                {t(
                  "Tap Dictate, speak, then tap Stop. Audio is transcribed locally. Review the text before continuing.",
                  "మాట్లాడండి నొక్కి మాట్లాడిన తర్వాత ఆపండి నొక్కండి. ఆడియో ఈ పరికరంలోనే వచనంగా మారుతుంది.",
                )}
              </small>
            </>
          )}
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
            {!fieldsOnly && (
              <button
                className="btn outline"
                disabled={processing}
                onClick={voice}
              >
                <Mic />
                {voiceLabel}
              </button>
            )}
            <button
              className="btn"
              disabled={
                listening ||
                (fieldsOnly
                  ? !ready
                  : loop || clarify || !answers[step]?.trim())
              }
              onClick={next}
            >
              {step === 4
                ? t("Review draft", "ముసాయిదా పరిశీలించండి")
                : t("Continue", "కొనసాగించండి")}
            </button>
          </div>
        </>
      )}
      {!draft && !fieldsOnly && !listening && (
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
      <small role="status">
        {voiceStatus || (original && draft ? "" : status)}
      </small>
      <button
        className="justify-self-start underline"
        disabled={listening}
        onClick={() => {
          cancel();
          remember("");
          selectRemedy(0);
          setTarget(null);
          setStructured(false);
          details({
            seller: "",
            item: "",
            when: "",
            paid: "",
            defect: "",
            reply: "",
          });
          setFiling(null);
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

export function Verified() {
  const { t } = useLang();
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
