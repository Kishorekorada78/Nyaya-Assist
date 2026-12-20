import {useEffect,useRef,useState} from "react";
import {Lang,useLang} from "./main";
export function Welcome(){
 const {t}=useLang();
 const ref=useRef<HTMLDialogElement>(null);
 const [step,go]=useState(0);
 const pages=[
 [t("Language","భాష"),t("Ask without sharing personal details.","వ్యక్తిగత వివరాలు చెప్పకుండా ప్రశ్న అడగండి.")],
 [t("Verified answers","ధృవీకరించిన సమాధానాలు"),t("Read the source before using an answer.","సమాధానం వాడే ముందు ఆధారం చదవండి.")],
 [t("Draft complaint","ఫిర్యాదు రాయండి"),t("Edit a draft or find nearby legal help.","ముసాయిదా సవరించండి లేదా దగ్గరలో న్యాయ సహాయం వెతకండి.")]];
 useEffect(()=>{
   const open=()=>{go(0);ref.current?.showModal()};
   if(!localStorage.getItem("nyaya.welcome"))open();
   window.addEventListener("nyaya-welcome",open);
   return ()=>window.removeEventListener("nyaya-welcome",open);
 },[]);
 return <dialog ref={ref} aria-labelledby="intro-title" className="welcome" onClose={()=>localStorage.setItem("nyaya.welcome","1")}>
 <div className="flex items-center justify-between"><Lang/><span>{step+1} / 3</span></div>
 <div aria-live="polite"><h2 id="intro-title">{pages[step][0]}</h2><p>{pages[step][1]}</p></div>
 <div className="flex flex-wrap gap-3 mt-6">
 <button className="btn outline" onClick={()=>step?go(step-1):ref.current?.close()}>{step?t("Back","వెనుకకు"):t("Skip","దాటవేయి")}</button>
 <button className="btn" onClick={()=>step<2?go(step+1):ref.current?.close()}>{step<2?t("Next","తరువాత"):t("Get started","ప్రారంభించండి")}</button></div>
 </dialog>
}
