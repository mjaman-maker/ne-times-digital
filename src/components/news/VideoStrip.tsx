import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, X } from "lucide-react";
import { youTubeThumb } from "@/lib/format";
import type { Video } from "@/types";

export function VideoCard({ video, onPlay }: { video: Video; onPlay: (v: Video) => void }) {
  return (
    <button onClick={() => onPlay(video)} className="group block text-left w-full">
      <div className="relative overflow-hidden rounded-md aspect-video bg-navy-deep">
        <img
          src={youTubeThumb(video.youtubeId)}
          alt=""
          width={480}
          height={360}
          loading="lazy"
          className="h-full w-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/80 to-transparent" />
        <div className="absolute top-3 left-3">
          {video.live ? (
            <span className="bg-breaking text-breaking-foreground px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-white pulse-dot" /> Live
            </span>
          ) : (
            video.duration && (
              <span className="bg-black/60 backdrop-blur text-white px-2 py-0.5 text-[10px] font-bold tracking-wider">
                {video.duration}
              </span>
            )
          )}
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="h-12 w-12 rounded-full bg-white/90 text-navy inline-flex items-center justify-center group-hover:scale-110 transition-transform">
            <Play size={20} className="ml-0.5" fill="currentColor" aria-hidden="true" />
          </span>
        </div>
      </div>
      <h3 className="mt-3 font-semibold text-sm leading-snug group-hover:text-breaking transition-colors">
        {video.title}
      </h3>
    </button>
  );
}

export function VideoModal({ video, onClose }: { video: Video | null; onClose: () => void }) {
  useEffect(() => {
    if (!video) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [video, onClose]);
  if (!video) return null;
  return (
    <div
      className="fixed inset-0 z-[80] bg-black/85 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
    >
      <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start gap-4 mb-3 text-white">
          <h2 className="font-bold text-lg leading-snug">{video.title}</h2>
          <button onClick={onClose} aria-label="Close video" className="p-1 hover:text-breaking">
            <X size={24} />
          </button>
        </div>
        <div className="aspect-video bg-black">
          <iframe
            className="w-full h-full"
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}

export function VideoStrip({ videos }: { videos: Video[] }) {
  const [playing, setPlaying] = useState<Video | null>(null);
  if (videos.length === 0) return null;
  return (
    <section className="bg-navy text-white py-12" aria-labelledby="video-heading">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex items-end justify-between mb-6">
          <div className="flex items-center gap-3">
            <span className="h-7 w-1.5 bg-breaking" aria-hidden="true" />
            <h2 id="video-heading" className="text-2xl sm:text-3xl font-black tracking-tight">
              Video News
            </h2>
          </div>
          <Link
            to="/videos"
            className="text-xs font-bold uppercase tracking-wider text-white/70 hover:text-white"
          >
            All videos →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {videos.slice(0, 4).map((v) => (
            <VideoCard key={v.id} video={v} onPlay={setPlaying} />
          ))}
        </div>
      </div>
      <VideoModal video={playing} onClose={() => setPlaying(null)} />
    </section>
  );
}
