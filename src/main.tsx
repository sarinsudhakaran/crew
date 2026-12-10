import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import Gallery from './pages/Gallery'
import { DemoProvider } from './state/DemoContext'

const isGallery = window.location.pathname.startsWith('/screens')

ReactDOM.createRoot(document.getElementById('root')!).render(
  isGallery ? (
    <Gallery />
  ) : (
    <DemoProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DemoProvider>
  ),
)
