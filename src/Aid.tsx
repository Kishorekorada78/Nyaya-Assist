import { useEffect, useState } from "react";
import { MapPin, Phone } from "lucide-react";
import { api } from "./api";
import { useLang } from "./main";
import offices from "./aid.json";
import "./aid.css";

type Point = { latitude: number; longitude: number };
function distance(p: Point, office: (typeof offices)[number]) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((office.lat - p.latitude) * rad) / 2) ** 2 +
    Math.cos(p.latitude * rad) *
      Math.cos(office.lat * rad) *
      Math.sin(((office.lon - p.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
const normalize = (s: string) => s.toLowerCase().replace(/[\s.-]/g, "");

export function Aid() {
  const { t } = useLang();
  const [query, search] = useState("");
  const [position, locate] = useState<Point>();
  const [status, set] = useState("");
  function nearby() {
    const fail = () =>
      set(
        t(
          "Location unavailable. Search by district below.",
          "స్థానం అందుబాటులో లేదు. జిల్లా వెతకండి.",
        ),
      );
    if (!navigator.geolocation) return fail();
    set(t("Finding location…", "స్థానం వెతుకుతోంది…"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        locate(coords);
        search("");
        set("");
      },
      fail,
      { timeout: 10000 },
    );
  }
  const term = normalize(query);
  const matches = offices.filter((o) =>
    [o.district, o.state, o.address, o.office, o.aliases, ...o.referrals].some(
      (v) => normalize(v).includes(term),
    ),
  );
  if (position)
    matches.sort((a, b) => distance(position, a) - distance(position, b));
  return (
    <div className="aid">
      <div className="hotlines">
        {[
          [t("NALSA legal aid", "న్యాయ సహాయం"), "15100"],
          [t("Women", "మహిళలు"), "181"],
          [t("Child", "బాలలు"), "1098"],
          [t("Emergency", "అత్యవసరం"), "112"],
        ].map(([label, num]) => (
          <a key={num} href={"tel:" + num}>
            {label}
            <strong>
              <Phone size={16} />
              {num}
            </strong>
          </a>
        ))}
      </div>
      <h3>{t("District legal services", "జిల్లా న్యాయ సేవలు")}</h3>
      <div className="aid-search">
        <label className="field">
          <MapPin />
          <input
            type="search"
            maxLength={80}
            value={query}
            onChange={(e) => search(e.target.value)}
            aria-label={t("District","జిల్లా")}
            placeholder={t("Search district or city", "జిల్లా లేదా నగరం")}
          />
        </label>
        <button className="btn small" onClick={nearby}>
          {t("Use my location", "నా స్థానం")}
        </button>
      </div>
      <small role="status">
        {status ||
          (position
            ? t(
                "Approximate straight-line distances to office areas. Location stays on this device.",
                "కార్యాలయ ప్రాంతానికి సుమారు దూరం. స్థానం ఈ పరికరంలోనే ఉంటుంది.",
              )
            : t(
                "Location is optional and stays on this device.",
                "స్థానం ఈ పరికరంలోనే ఉంటుంది.",
              ))}
      </small>
      <small>
        {t("Updated 19 Dec 2026 · Sources", "నవీకరణ 19 డిసెం 2026 · ఆధారాలు")}{" "}
        {[
          ["AP", "https://andhrapradesh.nalsa.gov.in/dlsas/"],
          ["Telangana", "https://telangana.nalsa.gov.in/directory/"],
          ["NALSA", "https://nalsa.gov.in/promoting-inclusive-legal-system/"],
          ["181", "https://www.wcd.gov.in/public/women/help"],
          ["1098", "https://www.wcd.gov.in/child/child-helpline"],
          ["112", "https://112.gov.in/"],
        ].map(([name, url]) => (
          <a key={name} href={url} target="_blank" rel="noreferrer">
            {name}{" "}
          </a>
        ))}
      </small>
      {!matches.length && (
        <p>
          {t(
            "No match. Try another spelling or call 15100.",
            "ఫలితం లేదు. 15100కు కాల్ చేయండి.",
          )}
        </p>
      )}
      {matches.map((o, i) => (
        <div className="office" key={o.phone}>
          <small>
            {o.state} · {o.district}{" "}
            {position && (
              <>
                {" "}
                · {!i && !term && t("Nearest", "అతి దగ్గరగా")} ~
                {distance(position, o).toFixed(1)} km
              </>
            )}
          </small>
          <strong>{o.office}</strong>
          <p>{o.address}</p>
          {!!o.referrals.length && (
            <p>
              {t("Referral contact for", "సంప్రదించవలసిన ఇతర జిల్లాలు")}{" "}
              {o.referrals.join(", ")}.{" "}
              {t(
                "Call to confirm jurisdiction before visiting.",
                "వెళ్లే ముందు ఫోన్ చేసి పరిధిని నిర్ధారించండి.",
              )}
            </p>
          )}
          <div>
            <a href={"tel:+91" + o.phone}>
              <Phone size={16} />
              {o.phone}
            </a>{" "}
            <a href={"mailto:" + o.email}>{o.email}</a>
          </div>
        </div>
      ))}
      {["Police station", "District Legal Services Authority"].map((q) => (
        <a
          key={q}
          href={
            "https://www.openstreetmap.org/search?query=" +
            encodeURIComponent(q + " " + query + " India")
          }
          target="_blank"
          rel="noreferrer"
        >
          {t(q,q==="Police station"?"పోలీస్ స్టేషన్":"జిల్లా న్యాయ సేవా సంస్థ")} · OpenStreetMap ↗
        </a>
      ))}
    </div>
  );
}

type Entry = {
  action: string;
  total?: number;
  actor?: number;
  actor_role?: string;
  occurred?: string;
};
export function Activity({ admin }: { admin: boolean }) {
  const {t}=useLang();
  const [rows, set] = useState<Entry[]>([]);
  const [message, note] = useState("Loading…");
  useEffect(() => {
    api<Entry[]>(admin ? "audit" : "activity")
      .then((data) => {
        set(data);
        note(data.length ? "" : "No recent activity.");
      })
      .catch((e) => note(e.message));
  }, [admin]);
  return (
    <>
      <p>
        {admin
          ? t("Latest 50 account and chat actions","చివరి 50 ఖాతా, చాట్ చర్యలు")
          : t("Action counts over the last 24 hours","గత 24 గంటల కార్యకలాపాలు")}
      </p>
      {message && <p role="status">{t(message,message==="Loading…"?"లోడ్ అవుతోంది":"ఇటీవలి కార్యకలాపాలు లేవు")}</p>}
      {rows.map((r, i) => (
        <div className="office" key={i}>
          <strong>{r.action.replaceAll("_", " ")}</strong>
          {r.occurred ? (
            <span>
              {new Date(r.occurred).toLocaleString()} · {r.actor_role} #
              {r.actor}
            </span>
          ) : (
            r.total
          )}
        </div>
      ))}
    </>
  );
}
