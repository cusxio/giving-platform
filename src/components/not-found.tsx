import { CompassIcon } from './icons'
import { MessageScreen } from './message-screen'

export function NotFound() {
  return (
    <MessageScreen
      badge={<CompassIcon size={30} />}
      lead="But your purpose here still is, so let’s take you home."
      title="This page isn’t available"
      tone="neutral"
    />
  )
}
