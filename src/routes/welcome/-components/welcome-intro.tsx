import { useEffect, useState } from 'react'

import { ArrowRightIcon, MailIcon } from '#/components/icons'
import { Button } from '#/components/ui/button'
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

/** Under reduced motion the greeting stays on Welcome. */
function useGreeting() {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const still = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
    const id =
      !still && tick < GREETINGS.length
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
    <>
      <h1 className="text-display">
        <span className="sr-only">Welcome</span>
        <span
          aria-hidden
          className={cx('inline-block', tick > 0 && 'animate-rise')}
          key={tick}
          lang={greeting.lang}
        >
          {greeting.text}
        </span>
      </h1>
      <p className="sub lead">
        Shalom, and thank you for giving with us. Confirm your details to finish setting up your
        account.
      </p>

      <div className="well mb-6 flex items-center gap-3 px-3.5 py-3">
        <span className="tile bg-raised text-fg-secondary">
          <MailIcon />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-label text-fg-label uppercase">Signed up as</span>
          <span className="truncate">{email}</span>
        </div>
      </div>

      <Button block onClick={onStart} variant="main">
        Let’s get started
        <ArrowRightIcon />
      </Button>
    </>
  )
}
