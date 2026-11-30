"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Send, User, Shield, X } from "@/components/player/icons";
import { usePlayer } from "@/context/PlayerContext";
import { useAuth } from "@/context/AuthContext";
import { matchmakingService, ChatMessage, Challenge } from "@/services/client/player/matchmakingService";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/services/client/firebase";

export default function PartidosChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const challengeId = searchParams.get("id") || "";
  const { profile, theme } = usePlayer();
  const { user } = useAuth();
  const isDark = theme === "dark";

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const uid = user?.uid || "";
  const displayName = (profile as any)?.displayName || "Jugador";
  const photoURL = (profile as any)?.photoURL || "";

  useEffect(() => {
    if (!challengeId) return;
    const unsub = matchmakingService.subscribeToMessages(challengeId, (msgs) => {
      setMessages(msgs);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });
    getDoc(doc(db, "challenges", challengeId)).then(snap => {
      if (snap.exists()) setChallenge({ id: snap.id, ...snap.data() } as Challenge);
    });
    return unsub;
  }, [challengeId]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    setSending(true);
    setSendError(null);
    try {
      await matchmakingService.sendMessage(challengeId, {
        senderId: uid, senderName: displayName, senderPhoto: photoURL, text: input.trim(),
      });
      setInput("");
    } catch { setSendError("No se pudo enviar el mensaje. Tu texto sigue escrito; intenta de nuevo."); }
    finally { setSending(false); }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const otherName = challenge
    ? (challenge.type === "team_vs_team"
        ? (challenge.senderId === uid ? challenge.challengedTeamName : challenge.challengerTeamName)
        : (challenge.senderId === uid ? challenge.playerName : challenge.captainName))
    : "";
  const otherRole = challenge?.type === "team_vs_team" ? "Capitán" : "Jugador";

  return (
    <div className={`min-h-screen flex flex-col ${isDark ? "bg-[#020611]" : "bg-[#F8FAFC]"}`}>
      {/* Header */}
      <div className={`sticky top-0 z-10 px-5 pt-12 pb-4 flex items-center gap-3 border-b ${isDark ? "bg-[#020611] border-white/6" : "bg-[#F8FAFC] border-slate-200"}`}>
        <button aria-label="Volver" onClick={() => router.back()} className={`w-10 h-10 rounded-md flex items-center justify-center transition-all active:scale-90 ${isDark ? "bg-white/6 hover:bg-white/10" : "bg-slate-100 hover:bg-slate-200"}`}>
          <ChevronLeft size={20} className="text-emerald-500" />
        </button>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${isDark ? "bg-white/6" : "bg-slate-100"}`}>
            <Shield size={20} className="text-emerald-500" />
          </div>
          <div className="min-w-0">
            <p className={`font-semibold text-[13px] truncate ${isDark ? "text-slate-100" : "text-slate-900"}`}>{otherName || "Chat"}</p>
            <p className={`text-[11px] font-medium ${isDark ? "text-slate-500" : "text-slate-400"}`}>{otherRole} · {challenge?.sport}</p>
          </div>
        </div>
        {challenge?.status === "active" && (
          <button onClick={() => setShowCloseModal(true)}
            className={`w-9 h-9 rounded-md flex items-center justify-center transition-all active:scale-90 ${isDark ? "bg-red-500/10 hover:bg-red-500/20" : "bg-red-50 hover:bg-red-100"}`}
            title="Finalizar reto">
            <X size={16} className="text-red-400" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full">
            <div className={`w-14 h-14 rounded-md flex items-center justify-center mb-4 ${isDark ? "bg-white/4" : "bg-slate-100"}`}>
              <Send size={24} className={isDark ? "text-slate-600" : "text-slate-300"} />
            </div>
            <p className={`text-[11px] font-medium text-center ${isDark ? "text-slate-500" : "text-slate-400"}`}>Inicia la conversación con {otherName || "el otro capitán"}</p>
          </div>
        )}
        {messages.map((msg) => {
          const isMe = msg.senderId === uid;
          return (
            <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
              <div className="flex items-end gap-2 max-w-[80%]">
                {!isMe && (
                  <div className="w-8 h-8 rounded-md overflow-hidden shrink-0" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "#F1F5F9" }}>
                    {msg.senderPhoto ? <img src={msg.senderPhoto} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><User size={14} className={isDark ? "text-slate-400" : "text-slate-500"} /></div>}
                  </div>
                )}
                <div className={`rounded-md px-4 py-2.5 ${isMe ? "bg-emerald-500 text-white" : isDark ? "bg-[#0A101D] border border-white/6 text-slate-200" : "bg-white border border-slate-200 text-slate-800"}`}>
                  {!isMe && <p className="text-[11px] font-semibold opacity-70 mb-0.5">{msg.senderName}</p>}
                  <p className="text-[12px] leading-snug wrap-break-word wrap-anywhere whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className={`px-4 py-3 border-t ${isDark ? "border-white/6" : "border-slate-200"}`}>
        {sendError && <p role="alert" className="text-[12px] font-semibold text-rose-500 mb-2">{sendError}</p>}
        <div className="flex gap-2">
          <input maxLength={1000} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Escribe un mensaje..."
            className={`flex-1 h-[46px] rounded-md px-4 text-[13px] font-medium outline-hidden border ${isDark ? "bg-[#0A101D] text-slate-100 border-white/6 placeholder-slate-500" : "bg-white text-slate-900 border-slate-200 placeholder-slate-400"}`} />
          <button aria-label="Enviar mensaje" onClick={handleSend} disabled={!input.trim() || sending}
            className="w-[46px] h-[46px] rounded-md bg-emerald-500 flex items-center justify-center transition-all active:scale-90 disabled:opacity-50">
            {sending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send size={18} className="text-white" />}
          </button>
        </div>
      </div>

      {/* Close Confirmation Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] px-5 py-6 animate-in fade-in duration-200" onClick={() => setShowCloseModal(false)}>
          <div className={`w-full max-w-sm rounded-md p-6 border text-center ${isDark ? "bg-[#0A101D] border-white/6" : "bg-white border-slate-200"}`} onClick={(e) => e.stopPropagation()}>
            <div className={`w-16 h-16 rounded-md flex items-center justify-center mx-auto mb-4 bg-red-500/10`}>
              <X size={28} className="text-red-500" />
            </div>
            <p className={`text-[15px] font-semibold mb-2 ${isDark ? "text-slate-100" : "text-slate-900"}`}>¿Finalizar reto?</p>
            <p className={`text-[13px] font-medium mb-6 ${isDark ? "text-slate-400" : "text-slate-500"}`}>El chat se cerrará y no podrán enviarse más mensajes.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowCloseModal(false)} className={`flex-1 py-3.5 rounded-md font-semibold text-[13px] ${isDark ? "bg-white/6 text-slate-300" : "bg-slate-100 text-slate-700"}`}>Cancelar</button>
              <button onClick={async () => { await matchmakingService.closeChallenge(challengeId); setShowCloseModal(false); router.back(); }}
                className="flex-1 py-3.5 rounded-md bg-red-500 text-white font-semibold text-[13px]">Finalizar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
