import { SPONSORS_ENABLED } from '@/config/sponsors'
import InfoPage from './InfoPage'

const issues = 'https://github.com/samakitdev/samakitdev.github.io/issues'
const githubPrivacy = 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement'

// Keep this true: change it, and the date, when the app starts to store or send anything new.
export default function PrivacyPolicy() {
  return (
    <InfoPage title="Privacy Policy">
      <section>
        <p>Last updated: 7 December 2026.</p>
        <p>
          SamaKit processes your data in your browser. It has no accounts, no analytics and{' '}
          {SPONSORS_ENABLED ? 'no advertising scripts' : 'no advertising'}, it sets no cookies, and it does not upload
          the text you type or the files you open.
        </p>
      </section>

      <section>
        <h2>What is saved in your browser</h2>
        <p>SamaKit uses your browser's local storage. This stays on your device and is not sent to us.</p>
        <ul>
          <li>Your theme and view settings.</li>
          <li>The tools you starred or opened recently.</li>
          <li>
            What you type into JSON Parser, JSON Comparator, Base64, Markdown Preview and Word Counter, so it is
            still there when you come back. Very large inputs are not saved.
          </li>
        </ul>
        <p>
          Turn off “Saving inputs” at the top of any page to stop saving what you type and to delete the saved
          copies. To remove everything, clear this site's data in your browser settings. On a shared computer,
          do this before you leave.
        </p>
      </section>

      <section>
        <h2>Hosting</h2>
        <p>
          samakit.com is hosted on GitHub Pages. GitHub logs visitors' IP addresses for security. SamaKit does
          not receive these logs. See the{' '}
          <a href={githubPrivacy} target="_blank" rel="noopener noreferrer">GitHub privacy statement</a>.
          If you use a copy of SamaKit hosted by someone else, their server's rules apply.
        </p>
      </section>

      {SPONSORS_ENABLED && (
        <section>
          <h2>Sponsors</h2>
          <p>
            Some pages show paid cards under “Featured sponsors” or “Sponsored”. They are part of SamaKit itself, so the sponsor receives
            nothing unless you click. The link may tell the sponsor that you came from SamaKit.
          </p>
        </section>
      )}

      <section>
        <h2>Links to other sites</h2>
        <p>Pages you reach through a link on SamaKit have their own privacy policies.</p>
      </section>

      <section>
        <h2>Changes and questions</h2>
        <p>
          Changes to this policy appear on this page with a new date. For questions,{' '}
          <a href={issues} target="_blank" rel="noopener noreferrer">open an issue on GitHub</a>. Issues are
          public, so leave out anything private.
        </p>
      </section>
    </InfoPage>
  )
}
