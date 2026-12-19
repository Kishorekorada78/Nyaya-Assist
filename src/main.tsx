import {Welcome} from "./Welcome";
import translations from "./languages.json";
const table:Record<string,string[]>=translations;
const names:Record<string,string>={en:"English",te:"తెలుగు",hi:"हिन्दी",ta:"தமிழ்"};
import { useAccount } from "./api";
import { createRoot } from "react-dom/client";
import { useEffect, useState, createContext, useContext } from "react";
import {
  Scale,
  Languages,
  ChevronDown,
  Menu,
  X,
  ArrowRight,
  ShieldCheck,
  TrafficCone,
  Users,
  ShoppingBag,
  MessageCircle,
  CirclePlay,
  Plus,
  Phone,
  Landmark,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/libre-baskerville/400.css";
import "@fontsource/libre-baskerville/400-italic.css";
import "@fontsource/libre-baskerville/700.css";
import "./style.css";
import { Auth, Workspace } from "./screens";

const Language = createContext({
  te: false, locale:"en",
  t: (en: string, _te: string) => en,
  toggle: (_value:string) => {},
});
export const useLang = () => useContext(Language);
export const topics = [
  {
    icon: ShieldCheck,
    en: "Police & FIR",
    te: "పోలీసులు & FIR",
    desc: "Complaints and your rights",
    local: "ఫిర్యాదులు, మీ హక్కులు",
  },
  {
    icon: TrafficCone,
    en: "Traffic & Vehicles",
    te: "ట్రాఫిక్ & వాహనాలు",
    desc: "Challans and vehicle issues",
    local: "చలాన్లు, వాహన సమస్యలు",
  },
  {
    icon: Users,
    en: "Women’s Rights",
    te: "మహిళల హక్కులు",
    desc: "Safety and legal protection",
    local: "భద్రత, చట్టపరమైన రక్షణ",
  },
  {
    icon: ShoppingBag,
    en: "Consumer Rights",
    te: "వినియోగదారుల హక్కులు",
    desc: "Refunds and unfair practices",
    local: "రిఫండ్‌లు, అన్యాయ పద్ధతులు",
  },
];
export function Brand() {
  return (
    <a className="brand" aria-label="Nyaya Assist" href="#home">
      <Scale size={34} strokeWidth={1.8} />
      <span>
        Nyaya <em>Assist</em>
      </span>
    </a>
  );
}
export function Lang() {
  const { locale, toggle,t } = useLang();
  return (
    <label className="lang">
      <Languages size={19} />
      {names[locale]}
      <ChevronDown size={15} />
      <select aria-label="Language" value={locale} onChange={e=>toggle(e.target.value)}>
        <option value="en">English</option>
        <option value="te">తెలుగు</option><option value="hi">हिन्दी</option><option value="ta">தமிழ்</option>
      </select>
    </label>
  );
}
function Home({ route }: { route: string }) {
  const { t } = useLang(),
    [open, set] = useState(false);
  const account = useAccount();
  const nav = [
    ["chat/help","Find help","సహాయం"],
    ["home", "Home", "హోమ్"],
    ["how", "How it works", "ఎలా పనిచేస్తుంది"],
    ["about", "About", "మా గురించి"],
    ["faq", "FAQs", "ప్రశ్నలు"],
  ];
  return (
    <div className="home" id="home">
      <header>
        <div className="wrap bar">
          <Brand />
          <nav className={open ? "open" : ""} onClick={() => set(false)}>
            {nav.map(([key, en, te]) => (
              <a
                key={key}
                className={route === key ? "active" : ""}
                href={"#" + key}
              >
                {t(en, te)}
              </a>
            ))}
            <a className="mobile" href={account.id ? "#chat" : "#login"}>
              {account.role || t("Log in", "లాగిన్")}
            </a>
            <a className="mobile" href={account.id ? "#chat" : "#register"}>
              {account.id
                ? t("Open chat", "చాట్")
                : t("Get started", "ప్రారంభించండి")}
            </a>
          </nav>
          <div className="actions">
            <Lang />
            <a className="login" href={account.id ? "#chat" : "#login"}>
              {account.role || t("Log in", "లాగిన్")}
            </a>
            <a className="btn small" href={account.id ? "#chat" : "#register"}>
              {account.id
                ? t("Open chat", "చాట్")
                : t("Get started", "ప్రారంభించండి")}
              <ArrowRight />
            </a>
            <button
              className="mobile"
              aria-label={t("Menu","మెనూ")}
              aria-expanded={open}
              onClick={() => set(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="hero wrap">
          <img src="/court.webp" alt="" />
          <div className="intro">
            <div className="eyebrow">
              <i />
              {t("AI-powered legal guidance", "AI ఆధారిత న్యాయ మార్గదర్శకం")}
            </div>
            <h1>
              {t("Know your rights.", "మీ హక్కులు తెలుసుకోండి.")}
              <br />
              <em>{t("Act with confidence.", "ధైర్యంగా ముందడుగు వేయండి.")}</em>
            </h1>
            <p>
              {t(
                "Describe your situation in simple words. Explore practical next steps with local AI and find official legal resources.",
                "మీ భాషలో సమస్య చెప్పండి. తదుపరి చర్యలు, అధికారిక చట్ట ఆధారాలు తెలుసుకోండి.",
              )}
            </p>
            <div className="flex flex-wrap gap-4">
              <a href="#chat" className="btn">
                <MessageCircle />
                {t("Start a chat", "చాట్ ప్రారంభించండి")}
                <ArrowRight />
              </a>
              <a className="btn outline" href="#how">
                <CirclePlay />
                {t("How it works", "ఎలా పనిచేస్తుంది")}
              </a>
            </div>
          </div>
        </section>
        <section className="categories wrap">
          <div className="row">
            <h2>{t("What do you need help with?", "మీకు ఏ విషయంలో సహాయం కావాలి?")}</h2>
            <a href="#chat/topics">
              {t("View all topics", "అన్ని అంశాలు")} <ArrowRight size={17} />
            </a>
          </div>
          <div className="cards">
            {topics.map(({ icon: Icon, en, te, desc, local }, i) => (
              <a key={en} href={"#chat/" + i}>
                <div className="flex items-center justify-between">
                  <span>
                    <Icon size={25} />
                  </span>
                  <ArrowRight size={19} />
                </div>
                <strong>{t(en, te)}</strong>
                <p>{t(desc, local)}</p>
              </a>
            ))}
          </div>
        </section>
        <section id="how" className="band">
          <div className="wrap">
            <h2>{t("How it works", "ఎలా పనిచేస్తుంది")}</h2>
            <div className="steps">
              {[
                [
                  t("Tell your story", "సమస్య చెప్పండి"),
                  t(
                    "Ask in English, Telugu, Hindi or Tamil. Avoid personal details.",
                    "వ్యక్తిగత సమాచారం లేకుండా మీ సమస్య చెప్పండి.",
                  ),
                ],
                [
                  t("Check your options", "మార్గాలు తెలుసుకోండి"),
                  t(
                    "Review practical steps and the laws behind them.",
                    "సూచనలు, వాటి చట్టపరమైన ఆధారాలు పరిశీలించండి.",
                  ),
                ],
                [
                  t("Take the next step", "తదుపరి చర్య"),
                  t(
                    "Prepare a complaint or find legal assistance.",
                    "ఫిర్యాదు సిద్ధం చేయండి లేదా న్యాయ సహాయం పొందండి.",
                  ),
                ],
              ].map(([title, body], i) => (
                <article key={i}>
                  <b>0{i + 1}</b>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="about" className="wrap info">
          <Landmark />
          <h2>{t("About Nyaya Assist", "మా గురించి")}</h2>
          <p>
            {t(
              "Nyaya Assist is designed to help people in India understand their rights and prepare for conversations with authorities. Replies use a local AI model and may be inaccurate. Check legal claims against official sources.",
              "భారతదేశంలో మీ హక్కులను అర్థం చేసుకోవడానికి ఈ సాధనం రూపొందించాం. స్థానిక AI ఇచ్చే సమాధానాలను అధికారిక ఆధారాలతో నిర్ధారించుకోండి.",
            )}
          </p>
        </section>
        <section id="faq" className="wrap info">
          <h2>{t("Frequently asked questions", "తరచుగా అడిగే ప్రశ్నలు")}</h2>
          {[
            [
              t("Is this legal advice?", "ఇది న్యాయ సలహానా?"),
              t(
                "This is an information tool. Consult a qualified lawyer for personal legal advice.",
                "వ్యక్తిగత న్యాయ సలహా కోసం న్యాయవాదిని సంప్రదించండి.",
              ),
            ],
            [
              t("Do I need an account?", "ఖాతా అవసరమా?"),
              t(
                "You can open the workspace as a guest. Drafts are held in memory until you leave or refresh.",
                "అతిథిగా వాడవచ్చు. పేజీని వదిలినా రీలోడ్ చేసినా డ్రాఫ్ట్ తొలగిపోతుంది.",
              ),
            ],
            [
              t("Where can I get urgent help?", "అత్యవసర సహాయం ఎలా పొందాలి?"),
              t(
                "In immediate danger in India, call 112. For legal aid call 15100.",
                "అత్యవసర పరిస్థితిలో 112, న్యాయ సహాయానికి 15100 కాల్ చేయండి.",
              ),
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className="wrap row">
        <Brand />
        <a href="tel:112">
          <Phone size={17} />
          {t("Emergency", "అత్యవసరం")} 112
        </a>
      </footer>
    </div>
  );
}
function App() {
  const current = () => location.hash.slice(1) || "home";
  const [path, set] = useState(current),
    [locale, lang] = useState(()=>Object.keys(names).find(x=>x===localStorage.getItem("lang"))||"en");
  const te=locale==="te";
  useEffect(() => {
    const change = () => set(current());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
    localStorage.setItem("lang", locale);
  }, [locale]);
  useEffect(() => {
    const target = document.getElementById(path);
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [path]);
  return (
    <Language.Provider
      value={{
        te,locale,
        t: (en, local) => te ? local : locale==="en" ? en : table[en]?.[locale==="hi"?0:1] ?? en,
        toggle: lang,
      }}
    >
      <Welcome/>
      {["login", "register", "forgot"].includes(path) ? (
        <Auth key={path} path={path} />
      ) : path.startsWith("chat") ? (
        <Workspace path={path} />
      ) : (
        <Home route={path} />
      )}
    </Language.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
