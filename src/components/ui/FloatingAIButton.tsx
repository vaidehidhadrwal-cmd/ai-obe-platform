'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, X, Send, Bot, User, Loader2, Zap, Check, Pencil, RotateCcw,
  FileDown, Save,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  sendChatMessage, syllabusGenerateObjectives, syllabusGenerateUnitTitles,
  syllabusGenerateUnit, syllabusGenerateOutcomes, syllabusGenerateTextbooks,
  syllabusGenerateRefBooks, syllabusGenerateYoutube, syllabusExport,
  SyllabusInfo, SyllabusResult,
} from '@/lib/api';
import { useStore } from '@/lib/store';

/* ── Types ─────────────────────────────────────────────────── */
interface Msg { id: string; role: 'user' | 'assistant'; content: string; source?: string; kind?: 'syllabus' | 'form'; meta?: Record<string, unknown>; }
type Step = 'idle'|'form'|'objectives'|'unit_titles'|'unit'|'outcomes'|'textbooks'|'ref_books'|'youtube'|'done';
const LABELS: Record<string, string> = { objectives:'Course Objectives', unit_titles:'Unit Titles', outcomes:'Course Outcomes', textbooks:'Textbooks', ref_books:'Reference Books', youtube:'YouTube Resources' };

const quickSuggestions = ['✨ Create New Syllabus', 'How to improve my COs?', 'Explain CO-PO mapping', "Bloom's best practices"];

const initMsg: Msg = { id: 'init', role: 'assistant', content: "Hi! I'm your AI curriculum assistant. Ask me anything about OBE, or click **✨ Create New Syllabus** to generate a complete syllabus." };

export function FloatingAIButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>([initMsg]);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const { addToast } = useStore();

  // ── syllabus state ──
  const [step, setStep] = useState<Step>('idle');
  const [info, setInfo] = useState<SyllabusInfo|null>(null);
  const [unitIdx, setUnitIdx] = useState(0);
  const [titles, setTitles] = useState<string[]>([]);
  const titlesRef = useRef<string[]>([]);
  const [saved, setSaved] = useState({ objectives:'', unitTitlesRaw:'', units:[] as string[], outcomes:'', textbooks:'', ref_books:'', youtube:'' });

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  const push = (m: Omit<Msg,'id'>) => setMessages(p => [...p, { ...m, id: `m-${Date.now()}-${Math.random()}` }]);

  /* ── regular chat ── */
  const handleSend = useCallback(async (text: string) => {
    if (!text.trim() || busy) return;
    if (text === '✨ Create New Syllabus') {
      setStep('form');
      push({ role: 'user', content: text });
      push({ role: 'assistant', content: "Let's generate a syllabus! Fill in the details:", kind: 'form' });
      setInput(''); return;
    }
    push({ role: 'user', content: text }); setInput(''); setBusy(true);
    try {
      const r = await sendChatMessage({ message: text });
      push({ role: 'assistant', content: r.response, source: r.source });
    } catch { push({ role: 'assistant', content: 'Sorry, something went wrong.' }); }
    finally { setBusy(false); }
  }, [busy]);

  /* ── generate helper ── */
  const gen = async (s: Step, m?: Record<string,unknown>): Promise<SyllabusResult> => {
    const p = { info: info! };
    switch(s) {
      case 'objectives': return syllabusGenerateObjectives(p);
      case 'unit_titles': return syllabusGenerateUnitTitles(p);
      case 'unit': return syllabusGenerateUnit({ ...p, unit_num: (m?.unit_idx as number)+1, unit_title: m?.title as string });
      case 'outcomes': return syllabusGenerateOutcomes({ ...p, context: saved.unitTitlesRaw });
      case 'textbooks': return syllabusGenerateTextbooks(p);
      case 'ref_books': return syllabusGenerateRefBooks(p);
      case 'youtube': return syllabusGenerateYoutube(p);
      default: return { result: '', source: 'mock' };
    }
  };

  const startWorkflow = async (i: SyllabusInfo) => {
    setInfo(i); setSaved({ objectives:'', unitTitlesRaw:'', units:[], outcomes:'', textbooks:'', ref_books:'', youtube:'' });
    setStep('objectives'); setBusy(true);
    try { const r = await syllabusGenerateObjectives({ info: i }); push({ role:'assistant', content:r.result, kind:'syllabus', meta:{step:'objectives'}, source:r.source }); }
    catch { addToast({ type:'error', title:'Error', description:'Failed to generate objectives' }); }
    finally { setBusy(false); }
  };

  const approve = async (cs: Step, content: string, meta: Record<string,unknown>) => {
    setBusy(true);
    try {
      let ns: Step = 'idle'; let nm: Record<string,unknown> = {};
      if (cs === 'objectives') { setSaved(p=>({...p, objectives:content})); ns='unit_titles'; }
      else if (cs === 'unit_titles') {
        const t = content.split('\n').filter(l=>l.toUpperCase().includes('UNIT')).map(l=>l.trim());
        const parsed = t.length ? t : content.split('\n').filter(l=>l.trim()).slice(0,5).map(l=>l.trim());
        setTitles(parsed); titlesRef.current = parsed; setSaved(p=>({...p, unitTitlesRaw:content})); setUnitIdx(0);
        ns='unit'; nm={unit_idx:0, title:parsed[0]};
      } else if (cs === 'unit') {
        const idx = meta.unit_idx as number;
        setSaved(p => { const u=[...p.units]; u[idx]=content; return {...p, units:u}; });
        const next = idx+1;
        if (next < titlesRef.current.length) { setUnitIdx(next); ns='unit'; nm={unit_idx:next, title:titlesRef.current[next]}; }
        else ns='outcomes';
      } else if (cs === 'outcomes') { setSaved(p=>({...p,outcomes:content})); ns='textbooks'; }
      else if (cs === 'textbooks') { setSaved(p=>({...p,textbooks:content})); ns='ref_books'; }
      else if (cs === 'ref_books') { setSaved(p=>({...p,ref_books:content})); ns='youtube'; }
      else if (cs === 'youtube') { setSaved(p=>({...p,youtube:content})); ns='done'; }

      setStep(ns);
      if (ns === 'done') {
        push({ role:'assistant', content:'✅ Syllabus generation complete! Export to Word below.', kind:'syllabus', meta:{step:'done'} });
        addToast({ type:'success', title:'Complete', description:'All sections generated' });
      } else {
        const r = await gen(ns, nm);
        const label = ns === 'unit' ? `Unit ${(nm.unit_idx as number)+1}: ${nm.title}` : LABELS[ns];
        push({ role:'assistant', content:r.result, kind:'syllabus', meta:{step:ns,...nm,label}, source:r.source });
      }
    } catch { addToast({ type:'error', title:'Error', description:'Failed to proceed' }); }
    finally { setBusy(false); }
  };

  const regen = async (s: Step, meta: Record<string,unknown>) => {
    setBusy(true); setMessages(p => p.slice(0,-1));
    try {
      const r = await gen(s, meta);
      const label = s === 'unit' ? `Unit ${(meta.unit_idx as number)+1}: ${meta.title}` : LABELS[s];
      push({ role:'assistant', content:r.result, kind:'syllabus', meta:{step:s,...meta,label}, source:r.source });
    } catch { addToast({ type:'error', title:'Regeneration Failed', description:'Try again' }); }
    finally { setBusy(false); }
  };

  const doExport = async () => {
    if (!info) return; setBusy(true);
    try {
      const { filename } = await syllabusExport({ info, sections: saved });
      push({ role:'assistant', content:`📄 Exported: **${filename}**` });
      addToast({ type:'success', title:'Exported!', description:filename });
    } catch { addToast({ type:'error', title:'Export Failed', description:'Could not create .docx' }); }
    finally { setBusy(false); }
  };

  return (
    <>
      {/* Floating button */}
      <motion.button
        initial={{ scale: 0 }} animate={{ scale: 1 }}
        transition={{ delay: 1.5, type: 'spring', stiffness: 200 }}
        onClick={() => setIsOpen(!isOpen)}
        className={cn('fixed bottom-6 right-6 h-14 w-14 rounded-full z-50 bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow', !isOpen && 'pulse-glow')}
        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
      >
        <AnimatePresence mode="wait">
          {isOpen
            ? <motion.div key="x" initial={{rotate:-90,opacity:0}} animate={{rotate:0,opacity:1}} exit={{rotate:90,opacity:0}}><X className="h-5 w-5 text-white" /></motion.div>
            : <motion.div key="s" initial={{rotate:90,opacity:0}} animate={{rotate:0,opacity:1}} exit={{rotate:-90,opacity:0}}><Sparkles className="h-5 w-5 text-white" /></motion.div>}
        </AnimatePresence>
        {!isOpen && <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-background"><Zap className="h-3 w-3" /></span>}
      </motion.button>

      {/* Chat panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div initial={{opacity:0,y:20,scale:0.95}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:20,scale:0.95}} transition={{duration:0.2}}
            className="fixed bottom-24 right-6 w-[400px] max-h-[600px] bg-card border border-border rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-border bg-gradient-to-r from-purple-500/5 to-pink-500/5">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center"><Bot className="h-4 w-4 text-white" /></div>
                <div>
                  <h3 className="text-sm font-semibold">AI Curriculum Assistant</h3>
                  <p className="text-[10px] text-green-500 flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" /> Online — Ollama</p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 p-4 space-y-3 overflow-y-auto min-h-[200px] max-h-[400px]">
              {messages.map(msg => (
                <motion.div key={msg.id} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} className={cn('flex gap-2', msg.role==='user'?'justify-end':'justify-start')}>
                  {msg.role==='assistant' && <div className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shrink-0"><Bot className="h-3 w-3 text-white" /></div>}
                  <div className="max-w-[88%]">
                    {msg.kind==='form' ? <MiniForm onSubmit={startWorkflow} disabled={busy} />
                    : msg.kind==='syllabus' ? <MiniBlock msg={msg} isLast={messages[messages.length-1].id===msg.id} busy={busy} onApprove={approve} onRegen={regen} onExport={doExport} />
                    : <div className={cn('rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap', msg.role==='user'?'bg-primary text-primary-foreground rounded-br-md':'bg-muted rounded-bl-md')}>
                        {msg.content.split(/(\*\*[^*]+\*\*)/g).map((p,i) => p.startsWith('**')&&p.endsWith('**') ? <strong key={i}>{p.slice(2,-2)}</strong> : <span key={i}>{p}</span>)}
                      </div>}
                  </div>
                  {msg.role==='user' && <div className="h-6 w-6 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shrink-0"><User className="h-3 w-3 text-white" /></div>}
                </motion.div>
              ))}
              {busy && (
                <div className="flex gap-2">
                  <div className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shrink-0"><Bot className="h-3 w-3 text-white" /></div>
                  <div className="bg-muted rounded-2xl rounded-bl-md px-3 py-2.5 flex items-center gap-1">
                    {[0,0.15,0.3].map(d => <motion.div key={d} animate={{scale:[1,1.3,1]}} transition={{repeat:Infinity,duration:0.6,delay:d}} className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />)}
                    <span className="text-[10px] text-muted-foreground ml-1">Generating…</span>
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Quick suggestions */}
            {messages.length <= 2 && step === 'idle' && (
              <div className="px-4 pb-2 flex gap-1.5 flex-wrap">
                {quickSuggestions.map(s => (
                  <button key={s} onClick={() => handleSend(s)} disabled={busy}
                    className="text-[10px] px-2 py-1 rounded-full border border-border/50 bg-muted/50 hover:bg-primary/10 hover:text-primary transition-all disabled:opacity-50">{s}</button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="p-3 border-t border-border">
              <div className="flex items-center gap-2">
                <input value={input} onChange={e => setInput(e.target.value)} disabled={busy}
                  onKeyDown={e => { if (e.key==='Enter'&&!e.shiftKey) { e.preventDefault(); handleSend(input); } }}
                  placeholder="Ask about OBE, or create a syllabus…"
                  className="flex-1 bg-muted/50 border border-border/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50" />
                <Button size="icon" onClick={() => handleSend(input)} disabled={!input.trim()||busy}
                  className="h-9 w-9 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ── Mini sub-components for the floating panel ── */

function MiniForm({ onSubmit, disabled }: { onSubmit: (i: SyllabusInfo) => void; disabled: boolean }) {
  const [level, setLevel] = useState('Undergraduate');
  const [programme, setProgramme] = useState('B.Tech Computer Science');
  const [course, setCourse] = useState('');
  return (
    <div className="bg-muted rounded-2xl rounded-bl-md p-3 border border-border/30 space-y-2">
      {[
        { l:'Programme Level', v:level, s:setLevel, p:'e.g. Undergraduate' },
        { l:'Programme', v:programme, s:setProgramme, p:'e.g. B.Tech CSE' },
        { l:'Course Name', v:course, s:setCourse, p:'e.g. Machine Learning' },
      ].map(f => (
        <div key={f.l}>
          <label className="text-[9px] uppercase font-bold text-muted-foreground">{f.l}</label>
          <input value={f.v} onChange={e=>f.s(e.target.value)} placeholder={f.p}
            className="w-full bg-background border border-border/50 rounded-lg px-2.5 py-1 text-xs mt-0.5 focus:ring-1 ring-primary/30 outline-none" />
        </div>
      ))}
      <Button className="w-full h-7 text-[10px]" disabled={!course.trim()||disabled} onClick={() => onSubmit({level,programme,course})}>
        <Sparkles className="h-3 w-3 mr-1" /> Start Generating
      </Button>
    </div>
  );
}

function MiniBlock({ msg, isLast, busy, onApprove, onRegen, onExport }: {
  msg: Msg; isLast: boolean; busy: boolean;
  onApprove: (s:Step,c:string,m:Record<string,unknown>)=>void;
  onRegen: (s:Step,m:Record<string,unknown>)=>void;
  onExport: ()=>void;
}) {
  const s = (msg.meta?.step ?? 'idle') as Step;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(msg.content);
  useEffect(() => { setDraft(msg.content); setEditing(false); }, [msg.content]);

  const label = (msg.meta?.label as string) || LABELS[s] || s;

  if (s === 'done') {
    return (
      <div className="bg-gradient-to-br from-green-500/10 to-blue-500/10 rounded-2xl rounded-bl-md p-3 border border-green-500/20 space-y-2">
        <div className="flex items-center gap-1.5 text-green-600 font-bold text-xs"><Check className="h-4 w-4" /> Complete</div>
        <p className="text-[11px] text-muted-foreground">{msg.content}</p>
        <Button className="w-full h-7 text-[10px] bg-green-600 hover:bg-green-700 text-white" onClick={onExport} disabled={busy}>
          <FileDown className="h-3 w-3 mr-1" /> Export .docx
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-muted rounded-2xl rounded-bl-md border border-border/30 overflow-hidden">
      <div className="bg-muted/50 border-b border-border/30 px-3 py-1.5 flex items-center justify-between">
        <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
        {msg.source && <Badge variant="outline" className="text-[8px] h-3.5 px-1 bg-background"><Zap className="h-2 w-2 mr-0.5" />{msg.source}</Badge>}
      </div>
      <div className="p-3">
        {editing
          ? <textarea value={draft} onChange={e=>setDraft(e.target.value)} className="w-full min-h-[100px] bg-background border border-border/50 rounded-lg p-2 text-[11px] focus:ring-1 ring-primary/20 outline-none resize-y font-mono" />
          : <div className="text-[11px] leading-relaxed whitespace-pre-wrap max-h-[180px] overflow-y-auto">{draft}</div>}
        {isLast && !busy && (
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-border/20">
            {editing
              ? <Button size="sm" className="h-6 text-[10px] px-2" onClick={()=>setEditing(false)}><Save className="h-2.5 w-2.5 mr-1" />Save</Button>
              : <Button size="sm" variant="outline" className="h-6 text-[10px] px-2" onClick={()=>setEditing(true)}><Pencil className="h-2.5 w-2.5 mr-1" />Edit</Button>}
            <Button size="sm" className="h-6 text-[10px] px-2 bg-green-600 hover:bg-green-700 text-white ml-auto" onClick={()=>onApprove(s,draft,msg.meta as Record<string,unknown>)}>
              <Check className="h-2.5 w-2.5 mr-1" />Approve
            </Button>
            <Button size="sm" variant="ghost" className="h-6 text-[10px] px-1.5" onClick={()=>onRegen(s,msg.meta as Record<string,unknown>)}><RotateCcw className="h-2.5 w-2.5" /></Button>
          </div>
        )}
      </div>
    </div>
  );
}
