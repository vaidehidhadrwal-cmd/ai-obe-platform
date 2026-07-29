'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Send, Bot, User, Loader2, Copy, Check,
  RotateCcw, Pencil, ThumbsUp, Zap, FileDown, Save,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

/* ── Types ─────────────────────────────────────────────────────── */

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  source?: string;
  kind?: 'text' | 'syllabus-block' | 'info-form';
  meta?: Record<string, unknown>;
}

type Step =
  | 'idle' | 'form' | 'objectives' | 'unit_titles'
  | 'unit' | 'outcomes' | 'textbooks' | 'ref_books'
  | 'youtube' | 'done';

const STEP_LABELS: Record<string, string> = {
  objectives: 'Course Objectives',
  unit_titles: 'Unit Titles',
  unit: 'Unit Content',
  outcomes: 'Course Outcomes',
  textbooks: 'Suggested Textbooks',
  ref_books: 'Reference Books',
  youtube: 'YouTube Resources',
};

const quickPrompts = [
  '✨ Create New Syllabus',
  'Generate COs for Data Mining',
  'Map COs to POs for CS301',
  "Analyze Bloom's distribution",
];

const welcomeMsg: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: "Hello! I'm your AI curriculum assistant powered by Ollama. I can help you generate Course Outcomes, map COs to POs, analyze Bloom's taxonomy, and **create complete syllabi**. How can I help you today?",
  timestamp: new Date(),
  source: 'system',
};

/* ── Main Component ────────────────────────────────────────────── */

export function AIAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMsg]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const { addToast } = useStore();

  // ── Syllabus workflow state ──
  const [step, setStep] = useState<Step>('idle');
  const [info, setInfo] = useState<SyllabusInfo | null>(null);
  const [unitIdx, setUnitIdx] = useState(0);
  const [titles, setTitles] = useState<string[]>([]);
  const titlesRef = useRef<string[]>([]);
  const [saved, setSaved] = useState({
    objectives: '', unitTitlesRaw: '', units: [] as string[],
    outcomes: '', textbooks: '', ref_books: '', youtube: '',
  });

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  /* ── helpers ── */
  const push = (m: Omit<ChatMessage, 'id' | 'timestamp'>) =>
    setMessages(p => [...p, { ...m, id: `m-${Date.now()}-${Math.random()}`, timestamp: new Date() }]);
  const popLast = () => setMessages(p => p.slice(0, -1));

  /* ── regular chat ── */
  const sendChat = useCallback(async (text: string) => {
    if (!text.trim() || busy) return;

    if (text === '✨ Create New Syllabus') {
      setStep('form');
      push({ role: 'user', content: text });
      push({ role: 'assistant', content: "Great! Let's build a new syllabus.", kind: 'info-form' });
      setInput('');
      return;
    }

    push({ role: 'user', content: text });
    setInput('');
    setBusy(true);
    try {
      const r = await sendChatMessage({ message: text });
      push({ role: 'assistant', content: r.response, source: r.source });
      if (r.source === 'ollama') addToast({ type: 'success', title: 'AI Response', description: 'Powered by Ollama' });
    } catch {
      push({ role: 'assistant', content: 'Sorry, something went wrong. Please try again.', source: 'error' });
    } finally { setBusy(false); }
  }, [busy, addToast]);

  /* ── generate one section via the right endpoint ── */
  const generate = async (s: Step, meta?: Record<string, unknown>): Promise<SyllabusResult> => {
    const p = { info: info! };
    switch (s) {
      case 'objectives': return syllabusGenerateObjectives(p);
      case 'unit_titles': return syllabusGenerateUnitTitles(p);
      case 'unit': return syllabusGenerateUnit({ ...p, unit_num: (meta?.unit_idx as number) + 1, unit_title: meta?.title as string });
      case 'outcomes': return syllabusGenerateOutcomes({ ...p, context: saved.unitTitlesRaw });
      case 'textbooks': return syllabusGenerateTextbooks(p);
      case 'ref_books': return syllabusGenerateRefBooks(p);
      case 'youtube': return syllabusGenerateYoutube(p);
      default: return { result: '', source: 'mock' };
    }
  };

  /* ── kick off the workflow ── */
  const startWorkflow = async (i: SyllabusInfo) => {
    setInfo(i);
    setSaved({ objectives: '', unitTitlesRaw: '', units: [], outcomes: '', textbooks: '', ref_books: '', youtube: '' });
    setStep('objectives');
    setBusy(true);
    try {
      const r = await syllabusGenerateObjectives({ info: i });
      push({ role: 'assistant', content: r.result, kind: 'syllabus-block', meta: { step: 'objectives' }, source: r.source });
    } catch { addToast({ type: 'error', title: 'Error', description: 'Failed to generate objectives' }); }
    finally { setBusy(false); }
  };

  /* ── approve a block (the core state machine) ── */
  const approve = async (currentStep: Step, content: string, meta: Record<string, unknown>) => {
    setBusy(true);
    const i = info!;
    try {
      let nextStep: Step = 'idle';
      let nextMeta: Record<string, unknown> = {};

      if (currentStep === 'objectives') {
        setSaved(p => ({ ...p, objectives: content }));
        nextStep = 'unit_titles';
      } else if (currentStep === 'unit_titles') {
        const parsed = content.split('\n').filter(l => l.toUpperCase().includes('UNIT')).map(l => l.trim());
        const t = parsed.length ? parsed : content.split('\n').filter(l => l.trim()).slice(0, 5).map(l => l.trim());
        setTitles(t);
        titlesRef.current = t;
        setSaved(p => ({ ...p, unitTitlesRaw: content }));
        setUnitIdx(0);
        nextStep = 'unit';
        nextMeta = { unit_idx: 0, title: t[0] };
      } else if (currentStep === 'unit') {
        const idx = meta.unit_idx as number;
        setSaved(p => { const u = [...p.units]; u[idx] = content; return { ...p, units: u }; });
        const next = idx + 1;
        if (next < titlesRef.current.length) {
          setUnitIdx(next);
          nextStep = 'unit';
          nextMeta = { unit_idx: next, title: titlesRef.current[next] };
        } else {
          nextStep = 'outcomes';
        }
      } else if (currentStep === 'outcomes') {
        setSaved(p => ({ ...p, outcomes: content }));
        nextStep = 'textbooks';
      } else if (currentStep === 'textbooks') {
        setSaved(p => ({ ...p, textbooks: content }));
        nextStep = 'ref_books';
      } else if (currentStep === 'ref_books') {
        setSaved(p => ({ ...p, ref_books: content }));
        nextStep = 'youtube';
      } else if (currentStep === 'youtube') {
        setSaved(p => ({ ...p, youtube: content }));
        nextStep = 'done';
      }

      setStep(nextStep);
      if (nextStep === 'done') {
        push({ role: 'assistant', content: '✅ Syllabus generation complete! Review your sections above, then export to Word.', kind: 'syllabus-block', meta: { step: 'done' } });
        addToast({ type: 'success', title: 'Complete', description: 'All sections generated' });
      } else {
        const r = await generate(nextStep, nextMeta);
        const label = nextStep === 'unit' ? `Unit ${(nextMeta.unit_idx as number) + 1}: ${nextMeta.title}` : STEP_LABELS[nextStep];
        push({ role: 'assistant', content: r.result, kind: 'syllabus-block', meta: { step: nextStep, ...nextMeta, label }, source: r.source });
      }
    } catch { addToast({ type: 'error', title: 'Workflow Error', description: 'Failed to proceed' }); }
    finally { setBusy(false); }
  };

  /* ── regenerate current block ── */
  const regenerate = async (s: Step, meta: Record<string, unknown>) => {
    setBusy(true);
    popLast();
    try {
      const r = await generate(s, meta);
      const label = s === 'unit' ? `Unit ${(meta.unit_idx as number) + 1}: ${meta.title}` : STEP_LABELS[s];
      push({ role: 'assistant', content: r.result, kind: 'syllabus-block', meta: { step: s, ...meta, label }, source: r.source });
    } catch { addToast({ type: 'error', title: 'Regeneration Failed', description: 'Try again' }); }
    finally { setBusy(false); }
  };

  /* ── export ── */
  const doExport = async () => {
    if (!info) return;
    setBusy(true);
    try {
      const { file_path, filename } = await syllabusExport({ info, sections: saved });
      push({ role: 'assistant', content: `📄 Exported: **${filename}**\nPath: \`${file_path}\`` });
      addToast({ type: 'success', title: 'Exported!', description: filename });
    } catch { addToast({ type: 'error', title: 'Export Failed', description: 'Could not create .docx' }); }
    finally { setBusy(false); }
  };

  /* ── render helpers ── */
  const renderMd = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>
  );

  /* ── JSX ── */
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.4 }}>
      <Card className="border-border/50 overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <CardTitle className="text-lg">AI Curriculum Assistant ✨</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Chat, generate syllabi, or get suggestions</p>
              </div>
            </div>
            <Badge variant="outline" className="text-[10px] gap-1 border-green-500/30 text-green-600">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" /> Online
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Quick prompts */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
            {quickPrompts.map(p => (
              <button key={p} onClick={() => sendChat(p)} disabled={busy}
                className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border border-border/50 bg-muted/50 hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-all whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              >{p}</button>
            ))}
          </div>

          {/* Messages */}
          <div className="h-[420px] overflow-y-auto space-y-4 pr-1">
            <AnimatePresence>
              {messages.map(msg => (
                <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
                  className={cn('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  {msg.role === 'assistant' && (
                    <div className="h-7 w-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="h-3.5 w-3.5 text-white" />
                    </div>
                  )}
                  <div className="max-w-[90%] space-y-1">
                    {msg.kind === 'info-form' ? (
                      <InfoForm onSubmit={startWorkflow} disabled={busy} />
                    ) : msg.kind === 'syllabus-block' ? (
                      <SylBlock msg={msg} isLast={messages[messages.length - 1].id === msg.id}
                        busy={busy} onApprove={approve} onRegen={regenerate} onExport={doExport} />
                    ) : (
                      <div className={cn('rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
                        msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-muted rounded-bl-md border border-border/30')}>
                        {renderMd(msg.content)}
                      </div>
                    )}
                    {msg.role === 'assistant' && !msg.kind && msg.id !== 'welcome' && (
                      <div className="flex items-center gap-1 pl-1">
                        <button onClick={() => { navigator.clipboard.writeText(msg.content); setCopiedId(msg.id); setTimeout(() => setCopiedId(null), 2000); }}
                          className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground" title="Copy">
                          {copiedId === msg.id ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                        </button>
                        {msg.source && <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 ml-1 border-purple-500/20 text-purple-500"><Zap className="h-2 w-2 mr-0.5" />{msg.source}</Badge>}
                      </div>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="h-3.5 w-3.5 text-white" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {busy && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 items-start">
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shrink-0">
                  <Bot className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-1.5">
                  {[0, 0.15, 0.3].map(d => (
                    <motion.div key={d} animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: d }}
                      className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
                  ))}
                  <span className="text-xs text-muted-foreground ml-2">Generating with Ollama…</span>
                </div>
              </motion.div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <div className="flex items-end gap-2 pt-2 border-t border-border/50">
            <textarea value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(input); } }}
              placeholder="Ask about COs, POs, Bloom's taxonomy, curriculum…" rows={1}
              className="flex-1 resize-none rounded-xl border border-border/50 bg-muted/30 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 placeholder:text-muted-foreground/50"
              style={{ minHeight: 40, maxHeight: 120 }} />
            <Button size="icon" className="h-10 w-10 shrink-0 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md"
              onClick={() => sendChat(input)} disabled={!input.trim() || busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   Sub-components
   ═══════════════════════════════════════════════════════════════════ */

function InfoForm({ onSubmit, disabled }: { onSubmit: (i: SyllabusInfo) => void; disabled: boolean }) {
  const [level, setLevel] = useState('Undergraduate');
  const [programme, setProgramme] = useState('B.Tech Computer Science');
  const [course, setCourse] = useState('');
  return (
    <div className="bg-muted rounded-2xl rounded-bl-md p-4 border border-border/30 space-y-3 shadow-sm">
      {[
        { label: 'Programme Level', val: level, set: setLevel, ph: 'e.g. Undergraduate' },
        { label: 'Programme', val: programme, set: setProgramme, ph: 'e.g. B.Tech CSE' },
        { label: 'Course Name', val: course, set: setCourse, ph: 'e.g. Machine Learning' },
      ].map(f => (
        <div key={f.label} className="space-y-1.5">
          <label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">{f.label}</label>
          <input value={f.val} onChange={e => f.set(e.target.value)} placeholder={f.ph}
            className="w-full bg-background border border-border/50 rounded-lg px-3 py-1.5 text-sm focus:ring-1 ring-primary/30 outline-none" />
        </div>
      ))}
      <Button className="w-full h-8 text-xs" disabled={!course.trim() || disabled}
        onClick={() => onSubmit({ level, programme, course })}>
        <Sparkles className="h-3 w-3 mr-1.5" /> Start Generating Syllabus
      </Button>
    </div>
  );
}

function SylBlock({ msg, isLast, busy, onApprove, onRegen, onExport }: {
  msg: ChatMessage;
  isLast: boolean;
  busy: boolean;
  onApprove: (s: Step, c: string, m: Record<string, unknown>) => void;
  onRegen: (s: Step, m: Record<string, unknown>) => void;
  onExport: () => void;
}) {
  const s = (msg.meta?.step ?? 'idle') as Step;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(msg.content);

  // Keep draft in sync when msg.content changes (e.g. after regenerate)
  useEffect(() => { setDraft(msg.content); setEditing(false); }, [msg.content]);

  const label = (msg.meta?.label as string) || STEP_LABELS[s] || s;
  const showActions = isLast && !busy && s !== 'done';
  const displayText = editing ? draft : draft; // always show latest draft

  if (s === 'done') {
    return (
      <div className="bg-gradient-to-br from-green-500/10 to-blue-500/10 rounded-2xl rounded-bl-md p-5 border border-green-500/20 shadow-lg space-y-3">
        <div className="flex items-center gap-2 text-green-600 font-bold text-sm"><Check className="h-5 w-5" /> Generation Complete</div>
        <p className="text-sm text-muted-foreground">{msg.content}</p>
        <Button className="w-full bg-green-600 hover:bg-green-700 text-white gap-2 shadow-md" onClick={onExport} disabled={busy}>
          <FileDown className="h-4 w-4" /> Export to Word (.docx)
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-muted rounded-2xl rounded-bl-md border border-border/30 overflow-hidden shadow-sm">
      {/* Header */}
      <div className="bg-muted/50 border-b border-border/30 px-4 py-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
        {msg.source && <Badge variant="outline" className="text-[9px] bg-background"><Zap className="h-2 w-2 mr-0.5" />{msg.source}</Badge>}
      </div>

      {/* Content */}
      <div className="p-4">
        {editing ? (
          <textarea value={draft} onChange={e => setDraft(e.target.value)}
            className="w-full min-h-[140px] bg-background border border-border/50 rounded-xl p-3 text-sm focus:ring-2 ring-primary/20 outline-none resize-y font-mono leading-relaxed" />
        ) : (
          <div className="text-sm leading-relaxed whitespace-pre-wrap">{displayText}</div>
        )}

        {showActions && (
          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border/20 flex-wrap">
            {editing ? (
              <Button size="sm" className="h-8 text-xs px-3 gap-1.5" onClick={() => setEditing(false)}>
                <Save className="h-3 w-3" /> Save Changes
              </Button>
            ) : (
              <Button size="sm" variant="outline" className="h-8 text-xs px-3 gap-1.5" onClick={() => setEditing(true)}>
                <Pencil className="h-3 w-3" /> Edit
              </Button>
            )}
            <Button size="sm" className="h-8 text-xs px-3 bg-green-600 hover:bg-green-700 text-white gap-1.5 ml-auto"
              onClick={() => onApprove(s, draft, msg.meta as Record<string, unknown>)}>
              <Check className="h-3 w-3" /> Approve & Continue
            </Button>
            <Button size="sm" variant="ghost" className="h-8 text-xs px-2 text-muted-foreground hover:text-foreground"
              onClick={() => onRegen(s, msg.meta as Record<string, unknown>)} title="Regenerate">
              <RotateCcw className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
