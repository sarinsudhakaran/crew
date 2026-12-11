import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import Gallery from './pages/Gallery'
import Components from './pages/Components'
import { DemoProvider } from './state/DemoContext'

const path = window.location.pathname
const isGallery = path.startsWith('/screens')
const isComponents = path.startsWith('/components')

ReactDOM.createRoot(document.getElementById('root')!).render(
  isComponents ? (
    <Components />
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
