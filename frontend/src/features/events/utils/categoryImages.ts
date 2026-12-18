const rawBaseUrl = import.meta.env.BASE_URL || '/'
const baseUrl = rawBaseUrl.endsWith('/') ? rawBaseUrl : `${rawBaseUrl}/`

export const categoryImages: Record<string, string> = {
  sports: `${baseUrl}events/defaults/sports.png`,
  games: `${baseUrl}events/defaults/games.png`,
  education: `${baseUrl}events/defaults/education.png`,
  social: `${baseUrl}events/defaults/social.png`,
  arts: `${baseUrl}events/defaults/art.png`,
  outdoors: `${baseUrl}events/defaults/outdoors.png`,
  technology: `${baseUrl}events/defaults/technology.png`,
  other: `${baseUrl}events/defaults/others.png`,
}
