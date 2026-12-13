import { colorFor, initials } from "@/lib/utils";

export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <span className="avatar" title={name} style={{ width: size, height: size, background: colorFor(name), fontSize: size * 0.4 }}>
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, max = 4, size = 28 }: { names: string[]; max?: number; size?: number }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <span className="avatars">
      {shown.map((n) => <Avatar key={n} name={n} size={size} />)}
      {extra > 0 && <span className="avatar more" style={{ width: size, height: size, fontSize: size * 0.38 }}>+{extra}</span>}
    </span>
  );
}
