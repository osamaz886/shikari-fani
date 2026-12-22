import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  Camera,
  Check,
  Copy,
  FileText,
  FileUp,
  Files,
  ImagePlus,
  Loader2,
  MessageSquare,
  Moon,
  PanelRight,
  PenLine,
  BookOpen,
  GraduationCap,
  Zap,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Sigma,
  Square,
  Sun,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { MATH_SYMBOLS } from '../data/curriculum';
import { UI_COPY } from '../data/i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type {
  ChatMessage,
  ChatSession,
  Dialect,
  SavedSolution,
  SolveMode,
  SubjectId,
} from '../types';
import { prepareImageForUpload, type PreparedImage } from '../utils/image';
import { formatFileSize, preparePdfForUpload, type PreparedDocument } from '../utils/pdf';
import { shareAppWithCard } from '../utils/shareCard';
import { ContactCard } from './ContactCard';
import { ImageCropper } from './ImageCropper';
import { PdfPreview, type PdfPreviewData } from './PdfPreview';
import { MathText, parseSolutionText, SolutionCardBody, textDirection } from './MathText';

interface SolverViewProps {
  dialect: Dialect;
  onDialectChange: (dialect: Dialect) => void;
  subject: SubjectId;
  onSubjectChange: (subject: SubjectId) => void;
  sessions: ChatSession[];
  activeSessionId: string | null;
  mode: SolveMode;
  onModeChange: (mode: SolveMode) => void;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
  onUpdateSessions: (updater: (prev: ChatSession[]) => ChatSession[]) => void;
  savedSolutions: SavedSolution[];
  onToggleSaveSolution: (item: Omit<SavedSolution, 'id' | 'savedAt'>, matchKey: string) => void;
  historyDrawerOpen: boolean;
  onOpenHistoryDrawer: () => void;
  onCloseHistoryDrawer: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
}

// Loaded only when needed, so the app itself stays fast
const PdfPagePicker = lazy(() => import('./PdfPagePicker'));

// Inputs of each answer, so it can be solved again in another mode or dialect
const lastInputs = new Map<string, { image: PreparedImage | null; doc: PreparedDocument | null }>();

const MODE_ORDER: SolveMode[] = ['fani', 'wazari', 'detailed'];

function ModeIcon({ mode }: { mode: SolveMode }) {
  const Icon = mode === 'fani' ? Zap : mode === 'wazari' ? GraduationCap : BookOpen;
  return <Icon className="w-3.5 h-3.5" />;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
  } catch {
    return '';
  }
}

function makeTitle(text: string, fallback: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.length > 44 ? `${clean.slice(0, 44)}…` : clean;
}

function solutionKey(question: string, answer: string): string {
  return `${question.trim().slice(0, 120)}::${answer.trim().slice(0, 120)}`;
}

export const SolverView: React.FC<SolverViewProps> = ({
  dialect,
  onDialectChange,
  subject,
  onSubjectChange,
  sessions,
  activeSessionId,
  mode,
  onModeChange,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onUpdateSessions,
  savedSolutions,
  onToggleSaveSolution,
  historyDrawerOpen,
  onOpenHistoryDrawer,
  onCloseHistoryDrawer,
  isDark,
  onToggleTheme,
  pendingPrompt,
  onConsumePendingPrompt,
}) => {
  const t = UI_COPY[dialect];
  const isOnline = useOnlineStatus();

  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<PreparedImage | null>(null);
  const [attachedPdf, setAttachedPdf] = useState<PreparedDocument | null>(null);
  // Keeps the last uploaded PDF in memory per session so students can ask follow-up questions
  const [sessionPdfs, setSessionPdfs] = useState<Record<string, PreparedDocument>>({});
  const [pickerFile, setPickerFile] = useState<File | null>(null);
  // Original PDF of the current attachment, so pages can be re-chosen
  const [sourcePdf, setSourcePdf] = useState<File | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [pdfPreview, setPdfPreview] = useState<PdfPreviewData | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [shareBusy, setShareBusy] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'question'; sessionId: string; messageIds: string[] }
    | { kind: 'session'; sessionId: string }
    | null
  >(null);

  const dragCounterRef = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  );

  const activeSessionPdf = activeSessionId ? sessionPdfs[activeSessionId] ?? null : null;

  const savedKeys = useMemo(
    () => new Set(savedSolutions.map((s) => solutionKey(s.question, s.answer))),
    [savedSolutions],
  );

  const filteredSessions = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.messages.some((m) => m.text.toLowerCase().includes(q)),
    );
  }, [sessions, historySearch]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 148)}px`;
  }, [input]);

  useEffect(() => {
    if (activeSession?.messages.length) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeSession?.messages.length, isStreaming]);

  useEffect(() => {
    if (pendingPrompt) {
      const prompt = pendingPrompt;
      onConsumePendingPrompt();
      if (isOnline) {
        void sendMessage(prompt, null, null, mode);
      } else {
        setInput(prompt);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const insertSymbol = (text: string, offset = 0) => {
    const el = textareaRef.current;
    if (!el) {
      setInput((prev) => prev + text);
      return;
    }
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const next = input.slice(0, start) + text + input.slice(end);
    setInput(next);
    const caret = Math.max(0, start + text.length + offset);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  };

  const attachImage = async (file: File) => {
    setCropFile(null);
    try {
      const prepared = await prepareImageForUpload(file);
      setAttachedImage(prepared);
      setAttachedPdf(null);
      textareaRef.current?.focus();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.pdfReadError);
    }
  };

  const processIncomingFile = async (file: File) => {
    setUploadError(null);
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    try {
      if (isPdf) {
        setSourcePdf(file);
        setPickerFile(file);
      } else if (file.type.startsWith('image/')) {
        setCropFile(file);
      } else {
        await attachImage(file);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.pdfReadError);
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await processIncomingFile(file);
  };

  const handlePdfChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await processIncomingFile(file);
  };

  const handleDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragCounterRef.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processIncomingFile(file);
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const detachSessionPdf = () => {
    if (!activeSessionId) return;
    setSessionPdfs((prev) => {
      const next = { ...prev };
      delete next[activeSessionId];
      return next;
    });
  };

  const sendMessage = async (
    overrideText?: string,
    overrideImage?: PreparedImage | null,
    overridePdf?: PreparedDocument | null,
    overrideMode?: SolveMode,
    redo?: { msgId: string; dialect: Dialect },
  ) => {
    if (isStreaming) return;
    const lang = redo?.dialect ?? dialect;
    const text = (overrideText !== undefined ? overrideText : input).trim();
    const img = overrideImage !== undefined ? overrideImage : attachedImage;
    const newPdf = overridePdf !== undefined ? overridePdf : attachedPdf;
    const activeMode = overrideMode ?? mode;
    // The model detects the subject itself from the question
    const activeSubject: SubjectId = 'general';

    // Reuse session PDF on follow-up questions if user didn't attach a fresh image/pdf
    const docToSend: PreparedDocument | null = newPdf ?? (!img && !redo ? activeSessionPdf : null);
    const displayDoc = newPdf ?? null;

    if (!text && !img && !newPdf && !redo) return;
    if (!isOnline) {
      setUploadError(t.offlineSolveError);
      return;
    }

    setUploadError(null);
    if (overrideText === undefined) setInput('');
    if (overrideImage === undefined) setAttachedImage(null);
    if (overridePdf === undefined) setAttachedPdf(null);
    if (overrideMode) onModeChange(overrideMode);

    const now = Date.now();
    const userMsg: ChatMessage = {
      id: `u-${now}`,
      role: 'user',
      text,
      mode: activeMode,
      subject: activeSubject,
      dialect: lang,
      image: img ? { mimeType: img.mimeType, previewUrl: img.previewUrl } : undefined,
      document: displayDoc
        ? { name: displayDoc.name, size: displayDoc.size, mimeType: displayDoc.mimeType }
        : undefined,
      createdAt: now,
    };
    const assistantMsgId = redo?.msgId ?? `a-${now + 1}`;
    lastInputs.set(assistantMsgId, { image: img, doc: docToSend });
    const variantKey = `${activeMode}|${lang}`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      mode: activeMode,
      subject: activeSubject,
      dialect: lang,
      createdAt: now + 1,
      streaming: true,
    };

    let targetSessionId = activeSessionId;
    const priorHistory: Array<{ role: 'user' | 'assistant'; text: string }> = activeSession
      ? activeSession.messages
          .slice(0, redo ? Math.max(0, activeSession.messages.findIndex((m) => m.id === redo.msgId) - 1) : undefined)
          .filter((m) => !m.error && !m.streaming && m.text.trim())
          .slice(-8)
          .map((m) => ({ role: m.role, text: m.text }))
      : [];

    const fallbackTitle = displayDoc ? displayDoc.name : img ? t.questionByImage : t.newQuestion;

    if (redo && targetSessionId) {
      const sid = targetSessionId;
      onUpdateSessions((prev) =>
        prev.map((s) =>
          s.id === sid
            ? {
                ...s,
                mode: activeMode,
                dialect: lang,
                messages: s.messages.map((m) =>
                  m.id === redo.msgId
                    ? { ...m, text: '', error: false, streaming: true, mode: activeMode, dialect: lang }
                    : m,
                ),
              }
            : s,
        ),
      );
    } else if (!targetSessionId || !activeSession) {
      targetSessionId = `s-${now}`;
      const newSession: ChatSession = {
        id: targetSessionId,
        title: makeTitle(text, fallbackTitle),
        mode: activeMode,
        subject: activeSubject,
        dialect: lang,
        messages: [userMsg, assistantPlaceholder],
        updatedAt: now,
      };
      onUpdateSessions((prev) => [newSession, ...prev].slice(0, 30));
      onSelectSession(targetSessionId);
    } else {
      const sid = targetSessionId;
      onUpdateSessions((prev) =>
        prev.map((s) =>
          s.id === sid
            ? {
                ...s,
                mode: activeMode,
                subject: activeSubject,
                dialect: lang,
                title: s.messages.length === 0 ? makeTitle(text, fallbackTitle) : s.title,
                messages: [...s.messages, userMsg, assistantPlaceholder],
                updatedAt: now,
              }
            : s,
        ),
      );
    }

    const sid = targetSessionId;
    if (newPdf) {
      setSessionPdfs((prev) => ({ ...prev, [sid]: newPdf }));
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    const patchAssistant = (patch: Partial<ChatMessage> | ((prev: ChatMessage) => ChatMessage)) => {
      onUpdateSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sid) return s;
          return {
            ...s,
            updatedAt: Date.now(),
            messages: s.messages.map((m) => {
              if (m.id !== assistantMsgId) return m;
              return typeof patch === 'function' ? patch(m) : { ...m, ...patch };
            }),
          };
        }),
      );
    };

    try {
      const response = await fetch('/api/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          mode: activeMode,
          subject: activeSubject,
          dialect: lang,
          image: img ? { mimeType: img.mimeType, data: img.base64 } : null,
          document: docToSend
            ? {
                mimeType: docToSend.mimeType,
                data: docToSend.base64,
                name: docToSend.name,
              }
            : null,
          history: priorHistory,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorText =
          lang === 'badini'
              ? 'بەرسڤ هێشتا ئامادە نینە. «دووبارە» دابگرە.'
              : 'وەڵام هێشتا ئامادە نییە. «دووبارە» دابگرە.';
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) errorText = data.error;
        } catch {
          // keep default
        }
        patchAssistant({ text: errorText, error: true, streaming: false });
        return;
      }

      if (!response.body) {
        patchAssistant({
          text:
            lang === 'badini'
              ? 'بەرسڤ هێشتا ئامادە نینە. «دووبارە» دابگرە.'
              : 'وەڵام هێشتا ئامادە نییە. «دووبارە» دابگرە.',
          error: true,
          streaming: false,
        });
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let accumulated = '';
      let hadError = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let boundary = buffer.indexOf('\n\n');
        while (boundary !== -1) {
          const chunk = buffer.slice(0, boundary).trim();
          buffer = buffer.slice(boundary + 2);
          if (chunk.startsWith('data:')) {
            const jsonStr = chunk.slice(5).trim();
            if (jsonStr) {
              try {
                const evt = JSON.parse(jsonStr) as { type?: string; text?: string; error?: string };
                if (evt.type === 'delta' && evt.text) {
                  accumulated += evt.text;
                  patchAssistant({ text: accumulated, streaming: true });
                } else if (evt.type === 'error') {
                  hadError = true;
                  patchAssistant({
                    text:
                      evt.error ||
                      (lang === 'badini'
              ? 'بەرسڤ هێشتا ئامادە نینە. «دووبارە» دابگرە.'
              : 'وەڵام هێشتا ئامادە نییە. «دووبارە» دابگرە.'),
                    error: true,
                    streaming: false,
                  });
                } else if (evt.type === 'done') {
                  patchAssistant((prev) => ({
                    ...prev,
                    streaming: false,
                    variants: { ...prev.variants, [variantKey]: prev.text },
                  }));
                }
              } catch {
                // ignore malformed frame
              }
            }
          }
          boundary = buffer.indexOf('\n\n');
        }
      }

      if (!hadError) {
        patchAssistant((prev) => ({
          ...prev,
          streaming: false,
          error: prev.text.trim() ? false : true,
          text:
            prev.text.trim() ||
            (lang === 'badini'
              ? 'چ بەرسڤ نەهاتنە وەرگرتن. هیڤیە دووبارە هەولبدە.'
              : 'هیچ وەڵامێک وەرنەگیرا. تکایە دووبارە هەوڵ بدەرەوە.'),
        }));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        patchAssistant((prev) => ({
          ...prev,
          streaming: false,
          text:
            prev.text.trim() ||
            (lang === 'badini' ? 'شیکارکرن هاتە ڕاگرتن.' : 'شیکارکردنەکە ڕاگیرا.'),
        }));
      } else {
        patchAssistant({
          text:
            lang === 'badini'
              ? 'بەرسڤ هێشتا ئامادە نینە. «دووبارە» دابگرە.'
              : 'وەڵام هێشتا ئامادە نییە. «دووبارە» دابگرە.',
          error: true,
          streaming: false,
        });
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  /** Mode or dialect tapped: show the current question's answer in that form right away */
  const switchAnswer = (nextMode: SolveMode, nextDialect: Dialect) => {
    if (isStreaming || !activeSession) return;
    const messages = activeSession.messages;
    const last = messages[messages.length - 1];
    if (!last || last.role !== 'assistant') return;
    if (!last.error && last.mode === nextMode && last.dialect === nextDialect) return;

    const sid = activeSession.id;
    const cached = last.variants?.[`${nextMode}|${nextDialect}`];
    if (cached) {
      onUpdateSessions((prev) =>
        prev.map((s) =>
          s.id === sid
            ? {
                ...s,
                mode: nextMode,
                dialect: nextDialect,
                messages: s.messages.map((m) =>
                  m.id === last.id ? { ...m, text: cached, error: false, mode: nextMode, dialect: nextDialect } : m,
                ),
              }
            : s,
        ),
      );
      return;
    }

    const question = messages[messages.length - 2];
    if (!question) return;
    const stored = lastInputs.get(last.id);
    // After a reload the files are gone: a photo can be recovered from its preview, a PDF cannot
    const preview = question.image?.previewUrl;
    const image =
      stored?.image ??
      (preview?.startsWith('data:')
        ? { mimeType: question.image!.mimeType, previewUrl: preview, base64: preview.split(',')[1] }
        : null);
    const doc = stored?.doc ?? sessionPdfs[sid] ?? null;
    if ((question.document && !doc) || (question.image && !image)) {
      setUploadError(
        nextDialect === 'badini' ? 'پەڕگەیێ دووبارە بار بکە.' : 'تکایە فایلەکە دووبارە بار بکە.',
      );
      return;
    }
    void sendMessage(question.text, image, doc, nextMode, { msgId: last.id, dialect: nextDialect });
  };

  const handleRetry = (msgIndex: number) => {
    if (!activeSession || isStreaming) return;
    const prevUser = [...activeSession.messages.slice(0, msgIndex)]
      .reverse()
      .find((m) => m.role === 'user');
    if (!prevUser) return;
    void sendMessage(prevUser.text, null, null, prevUser.mode ?? mode);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'session') {
      const sid = pendingDelete.sessionId;
      onDeleteSession(sid);
      setSessionPdfs((prev) => {
        if (!(sid in prev)) return prev;
        const next = { ...prev };
        delete next[sid];
        return next;
      });
      setPendingDelete(null);
      return;
    }

    const { sessionId, messageIds } = pendingDelete;
    const idSet = new Set(messageIds);
    for (const id of messageIds) {
      lastInputs.delete(id);
    }
    const target = sessions.find((s) => s.id === sessionId);
    const remaining = target ? target.messages.filter((m) => !idSet.has(m.id)) : [];
    if (remaining.length === 0) {
      onDeleteSession(sessionId);
      setSessionPdfs((prev) => {
        if (!(sessionId in prev)) return prev;
        const next = { ...prev };
        delete next[sessionId];
        return next;
      });
    } else {
      onUpdateSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId ? { ...s, messages: remaining, updatedAt: Date.now() } : s,
        ),
      );
    }
    setPendingDelete(null);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const renderHistoryContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-3.5 space-y-2.5 border-b border-[#DCE3DF] dark:border-[#24332E]">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            setAttachedPdf(null);
            setAttachedImage(null);
            onCloseHistoryDrawer();
          }}
          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-[#F6F8F7] dark:bg-[#121B18] hover:border-[#0B6E52] dark:hover:border-[#16A377] text-sm font-medium text-[#0F1D18] dark:text-[#EFF4F2] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.newSolve}</span>
        </button>

        {sessions.length >= 3 && (
          <div className="relative">
            <Search className="w-4 h-4 text-[#5E7169] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="search"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder={t.searchHistory}
              className="w-full min-h-[38px] rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-[#F6F8F7] dark:bg-[#121B18] ps-9 pe-3 text-xs text-[#0F1D18] dark:text-[#EFF4F2] placeholder:text-[#5E7169] focus:outline-none focus:border-[#0B6E52] dark:focus:border-[#16A377]"
            />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {filteredSessions.length === 0 ? (
          <div className="px-3 py-10 text-center space-y-1.5">
            <MessageSquare className="w-5 h-5 text-[#8FA39A] mx-auto" />
            <p className="text-xs text-[#5E7169] dark:text-[#849890]">
              {sessions.length === 0 ? t.noHistory : t.noResults}
            </p>
          </div>
        ) : (
          filteredSessions.map((session) => {
            const active = session.id === activeSessionId;
            const subjLabel = t.modes[session.mode].label;
            return (
              <div
                key={session.id}
                className={`group flex items-center gap-1 rounded-xl transition-colors ${
                  active
                    ? 'bg-[#EAF6F1] dark:bg-[#0E2920] text-[#073B2C] dark:text-[#ECFDF5]'
                    : 'hover:bg-[#F1F5F3] dark:hover:bg-[#15201C] text-[#1A2B24] dark:text-[#DCE6E1]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectSession(session.id);
                    onCloseHistoryDrawer();
                  }}
                  className="flex-1 min-w-0 min-h-[46px] px-3 py-2 text-start cursor-pointer"
                >
                  <div className="text-[13px] font-medium truncate">{session.title}</div>
                  <div className="text-[11px] text-[#5E7169] dark:text-[#849890] flex items-center gap-1.5 mt-0.5 tabular-nums">
                    <span className="truncate">{subjLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{formatTime(session.updatedAt)}</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPendingDelete({ kind: 'session', sessionId: session.id });
                  }}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#5E7169] hover:text-[#992B24] dark:hover:text-[#FCA5A5] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 transition-opacity me-1 cursor-pointer"
                  aria-label={t.deleteChat}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="p-3 space-y-2 border-t border-[#DCE3DF] dark:border-[#24332E]">
        <ContactCard />
        <button
          type="button"
          disabled={shareBusy}
          onClick={async () => {
            if (shareBusy) return;
            setShareBusy(true);
            try {
              const result = await shareAppWithCard(dialect, t.brand);
              if (result === 'copied') {
                setShareCopied(true);
                window.setTimeout(() => setShareCopied(false), 2200);
              }
            } finally {
              setShareBusy(false);
            }
          }}
          className="w-full min-h-[42px] flex items-center justify-between rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-[#EAF6F1] dark:bg-[#0E2920] hover:border-[#0B6E52] dark:hover:border-[#16A377] px-3 text-xs font-semibold text-[#073B2C] dark:text-[#ECFDF5] transition-colors cursor-pointer disabled:opacity-60"
        >
          <span>
            {shareBusy
              ? t.sharePreparing
              : shareCopied
                ? t.shareCopied
                : 'شێرکردن PWA'}
          </span>
          {shareBusy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : shareCopied ? (
            <Check className="w-4 h-4 text-[#0B6E52] dark:text-[#34D399]" />
          ) : (
            <Share2 className="w-4 h-4 text-[#0B6E52] dark:text-[#34D399]" />
          )}
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full min-h-[40px] flex items-center justify-between rounded-xl px-3 text-xs font-medium text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#F1F5F3] dark:hover:bg-[#15201C] transition-colors cursor-pointer"
        >
          <span>{isDark ? t.lightMode : t.darkMode}</span>
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  const hasMessages = Boolean(activeSession && activeSession.messages.length > 0);
  const canSend =
    (input.trim().length > 0 || attachedImage !== null || attachedPdf !== null) &&
    isOnline &&
    !isStreaming;

  return (
    <div
      className="flex-1 min-h-0 flex relative overflow-hidden"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Hidden global file inputs so empty-state button and composer share them */}
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handlePdfChange}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleImageChange}
      />

      {/* Drag & drop overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-[#0B6E52]/12 dark:bg-[#16A377]/15 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="rounded-3xl border-2 border-dashed border-[#0B6E52] dark:border-[#34D399] bg-white/95 dark:bg-[#0F1915]/95 px-10 py-12 text-center space-y-3 shadow-lg">
            <FileUp className="w-10 h-10 text-[#0B6E52] dark:text-[#34D399] mx-auto" />
            <p className="font-display text-lg font-bold text-[#0F1D18] dark:text-[#EFF4F2]">
              {t.dropPdfHere}
            </p>
            <p className="text-xs text-[#5E7169] dark:text-[#849890]">{t.uploadPdfSub}</p>
          </div>
        </div>
      )}

      {cropFile && (
        <ImageCropper file={cropFile} onDone={(f) => void attachImage(f)} onCancel={() => setCropFile(null)} />
      )}
      {pdfPreview && <PdfPreview data={pdfPreview} onClose={() => setPdfPreview(null)} />}

      {pickerFile && (
        <Suspense fallback={null}>
          <PdfPagePicker
            file={pickerFile}
            dialect={dialect}
            onCancel={() => setPickerFile(null)}
            onDone={async (chosen) => {
              setPickerFile(null);
              try {
                setAttachedPdf(
                  await preparePdfForUpload(chosen, {
                    wrongType: t.pdfWrongType,
                    tooLarge: t.pdfTooLarge,
                    readError: t.pdfReadError,
                  }),
                );
                setAttachedImage(null);
              } catch (err) {
                setUploadError(err instanceof Error ? err.message : t.pdfReadError);
              }
            }}
          />
        </Suspense>
      )}

      {/* Desktop History Rail */}
      <aside
        aria-label={t.history}
        className="hidden lg:flex w-72 shrink-0 flex-col border-e border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#0E1613]"
      >
        {renderHistoryContent()}
      </aside>

      {/* Mobile / Tablet Slide-over History Drawer */}
      {historyDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/45 backdrop-blur-xs"
          onClick={onCloseHistoryDrawer}
        >
          <div
            className="w-80 max-w-[85vw] h-full bg-white dark:bg-[#0E1613] border-e border-[#DCE3DF] dark:border-[#24332E] flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 h-12 border-b border-[#DCE3DF] dark:border-[#24332E]">
              <span className="text-sm font-display font-bold text-[#0F1D18] dark:text-[#EFF4F2]">
                {t.history}
              </span>
              <button
                type="button"
                onClick={onCloseHistoryDrawer}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#5E7169]"
                aria-label={t.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">{renderHistoryContent()}</div>
          </div>
        </div>
      )}

      {/* Main Solver Stage */}
      <section className="flex-1 min-w-0 flex flex-col relative">
        {/* Compact Workspace Toolbar: Dialect + Mode + Subject strip */}
        <div className="shrink-0 px-3 sm:px-6 pt-2.5 pb-1.5 z-10 border-b border-[#E8EEEB] dark:border-[#1B2622] bg-[#F6F8F7]/85 dark:bg-[#0B110F]/85 backdrop-blur-xs">
          <div className="max-w-3xl mx-auto space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onOpenHistoryDrawer}
                  className="hidden md:inline-flex lg:hidden min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] text-[#44564F] dark:text-[#A8B9B2] hover:border-[#0B6E52] cursor-pointer shrink-0"
                  aria-label={t.history}
                >
                  <PanelRight className="w-4 h-4" />
                </button>

                {/* Solve Mode Tabs */}
                <div
                  role="tablist"
                  aria-label={t.defaultModeLabel}
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[#E8EEEB] dark:bg-[#15201C] border border-[#DCE3DF] dark:border-[#24332E]"
                >
                  {MODE_ORDER.map((mId) => {
                    const active = mode === mId;
                    return (
                      <button
                        key={mId}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          onModeChange(mId);
                          switchAnswer(mId, dialect);
                        }}
                        className={`min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                          active
                            ? 'bg-white dark:bg-[#0B110F] text-[#0B6E52] dark:text-[#34D399] shadow-xs'
                            : 'text-[#44564F] dark:text-[#A8B9B2] hover:text-[#0F1D18] dark:hover:text-[#EFF4F2]'
                        }`}
                      >
                        <ModeIcon mode={mId} />
                        {t.modes[mId].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dialect Switcher: Sorani / Badini */}
              <div
                role="group"
                aria-label={t.dialectLabel}
                className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[#E8EEEB] dark:bg-[#15201C] border border-[#DCE3DF] dark:border-[#24332E] shrink-0"
              >
                {(['sorani', 'badini'] as Dialect[]).map((d) => {
                  const active = dialect === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        onDialectChange(d);
                        switchAnswer(mode, d);
                      }}
                      aria-pressed={active}
                      className={`min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017]'
                          : 'text-[#44564F] dark:text-[#A8B9B2] hover:text-[#0F1D18] dark:hover:text-[#EFF4F2]'
                      }`}
                    >
                      {d === 'sorani' ? 'سۆرانی' : 'بادینی'}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

        {/* Scrollable Feed / Empty Welcome Stage */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-6 relative">
          {!hasMessages ? (
            <div className="relative min-h-full flex flex-col justify-center py-6 sm:py-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-drafting-grid"
              />
              <div className="relative max-w-2xl mx-auto w-full space-y-6 sm:space-y-8">
                <div className="space-y-2.5 text-center sm:text-start">
                  <p className="text-xs font-medium text-[#0B6E52] dark:text-[#34D399]">
                    {t.solverKicker}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight leading-[1.3] text-[#0F1D18] dark:text-[#EFF4F2]">
                    {t.solverHeading}
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[#44564F] dark:text-[#A8B9B2] leading-relaxed max-w-xl mx-auto sm:mx-0">
                    {t.solverSubheading}
                  </p>
                </div>

                {/* Prominent PDF Upload CTA Banner */}
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  disabled={!isOnline}
                  className="w-full rounded-2xl border border-dashed border-[#8EC5B0] dark:border-[#245A48] hover:border-[#0B6E52] dark:hover:border-[#34D399] bg-white/90 dark:bg-[#121B18] p-4 sm:p-5 flex items-center justify-between gap-4 text-start transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#EAF6F1] dark:bg-[#0E2920] text-[#0B6E52] dark:text-[#34D399] inline-flex items-center justify-center shrink-0">
                      <FileUp className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm sm:text-[15px] font-semibold text-[#0F1D18] dark:text-[#EFF4F2] group-hover:text-[#0B6E52] dark:group-hover:text-[#34D399] transition-colors">
                        {t.uploadPdf}
                      </div>
                      <div className="text-xs text-[#5E7169] dark:text-[#849890] truncate">
                        {t.uploadPdfSub}
                      </div>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center justify-center rounded-xl bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0">
                    PDF
                  </span>
                </button>

                {/* Quick input menu */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: dialect === 'badini' ? 'کامێرا' : 'کامێرا', Icon: Camera, tone: 'bg-[#4F46E5]', run: () => cameraInputRef.current?.click() },
                    { label: 'وێنە', Icon: ImagePlus, tone: 'bg-[#D97706]', run: () => imageInputRef.current?.click() },
                    { label: 'نووسین', Icon: PenLine, tone: 'bg-[#DB2777]', run: () => textareaRef.current?.focus() },
                  ].map(({ label, Icon, tone, run }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={run}
                      disabled={!isOnline}
                      className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-3.5 flex flex-col items-center gap-2 shadow-sm active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
                    >
                      <span className={`w-12 h-12 rounded-2xl text-white inline-flex items-center justify-center ${tone}`}>
                        <Icon className="w-6 h-6" />
                      </span>
                      <span className="text-sm font-semibold">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto w-full py-4 sm:py-6 space-y-5">
              {activeSession!.messages.map((msg, idx) => {
                if (msg.role === 'user') {
                  const nextMsg = activeSession!.messages[idx + 1];
                  const pairIds =
                    nextMsg && nextMsg.role === 'assistant' ? [msg.id, nextMsg.id] : [msg.id];
                  const hasFinishedAnswer = Boolean(
                    nextMsg && nextMsg.role === 'assistant' && !nextMsg.streaming && !nextMsg.error && nextMsg.text.trim(),
                  );
                  return (
                    <div key={msg.id} className="flex justify-start items-start gap-2 animate-fade-up group">
                      <div className="max-w-[92%] sm:max-w-[80%] rounded-2xl bg-[#E8EEEB] dark:bg-[#182420] px-4 py-3 space-y-2.5 text-[#0F1D18] dark:text-[#EFF4F2]">
                        {msg.document && (
                          <div className="flex items-center gap-2.5 rounded-xl bg-white/80 dark:bg-[#101815] px-3 py-2 border border-[#DCE3DF] dark:border-[#24332E]">
                            <FileText className="w-4 h-4 text-[#0B6E52] dark:text-[#34D399] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{msg.document.name}</div>
                              <div className="font-mono text-[10px] text-[#5E7169] dark:text-[#849890] tabular-nums">
                                PDF · {formatFileSize(msg.document.size)}
                              </div>
                            </div>
                          </div>
                        )}
                        {msg.image && (
                          <img
                            src={msg.image.previewUrl}
                            alt={t.questionByImage}
                            className="max-h-60 w-auto rounded-xl border border-[#DCE3DF] dark:border-[#24332E] object-contain bg-white"
                          />
                        )}
                        {msg.text && (
                          <p dir={textDirection(msg.text)} className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                            <MathText text={msg.text} />
                          </p>
                        )}
                      </div>
                      {!hasFinishedAnswer && (
                        <button
                          type="button"
                          disabled={isStreaming}
                          onClick={() =>
                            setPendingDelete({
                              kind: 'question',
                              sessionId: activeSession!.id,
                              messageIds: pairIds,
                            })
                          }
                          aria-label={t.deleteQuestion}
                          title={t.deleteQuestion}
                          className="mt-1 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-[#849890] hover:text-[#992B24] dark:hover:text-[#FCA5A5] hover:bg-[#FDF0EF] dark:hover:bg-[#2C1312] transition-colors cursor-pointer shrink-0 disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                }

                const prevUser = [...activeSession!.messages.slice(0, idx)]
                  .reverse()
                  .find((m) => m.role === 'user');
                const questionText =
                  prevUser?.text || (prevUser?.document ? prevUser.document.name : t.questionByImage);
                const parsed = parseSolutionText(msg.text);
                const key = solutionKey(questionText, msg.text);
                const isSaved = savedKeys.has(key);
                const msgDialect = msg.dialect ?? dialect;
                const msgT = UI_COPY[msgDialect];
                

                return (
                  <article
                    key={msg.id}
                    className={`rounded-2xl border p-4 sm:p-6 space-y-4 animate-fade-up ${
                      msg.error
                        ? 'border-[#F2C0BC] dark:border-[#5E2522] bg-[#FDF0EF] dark:bg-[#2C1312]'
                        : 'border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E7169] dark:text-[#849890]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0F1D18] dark:text-[#EFF4F2]">
                          {msgT.solutionLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{msgT.modes[msg.mode ?? 'fani'].label}</span>
                      </div>
                      <span className="font-mono tabular-nums">{formatTime(msg.createdAt)}</span>
                    </div>

                    {msg.streaming && !msg.text ? (
                      <div className="flex items-center gap-3 py-2 text-sm text-[#44564F] dark:text-[#A8B9B2]">
                        <div className="flex items-end gap-1 h-4" aria-hidden="true">
                          <span className="w-1 h-3 rounded-full bg-[#0B6E52] dark:bg-[#34D399] animate-typing-bar" />
                          <span className="w-1 h-4 rounded-full bg-[#0B6E52] dark:bg-[#34D399] animate-typing-bar [animation-delay:160ms]" />
                          <span className="w-1 h-2.5 rounded-full bg-[#0B6E52] dark:bg-[#34D399] animate-typing-bar [animation-delay:320ms]" />
                        </div>
                        <span>{msgT.analyzing}</span>
                      </div>
                    ) : msg.error ? (
                      <div className="space-y-3">
                        <div className="flex items-start gap-2.5 text-sm text-[#992B24] dark:text-[#FCA5A5]">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span className="whitespace-pre-line break-words min-w-0">{msg.text}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRetry(idx)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#E5A7A2] dark:border-[#7B332F] bg-white dark:bg-[#1E0E0D] px-3.5 py-1.5 text-xs font-semibold text-[#992B24] dark:text-[#FCA5A5] cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {msgT.retry}
                        </button>
                      </div>
                    ) : (
                      <SolutionCardBody
                        text={msg.text}
                        methodLabel={msgT.methodLabel}
                        finalAnswerLabel={msgT.finalAnswerLabel}
                        dialect={msgDialect}
                      />
                    )}

                    {!msg.streaming && !msg.error && msg.text.trim() && (
                      <div className="pt-3 border-t border-[#ECF1EE] dark:border-[#1E2B26] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.text)}
                            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] transition-colors cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#0B6E52] dark:text-[#34D399]" />
                                <span className="text-[#0B6E52] dark:text-[#34D399]">{t.copied}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{t.copy}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPdfPreview({
                                question: questionText,
                                image: prevUser?.image?.previewUrl,
                                answer: msg.text,
                                dialect: msgDialect,
                              })
                            }
                            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] transition-colors cursor-pointer"
                          >
                            <span>PDF</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onToggleSaveSolution(
                                {
                                  question: questionText,
                                  answer: msg.text,
                                  trickName: parsed.trickName ?? undefined,
                                  mode: msg.mode ?? 'fani',
                                  subject: msg.subject,
                                  dialect: msgDialect,
                                },
                                key,
                              )
                            }
                            className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              isSaved
                                ? 'text-[#0B6E52] dark:text-[#34D399] bg-[#EAF6F1] dark:bg-[#0E2920]'
                                : 'text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521]'
                            }`}
                          >
                            {isSaved ? (
                              <>
                                <BookmarkCheck className="w-3.5 h-3.5" />
                                <span>{t.saved}</span>
                              </>
                            ) : (
                              <>
                                <Bookmark className="w-3.5 h-3.5" />
                                <span>{t.save}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                kind: 'question',
                                sessionId: activeSession!.id,
                                messageIds: prevUser ? [prevUser.id, msg.id] : [msg.id],
                              })
                            }
                            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#992B24] dark:text-[#FCA5A5] hover:bg-[#FDF0EF] dark:hover:bg-[#2C1312] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t.deleteQuestion}</span>
                          </button>
                        </div>

                        {idx === activeSession!.messages.length - 1 && isOnline && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {msg.mode !== 'detailed' && (
                              <button
                                type="button"
                                disabled={isStreaming}
                                onClick={() =>
                                  void sendMessage(
                                    dialect === 'badini'
                                      ? 'هیڤیە هەمان پرسیارێ ب ڕێکا پەرتووکێ گاڤ ب گاڤ و ب وردی شیکار بکە.'
                                      : 'تکایە هەمان ئەم پرسیارە بە ڕێگای وردەکاری کتێبیش هەنگاو بە هەنگاو شی بکەوە.',
                                    null,
                                    null,
                                    'detailed',
                                  )
                                }
                                className="min-h-[34px] rounded-lg border border-[#DCE3DF] dark:border-[#24332E] px-2.5 py-1 text-xs font-medium text-[#35463F] dark:text-[#C4D2CC] hover:border-[#0B6E52] dark:hover:border-[#16A377] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                              >
                                {t.byBook}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isStreaming}
                              onClick={() =>
                                void sendMessage(
                                  dialect === 'badini'
                                    ? 'پرسیارەکا دی یا وەزاری وەکی ڤێ بدە و ب ڕێکا بلەز شیکار بکە.'
                                    : 'پرسیارێکی تری وزاری هاوشێوەی ئەمە بدەرە و بە فەن شی بکەوە.',
                                  null,
                                  null,
                                  'fani',
                                )
                              }
                              className="min-h-[34px] rounded-lg border border-[#DCE3DF] dark:border-[#24332E] px-2.5 py-1 text-xs font-medium text-[#35463F] dark:text-[#C4D2CC] hover:border-[#0B6E52] dark:hover:border-[#16A377] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              {t.similarQuestion}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
              <div ref={messagesEndRef} className="h-2" />
            </div>
          )}
        </div>

        {/* Bottom Composer Dock */}
        <div className="shrink-0 px-3 sm:px-6 pb-3 pt-2 bg-gradient-to-t from-[#F6F8F7] via-[#F6F8F7] to-transparent dark:from-[#0B110F] dark:via-[#0B110F]">
          <div className="max-w-3xl mx-auto w-full space-y-2">
            {uploadError && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#F2C0BC] dark:border-[#5E2522] bg-[#FDF0EF] dark:bg-[#2C1312] px-3.5 py-2 text-xs text-[#992B24] dark:text-[#FCA5A5]">
                <span>{uploadError}</span>
                <button
                  type="button"
                  onClick={() => setUploadError(null)}
                  aria-label={t.close}
                  className="p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Active Session PDF follow-up strip */}
            {!attachedPdf && activeSessionPdf && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#B6DFCE] dark:border-[#1C4E3D] bg-[#EAF6F1] dark:bg-[#0E2920] px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2 min-w-0 text-[#073B2C] dark:text-[#ECFDF5]">
                  <FileText className="w-4 h-4 shrink-0 text-[#0B6E52] dark:text-[#34D399]" />
                  <span className="truncate font-medium">{activeSessionPdf.name}</span>
                  <span className="hidden sm:inline text-[#1E5341] dark:text-[#A7F3D0] shrink-0">
                    · {t.pdfActiveBanner}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={detachSessionPdf}
                  className="text-xs font-semibold text-[#09523D] dark:text-[#6EE7B7] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.pdfDetach}
                </button>
              </div>
            )}

            {keypadOpen && (
              <div
                dir="ltr"
                className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-2 flex flex-wrap gap-1.5 animate-fade-up"
                aria-label={t.symbols}
              >
                {MATH_SYMBOLS.map((sym) => (
                  <button
                    key={sym.label}
                    type="button"
                    onClick={() => insertSymbol(sym.insert, sym.offset)}
                    className="min-h-[36px] min-w-[40px] px-2.5 rounded-lg border border-[#E4EAE7] dark:border-[#22302B] bg-[#F6F8F7] dark:bg-[#182420] hover:border-[#0B6E52] dark:hover:border-[#16A377] font-mono text-xs font-medium text-[#0F1D18] dark:text-[#EFF4F2] transition-colors cursor-pointer"
                  >
                    {sym.label}
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] focus-within:border-[#0B6E52] dark:focus-within:border-[#16A377] bg-white dark:bg-[#121B18] p-2 sm:p-2.5 transition-colors shadow-xs">
              {/* Attached PDF Card + Quick One-Tap Actions */}
              {attachedPdf && (
                <div className="px-1.5 pb-2.5 space-y-2.5 border-b border-[#ECF1EE] dark:border-[#1E2B26] mb-1.5">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F4F7F5] dark:bg-[#0D1412] px-3 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-[#0B6E52] dark:text-[#34D399] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[#0F1D18] dark:text-[#EFF4F2] truncate">
                          {attachedPdf.name}
                        </div>
                        <div className="font-mono text-[11px] text-[#5E7169] dark:text-[#849890] tabular-nums">
                          PDF · {formatFileSize(attachedPdf.size)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachedPdf(null)}
                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-[#5E7169] hover:bg-[#E4EAE7] dark:hover:bg-[#1D2A25] cursor-pointer"
                      aria-label={t.pdfDetach}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {sourcePdf && (
                    <button
                      type="button"
                      onClick={() => setPickerFile(sourcePdf)}
                      className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] text-white text-xs font-bold cursor-pointer"
                    >
                      <Files className="w-4 h-4" />
                      هەڵبژاردنی لاپەڕەکان
                    </button>
                  )}

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {t.pdfActions.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        disabled={!isOnline || isStreaming}
                        onClick={() => void sendMessage(act.prompt, null, attachedPdf, mode)}
                        className="min-h-[34px] px-3 py-1.5 rounded-lg border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#16211D] hover:border-[#0B6E52] dark:hover:border-[#16A377] text-xs font-medium text-[#0F1D18] dark:text-[#EFF4F2] whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-45"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Attached Image Preview */}
              {attachedImage && (
                <div className="px-1.5 pb-2">
                  <div className="relative inline-block">
                    <img
                      src={attachedImage.previewUrl}
                      alt={t.questionByImage}
                      className="h-20 w-auto rounded-xl border border-[#DCE3DF] dark:border-[#24332E] object-cover bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      className="absolute -top-2 -end-2 w-6 h-6 rounded-full bg-[#0F1D18] text-white inline-flex items-center justify-center shadow-sm cursor-pointer"
                      aria-label={t.pdfDetach}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                dir={input ? textDirection(input) : 'rtl'}
                placeholder={isOnline ? t.placeholderOnline : t.placeholderOffline}
                disabled={!isOnline}
                className="w-full resize-none bg-transparent px-2 py-1.5 text-[15px] leading-relaxed text-[#0F1D18] dark:text-[#EFF4F2] placeholder:text-[#6B7E76] dark:placeholder:text-[#738880] focus:outline-none max-h-36 disabled:opacity-60"
              />

              <div className="flex items-center justify-between gap-2 pt-1.5 px-0.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => pdfInputRef.current?.click()}
                    disabled={!isOnline || isStreaming}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                      attachedPdf
                        ? 'bg-[#EAF6F1] dark:bg-[#0E2920] text-[#0B6E52] dark:text-[#34D399]'
                        : 'text-[#0B6E52] dark:text-[#34D399] hover:bg-[#EAF6F1] dark:hover:bg-[#0E2920]'
                    }`}
                    aria-label={t.uploadPdf}
                    title={t.uploadPdf}
                  >
                    <FileUp className="w-4 h-4" />
                    <span>{t.pdfButton}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={!isOnline || isStreaming}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] transition-colors cursor-pointer disabled:opacity-40"
                    aria-label={t.imageLabel}
                    title={t.imageLabel}
                  >
                    <ImagePlus className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={!isOnline || isStreaming}
                    className="sm:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] transition-colors cursor-pointer disabled:opacity-40"
                    aria-label={t.cameraLabel}
                  >
                    <Camera className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setKeypadOpen((v) => !v)}
                    aria-pressed={keypadOpen}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      keypadOpen
                        ? 'bg-[#EAF6F1] dark:bg-[#0E2920] text-[#0B6E52] dark:text-[#34D399]'
                        : 'text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521]'
                    }`}
                    aria-label={t.symbols}
                  >
                    <Sigma className="w-4 h-4" />
                    <span className="hidden sm:inline">{t.symbols}</span>
                  </button>
                </div>

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={stopStreaming}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#0F1D18] dark:bg-[#EFF4F2] text-white dark:text-[#0B110F] transition-transform active:scale-95 cursor-pointer"
                    aria-label={t.stopLabel}
                  >
                    <Square className="w-4 h-4 fill-current" />
                  </button>
                ) : !isOnline ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#855306] dark:text-[#FCD34D] px-2">
                    <WifiOff className="w-3.5 h-3.5" />
                    {t.offlineShort}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void sendMessage()}
                    disabled={!canSend}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] dark:hover:bg-[#1CB988] text-white dark:text-[#052017] transition-all active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label={t.sendLabel}
                  >
                    <ArrowUp className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Delete confirmation dialog */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 shadow-xl space-y-4 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FDF0EF] dark:bg-[#2C1312] text-[#992B24] dark:text-[#FCA5A5] inline-flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id="delete-confirm-title"
                  className="font-display text-base font-bold text-[#0F1D18] dark:text-[#EFF4F2]"
                >
                  {t.deleteQuestionTitle}
                </h3>
                <p className="text-xs leading-relaxed text-[#44564F] dark:text-[#A8B9B2]">
                  {pendingDelete.kind === 'session'
                    ? dialect === 'badini'
                      ? 'پشتڕاستی ژ ژێبرنا ڤێ گەنگەشێ ب تەمام؟'
                      : 'دڵنیایت لە سڕینەوەی تەواوی ئەم گفتوگۆیە؟'
                    : t.deleteQuestionConfirm}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 min-h-[42px] rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {t.confirmYes}
              </button>
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-[#F8FAF9] dark:bg-[#16211D] text-xs font-semibold text-[#0F1D18] dark:text-[#EFF4F2] cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
