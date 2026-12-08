import { createServerFn } from '@tanstack/react-start'

import { wireInput } from '#/core/wire'

import type { OverviewInput, TransactionInput, YearInput } from './history.server'
import {
  getAvailableYearsAction,
  getGiftsAction,
  getLastGiftAction,
  getOverviewAction,
  getTransactionAction,
} from './history.server'

export const getOverview = createServerFn()
  .validator(wireInput<OverviewInput>())
  .handler((ctx) => getOverviewAction(ctx))

export const getAvailableYears = createServerFn()
  .validator(wireInput<undefined>())
  .handler((ctx) => getAvailableYearsAction(ctx))

export const getGifts = createServerFn()
  .validator(wireInput<YearInput>())
  .handler((ctx) => getGiftsAction(ctx))

export const getTransaction = createServerFn()
  .validator(wireInput<TransactionInput>())
  .handler((ctx) => getTransactionAction(ctx))

export const getLastGift = createServerFn()
  .validator(wireInput<undefined>())
  .handler((ctx) => getLastGiftAction(ctx))
