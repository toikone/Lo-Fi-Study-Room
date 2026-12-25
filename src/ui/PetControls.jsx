import { useEffect, useRef } from 'react'
import { SPECIES, SPECIES_IDS, petName } from '../pets/species.js'
import { petSprite } from '../pets/art.js'
import { bondName, HEARTS_PER_LEVEL, PETS_PER_DAY } from '../progress/progress.js'
import Hearts from './Hearts.jsx'

// The animal, drawn with the same sprite the room uses.
function PetPreview({ species }) {
  const ref = useRef(null)
  useEffect(() => {
    const spr = petSprite(species, 'sit', 0, 'open')
    const c = ref.current
    c.width = spr.width
    c.height = spr.height
    c.getContext('2d').drawImage(spr, 0, 0)
  }, [species])
  return <canvas ref={ref} className="preview" aria-hidden="true" />
}

// What opens when you click the portrait on the wall.
export default function PetControls({ species, names, hearts, bond, onSpecies, onName }) {
  return (
    <>
      <div className="bond">
        <Hearts value={hearts} />
        <span><b>{bondName(bond)}</b> · {HEARTS_PER_LEVEL - hearts} more {HEARTS_PER_LEVEL - hearts === 1 ? 'heart' : 'hearts'} to the next level</span>
      </div>
      <div className="pet-picks" role="radiogroup" aria-label="Choose your pet">
        {SPECIES_IDS.map(id => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === species}
            className={`pick${id === species ? ' on' : ''}`}
            onClick={() => onSpecies(id)}
          >
            <PetPreview species={id} />
            <span>{petName(names, id)}</span>
            <small>{SPECIES[id].label}</small>
          </button>
        ))}
      </div>
      <label className="name-field" htmlFor="pet-name">
        Name
        <input
          id="pet-name"
          type="text"
          maxLength={16}
          autoComplete="off"
          placeholder={SPECIES[species].defaultName}
          value={names[species] ?? ''}
          onChange={e => onName(species, e.target.value)}
        />
      </label>
      <p className="soon">
        Naps while you focus, plays on breaks. Click it to pet it, or click the room to call it over.
        Hearts come from focus sessions, daily presents and petting ({PETS_PER_DAY} a day), and your pets share them.
      </p>
    </>
  )
}
