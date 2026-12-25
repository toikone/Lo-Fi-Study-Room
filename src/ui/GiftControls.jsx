import { useState } from 'react'
import { trinketSprite } from '../progress/draw.js'
import Sprite from './Sprite.jsx'

// Today's present, opened from its panel.
export default function GiftControls({ ready, onOpen, petName }) {
  const [inside, setInside] = useState(null)
  const hearts = n => `${petName} got ${n === 1 ? 'a heart' : `${n} hearts`} too.`

  if (inside?.kind === 'trinket') {
    return (
      <div className="gift-reveal" role="status">
        <Sprite sprite={trinketSprite(inside.trinket.id)} scale={8} />
        <p><b>{/^[aeiou]/i.test(inside.trinket.label) ? 'An' : 'A'} {inside.trinket.label.toLowerCase()}!</b> It's on your windowsill now. {hearts(inside.hearts)}</p>
      </div>
    )
  }
  if (inside?.kind === 'note') {
    return (
      <div className="gift-reveal" role="status">
        <p className="note">“{inside.note}”</p>
        <p>You've found every trinket, so today's present is a note. {hearts(inside.hearts)}</p>
      </div>
    )
  }
  if (!ready) return <p className="soon">You've opened today's present. Another one comes tomorrow.</p>
  return (
    <>
      <p className="gift-intro">A little present for today.</p>
      <button type="button" onClick={() => setInside(onOpen())}>Open it</button>
    </>
  )
}
