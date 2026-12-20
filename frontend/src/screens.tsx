import {say,speaking,stopSpeaking} from "./speech";
import {Aid, Activity} from "./Aid";
import { useVoice } from "./useVoice";
import { Guide, Verified } from "./Guide";
import { useState, useEffect, useRef } from "react";
import { api, useAccount, type Chat, type Turn } from "./api";
import { Brand, Lang, topics, useLang } from "./main";
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowUp,
  Menu,
  Mail,
  LockKeyhole,
  UserRound,
  SquarePen,
  History,
  Settings,
  Landmark,
  FilePenLine,
  MapPin,
  Scale,
  Languages,
  Search,
  Mic,
  Volume2,
  Printer,
  Copy,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
function Password({ confirm = false, login = false }) {
  const { t } = useLang(),
    [show, set] = useState(false);
  return (
    <label>
      {confirm
        ? t("Confirm password", "పాస్‌వర్డ్ నిర్ధారించండి")
        : t("Password", "పాస్‌వర్డ్")}
      <span className="field">
        <LockKeyhole />
        <input
          name={confirm ? "confirm" : "password"}
          autoComplete={login ? "current-password" : "new-password"}
          required
          minLength={login ? 1 : 8}
          type={show ? "text" : "password"}
          placeholder={
            login || confirm
              ? "••••••••"
              : t("At least 8 characters", "కనీసం 8 అక్షరాలు")
          }
        />
        <button
          type="button"
          aria-label={show ? t("Hide password","పాస్‌వర్డ్ దాచు") : t("Show password","పాస్‌వర్డ్ చూపు")}
          onClick={() => set(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </span>
    </label>
  );
}
export function Auth({ path }: { path: string }) {
  const reg = path === "register",
    forgot = path === "forgot",
    [msg, set] = useState(""),
    { t } = useLang();
  const title = reg
    ? t("Create your account", "ఖాతా సృష్టించండి")
    : forgot
      ? t("Reset password", "పాస్‌వర్డ్ మార్చండి")
      : t("Welcome back", "తిరిగి స్వాగతం");
  const [busy, wait] = useState(false),
    [key, recovery] = useState("");
  if (key)
    return (
      <main className="panel">
        <Brand />
        <h2>{t("Save your recovery code", "రికవరీ కోడ్ భద్రపరచండి")}</h2>
        <p>
          {t(
            "Keep this code somewhere private. It is shown only once and replaces email recovery.",
            "ఈ కోడ్ ఒక్కసారే చూపిస్తాం. పాస్‌వర్డ్ మార్చుకోవడానికి భద్రపరచండి.",
          )}
        </p>
        <code className="item break-all select-all">{key}</code>
        <a className="btn" href="#chat">
          {t("Continue to chat", "చాట్‌కు వెళ్ళండి")}
        </a>
      </main>
    );
  return (
    <div className="auth">
      <aside>
        <Brand />
        <div>
          <h1>
            {t("Know your rights.", "మీ హక్కులు తెలుసుకోండి.")}
            <br />
            <em>{t("Act with confidence.", "ధైర్యంగా ముందడుగు వేయండి.")}</em>
          </h1>
        </div>
        <img src="/court.webp" alt="" />
      </aside>
      <main>
        <div className="row">
          <a href="#home">← {t("Home", "హోమ్")}</a>
          <Lang />
        </div>
        <form
          onInput={() => set("")}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const d = new FormData(e.currentTarget);
            if ((reg || forgot) && d.get("password") !== d.get("confirm"))
              return set(t("Passwords do not match.", "పాస్‌వర్డ్‌లు సరిపోలలేదు."));
            wait(true);
            try {
              const r = await api<{ recovery?: string }>(path, {
                email: d.get("email"),
                password: d.get("password"),
                remember: d.has("remember"),
                recovery: d.get("recovery"),
              });
              localStorage.setItem("sessionChange", String(Date.now()));
              if (r.recovery) recovery(r.recovery);
              else location.hash = "chat";
            } catch (err) {
              set(document.documentElement.lang==="en"?(err as Error).message:t("Please check your details and try again.","వివరాలు సరిచూసి మళ్లీ ప్రయత్నించండి."));
            } finally {
              wait(false);
            }
          }}
        >
          <h2>{title}</h2>
          <p>
            {forgot
              ? t(
                  "Enter your email, recovery code and a new password.",
                  "ఇమెయిల్, రికవరీ కోడ్, కొత్త పాస్‌వర్డ్ నమోదు చేయండి.",
                )
              : reg
                ? t("Get started with Nyaya Assist.", "న్యాయ అసిస్ట్‌తో ప్రారంభించండి.")
                : t(
                    "Log in to your Nyaya Assist account.",
                    "మీ ఖాతాలోకి లాగిన్ అవ్వండి.",
                  )}
          </p>
          <label>
            {t("Email address", "ఇమెయిల్")}
            <span className="field">
              <Mail />
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </span>
          </label>
          {forgot && (
            <label>
              {t("Recovery code", "రికవరీ కోడ్")}
              <span className="field">
                <input name="recovery" autoComplete="off" required />
              </span>
            </label>
          )}
          <Password login={!reg && !forgot} />
          {(reg || forgot) && <Password confirm />}
          {!forgot && !reg && (
            <div className="row text-sm">
              <label className="inline-flex items-center gap-2">
                <input name="remember" type="checkbox" />
                {t("Remember me", "నన్ను గుర్తుంచుకో")}
              </label>
              <a href="#forgot">{t("Forgot password?", "పాస్‌వర్డ్ మర్చిపోయారా?")}</a>
            </div>
          )}
          {reg && (
            <label className="flex gap-2 items-start text-sm">
              <input className="mt-1" required type="checkbox" />
              {t(
                "I understand Nyaya Assist provides information and does not replace a lawyer.",
                "న్యాయ అసిస్ట్ సమాచారం మాత్రమే ఇస్తుందని అర్థం చేసుకున్నాను.",
              )}
            </label>
          )}
          <button disabled={busy} className="btn">
            {reg
              ? t("Create account", "ఖాతా సృష్టించండి")
              : forgot
                ? t("Reset password", "పాస్‌వర్డ్ మార్చండి")
                : t("Log in", "లాగిన్")}
            <ArrowRight />
          </button>
          <small role="status">
            {busy ? t("Please wait…", "వేచి ఉండండి…") : msg}
          </small>
          <div className="text-center">
            {reg
              ? t("Already have an account?", "ఇప్పటికే ఖాతా ఉందా?")
              : forgot
                ? ""
                : t("New to Nyaya Assist?", "కొత్త వినియోగదారా?")}{" "}
            <a href={reg || forgot ? "#login" : "#register"}>
              {reg || forgot
                ? t("Log in", "లాగిన్")
                : t("Create an account", "ఖాతా సృష్టించండి")}
            </a>
          </div>
          <a className="guest" href="#chat">
            {t("Continue as guest", "అతిథిగా కొనసాగండి")} →
          </a>
        </form>
      </main>
    </div>
  );
}
type Source = {
  jurisdiction?: string;
  ocr?: number[];
  pages?: number;
  title: string;
  url: string;
  sections: Record<string, string>;
  retrieved: string;
};
type Provision = {
  code: string;
  act: string;
  page: number;
  text: string;
  url: string;
};
function LawText({ code,language }: { code: string; language?: string }) {
  const [law, change] = useState<Provision>();
  const [error, fail] = useState("");
  const { t } = useLang();
  return (
    <details
      className="provision"
      onToggle={(e) => {
        if (e.currentTarget.open && !law)
          api<Provision>("laws/" + code)
            .then(change)
            .catch(() => fail(t("Source unavailable", "ఆధారం అందుబాటులో లేదు")));
      }}
    >
      <summary>
        {language==="te"?"ఆంగ్ల మూల పాఠం":language==="hi"?"मूल अंग्रेज़ी पाठ":language==="ta"?"ஆங்கில மூல உரை":t("Read", "చదవండి")} {code}
      </summary>
      {law ? (
        <>
          <p>{law.text}</p>
          <a target="_blank" rel="noreferrer" href={law.url}>
            {law.act} · PDF p. {law.page} ↗
          </a>
        </>
      ) : (
        error || "…"
      )}
    </details>
  );
}
function Library() {
  const [filter, filterBy] = useState("");
  const [region, choose] = useState("");
  const [opened, open] = useState("");
  const [search, find] = useState("");
  const [limit, more] = useState(18);
  const [docs, set] = useState<Record<string, Source>>({});
  const [error, fail] = useState(false);
  const { t } = useLang();
  useEffect(() => {
    api<Record<string, Source>>("laws")
      .then(set)
      .catch(() => fail(true));
  }, []);
  const matches = Object.entries(docs).filter(
    ([key, d]) =>
      (!region || region === (d.jurisdiction || "India")) &&
      (d.title + " " + key).toLowerCase().includes(filter.toLowerCase().trim()),
  );
  return (
    <>
      <p>
        {t(
          "Search the central and state collections. State Acts are indexed by PDF page. Check the original, amendments and applicability before relying on an answer.",
          "కేంద్ర, రాష్ట్ర చట్టాలు వెతకండి. రాష్ట్ర చట్టాలు PDF పేజీల వారీగా ఉన్నాయి. అసలు పాఠం, సవరణలు సరిచూసుకోండి.",
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          className="field min-w-0 flex-1"
          aria-label={t("Find an Act or code","చట్టం వెతకండి")}
          placeholder={t("Find an Act or code", "చట్టం పేరు లేదా కోడ్")}
          value={filter}
          onChange={(e) => {
            filterBy(e.target.value);
            more(18);
          }}
        />
        <select
          className="field"
          aria-label={t("All jurisdictions","అన్ని ప్రాంతాలు")}
          value={region}
          onChange={(e) => {
            choose(e.target.value);
            more(18);
          }}
        >
          <option value="">{t("All jurisdictions","అన్ని ప్రాంతాలు")}</option>
          <option value="India">{t("Central","కేంద్రం")}</option>
          <option value="Andhra Pradesh">{t("Andhra Pradesh","ఆంధ్రప్రదేశ్")}</option>
          <option value="Telangana">{t("Telangana","తెలంగాణ")}</option>
        </select>
      </div>
      {error ? (
        t("Index unavailable", "సూచిక అందుబాటులో లేదు")
      ) : Object.keys(docs).length === 0 ? (
        "…"
      ) : (
        <>
          <small>
            {matches.length} {t("documents", "పత్రాలు")}
          </small>
          {matches.slice(0, limit).map(([act, doc]) => (
            <section key={act} className="border-b border-stone-200 pb-3">
              <button
                className="w-full text-left font-semibold"
                aria-expanded={opened === act}
                onClick={() => {
                  open(opened === act ? "" : act);
                  find("");
                }}
              >
                {opened === act ? "−" : "+"} {doc.title}
              </button>
              <div className="text-sm mt-1">
                {doc.jurisdiction || "India"} · {act.toUpperCase()} ·{" "}
                {Object.keys(doc.sections).length} {t("entries", "అంశాలు")}
              </div>
              {opened === act && (
                <>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-teal-800 underline"
                  >
                    {t("Official PDF","అధికారిక PDF")} ↗ · {doc.retrieved}
                  </a>
                  {!!doc.ocr?.length && (
                    <p>
                      {t("Check OCR pages","OCR పేజీలు చూడండి")}{" "}
                      {doc.ocr.join(", ")}.
                    </p>
                  )}
                  <input
                    aria-label={t("Filter provisions","సెక్షన్ వెతకండి")}
                    className="field w-full"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                    placeholder={t(
                      "Article, section or page",
                      "ఆర్టికల్, సెక్షన్ లేదా పేజీ",
                    )}
                  />
                  {Object.entries(doc.sections)
                    .filter(([n, title]) =>
                      (n + " " + title)
                        .toLowerCase()
                        .includes(search.toLowerCase().trim()),
                    )
                    .map(([n, title]) => (
                      <div className="provision" key={n}>
                        {title}
                        <LawText code={act.toUpperCase() + "-" + n} />
                      </div>
                    ))}
                </>
              )}
            </section>
          ))}
          {matches.length > limit && (
            <button className="btn outline" onClick={() => more(limit + 24)}>
              {t("Show more", "మరిన్ని")}
            </button>
          )}
        </>
      )}
    </>
  );
}
function answerLanguage(text:string) {
  const first=text.split("\n\n")[0];
  if (/[ఀ-౿]/.test(first)) return "te";
  if (/[ऀ-ॿ]/.test(first)) return "hi";
  if (/[஀-௿]/.test(first)) return "ta";
  return "en";
}
const sourceLabels = {
  te: "ఆధారాలు · వర్తింపు, సవరణలు తనిఖీ చేయండి",
  hi: "स्रोत · लागू शर्तें और संशोधन जाँचें",
  ta: "ஆதாரங்கள் · பொருந்தும் நிபந்தனைகளையும் திருத்தங்களையும் சரிபார்க்கவும்",
  en: "Sources · check applicability and amendments",
};
function Answer({ content }: { content: string }) {
  const lang=answerLanguage(content);
  const [answer, ...sources] = content.split(
    "\n\nSources · check applicability and amendments\n",
  );
  if (!sources.length) return <div lang={lang}>{content}</div>;
  const parts = sources.join("\n").split("\n");
  return (
    <div lang={lang}>
      {answer}
      <h3>{sourceLabels[lang]}</h3>
      {parts.map((line, i) => {
        const code = line.split(" · ")[0],
          url = parts[i + 1] || "";
        if (
          !/^(BNSS|BNS|MVA|LSA|CPA|COI|COW|(?:AP|TG)[0-9A-F]{8})-(?:PRE|P?\d+[A-Z]{0,3})$/.test(
            code,
          ) ||
          !/^https:\/\/(cdnbbsr\.s3waas|transport\.rajasthan|www\.legislative|consumeraffairs|www\.labour|indiacode)\.gov\.in\//.test(
            url,
          )
        )
          return null;
        return (
          <div className="provision" key={i}>
            <a href={url} target="_blank" rel="noreferrer">
              {lang==="en"?line:code+" · PDF"} ↗
            </a>
            <LawText code={code} language={lang} />
          </div>
        );
      })}
    </div>
  );
}
const links = [
  ["https://www.indiacode.nic.in/", "India Code", "భారత చట్టాలు"],
  ["https://egazette.gov.in/", "Gazette of India", "భారత గెజిట్"],
  [
    "https://nalsa.gov.in/",
    "National Legal Services Authority",
    "జాతీయ న్యాయ సేవల సంస్థ",
  ],
];
export function Workspace({ path }: { path: string }) {
  const {locale}=useLang();
  const [detailed,detail]=useState(false);
  const [read,enable]=useState(()=>localStorage.getItem("nyaya.read")==="1");
  const [cloudReady,setCloudReady]=useState(false),[cloud,setCloud]=useState(false);
  const [indexReady,setIndexReady] = useState(false);
  useEffect(()=>{api<{gemini:boolean;indexReady:boolean}>("providers").then(x=>{
    setCloudReady(x.gemini);
    setIndexReady(x.indexReady);
  }).catch(()=>setCloudReady(false))},[]);
  const [replyLanguage, chooseLanguage] = useState(
    () => "auto",
  );
  const { t } = useLang(),
    [open, set] = useState(false),
    [text, write] = useState(""),
    [notice, note] = useState(""),
    [draft, edit] = useState(""),
    [search, filter] = useState("");
  useEffect(() => {
    set(false);
    note("");
    filter("");
  }, [path]);
  const [voiceSession, resetVoice] = useState(0);
  const {listening,voice,processing,voiceStatus,voiceLabel}=useVoice((replyLanguage==="auto"?locale:replyLanguage.split("-")[0])+"-IN",
    phrase=>write(previous=>[previous,phrase].filter(Boolean).join(" ").slice(0,3000)),note,path + ":" + voiceSession);
  useEffect(()=>setCloud(false),[path]);
  const page = path.split("/")[1] || "";
  const account = useAccount();
  const [turns, show] = useState<Turn[]>([]),
    [saved, list] = useState<Chat[]>([]),
    [chatId, select] = useState<string>(),
    [saving, save] = useState(false),
    [busy, wait] = useState(false);
  const request = useRef(0);
  const last = useRef<HTMLDivElement>(null);
  function clearChat() {
    request.current++;
    resetVoice(n => n + 1);
    stopSpeaking();
    setCloud(false);
    save(false);
    show([]);
    write("");
    select(undefined);
    wait(false);
    note("");
  }
  function failed(e: unknown) {
    note(locale==="en"?(e as Error).message:t("Service unavailable. Please retry.","సేవ అందుబాటులో లేదు. మళ్లీ ప్రయత్నించండి."));
  }
  async function loadHistory() {
    try {
      list(await api<Chat[]>("chats"));
    } catch (e) {
      failed(e);
    }
  }
  useEffect(() => {
    if (page === "history" && account.id && !busy) void loadHistory();
  }, [page, account.id, busy]);
  useEffect(() => {
    if (turns.length || busy)
      last.current?.scrollIntoView({ block: "nearest" });
  }, [turns, busy, page]);
  type Preview = { code?: string; title?: string; url?: string; page?: number };
  const [preview, setPreview] = useState<Preview>({});
  async function send() {
    const message = text.trim();
    if (!message || busy || listening) return;
    setCloud(false);
    const seq = ++request.current;
    const speechScope = speechVersion.current;
    wait(true);
    note("");
    try {
      setPreview({});
      if (indexReady && !chatId && !turns.length) {
        void api<Preview>("preview", { message }).then((source) => {
          if (request.current === seq) setPreview(source);
        }).catch(() => {});
      }
      const r = await api<{ id?: string; reply: string; route:string; language:string }>("chat", {
        id: chatId,
        message,
        save: saving && !!account.id,
        context: chatId ? [] : turns.slice(-6),
        language: replyLanguage, cloud, detailed,
      });
      if (seq !== request.current) return;
      if(r.route.startsWith("gemini"))note("Gemini · "+t("Check sources before relying on the answer.","ఆధారాలు తనిఖీ చేయండి."));
      else if(r.route==="extract")note(t("Direct statutory text · local source","చట్టంలోని అసలు పాఠం"));
      else if(cloud)note(t("Local response · Gemini was unavailable or unnecessary.","స్థానిక సమాధానం · Gemini అవసరం లేదు లేదా అందుబాటులో లేదు."));
      if(read && speechScope === speechVersion.current) speak(r.reply.split("\n\n")[0],r.language);
      select(r.id);
      show([
        ...turns,
        { role: "user", content: message },
        { role: "assistant", content: r.reply },
      ]);
      write("");
    } catch (e) {
      if (seq === request.current) failed(e);
    } finally {
      if (seq === request.current) wait(false);
    }
  }
  const matches = saved.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase()),
  );
  const speechVersion = useRef(0);
  useEffect(()=>()=>{ speechVersion.current++; stopSpeaking(); },[path,locale,replyLanguage,read]);
  function speak(value:string,language=answerLanguage(value)){
    say(value,language.split("-")[0],()=>note(t("Speech unavailable","వాయిస్ అందుబాటులో లేదు")));
  }
  const spoken =
    text.trim() || turns.at(-1)?.content.split("\n\n")[0] || "";
  const menu = [
    { id: "", icon: SquarePen, name: t("New chat", "కొత్త చాట్") },
    { id: "verified", icon: ShieldCheck, name: t("Verified answers","ధృవీకరించిన సమాధానాలు") },
    { id: "topics", icon: Scale, name: t("All topics", "అన్ని అంశాలు") },
    { id: "history", icon: History, name: t("Chat history", "చాట్ చరిత్ర") },
    { id: "sources", icon: Landmark, name: t("Legal sources", "చట్ట ఆధారాలు") },
    {
      id: "draft",
      icon: FilePenLine,
      name: t("Draft complaint", "ఫిర్యాదు రాయండి"),
    },
    { id: "help", icon: MapPin, name: t("Find help", "సహాయం") },
    ...(account.role==="admin" || account.role==="volunteer" ? [
      {id:"activity",icon:ShieldCheck,name:t("Activity","కార్యకలాపాలు")}
    ] : []),
    ...(account.role==="admin" ? [{id:"audit",icon:History,name:t("Audit log","ఆడిట్ లాగ్")}] : []),
    { id: "settings", icon: Settings, name: t("Settings", "సెట్టింగులు") },
  ];
  const title = menu.find((x) => x.id === page)?.name;
  const items = [
    ...topics.map((x) => t(x.en, x.te)),
    t("Employment", "ఉద్యోగం"),
    t("Property & rent", "ఆస్తి & అద్దె"),
    t("Other", "ఇతర సమస్యలు"),
  ];
  const active = items[Number.parseInt(page)];
  const reset = () => {
    note("");
    filter("");
    set(false);
  };
  return (
    <div className="workspace">
      {open && (
        <button
          aria-label={t("Close menu","మెనూ మూసివేయండి")}
          className="scrim"
          onClick={() => set(false)}
        />
      )}
      <aside className={open ? "open" : ""}>
        <Brand />
        {menu.map(({ id, icon: Icon, name }) => (
          <a
            key={id}
            href={id ? "#chat/" + id : "#chat"}
            className={!id ? "btn" : page === id ? "selected" : ""}
            onClick={() => {
              reset();
              if (!id) { clearChat(); chooseLanguage("auto"); }
            }}
          >
            <Icon />
            {name}
          </a>
        ))}
        {account.id ? (
          <button
            className="mt-auto btn outline"
            onClick={async () => {
              try {
                await api("logout", {});
                localStorage.setItem("sessionChange", String(Date.now()));
                location.replace("#home");
                location.reload();
              } catch (e) {
                alert(locale==="en"?(e as Error).message:t("Service unavailable. Please retry.","సేవ అందుబాటులో లేదు."));
              }
            }}
          >
            {t("Log out", "లాగ్ అవుట్")}
          </button>
        ) : (
          <a className="mt-auto" href="#login">
            <UserRound />
            {t("Log in", "లాగిన్")}
          </a>
        )}
      </aside>
      <main>
        <div className="row top">
          <button
            className="mobile"
            aria-label={t("Menu","మెనూ")}
            onClick={() => set(!open)}
          >
            <Menu />
          </button>
          <span className="flex gap-2 items-center">
            <ShieldCheck size={18} />
            {account.role ? t(account.role,({citizen:"పౌరుడు",volunteer:"స్వచ్ఛంద సేవకుడు",admin:"నిర్వాహకుడు"})[account.role])+" #"+account.id : t("Guest session", "అతిథి")}
          </span>
          <Lang />
        </div>
        <section className="panel" key={page}>
          {title && page ? <h2>{title}</h2> : null}
          {page === "topics" ? (
            items.map((item, i) => (
              <a
                key={item}
                className="item"
                onClick={() => {
                  reset();
                  clearChat();
                }}
                href={"#chat/" + i}
              >
                {item}
                <ChevronRight />
              </a>
            ))
          ) : page === "history" ? (
            <>
              <span className="field">
                <Search />
                <input
                  placeholder={t("Search chats", "చాట్ వెతకండి")}
                  value={search}
                  onChange={(e) => filter(e.target.value)}
                />
              </span>
              <small role="status">
                {notice ||
                  (!account.id
                    ? t("Log in to save chats.", "చాట్ సేవ్ చేయడానికి లాగిన్ చేయండి.")
                    : !matches.length
                      ? t("No saved chats found.", "సేవ్ చేసిన చాట్‌లు లేవు.")
                      : null)}
              </small>
              {matches.map((c) => (
                <div className="item flex-wrap" key={c.id}>
                  <button
                    className="flex-1 break-all text-left"
                    disabled={busy}
                    onClick={async () => {
                      try {
                        const messages = await api<Turn[]>("chats/" + c.id);
                        clearChat();
                        show(messages);
                        select(c.id);
                        save(true);
                        location.hash = "chat";
                      } catch (e) {
                        failed(e);
                      }
                    }}
                  >
                    {c.title==="Saved conversation"?t("Saved conversation","సేవ్ చేసిన చాట్"):c.title}
                  </button>
                  <button
                    onClick={async () => {
                      const title = prompt(
                        t("New title", "కొత్త పేరు"),
                        c.title,
                      )?.trim();
                      if (title)
                        try {
                          await api("chats/" + c.id, { title }, "PATCH");
                          await loadHistory();
                        } catch (e) {
                          failed(e);
                        }
                    }}
                  >
                    {t("Rename", "పేరు మార్చు")}
                  </button>
                  <button
                    disabled={busy}
                    onClick={async () => {
                      if (
                        confirm(
                          t(
                            "Permanently delete this conversation?",
                            "ఈ చాట్ తొలగించాలా?",
                          ),
                        )
                      )
                        try {
                          await api("chats/" + c.id, undefined, "DELETE");
                          if (chatId === c.id) clearChat();
                          await loadHistory();
                        } catch (e) {
                          failed(e);
                        }
                    }}
                  >
                    {t("Delete", "తొలగించు")}
                  </button>
                </div>
              ))}
            </>
          ) : page === "settings" ? (
            <>
              <button className="btn outline" onClick={()=>window.dispatchEvent(new Event("nyaya-welcome"))}>{t("Replay introduction","పరిచయం మళ్లీ చూడండి")}</button>
              <label className="item"><input type="checkbox" checked={read} onChange={e=>{enable(e.target.checked);localStorage.setItem("nyaya.read",e.target.checked?"1":"0")}}/> {t("Read replies aloud","సమాధానాలు చదివి వినిపించు")}</label>
              <label className="item"><input type="checkbox" checked={detailed} onChange={e=>detail(e.target.checked)}/> {t("Detailed AI explanation (slower)","వివరణాత్మక సమాధానం (నెమ్మదిగా)")}</label>
              <div className="item">
                <Languages />
                {t("Language", "భాష")}
                <Lang />
              </div>
              <p>
                {t(
                  "Only chats started with saving enabled are stored. Drafts stay in this tab.",
                  "సేవ్ ఎంపికతో ప్రారంభించిన చాట్‌లు మాత్రమే నిల్వ అవుతాయి.",
                )}
              </p>
              <button
                className="btn outline"
                onClick={() => {
                  edit("");
                  write("");
                  note("");
                  filter("");
                }}
              >
                {t("Clear drafts", "డ్రాఫ్ట్‌లు తొలగించు")}
              </button>
            </>
          ) : page === "sources" ? (
            <>
              <Library />
              {links.map(([url, en, te]) => (
                <a
                  className="item"
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t(en, te)} ↗
                </a>
              ))}
            </>
          ) : page === "help" ? <Aid/>
            : page === "activity" || page === "audit" ? (
              <Activity admin={page === "audit"}/>
          ) : page === "draft" ? <Guide draft={draft} edit={edit}/> : page === "verified" ? <Verified speak={speak}/> : (
            <div className="chat">
              {turns.length === 0 && (
                <>
                  <Scale size={44} />
                  <h2>
                    {active ||
                      t("How can I help you today?", "మీకు ఏ సహాయం కావాలి?")}
                  </h2>
                  <p>
                    {t(
                      "Describe your situation without personal identifiers.",
                      "వ్యక్తిగత వివరాలు లేకుండా మీ సమస్య చెప్పండి.",
                    )}
                  </p>
                </>
              )}
              {account.id && (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={saving}
                    disabled={busy || !!turns.length}
                    onChange={(e) => save(e.target.checked)}
                  />
                  {t("Save this conversation to history", "చాట్ చరిత్రలో సేవ్ చేయండి")}
                </label>
              )}
              <div className="thread">
                {turns.map((turn, i) => (
                  <article key={i} className={turn.role}>
                    <b>
                      {turn.role === "user" ? t("You", "మీరు") : "Nyaya Assist"}
                    </b>
                    {turn.role === "assistant" ? (
                      <>
                        <Answer content={turn.content} />
                        {turn.content.includes("Sources ·") && answerLanguage(turn.content)==="en" && (
                          <small>{t("AI can misread exceptions. Check the linked law before acting.", "AI మినహాయింపులను తప్పుగా అర్థం చేసుకోవచ్చు. చర్య తీసుకునే ముందు లింక్‌లోని చట్టం చూడండి.")}</small>
                        )}
                      </>
                    ) : (
                      <div>{turn.content}</div>
                    )}
                  </article>
                ))}
                {busy && (
                  <article role="status">
                    {t("Checking sources and preparing your answer…", "సమాధానం సిద్ధమవుతోంది…")}
                    {preview.code && preview.url?.startsWith("https://") && (
                      <p>
                        {t("Possible source", "సంబంధిత చట్టం")} ·{" "}
                        <a href={preview.url} target="_blank" rel="noopener noreferrer" className="underline">
                          {preview.code} · {preview.title} · PDF p. {preview.page}
                        </a>
                      </p>
                    )}
                  </article>
                )}
                <div ref={last} />
              </div>
              <div className="composer">
                {cloudReady && <label className="flex items-center gap-2 text-left">
                  <input type="checkbox" checked={cloud} disabled={busy} onChange={e=>setCloud(e.target.checked)}/>
                  {t("Allow Google Gemini for this message and public legal extracts only. Omit personal details. Local fallback enabled.","ఈ సందేశం, చట్ట పాఠం మాత్రమే Google Geminiకి పంపడానికి అనుమతి. వ్యక్తిగత వివరాలు ఇవ్వవద్దు.")}
                </label>}
                <label className="reply-language">
                  <Languages size={16} />
                  {t("Reply in", "సమాధానం")}
                  <select
                    aria-label={t("Reply language","సమాధాన భాష")}
                    value={replyLanguage}
                    disabled={busy||listening}
                    onChange={(e) => {
                      chooseLanguage(e.target.value);

                    }}
                  >
                    <option value="auto">{t("Auto-detect", "ఆటో")}</option>
                    <option value="te">తెలుగు</option>
                    <option value="en">English</option>
                    <option value="hi">हिन्दी</option><option value="ta">தமிழ்</option><option value="te-Latn">Roman Telugu</option>
                  </select>
                </label>
                <textarea
                  aria-label={t("Message","సందేశం")}
                  maxLength={3000}
                  disabled={busy}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  placeholder={t("Describe your situation…", "మీ సమస్య చెప్పండి…")}
                  value={text}
                  onChange={(e) => {
                    write(e.target.value);
                    note("");
                  }}
                />
                <div className="row">
                  <a href="#chat/topics" onClick={reset}>
                    <Scale size={17} />
                    {t("Topics", "అంశాలు")}
                  </a>
                  <div className="flex items-center gap-4">
                    <button
                      aria-label={t("Read aloud","చదివి వినిపించు")}
                      disabled={!spoken}
                      onClick={() => {
                        if(speaking())return stopSpeaking();
                        speak(spoken);
                      }}
                    >
                      <Volume2 />
                    </button>
                    <button
                      aria-label={t("Microphone","మైక్")}
                      aria-pressed={listening}
                      disabled={busy || processing}
                      onClick={voice}
                    >
                      {listening && voiceLabel}
                      <Mic />
                    </button>
                    <button
                      className="send"
                      aria-label={t("Send","పంపండి")}
                      disabled={busy || listening || !text.trim()}
                      onClick={send}
                    >
                      <ArrowUp />
                    </button>
                  </div>
                </div>
              </div>
              <small>{t("Tap the microphone, speak, then tap Stop. Audio stays on this device.","మైక్రోఫోన్ నొక్కి మాట్లాడండి. తర్వాత ఆపండి నొక్కండి. ఆడియో ఈ పరికరంలోనే ఉంటుంది.")}</small>
              <small role="status">
                {voiceStatus || notice ||
                  t(
                    "Local AI · Verify responses with a lawyer. In immediate danger call 112.",
                    "స్థానిక AI · సమాధానాన్ని న్యాయవాదితో నిర్ధారించుకోండి. అత్యవసర పరిస్థితిలో 112.",
                  )}
              </small>
              <div className="flex flex-wrap gap-3 justify-center">
                {menu.slice(3, 6).map(({ icon: Icon, id, name }) => (
                  <a
                    className="chip"
                    href={"#chat/" + id}
                    key={id}
                    onClick={reset}
                  >
                    <Icon size={16} />
                    {name}
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

