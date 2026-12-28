import roster from './roster.json'

type Track = { clip: string; duration: number; release: number }
const tracks: Record<string, Track[]> = {}
// Durations belong to the open edition's typography and effects timeline.
for (const { id } of roster) {
  const finish = id === 3104 ? 'unique_4' : [3066, 3087].includes(id) ? 'unique_1' : 'unique'
  for (const suffix of ['', '-alt']) {
    tracks[id + suffix] = [
      { clip: 'skill1', duration: 1.34, release: 0.32 },
      { clip: id === 3004 ? 'skill2_1' : 'skill2', duration: 1.52, release: 0.36 },
      { clip: finish, duration: 2.82, release: 0.43 },
      { clip: finish, duration: 3.48, release: 0.46 },
    ]
  }
}
export default tracks
