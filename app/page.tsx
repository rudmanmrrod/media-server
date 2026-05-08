'use client';

import { useState, useEffect, useRef } from 'react';

interface MediaItem {
  name: string;
  type: 'file' | 'directory';
  path: string;
  size?: number;
}

interface RootInfo {
  id: number;
  name: string;
  path: string;
}

export default function Home() {
  const [roots, setRoots] = useState<RootInfo[]>([]);
  const [currentRoot, setCurrentRoot] = useState<RootInfo | null>(null);
  const [currentPath, setCurrentPath] = useState('');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<{ rootId: number; path: string; name: string } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Cargar raíces al iniciar
  useEffect(() => {
    async function fetchRoots() {
      try {
        // Obtenemos la lista de roots (desde API browse sin parámetros)
        const res = await fetch('/api/browse?rootId=0&path='); // placeholder, mejor endpoint aparte
        // Como no tenemos endpoint separado para roots, lo hacemos así: pedimos rootId=0 y si falla probamos?
        // Simplificamos: creamos un endpoint /api/roots? O mejor usar la misma lógica: al inicio llamamos para cada rootId?
        // Para eficiencia, en lib/config exportamos getRoots también para cliente? No, solo servidor.
        // Alternativa: endpoint separado /api/roots
        const rootsRes = await fetch('/api/roots');
        if (rootsRes.ok) {
          const rootsData = await rootsRes.json();
          setRoots(rootsData);
          if (rootsData.length > 0) {
            setCurrentRoot(rootsData[0]);
            navigateToRoot(rootsData[0], '');
          }
        }
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    }
    fetchRoots();
  }, []);

  async function navigateToRoot(root: RootInfo, path: string) {
    setLoading(true);
    setCurrentRoot(root);
    setCurrentPath(path);
    try {
      const res = await fetch(`/api/browse?rootId=${root.id}&path=${encodeURIComponent(path)}`);
      const data = await res.json();
      if (res.ok) {
        setItems(data.items);
      } else {
        console.error(data.error);
        setItems([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function navigateTo(path: string) {
    if (currentRoot) {
      await navigateToRoot(currentRoot, path);
    }
  }

  function playVideo(item: MediaItem) {
    if (currentRoot && item.type === 'file') {
      setSelectedVideo({
        rootId: currentRoot.id,
        path: item.path,
        name: item.name
      });
    }
  }

  function closePlayer() {
    setSelectedVideo(null);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.src = '';
    }
  }

  if (selectedVideo) {
    const streamUrl = `/api/stream?rootId=${selectedVideo.rootId}&path=${encodeURIComponent(selectedVideo.path)}`;
    return (
      <div className="fixed inset-0 bg-black flex flex-col">
        <div className="bg-gray-900 p-4 flex justify-between items-center">
          <h2 className="text-white text-lg truncate">{selectedVideo.name}</h2>
          <button onClick={closePlayer} className="text-white text-2xl px-4 py-2 bg-red-600 rounded-lg">✕ Cerrar</button>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <video
            ref={videoRef}
            src={streamUrl}
            controls
            autoPlay
            className="max-w-full max-h-full w-full h-auto"
            controlsList="nodownload"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-center">🎬 MediaStreamer</h1>
        <p className="text-center text-gray-400">Reproducción en red local</p>
      </header>

      {/* Selector de biblioteca (roots) */}
      {roots.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-6 justify-center">
          {roots.map(root => (
            <button
              key={root.id}
              onClick={() => navigateToRoot(root, '')}
              className={`px-4 py-2 rounded-lg text-lg ${currentRoot?.id === root.id ? 'bg-blue-600' : 'bg-gray-700'} hover:bg-blue-500 transition`}
            >
              📁 {root.name}
            </button>
          ))}
        </div>
      )}

      {/* Navegación de ruta */}
      {currentRoot && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigateTo('')}
            className="bg-gray-700 px-3 py-1 rounded-md text-sm"
          >
            🏠 Raíz
          </button>
          {currentPath.split('/').filter(Boolean).map((part, idx, arr) => {
            const pathUpTo = arr.slice(0, idx + 1).join('/');
            return (
              <span key={idx} className="flex items-center gap-2">
                <span className="text-gray-400">/</span>
                <button
                  onClick={() => navigateTo(pathUpTo)}
                  className="hover:underline text-blue-400"
                >
                  {part}
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Lista de archivos */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-blue-500"></div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {items.map((item) => (
            <div
              key={item.path}
              onClick={() => item.type === 'directory' ? navigateTo(item.path) : playVideo(item)}
              className="bg-gray-800 rounded-lg p-3 hover:bg-gray-700 transition cursor-pointer flex flex-col items-center text-center"
            >
              <div className="text-4xl mb-2">{item.type === 'directory' ? '📁' : '🎬'}</div>
              <div className="text-sm font-medium truncate w-full">{item.name}</div>
              {item.type === 'file' && item.size && (
                <div className="text-xs text-gray-400 mt-1">
                  {(item.size / (1024 * 1024)).toFixed(1)} MB
                </div>
              )}
            </div>
          ))}
          {items.length === 0 && (
            <div className="col-span-full text-center py-10 text-gray-400">
              No hay vídeos en esta carpeta
            </div>
          )}
        </div>
      )}
    </div>
  );
}