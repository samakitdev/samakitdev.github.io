import { Link } from 'react-router-dom'
import { guides } from '@/config/guides'
import InfoPage from './InfoPage'

export default function Guides() {
  return (
    <InfoPage title="Guides">
      <section>
        <p>Short how-to pages for common jobs. Each one uses tools that run in your browser, so nothing is uploaded.</p>
        <ul>
          {guides.map((g) => (
            <li key={g.id}>
              <Link to={g.path}>{g.label}</Link>: {g.description}
            </li>
          ))}
        </ul>
      </section>
    </InfoPage>
  )
}
