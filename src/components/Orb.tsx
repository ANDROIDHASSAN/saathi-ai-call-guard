import type { CSSProperties, ReactNode, Ref } from "react";

export type OrbPalette = "ember" | "iris" | "dusk" | "sage" | "pearl" | "mist";

interface OrbProps {
  readonly palette: OrbPalette;
  readonly size: number;
  readonly live?: boolean;
  readonly className?: string;
  readonly orbRef?: Ref<HTMLDivElement>;
  readonly children?: ReactNode;
}

/** Grain-gradient voice orb. Purely decorative unless children (a button) are passed in. */
export function Orb({ palette, size, live = false, className = "", orbRef, children }: OrbProps) {
  const style: CSSProperties = { width: size, height: size };
  return (
    <div
      ref={orbRef}
      style={style}
      aria-hidden={children ? undefined : true}
      className={`orb orb-${palette} ${live ? "orb-live" : ""} grid shrink-0 place-items-center ${className}`}
    >
      {children}
    </div>
  );
}
