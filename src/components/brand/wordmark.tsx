/** "AuraGlowUp" wordmark (glow_components.dart AuraWordmark). */
export function Wordmark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      className={`font-black ${className}`}
      style={{ fontSize: size, letterSpacing: -size * 0.032, lineHeight: 1 }}
    >
      <span className="text-ink">Aura</span>
      <span className="text-primary">GlowUp</span>
    </span>
  );
}
