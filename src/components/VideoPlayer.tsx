"use client";

import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize } from "lucide-react";

interface VideoPlayerProps {
    src: string;
    onTimeUpdate: (time: number) => void;
}

export interface VideoPlayerRef {
    seek: (time: number) => void;
}

const VideoPlayer = forwardRef<VideoPlayerRef, VideoPlayerProps>(({ src, onTimeUpdate }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [progress, setProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);

    const formatTime = (seconds: number) => {
        if (isNaN(seconds)) return "0:00";
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m}:${s.toString().padStart(2, "0")}`;
    };

    useImperativeHandle(ref, () => ({
        seek: (time: number) => {
            if (videoRef.current) {
                videoRef.current.currentTime = time;
                if (!isPlaying) {
                    videoRef.current.play();
                    setIsPlaying(true);
                }
            }
        }
    }));

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const handleTimeUpdate = () => {
            onTimeUpdate(video.currentTime);
            setCurrentTime(video.currentTime);
            if (video.duration) {
                setDuration(video.duration);
                setProgress((video.currentTime / video.duration) * 100);
            }
        };

        const handleLoadedMetadata = () => {
            if (video.duration) {
                setDuration(video.duration);
            }
        };

        video.addEventListener("timeupdate", handleTimeUpdate);
        video.addEventListener("loadedmetadata", handleLoadedMetadata);
        return () => {
            video.removeEventListener("timeupdate", handleTimeUpdate);
            video.removeEventListener("loadedmetadata", handleLoadedMetadata);
        };
    }, [onTimeUpdate]);

    const togglePlay = () => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
            } else {
                videoRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const toggleMute = () => {
        if (videoRef.current) {
            videoRef.current.muted = !isMuted;
            setIsMuted(!isMuted);
        }
    };

    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = parseFloat(e.target.value);
        setVolume(val);
        if (videoRef.current) {
            videoRef.current.volume = val;
            if (val > 0 && isMuted) {
                setIsMuted(false);
                videoRef.current.muted = false;
            }
        }
    };

    // Keyboard controls
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Unfocus active elements if it's the chat input to prevent conflicts, 
            // but normally we only want to control video when we aren't typing in an input
            if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") {
                return;
            }

            if (!videoRef.current) return;

            switch (e.key) {
                case " ":
                case "k":
                case "K":
                    // Play/Pause
                    e.preventDefault(); // Prevent page scrolling
                    togglePlay();
                    break;
                case "ArrowLeft":
                    // Seek backward 5 seconds
                    e.preventDefault();
                    videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
                    break;
                case "ArrowRight":
                    // Seek forward 5 seconds
                    e.preventDefault();
                    videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 5);
                    break;
                case "ArrowUp":
                    // Increase volume
                    e.preventDefault();
                    const newVolUp = Math.min(1, volume + 0.1);
                    setVolume(newVolUp);
                    videoRef.current.volume = newVolUp;
                    if (newVolUp > 0 && isMuted) setIsMuted(false);
                    break;
                case "ArrowDown":
                    // Decrease volume
                    e.preventDefault();
                    const newVolDown = Math.max(0, volume - 0.1);
                    setVolume(newVolDown);
                    videoRef.current.volume = newVolDown;
                    if (newVolDown === 0) setIsMuted(true);
                    break;
                case "m":
                case "M":
                    // Mute/Unmute
                    e.preventDefault();
                    toggleMute();
                    break;
                case "f":
                case "F":
                    // Fullscreen
                    e.preventDefault();
                    videoRef.current.requestFullscreen();
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isPlaying, volume, isMuted, togglePlay, toggleMute]);

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!videoRef.current) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        videoRef.current.currentTime = pos * videoRef.current.duration;
    };

    const currentVolume = isMuted ? 0 : volume;

    return (
        <div className="relative group rounded-xl overflow-hidden glass shadow-2xl border border-white/10 w-full mb-6">
            <video
                ref={videoRef}
                src={src}
                className="w-full aspect-video object-cover cursor-pointer"
                onClick={togglePlay}
            />

            {/* Custom Controls Overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-3">
                {/* Progress Bar */}
                <div
                    className="w-full h-1.5 bg-white/30 rounded-full overflow-hidden cursor-pointer hover:h-2 transition-all relative"
                    onClick={handleProgressClick}
                >
                    <div className="absolute top-0 left-0 h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-between text-white">
                    <div className="flex items-center gap-6">
                        <button onClick={togglePlay} className="hover:text-primary transition-colors text-white">
                            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
                        </button>
                        <div className="flex items-center gap-3">
                            <button onClick={toggleMute} className="hover:text-primary transition-colors text-white">
                                {currentVolume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                            </button>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.05"
                                value={volume}
                                onChange={handleVolumeChange}
                                className="w-24 h-1.5 bg-white/30 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                        </div>
                        <div className="text-white/80 text-sm font-medium tracking-wide">
                            {formatTime(currentTime)} / {formatTime(duration)}
                        </div>
                    </div>
                    <button
                        onClick={() => videoRef.current?.requestFullscreen()}
                        className="hover:text-primary transition-colors text-white"
                    >
                        <Maximize size={20} />
                    </button>
                </div>
            </div>
        </div>
    );
});

VideoPlayer.displayName = "VideoPlayer";
export default VideoPlayer;
