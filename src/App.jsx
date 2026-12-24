import { Component, useState, useEffect } from "react";
import { DB, gh } from "./db.js";
import {
  ChevronRight, CheckCircle,
  ExternalLink, Zap, Shield, Home, ArrowRight,
  Info, AlertTriangle, Search
} from "lucide-react";


// ─── Detective (Investigador) ─────────────────────────────────────────────────
const DETECTIVE_STEPS = [
  { id: 1, title: "Corpo do Implante", subtitle: "Qual é o formato geral do corpo?", icon: "🦷", options: [{ value: "conico", label: "Cônico", desc: "Afila progressivamente da plataforma ao ápice", icon: "▽" }, { value: "cilindrico", label: "Cilíndrico", desc: "Diâmetro uniforme ao longo do corpo", icon: "▭" }] },
  { id: 2, title: "Pescoço / Cervical", subtitle: "Onde está o nível da plataforma protética?", icon: "🔬", options: [{ value: "tissueLevel", label: "Tissue Level", desc: "Plataforma ao nível do tecido mole", icon: "↑" }, { value: "boneLevel", label: "Bone Level", desc: "Plataforma ao nível ósseo", icon: "↓" }] },
  { id: 3, title: "Roscas", subtitle: "Como são os filetes de rosca?", icon: "🔩", options: [{ value: "ativas", label: "Ativas / Agressivas", desc: "Roscas espaçadas, profundas, cortantes", icon: "≋" }, { value: "finas", label: "Finas / Compressivas", desc: "Roscas próximas, menor profundidade", icon: "≡" }] },
  { id: 4, title: "Ápice / Ponta", subtitle: "Qual é a morfologia da ponta?", icon: "🔍", options: [{ value: "arredondado", label: "Arredondado", desc: "Ponta arredondada, perfil suave", icon: "○" }, { value: "plano", label: "Plano", desc: "Base plana, perfil reto", icon: "□" }, { value: "fenda", label: "Com Fenda/Furo", desc: "Orifício apical ou fenda visível na RX", icon: "◎" }] },
  { id: 5, title: "Plataforma Protética", subtitle: "Qual é o tipo de conexão?", icon: "⚙️", options: [{ value: "HE", label: "Hex. Externo (HE)", desc: "Hexágono projetado acima da plataforma", icon: "⬡" }, { value: "HI", label: "Hex. Interno (HI)", desc: "Hexágono encaixado internamente", icon: "⬢" }, { value: "CM", label: "Cone Morse (CM)", desc: "Conexão cônica sem hexágono visível", icon: "◆" }] },
];


// ─── Estilos ──────────────────────────────────────────────────────────────────
const HEIGHT_DESCS = {
  "0.8": "Tecido muito fino — perfil subgengival mínimo",
  "1.0": "Tecido fino — GH 1mm (anterior / biótipo delgado)",
  "1.5": "Tecido fino — GH 1,5mm (anterior / biótipo delgado)",
  "2.0": "Tecido médio-fino — GH 2mm (padrão anterior)",
  "2.5": "Tecido médio — GH 2,5mm (padrão clínico mais frequente)",
  "3.0": "Tecido médio-espesso — GH 3mm (posterior / padrão)",
  "3.5": "Tecido espesso — GH 3,5mm (posterior / biótipo grosso)",
  "4.5": "Tecido muito espesso — GH 4,5mm (ganho ósseo / regeneração)",
  "unico": "Componente único — sem variação de altura gengival (sistema TLX)"
};
const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap');
  html,body{margin:0;padding:0;width:100%;min-height:100vh}
  #root{width:100%;min-height:100vh;display:flex;justify-content:center;background:#020617}
  *{box-sizing:border-box} body{background:#020617;font-family:'DM Sans',sans-serif;color:white}
  @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
  @keyframes sh{0%{background-position:-200% 0}100%{background-position:200% 0}}
  @keyframes fadeIn{from{opacity:0;transform:translateX(100%)}to{opacity:1;transform:translateX(0)}}
  @keyframes fadeInBack{from{opacity:0;transform:translateX(-100%)}to{opacity:1;transform:translateX(0)}}
  @keyframes pulse-ring{0%,100%{opacity:.4;transform:scale(1)}50%{opacity:.1;transform:scale(1.22)}}
  input{box-sizing:border-box;outline:none} input::placeholder{color:#94a3b8}
  ::-webkit-scrollbar{width:3px} ::-webkit-scrollbar-track{background:#0f172a} ::-webkit-scrollbar-thumb{background:#334155;border-radius:2px}
  @media print{
    html,body,#root{background:white!important;min-height:0!important}
    #root *{color:black!important}
    .no-print{display:none!important}
    .print-page{min-height:0!important;padding:0!important}
    .print-card{background:white!important;border:1px solid #ccc!important;break-inside:avoid}
    #root .print-sku{color:#1d4ed8!important}
    #root .print-brand{color:#555!important}
  }
  button{font-family:'DM Sans',sans-serif;}
  .hov{position:relative;cursor:pointer;transition:transform 200ms ease-out,box-shadow 200ms ease-out;}
  .hov:hover{transform:scale(1.20);box-shadow:0 8px 28px rgba(59,130,246,.30);z-index:2;}
  .fadein{animation:fadeIn .22s ease-out both}
  .fadein-back{animation:fadeInBack .22s ease-out both}
`;
function Sty() { return <style>{css}</style>; }
const G = {
  page: { minHeight: "100vh", display: "flex", flexDirection: "column", padding: "20px 16px 160px", gap: 14, maxWidth: 430, margin: "0 auto" },
  row: { display: "flex", alignItems: "center", gap: 10 },
  mono: { fontFamily: "monospace" },
};
const card = { width: "100%", borderRadius: 13, background: "rgba(30,41,59,0.95)", border: "1px solid rgba(71,85,105,0.8)", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 12, transition: "all .16s ease", color: "white", padding: "14px 16px" };

// ─── Armazenamento local ──────────────────────────────────────────────────────
function loadList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

// Identifica a consulta pelo caminho completo: o SKU não serve, pois vários itens não têm SKU ou o compartilham.
const HISTORY_ID_FIELDS = ["brand", "family", "line", "body", "tlxPlatform", "objective", "subtype", "gengivalHeight"];
const historyId = (item) => JSON.stringify(HISTORY_ID_FIELDS.map(f => item[f] ?? null));

// Rede de segurança: um erro de renderização mostra uma saída em vez de tela branca.
class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error("Erro ao renderizar a tela:", error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Unavailable title="Algo deu errado nesta tela" text="Volte ao início e tente novamente." onReset={this.props.onReset} />;
  }
}

function Unavailable({ title, text, onReset }) {
  return (
    <div role="alert" style={{ ...G.page, alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "white" }}>{title}</h2>
      <p style={{ margin: 0, fontSize: 12, color: "#94a3b8", lineHeight: 1.5 }}>{text}</p>
      <button type="button" onClick={onReset} style={{ padding: "12px 20px", borderRadius: 11, border: "1px solid #475569", background: "rgba(30,41,59,0.9)", color: "#cbd5e1", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>↩ Voltar ao início</button>
    </div>
  );
}

// ─── Componentes UI ───────────────────────────────────────────────────────────
function Logo() {
  return (
    <div style={{ position: "relative", width: 84, height: 84, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {/* Anel de brilho pulsando */}
      <div style={{ position: "absolute", width: 84, height: 84, borderRadius: "50%", border: "1.5px solid rgba(59,130,246,.55)", animation: "pulse-ring 2.8s ease-in-out infinite", pointerEvents: "none" }} />
      {/* Anel giratório */}
      <svg style={{ position: "absolute", animation: "spin 20s linear infinite" }} width="76" height="76" viewBox="0 0 76 76">
        <circle cx="38" cy="38" r="34" fill="none" stroke="#1e40af" strokeWidth="1" strokeDasharray="4 3" opacity=".6" />
      </svg>
      {/* Inner box glassmorphism */}
      <div style={{ width: 50, height: 50, borderRadius: 15, background: "linear-gradient(135deg,rgba(30,64,175,0.55),rgba(59,130,246,0.38))", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", border: "1px solid rgba(147,197,253,.38)", boxShadow: "0 0 24px rgba(59,130,246,.42), inset 0 1px 0 rgba(255,255,255,.18)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: "white", letterSpacing: -1 }}>SG</span>
      </div>
    </div>
  );
}

// Botão Voltar — emoticon Unicode ←
function Back({ onClick }) {
  return (
    <button onClick={onClick} aria-label="Voltar"
      style={{ width: 34, height: 34, borderRadius: 9, background: "rgba(30,41,59,0.9)", border: "1px solid #475569", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
      <span style={{ color: "#e2e8f0", fontSize: 20 }}>←</span>
    </button>
  );
}

function Hdr({ title, sub, color = "#94a3b8", onBack, onHome }) {
  return <div style={G.row}><Back onClick={onBack} /><div><h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "white" }}>{title}</h2>{sub && <p style={{ margin: 0, fontSize: 11, color }}>{sub}</p>}</div>{onHome && <button onClick={onHome} aria-label="Voltar ao início" style={{ width: 34, height: 34, borderRadius: 9, background: "rgba(30,41,59,0.9)", border: "1px solid #475569", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", marginLeft: "auto", flexShrink: 0 }}><span style={{ color: "#e2e8f0", fontSize: 20 }}>↩</span></button>}</div>;
}
function InfoBox({ color = "#3b82f6", icon, children }) {
  return <div style={{ padding: "10px 12px", borderRadius: 10, background: `${color}18`, border: `1px solid ${color}44`, display: "flex", gap: 7 }}>{icon}<p style={{ margin: 0, fontSize: 11, color, lineHeight: 1.5 }}>{children}</p></div>;
}
function Breadcrumb({ steps, brandColor }) {
  const s = steps.filter(Boolean);
  const activeColor = brandColor || "#60a5fa";
  return <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>{s.map((t, i) => <span key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>{i > 0 && <ChevronRight size={9} color="#475569" />}<span style={{ fontSize: 9, color: i === s.length - 1 ? activeColor : "#64748b", fontWeight: i === s.length - 1 ? 700 : 400 }}>{t}</span></span>)}</div>;
}
function ImplantShape({ shape, size = 90 }) {
  const S = size, b = "#3b82f6", bd = "#1d4ed8", bl = "#60a5fa", bg = "#1e293b";
  const shapes = {
    variobase: <svg width={S} height={S} viewBox="0 0 60 80"><rect x="19" y="8" width="22" height="30" rx="4" fill={bd} /><rect x="25" y="10" width="10" height="24" rx="3" fill={bg} /><line x1="30" y1="13" x2="30" y2="30" stroke={bl} strokeWidth="1.2" strokeDasharray="2,2" /><path d="M19,38 Q13,52 22,62 Q26,67 30,68 Q34,67 38,62 Q47,52 41,38 Z" fill={b} /><ellipse cx="30" cy="38" rx="11" ry="3.5" fill={bd} /><ellipse cx="30" cy="8" rx="11" ry="3" fill={bl} opacity=".8" /></svg>,
    variobase_wide: <svg width={S} height={S} viewBox="0 0 60 80"><rect x="18" y="8" width="24" height="28" rx="4" fill={bd} /><rect x="24" y="10" width="12" height="22" rx="3" fill={bg} /><line x1="30" y1="13" x2="30" y2="28" stroke={bl} strokeWidth="1.2" strokeDasharray="2,2" /><path d="M18,36 Q10,50 20,63 Q25,68 30,69 Q35,68 40,63 Q50,50 42,36 Z" fill={b} /><ellipse cx="30" cy="36" rx="12" ry="3.5" fill={bd} /><ellipse cx="30" cy="8" rx="12" ry="3" fill={bl} opacity=".8" /></svg>,
    pilar_cim: <svg width={S} height={S} viewBox="0 0 60 80"><rect x="22" y="48" width="16" height="16" rx="3" fill={bd} /><ellipse cx="30" cy="48" rx="8" ry="3" fill={b} /><path d="M22,48 L20,18 Q20,10 30,8 Q40,10 40,18 L38,48 Z" fill={b} /><ellipse cx="30" cy="10" rx="9" ry="4" fill={bl} opacity=".9" /></svg>,
    pilar_ang: <svg width={S} height={S} viewBox="0 0 60 80"><rect x="21" y="52" width="18" height="14" rx="3" fill={bd} /><ellipse cx="30" cy="52" rx="9" ry="3" fill={b} /><path d="M21,52 L17,22 Q16,12 28,9 Q40,8 42,18 L39,52 Z" fill={b} /><path d="M26,12 L24,44" stroke={bg} strokeWidth="6" strokeLinecap="round" /><path d="M26,14 L24,42" stroke={bl} strokeWidth="1.2" strokeDasharray="2,2" /><ellipse cx="25" cy="10" rx="8" ry="3.5" fill={bl} opacity=".9" transform="rotate(-10,25,10)" /></svg>,
    sra: <svg width={S} height={S} viewBox="0 0 60 80"><polygon points="30,72 39,67 39,57 30,52 21,57 21,67" fill={bd} /><polygon points="30,68 37,64 37,59 30,55 23,59 23,64" fill={b} opacity=".7" /><rect x="23" y="14" width="14" height="38" rx="3" fill={b} /><rect x="26" y="16" width="8" height="28" rx="2" fill={bg} /><line x1="30" y1="19" x2="30" y2="40" stroke={bl} strokeWidth="1.2" strokeDasharray="2,2" /><ellipse cx="30" cy="14" rx="7" ry="2.5" fill={bl} opacity=".9" /></svg>,
    cilindro: <svg width={S} height={S} viewBox="0 0 60 80"><rect x="20" y="10" width="20" height="56" rx="4" fill={b} /><rect x="24" y="13" width="12" height="48" rx="2" fill={bg} /><line x1="30" y1="16" x2="30" y2="58" stroke={bl} strokeWidth="1.2" strokeDasharray="3,2" /><ellipse cx="30" cy="10" rx="10" ry="3" fill={bl} opacity=".9" /><ellipse cx="30" cy="66" rx="10" ry="3" fill={bd} /></svg>,
  };
  return <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: S, height: S, borderRadius: 12, background: "linear-gradient(135deg,#0f172a,#1e293b)", border: "1px solid rgba(59,130,246,.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>{shapes[shape] || shapes.variobase}</div></div>;
}

// ─── TELA HOME ────────────────────────────────────────────────────────────────
function HomeScreen({ go, history, clearHistory }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px 16px" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, width: "100%" }}>
        {/* Logo + título */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 13 }}>
          <Logo />
          <div style={{ textAlign: "center" }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: -.5, color: "white" }}>Sartori<span style={{ color: "#3b82f6" }}> Guide</span></h1>
            <p style={{ margin: "4px 0 0", fontSize: 9, fontWeight: 600, letterSpacing: 4, textTransform: "uppercase", opacity: 0.6, background: "linear-gradient(90deg,#94a3b8,#e2e8f0,#94a3b8)", backgroundSize: "200% 100%", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", animation: "sh 3s linear infinite" }}>Implant Protocol System</p>
          </div>
        </div>

        {/* Card pergunta — glassmorphism sutil */}
        <div style={{ width: "100%", padding: "18px", borderRadius: 18, background: "rgba(15,23,42,.55)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid rgba(59,130,246,.22)", boxShadow: "0 1px 0 rgba(147,197,253,.12) inset, 0 8px 32px rgba(0,0,0,.28)", textAlign: "center" }}>
          <div style={{ fontSize: 26, marginBottom: 7 }}>🔍</div>
          <h2 style={{ margin: "0 0 5px", fontSize: 16, fontWeight: 700, color: "white" }}>Você conhece o implante instalado?</h2>
          <p style={{ margin: 0, fontSize: 12, color: "#94a3b8" }}>Escolha o fluxo para encontrar o componente correto</p>
        </div>

        {/* Consultas Recentes */}
        {history.length > 0 && (
          <div style={{ width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 1 }}>Consultas Recentes</span>
              <button onClick={clearHistory}
                style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 10, color: "#475569", padding: "2px 6px", borderRadius: 5 }}>
                Limpar histórico
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {history.map((item, i) => {
                const brand = DB[item.brand];
                return (
                  <button key={i} className="hov" onClick={() => go("result", { ...item })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 11, background: "rgba(30,41,59,0.95)", border: "1px solid #475569", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, textAlign: "left" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                      <div style={{ width: 26, height: 26, borderRadius: 7, background: brand ? `${brand.color}22` : "rgba(59,130,246,.15)", border: `1px solid ${brand ? brand.color : "#3b82f6"}66`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 800, color: brand ? brand.color : "#3b82f6", fontFamily: "monospace", flexShrink: 0 }}>
                        {brand ? brand.logo : "?"}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "white", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.name}</div>
                        <div style={{ fontSize: 9, color: "#60a5fa", fontFamily: "monospace", marginTop: 1 }}>{item.sku || "REF a verificar"}</div>
                      </div>
                    </div>
                    <span style={{ fontSize: 12, color: "#475569", flexShrink: 0 }}>→</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Botões */}
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
          {/* Botão 1 — Conheço o implante */}
          <button className="hov" onClick={() => go("brandSelect", {})}
            style={{ width: "100%", padding: "16px 18px", borderRadius: 14, border: "none", cursor: "pointer", background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 6px 24px rgba(59,130,246,.32)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 50, background: "rgba(255,255,255,.22)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>🦷</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "white" }}>Conheço o implante</div>
            </div>
            <span style={{ fontSize: 16, color: "rgba(255,255,255,.8)" }}>→</span>
          </button>

          {/* Botão 2 — Quero identificar */}
          <button className="hov" onClick={() => go("detective", {})}
            style={{ width: "100%", padding: "16px 18px", borderRadius: 14, cursor: "pointer", background: "rgba(15,23,42,.6)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", border: "1px solid #475569", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 50, background: "rgba(59,130,246,.18)", border: "1px solid rgba(59,130,246,.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>🔬</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0" }}>Quero identificar o implante</div>
            </div>
            <span style={{ fontSize: 16, color: "#475569" }}>→</span>
          </button>
        </div>

        <button onClick={() => go("about", {})} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, padding: "4px 8px", borderRadius: 6 }}>
          <span style={{ fontSize: 11 }}>ℹ️</span>
          <span style={{ fontSize: 9, color: "#334155" }}>v5.0 · 11 marcas · Sobre</span>
        </button>
      </div>
    </div>
  );
}

// ─── ABOUT ────────────────────────────────────────────────────────────────────
function About({ go }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", padding: "20px 16px 40px", gap: 20, maxWidth: 430, margin: "0 auto" }} className="fadein">
      <Hdr title="Sobre" onBack={() => go("home", {}, "back")} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, paddingTop: 12 }}>
        <Logo />
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "white", letterSpacing: -0.5 }}>Implante<span style={{ color: "#3b82f6" }}> Guide</span></h1>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ padding: "14px 16px", borderRadius: 12, background: "rgba(30,41,59,0.95)", border: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "#94a3b8" }}>Versão</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: "white", fontFamily: "monospace" }}>1.0.0</span>
        </div>
        <div style={{ padding: "14px 16px", borderRadius: 12, background: "rgba(30,41,59,0.95)", border: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "#94a3b8" }}>Base de dados atualizada em</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: "white" }}>Abril 2026</span>
        </div>
      </div>
      <div style={{ padding: "16px", borderRadius: 12, background: "rgba(245,158,11,.08)", border: "1px solid rgba(245,158,11,.25)" }}>
        <p style={{ margin: "0 0 6px", fontSize: 10, fontWeight: 700, color: "#f59e0b", textTransform: "uppercase", letterSpacing: 1 }}>Aviso Legal</p>
        <p style={{ margin: 0, fontSize: 11, color: "#94a3b8", lineHeight: 1.6 }}>
          As informações apresentadas neste aplicativo têm caráter exclusivamente informativo e de apoio à decisão clínica. A confirmação dos componentes, torques e protocolos é de responsabilidade exclusiva do profissional habilitado. Consulte sempre a bula, o catálogo oficial do fabricante e a documentação técnica antes de qualquer procedimento.
        </p>
      </div>
    </div>
  );
}

// ─── DETECTIVE ────────────────────────────────────────────────────────────────
const RX_REFS = [
  { key: "cm", label: "Cone Morse", desc: "Conexão cônica de alto engajamento", color: "#f59e0b" },
  { key: "hi", label: "Hexágono Interno", desc: "Hexágono interno indexado", color: "#3b82f6" },
  { key: "he", label: "Hexágono Externo", desc: "Hexágono externo tradicional", color: "#10b981" },
  { key: "cmi", label: "Cone Morse Indexado", desc: "Cone morse com indexação rotacional", color: "#a78bfa" },
];

const RX_CHECKLIST = [
  { key: "nivel", label: "Nível do implante", opts: ["Ósseo", "Tecidual", "Não sei"] },
  { key: "conexao", label: "Conexão protética", opts: ["Hexágono Externo (HE)", "Hexágono Interno (HI)", "Cone Morse (CM)", "Não sei"] },
  { key: "corpo", label: "Corpo", opts: ["Cilíndrico", "Cônico", "Não sei"] },
  { key: "roscas", label: "Roscas", opts: ["Simples", "Duplas", "Agressivas", "Não sei"] },
  { key: "apice", label: "Ápice", opts: ["Arredondado", "Cortante", "Com fenda/furo", "Não sei"] },
  { key: "comprimento", label: "Comprimento estimado", opts: ["Menor que 10mm", "Entre 10-13mm", "Maior que 13mm", "Não sei"] },
  { key: "protese", label: "Componente protético instalado", opts: ["Sim, há pilar/coroa acoplado", "Não, implante exposto", "Não sei"] },
];

function buildRxPrompt(checks) {
  const lines = RX_CHECKLIST.map(c => `- ${c.label}: ${checks[c.key] || "Não informado"}`).join("\n");
  return `Você é um especialista em implantodontia. Analise esta radiografia periapical.

Informações fornecidas pelo clínico:
${lines}

ATENÇÃO: Se houver componente protético instalado, analise separadamente o corpo do implante das estruturas protéticas sobrepostas. Não confunda pilar, coroa ou cicatrizador com o corpo do implante.

Com base na RX e nas informações acima, identifique:
1) Tipo de conexão protética confirmada
2) Características morfológicas do implante
3) Marcas e sistemas mais prováveis

Responda em português, de forma objetiva e clínica. Formate a resposta em texto corrido sem markdown.`;
}

function DetectiveRX() {
  const [img, setImg] = useState(null);
  const [checks, setChecks] = useState({});
  const [aiReply, setAiReply] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiCopied, setAiCopied] = useState(false);
  const [drag, setDrag] = useState(false);

  const handleFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => { setImg(e.target.result); setAiReply(null); };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!img || aiLoading) return;
    setAiLoading(true);
    setAiReply(null);
    try {
      const [header, base64] = img.split(",");
      const mediaType = header.match(/data:(image\/\w+);/)?.[1] || "image/jpeg";
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: buildRxPrompt(checks), image: base64, mediaType, mode: "detective_rx" }),
      });
      const data = await res.json();
      setAiReply(data.reply || data.error || "Sem resposta.");
    } catch {
      setAiReply("Erro ao conectar com o assistente.");
    } finally {
      setAiLoading(false);
    }
  };

  const toggle = (key, val) => setChecks(prev => ({ ...prev, [key]: prev[key] === val ? undefined : val }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Instrução */}
      <div style={{ padding: "12px 14px", borderRadius: 11, background: "rgba(30,41,59,0.8)", border: "1px solid #334155" }}>
        <div style={{ fontSize: 12, color: "#cbd5e1", lineHeight: 1.6 }}>📋 Faça o upload da RX do implante desconhecido.</div>
        <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>💡 Para melhor resultado, use RX periapical com boa definição.</div>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); }}
        onClick={() => document.getElementById("rx-upload-input").click()}
        style={{ borderRadius: 14, border: `2px dashed ${drag ? "#3b82f6" : "#334155"}`, background: drag ? "rgba(59,130,246,.08)" : "rgba(15,23,42,0.6)", padding: "28px 16px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, cursor: "pointer", transition: "all .2s", minHeight: 140 }}
      >
        <input id="rx-upload-input" type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => handleFile(e.target.files[0])} />
        {img ? (
          <img src={img} alt="RX upload" style={{ maxWidth: "100%", maxHeight: 220, borderRadius: 10, objectFit: "contain" }} />
        ) : (
          <>
            <div style={{ fontSize: 36 }}>📷</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "white" }}>Arraste ou clique para enviar</div>
            <div style={{ fontSize: 10, color: "#64748b" }}>JPG, PNG ou WEBP</div>
          </>
        )}
      </div>

      {/* Checklist — aparece após upload */}
      {img && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Checklist clínico (opcional)</div>
          {RX_CHECKLIST.map(item => (
            <div key={item.key} style={{ background: "rgba(30,41,59,0.8)", borderRadius: 10, padding: "10px 12px", border: "1px solid #1e293b" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1", fontWeight: 600, marginBottom: 8 }}>{item.label}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {item.opts.map(opt => {
                  const active = checks[item.key] === opt;
                  return (
                    <button key={opt} onClick={() => toggle(item.key, opt)}
                      style={{ padding: "8px 12px", borderRadius: 8, border: `1px solid ${active ? "#3b82f6" : "#334155"}`, background: active ? "rgba(59,130,246,.25)" : "rgba(30,41,59,0.9)", color: active ? "#93c5fd" : "#94a3b8", fontSize: 12, fontWeight: active ? 700 : 400, cursor: "pointer", textAlign: "left", transition: "all .15s" }}>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ações */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <button
          onClick={handleAnalyze}
          disabled={!img || aiLoading}
          style={{ padding: "14px", borderRadius: 12, border: "none", cursor: !img || aiLoading ? "not-allowed" : "pointer", background: !img || aiLoading ? "rgba(59,130,246,.4)" : "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "white", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
        >
          {aiLoading ? "⏳ Analisando..." : "🤖 Analisar com IA"}
        </button>
        {aiReply && (
          <div style={{ padding: "14px", borderRadius: 10, background: "rgba(15,23,42,0.95)", border: "1px solid #3b82f6", fontSize: 12, color: "#e2e8f0", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
            <div style={{ fontSize: 10, color: "#60a5fa", fontWeight: 700, marginBottom: 6 }}>🤖 ANÁLISE DA IA</div>
            {aiReply}
          </div>
        )}
        {aiReply && (
          <button
            type="button"
            onClick={async () => {
              const ts = new Date().toLocaleString("pt-BR");
              const text = `🤖 ANÁLISE DE IMPLANTE — Implante Guide\n\n${aiReply}\n\n⚠️ Análise sugestiva gerada por IA. Confirme a identificação com a documentação do paciente, catálogo oficial do fabricante e avaliação clínica antes de qualquer procedimento.\n\nGerado em: ${ts}`;
              try {
                await navigator.clipboard.writeText(text);
                setAiCopied(true);
                setTimeout(() => setAiCopied(false), 2500);
              } catch {
                // fallback silencioso — não quebra a UI
              }
            }}
            style={{ padding: "12px", borderRadius: 11, border: "1px solid #475569", cursor: "pointer", background: aiCopied ? "linear-gradient(135deg,#059669,#10b981)" : "rgba(30,41,59,0.9)", color: aiCopied ? "white" : "#cbd5e1", fontSize: 11, fontWeight: aiCopied ? 700 : 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "all .35s ease" }}
          >
            {aiCopied ? "✓ Copiado!" : (<><svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>Copiar análise</>)}
          </button>
        )}
        {aiReply && (
          <InfoBox color="#f59e0b" icon={<AlertTriangle size={12} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />}>
            Análise sugestiva gerada por IA. Confirme a identificação com a documentação do paciente, catálogo oficial do fabricante e avaliação clínica antes de qualquer procedimento.
          </InfoBox>
        )}
        {img && (
          <button onClick={() => { setImg(null); setChecks({}); setAiReply(null); }}
            style={{ padding: "10px", borderRadius: 10, border: "1px solid #334155", cursor: "pointer", background: "rgba(30,41,59,0.8)", color: "#94a3b8", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            ✕ Remover imagem
          </button>
        )}
      </div>

      {/* Banco de referências */}
      <div>
        <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Referências por Conexão</div>
        <div style={{ fontSize: 10, color: "#64748b", marginBottom: 10 }}>📖 Use como referência para responder o checklist abaixo</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {RX_REFS.map(ref => (
            <div key={ref.key} style={{ borderRadius: 12, background: "rgba(30,41,59,0.9)", border: `1px solid ${ref.color}44`, overflow: "hidden", cursor: "default" }}>
              <div style={{ padding: "10px 12px", borderBottom: `1px solid ${ref.color}22` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "white", marginBottom: 2 }}>{ref.label}</div>
                <div style={{ fontSize: 9, color: "#64748b", lineHeight: 1.4 }}>{ref.desc}</div>
              </div>
              <div style={{ height: 90, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 4 }}>
                <div style={{ fontSize: 20 }}>🦷</div>
                <div style={{ fontSize: 9, color: "#475569" }}>RX em breve</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Detective({ go }) {
  return (
    <div style={G.page} className="fadein">
      {/* Header */}
      <div style={G.row}>
        <Back onClick={() => go("home", {}, "back")} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "white" }}>Identificar Implante</div>
          <div style={{ fontSize: 10, color: "#64748b" }}>Análise radiográfica com IA</div>
        </div>
      </div>

      <DetectiveRX />
    </div>
  );
}

// ─── HELPER: logo de conexão protética ────────────────────────────────────────
function connLogo(label) {
  if (label === "Bone Level") return "/logo_BL.png";
  if (label === "Tissue Level") return "/logo_TL.png";
  if (label.includes("Cone Morse") || label.includes("Grand Morse") || label.includes("NobelActive") || label.includes("Xive")) return "/logo_CM.png";
  if (label.includes("Hexágono Externo") || label.includes("Hex. Externo")) return "/logo_HE.png";
  if (label.includes("Hexágono Interno")) return "/logo_HI.png";
  return null;
}

// ─── SELEÇÃO DE MARCA ─────────────────────────────────────────────────────────
function isCompatible(brand, ct) {
  if (!ct) return true;
  return Object.values(brand.families).some(fam =>
    Object.values(fam.lines).some(line => {
      const c = (line.connection || "").toLowerCase();
      if (ct === "HE") return c.includes("he") || c.includes("externo");
      if (ct === "HI") return c.includes("hi") || c.includes("interno");
      if (ct === "CM") return c.includes("morse") || c.includes("torcfit") || c.includes("crossfit");
      return false;
    })
  );
}

function BrandSelect({ go, state = {}, favorites, toggleFavorite }) {
  const [search, setSearch] = useState("");
  const { detectedConnection: ct } = state;

  const filtered = Object.entries(DB)
    .filter(([, brand]) => brand.label.toLowerCase().includes(search.toLowerCase()))
    .sort(([aKey, a], [bKey, b]) => {
      if (ct) {
        const aComp = isCompatible(a, ct);
        const bComp = isCompatible(b, ct);
        if (aComp !== bComp) return aComp ? -1 : 1;
      }
      const aFav = favorites.includes(aKey);
      const bFav = favorites.includes(bKey);
      if (aFav !== bFav) return aFav ? -1 : 1;
      return a.label.localeCompare(b.label, "pt-BR");
    });

  const ctLabel = ct === "HE" ? "Hexágono Externo" : ct === "HI" ? "Hexágono Interno" : ct === "CM" ? "Cone Morse" : null;

  return (
    <div style={G.page} className="fadein">
      <Hdr title="Selecionar Marca" sub={`${Object.keys(DB).length} marcas disponíveis`} onBack={() => go("home", {}, "back")} />
      {ct && (
        <InfoBox color="#f59e0b" icon={<Info size={11} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />}>
          Conexão identificada: <strong>{ctLabel}</strong> — marcas compatíveis destacadas abaixo.
        </InfoBox>
      )}
      <div style={{ position: "relative" }}>
        <Search size={13} color="#64748b" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
        <input
          type="text"
          placeholder="Buscar marca..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: "100%", padding: "10px 12px 10px 34px", borderRadius: 10, background: "rgba(30,41,59,0.95)", border: "1px solid #475569", color: "white", fontSize: 13 }}
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {filtered.length === 0
          ? <p style={{ color: "#64748b", fontSize: 12, textAlign: "center" }}>Nenhuma marca encontrada.</p>
          : filtered.map(([key, brand]) => {
            const compat = isCompatible(brand, ct);
            return (
              <button key={key} className="hov" onClick={() => go("familySelect", { brand: key })}
                style={{ ...card, border: `1px solid ${compat ? brand.color : brand.color + "44"}`, opacity: ct && !compat ? 0.45 : 1 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: `${brand.color}22`, border: `1px solid ${brand.color}66`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color: brand.color, fontFamily: "monospace", flexShrink: 0 }}>{brand.logo}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, color: "white", fontSize: 14 }}>{brand.label}</div>
                  <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 1 }}>
                    {Object.values(brand.families).map(f => f.label).join(" · ")}
                  </div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); toggleFavorite(key); }} aria-label={favorites.includes(key) ? "Remover favorito" : "Favoritar"}
                  style={{ width: 30, height: 30, borderRadius: 8, border: favorites.includes(key) ? "1px solid #f59e0b" : "1px solid #334155", background: favorites.includes(key) ? "rgba(245,158,11,.15)" : "transparent", cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all .2s", marginRight: 4 }}>
                  {favorites.includes(key) ? "⭐" : "☆"}
                </button>
                <ChevronRight size={14} color={brand.color} />
              </button>
            );
          })
        }
      </div>
    </div>
  );
}

// ─── FAMÍLIA ──────────────────────────────────────────────────────────────────
function FamilySelect({ state, go }) {
  const brand = DB[state.brand];
  const isStr = state.brand === "straumann";
  return (
    <div style={G.page} className="fadein">
      <Hdr title={isStr ? "Tipo de Implante" : "Conexão Protética"} sub={brand.label} color={brand.color} onBack={() => go("brandSelect", {}, "back")} onHome={() => go("home", {})} />
      <Breadcrumb steps={[brand.label]} brandColor={brand.color} />
      {isStr && <InfoBox color="#3b82f6" icon={<Info size={11} color="#3b82f6" style={{ flexShrink: 0, marginTop: 1 }} />}>
        <strong style={{ color: "white" }}>Bone Level:</strong> plataforma ao nível da crista óssea. <strong style={{ color: "white" }}>Tissue Level:</strong> colar transmucoso integrado ao implante.
      </InfoBox>}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {Object.entries(brand.families).map(([key, fam]) => (
          <button key={key} className="hov" onClick={() => go("lineSelect", { ...state, family: key })}
            style={{ ...card, padding: "16px" }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: "rgba(51,65,85,0.8)", border: "1px solid #64748b", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {connLogo(fam.label) ? <img src={connLogo(fam.label)} alt={fam.label} style={{ width: 36, height: 36, objectFit: "contain" }} /> : <span style={{ fontSize: 26 }}>{fam.icon}</span>}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: "white", fontSize: 14, marginBottom: 3 }}>{fam.label}</div>
              <div style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.4 }}>{fam.desc}</div>
              {fam.avisoIncompatibilidade && (
                <div style={{ marginTop: 5, fontSize: 9, color: "#ef4444", fontWeight: 700, lineHeight: 1.35, display: "flex", gap: 4 }}>
                  <span aria-hidden="true">⚠️</span>
                  <span>Não compatível com componentes Conical Connection (CC)</span>
                </div>
              )}
            </div>
            <ChevronRight size={14} color="#475569" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── LINHA ────────────────────────────────────────────────────────────────────
function lineNext(line) {
  return line.hasBodySelect ? "bodySelect" : line.isTLX ? "tlxPlatform" : "objectiveSelect";
}

function LineSelect({ state, go }) {
  const brand = DB[state.brand];
  const fam = brand.families[state.family];
  const lines = Object.entries(fam.lines);

  useEffect(() => {
    if (lines.length === 1) {
      const [lineKey, line] = lines[0];
      go(lineNext(line), { ...state, line: lineKey });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (lines.length === 1) return <div style={G.page} />;

  return (
    <div style={G.page} className="fadein">
      <Hdr title="Linha do Implante" sub={`${brand.label} — ${fam.label}`} color={brand.color} onBack={() => go("familySelect", state, "back")} onHome={() => go("home", {})} />
      <Breadcrumb steps={[brand.label, fam.label]} brandColor={brand.color} />
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {lines.map(([key, line]) => (
          <button key={key} className="hov" onClick={() => go(lineNext(line), { ...state, line: key })}
            style={{ ...card, padding: "16px" }}>
            <div style={{ width: 44, height: 44, borderRadius: 11, background: "rgba(51,65,85,0.8)", border: "1px solid #64748b", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {connLogo(line.label) ? <img src={connLogo(line.label)} alt={line.label} style={{ width: 32, height: 32, objectFit: "contain" }} /> : <span style={{ fontSize: 22 }}>{line.icon}</span>}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: "white", fontSize: 13, marginBottom: 3 }}>{line.label}</div>
              <div style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.4 }}>{line.desc}</div>
            </div>
            <ChevronRight size={14} color="#475569" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── SELEÇÃO DE CORPO (RB / WB) ───────────────────────────────────────────────
function BodySelect({ state, go }) {
  const brand = DB[state.brand];
  const fam = brand.families[state.family];
  const line = fam.lines[state.line];
  const lines = Object.entries(fam.lines);
  // Família com 1 linha pula lineSelect (auto-skip); voltar deve ir direto a familySelect.
  const backScreen = lines.length > 1 ? "lineSelect" : "familySelect";
  // Título/sub/info da tela são parametrizáveis pela linha; default mantém Straumann (RB/WB).
  const selectTitle = line.selectTitle || "Corpo do Implante";
  const selectSub = line.selectSub || "Regular Body (RB) ou Wide Body (WB)?";
  const aviso = line.avisoIncompatibilidade || fam.avisoIncompatibilidade;
  return (
    <div style={G.page} className="fadein">
      <Hdr title={selectTitle} sub={selectSub} color={brand.color} onBack={() => go(backScreen, state, "back")} onHome={() => go("home", {})} />
      <Breadcrumb steps={[brand.label, fam.label, line.label]} brandColor={brand.color} />
      {aviso && (
        <InfoBox color="#ef4444" icon={<Info size={11} color="#ef4444" style={{ flexShrink: 0, marginTop: 1 }} />}>
          <strong style={{ color: "white" }}>Incompatibilidade:</strong> {aviso}
        </InfoBox>
      )}
      <InfoBox color="#3b82f6" icon={<Info size={11} color="#3b82f6" style={{ flexShrink: 0, marginTop: 1 }} />}>
        {line.selectInfo || <>Verifique o <strong style={{ color: "white" }}>diâmetro do implante</strong> na documentação clínica ou na embalagem para identificar o corpo correto.</>}
      </InfoBox>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {line.bodyOptions.map((b) => {
          const c = b.color || "#64748b"; // plataforma "sem cor" (ex.: 3.0) usa cinza neutro
          return (
          <button key={b.key} className="hov" onClick={() => go("objectiveSelect", { ...state, body: b.key })}
            style={{ ...card, padding: "16px", border: `1px solid ${c}55` }}>
            <div style={{ width: 44, height: 44, borderRadius: 11, background: `${c}22`, border: `1px solid ${c}66`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0, gap: 2 }}>
              <span style={{ fontSize: 11, color: c, fontWeight: 800 }}>{b.key}</span>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: "white", fontSize: 13, marginBottom: 2 }}>{b.label}</div>
              <div style={{ fontWeight: 800, color: c, fontSize: 12, marginBottom: 3 }}>{b.diam}</div>
              <div style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.4 }}>{b.desc}</div>
            </div>
            <ChevronRight size={14} color="#475569" />
          </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── PLATAFORMA TLX ───────────────────────────────────────────────────────────
function TLXPlatform({ state, go }) {
  const brand = DB[state.brand];
  const fam = brand.families[state.family];
  const line = fam.lines[state.line];
  return (
    <div style={G.page} className="fadein">
      <Hdr title="Plataforma TLX" sub="Selecione o pescoço do implante" color="#3b82f6" onBack={() => go("lineSelect", state, "back")} onHome={() => go("home", {})} />
      <Breadcrumb steps={[brand.label, fam.label, line.label]} brandColor={brand.color} />
      <InfoBox color="#3b82f6" icon={<Info size={11} color="#3b82f6" style={{ flexShrink: 0, marginTop: 1 }} />}>
        Marcação a laser no implante: <strong style={{ color: "white" }}>NT (1 ponto) · RT (2 pontos) · WT (3 pontos)</strong>. Nunca misture pilares de plataformas diferentes.
      </InfoBox>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {line.tlxPlatforms.map((p) => (
          <button key={p.key} className="hov" onClick={() => go("objectiveSelect", { ...state, tlxPlatform: p.key })}
            style={{ ...card, padding: "16px", border: `1px solid ${p.color}55` }}>
            <div style={{ width: 44, height: 44, borderRadius: 11, background: `${p.color}22`, border: `1px solid ${p.color}66`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0, gap: 2 }}>
              <span style={{ fontSize: 10, color: p.color, fontWeight: 800 }}>{p.key}</span>
              <span style={{ fontSize: 9, color: p.color, opacity: .7 }}>{p.dot}</span>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: "white", fontSize: 13, marginBottom: 2 }}>{p.label}</div>
              <div style={{ fontWeight: 800, color: p.color, fontSize: 12, marginBottom: 3 }}>{p.diam}</div>
              <div style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.4 }}>{p.desc}</div>
            </div>
            <ChevronRight size={14} color="#475569" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── OBJETIVO ─────────────────────────────────────────────────────────────────
function ObjectiveSelect({ state, go }) {
  const brand = DB[state.brand];
  const fam = brand.families[state.family];
  const line = fam.lines[state.line];
  const lines = Object.entries(fam.lines);
  const backScreen = line.isTLX ? "tlxPlatform" : line.hasBodySelect ? "bodySelect" : (lines.length > 1 ? "lineSelect" : "familySelect");
  const tlxPlat = line.isTLX ? line.tlxPlatforms?.find(p => p.key === state.tlxPlatform) : null;
  const bodyOpt = line.hasBodySelect && state.body ? line.bodyOptions?.find(b => b.key === state.body) : null;
  const objectives = Object.entries(line.objectives).filter(([, obj]) =>
    !state.body || (obj.subtypes || []).some(s => !s.body || s.body === state.body)
  );
  const aviso = line.avisoIncompatibilidade || fam.avisoIncompatibilidade;
  return (
    <div style={G.page} className="fadein">
      <Hdr title="Objetivo Protético" sub="Unitária ou Prótese Unida?" onBack={() => go(backScreen, state, "back")} onHome={() => go("home", {})} />
      <Breadcrumb steps={[brand.label, fam.label, line.label, tlxPlat ? `${tlxPlat.key} ${tlxPlat.diam}` : bodyOpt ? `${bodyOpt.key} ${bodyOpt.diam}` : null, null].filter(Boolean)} brandColor={brand.color} />
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {aviso && (
          <InfoBox color="#ef4444" icon={<Info size={11} color="#ef4444" style={{ flexShrink: 0, marginTop: 1 }} />}>
            <strong style={{ color: "white" }}>Incompatibilidade:</strong> {aviso}
          </InfoBox>
        )}
        {line.connectionMode === "UNIFIED" && (
          <InfoBox color="#10b981" icon={<Info size={11} color="#10b981" style={{ flexShrink: 0, marginTop: 1 }} />}>
            <strong style={{ color: "white" }}>Plataforma única {line.plataformaUnica}.</strong> Conexão unificada — a mesma plataforma {line.plataformaUnica} serve todos os diâmetros, sem derivação.
          </InfoBox>
        )}
        {objectives.length === 0 && (
          <InfoBox color="#3b82f6" icon={<Info size={11} color="#3b82f6" style={{ flexShrink: 0, marginTop: 1 }} />}>
            <strong style={{ color: "white" }}>Componentes em breve.</strong> Esta versão cobre a navegação e a derivação de plataforma. Os componentes protéticos e SKUs desta linha serão adicionados em etapa posterior.
          </InfoBox>
        )}
        {objectives.map(([key, obj]) => (
          <button key={key} className="hov" onClick={() => go("subtypeSelect", { ...state, objective: key })}
            style={{ ...card, padding: "18px", border: `1px solid ${key === "unitaria" ? "rgba(59,130,246,.35)" : "rgba(16,185,129,.35)"}` }}>
            <div style={{ fontSize: key === "unitaria" ? 26 : 18, width: 50, height: 50, borderRadius: 12, background: key === "unitaria" ? "rgba(59,130,246,.18)" : "rgba(16,185,129,.15)", border: `1px solid ${key === "unitaria" ? "rgba(59,130,246,.4)" : "rgba(16,185,129,.4)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, whiteSpace: "nowrap", letterSpacing: key === "unitaria" ? 0 : 1 }}>{obj.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: "white", fontSize: 14, marginBottom: 4 }}>{obj.label}</div>
              <div style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.5 }}>{obj.desc}</div>
            </div>
            <ChevronRight size={14} color="#475569" />
          </button>
        ))}
      </div>
      {state.brand === "straumann" && (
        <InfoBox color="#f59e0b" icon={<Info size={11} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />}>
          <strong>Unitária:</strong> Variobase® (coroa única). &nbsp;<strong>Unida:</strong> SRA / MUA (múltiplos implantes em prótese fixa unida).
        </InfoBox>
      )}
    </div>
  );
}

// ─── SUBTIPO ──────────────────────────────────────────────────────────────────
function SubtypeSelect({ state, go }) {
  const brand = DB[state.brand];
  const fam = brand.families[state.family];
  const line = fam.lines[state.line];
  const obj = line.objectives[state.objective];
  const isTLX = !!line.isTLX;
  const allSubs = isTLX ? obj.subtypes.filter(s => s.plat === state.tlxPlatform) : obj.subtypes;
  const subs = state.body ? allSubs.filter(s => !s.body || s.body === state.body) : allSubs;
  const tlxPlat = isTLX ? line.tlxPlatforms?.find(p => p.key === state.tlxPlatform) : null;
  const bodyOpt = line.hasBodySelect && state.body ? line.bodyOptions?.find(b => b.key === state.body) : null;
  return (
    <div style={G.page} className="fadein">
      <Hdr title="Componente Protético" sub={obj.label} onBack={() => go("objectiveSelect", state, "back")} onHome={() => go("home", {})} />
      <Breadcrumb steps={[brand.label, fam.label, line.label, tlxPlat ? tlxPlat.key : bodyOpt ? `${bodyOpt.key} ${bodyOpt.diam}` : null, obj.label].filter(Boolean)} brandColor={brand.color} />
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {subs.map((st) => (
          <button key={st.key} className="hov" onClick={() => go(isTLX ? "result" : "heightSelect", { ...state, subtype: st.key, gengivalHeight: isTLX ? "unico" : null })}
            style={{ ...card, padding: "16px" }}>
            <div style={{ fontSize: 20, width: 42, height: 42, borderRadius: 10, background: "rgba(51,65,85,0.8)", border: "1px solid #64748b", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{st.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: "white", fontSize: 13, marginBottom: 3 }}>{st.label}</div>
              <div style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.4 }}>{st.desc}</div>
            </div>
            <ChevronRight size={14} color="#475569" style={{ flexShrink: 0 }} />
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── ALTURA GENGIVAL ──────────────────────────────────────────────────────────
function HeightSelect({ state, go }) {
  const brand = DB[state.brand];
  const fam = brand.families[state.family];
  const line = fam.lines[state.line];
  const obj = line.objectives[state.objective];
  const st = obj.subtypes.find(s => s.key === state.subtype);
  return (
    <div style={G.page} className="fadein">
      <Hdr title="Altura Gengival" sub={st?.label} color="#10b981" onBack={() => go("subtypeSelect", state, "back")} onHome={() => go("home", {})} />
      <Breadcrumb steps={[brand.label, fam.label, line.label, obj.label, st?.label]} brandColor={brand.color} />
      <InfoBox color="#10b981" icon={<Info size={11} color="#10b981" style={{ flexShrink: 0, marginTop: 1 }} />}>
        Meça a espessura do tecido mole com sonda periodontal para escolher a altura gengival correta.
      </InfoBox>
      <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        {Object.keys(st.heights).map((h) => (
          <button key={h} className="hov" onClick={() => go("result", { ...state, gengivalHeight: h })}
            style={{ ...card }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, width: 18 }}>
              <div style={{ width: 4, height: Math.round(parseFloat(h) * 7) + 8, minHeight: 8, borderRadius: 2, background: "linear-gradient(180deg,#10b981,#059669)" }} />
            </div>
            <div style={{ flex: 1 }}>
              <span style={{ ...G.mono, fontSize: 15, fontWeight: 800, color: "white" }}>{h.replace(".", ",")} mm</span>
              <p style={{ margin: "2px 0 0", fontSize: 10, color: "#94a3b8", lineHeight: 1.4 }}>{HEIGHT_DESCS[h] || ""}</p>
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              {st.heights[h]?.sku
                ? <><div style={{ fontSize: 8, color: "#64748b", marginBottom: 1 }}>REF.</div><div style={{ ...G.mono, fontSize: 9, color: "#60a5fa" }}>{st.heights[h].sku}</div></>
                : <div style={{ fontSize: 8, color: "#f59e0b", background: "rgba(245,158,11,.15)", border: "1px solid rgba(245,158,11,.4)", borderRadius: 4, padding: "2px 5px", fontWeight: 700 }}>verificar eShop</div>
              }
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── RESULTADO ────────────────────────────────────────────────────────────────
function Result({ state, go, addToCart, reset, addToHistory }) {
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);
  const brand = DB[state.brand];
  const fam = brand?.families[state.family];
  const line = fam?.lines[state.line];
  const obj = line?.objectives[state.objective];
  const st = obj?.subtypes.find(s => s.key === state.subtype);
  const isTLX = !!line?.isTLX;
  const comp = st?.heights?.[isTLX ? "unico" : state.gengivalHeight];
  const tlxPlat = isTLX ? line.tlxPlatforms?.find(p => p.key === state.tlxPlatform) : null;
  const bodyOpt = line?.hasBodySelect && state.body ? line.bodyOptions?.find(b => b.key === state.body) : null;
  const backScreen = isTLX ? "subtypeSelect" : "heightSelect";

  useEffect(() => {
    if (comp && addToHistory) {
      addToHistory({
        brand: state.brand, family: state.family, line: state.line,
        body: state.body, tlxPlatform: state.tlxPlatform, objective: state.objective,
        subtype: state.subtype, gengivalHeight: state.gengivalHeight,
        name: comp.name, sku: comp.sku, label: brand.label,
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Consultas salvas podem apontar para linhas que saíram ou mudaram de lugar no banco.
  if (!comp) return <Unavailable title="Componente não encontrado" text="Esta consulta foi salva em uma versão anterior do app e o componente mudou de lugar. Faça a consulta novamente." onReset={reset} />;

  return (
    <div style={G.page} className="fadein">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Back onClick={() => go(backScreen, state, "back")} />
        <span style={{ fontSize: 9, color: "#10b981", fontWeight: 700, textTransform: "uppercase", letterSpacing: .8 }}>✓ Componente Encontrado</span>
        {/* Botão Reiniciar — emoticon Unicode ↺ */}
        <button onClick={reset} aria-label="Reiniciar consulta"
          style={{ width: 34, height: 34, borderRadius: 9, background: "rgba(30,41,59,0.9)", border: "1px solid #475569", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          <span style={{ color: "#e2e8f0", fontSize: 20 }}>↺</span>
        </button>
      </div>
      <Breadcrumb steps={[brand.label, fam.label, line.label, tlxPlat ? tlxPlat.key : bodyOpt ? `${bodyOpt.key} ${bodyOpt.diam}` : null, obj.label].filter(Boolean)} brandColor={brand.color} />
      <div style={{ borderRadius: 16, padding: "18px", background: "rgba(30,41,59,0.95)", border: "1px solid rgba(59,130,246,.4)", boxShadow: "0 16px 44px rgba(0,0,0,.5)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 13 }}>
          <div style={{ padding: "3px 8px", borderRadius: 6, background: `${brand.color}33`, border: `1px solid ${brand.color}77` }}><span style={{ fontSize: 9, fontWeight: 700, color: "white" }}>{brand.label}</span></div>
          <div style={{ padding: "3px 8px", borderRadius: 6, background: "rgba(51,65,85,0.8)", border: "1px solid #64748b" }}><span style={{ fontSize: 9, color: "#cbd5e1" }}>{line.connection}</span></div>
          {tlxPlat
            ? <div style={{ padding: "3px 8px", borderRadius: 6, background: `${tlxPlat.color}22`, border: `1px solid ${tlxPlat.color}66` }}><span style={{ ...G.mono, fontSize: 9, color: tlxPlat.color, fontWeight: 700 }}>{tlxPlat.key} {tlxPlat.diam}</span></div>
            : <div style={{ padding: "3px 8px", borderRadius: 6, background: "rgba(16,185,129,.2)", border: "1px solid rgba(16,185,129,.5)" }}><span style={{ ...G.mono, fontSize: 9, color: "#10b981", fontWeight: 700 }}>↕ {state.gengivalHeight?.replace(".", ",")}mm</span></div>
          }
          {bodyOpt && <div style={{ padding: "3px 8px", borderRadius: 6, background: `${bodyOpt.color}22`, border: `1px solid ${bodyOpt.color}66` }}><span style={{ ...G.mono, fontSize: 9, color: bodyOpt.color, fontWeight: 700 }}>{bodyOpt.key} · {bodyOpt.diam}</span></div>}
        </div>
        <div style={{ fontSize: 8, color: "#94a3b8", fontWeight: 600, letterSpacing: .5, textTransform: "uppercase", marginBottom: 3 }}>{comp.type}</div>
        <h3 style={{ margin: "0 0 7px", fontSize: 14, fontWeight: 700, color: "white", lineHeight: 1.3 }}>{comp.name}</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 14 }}>
          {comp.sku
            ? <><span style={{ fontSize: 8, color: "#94a3b8" }}>REF.</span><span style={{ ...G.mono, fontSize: 11, fontWeight: 600, color: "#60a5fa", background: "rgba(59,130,246,.15)", padding: "2px 6px", borderRadius: 5 }}>{comp.sku}</span></>
            : <span style={{ fontSize: 10, color: "#f59e0b", background: "rgba(245,158,11,.15)", border: "1px solid rgba(245,158,11,.4)", borderRadius: 6, padding: "3px 8px", fontWeight: 700 }}>⚠ SKU não verificado — consultar eShop {brand.label}</span>
          }
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
          {st.imgRef
            ? <div style={{ width: 110, height: 110, borderRadius: 12, background: "linear-gradient(135deg,#0f172a,#1e293b)", border: "1px solid rgba(59,130,246,.35)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                <img src={st.imgRef} alt={st.label} style={{ width: "100%", height: "100%", objectFit: "contain", padding: 4 }} onError={e => { e.target.style.display = "none"; }} />
              </div>
            : <ImplantShape shape={comp.shape || "variobase"} size={110} />
          }
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <div style={{ padding: "14px", borderRadius: 9, background: "rgba(245,158,11,.12)", border: "1px solid rgba(245,158,11,.4)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 4 }}><Zap size={9} color="#f59e0b" /><span style={{ fontSize: 8, color: "#fcd34d", fontWeight: 700, textTransform: "uppercase" }}>Torque</span></div>
            <span style={{ ...G.mono, fontSize: 28, fontWeight: 800, color: "#f59e0b", letterSpacing: -0.5 }}>{comp.torque || "—"}</span>
          </div>
          <div style={{ padding: "14px", borderRadius: 9, background: "rgba(59,130,246,.12)", border: "1px solid rgba(59,130,246,.4)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 4 }}><Shield size={9} color="#60a5fa" /><span style={{ fontSize: 8, color: "#93c5fd", fontWeight: 700, textTransform: "uppercase" }}>Chave</span></div>
            <span style={{ ...G.mono, fontSize: 18, fontWeight: 800, color: "#60a5fa" }}>{comp.chave || "—"}</span>
          </div>
          <div style={{ padding: "11px", borderRadius: 9, background: "rgba(51,65,85,0.8)", border: "1px solid #64748b", gridColumn: "span 2", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div><div style={{ fontSize: 8, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: 2 }}>Material</div><span style={{ fontSize: 10, color: "#cbd5e1" }}>{comp.material || "a confirmar"}</span></div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 8, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: 2 }}>{tlxPlat ? "Plataforma" : "Alt. Gengival"}</div>
              <span style={{ ...G.mono, fontSize: 11, fontWeight: 700, color: tlxPlat ? tlxPlat.color : "#10b981" }}>
                {tlxPlat ? `${tlxPlat.key} ${tlxPlat.diam}` : `${state.gengivalHeight?.replace(".", ",")} mm`}
              </span>
            </div>
          </div>
        </div>
        {(comp.alturaGengival || comp.tipo || comp.diametroBase || comp.alturaPoste) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
            {comp.alturaGengival && (
              <div style={{ flex: "1 1 100%", padding: "12px 14px", borderRadius: 9, background: "rgba(16,185,129,.14)", border: "1px solid rgba(16,185,129,.45)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ fontSize: 14 }}>📐</span><span style={{ fontSize: 9, color: "#6ee7b7", fontWeight: 700, textTransform: "uppercase", letterSpacing: .5 }}>Altura Gengival</span></div>
                <span style={{ ...G.mono, fontSize: 20, fontWeight: 800, color: "#10b981" }}>AG: {comp.alturaGengival}</span>
              </div>
            )}
            {comp.tipo && (
              <div style={{ flex: "1 1 100%", padding: "10px 12px", borderRadius: 9, background: "rgba(51,65,85,0.8)", border: "1px solid #64748b" }}>
                <div style={{ fontSize: 8, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: 2 }}>Tipo</div>
                <span style={{ fontSize: 11, color: "#cbd5e1", fontWeight: 600 }}>{comp.tipo}</span>
              </div>
            )}
            {comp.diametroBase && (
              <div style={{ flex: "1 1 calc(50% - 3px)", padding: "10px 12px", borderRadius: 9, background: "rgba(51,65,85,0.8)", border: "1px solid #64748b" }}>
                <div style={{ fontSize: 8, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: 2 }}>∅ Base</div>
                <span style={{ ...G.mono, fontSize: 12, color: "#cbd5e1", fontWeight: 700 }}>{comp.diametroBase}</span>
              </div>
            )}
            {comp.alturaPoste && (
              <div style={{ flex: "1 1 calc(50% - 3px)", padding: "10px 12px", borderRadius: 9, background: "rgba(51,65,85,0.8)", border: "1px solid #64748b" }}>
                <div style={{ fontSize: 8, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", marginBottom: 2 }}>Altura do Poste (AP)</div>
                <span style={{ ...G.mono, fontSize: 12, color: "#cbd5e1", fontWeight: 700 }}>{comp.alturaPoste}</span>
              </div>
            )}
            {comp.dataStatus === "nao_publicado_fabricante" && (!comp.diametroBase || !comp.alturaPoste) && (
              <div style={{ flex: "1 1 100%", fontSize: 9, color: "#94a3b8", fontStyle: "italic", lineHeight: 1.4, padding: "1px 2px" }}>
                {[!comp.diametroBase && "∅ base", !comp.alturaPoste && "altura do poste"].filter(Boolean).join(" e ")}: não publicado pelo fabricante.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Botão Adicionar ao Pedido — ícone SVG inline, stroke hardcoded */}
      <button
        onClick={() => { addToCart({ id: Date.now(), name: comp.name, sku: comp.sku, brandLabel: brand.label, brandSite: brand.site }); setAdded(true); setTimeout(() => setAdded(false), 2500); }}
        style={{ padding: "14px", borderRadius: 12, border: "none", cursor: "pointer", background: added ? "linear-gradient(135deg,#059669,#10b981)" : "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "white", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, transition: "all .35s ease" }}
      >
        {added ? (<><CheckCircle size={14} />Adicionado!</>) : (<><span style={{ fontSize: 16 }}>🛒</span> Adicionar ao Pedido</>)}
      </button>

      <button
        onClick={() => {
          const texto = [
            `${brand.label} — ${line.label}`,
            comp.name,
            comp.sku ? `REF: ${comp.sku}` : `REF: (verificar no eShop ${brand.label})`,
            `Torque: ${comp.torque || "(a confirmar)"}`,
            `Chave: ${comp.chave || "(a confirmar)"}`,
            `Material: ${comp.material || "(a confirmar)"}`,
            tlxPlat ? `Plataforma: ${tlxPlat.key} ${tlxPlat.diam}` : `Altura Gengival: ${state.gengivalHeight.replace(".", ",")}mm`,
          ].join("\n");
          navigator.clipboard.writeText(texto);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        }}
        style={{ padding: "12px", borderRadius: 11, border: "1px solid #475569", cursor: "pointer", background: copied ? "linear-gradient(135deg,#059669,#10b981)" : "rgba(30,41,59,0.9)", color: copied ? "white" : "#cbd5e1", fontSize: 11, fontWeight: copied ? 700 : 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "all .35s ease" }}
      >
        {copied ? "✓ Copiado!" : (<>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          Copiar resultado
        </>)}
      </button>

      <a href={`https://${brand.site}`} target="_blank" rel="noopener noreferrer"
        style={{ padding: "11px", borderRadius: 11, border: "1px solid #475569", color: "#cbd5e1", fontWeight: 600, fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, textDecoration: "none", background: "rgba(30,41,59,0.9)" }}>
        <ExternalLink size={11} />Ver no site do fabricante
      </a>
      <button onClick={reset} style={{ padding: "10px", borderRadius: 11, border: "1px solid #334155", cursor: "pointer", background: "transparent", color: "#64748b", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
        <Home size={11} />Nova consulta
      </button>
    </div>
  );
}

// ─── TELA CARRINHO ────────────────────────────────────────────────────────────
function CartScreen({ cart, removeFromCart, clearCart, go }) {
  const brandSites = [...new Set(cart.map(i => i.brandSite).filter(Boolean))];

  return (
    <div style={G.page} className="fadein print-page">
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <div className="no-print"><Back onClick={() => go("home", {}, "back")} /></div>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "white" }}>🛒 Revisão do Pedido</h2>
        <span style={{ marginLeft: "auto", fontSize: 11, color: "#94a3b8" }}>{cart.length} item(s)</span>
      </div>

      {cart.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 20px", color: "#64748b" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🛒</div>
          <p style={{ margin: 0, fontSize: 13 }}>Nenhum componente no pedido.</p>
          <button onClick={() => go("home", {})} style={{ marginTop: 16, padding: "10px 20px", borderRadius: 10, border: "1px solid #475569", background: "rgba(30,41,59,0.9)", color: "#cbd5e1", fontSize: 12, cursor: "pointer" }}>
            ← Voltar ao início
          </button>
        </div>
      ) : (
        <>
          <div id="print-area">
            {cart.map(item => (
              <div key={item.id} className="print-card" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", padding: "10px 12px", borderRadius: 10, background: "rgba(30,41,59,0.9)", border: "1px solid #334155", marginBottom: 6 }}>
                <div>
                  <div style={{ fontSize: 12, color: "white", fontWeight: 600 }}>{item.name}</div>
                  <div className="print-sku" style={{ fontSize: 10, color: "#60a5fa", fontFamily: "monospace", marginTop: 2 }}>REF: {item.sku || `(verificar no eShop ${item.brandLabel || "do fabricante"})`}</div>
                  {item.brandLabel && <div className="print-brand" style={{ fontSize: 10, color: "#94a3b8", marginTop: 2 }}>{item.brandLabel}</div>}
                </div>
                <button onClick={() => removeFromCart(item.id)} className="no-print" aria-label={`Remover ${item.name}`}
                  style={{ width: 26, height: 26, borderRadius: 6, background: "rgba(239,68,68,.2)", border: "1px solid rgba(239,68,68,.4)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, marginLeft: 8 }}>
                  <span style={{ color: "white", fontSize: 16, lineHeight: 1 }}>✕</span>
                </button>
              </div>
            ))}
          </div>

          <div className="no-print" style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 16 }}>
            <button onClick={() => window.print()}
              style={{ padding: "13px", borderRadius: 12, border: "none", cursor: "pointer", background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "white", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
              <span style={{ fontSize: 15 }}>🖨️</span> Imprimir Pedido
            </button>
            {brandSites.map(site => (
              <a key={site} href={`https://${site}`} target="_blank" rel="noopener noreferrer"
                style={{ padding: "11px", borderRadius: 11, border: "1px solid #475569", color: "#cbd5e1", fontWeight: 600, fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, textDecoration: "none", background: "rgba(30,41,59,0.9)" }}>
                <span style={{ fontSize: 13 }}>🔗</span> Ir para a loja: {site}
              </a>
            ))}
            <button onClick={() => { clearCart(); go("home", {}); }}
              style={{ padding: "10px", borderRadius: 11, border: "1px solid #334155", cursor: "pointer", background: "transparent", color: "#64748b", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
              <span style={{ fontSize: 13 }}>🗑️</span> Limpar Pedido
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("home");
  const [slideDir, setSlideDir] = useState("forward");
  const [state, setState] = useState({});
  const [cart, setCart] = useState(() => loadList("sartori_cart"));
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiReply, setAiReply] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [favorites, setFavorites] = useState(() => loadList("fav_brands"));
  const [favOpen, setFavOpen] = useState(false);

  const [history, setHistory] = useState(() => loadList("sartori_history"));
  const [fbOpen, setFbOpen] = useState(false);
  const [fbType, setFbType] = useState("Bug");
  const [fbMsg, setFbMsg] = useState("");
  const [fbSending, setFbSending] = useState(false);
  const [fbDone, setFbDone] = useState(false);
  const [fbError, setFbError] = useState(false);
  const [fbTimestamp, setFbTimestamp] = useState(null);

  const go = (newScreen, newState = {}, dir = "forward") => { setSlideDir(dir); setState(newState); setScreen(newScreen); setFavOpen(false); };
  const reset = () => { setState({}); setScreen("home"); };
  const addToCart = (item) => setCart(prev => { const next = [...prev, item]; localStorage.setItem("sartori_cart", JSON.stringify(next)); return next; });
  const addToHistory = (item) => setHistory(prev => {
    const id = historyId(item);
    const dedup = prev.filter(h => historyId(h) !== id);
    const next = [item, ...dedup].slice(0, 5);
    localStorage.setItem("sartori_history", JSON.stringify(next));
    return next;
  });
  const clearHistory = () => { setHistory([]); localStorage.removeItem("sartori_history"); };
  const removeFromCart = (id) => setCart(prev => { const next = prev.filter(i => i.id !== id); localStorage.setItem("sartori_cart", JSON.stringify(next)); return next; });
  const clearCart = () => { setCart([]); localStorage.removeItem("sartori_cart"); };
  const toggleFavorite = (key) => setFavorites(prev => {
    const next = prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key];
    localStorage.setItem("fav_brands", JSON.stringify(next));
    return next;
  });

  useEffect(() => {
    document.body.style.overflow = fbOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [fbOpen]);

  const FEEDBACK_BAR_HEIGHT = 56;

  const handleAiSend = async () => {
    if (!aiInput.trim() || aiLoading) return;
    setAiLoading(true);
    setAiReply("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: aiInput.trim() }),
      });
      const data = await res.json();
      setAiReply(data.reply || data.error || "Sem resposta.");
    } catch {
      setAiReply("Erro ao conectar com o assistente.");
    } finally {
      setAiLoading(false);
      setAiInput("");
    }
  };

  const screens = {
    home: <HomeScreen go={go} history={history} clearHistory={clearHistory} />,
    about: <About go={go} />,
    detective: <Detective go={go} />,
    brandSelect: <BrandSelect go={go} state={state} favorites={favorites} toggleFavorite={toggleFavorite} />,
    familySelect: <FamilySelect state={state} go={go} />,
    lineSelect: <LineSelect state={state} go={go} />,
    bodySelect: <BodySelect state={state} go={go} />,
    tlxPlatform: <TLXPlatform state={state} go={go} />,
    objectiveSelect: <ObjectiveSelect state={state} go={go} />,
    subtypeSelect: <SubtypeSelect state={state} go={go} />,
    heightSelect: <HeightSelect state={state} go={go} />,
    result: <Result state={state} go={go} addToCart={addToCart} reset={reset} addToHistory={addToHistory} />,
    cart: <CartScreen cart={cart} removeFromCart={removeFromCart} clearCart={clearCart} go={go} />,
  };

  return (
    // #root já tem display:flex + justify-content:center via CSS
    // Este div é o wrapper de 430px centralizado
    <div style={{ width: "100%", maxWidth: 430, minHeight: "100vh", position: "relative", color: "white" }}>
      <Sty />
      <div key={screen} className={slideDir === "back" ? "fadein-back" : "fadein"} style={{ width: "100%" }}>
        <ErrorBoundary onReset={reset}>{screens[screen] || screens.home}</ErrorBoundary>
      </div>

      {/* Botão flutuante Favoritos */}
      {favorites.length > 0 && (
        <div className="no-print" style={{ position: "fixed", bottom: FEEDBACK_BAR_HEIGHT + 16, left: 16, zIndex: 101, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8 }}>
          {favOpen && (
            <div style={{ background: "rgba(15,23,42,0.97)", border: "1px solid #f59e0b", borderRadius: 12, padding: "10px 12px", minWidth: 180, boxShadow: "0 4px 20px rgba(245,158,11,.2)" }}>
              <div style={{ fontSize: 10, color: "#f59e0b", fontWeight: 700, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Acesso rápido</div>
              {favorites.map(key => { const brand = DB[key]; if (!brand) return null; return (
                <button key={key} onClick={() => go("familySelect", { brand: key })}
                  style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", background: "transparent", border: "none", cursor: "pointer", padding: "6px 4px", borderRadius: 8, marginBottom: 2 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: `${brand.color}22`, border: `1px solid ${brand.color}66`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 800, color: brand.color, fontFamily: "monospace", flexShrink: 0 }}>{brand.logo}</div>
                  <span style={{ color: "white", fontSize: 13, fontWeight: 600 }}>{brand.label}</span>
                </button>
              ); })}
            </div>
          )}
          <button onClick={() => setFavOpen(v => !v)} aria-label="Marcas favoritas"
            style={{ width: 48, height: 48, borderRadius: "50%", background: favOpen ? "linear-gradient(135deg,#92400e,#d97706)" : "linear-gradient(135deg,#78350f,#b45309)", border: `2px solid #f59e0b`, fontSize: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 16px rgba(245,158,11,.4)" }}>
            ⭐
          </button>
        </div>
      )}

      {/* Botões flutuantes direita: IA (baixo) + Carrinho (acima da IA quando visível) */}
      <div className="no-print" style={{ position: "fixed", bottom: FEEDBACK_BAR_HEIGHT + 16, right: 16, zIndex: 101, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
        {aiOpen && (
          <div style={{ background: "rgba(15,23,42,0.97)", border: "1px solid #3b82f6", borderRadius: 14, padding: "14px", width: 280, boxShadow: "0 4px 24px rgba(59,130,246,.3)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#60a5fa", marginBottom: 10 }}>🤖 Assistente Clínico</div>
            {aiReply && (
              <div style={{ fontSize: 11, color: "#e2e8f0", lineHeight: 1.6, marginBottom: 10, padding: "10px", borderRadius: 8, background: "rgba(59,130,246,.1)", border: "1px solid rgba(59,130,246,.2)" }}>
                {aiReply}
              </div>
            )}
            <textarea
              value={aiInput}
              onChange={e => setAiInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAiSend(); } }}
              placeholder="Digite sua dúvida clínica..."
              rows={3}
              style={{ width: "100%", background: "rgba(30,41,59,0.95)", border: "1px solid #475569", borderRadius: 8, color: "white", fontSize: 11, padding: "8px 10px", resize: "none", fontFamily: "inherit" }}
            />
            <button
              onClick={handleAiSend}
              disabled={aiLoading || !aiInput.trim()}
              style={{ marginTop: 8, width: "100%", padding: "8px", borderRadius: 8, border: "none", background: aiLoading ? "rgba(59,130,246,.4)" : "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "white", fontSize: 11, fontWeight: 700, cursor: aiLoading ? "not-allowed" : "pointer" }}
            >
              {aiLoading ? "Consultando..." : "Enviar"}
            </button>
          </div>
        )}
        {cart.length > 0 && (
          <div style={{ position: "relative" }}>
            <button
              onClick={() => go("cart", {})}
              style={{ width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg,#1d4ed8,#3b82f6)", border: "2px solid #3b82f6", fontSize: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 16px rgba(59,130,246,.45)" }}
              aria-label="Carrinho"
            >
              🛒
            </button>
            <div style={{ position: "absolute", top: -4, right: -4, width: 18, height: 18, borderRadius: "50%", background: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color: "white", pointerEvents: "none" }}>
              {cart.length}
            </div>
          </div>
        )}
        <button
          onClick={() => setAiOpen(v => !v)}
          style={{ width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg,#1e3a8a,#1d4ed8)", border: "2px solid #3b82f6", fontSize: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 16px rgba(59,130,246,.45)" }}
          aria-label="Assistente IA"
        >
          🤖
        </button>
      </div>

      {/* ── Barra de feedback fixa no fundo ───────────────────────────── */}
      <div className="no-print" style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 90, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
        <div style={{ width: "100%", maxWidth: 430, height: FEEDBACK_BAR_HEIGHT, padding: "10px 16px 14px", background: "rgba(15,23,42,0.92)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", borderTop: "1px solid rgba(71,85,105,0.5)", pointerEvents: "auto", boxSizing: "border-box" }}>
          <button
            onClick={() => { setFbOpen(true); setFbDone(false); setFbError(false); setFbMsg(""); setFbType("Bug"); setFbTimestamp(new Date()); }}
            style={{ width: "100%", padding: "9px 0", borderRadius: 10, border: "1px solid rgba(251,191,36,.35)", background: "rgba(251,191,36,.08)", color: "#fbbf24", fontSize: 12, fontWeight: 600, cursor: "pointer", letterSpacing: 0.2 }}
          >
            ⚠️ Relatar problema / sugestão
          </button>
        </div>
      </div>

      {/* ── Modal de feedback ─────────────────────────────────────────── */}
      {fbOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fb-modal-title"
          onClick={() => { setFbOpen(false); setFbTimestamp(null); }}
          onKeyDown={e => { if (e.key === "Escape") { setFbOpen(false); setFbTimestamp(null); } }}
          style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{ width: "100%", maxWidth: 430, background: "#0f172a", borderRadius: "16px 16px 0 0", border: "1px solid rgba(71,85,105,0.6)", padding: "20px 16px 32px" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <span id="fb-modal-title" style={{ color: "white", fontWeight: 700, fontSize: 14 }}>⚠️ Relatar problema / sugestão</span>
              <button onClick={() => { setFbOpen(false); setFbTimestamp(null); }} aria-label="Fechar" style={{ background: "none", border: "none", color: "#94a3b8", fontSize: 20, cursor: "pointer", lineHeight: 1 }}>×</button>
            </div>

            {fbDone ? (
              <div style={{ textAlign: "center", padding: "24px 0", color: "#4ade80", fontSize: 14, fontWeight: 600 }}>
                ✅ Enviado! Obrigado pelo feedback.
              </div>
            ) : (
              <>
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  {["Bug", "Sugestão", "Dado incorreto"].map(t => (
                    <button
                      key={t}
                      onClick={() => setFbType(t)}
                      style={{ flex: 1, padding: "7px 4px", borderRadius: 8, border: `1px solid ${fbType === t ? "#3b82f6" : "rgba(71,85,105,0.6)"}`, background: fbType === t ? "rgba(59,130,246,.2)" : "transparent", color: fbType === t ? "#93c5fd" : "#94a3b8", fontSize: 11, fontWeight: 600, cursor: "pointer" }}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <textarea
                  value={fbMsg}
                  onChange={e => setFbMsg(e.target.value)}
                  placeholder="Descreva o problema ou sugestão..."
                  rows={4}
                  style={{ width: "100%", background: "rgba(30,41,59,0.95)", border: "1px solid #475569", borderRadius: 8, color: "white", fontSize: 12, padding: "10px", resize: "none", fontFamily: "inherit", boxSizing: "border-box" }}
                />

                <div style={{ fontSize: 10, color: "#64748b", margin: "6px 0 14px", fontFamily: "monospace" }}>
                  Tela: {screen} · {fbTimestamp?.toLocaleString("pt-BR") ?? ""}
                </div>

                {fbError && (
                  <div style={{ fontSize: 11, color: "#f87171", marginBottom: 10 }}>
                    ⚠️ Falha ao enviar. Verifique a conexão e tente novamente.
                  </div>
                )}

                <button
                  disabled={fbSending || !fbMsg.trim()}
                  onClick={async () => {
                    setFbSending(true);
                    setFbError(false);
                    try {
                      const res = await fetch("/api/feedback", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          type: fbType,
                          message: fbMsg.trim(),
                          screen,
                          timestamp: (fbTimestamp ?? new Date()).toISOString(),
                          brand: state?.brand ? DB[state.brand]?.label : "não selecionada",
                          url: window.location.href,
                          userAgent: navigator.userAgent,
                          appVersion: "1.0.0",
                        }),
                      });
                      if (res.ok) {
                        setFbDone(true);
                        setFbTimestamp(null);
                      } else {
                        setFbError(true);
                      }
                    } catch {
                      setFbError(true);
                    } finally {
                      setFbSending(false);
                    }
                  }}
                  style={{ width: "100%", padding: "10px", borderRadius: 10, border: "none", background: fbSending || !fbMsg.trim() ? "rgba(59,130,246,.3)" : "linear-gradient(135deg,#1d4ed8,#3b82f6)", color: "white", fontSize: 13, fontWeight: 700, cursor: fbSending || !fbMsg.trim() ? "not-allowed" : "pointer" }}
                >
                  {fbSending ? "Enviando..." : "Enviar"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}