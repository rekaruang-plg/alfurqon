'use client';
import SchoolLogo from './school-logo';
import AccountSecurity from './account-security';
import React,{useEffect,useMemo,useState} from 'react';
export type StudentHistoryRequest={page:number;topic:string;subject:string};
const day=(v:any)=>new Date(v).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'});
const date=(v:any)=>new Date(v).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'});
export default function StudentDashboard({data,start,logout,refresh}:{data:any;start:(id:string)=>void;logout:()=>void;refresh:(menu:string,history?:StudentHistoryRequest)=>Promise<boolean>}){const [tab,T]=useState(data.studentMenu||'Jadwal ujian'),[topic,P]=useState(''),[subject,M]=useState('');const [updating,U]=useState(false),[notice,N]=useState('');const history=data.studentHistory as (StudentHistoryRequest & {hasNext:boolean;topics:string[];subjects:string[]})|undefined;
const currentTopic=history?.topic??topic,currentSubject=history?.subject??subject;
const clock=useMemo(()=>{
 const receivedAt=performance.now();
 const serverNow=Number.isFinite(data.serverNow)?data.serverNow:Date.now();
 return ()=>serverNow+performance.now()-receivedAt;
},[data]);
const [,updateClock]=useState(0);
useEffect(()=>{
 const boundaries=[
  ...data.exams.flatMap((exam:any)=>[Date.parse(exam.start),Date.parse(exam.end)]),
  ...data.attempts.filter((attempt:any)=>attempt.status==='Mengerjakan').map((attempt:any)=>attempt.deadline),
 ].filter(Number.isFinite).sort((a:number,b:number)=>a-b);
 let timer:ReturnType<typeof setTimeout>|undefined;
 function sync(){
  const now=clock();
  updateClock(value=>value+1);
  const next=boundaries.find((boundary:number)=>boundary>now);
  if(next!==undefined)timer=setTimeout(sync,Math.min(2_147_483_647,Math.max(1,next-now)));
 }
 sync();
 return ()=>clearTimeout(timer);
},[clock,data]);
const now=clock();
const refreshFailure='Data terbaru belum bisa dimuat. Daftar yang tampil berasal dari pemuatan sebelumnya.';

async function reload(menu=tab,nextHistory?:StudentHistoryRequest){
 const request=menu==='Hasil ujian'
   ?nextHistory??(menu===tab&&history?history:{page:1,topic:'',subject:''})
   :undefined;
 U(true);
 N('');
 try{
   if(!await refresh(menu,request)){N(refreshFailure);return;}
   if(menu!==tab){P('');M('');}
   T(menu);
   if(menu===tab&&!nextHistory)N('Data ujian diperbarui pukul '+new Date().toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB.');
 }catch{N(refreshFailure);}finally{U(false);}
}const attempts=data.attempts,exams=data.exams.filter((e:any)=>(!currentTopic||e.topic===currentTopic)&&(!currentSubject||e.subject===currentSubject));const today=day(now);const status=(e:any)=>{const a=attempts.find((a:any)=>a.examId===e.id);return a?.status==='Dikumpulkan'?'Selesai':a?.status==='Mengerjakan'?((a.pausedAt&&!a.securityLocked||a.deadline>now)?'Sedang berlangsung':'Selesai'):now<Date.parse(e.start)?'Belum mulai':now>=Date.parse(e.end)?'Jadwal berakhir':'Sedang berlangsung'};const table=(items:any[],results=false)=><div className="panel table-wrap"><table><thead><tr>{['Topik / ujian','Mata pelajaran','Tingkat',results?'Nilai':'Jadwal WIB','Status',...(results?[]:['Keterangan']),''].map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{items.map((e:any)=>{const a=attempts.find((a:any)=>a.examId===e.id);return <tr key={e.id}><td>{e.topic}<small>{e.title}</small></td><td>{e.subject}</td><td>{e.unit} {e.grade||''}</td><td>{results?(a?.published?a.score:'Sedang dikoreksi'):date(e.start)}</td><td>{status(e)}</td>{!results&&<td>{e.retakeReason||'—'}</td>}<td>{status(e)==='Sedang berlangsung'&&<button className="primary" onClick={()=>start(e.id)}>{a?.status==='Mengerjakan'?'Lanjutkan':'Mulai ujian'}</button>}</td></tr>})}</tbody></table>{!items.length&&<p className="muted">Belum ada ujian pada daftar ini.</p>}</div>;
return <div className="student-page"><header className="student-header"><div className="student-portal-brand"><SchoolLogo/><div><strong>Al Furqon · Portal siswa</strong><p>{data.student.name} · NIS {data.student.nis} · {data.student.unit} {data.student.className}</p></div></div><div className="student-account-actions"><AccountSecurity label="Ganti Password"/><button className="primary" onClick={logout}>Keluar</button></div></header><main className="content student-dashboard"><div className="toolbar">{['Dashboard','Jadwal ujian','Hasil ujian'].map(t=><button className={tab===t?'primary':''} key={t} disabled={updating} onClick={()=>{if(t!==tab)void reload(t);}}>{t}</button>)}<button disabled={updating} onClick={()=>void reload()}>{updating?"Memperbarui…":"Perbarui"}</button><span role="status">{updating?"Mengambil data ujian…":notice}</span></div><h1>{tab}</h1>{tab==='Dashboard'?<><div className="stats">{[[data.exams.length,'Jumlah ujian'],[attempts.filter((a:any)=>a.status==='Dikumpulkan').length,'Ujian selesai'],[attempts.filter((a:any)=>a.status==='Dikumpulkan'&&!a.published).length,'Menunggu koreksi / publikasi']].map(([n,t])=><div className="stat" key={String(t)}><span>{t}</span><strong>{n}</strong></div>)}</div><h2>Agenda ujian hari ini</h2>{table(data.exams.filter((e:any)=>day(e.start)===today||status(e)==='Sedang berlangsung'))}<h2>Notifikasi dan aktivitas</h2><section className="panel student-activity">{attempts.filter((a:any)=>a.status==='Dikumpulkan').slice().sort((a:any,b:any)=>(b.publishedAt||b.submittedAt||0)-(a.publishedAt||a.submittedAt||0)).map((a:any)=>{const e=data.exams.find((e:any)=>e.id===a.examId);return <p key={a.id}>{a.published?'Nilai ujian '+e?.subject+' sudah terbit.':'Selesai mengerjakan '+(e?.topic||'ujian')+' '+e?.subject+'.'}</p>})}{!attempts.some((a:any)=>a.status==='Dikumpulkan')&&<p>Aktivitas ujian akan muncul di sini.</p>}</section></>:<><div className="toolbar"><select aria-label="Filter topik" value={currentTopic} disabled={updating} onChange={e=>history?void reload(tab,{page:1,topic:e.target.value,subject:currentSubject}):P(e.target.value)}><option value="">Semua topik</option>{(history?.topics??Array.from(new Set(data.exams.map((e:any)=>e.topic)))).map((t:any)=><option key={t}>{t}</option>)}</select><select aria-label="Filter mapel" value={currentSubject} disabled={updating} onChange={e=>history?void reload(tab,{page:1,topic:currentTopic,subject:e.target.value}):M(e.target.value)}><option value="">Semua mapel</option>{(history?.subjects??Array.from(new Set(data.exams.map((e:any)=>e.subject)))).map((m:any)=><option key={m}>{m}</option>)}</select></div>{table(exams.filter((e:any)=>tab!=='Hasil ujian'||attempts.some((a:any)=>a.examId===e.id&&a.status==='Dikumpulkan')),tab==='Hasil ujian')}{tab==='Hasil ujian'&&history&&(history.page>1||history.hasNext)&&<nav className="toolbar" aria-label="Halaman hasil ujian"><button disabled={updating||history.page===1} onClick={()=>void reload(tab,{...history,page:history.page-1})}>Sebelumnya</button><span>Halaman {history.page}</span><button disabled={updating||!history.hasNext} onClick={()=>void reload(tab,{...history,page:history.page+1})}>Berikutnya</button></nav>}</>}</main></div>}
