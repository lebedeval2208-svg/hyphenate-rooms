import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'Hyphenate Rooms', short_name: 'Rooms',
    description: 'Find and reserve a room at Hyphenate.',
    start_url: '/', scope: '/', display: 'standalone',
    background_color: '#fcfbf8', theme_color: '#fcfbf8',
    icons: [
      {src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png'},
      {src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png'},
      {src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
    ],
  };
}
