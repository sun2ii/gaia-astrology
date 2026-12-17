import { BODY_INFO, type SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { BODY_MEANING, SIGN_MEANING } from "@/lib/astrology/interpretations";
import type { ZodiacSign } from "@/lib/astrology/types";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";

/**
 * One planet in one sign, made to be looked at rather than read: two big symbols, then
 * coloured keyword bullets. The planet's bullets are in that planet's own colour (the same one
 * it has on the chart); the sign's bullets take the colour of its element (fire, earth, air, water).
 */
export function PlanetCard({
  body,
  sign,
  retrograde,
}: {
  body: SolarSystemBodyId;
  sign: ZodiacSign;
  retrograde?: boolean;
}) {
  const name = BODY_INFO[body].name;
  const s = SIGN_MEANING[sign];
  return (
    <div className={`pc p-${body}`}>
      <p className="pc-head">
        <span className="pc-glyph">{BODY_INFO[body].symbol}</span>
        <strong>{name}</strong>
        <span className="pc-in">in</span>
        <span className={`pc-glyph el-${s.element}`}>{SIGN_GLYPH[sign]}</span>
        <strong>{sign}</strong>
        {retrograde ? (
          <span
            className="pc-tag"
            title="Seen from Earth it currently appears to drift backwards. Astrologers call this retrograde."
          >
            ℞ backwards
          </span>
        ) : null}
      </p>
      <div className="pc-row">
        <span className="pc-label">{name} stands for</span>
        <ul className="pc-chips">
          {BODY_MEANING[body].short.split(", ").map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </div>
      <div className="pc-row">
        <span className="pc-label">
          {sign} adds <em className={`el-${s.element}`}>{s.element} sign</em>
        </span>
        <ul className={`pc-chips el-${s.element}`}>
          {s.keywords.split(", ").map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
