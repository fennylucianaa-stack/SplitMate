import { Pencil, X } from "lucide-react";

// Fixed palettes: order never changes, so the same name always maps to the same look.
const ANIMALS = ["🐻", "🐰", "🐱", "🐼", "🐸", "🦊", "🐨", "🐧", "🐥", "🐯"];
const PASTELS = [
  "#FFE3D3", // peach
  "#E9E1FA", // lavender
  "#D8F3E4", // mint
  "#DCEBFA", // baby blue
  "#FBDDE7", // soft pink
  "#FFF1B8", // butter yellow
];

// Deterministic string hash (djb2). No Math.random, no state, no storage.
function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h;
}

export function getParticipantLook(name = "") {
  const key = name.trim().toLowerCase();
  const h = hash(key);
  return {
    emoji: ANIMALS[h % ANIMALS.length],
    // Different divisor so emoji and color don't move in lockstep.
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

// Pill card. Wire onEdit/onDelete to your existing handlers.
export default function ParticipantChip({ name, onEdit, onDelete }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "6px 8px 6px 6px",
        background: "#FFFFFF",
        border: "1px solid #EFE6C3",
        borderRadius: 999,
        color: "#2D2A20",
        minWidth: 0,
        maxWidth: "100%",
      }}
    >
      <ParticipantAvatar name={name} />
      <span
        style={{
          flex: 1,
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
      <button type="button" aria-label={`Edit ${name}`} onClick={onEdit} style={iconBtn}>
        <Pencil size={15} />
      </button>
      <button type="button" aria-label={`Remove ${name}`} onClick={onDelete} style={iconBtn}>
        <X size={16} />
      </button>
    </div>
  );
}

/* Usage in the People step (container only needs wrapping layout):

<div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
  {people.map((p) => (
    <ParticipantChip key={p.id ?? p.name} name={p.name}
      onEdit={() => startEdit(p)} onDelete={() => removePerson(p)} />
  ))}
</div>
*/
