import { Pencil, X } from "lucide-react";
// Fixed palettes
const ANIMALS = ["🐻", "🐰", "🐱", "🐼", "🐸", "🦊", "🐨", "🐧", "🐥", "🐯"];
const PASTELS = [
 "#FFE3D3",
 "#E9E1FA",
 "#D8F3E4",
 "#DCEBFA",
 "#FBDDE7",
 "#FFF1B8",
];
// Deterministic hash
function hash(str) {
 let h = 5381;
 for (let i = 0; i < str.length; i++) {
   h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
 }
 return h;
}
export function getParticipantLook(name = "") {
 const key = name.trim().toLowerCase();
 const h = hash(key);
 return {
   emoji: ANIMALS[h % ANIMALS.length],
   bg: PASTELS[Math.floor(h / ANIMALS.length) % PASTELS.length],
 };
}
export function ParticipantAvatar({ name, size = 32 }) {
 const { emoji, bg } = getParticipantLook(name);
 return (
<span
     aria-hidden="true"
     style={{
       width: size,
       height: size,
       flexShrink: 0,
       borderRadius: "50%",
       background: bg,
       display: "inline-flex",
       alignItems: "center",
       justifyContent: "center",
       fontSize: size * 0.56,
       lineHeight: 1,
     }}
>
     {emoji}
</span>
 );
}
const iconBtn = {
 display: "inline-flex",
 alignItems: "center",
 justifyContent: "center",
 width: 28,
 height: 28,
 borderRadius: "50%",
 border: "none",
 background: "transparent",
 color: "#2D2A20",
 opacity: 0.55,
 cursor: "pointer",
 padding: 0,
};
// Participant Chip
export default function ParticipantChip({
 name,
 selected = false,
 onToggle,
 onEdit,
 onDelete,
}) {
 return (
<div
     style={{
       display: "flex",
       alignItems: "center",
       gap: 10,
       padding: "6px 8px 6px 6px",
       background: selected ? "#FDF6D9" : "#FFFFFF",
       border: selected
         ? "1.5px solid #F5C448"
         : "1px solid #EFE6C3",
       borderRadius: 999,
       color: "#2D2A20",
       minWidth: 0,
       maxWidth: "100%",
       transition: "all 0.2s ease",
     }}
>
<button
       type="button"
       onClick={onToggle}
       aria-pressed={selected}
       title={name}
       style={{
         display: "flex",
         alignItems: "center",
         gap: 8,
         flex: 1,
         minWidth: 0,
         border: "none",
         background: "transparent",
         padding: 0,
         cursor: "pointer",
         color: "#2D2A20",
       }}
>
<ParticipantAvatar name={name} />
<span
         style={{
           minWidth: 0,
           fontSize: 15,
           fontWeight: 500,
           overflow: "hidden",
           textOverflow: "ellipsis",
           whiteSpace: "nowrap",
         }}
>
         {name}
</span>
</button>
<button
       type="button"
       aria-label={`Edit ${name}`}
       onClick={onEdit}
       style={iconBtn}
>
<Pencil size={15} />
</button>
<button
       type="button"
       aria-label={`Remove ${name}`}
       onClick={onDelete}
       style={iconBtn}
>
<X size={16} />
</button>
</div>
 );
}
