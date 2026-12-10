import '@fontsource/fredoka/500.css'
import '@fontsource/fredoka/600.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const view = new URLSearchParams(location.search).get('view')

async function boot() {
  const root = createRoot(document.getElementById('root')!)
  if (view === 'presenter') {
    const { Presenter } = await import('./ui/Presenter')
    document.body.classList.add('is-presenter')
    root.render(
      <StrictMode>
        <Presenter />
      </StrictMode>,
    )
  } else {
    const { Stage } = await import('./ui/Stage')
    root.render(<Stage />)
  }
}
boot()
