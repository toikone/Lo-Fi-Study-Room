// What makes each animal different to live with.
//   surfaces   - where it can go
//   bed        - where it sleeps during focus: [surface, x]
//   spots      - places it likes to sit when awake: [surface, x, weight]
//   speed      - walking speed in room pixels per second
//   halfWidth  - keeps it from walking off the end of a surface

export const SPECIES = {
  cat: {
    label: 'Cat',
    defaultName: 'Mochi',
    surfaces: ['floor', 'chair', 'desk', 'sill', 'shelf'],
    bed: ['desk', 172],
    spots: [['sill', 62, 3], ['sill', 96, 2], ['desk', 172, 2], ['desk', 262, 1], ['shelf', 246, 2], ['chair', 243, 1], ['floor', 60, 1], ['floor', 200, 1]],
    speed: 30,
    halfWidth: 10,
  },
  dog: {
    label: 'Dog',
    defaultName: 'Biscuit',
    surfaces: ['floor', 'chair'],
    bed: ['floor', 70],
    spots: [['floor', 70, 2], ['floor', 130, 2], ['floor', 200, 1], ['floor', 290, 1], ['chair', 243, 2]],
    speed: 34,
    halfWidth: 12,
  },
  hamster: {
    label: 'Hamster',
    defaultName: 'Peanut',
    surfaces: ['desk'],
    bed: ['desk', 164],
    wheel: ['desk', 184],
    spots: [['desk', 164, 1], ['desk', 210, 2], ['desk', 256, 2], ['desk', 298, 1]],
    speed: 20,
    halfWidth: 6,
  },
}

export const SPECIES_IDS = Object.keys(SPECIES)

// The name you gave it, or its default name.
export const petName = (names, species) => names[species]?.trim() || SPECIES[species].defaultName
