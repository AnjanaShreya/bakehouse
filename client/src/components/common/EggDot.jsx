export function EggDot({ isEggless = true, showLabel = false }) {
  const label = isEggless ? 'Eggless' : 'Contains Egg';
  return (
    <span
      className={`egg-dot ${isEggless ? 'is-eggless' : 'is-egg'}`}
      title={label}
      aria-label={label}
    >
      <span className="egg-dot__box">
        <span className="egg-dot__circle" />
      </span>
      {showLabel && <span className="egg-dot__label">{label}</span>}
    </span>
  );
}
