export interface Sponsor {
  id: string
  name: string
  text: string // one line, 80 characters at most
  url: string // https only; may carry ?ref=samakit
  logo: string // import it from src/assets/sponsors/, so the base path is applied
  until?: string // last day shown, YYYY-MM-DD
}

/** The flag: no sponsor card is shown anywhere while this is false. */
export const SPONSORS_ENABLED: boolean = false

/** Where "Advertise here" and the empty places lead. */
export const SPONSOR_CONTACT_URL = 'https://github.com/samakitdev/samakitdev.github.io/issues'

/** "Featured sponsors": the larger cards, on the home page and tool pages. */
export const sponsors: Sponsor[] = []

/** "Sponsored": the slimmer cards at the top right of the home page. */
export const sideSponsors: Sponsor[] = []
