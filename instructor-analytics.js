'use strict';
(function(){
  const by=id=>document.getElementById(id);
  const moduleNames={email:"DCC Email",etiquette:"Email & classroom etiquette",brightspace:"Brightspace",assignment:"Assignment submission",syllabus:"Syllabus review",activation:"Pharos activation",campus:"Campus printing",personal:"Personal device printing"};
  const eventNames=new Set(["module_start","module_complete","assessment_complete","certificate_generated","certificate_print_requested","page_view"]);
  const num=v=>{const s=String(v??"").trim();if(s===""||s==="-"||s==="—")return null;const n=Number(s.replace(/,/g,""));return Number.isFinite(n)&&n>=0?n:null};
  const norm=s=>s.toLowerCase().trim().replace(/[^a-z0-9]/g,"");
  function parseCSV(raw){
    const rows=[];let row=[],field="",quote=false;
    for(let i=0;i<raw.length;i++){
      const c=raw[i];if(quote){if(c==='"'&&raw[i+1]==='"'){field+='"';i++;}else if(c==='"'){quote=false;}else field+=c;}
      else if(c==='"'&&field==="")quote=true;
      else if(c===','){row.push(field);field="";}
      else if(c==='\n'||c==='\r'){if(c==='\r'&&raw[i+1]==='\n')i++;row.push(field);if(row.some(v=>v.trim()))rows.push(row);row=[];field="";}
      else field+=c;
    }if(quote)throw Error("CSV contains an incomplete quoted field.");row.push(field);if(row.some(v=>v.trim()))rows.push(row);return rows;
  }
  function aggregate(raw){
    const rows=parseCSV(raw.replace(/^\uFEFF/,""));
    const aliases={name:["eventname","event"],module:["trainingmodule","moduleid","module"],result:["assessmentresult","result"],count:["eventcount","count"],score:["assessmentscorepercent","scorepercent","scorepercentsum","assessmentscoretotal"]};
    const at=rows.findIndex(r=>r.some(x=>aliases.name.includes(norm(x)))&&r.some(x=>aliases.count.includes(norm(x))));
    if(at<0)throw Error("Could not locate Event name and Event count headers.");
    const cols=Object.fromEntries(Object.entries(aliases).map(([k,v])=>[k,rows[at].findIndex(h=>v.includes(norm(h)))]));
    if(cols.module<0||cols.result<0||cols.score<0)throw Error("Include Training module, Assessment result, and Assessment score percent (sum) columns.");
    const data={starts:{},completions:{},attempts:0,passed:0,knownOutcomes:0,scoreSum:0,scoreCount:0,certificates:0,prints:0,rowCount:0,unmapped:0};
    for(const r of rows.slice(at+1)){
      const name=(r[cols.name]||"").trim().toLowerCase();if(!eventNames.has(name))continue;
      const n=num(r[cols.count]);if(n===null||!Number.isInteger(n))throw Error("Invalid Event count for "+name+".");if(!n)continue;
      data.rowCount++;const m=(r[cols.module]||"").trim().toLowerCase(),result=(r[cols.result]||"").trim().toLowerCase();
      if(name==="module_start"||name==="module_complete"){
        if(!Object.hasOwn(moduleNames,m)){data.unmapped+=n;continue;}
        const target=name==="module_start"?data.starts:data.completions;target[m]=(target[m]||0)+n;
      }else if(name==="assessment_complete"){
        data.attempts+=n;if(result==="pass"||result==="fail"){data.knownOutcomes+=n;if(result==="pass")data.passed+=n;}
        const score=num(r[cols.score]);if(score!==null){if(score>100*n+0.01)throw Error("Assessment score must be the sum of percentage values, at most 100 × event count.");data.scoreSum+=score;data.scoreCount+=n;}
      }else if(name==="certificate_generated")data.certificates+=n;
      else if(name==="certificate_print_requested")data.prints+=n;
    }if(!data.rowCount)throw Error("No recognized training-event rows found.");
    return data;
  }
  const fmt=n=>n==null?"—":new Intl.NumberFormat().format(n);
  const pct=n=>n==null?"—":n.toFixed(1)+"%";
  let report=null;
  function render(){
    let visitors=num(by("visitors").value);if(visitors!==null&&!Number.isInteger(visitors))visitors=null;
    const start=by("period-start").value,end=by("period-end").value;const validPeriod=start&&end&&start<=end;
    by("report-period").textContent=validPeriod?start+" to "+end:(start&&end?"Invalid date range":"No reporting period selected");
    by("metric-visitors").textContent=fmt(visitors);
    by("metric-completions").textContent=fmt(report?Object.values(report.completions).reduce((a,b)=>a+b,0):null);
    by("metric-score").textContent=pct(report&&report.attempts>0&&report.scoreCount===report.attempts?report.scoreSum/report.attempts:null);
    by("metric-certificates").textContent=fmt(report?.certificates);
    by("metric-attempts").textContent=fmt(report?.attempts);
    by("metric-passed").textContent=fmt(report&&report.knownOutcomes===report.attempts?report.passed:null);
    const rate=report&&report.attempts&&report.knownOutcomes===report.attempts?100*report.passed/report.attempts:null;
    by("metric-passrate").textContent=pct(rate);by("rate-bar").style.width=(rate||0)+"%";by("metric-prints").textContent=fmt(report?.prints);
    by("print-report").disabled=!report||!validPeriod;
    const chart=by("module-chart");chart.replaceChildren();
    if(!report){const p=document.createElement("p");p.className="empty-chart";p.textContent="Import an event report to see module participation.";chart.append(p);return;}
    const max=Math.max(1,...Object.values(report.starts),...Object.values(report.completions));
    for(const [id,label] of Object.entries(moduleNames)){const group=document.createElement("div");group.className="bar-group";
      const title=document.createElement("span");title.className="bar-label";title.textContent=label;group.append(title);
      for(const [k,n] of [["start",report.starts[id]||0],["complete",report.completions[id]||0]]){const row=document.createElement("div");row.className="bar-row";const track=document.createElement("div");track.className="bar-track";const bar=document.createElement("div");bar.className=k;bar.style.width=(100*n/max)+"%";track.append(bar);const count=document.createElement("span");count.textContent=fmt(n);row.setAttribute("aria-label",label+" "+k+" events: "+n);row.append(track,count);group.append(row);}
      chart.append(group);
    }
  }
  function status(message,error=false){const el=by("import-status");el.textContent=message;el.classList.toggle("error-status",error);}
  by("event-file").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5*1024*1024)throw Error("Report exceeds the 5 MB limit.");report=aggregate(await file.text());status("Imported "+report.rowCount+" aggregate rows."+ (report.unmapped?" "+report.unmapped+" module events lack a recognized module and were excluded.":"")+(report.attempts>report.scoreCount?" Assessment score is unavailable: missing score totals.":"")+(report.attempts>report.knownOutcomes?" Pass rate is unavailable: missing outcomes.":""));render();}catch(err){report=null;status(err.message,true);render();}});
  for(const id of ["visitors","period-start","period-end"])by(id).addEventListener("input",render);
  by("clear-report").addEventListener("click",()=>{report=null;for(const id of ["event-file","visitors","period-start","period-end"])by(id).value="";status("No report imported. Metrics are not available yet.");render();});
  by("sample-template").addEventListener("click",()=>{const url=URL.createObjectURL(new Blob(["event_name,module_id,assessment_result,event_count,score_percent_sum\n"],{type:"text/csv"}));const a=document.createElement("a");a.href=url;a.download="dcc-ga4-event-report-template.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  by("print-report").addEventListener("click",()=>{if(report&&!by("print-report").disabled)window.print();});
  render();
  // Pure parser access for verification only; no data or credentials are made public.
  if(typeof module!=="undefined"&&module.exports)module.exports={parseCSV,aggregate};
})();
