import { SadIcon } from './icons'
import { Message, MessageScreen } from './message-screen'

const error = {
  lead: 'We’re sorry, but we couldn’t complete your request. Please try again in a few moments, or return to the homepage.',
  mark: <SadIcon size={24} />,
  title: 'Uh-oh. That wasn’t supposed to happen',
}

export function Error() {
  return <MessageScreen {...error} />
}

/** The same message inside a page that keeps its own header and navigation. */
export function ErrorMessage() {
  return <Message {...error} />
}
