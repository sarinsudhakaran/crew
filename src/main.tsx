import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import Gallery from './pages/Gallery'
import Components from './pages/Components'
import { DemoProvider } from './state/DemoContext'
import { LiveRoutes } from './live/LiveApp'

const path = window.location.pathname
const isGallery = path.startsWith('/screens')
const isComponents = path.startsWith('/components')
const isLive = path === '/app' || path.startsWith('/app/') || path.startsWith('/b/')

ReactDOM.createRoot(document.getElementById('root')!).render(
  isComponents ? (
    <Components />
  ) : isLive ? (
    <div className="h-dvh">
      <BrowserRouter>
        <LiveRoutes />
      </BrowserRouter>
    </div>
  ) : isGallery ? (
    <Gallery />
  ) : (
    <DemoProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DemoProvider>
  ),
)
