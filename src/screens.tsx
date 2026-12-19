import {Aid, Activity} from "./Aid";
﻿import { PlaceSuggestions } from "./PlaceSuggestions";
import { useVoice } from "./useVoice";
import type { Filing } from "./FilingSteps";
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
          aria-label={show ? "Hide password" : "Show password"}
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
              set((err as Error).message);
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
function LawText({ code }: { code: string }) {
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
        {t("Read", "చదవండి")} {code}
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
          aria-label="Search Acts"
          placeholder={t("Find an Act or code", "చట్టం పేరు లేదా కోడ్")}
          value={filter}
          onChange={(e) => {
            filterBy(e.target.value);
            more(18);
          }}
        />
        <select
          className="field"
          aria-label="Jurisdiction"
          value={region}
          onChange={(e) => {
            choose(e.target.value);
            more(18);
          }}
        >
          <option value="">All jurisdictions</option>
          <option value="India">Central</option>
          <option>Andhra Pradesh</option>
          <option>Telangana</option>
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
                    Official PDF ↗ · {doc.retrieved}
                  </a>
                  {!!doc.ocr?.length && (
                    <p>
                      OCR transcription · check the PDF on pages{" "}
                      {doc.ocr.join(", ")}.
                    </p>
                  )}
                  <input
                    aria-label="Filter provisions"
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
function AdviceSection({block,te}:{block:string;te:boolean}){
  const [copied,setCopied]=useState(false);
  const [title,...lines]=block.split("\n");
  const phrase=lines[0]?.startsWith("“");
  return <section className={phrase?"phrase":""}>
    <strong>{title}</strong>
    {lines.map((line,i)=><p className="mt-2" key={i}>{line}</p>)}
    {phrase && <button onClick={async e=>{
      const paragraph=e.currentTarget.parentElement?.querySelector("p");
      try { await navigator.clipboard.writeText(lines[0].slice(1,-1)); setCopied(true); }
      catch { if(paragraph)window.getSelection()?.selectAllChildren(paragraph); }
    }}>{copied?(te?"కాపీ అయింది":"Copied"):(te?"కాపీ చేయండి":"Copy wording")}</button>}
  </section>
}
function FollowUps({turn,ask,disabled}:{turn:Turn;ask:(value:string)=>void;disabled:boolean}){
  const blocks=turn.content.split("\n\n");
  const campus=turn.route==="campus";
  const te=turn.language==="te" || turn.content.startsWith("1. ఏం");
  const roman=turn.language==="te-Latn";
  const local=(en:string,tel:string,lat:string)=>roman?lat:te?tel:en;
  const last=blocks.at(-1) || "";
  if(!campus && !/^1\. (What to do|ఏం చేయాలి|Em cheyaali)\n/.test(turn.content))return null;
  const question=campus?last.split("\n")[1]:blocks[5]?.split("\n")[1];
  const choices=campus ?
    /visiting for|వేరే కాలేజీ నుంచి కార్యక్రమానికి|vere college nunchi/.test(last) ?
      [local("I'm a visiting participant","వేరే కాలేజీ నుంచి వచ్చాను","Vere college nunchi vachchaanu"),local("I study here","ఇక్కడే చదువుతున్నాను","Ikkade chaduvuthunnaanu")] :
    /only warn|హెచ్చరించారా|Warning ichchaaraa/.test(last) ?
      [local("Just a warning","హెచ్చరించారు","Warning ichchaaru"),local("They sent me out","బయటకు పంపేశారు","Bayataku pampesaru")] :
      [local("How do I complain?","ఫిర్యాదు ఎలా రాయాలి?","Complaint ela raayaali?"),local("How do I talk to police?","పోలీసులతో ఎలా మాట్లాడాలి?","Police tho ela maatlaadaali?")] :
    [local("What exactly should I say?","నేను సరిగ్గా ఏమని చెప్పాలి?","Nenu emani cheppaali?"),local("What if they ignore me?","వారు స్పందించకపోతే?","Spandinchakapothe?")];
  return <div className="follow-ups">
    <strong>{question}</strong>
    <div>{choices.map(value=><button type="button" disabled={disabled} key={value} onClick={()=>ask(value)}>{value}</button>)}</div>
    <small>{local("Choose a reply or type your own below.","పై ఎంపికను నొక్కండి లేదా మీ సమాధానం కింద రాయండి.","Oka option enchukondi leda mee javaabu raayandi.")}</small>
  </div>
}
function Plan({turn, draft}: {turn:Turn; draft:boolean}) {
  const [area,setArea]=useState("");
  const [copied,copy]=useState(false);
  const te=turn.language==="te" || turn.content.startsWith("1. ఏం");
  const t=(en:string,local:string)=>te?local:en;
  const parts=turn.content.split("\n\n");
  const route=turn.route||"";
  const campus=route==="campus";
  const hasPlan=/^1\. (What to do|ఏం చేయాలి|Em cheyaali)\n/.test(turn.content) && parts.length>=7;
  if(!hasPlan && !campus) return <><Answer content={turn.content} telugu={te}/>{route==="safety" && <a className="btn small" href="tel:112">{t("Call 112","112కు కాల్ చేయండి")}</a>}</>;
  const fields=campus?[]:parts.slice(0,7).map(p=>p.split("\n"));
  const witness=parts.length===10 && /179/.test(parts[0]);
  const detail=witness||campus?"":parts.slice(7).join("\n\n");
  const contacts=campus?[t("Helpful contacts","సహాయ నంబర్లు"),t("Legal aid 15100 · Emergency 112","న్యాయ సహాయం 15100 · అత్యవసరం 112")]:fields[6];
  const references=[
    "https://www.indiacode.nic.in/bitstream/123456789/21544/1/the_bharatiya_nagarik_suraksha_sanhita%2C_2023.pdf#page=69",
    "https://www.indiacode.nic.in/bitstream/123456789/20062/1/a2023-45.pdf#page=104",
    "https://nalsa.gov.in/womens-assistance/"
  ];
  const office=({
    wages:["Labour office","కార్మిక శాఖ కార్యాలయం"],
    domestic:["One Stop Centre Sakhi","సఖి కేంద్రం"],
    consumer:["District Consumer Commission","జిల్లా వినియోగదారుల కమిషన్"],
    fir:["Superintendent of Police office","జిల్లా ఎస్పీ కార్యాలయం"]
  } as Record<string,string[]>)[route] || ["District Legal Services Authority","జిల్లా న్యాయ సేవాధికార సంస్థ"];
  const site=({
    campus:[t("UGC e-Samadhan grievance portal","యూజీసీ ఈ-సమాధాన్ ఫిర్యాదు పోర్టల్"),"https://samadhaan.ugc.ac.in/"],
    wages:["SAMADHAN","https://samadhan.labour.gov.in/"],
    consumer:[t("National Consumer Helpline","జాతీయ వినియోగదారుల హెల్ప్‌లైన్"),"https://consumerhelpline.gov.in/"],
    domestic:[t("Women’s helpline","మహిళా హెల్ప్‌లైన్"),"https://www.wcd.gov.in/public/women/help"],
    fir:["BNSS §173","https://www.indiacode.nic.in/bitstream/123456789/20340/1/bnss%2C_2023.pdf#page=67"]
  } as Record<string,string[]>)[route];
  function map(place:string) {
    const q=area.trim()?place+" in "+area.trim()+", India":place+" near me";
    return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q);
  }
  return <div className="action-plan" lang={turn.language}>
    {campus ? parts.filter(block=>! /^(One question for you|మీకు ఒక ప్రశ్న|Meeku oka prashna)\n/.test(block)).map(block=><AdviceSection key={block} block={block} te={te}/>) : <>
    {detail && route!=="no-match" && <Answer content={detail} telugu={te}/>}
    {fields.slice(0,3).map(([title,value],index)=>{
      const steps=value.split(/(?<=\.)\s+/);
      return <div key={title}><strong>{title}</strong>
        {index===1 && steps.length>1 ? <ol className="list-decimal pl-6">{steps.map(s=><li key={s}>{s}</li>)}</ol> :
         witness && index===2 ? <dl>{steps.map(s=>{
           const [name,purpose]=s.split(" — ");
           return <div key={s} className="border-b border-stone-200 py-2"><dt className="font-semibold">{name}</dt><dd>{purpose}</dd></div>
         })}</dl> : <p>{value}</p>}
      </div>
    })}
    <div className="phrase">
      <strong>{fields[3][0]}</strong>
      <p>“{fields[3][1]}”</p>
      <button onClick={async e=>{
        try{await navigator.clipboard.writeText(fields[3][1]);copy(true)}
        catch{window.getSelection()?.selectAllChildren(e.currentTarget.parentElement!.querySelector("p")!)}
      }}>{copied?t("Copied","కాపీ అయింది"):t("Copy sentence","వాక్యం కాపీ చేయండి")}</button>
    </div>
    <details open><summary>{fields[4][0]}</summary><p>{fields[4][1]}</p></details>
    {witness && parts.slice(7,9).map(block=>{
      const [heading,text]=block.split("\n");
      return <div key={heading}><strong>{heading}</strong><p>{text}</p></div>
    })}
    {detail && route==="no-match" && <Answer content={detail} telugu={te}/>}
    </>}
    <div className="plan-links">
      {witness && <a href="https://hrcnet.nic.in/" target="_blank" rel="noreferrer">{t("Human Rights Commission complaint portal","మానవ హక్కుల కమిషన్ ఫిర్యాదు పోర్టల్")} ↗</a>}
      {!draft && ["fir","consumer","wages","domestic","tenant"].includes(route) &&
        <a href={"#chat/draft/"+route}>{t("Start guided draft","ముసాయిదా ప్రారంభించండి")}</a>}
      {site && <a href={site[1]} target="_blank" rel="noreferrer">{site[0]} ↗</a>}
    </div>
    <strong>{contacts[0]}</strong>
    <div className="plan-links">
      {contacts[1].split(" · ").map(line=><a key={line} href={"tel:"+line.replace(/\D/g,"")}>{line}</a>)}
      <a href="#chat/help">{t("District contacts","జిల్లా సంప్రదింపు వివరాలు")}</a>
    </div>
    <label>{t("Nearby help on Google Maps","గూగుల్ మ్యాప్స్‌లో దగ్గరలోని సహాయం")}
      <input value={area} onChange={e=>setArea(e.target.value)} maxLength={80} placeholder={t("Area or town (optional)","ప్రాంతం లేదా పట్టణం (ఐచ్ఛికం)")}/>
    </label>
    <div className="plan-links">
      <a href={map(office[0])} target="_blank" rel="noreferrer">{t(office[0],office[1])} ↗</a>
      <a href={map("Police station")} target="_blank" rel="noreferrer">{t("Nearby police stations","సమీప పోలీస్ స్టేషన్లు")} ↗</a>
    </div>
    {campus && <><strong>{t("Legal references","చట్ట ఆధారాలు")}</strong><div className="plan-links">
      <a href="https://bsur.bihar.gov.in/frontend/pdf/UGC%20%28Redressal%20of%20Grievances%20of%20Students%29%20Regulations%2C%202023.pdf#page=11" target="_blank" rel="noreferrer">{t("UGC student grievances 2023","యూజీసీ విద్యార్థుల ఫిర్యాదుల నిబంధనలు 2023")} ↗</a>
      <a href={references[1].replace("#page=104","#page=52")} target="_blank" rel="noreferrer">BNS §126 ↗</a>
      <a href={references[1]} target="_blank" rel="noreferrer">BNS §351 ↗</a>
      <a href="https://www.indiacode.nic.in/bitstream/123456789/20340/1/bnss%2C_2023.pdf#page=67" target="_blank" rel="noreferrer">BNSS §173 ↗</a>
    </div></>}
    {witness && <><strong>{parts[9].split("\n")[0]}</strong><div className="plan-links">
      {parts[9].split("\n").slice(1).map((name,i)=><a key={name} href={references[i]} target="_blank" rel="noreferrer">{name} ↗</a>)}
    </div></>}
  </div>
}
function Answer({ content,telugu=false }: { content: string; telugu?:boolean }) {
  const [answer, ...sources] = content.split(
    "\n\nSources · check applicability and amendments\n",
  );
  if (!sources.length) return <div>{content}</div>;
  const parts = sources.join("\n").split("\n");
  return (
    <div>
      {answer}
      <h3>{telugu?"చట్ట ఆధారాలు · వర్తించే నిబంధనలు, మార్పులు పరిశీలించండి":"Sources · check applicability and amendments"}</h3>
      {parts.map((line, i) => {
        const code = line.split(" · ")[0],
          url = parts[i + 1] || "";
        if (
          !/^(BNSS|BNS|MVA|LSA|CPA|COI|(?:AP|TG)[0-9A-F]{8})-(?:PRE|P?\d+[A-Z]{0,3})$/.test(
            code,
          ) ||
          !/^https:\/\/(cdnbbsr\.s3waas|transport\.rajasthan|www\.legislative|consumeraffairs|indiacode)\.gov\.in\//.test(
            url,
          )
        )
          return null;
        return (
          <div className="provision" key={i}>
            <a href={url} target="_blank" rel="noreferrer">
              {line} ↗
            </a>
            <LawText code={code} />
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
  const {te}=useLang();
  const [cloudReady,setCloudReady]=useState(false),[cloud,setCloud]=useState(false);
  useEffect(()=>{api<{gemini:boolean}>("providers").then(x=>setCloudReady(x.gemini)).catch(()=>setCloudReady(false))},[]);
  const [replyLanguage, chooseLanguage] = useState(
    () => localStorage.getItem("nyaya.reply") || "auto",
  );
  const { t } = useLang(),
    [open, set] = useState(false),
    [text, write] = useState(""),
    [notice, note] = useState(""),
    [draft, edit] = useState(""),
    [filing, setFiling] = useState<Filing | null>(null),
    [search, filter] = useState("");
  useEffect(() => {
    set(false);
    note("");
    filter("");
    return () => window.speechSynthesis?.cancel();
  }, [path]);
  const [readReplies, setReadReplies] = useState(false);
  function speak(value:string) {
    if(!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      note(t("Speech unavailable","వాయిస్ అందుబాటులో లేదు"));
      return;
    }
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(value);
    const telugu = /[ఀ-౿]/.test(value);
    utterance.lang = telugu ? "te-IN" : "en-IN";
    const voices = speechSynthesis.getVoices();
    const matching = voices.filter(v=>v.lang.toLowerCase().startsWith(telugu?"te":"en"));
    const selected = matching.find(v=>v.localService && v.lang===utterance.lang) ||
      matching.find(v=>v.localService) || matching.find(v=>v.lang===utterance.lang) || matching[0];
    if(telugu && voices.length && !selected) {
      note(t("No Telugu voice installed. Enable a Telugu voice in your system speech settings.","తెలుగు వాయిస్ అందుబాటులో లేదు. పరికరంలో తెలుగు వాయిస్ ఎంచుకోండి."));
      return;
    }
    if(selected) utterance.voice=selected;
    utterance.onerror=e=>{
      if(!["interrupted","canceled"].includes(e.error)) note(t("Playback unavailable. Try the speaker button.","వాయిస్ వినడానికి స్పీకర్ నొక్కండి."));
    };
    speechSynthesis.speak(utterance);
  }
  const {listening,voice,processing,voiceStatus,voiceLabel,language:micLanguage,setSpokenLanguage,partial,level}=useVoice(replyLanguage.startsWith("te") || (replyLanguage==="auto" && te) ? "te-IN":"en-IN",
    phrase=>write(previous=>[previous,phrase].filter(Boolean).join(" ").slice(0,3000)),note,path);
  useEffect(()=>setCloud(false),[path]);
  const page = path.split("/")[1] || "";
  const account = useAccount();
  const [turns, show] = useState<Turn[]>([]),
    [saved, list] = useState<Chat[]>([]),
    [chatId, select] = useState<string>(),
    [saving, save] = useState(false),
    [busy, wait] = useState(false);
  const request = useRef(0);
  const current = useRef<AbortController | null>(null);
  const [elapsed,setElapsed]=useState(0);
  useEffect(()=>{
    if (!busy) return;
    const timer=window.setInterval(()=>setElapsed(n=>n+1),1000);
    return ()=>window.clearInterval(timer);
  },[busy]);
  useEffect(()=>()=>current.current?.abort(),[]);
  function cancelReply(){
    request.current++;
    current.current?.abort();
    current.current=null;
    wait(false);
    setPreview({});
    setElapsed(0);
  }
  const last = useRef<HTMLDivElement>(null);
  function clearChat() {
    cancelReply();
    setCloud(false);
    save(false);
    show([]);
    write("");
    select(undefined);
    wait(false);
    note("");
  }
  function failed(e: unknown) {
    note((e as Error).message);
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
    if (busy) last.current?.scrollIntoView({block:"nearest"});
    else if (turns.length && !page) document.querySelector(".thread article:last-of-type")?.scrollIntoView({block:"start"});
  }, [turns, busy, page]);
  type Preview = { code?: string; title?: string; url?: string; page?: number };
  const [preview, setPreview] = useState<Preview>({});
  async function send(suggestion?:string) {
    const message = suggestion ?? text.trim();
    if (!message || busy || listening) return;
    if(suggestion)write(suggestion);
    setCloud(false);
    const seq = ++request.current;
    const controller=new AbortController();
    current.current=controller;
    setElapsed(0);
    const timeout=window.setTimeout(()=>controller.abort(),175000);
    wait(true);
    note("");
    try {
      setPreview({});
      if (!chatId && !turns.length) {
        void api<Preview>("preview", { message }, "POST", controller.signal).then((source) => {
          if (request.current === seq) setPreview(source);
        }).catch(() => {});
      }
      const r = await api<{ id?: string; reply: string; language:string; route:string }>("chat", {
        id: chatId,
        message,
        save: saving && !!account.id,
        context: chatId ? [] : turns.slice(-6).map(({role,content})=>({role,content:content.slice(0,4000)})),
        language: replyLanguage==="auto" && te ? "te" : replyLanguage, cloud,
      }, "POST", controller.signal);
      if (seq !== request.current) return;
      if(r.route.startsWith("gemini"))note("Gemini · "+t("Check sources before relying on the answer.","ఆధారాలు తనిఖీ చేయండి."));
      else if(r.route==="extract")note(t("Direct statutory text · local source","చట్టంలోని అసలు పాఠం"));
      else if(cloud)note(t("Local response · Gemini was unavailable or unnecessary.","స్థానిక సమాధానం · Gemini అవసరం లేదు లేదా అందుబాటులో లేదు."));
      if (readReplies) speak(r.reply.split("\n\nSources ·")[0]);
      select(r.id);
      show([
        ...turns,
        { role: "user", content: message },
        { role: "assistant", content: r.reply, route:r.route, language:r.language },
      ]);
      write("");
    } catch (e) {
      if (seq === request.current) {
        if(controller.signal.aborted)note(t("The request timed out. Your message is ready to retry.","సమయం ముగిసింది. మళ్లీ పంపండి."));
        else failed(e);
      }
    } finally {
      window.clearTimeout(timeout);
      if (seq === request.current) {current.current=null;wait(false);}
    }
  }
  const guides=["fir","wages","consumer","domestic","tenant"];
  const matches = saved.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase()),
  );
  const spoken =
    text.trim() || turns.at(-1)?.content.split("\n\nSources ·")[0] || "";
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
          aria-label="Close menu"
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
              if (!id) clearChat();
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
                alert((e as Error).message);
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
            aria-label="Menu"
            onClick={() => set(!open)}
          >
            <Menu />
          </button>
          <span className="flex gap-2 items-center">
            <ShieldCheck size={18} />
            {account.role ? account.role+" #"+account.id : t("Guest session", "అతిథి")}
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
                    {c.title}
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
                  setFiling(null);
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
          ) : page === "draft" ? <Guide filing={filing} setFiling={setFiling} initial={draft && filing ? filing.flow : guides.indexOf(path.split("/")[2])} draft={draft} edit={edit}/> : page === "verified" ? <Verified/> : (
            <div className="chat">
              {turns.length === 0 && !busy && (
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
                        <Plan turn={turn} draft={!!draft} />
                        {i===turns.length-1 && !busy && <FollowUps turn={turn} ask={send} disabled={listening||processing||!!text.trim()}/>}
                        {turn.content.includes("Sources ·") && (
                          <small>{turn.language==="te"?"చర్య తీసుకునే ముందు లింక్‌లోని చట్టం చూడండి.":"Check the linked law before acting."}</small>
                        )}
                      </>
                    ) : (
                      <div>{turn.content}</div>
                    )}
                  </article>
                ))}
                {busy && <article className="user"><b>{t("You","మీరు")}</b><div>{text}</div></article>}
                {busy && (
                  <article role="status">
                    {elapsed<10?t("Checking sources and preparing your answer…", "సమాధానం సిద్ధమవుతోంది…"):t("Still waiting for the model. You can check the source below if available.","సమాధానం కోసం వేచి ఉన్నాం.")} {elapsed}s
                    <button className="underline ml-3" onClick={cancelReply}>{t("Stop waiting","ఆపండి")}</button>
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
                <div className="flex flex-wrap gap-3 items-center">
                <label className="reply-language">
                  <Mic size={16}/>{t("Speak in","మాట్లాడే భాష")}
                  <select aria-label="Microphone language" value={micLanguage} disabled={listening || busy} onChange={e=>setSpokenLanguage(e.target.value)}>
                    <option value="en">English</option><option value="te">తెలుగు</option>
                  </select>
                </label>
                <label className="reply-language">
                  <Languages size={16} />
                  {t("Reply in", "సమాధానం")}
                  <select
                    aria-label="Reply language"
                    value={replyLanguage}
                    disabled={busy||listening}
                    onChange={(e) => {
                      chooseLanguage(e.target.value);
                      localStorage.setItem("nyaya.reply", e.target.value);
                    }}
                  >
                    <option value="auto">{t("Auto-detect", "ఆటో")}</option>
                    <option value="te">తెలుగు</option>
                    <option value="en">English</option>
                    <option value="te-Latn">Roman Telugu</option>
                  </select>
                </label>
                <label className="flex gap-2 items-center text-sm">
                  <input type="checkbox" checked={readReplies} disabled={busy} onChange={e=>{
                    setReadReplies(e.target.checked);
                    if (!e.target.checked) window.speechSynthesis?.cancel();
                  }}/>
                  {t("Read replies aloud","సమాధానాలు చదివి వినిపించు")}
                </label></div>
                {listening && <progress className="w-full accent-emerald-700" aria-label="Microphone level" max={100} value={level}/>}
                <textarea
                  aria-label="Message"
                  readOnly={listening}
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
                  value={busy?"":[text,partial].filter(Boolean).join(" ")}
                  onChange={(e) => {
                    write(e.target.value);
                    note("");
                  }}
                />
                {!busy && !listening && <PlaceSuggestions value={text} change={write}/>}
                <div className="row">
                  <a href="#chat/topics" onClick={reset}>
                    <Scale size={17} />
                    {t("Topics", "అంశాలు")}
                  </a>
                  <div className="flex items-center gap-4">
                    <button
                      aria-label="Read aloud"
                      disabled={listening || !spoken}
                      onClick={() => window.speechSynthesis?.speaking ? speechSynthesis.cancel() : speak(spoken)}
                    >
                      <Volume2 />
                    </button>
                    <button
                      aria-label="Microphone"
                      aria-pressed={listening}
                      disabled={busy || processing}
                      onClick={voice}
                    >
                      {listening && voiceLabel}
                      <Mic />
                    </button>
                    <button
                      className="send"
                      aria-label="Send"
                      disabled={busy || listening || !text.trim()}
                      onClick={()=>void send()}
                    >
                      <ArrowUp />
                    </button>
                  </div>
                </div>
              </div>
              <small>{t("Choose your spoken language. Tap the mic, speak and stop to review before sending. Dictation runs locally.","మాట్లాడే భాషను ఎంచుకుని మైక్ నొక్కండి. ఆపిన తర్వాత వచనాన్ని సరిచూసి పంపండి.")}</small>
              <small role="status">
                {voiceStatus || notice ||
                  t(
                    "Verify responses with a lawyer. In immediate danger call 112.",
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

