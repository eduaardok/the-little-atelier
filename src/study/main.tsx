import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { IconContext } from '@phosphor-icons/react'
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/figtree/index.css'
import '../styles/base.css'
import '../styles/shell.css'
import '../styles/pages.css'
import '../styles/focus.css'
import './study.css'
import { App } from './app'
import { paintSaved } from './look'

paintSaved()

createRoot(document.getElementById('root')!).render(
  <IconContext.Provider value={{ weight: 'regular', size: 22, 'aria-hidden': true }}><HashRouter><App /></HashRouter></IconContext.Provider>,
)
