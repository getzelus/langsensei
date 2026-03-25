"use client";

import { useRef, useState, forwardRef, useImperativeHandle } from "react";
import YouTube, { YouTubeProps, YouTubePlayer as YTPlayer } from "react-youtube";

interface CustomYouTubePlayerProps {
    videoId: string;
    onTimeUpdate: (time: number) => void;
}

export interface YouTubePlayerRef {
    seek: (time: number) => void;
}

const YouTubePlayer = forwardRef<YouTubePlayerRef, CustomYouTubePlayerProps>(({ videoId, onTimeUpdate }, ref) => {
    const playerRef = useRef<YTPlayer | null>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const [isReady, setIsReady] = useState(false);

    useImperativeHandle(ref, () => ({
        seek: (time: number) => {
            if (playerRef.current) {
                playerRef.current.seekTo(time, true);
                playerRef.current.playVideo();
            }
        }
    }));

    const onPlayerReady: YouTubeProps['onReady'] = (event) => {
        playerRef.current = event.target;
        setIsReady(true);
    };

    const onPlayerStateChange: YouTubeProps['onStateChange'] = (event) => {
        // YT.PlayerState.PLAYING is 1
        if (event.data === 1) {
            // Start interval to report time updates
            if (!intervalRef.current) {
                intervalRef.current = setInterval(async () => {
                    if (playerRef.current) {
                        const time = await playerRef.current.getCurrentTime();
                        onTimeUpdate(time);
                    }
                }, 100); // 100ms for smooth subtitle sync
            }
        } else {
            // Stop interval if paused, ended, buffering, etc.
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        }
    };

    const opts: YouTubeProps['opts'] = {
        height: '100%',
        width: '100%',
        playerVars: {
            // https://developers.google.com/youtube/player_parameters
            autoplay: 0,
            cc_load_policy: 0, // hide native captions
            controls: 1,       // show native controls
            modestbranding: 1,
            rel: 0,
            fs: 1,
        },
    };

    return (
        <div className="relative rounded-xl overflow-hidden glass shadow-2xl border border-white/10 w-full mb-6 aspect-video bg-black flex items-center justify-center">
            {!isReady && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            )}
            <YouTube
                videoId={videoId}
                opts={opts}
                onReady={onPlayerReady}
                onStateChange={onPlayerStateChange}
                className="w-full h-full absolute inset-0 py-yt-iframe"
                iframeClassName="w-full h-full border-0 absolute top-0 left-0"
            />
        </div>
    );
});

YouTubePlayer.displayName = "YouTubePlayer";
export default YouTubePlayer;
