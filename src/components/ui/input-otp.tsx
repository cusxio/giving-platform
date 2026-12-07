import type { OTPInputProps, SlotProps } from 'input-otp'
import { OTPInput } from 'input-otp'

import { cx } from '#/styles/cx'

/** `done` rings the boxes green, `wrong` red. */
export type InputOtpProps = Omit<OTPInputProps, 'children' | 'maxLength' | 'render'> & {
  tone?: 'done' | 'typing' | 'wrong'
}

/** Six boxes for a sign-in code. One hidden input takes typing, paste and the phone's autofill. */
export function InputOtp(props: InputOtpProps) {
  const { tone = 'typing', ...rest } = props
  return (
    <OTPInput
      {...rest}
      maxLength={6}
      render={({ slots }) => (
        <div className="grid grid-cols-6 gap-2">
          {slots.map((slot, index) => (
            <Slot key={`otp-${index.toString()}`} {...slot} tone={tone} />
          ))}
        </div>
      )}
    />
  )
}

function FakeCaret() {
  return (
    <div className="pointer-events-none absolute inset-0 flex animate-[blink_1s_steps(1,end)_infinite] items-center justify-center">
      <div className="h-6 w-px bg-link" />
    </div>
  )
}

function Slot(props: SlotProps & { tone: NonNullable<InputOtpProps['tone']> }) {
  const { char, hasFakeCaret, isActive, tone } = props
  return (
    <div
      className={cx(
        'relative flex h-13 items-center justify-center rounded-input bg-well',
        'text-[22px] font-medium text-fg tabular-nums transition-shadow duration-150',
        tone === 'done' && 'ring-1 ring-went',
        tone === 'wrong' && 'ring-1 ring-missed',
        tone === 'typing' && isActive && 'ring-2 ring-action',
      )}
    >
      {char}
      {hasFakeCaret && <FakeCaret />}
    </div>
  )
}
