import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { IconContext } from '@phosphor-icons/react'
import '@fontsource-variable/bodoni-moda/opsz.css'
import '@fontsource-variable/bodoni-moda/opsz-italic.css'
import '@fontsource-variable/figtree/index.css'
import '@fontsource/pinyon-script/latin-400.css'
import './styles/base.css'
import './styles/shell.css'
import './styles/pages.css'
import './styles/focus.css'
import './styles/glass.css'
import { App } from './App'
import { paintSaved } from './lib/prefs'

paintSaved()

createRoot(document.getElementById('root')!).render(
  <IconContext.Provider value={{ weight: 'light', size: 22, 'aria-hidden': true }}><HashRouter><App /></HashRouter></IconContext.Provider>,
)
