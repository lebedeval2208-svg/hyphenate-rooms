import {createRoot} from 'react-dom/client';
import RoomsApp from './rooms-app';
import './globals.css';
import './journey.css';
createRoot(document.getElementById('root')!).render(<RoomsApp user={null} demo/>);
