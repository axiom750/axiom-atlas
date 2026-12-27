import { Choice } from './components/ui'
export type SectionStyle = {
  padding?: number
  tint?: string
  outline?: boolean
  radius?: number
  align?: string
}
export function sectionStyle(s: SectionStyle = {}): React.CSSProperties {
  const tint = (
    {
      subtle: 'var(--side)',
      accent: 'var(--lav)',
      warm: 'color-mix(in srgb,#e9a238 13%,var(--paper))',
    } as Record<string, string>
  )[s.tint || '']
  return {
    background: typeof tint === 'string' ? tint : undefined,
    border: s.outline ? '1px solid var(--line)' : undefined,
    padding: typeof s.padding === 'number' ? Math.min(48, Math.max(0, s.padding)) : undefined,
    borderRadius: typeof s.radius === 'number' ? Math.min(36, Math.max(0, s.radius)) : undefined,
    textAlign: s.align === 'center' ? 'center' : s.align === 'right' ? 'right' : undefined,
  }
}
export function StyleFields({
  value,
  change,
}: {
  value: SectionStyle
  change: (next: SectionStyle) => void
}) {
  return (
    <div className="style-fields">
      <Choice
        label="Section tint"
        value={value.tint || 'plain'}
        options={[
          ['plain', 'No tint'],
          ['subtle', 'Subtle'],
          ['accent', 'Accent'],
          ['warm', 'Warm'],
        ]}
        onChange={(tint) => change({ tint })}
      />
      <Choice
        label="Text alignment"
        value={value.align || 'left'}
        options={[
          ['left', 'Left'],
          ['center', 'Center'],
          ['right', 'Right'],
        ]}
        onChange={(align) => change({ align })}
      />
      <label>
        Padding{' '}
        <input
          type="range"
          min={0}
          max={48}
          step={2}
          value={value.padding || 0}
          onChange={(e) => change({ padding: +e.target.value })}
        />
        {value.padding || 0}px
      </label>
      <label>
        Corners{' '}
        <input
          type="range"
          min={0}
          max={36}
          step={2}
          value={value.radius || 0}
          onChange={(e) => change({ radius: +e.target.value })}
        />
        {value.radius || 0}px
      </label>
      <label>
        <input
          type="checkbox"
          checked={!!value.outline}
          onChange={(e) => change({ outline: e.target.checked })}
        />
        Border
      </label>
      <button
        type="button"
        onClick={() =>
          change({ padding: 0, radius: 0, outline: false, tint: 'plain', align: 'left' })
        }
      >
        Reset style
      </button>
    </div>
  )
}
export function Viewport({ size, set }: { size: string; set: (v: string) => void }) {
  return (
    <Choice
      label="Preview size"
      value={size}
      onChange={set}
      options={[
        ['100%', 'Desktop'],
        ['768px', 'Tablet'],
        ['390px', 'Mobile'],
      ]}
    />
  )
}
