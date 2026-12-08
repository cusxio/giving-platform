import { CompassIcon } from './icons'
import { MessageScreen } from './message-screen'

export function NotFound() {
  return (
    <MessageScreen
      lead="But your purpose here still is, so let’s take you home."
      mark={<CompassIcon size={24} />}
      title="This page isn’t available"
    />
  )
}
