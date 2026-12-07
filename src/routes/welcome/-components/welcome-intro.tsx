import { useEffect, useState } from 'react'

import { ArrowRightIcon, MailIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { cx } from '#/styles/cx'

const GREETINGS = [
  { lang: 'en', text: 'Welcome' },
  { lang: 'ja', text: 'ようこそ' },
  { lang: 'ko', text: '환영합니다' },
  { lang: 'zh', text: '欢迎' },
  { lang: 'ms', text: 'Selamat datang' },
] as const

/** Each greeting shows this long. The cycle runs once and ends on Welcome. */
const GREET_EVERY_MS = 2500

function useGreeting() {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id =
      tick < GREETINGS.length
        ? setTimeout(() => {
            setTick(tick + 1)
          }, GREET_EVERY_MS)
        : undefined
    return () => {
      clearTimeout(id)
    }
  }, [tick])
  return { greeting: GREETINGS[tick % GREETINGS.length] ?? GREETINGS[0], tick }
}

export function WelcomeIntro(props: { email: string; onStart: () => void }) {
  const { email, onStart } = props
  const { greeting, tick } = useGreeting()

  return (
    <div className="flex flex-1 animate-rise flex-col">
      <div className="flex flex-col gap-3 px-1 pt-18">
        <h1 className="min-h-11 text-[36px] leading-[1.15] font-medium tracking-[-0.025em]">
          <span className="sr-only">Welcome</span>
          <span aria-hidden className="inline-block animate-swap" key={tick} lang={greeting.lang}>
            {greeting.text}
          </span>
        </h1>
        <p className="text-pretty text-fg-secondary">
          Shalom, and thank you for giving with us. Confirm your details to finish setting up your
          account.
        </p>
      </div>

      <div className="mt-8 flex items-center gap-3 rounded-well border border-hairline bg-surface px-3.5 py-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-raised text-fg-secondary">
          <MailIcon />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-label text-fg-label uppercase">Signed up as</span>
          <span className="truncate text-fg">{email}</span>
        </div>
      </div>

      <div className="mt-auto pt-8">
        <button className={cx(buttonVariants.main, 'w-full')} onClick={onStart} type="button">
          Let&apos;s get started
          <ArrowRightIcon />
        </button>
      </div>
    </div>
  )
}
