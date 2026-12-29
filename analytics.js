'use strict';
(function () {
  const config = window.DCC_ANALYTICS_CONFIG || {};
  const id = String(config.measurementId || "");
  const configured = config.approved === true && /^G-[A-Z0-9]{6,20}$/.test(id);
  const consentKey = "dcc-analytics-consent-v1";
  const modules = new Set(["email","etiquette","brightspace","assignment","syllabus","activation","campus","personal"]);
  let active = false, loaded = false, instructor = false, pageSent = false;
  const viewed = new Set();
  const canonical = window.location.origin + window.location.pathname;
  function getChoice(){ try { return localStorage.getItem(consentKey); } catch { return null; } }
  function saveChoice(choice){ try { localStorage.setItem(consentKey,choice); } catch{} }
  function canSend(){return configured && active && !instructor;}
  function emit(event, params) {
    if (!canSend()) return false;
    window.gtag("event", event, Object.assign({send_to:id,page_location:canonical,page_referrer:"",page_title:"DCC Tech #2"},params));
    return true;
  }
  function page(){if(!pageSent && emit("page_view",{}))pageSent=true;}
  function start(){
    if(!configured || instructor || active || getChoice()!=="allow")return;
    active=true;
    window["ga-disable-"+id]=false;
    if(!loaded){
      window.dataLayer=window.dataLayer||[];
      window.gtag=function(){window.dataLayer.push(arguments);};
      window.gtag("consent","default",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      window.gtag("consent","update",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      window.gtag("js",new Date());
      window.gtag("config",id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:canonical,page_referrer:"",page_title:"DCC Tech #2",cookie_flags:"SameSite=Lax;Secure",groups:"dcc"});
      const script=document.createElement("script");
      script.async=true;script.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(id);
      script.referrerPolicy="no-referrer";
      script.onerror=()=>{active=false;loaded=false;pageSent=false;updateUI("Analytics is unavailable. Training remains fully functional.");};
      document.head.appendChild(script);loaded=true;
    }
    page();
  }
  function stop(){active=false;if(configured)window["ga-disable-"+id]=true;}
  function updateUI(message){
    const panel=document.querySelector("#analytics-consent"),status=document.querySelector("#analytics-status"),allow=document.querySelector("#analytics-allow"),deny=document.querySelector("#analytics-deny");
    if(!panel||!status||!allow||!deny)return;
    status.textContent=message||(!configured?"Analytics is not configured. No tracking is active.":instructor?"Instructor mode: analytics paused.":getChoice()==="allow"?"Optional analytics enabled on this browser.":getChoice()==="deny"?"Optional analytics is off.":"Optional analytics is off until you choose to allow it.");
    allow.disabled=!configured||instructor;deny.disabled=!configured;
  }
  function init(isInstructor){
    instructor=!!isInstructor;
    const panel=document.querySelector("#analytics-consent");
    if(panel && configured && !getChoice() && !instructor)panel.hidden=false;
    if(configured && getChoice()==="allow" && !instructor)start();
    updateUI();
  }
  function setInstructor(value){
    instructor=!!value;if(instructor)stop();else start();updateUI();
  }
  function choose(choice){
    if(!configured)return;
    if(choice==="allow"){saveChoice("allow");start();}
    else {saveChoice("deny");stop();}
    updateUI();
    const panel=document.querySelector("#analytics-consent");if(panel)panel.hidden=true;
  }
  function open(){const panel=document.querySelector("#analytics-consent");if(panel){panel.hidden=false;updateUI();}}
  function moduleStart(module){
    if(!modules.has(module)||viewed.has(module))return;
    if(emit("module_start",{module_id:module}))viewed.add(module);
  }
  function moduleComplete(module){if(modules.has(module))emit("module_complete",{module_id:module});}
  function assessmentDone(score,total,passed){
    if(!Number.isInteger(score)||!Number.isInteger(total)||total<=0||score<0||score>total)return;
    emit("assessment_complete",{score_percent:Math.round(score/total*10000)/100,assessment_result:passed?"pass":"fail"});
  }
  function certificate(){return emit("certificate_generated",{});}
  function print(){return emit("certificate_print_requested",{});}
  window.DCCAnalytics=Object.freeze({init,setInstructor,choose,open,moduleStart,moduleComplete,assessmentDone,certificate,print,enabled:()=>canSend()});
  document.addEventListener("click",e=>{
    const button=e.target.closest("button");if(!button)return;
    if(button.id==="analytics-settings")open();
    if(button.id==="analytics-allow")choose("allow");
    if(button.id==="analytics-deny")choose("deny");
    if(button.id==="analytics-close"){const p=document.querySelector("#analytics-consent");if(p)p.hidden=true;}
  });
})();
