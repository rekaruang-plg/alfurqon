'use client';

import {useState} from 'react';
import AppDialog from './app-dialog';

type RevisionQuestion={id:string;number:number;points:number;type:string};
type Preview={previewKey:string;number:number;oldPoints:number;nextPoints:number;count:number;published:number;needsReview:number;changedScores:number};
type Run=(action:string,payload:unknown,message?:string)=>Promise<any>;

export default function ExamPointRevision({examId,questions,run,onClose,onApplied}:{
  examId:string;questions:RevisionQuestion[];run:Run;onClose:()=>void;onApplied:()=>void;
}){
  const [questionId,setQuestionId]=useState('');
  const [points,setPoints]=useState('');
  const [preview,setPreview]=useState<Preview|null>(null);
  const [reopen,setReopen]=useState(false);
  const [busy,setBusy]=useState(false);
  const selected=questions.find(q=>q.id===questionId);
  const nextPoints=Number(points);
  const invalidate=()=>{setPreview(null);setReopen(false);};
  async function previewChange(){
    setBusy(true);
    invalidate();
    try{
      const result=await run('previewPointRevision',{examId,questionId,points:nextPoints});
      if(result)setPreview(result);
    }finally{setBusy(false);}
  }
  async function apply(){
    if(!preview)return;
    setBusy(true);
    try{
      const result=await run('applyPointRevision',{
        examId,questionId,points:nextPoints,previewKey:preview.previewKey,reopenPublished:reopen,
      },'Revisi poin berhasil diterapkan');
      if(result)onApplied();
      else invalidate();
    }finally{setBusy(false);}
  }

  return <AppDialog title="Revisi poin soal" onClose={()=>{if(!busy)onClose();}}>
    {!questions.length&&<p>Tidak ada soal dengan poin awal yang sama untuk semua peserta pada jadwal ini.</p>}
    <label className="field">Soal sesuai urutan paket ujian
      <select disabled={busy||!questions.length} value={questionId} onChange={event=>{setQuestionId(event.target.value);setPoints('');invalidate();}}>
        <option value="">Pilih soal</option>
        {questions.map(q=><option key={q.id} value={q.id}>Soal {q.number} · {q.type} · {q.points} poin</option>)}
      </select>
    </label>
    {selected&&<label className="field">Poin maksimal baru
      <input type="number" step="any" min="0" max="1000000" disabled={busy} value={points}
        onChange={event=>{setPoints(event.target.value);invalidate();}} />
    </label>}
    {preview&&<div className="notice" role="status">
      <p><strong>Soal {preview.number} · {preview.oldPoints} → {preview.nextPoints} poin</strong></p>
      <p>{preview.count} siswa dihitung ulang · {preview.changedScores} nilai akhir berubah · {preview.needsReview} perlu ditinjau.</p>
      {!!preview.published&&<label className="check-inline">
        <input type="checkbox" checked={reopen} disabled={busy} onChange={event=>setReopen(event.target.checked)} />
        Buka koreksi ulang untuk {preview.published} nilai yang sudah terbit. Nilai akan disembunyikan sampai dipublikasikan kembali.
      </label>}
    </div>}
    <div className="dialog-actions">
      <button disabled={busy} onClick={onClose}>Batal</button>
      {preview?<button className="primary" disabled={busy||!!preview.published&&!reopen} onClick={apply}>
        {preview.published?'Buka koreksi ulang & terapkan':'Terapkan revisi'}
      </button>:<button className="primary" disabled={busy||!selected||!Number.isFinite(nextPoints)||nextPoints<=0||nextPoints>1000000||nextPoints===selected.points} onClick={previewChange}>
        Pratinjau perubahan
      </button>}
    </div>
  </AppDialog>;
}
