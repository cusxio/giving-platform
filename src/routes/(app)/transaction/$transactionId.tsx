import { createFileRoute, redirect } from '@tanstack/react-router'

/** A gift's old address. Its sheet now opens over the gifts list. */
export const Route = createFileRoute('/(app)/transaction/$transactionId')({
  beforeLoad({ params }) {
    throw redirect({ params, replace: true, to: '/transactions/$transactionId' })
  },
})
