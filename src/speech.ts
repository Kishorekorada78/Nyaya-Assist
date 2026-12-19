// Prefer a device-local voice. Never send text to hosted speech providers.
let sound:HTMLAudioElement|null=null;
let generation=0;
export function stopSpeaking(){
  generation++;
  window.speechSynthesis?.cancel();
  if(sound){sound.pause();URL.revokeObjectURL(sound.src);sound=null}
}
export function speaking(){return !!sound || window.speechSynthesis?.speaking}
export function say(value:string,locale:string,error:()=>void){
  stopSpeaking();
  const current=generation;
  const language=/[\u0900-\u097f]/.test(value)?"hi":/[\u0b80-\u0bff]/.test(value)?"ta":/[\u0c00-\u0c7f]/.test(value)?"te":locale;
  const voice=window.speechSynthesis?.getVoices().find(v=>v.localService && v.lang.split("-")[0]===language);
  async function offline(){
    if(current!==generation)return;
    try {
      const response=await fetch("/api/speak",{method:"POST",headers:{"Content-Type":"application/json","X-Nyaya":"1"},
        body:JSON.stringify({language,text:value.slice(0,700)})});
      if(!response.ok)throw Error();
      const blob=await response.blob();
      if(current!==generation)return;
      const audio=new Audio(URL.createObjectURL(blob));
      sound=audio;
      audio.onended=()=>{URL.revokeObjectURL(audio.src);if(sound===audio)sound=null};
      await audio.play();
    } catch {if(current===generation){stopSpeaking();error()}}
  }
  if(!voice){void offline();return}
  const u=new SpeechSynthesisUtterance(value);
  u.lang=language+"-IN";
  u.voice=voice;
  u.onerror=e=>{if(!["interrupted","canceled"].includes(e.error))void offline()};
  speechSynthesis.speak(u);
}
