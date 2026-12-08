import { useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import * as v from 'valibot'

import { Page } from '#/components/page'
import { PrivacyEye } from '#/components/ui/privacy-eye'
import { YearPicker } from '#/components/ui/year-picker'
import { config } from '#/core/brand'
import { TZDate, clientTz, now } from '#/core/date'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser } from '#/modules/account'
import type { Overview } from '#/modules/history'
import { giftsQuery, overviewQuery } from '#/modules/history'

import { AgainRow } from './-components/again-row'
import { ByFund } from './-components/by-fund'
import { AllYearsHero, YearHero } from './-components/overview-hero'
import type { View } from './-components/overview-hero'
import { CardNotice, GiftNotice } from './-components/overview-notices'
import { OverviewWelcome } from './-components/overview-welcome'
import { greeting } from './-components/overview-words'
import { RecentGifts } from './-components/recent-gifts'
import { SummarySheet } from './-components/summary-sheet'

type Year = Overview['year']

// A year outside these bounds is read as no year, so it never reaches the server.
const year = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(2000),
  v.check((value) => value <= now(clientTz).getFullYear() + 1),
)
const searchSchema = v.object({ year: v.optional(v.union([year, v.literal('all')])) })

const VERSE = { ref: 'Acts 20:35', text: 'It is more blessed to give than to receive.' }

/**
 * The years the picker offers: all years once there is a gift, every listed year, and the year on
 * show. The year after this one is shown when asked for, so January's new year has a page.
 */
function pickerYears(overview: Overview): Year[] {
  const listed: Year[] = overview.years.includes(overview.year as number)
    ? overview.years
    : [overview.year, ...overview.years]
  return overview.everGave ? ['all', ...listed] : listed
}

/** Whether `?year=` names a page of its own; the year the page opens on is the plain address. */
function opensAt(overview: Overview, requested: Year) {
  if (requested === 'all') {
    return overview.everGave
  }
  const [thisYear = requested] = overview.years
  return (
    requested !== overview.defaultYear &&
    (overview.years.includes(requested) || requested === thisYear + 1)
  )
}

export const Route = createFileRoute('/(app)/overview')({
  validateSearch(search): v.InferOutput<typeof searchSchema> {
    const parseResult = v.safeParse(searchSchema, search)

    if (!parseResult.success) {
      return { year: undefined }
    }

    return { year: parseResult.output.year }
  },

  loaderDeps: ({ search }) => ({ year: search.year }),

  component: RouteComponent,

  head: () => ({ meta: [{ title: `Overview · ${config.entity}` }] }),

  async loader({ context, deps }) {
    const { user, queryClient } = context
    const overview = await queryClient.query({
      ...overviewQuery(user.id, user.journey, deps.year),
      staleTime: 'static',
    })

    if (deps.year !== undefined && !opensAt(overview, deps.year)) {
      throw redirect({ replace: true, search: { year: undefined }, to: '/overview' })
    }

    return { year: overview.year, years: pickerYears(overview) }
  },
})

function RouteComponent() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const {
    user,
    userSettings: { privacyMode: hidden },
  } = useAuthUser()
  const { data } = useSuspenseQueryDeferred(overviewQuery(user.id, user.journey, search.year))
  const [view, setView] = useState<View>('months')
  const [picked, setPicked] = useState<{ month: number; year: Year } | null>(null)
  const [summary, setSummary] = useState(false)
  const picker = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  // The sheet's gifts start loading when the donor reaches for the button.
  const readSummary = (summaryYear: number) => {
    queryClient.query(giftsQuery(user.id, user.journey, summaryYear)).catch(() => null)
  }
  const today = now(clientTz)
  const { everGave } = data
  // A year opens at once: All years, the likeliest switch, is read as soon as the page shows, and
  // the other years when the donor reaches for the picker.
  const readYear = (year: Year | undefined) => {
    queryClient
      .query({ ...overviewQuery(user.id, user.journey, year), staleTime: 'static' })
      .catch(() => null)
  }
  useEffect(() => {
    if (everGave) {
      queryClient
        .query({ ...overviewQuery(user.id, user.journey, 'all'), staleTime: 'static' })
        .catch(() => null)
    }
  }, [everGave, queryClient, user.id, user.journey])

  const notices = (
    <>
      {data.notice && <GiftNotice gift={data.notice} hidden={hidden} />}
      {data.expiringCard && <CardNotice card={data.expiringCard} />}
    </>
  )

  if (!data.everGave) {
    return (
      <Page className="pt-4 lg:pt-12" width="col">
        {notices}
        <OverviewWelcome firstName={user.firstName} />
      </Page>
    )
  }

  const searchYear = (year: Year) => (year === data.defaultYear ? undefined : year)
  const pick = (next: Year) => {
    setPicked(null)
    void navigate({ resetScroll: false, search: { year: searchYear(next) } })
  }
  const readYears = () => {
    for (const year of pickerYears(data)) {
      readYear(searchYear(year))
    }
  }

  const { hero } = data
  const empty = hero.kind === 'year' && hero.total === 0
  const again = data.giveAgain && (
    <div className="ov-again">
      <AgainRow gift={data.giveAgain} hidden={hidden} />
    </div>
  )
  const verse = (
    <figure className="verse">
      <blockquote>“{VERSE.text}”</blockquote>
      <figcaption>{VERSE.ref}</figcaption>
    </figure>
  )

  return (
    <Page width="mid">
      <div className="ov-head">
        <h1 className="text-display text-balance">
          {greeting(today.getHours())}
          {(user.firstName ?? '') === '' ? '' : `, ${user.firstName}`}
        </h1>
        <div className="ov-tools" onFocus={readYears} onPointerDown={readYears} ref={picker}>
          <YearPicker
            id="ov-year"
            label="Year"
            onChange={(value) => {
              pick(value === 'all' ? 'all' : Number(value))
            }}
            options={pickerYears(data).map((option) => ({
              label: option === 'all' ? 'All years' : String(option),
              value: String(option),
            }))}
            value={String(data.year)}
          />
          <PrivacyEye act="eye" privacyMode={hidden} />
        </div>
      </div>

      {notices}

      {hero.kind === 'year' && empty && (
        <>
          <section className="hero">
            <h2 className="text-title">No gifts in {hero.year} yet</h2>
            <p className="text-fg-secondary">
              Your overview will update automatically once you make your first gift of the year.
            </p>
          </section>
          {again}
          {verse}
        </>
      )}

      {!empty && (
        <>
          {hero.kind === 'year' ? (
            <YearHero
              hero={hero}
              hidden={hidden}
              month={picked?.year === hero.year ? picked.month : null}
              onMonth={(month) => {
                setPicked(month === null ? null : { month, year: hero.year })
              }}
              onView={(next) => {
                setPicked(null)
                setView(next)
              }}
              view={view}
            />
          ) : (
            <AllYearsHero
              hero={hero}
              hidden={hidden}
              onYear={(next) => {
                pick(next)
                picker.current?.querySelector('select')?.focus({ preventScroll: true })
              }}
            />
          )}
          {again}
          <div className="ov-grid">
            <div>
              <div className="sec">
                <h2 className="text-label text-fg-label uppercase">Recent gifts</h2>
                <Link className="linkish" to="/transactions">
                  See all
                </Link>
              </div>
              <RecentGifts gifts={data.recent} hidden={hidden} />
            </div>
            <div>
              <div className="sec">
                <h2 className="text-label text-fg-label uppercase">By fund</h2>
              </div>
              <ByFund funds={data.funds} hidden={hidden} />
              {hero.kind === 'year' && (
                <p className="ov-print">
                  <button
                    className="linkish"
                    data-act="ov-print"
                    onClick={() => {
                      setSummary(true)
                    }}
                    onFocus={() => {
                      readSummary(hero.year)
                    }}
                    onPointerEnter={() => {
                      readSummary(hero.year)
                    }}
                    type="button"
                  >
                    Print the {hero.year} summary
                  </button>
                </p>
              )}
            </div>
          </div>
          {verse}
          {hero.kind === 'year' && (
            <SummarySheet
              donor={user}
              hidden={hidden}
              journey={user.journey}
              onOpenChange={setSummary}
              open={summary}
              through={hero.ongoing ? today : new TZDate(hero.year, 11, 31, clientTz)}
              userId={user.id}
              year={hero.year}
            />
          )}
        </>
      )}
    </Page>
  )
}
