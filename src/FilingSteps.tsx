import { useState } from "react";
import { MapPin, ExternalLink, Phone } from "lucide-react";
import { useLang } from "./main";

export type Filing = { flow: number; district: string };
const apslsa = "https://apslsa.ap.nic.in/mandal_committies.html";
const commissions = "https://chdconsumercourt.gov.in/districtlist.aspx";
const aid = "https://nalsa.gov.in/";
const filing = "https://e-jagriti.gov.in/";
const help = "https://consumerhelpline.gov.in/";
const labour = "https://samadhan.labour.gov.in/";
const external = { target: "_blank", rel: "noopener noreferrer" };

type Office = [name: string, address: string, phone: string, source: string];
const local: Office[][] = [
  [
    [
      "City Police Commissioner’s Office (enquiries)",
      "Police Barracks, Suryabagh, Visakhapatnam 530001",
      "0891-2562709",
      "https://visakhapatnam.ap.gov.in/public-utility/visakhapatnam-city-police/",
    ],
  ],
  [
    [
      "Joint Commissioner of Labour",
      "Visakhapatnam",
      "9492255500",
      "https://visakhapatnam.ap.gov.in/who-is-who/",
    ],
  ],
  [
    [
      "District Consumer Commission I",
      "29-45-2, 1st and 2nd floors, Old SBI Colony, opposite District Court, Visakhapatnam 530001",
      "0891-2746026",
      commissions,
    ],
    [
      "District Consumer Commission II",
      "29-45-2/3, 3rd floor, Old SBI Colony, opposite District Court, Visakhapatnam 530001",
      "0891-2734128",
      commissions,
    ],
  ],
  [],
  [],
];
const legalAid: Office = [
  "District Legal Services Authority",
  "Nyaya Seva Sadan, District Court Buildings, Visakhapatnam",
  "0891-2575046",
  apslsa,
];
const mapTerms = [
  "Superintendent of Police office",
  "District Labour Office",
  "District Consumer Disputes Redressal Commission",
  "One Stop Centre Sakhi",
  "District Legal Services Authority",
];
function mapUrl(place: string) {
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(place + ", India")
  );
}

export function FilingSteps({ flow, district }: Filing) {
  const { t } = useLang();
  const [area, change] = useState(district);
  const location = area.trim();
  const vizag =
    /\b(vizag|visakhapatnam|vishakhapatnam|visakhapatnam district|vishakapatnam)\b|విశాఖపట్నం|వైజాగ్/i.test(
      location,
    );
  const offices = vizag
    ? [...local[flow], ...([3, 4].includes(flow) ? [legalAid] : [])]
    : [];
  const guides = [
    {
      title: t("FIR refusal", "ఎఫ్‌ఐఆర్ నమోదు నిరాకరణ"),
      prepare: t(
        "Check the incident date, police station, refusal and contact details. Sign the account and keep a copy.",
        "ఘటన తేదీ, పోలీస్ స్టేషన్, నిరాకరణ, సంప్రదింపు వివరాలు తనిఖీ చేయండి. సంతకం చేసి ప్రతిని ఉంచుకోండి.",
      ),
      submit: t(
        "Confirm the correct Superintendent of Police and postal address for the station. Send the signed account by post. A city police enquiry office can help identify the recipient.",
        "ఆ స్టేషన్‌కు సంబంధించిన జిల్లా పోలీసు సూపరింటెండెంట్ చిరునామా నిర్ధారించుకుని సంతకం చేసిన ప్రతిని పోస్టులో పంపండి. చిరునామా కోసం నగర పోలీసు కార్యాలయాన్ని అడగండి.",
      ),
      track: t(
        "Keep the postal receipt and delivery record. If there is no action, ask legal aid about approaching the Magistrate.",
        "పోస్టు రసీదు, డెలివరీ వివరాలు దాచుకోండి. చర్య లేకపోతే మేజిస్ట్రేట్‌ను సంప్రదించే విధానం గురించి న్యాయ సహాయం పొందండి.",
      ),
      links: [
        [
          t("BNSS section 173", "బీఎన్‌ఎస్‌ఎస్ సెక్షన్ 173"),
          "https://www.indiacode.nic.in/bitstream/123456789/21544/1/the_bharatiya_nagarik_suraksha_sanhita%2C_2023.pdf#page=67",
        ],
      ],
    },
    {
      title: t("Unpaid wages", "వేతన బకాయిలు"),
      prepare: t(
        "List work dates, agreed wages, amount received and balance due. Gather available payslips, attendance records or messages.",
        "పని చేసిన తేదీలు, వేతనం, అందిన మొత్తం, బకాయి రాయండి. జీతం చీటీలు, హాజరు వివరాలు లేదా సందేశాలు సేకరించండి.",
      ),
      submit: t(
        "Ask the labour office covering your workplace which authority and form apply. Submit the claim there or use SAMADHAN if your claim qualifies.",
        "మీ పని ప్రాంతంలోని కార్మిక శాఖను సంప్రదించి సరైన అధికారి, ఫారం తెలుసుకోండి. అక్కడ దరఖాస్తు చేయండి లేదా అర్హత ఉంటే SAMADHAN వాడండి.",
      ),
      track: t(
        "Request an acknowledgement and keep the claim number for follow-up.",
        "రసీదు తీసుకుని దరఖాస్తు సంఖ్యను భద్రపరచండి.",
      ),
      links: [["SAMADHAN", labour]],
    },
    {
      title: t("Consumer complaint", "వినియోగదారుల ఫిర్యాదు"),
      prepare: t(
        "Confirm the seller’s address, date, price paid and remedy. Gather available bills, payment records, photos and messages.",
        "విక్రేత చిరునామా, తేదీ, ధర, కోరే పరిష్కారం నిర్ధారించండి. అందుబాటులో ఉన్న బిల్లులు, చెల్లింపు వివరాలు, ఫొటోలు, సందేశాలు సేకరించండి.",
      ),
      submit: t(
        "For help resolving the dispute, call 1915 or use the National Consumer Helpline. For a formal case, confirm the correct commission and file there or choose File New Case → Consumer Complaint on e-Jagriti.",
        "పరిష్కారం కోసం 1915కు కాల్ చేయండి లేదా జాతీయ వినియోగదారుల హెల్ప్‌లైన్ వాడండి. కేసు కోసం సరైన కమిషన్‌ను నిర్ధారించి అక్కడ లేదా e-Jagritiలో File New Case → Consumer Complaint ద్వారా దాఖలు చేయండి.",
      ),
      track: t(
        "Check the required forms, affidavit, attachments and fees. Save the acknowledgement and track the case number. A helpline grievance is separate from a commission case.",
        "ఫారాలు, అఫిడవిట్, జతపత్రాలు, రుసుము తనిఖీ చేయండి. రసీదు, కేసు సంఖ్య దాచుకోండి. హెల్ప్‌లైన్ ఫిర్యాదు వేరు, కమిషన్ కేసు వేరు.",
      ),
      links: [
        ["e-Jagriti", filing],
        [
          t("Filing guide", "దాఖలు విధానం"),
          filing + "static/media/CC_Filing.34e0fc5dd03b1d864cab.pdf",
        ],
        [t("Consumer helpline", "వినియోగదారుల హెల్ప్‌లైన్"), help],
        ["1915", "tel:1915"],
      ],
    },
    {
      title: t("Protection and safe support", "రక్షణ, సురక్షిత సహాయం"),
      prepare: t(
        "If in immediate danger, call 112 if safe. Use a private device. Do not risk your safety collecting documents.",
        "వెంటనే ప్రమాదం ఉంటే సురక్షితంగా 112కు కాల్ చేయండి. వ్యక్తిగత పరికరం వాడండి. పత్రాల కోసం ప్రమాదంలో పడకండి.",
      ),
      submit: t(
        "Ask a Protection Officer or legal aid lawyer to help prepare the application for the appropriate Magistrate. Share only safe contact details.",
        "సరైన మేజిస్ట్రేట్‌కు దరఖాస్తు చేసేందుకు రక్షణ అధికారి లేదా న్యాయ సహాయ న్యాయవాదిని సంప్రదించండి. సురక్షితమైన సంప్రదింపు వివరాలే ఇవ్వండి.",
      ),
      track: t(
        "Agree on a safe way to receive updates. Store copies only where they cannot put you at risk.",
        "సమాచారం అందుకునే సురక్షితమైన మార్గం నిర్ణయించండి. ప్రమాదం లేకపోతేనే ప్రతులు దాచుకోండి.",
      ),
      links: [
        ["112", "tel:112"],
        ...(vizag
          ? [
              ["181", "tel:181"],
              [
                t("District helplines", "జిల్లా సహాయ నంబర్లు"),
                "https://visakhapatnam.ap.gov.in/helpline/",
              ],
            ]
          : []),
      ],
    },
    {
      title: t("Tenant legal aid", "అద్దెదారులకు న్యాయ సహాయం"),
      prepare: t(
        "Gather your lease, rent receipts, notices and court papers if available. Note the dates of any lockout or hearing.",
        "అద్దె ఒప్పందం, రసీదులు, నోటీసులు, కోర్టు పత్రాలు అందుబాటులో ఉంటే తీసుకోండి. తాళం వేసిన తేదీ, విచారణ తేదీ నమోదు చేయండి.",
      ),
      submit: t(
        "Take your request to the District Legal Services Authority front office. Ask about eligibility and urgent deadlines. This is a legal aid request, not a court filing.",
        "జిల్లా న్యాయ సేవల సంస్థ కార్యాలయంలో అభ్యర్థన ఇవ్వండి. అర్హత, గడువుల గురించి అడగండి. ఇది న్యాయ సహాయ అభ్యర్థన మాత్రమే.",
      ),
      track: t(
        "Keep the reference number and confirm the next appointment. Do not ignore any court date.",
        "అభ్యర్థన సంఖ్య, తదుపరి సమావేశం తేదీ దాచుకోండి. కోర్టు తేదీ మర్చిపోకండి.",
      ),
      links: [],
    },
  ];
  const info = guides[flow];
  if (!info) return null;
  return (
    <section
      className="filing"
      aria-label={t("Where to submit", "ఎక్కడ సమర్పించాలి")}
    >
      <h3>
        {t("Where to submit", "ఎక్కడ సమర్పించాలి")} · {info.title}
      </h3>
      <p>
        {t(
          "Your draft has not been submitted. Check local forms and deadlines before filing.",
          "మీ ముసాయిదా ఇంకా దాఖలు కాలేదు. స్థానిక ఫారాలు, గడువులు తనిఖీ చేయండి.",
        )}
      </p>
      <ol>
        {[info.prepare, info.submit, info.track].map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        {[
          ...info.links,
          [t("Legal aid", "న్యాయ సహాయం"), aid],
          ["15100", "tel:15100"],
        ].map(([label, url]) => (
          <a key={url} href={url} {...(url.startsWith("tel:") ? {} : external)}>
            {url.startsWith("tel:") ? (
              <Phone size={15} />
            ) : (
              <ExternalLink size={15} />
            )}
            {label}
          </a>
        ))}
      </div>
      <hr />
      <label>
        <MapPin size={18} />
        {t(
          "Find offices by district or city",
          "జిల్లా లేదా నగరం ఆధారంగా కార్యాలయాలు వెతకండి",
        )}
        <input
          maxLength={90}
          value={area}
          onChange={(e) => change(e.target.value)}
          placeholder={t("City, state", "నగరం, రాష్ట్రం")}
        />
      </label>
      <small>
        {t(
          "Use only a city or district. Changing this search does not edit the draft. Maps opens externally and may save your search.",
          "నగరం లేదా జిల్లా మాత్రమే ఇవ్వండి. ఈ శోధన ముసాయిదాను మార్చదు. మ్యాప్స్‌లో శోధన చరిత్ర ఉండవచ్చు.",
        )}
      </small>
      {location && (
        <>
          {offices.map(([name, address, phone, url]) => (
            <div key={phone} className="filing-office">
              <strong>{name}</strong>
              <p>{address}</p>
              <div className="flex flex-wrap gap-3">
                <a href={"tel:" + phone.replace("-", "")}>
                  <Phone size={15} />
                  {phone}
                </a>
                <a {...external} href={url}>
                  {t("Official directory", "అధికారిక జాబితా")} ↗
                </a>
                <a
                  {...external}
                  href={mapUrl(
                    name.replace(" (enquiries)", "") + ", " + address,
                  )}
                >
                  {t("View on map", "మ్యాప్‌లో చూడండి")} ↗
                </a>
              </div>
            </div>
          ))}
          {!offices.length && (
            <p>
              {t(
                "No local listing here. Use the map to look for an office, or call 15100 for legal aid.",
                "ఇక్కడ స్థానిక చిరునామా లేదు. మ్యాప్‌లో వెతకండి లేదా న్యాయ సహాయం కోసం 15100కు కాల్ చేయండి.",
              )}
            </p>
          )}
          <a {...external} href={mapUrl(mapTerms[flow] + ", " + location)}>
            <MapPin size={17} />
            {t("Search this area on Google Maps", "ఈ ప్రాంతంలో మ్యాప్స్‌లో వెతకండి")} ↗
          </a>
          <small>
            {t(
              "Call before visiting to confirm the address, opening hours and jurisdiction. Map results can be inaccurate.",
              "వెళ్లే ముందు ఫోన్ చేసి చిరునామా, పని వేళలు, అధికార పరిధి నిర్ధారించండి. మ్యాప్‌లో తప్పులు ఉండవచ్చు.",
            )}
          </small>
        </>
      )}
    </section>
  );
}
