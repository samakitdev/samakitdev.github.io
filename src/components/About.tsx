import { Link } from 'react-router-dom'
import { categories, tools } from '@/config/tools'
import InfoPage from './InfoPage'

const repository = 'https://github.com/samakitdev/samakitdev.github.io'

export default function About() {
  return (
    <InfoPage title="About SamaKit">
      <section>
        <p>
          SamaKit is a free set of {tools.length} tools for developers and for everyday work with PDFs, images and text.
          There is no account to create. You open a tool and use it.
        </p>
      </section>

      <section>
        <h2>What is in it</h2>
        <ul>
          {categories.map((category) => (
            <li key={category}>
              {category}: {tools.filter((t) => t.category === category).length} tools
            </li>
          ))}
        </ul>
        <p><Link to="/">See all tools</Link>, or search for one from any page.</p>
      </section>

      <section>
        <h2>How it works</h2>
        <p>
          The tools are programs that run in your browser. The text you type and the files you open are
          processed on your device and are not uploaded. The <Link to="/privacy-policy">privacy policy</Link> says
          what is saved in your browser.
        </p>
        <p>
          HEIC to JPG reads photos with <a href="https://github.com/strukturag/libheif" target="_blank" rel="noopener noreferrer">libheif</a>,
          packaged as <a href="https://github.com/catdad-experiments/libheif-js" target="_blank" rel="noopener noreferrer">libheif-js</a> and
          licensed under the LGPL-3.0.
        </p>
      </section>

      <section>
        <h2>Source and contact</h2>
        <p>
          The source code is public <a href={repository} target="_blank" rel="noopener noreferrer">on GitHub</a>.
          To report a problem or suggest a tool, <a href={`${repository}/issues`} target="_blank" rel="noopener noreferrer">open an issue</a>.
          Issues are public, so leave out anything private.
        </p>
      </section>
    </InfoPage>
  )
}
